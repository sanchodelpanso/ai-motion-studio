// The plan from straight above of a 3D frame, for a reviewer (look_at plan: true): each part's own shape seen from
// above in a colour of its own, what parts stand on shaded by height (so a ladder's steps read as bands), each part's
// footprint outlined and named, red where two parts overlap, orange where a part runs past the edge of what it stands
// on; and the same measured in words, with the room each crowded surface needs for what stands on it set apart.
// 2026-11-15: a review passed parts crowding their clock cards on the memory ladder's steps, which were too narrow for
// both; in the camera's frames, with depth of field, crowding reads as standing behind.
import * as THREE from 'three';
import type { Renderer3D } from './render3d.ts';

type P2 = [number, number];   // world x, z
type Box2 = [number, number, number, number];   // x0, z0, x1, z1

interface Part { id: string; type: string; obj: THREE.Object3D; meshes: THREE.Mesh[]; poly: P2[]; box: Box2; y0: number; y1: number; k: number; on?: Surface; gap?: number; supports?: boolean }
interface Surface { key: string; name: string; box: Box2; y: number; parts: Part[] }
export interface Plan3D { jpeg: string; text: string }

const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** The convex hull of points, counter-clockwise (monotone chain). */
function hull(ps: P2[]): P2[] {
  const p = [...ps].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const lo: P2[] = [], up: P2[] = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of [...p].reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}
const area = (p: P2[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
/** Where two convex polygons (counter-clockwise) overlap (Sutherland–Hodgman). */
function clip(subject: P2[], by: P2[]): P2[] {
  let out = subject;
  for (let i = 0; i < by.length && out.length; i++) {
    const a = by[i], b = by[(i + 1) % by.length], inside = (p: P2) => cross(a, b, p) >= 0, input = out;
    out = [];
    for (let j = 0; j < input.length; j++) {
      const p = input[j], q = input[(j + 1) % input.length];
      const meet = (): P2 => { const d1 = cross(a, b, p), d2 = cross(a, b, q), t = d1 / (d1 - d2); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
      if (inside(q)) { if (!inside(p)) out.push(meet()); out.push(q); } else if (inside(p)) out.push(meet());
    }
  }
  return out;
}
const boxOf = (p: P2[]): Box2 => [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))];

/** A mesh drawn at all: shown on the way up to its part, its material not hidden or fully clear. */
const drawn = (m: THREE.Mesh, root: THREE.Object3D) => {
  for (let o: THREE.Object3D | null = m; o && o !== root.parent; o = o.parent) if (!o.visible) return false;
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  return mats.some(x => x && x.visible !== false && !(x.transparent && x.opacity <= 0.02));
};

/** A part's own meshes: those under it, leaving out the parts placed inside it (a node's children are nodes of their own). */
function ownMeshes(root: THREE.Object3D, roots: Set<THREE.Object3D>): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh && drawn(o as THREE.Mesh, root)) out.push(o as THREE.Mesh); for (const c of o.children) if (!roots.has(c)) walk(c); };
  walk(root);
  return out;
}

/** A part's box in its own frame, its corners in the world: its footprint (the hull of their x, z) and how high it stands. */
function measure(obj: THREE.Object3D, meshes: THREE.Mesh[]) {
  obj.updateWorldMatrix(true, true);
  const inv = obj.matrixWorld.clone().invert(), local = new THREE.Box3(), m4 = new THREE.Matrix4();
  for (const m of meshes) {
    const im = m as THREE.InstancedMesh;
    let b: THREE.Box3 | null;
    if (im.isInstancedMesh) { im.computeBoundingBox(); b = im.boundingBox; } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b = m.geometry.boundingBox; }
    if (!b || b.isEmpty()) continue;
    // a mesh placed with a broken matrix (a zero-length rod's NaN turn, an endless plane) is left out: one non-finite
    // corner made the whole plan NaN wide, and createImageData threw on it
    const w = b.clone().applyMatrix4(m4.multiplyMatrices(inv, m.matrixWorld));
    if ([w.min.x, w.min.y, w.min.z, w.max.x, w.max.y, w.max.z].every(Number.isFinite)) local.union(w);
  }
  if (local.isEmpty()) return null;
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(i => new THREE.Vector3(i & 1 ? local.max.x : local.min.x, i & 2 ? local.max.y : local.min.y, i & 4 ? local.max.z : local.min.z).applyMatrix4(obj.matrixWorld));
  const poly = hull(corners.map(c => [c.x, c.z] as P2));
  return { poly, box: boxOf(poly), y0: Math.min(...corners.map(c => c.y)), y1: Math.max(...corners.map(c => c.y)) };
}

/** The name of what a mesh is within its part: its own name or its nearest named parent's ("tile-3" for tile-3-top). */
function pieceName(m: THREE.Object3D, root: THREE.Object3D): string {
  const names: string[] = [];
  for (let o: THREE.Object3D | null = m; o && o !== root; o = o.parent) if (o.name) names.push(o.name);
  const tidy = names.find(n => !/-(top|block|mesh|geo)$/i.test(n)) ?? names[0];
  return tidy ?? '';
}

const VERT = `varying float vY;
void main() {
  vec4 p = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  #endif
  vec4 w = modelMatrix * p;
  vY = w.y;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
// height in red and green (16 bits across the frame's height range), which part in blue
const FRAG = `uniform float pid; uniform float y0; uniform float span; varying float vY;
void main() {
  float v = floor(clamp((vY - y0) / span, 0.0, 1.0) * 65535.0);
  gl_FragColor = vec4(floor(v / 256.0) / 255.0, mod(v, 256.0) / 255.0, pid / 255.0, 1.0);
}`;

/**
 * Each shown node's outline on the ground, as the renderer drew it last: the hull of its own meshes' box in world x, z
 * (the composition measures' footprints: does an arrow's tip reach the side of the piece it points at).
 */
export function footprints(r: Renderer3D): Record<string, [number, number][]> {
  const shown = r.shown().filter(x => x.type !== 'camera' && x.type !== 'group'), roots = new Set(shown.map(x => x.obj)), out: Record<string, [number, number][]> = {};
  for (const x of shown) {
    // (its solid meshes: a print, a glow lying on the paper or a line is not where it stands; a node of prints only is its prints)
    const all = ownMeshes(x.obj, roots), solid = all.filter(m => !m.userData.flat && !m.userData.noOwn && !(m as unknown as { isLineSegments2?: boolean }).isLineSegments2);
    const meshes = solid.length ? solid : all, m = meshes.length ? measure(x.obj, meshes) : null;
    if (m) out[x.id] = m.poly.map(([a, b]) => [Math.round(a * 10) / 10, Math.round(b * 10) / 10]);
  }
  return out;
}

/** The plan of the frame the renderer drew last: its picture as a JPEG data URL, and what it measured, in words. */
export function planOf(r: Renderer3D): Plan3D {
  const shown = r.shown().filter(x => x.type !== 'camera' && x.type !== 'group');
  const roots = new Set(shown.map(x => x.obj));
  const parts: Part[] = [];
  for (const x of shown) {
    const meshes = ownMeshes(x.obj, roots), m = meshes.length ? measure(x.obj, meshes) : null;
    if (m && parts.length < 250) parts.push({ id: x.id, type: x.type, obj: x.obj, meshes, ...m, k: parts.length + 1 });
  }
  if (!parts.length) return { jpeg: '', text: 'Plan from above: nothing in the frame to measure.' };
  const all: Box2 = [Math.min(...parts.map(p => p.box[0])), Math.min(...parts.map(p => p.box[1])), Math.max(...parts.map(p => p.box[2])), Math.max(...parts.map(p => p.box[3]))];
  const L = Math.max(all[2] - all[0], all[3] - all[1], 1e-3);
  // what counts as touching, and as room between things, scaled to the world (mm on one board, metres on another)
  const T = L * 0.0025, GAP = L * 0.006, dig = L > 200 ? 0 : L > 20 ? 1 : 2, f = (v: number) => (Math.round(v * 10 ** dig) / 10 ** dig).toString();

  // what each part stands on: of what is under a few points of its footprint, the top nearest its base (a thin board
  // poking into a card's footprint is a few units above its base: what it overlaps, not what it stands on)
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  const others = new Map(parts.map(p => [p, parts.filter(q => q !== p).flatMap(q => q.meshes)]));
  const owner = new Map<THREE.Object3D, Part>();
  for (const p of parts) for (const m of p.meshes) owner.set(m, p);
  const surfaces = new Map<string, Surface>();
  for (const p of parts) {
    const [x0, z0, x1, z1] = p.box, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, dx = (x1 - x0) / 4, dz = (z1 - z0) / 4;
    let best: THREE.Intersection | undefined;
    for (const [x, z] of [[cx, cz], [cx - dx, cz - dz], [cx + dx, cz - dz], [cx - dx, cz + dz], [cx + dx, cz + dz]]) {
      ray.set(new THREE.Vector3(x, p.y1 + T, z), down);
      // the tops under it up to halfway up it: a part sunk into its step still stands on the step
      for (const hit of ray.intersectObjects(others.get(p)!, false)) if (hit.point.y <= p.y0 + Math.max(T * 1.5, (p.y1 - p.y0) / 2) && (!best || Math.abs(p.y0 - hit.point.y) < Math.abs(p.y0 - best.point.y))) best = hit;
    }
    if (!best) continue;
    const q = owner.get(best.object)!, gap = p.y0 - best.point.y;
    p.gap = gap;
    if (gap > T * 1.5) continue;
    q.supports = true;
    const key = best.object.uuid, b = new THREE.Box3().setFromObject(best.object);
    const s = surfaces.get(key) ?? surfaces.set(key, { key, name: `${q.id}${(n => (n ? ` ${n}` : ''))(pieceName(best.object, q.obj))}`, box: [b.min.x, b.min.z, b.max.x, b.max.z], y: b.max.y, parts: [] }).get(key)!;
    s.parts.push(p);
    p.on = s;
  }

  // two parts overlap where their footprints cross at heights both stand at (one standing on the other is not that)
  const over: { a: Part; b: Part; poly: P2[] }[] = [];
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = parts[i], b = parts[j];
    if (a.supports || b.supports) continue;
    if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) <= T) continue;
    const poly = clip(a.poly, b.poly);
    if (poly.length >= 3 && area(poly) > T * T * 4) over.push({ a, b, poly });
  }
  // a part past the edge of what it stands on: how far beyond each side of that surface, where nothing of the same
  // height carries on there (tiles of a flat road laid end to end are one surface to stand on)
  const carries = (p: Part, x: number, z: number) => {
    ray.set(new THREE.Vector3(x, p.y1 + T, z), down);
    return ray.intersectObjects(others.get(p)!, false).some(h => Math.abs(h.point.y - p.on!.y) <= T * 1.5);
  };
  const past = parts.flatMap(p => {
    if (!p.on) return [];
    const [sx0, sz0, sx1, sz1] = p.on.box, [x0, z0, x1, z1] = p.box, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const sides = ([['-x', sx0 - x0, sx0 - (sx0 - x0) / 2, mz], ['+x', x1 - sx1, sx1 + (x1 - sx1) / 2, mz], ['-z', sz0 - z0, mx, sz0 - (sz0 - z0) / 2], ['+z', z1 - sz1, mx, sz1 + (z1 - sz1) / 2]] as [string, number, number, number][])
      .filter(([, d, x, z]) => d > T && !carries(p, x, z)).map(([sd, d]) => [sd, d] as [string, number]);
    return sides.length ? [{ p, sides }] : [];
  });

  // ---- the picture: from straight above, the longer side of the frame across
  const pad = L * 0.05, wx = all[2] - all[0] + 2 * pad, wz = all[3] - all[1] + 2 * pad, across = wx >= wz;
  const long = across ? wx : wz, short = across ? wz : wx, s = Math.min(1500 / long, 640 / short);
  const W = Math.max(64, Math.round(long * s)), H = Math.max(64, Math.round(short * s));
  if (!Number.isFinite(W) || !Number.isFinite(H)) return { jpeg: '', text: `Plan from above: the parts' extent could not be measured (${[long, short].map(v => Math.round(v)).join(' × ')} units).` };
  const y0 = Math.min(...parts.map(p => p.y0)), y1 = Math.max(...parts.map(p => p.y1)), span = Math.max(y1 - y0, 1e-3);
  const cam = new THREE.OrthographicCamera(-long / 2, long / 2, short / 2, -short / 2, 0.01, span + L);
  const cx = (all[0] + all[2]) / 2, cz = (all[1] + all[3]) / 2;
  cam.position.set(cx, y1 + L * 0.1, cz);
  // the frame's longer side across the picture: x to the right with -z up, else -z to the right with +x down
  cam.up.set(across ? 0 : -1, 0, across ? -1 : 0);
  cam.lookAt(cx, y0, cz);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();

  const target = new THREE.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), gl = r.renderer, scene = r.scene;
  const mats = parts.map(p => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { pid: { value: p.k }, y0: { value: y0 }, span: { value: span } } }));
  const kept: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [], hidden: THREE.Object3D[] = [];
  const back = { bg: scene.background, fog: scene.fog, over: scene.overrideMaterial, clear: gl.getClearColor(new THREE.Color()), alpha: gl.getClearAlpha(), rt: gl.getRenderTarget() };
  try {
    for (const p of parts) for (const m of p.meshes) { kept.push([m, m.material]); m.material = mats[p.k - 1]; }
    // only the parts: the look's floor, room and lights stay out, and lines, points and sprites inside parts too
    for (const c of scene.children) if (!roots.has(c) && c.visible) { c.visible = false; hidden.push(c); }
    for (const p of parts) p.obj.traverse(o => { if (o.visible && !(o as THREE.Mesh).isMesh && ((o as THREE.Line).isLine || (o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite)) { o.visible = false; hidden.push(o); } });
    scene.background = null; scene.fog = null; scene.overrideMaterial = null;
    gl.setRenderTarget(target); gl.setClearColor(0x000000, 0); gl.clear();
    gl.render(scene, cam);
    gl.readRenderTargetPixels(target, 0, 0, W, H, px);
  } finally {
    for (const [m, mat] of kept) m.material = mat;
    for (const o of hidden) o.visible = true;
    scene.background = back.bg; scene.fog = back.fog; scene.overrideMaterial = back.over;
    gl.setRenderTarget(back.rt); gl.setClearColor(back.clear, back.alpha);
    target.dispose(); for (const m of mats) m.dispose();
  }

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!, img = c.createImageData(W, H), d = img.data;
  const hue = (p: Part) => (p.k * 137.508) % 360;
  const rgb = (h: number, sat: number, l: number): [number, number, number] => {
    const a = sat * Math.min(l, 1 - l), k = (n: number) => (n + h / 30) % 12, ch = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
    return [ch(0), ch(8), ch(4)];
  };
  const byK = new Map(parts.map(p => [p.k, p]));
  // read back bottom row first: row y of the picture is row H - 1 - y of the pixels
  const at = (x: number, y: number) => { const i = ((H - 1 - y) * W + x) * 4; return px[i + 3] ? { k: px[i + 2], h: y0 + (px[i] * 256 + px[i + 1]) / 65535 * span } : null; };
  const sup = parts.filter(p => p.supports), sy0 = sup.length ? Math.min(...sup.map(p => p.y0)) : y0, sy1 = sup.length ? Math.max(...sup.map(p => p.y1)) : y1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4, a = at(x, y);
    let col: [number, number, number] = [238, 233, 222];
    if (a) {
      const p = byK.get(a.k);
      if (p?.supports) { const v = 0.52 + 0.4 * Math.max(0, Math.min(1, (a.h - sy0) / Math.max(sy1 - sy0, 1e-3))); col = [Math.round(255 * v), Math.round(255 * v), Math.round(250 * v)]; }
      else if (p) col = rgb(hue(p), 0.55, 0.6 + 0.12 * Math.max(-1, Math.min(1, (a.h - p.y0) / Math.max(p.y1 - p.y0, 1e-3) - 0.5)));
      // an edge: another part next to it, or a step in height (a riser, a part's rim)
      const r1 = x + 1 < W ? at(x + 1, y) : a, d1 = y + 1 < H ? at(x, y + 1) : a;
      const edge = [r1, d1].some(n => !n || n.k !== a.k || Math.abs(n.h - a.h) > T);
      if (edge) col = col.map(v => Math.round(v * 0.35)) as [number, number, number];
    }
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  const toPx = (x: number, z: number): P2 => { const v = new THREE.Vector3(x, y0, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const path = (poly: P2[]) => { c.beginPath(); poly.forEach((q, i) => { const [x, y] = toPx(q[0], q[1]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); };
  const rectPoly = (b: Box2): P2[] => [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]];
  // the crowded surfaces outlined; each part's footprint; then overlaps and overhangs on top
  const crowded = [...new Set([...over.flatMap(o => [o.a.on, o.b.on]), ...past.map(x => x.p.on)].filter((x): x is Surface => !!x))].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  c.lineWidth = 2; c.setLineDash([7, 5]); c.strokeStyle = 'rgba(210,110,0,.95)';
  for (const sfc of crowded) { path(rectPoly(sfc.box)); c.stroke(); }
  c.setLineDash([5, 3]); c.lineWidth = 1.5;
  for (const p of parts) if (!p.supports) { c.strokeStyle = `hsl(${hue(p)} 60% 28%)`; path(p.poly); c.stroke(); }
  c.setLineDash([]);
  for (const x of past) {
    c.save();
    // the footprint outside its surface: the whole picture less the surface, as the clip
    c.beginPath(); c.rect(0, 0, W, H);
    const sb = rectPoly(x.p.on!.box).map(q => toPx(q[0], q[1]));
    c.moveTo(sb[0][0], sb[0][1]); for (const q of sb.slice(1)) c.lineTo(q[0], q[1]); c.closePath();
    c.clip('evenodd');
    c.fillStyle = 'rgba(255,130,0,.6)'; path(x.p.poly); c.fill();
    c.restore();
  }
  for (const o of over) { c.fillStyle = 'rgba(225,25,25,.55)'; c.strokeStyle = 'rgb(200,0,0)'; c.lineWidth = 2; path(o.poly); c.fill(); c.stroke(); }
  // names: each part's at the middle of its footprint, each crowded surface's at its corner
  const label = (text: string, x: number, y: number, size: number, color = '#111', align: CanvasTextAlign = 'center') => {
    c.font = `600 ${size}px system-ui, sans-serif`; c.textAlign = align; c.textBaseline = 'middle';
    c.lineWidth = 3.5; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y);
  };
  for (const p of parts) if (!p.supports) { const [x, y] = toPx((p.box[0] + p.box[2]) / 2, (p.box[1] + p.box[3]) / 2); label(p.id, x, y, 12); }
  for (const sfc of crowded) { const q = rectPoly(sfc.box).map(v => toPx(v[0], v[1])), x = Math.min(...q.map(v => v[0])), y = Math.min(...q.map(v => v[1])); label(sfc.name, x + 6, y + 10, 11, 'rgb(170,80,0)', 'left'); }
  // how the picture lies, and a scale
  const way = across ? '+x →   −z ↑' : '−z →   +x ↓';
  label(`from straight above   ${way}   red: overlap   orange: past its surface's edge`, W / 2, H - 12, 12, '#333');
  const nice = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].filter(n => n <= long * 0.2).pop() ?? long * 0.1;
  const bar = nice * s;
  c.fillStyle = '#222'; c.fillRect(12, 14, bar, 3); c.fillRect(12, 9, 1.5, 13); c.fillRect(12 + bar - 1.5, 9, 1.5, 13);
  label(`${f(nice)}`, 12 + bar / 2, 30, 11);

  // ---- in words
  const name = (p: Part) => (p.id === p.type ? p.id : `${p.id} (${p.type})`);
  const lines = [`The plan from straight above (measured, in world units; the picture: ${across ? '+x to the right, −z up' : '−z to the right, +x down'}; red where parts overlap, orange where a part runs past the edge of what it stands on, crowded surfaces outlined in orange dashes; "need" lines: the room a surface needs for what stands on it):`];
  if (over.length) lines.push(`Overlapping: ${over.map(o => { const b = boxOf(o.poly); return `${o.a.id} and ${o.b.id}, ${f(b[2] - b[0])} × ${f(b[3] - b[1])} (x × z)`; }).join('; ')}.`);
  if (past.length) lines.push(`Past the edge of what it stands on: ${past.map(x => `${x.p.id} ${x.sides.map(([sd, v]) => `${f(v)} past the ${sd} edge`).join(', ')} of ${x.p.on!.name}`).join('; ')}.`);
  const floating = parts.filter(p => p.gap !== undefined && p.gap > T * 1.5), sunk = parts.filter(p => p.gap !== undefined && p.gap < -T * 1.5);
  if (floating.length) lines.push(`Floating: ${floating.map(p => `${p.id} ${f(p.gap!)} above what is under it`).join('; ')}.`);
  if (sunk.length) lines.push(`Sunk into what is under it: ${sunk.map(p => `${p.id} by ${f(-p.gap!)}`).join('; ')}.`);
  // what each crowded surface would need for what stands on it to sit apart
  for (const sfc of crowded) {
    const ps = sfc.parts, sw = sfc.box[2] - sfc.box[0], sd = sfc.box[3] - sfc.box[1];
    const ex = ps.map(p => p.box[2] - p.box[0]), ez = ps.map(p => p.box[3] - p.box[1]), sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
    const head = `${sfc.name}, x ${f(sfc.box[0])}…${f(sfc.box[2])}, z ${f(sfc.box[1])}…${f(sfc.box[3])} (${f(sw)} × ${f(sd)}), under ${ps.map(p => `${name(p)} at x ${f(p.box[0])}…${f(p.box[2])}, z ${f(p.box[1])}…${f(p.box[3])}`).join(', ')}`;
    if (ps.length > 4) { lines.push(`${head}: they take ${f(Math.max(...ps.map(p => p.box[2])) - Math.min(...ps.map(p => p.box[0])))} × ${f(Math.max(...ps.map(p => p.box[3])) - Math.min(...ps.map(p => p.box[1])))} together.`); continue; }
    const gaps = GAP * (ps.length - 1) + 2 * GAP;
    const alongX: P2 = [sum(ex) + gaps, Math.max(...ez) + 2 * GAP], alongZ: P2 = [Math.max(...ex) + 2 * GAP, sum(ez) + gaps];
    const more = (n: P2) => [n[0] > sw ? `${f(n[0] - sw)} more on x` : '', n[1] > sd ? `${f(n[1] - sd)} more on z` : ''].filter(Boolean).join(', ') || 'fits';
    lines.push(`${head}: set apart, ${f(GAP)} round each, they need ${f(alongX[0])} × ${f(alongX[1])} side by side on x (${more(alongX)}), ${f(alongZ[0])} × ${f(alongZ[1])} one behind another on z (${more(alongZ)}).`);
  }
  if (lines.length === 1) lines.push(`Nothing overlaps, and every part stands within what it stands on (${surfaces.size} surface${surfaces.size === 1 ? '' : 's'}).`);
  else if (!crowded.length) lines.push(`Every surface holds what stands on it (${surfaces.size}).`);
  else if (surfaces.size > crowded.length) lines.push(`The other ${surfaces.size - crowded.length} surface${surfaces.size - crowded.length === 1 ? '' : 's'} hold what stands on them.`);
  return { jpeg: canvas.toDataURL('image/jpeg', 0.9), text: lines.join('\n') };
}
