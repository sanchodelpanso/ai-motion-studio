// The owner map of a 3D frame (docs/staging-checks/1-measures.md, A1): which node shows in every cell of the picture,
// and for each node how much of it the frame shows, how much lies past the frame's edge, and which other nodes cover
// the rest. The review measures had only each node's bounding rectangle and five rays through it (Renderer3D.nodes):
// in an isometric look two pieces side by side overlap as rectangles, and a crowd standing behind a phone was dropped
// as "covered" with nothing said (AI app v2, 2026-11-27: 33 comments, a third of them overlaps and hidden things).
// Each node is drawn in a colour of its own, once with everything (who shows where) and once alone (all of it), in a
// view a margin wider than the frame (how much of it the frame cuts off). Prints own only where they print; light
// (sprites, halos), drawn lines and the look's own world (the paper) own nothing.
import * as THREE from 'three';
import type { Renderer3D } from './render3d.ts';
import type { FrameState, LayerState } from './types.ts';

/** One node in one frame, measured in cells of the owner grid. */
export interface OwnNode {
  id: string; type: string;
  /** cells its silhouette covers drawn alone (nothing in front of it), in the frame and the margin round it */
  full: number;
  /** of those, inside the frame */
  inFrame: number;
  /** cells of the frame where it is what shows, with everything drawn */
  seen: number;
  /** who covers it: cells of its in-frame silhouette that show another node, by that node's id */
  by: Record<string, number>;
  /** the bounds of its silhouette in frame px, [x, y, w, h]; may run past the frame */
  box: [number, number, number, number];
  /** the bounds and the middle of what shows of it, frame px; left out when nothing shows */
  seenBox?: [number, number, number, number];
  centre?: [number, number];
  /** kept in place on the frame whatever the camera does (params.top or params.hud): a status tag */
  held?: true;
  /** its share of the frame's attention, 0–1 (attention.ts) */
  weight?: number;
  /** what shows of it as a 4 × 4 grid of mean Lab over its seen box (attention.ts): has it changed between two frames */
  sig?: number[];
  /** the share of the frame where it shows and moved since the moment before (attention.ts, with motion): a change seen */
  move?: number;
}
/** How far apart two nodes are in the picture: the least distance from what shows of `a` to all of `b`, frame px. */
export interface OwnGap { a: string; b: string; px: number; behind: boolean }
export interface OwnFrame {
  /** the frame in cells, [columns, rows] */
  grid: [number, number];
  /** the margin drawn round the frame, as a share of it */
  pad: number;
  nodes: OwnNode[];
  /** the share of the frame no node shows in (paper, shadows, glows, lines) */
  free: number;
  /** the pairs asked for (OwnOpts.pairs), measured */
  gaps?: OwnGap[];
  /** meshes left out because the pass could not draw them, named once each */
  skipped?: string[];
}
/** The frame's owners kept in the page for attention.ts: 0 nothing, k the node nodes[k - 1]; frame cells, rows from the top. */
export interface OwnMap { frame: OwnFrame; owner: Uint16Array; held: Uint8Array }
export interface OwnOpts { long?: number; pad?: number; pairs?: [string, string][] }

// ---- the id material: a node's colour where it draws, its prints' clear pixels left out

const VERT = THREE.ShaderLib.depth.vertexShader
  .replace('void main() {', 'uniform mat3 uvT;\nvarying vec2 vOwnUv;\nvoid main() {\n\tvOwnUv = ( uvT * vec3( uv, 1.0 ) ).xy;');
// (peel: a second pass over the first one's picture, `front`, of `fres` px: what the first showed in a cell is left
// out there, so the node behind it shows: who hides whom, in two draws however many nodes there are)
const FRAG = `uniform vec3 idc; uniform sampler2D omap; uniform float useMap; uniform float cut; uniform float oOpacity;
uniform sampler2D front; uniform vec2 fres; uniform float peel;
varying vec2 vOwnUv;
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  if (useMap > 0.5) { if (texture2D(omap, vOwnUv).a * oOpacity < cut) discard; }
  if (peel > 0.5) { vec4 f = texture2D(front, gl_FragCoord.xy / fres); if (f.a > 0.5 && distance(f.rg, idc.rg) < 0.002) discard; }
  #include <logdepthbuf_fragment>
  gl_FragColor = vec4(idc, 1.0);
}`;

type AnyMat = THREE.Material & { map?: THREE.Texture | null; alphaTest?: number; opacity: number };
function idMaterial(k: number, src: AnyMat): THREE.ShaderMaterial {
  const map = src.map ?? null, useMap = !!map && (src.transparent || (src.alphaTest ?? 0) > 0);
  if (map?.matrixAutoUpdate) map.updateMatrix();
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG,
    uniforms: {
      idc: { value: new THREE.Color((k & 255) / 255, (k >> 8) / 255, 0) }, omap: { value: useMap ? map : null }, useMap: { value: useMap ? 1 : 0 },
      cut: { value: Math.max(0.5, src.alphaTest ?? 0) }, oOpacity: { value: src.opacity ?? 1 }, uvT: { value: useMap ? map!.matrix.clone() : new THREE.Matrix3() },
      front: { value: null }, fres: { value: new THREE.Vector2(1, 1) }, peel: { value: 0 },
    },
    side: src.side, transparent: src.transparent, depthTest: src.depthTest, depthWrite: src.depthWrite, depthFunc: src.depthFunc,
    polygonOffset: src.polygonOffset, polygonOffsetFactor: src.polygonOffsetFactor, polygonOffsetUnits: src.polygonOffsetUnits,
    blending: THREE.NoBlending, toneMapped: false, fog: false, lights: false,
  });
}

const isLight = (o: THREE.Object3D) => {
  const x = o as THREE.Object3D & { isSprite?: boolean; isLine?: boolean; isPoints?: boolean; isLineSegments2?: boolean; isLine2?: boolean };
  return !!(x.isSprite || x.isLine || x.isPoints || x.isLineSegments2 || x.isLine2);
};
const hasCanvasMap = (m: AnyMat) => { const img = m.map?.image as { getContext?: unknown } | undefined; return !!img && typeof img.getContext === 'function'; };
/** Whether a mesh's material makes it a thing that can own cells (not light, not a clear pane, not faded below half). */
function owns(mesh: THREE.Mesh, mats: AnyMat[]): boolean {
  if (mesh.userData.own) return true;
  if (mesh.userData.noOwn) return false;
  const shown = mats.filter(m => m && m.visible !== false);
  if (!shown.length) return false;
  return shown.some(m => {
    if (m.blending === THREE.AdditiveBlending) return false;
    if (!m.map && m.opacity < 0.5) return false;
    // a pane that writes no depth and prints nothing: a pool of light, a tint
    if (m.transparent && !m.depthWrite && !hasCanvasMap(m) && !(m.map && m.opacity >= 0.5)) return false;
    return true;
  });
}

/** Each node's alpha (times its parents') and whether it shows at all yet, from the frame's layers. */
function layerInfo(layers: LayerState[]): Map<string, { a: number; on: boolean; type: string; held: boolean }> {
  const out = new Map<string, { a: number; on: boolean; type: string; held: boolean }>();
  const walk = (ls: LayerState[], up: number) => {
    for (const l of ls) {
      const a = up * (l.at?.a ?? 1), reveal = l.ch?.write ?? l.ch?.draw;
      const on = !(reveal !== undefined && reveal <= 0.001 && !l.children.length) && !((l.ch?.erase ?? 0) >= 0.999);
      // held: kept on the frame whatever the camera does (a pill's top: 1, a part's hud); a block's top is its words
      out.set(l.id, { a, on, type: l.type, held: l.params?.hud === true || l.params?.hud === 1 || l.params?.top === 1 || l.params?.top === true });
      walk(l.children, a);
    }
  };
  walk(layers, 1);
  return out;
}

/** The least distance (in cells) from any cell set in `from` to each cell, by a two-pass 3-4 chamfer (÷3 to cells). */
function chamfer(mask: Uint8Array, w: number, h: number): Float32Array {
  const INF = 1e9, d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = mask[i] ? 0 : INF;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; let v = d[i];
    if (x > 0) v = Math.min(v, d[i - 1] + 3);
    if (y > 0) { v = Math.min(v, d[i - w] + 3); if (x > 0) v = Math.min(v, d[i - w - 1] + 4); if (x < w - 1) v = Math.min(v, d[i - w + 1] + 4); }
    d[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; let v = d[i];
    if (x < w - 1) v = Math.min(v, d[i + 1] + 3);
    if (y < h - 1) { v = Math.min(v, d[i + w] + 3); if (x < w - 1) v = Math.min(v, d[i + w + 1] + 4); if (x > 0) v = Math.min(v, d[i + w - 1] + 4); }
    d[i] = v;
  }
  for (let i = 0; i < d.length; i++) d[i] /= 3;
  return d;
}

/** The world dressed for an id pass: every node that can own cells drawn flat in a colour of its own, the rest out of the pass. */
export interface IdPass {
  /** the nodes in the pass, in the order of their colours: nodes[k - 1] draws as k (red its low byte, green its high) */
  nodes: { id: string; type: string; obj: THREE.Object3D }[];
  index: Map<string, number>;
  /** each node's meshes, by its colour: hide the others' to draw one alone */
  meshesOf: Map<number, THREE.Mesh[]>;
  /** each node's alpha and whether it shows at all yet */
  info: Map<string, { a: number; on: boolean; type: string; held: boolean }>;
  /** meshes left out because the pass could not dress them */
  skipped: Set<string>;
  /** Puts back every material and visibility the pass changed. */
  restore(): void;
}

/**
 * Dresses the world the renderer drew last for an id pass (the same frame state): the caller draws it with no sky, fog
 * or shadow update, reads who shows where, and calls restore. `least`: the alpha from which a node is in the pass (0.5:
 * what is mostly there). `keep`: id materials kept from pass to pass, by mesh (never by the material they stand in for:
 * a look shares one material between the meshes of many nodes), for a view that draws the pass every frame (a new
 * shader material a mesh a frame is compiled a frame); left out, they are made and let go. `thing`: a node told apart
 * into the things it is made of (a lesson's stage is one node a place: its crane, its truck): the id of the thing an
 * object of a node belongs to, null for the node itself; each thing joins `nodes` under that id, type "thing".
 * `sprites`: a picture on a sprite (a drawn tree) owns where it prints, drawn for the pass as a plane facing the
 * camera; all of them, or those it says yes to. `lines: false`: drawn lines own nothing.
 */
export interface IdPassOpts { least?: number; keep?: WeakMap<THREE.Object3D, THREE.ShaderMaterial[]>; thing?: (x: THREE.Object3D, node: string) => string | null; sprites?: boolean | ((s: THREE.Sprite) => boolean); lines?: boolean }
const SPRITE_PLANE = new THREE.PlaneGeometry(1, 1);
export function idPass(r: Renderer3D, state: FrameState, o: IdPassOpts = {}): IdPass {
  const info = layerInfo(state.layers), least = o.least ?? 0.5;
  const shown = r.shown().filter(x => x.type !== 'camera' && x.type !== 'group');
  const rootOf = new Map<THREE.Object3D, string>(shown.map(x => [x.obj, x.id]));
  const nodes = shown.filter(x => { const i = info.get(x.id); return !!i && i.a >= least && i.on; });
  const index = new Map<string, number>(nodes.map((x, k) => [x.id, k + 1]));
  const meshesOf = new Map<number, THREE.Mesh[]>(), hidden: THREE.Object3D[] = [], swapped: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [], made: THREE.Material[] = [];
  const skipped = new Set<string>();
  const ownerUp = (x: THREE.Object3D) => { for (let p: THREE.Object3D | null = x; p; p = p.parent) { const id = rootOf.get(p); if (id) return id; } return null; };
  const proxies: THREE.Mesh[] = [];
  /** The colour of what an object of the node `id` belongs to: the node's, or its thing's (given one the first time it is met). */
  const colourOf = (x: THREE.Object3D, id: string | null): number | undefined => {
    const k = id ? index.get(id) : undefined;
    if (!k || !o.thing) return k;
    const t = o.thing(x, id!);
    if (!t) return k;
    const had = index.get(t);
    if (had) return had;
    nodes.push({ id: t, type: 'thing', obj: x }); index.set(t, nodes.length);
    return nodes.length;
  };
  const restore = () => {
    for (const p of proxies) r.scene.remove(p);
    proxies.length = 0;
    for (const [m, mat] of swapped) { m.material = mat; m.visible = true; }
    for (const ms of meshesOf.values()) for (const m of ms) m.visible = true;
    for (const x of hidden) x.visible = true;
    for (const m of made) m.dispose();
    swapped.length = 0; hidden.length = 0; made.length = 0;
  };
  /** A mesh's material's id material in the colour k: made, or the one kept for it brought up to what the material is now. */
  const dressed = (k: number, src: AnyMat, mesh: THREE.Mesh, slot: number): THREE.ShaderMaterial => {
    const row = o.keep ? o.keep.get(mesh) ?? o.keep.set(mesh, []).get(mesh)! : null, had = row?.[slot];
    if (!had || had.userData.src !== src) {
      had?.dispose();
      const s = idMaterial(k, src);
      if (row) { s.userData.src = src; row[slot] = s; } else made.push(s);
      return s;
    }
    const map = src.map ?? null, useMap = !!map && (src.transparent || (src.alphaTest ?? 0) > 0), u = had.uniforms;
    if (map?.matrixAutoUpdate) map.updateMatrix();
    (u.idc.value as THREE.Color).setRGB((k & 255) / 255, (k >> 8) / 255, 0); u.omap.value = useMap ? map : null; u.useMap.value = useMap ? 1 : 0;
    u.cut.value = Math.max(0.5, src.alphaTest ?? 0); u.oOpacity.value = src.opacity ?? 1; if (useMap) (u.uvT.value as THREE.Matrix3).copy(map!.matrix);
    had.side = src.side; had.transparent = src.transparent; had.depthTest = src.depthTest; had.depthWrite = src.depthWrite;
    return had;
  };
  try {
    // what owns: each node's meshes in its colour; everything else out of the pass
    r.scene.updateMatrixWorld();
    r.scene.traverse(x => {
      if (!x.visible) return;
      // a drawn line of a node (a path's dashes, an outline) owns its cells, in a copy of its own line material (its
      // width and dashes kept) in the node's colour; sprites, points and lines of nobody own nothing
      const ln = x as THREE.Object3D & { isLineSegments2?: boolean; isLine2?: boolean; material?: THREE.Material & { color?: THREE.Color } };
      if ((ln.isLineSegments2 || ln.isLine2) && ln.material?.color) {
        const id = ownerUp(x), k = o.lines === false ? undefined : colourOf(x, id);
        if (k) {
          const c = ln.material.clone() as THREE.Material & { color: THREE.Color; toneMapped: boolean };
          c.color.setRGB((k & 255) / 255, (k >> 8) / 255, 0, THREE.LinearSRGBColorSpace); c.blending = THREE.NoBlending; c.transparent = false; c.toneMapped = false;
          made.push(c); swapped.push([x as THREE.Mesh, ln.material]); (x as THREE.Mesh).material = c;
          (meshesOf.get(k) ?? meshesOf.set(k, []).get(k)!).push(x as THREE.Mesh); return;
        }
      }
      // a sprite's picture, for a pass that asks for it: a plane where the sprite draws (its centre, turn and size, facing the camera)
      const sp = x as THREE.Sprite;
      if (o.sprites && sp.isSprite && sp.material?.map && sp.material.opacity >= 0.5 && sp.material.blending !== THREE.AdditiveBlending && (o.sprites === true || o.sprites(sp))) {
        const k = colourOf(x, ownerUp(x));
        if (k) {
          try {
            const p = new THREE.Mesh(SPRITE_PLANE, dressed(k, sp.material as AnyMat, sp as unknown as THREE.Mesh, 0));
            const at = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
            sp.matrixWorld.decompose(at, q, sc);
            r.camera.getWorldQuaternion(q);
            p.matrix.compose(at, q, new THREE.Vector3(1, 1, 1))
              .multiply(new THREE.Matrix4().makeRotationZ(sp.material.rotation))
              .multiply(new THREE.Matrix4().makeScale(sc.x, sc.y, 1))
              .multiply(new THREE.Matrix4().makeTranslation(0.5 - sp.center.x, 0.5 - sp.center.y, 0));
            p.matrixAutoUpdate = false; p.renderOrder = sp.renderOrder; p.frustumCulled = false;
            proxies.push(p);
            (meshesOf.get(k) ?? meshesOf.set(k, []).get(k)!).push(p);
          } catch (e) { skipped.add(`${sp.name || 'sprite'} (${(e as Error).message})`); }
        }
      }
      if (isLight(x)) { x.visible = false; hidden.push(x); return; }
      const m = x as THREE.Mesh;
      if (!m.isMesh) return;
      const id = ownerUp(m), k = colourOf(m, id), mats = (Array.isArray(m.material) ? m.material : [m.material]) as AnyMat[];
      if (!k || !owns(m, mats)) { m.visible = false; hidden.push(m); return; }
      try {
        const ids = mats.map((mt, slot) => dressed(k, mt, m, slot));
        swapped.push([m, m.material]); m.material = Array.isArray(m.material) ? ids : ids[0];
        (meshesOf.get(k) ?? meshesOf.set(k, []).get(k)!).push(m);
      } catch (e) { m.visible = false; hidden.push(m); skipped.add(`${m.name || m.type} (${(e as Error).message})`); }
    });
    for (const p of proxies) r.scene.add(p);
  } catch (e) { restore(); throw e; }
  return { nodes, index, meshesOf, info, skipped, restore };
}

/**
 * The owner map of the frame the renderer drew last (call it after drawing, with the same frame state): `long` cells
 * along the frame's longer side (320), a margin of `pad` (0.25) of the frame round it, and the distances between the
 * pairs asked for. Puts back every material, visibility and renderer state it changes.
 */
export function ownOf(r: Renderer3D, state: FrameState, o: OwnOpts = {}): OwnMap {
  const [FW, FH] = r.framePx, long = o.long ?? 320, pad = o.pad ?? 0.25;
  const gw = FW >= FH ? long : Math.max(8, Math.round(long * FW / FH)), gh = FW >= FH ? Math.max(8, Math.round(long * FH / FW)) : long;
  const ox = Math.round(gw * pad), oy = Math.round(gh * pad), tw = gw + 2 * ox, th = gh + 2 * oy;
  const gl = r.renderer, scene = r.scene, cam = r.camera;
  const back = { bg: scene.background, fog: scene.fog, over: scene.overrideMaterial, clear: gl.getClearColor(new THREE.Color()), alpha: gl.getClearAlpha(), rt: gl.getRenderTarget(), auto: gl.shadowMap.autoUpdate, view: (cam as THREE.PerspectiveCamera).view ? { ...(cam as THREE.PerspectiveCamera).view! } : null };
  const pass = idPass(r, state), { nodes: eligible, index, meshesOf, info, skipped } = pass;
  const target = new THREE.WebGLRenderTarget(tw, th, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const px = new Uint8Array(tw * th * 4), all = new Uint16Array(tw * th);
  const read = (into: Uint16Array) => { gl.readRenderTargetPixels(target, 0, 0, tw, th, px); for (let y = 0; y < th; y++) { const row = (th - 1 - y) * tw; for (let x = 0; x < tw; x++) { const i = (row + x) * 4; into[y * tw + x] = px[i + 3] ? px[i] | (px[i + 1] << 8) : 0; } } };
  const nodes: OwnNode[] = [], alone = new Map<string, Uint8Array>();
  const want = new Set((o.pairs ?? []).map(p => p[1]));
  try {
    scene.background = null; scene.fog = null; scene.overrideMaterial = null;
    gl.shadowMap.autoUpdate = false;
    cam.setViewOffset(gw, gh, -ox, -oy, tw, th); cam.updateProjectionMatrix();
    gl.setRenderTarget(target); gl.setClearColor(0x000000, 0);
    gl.clear(); gl.render(scene, cam); read(all);
    // each node alone: all of its silhouette, and who shows in its place with everything drawn
    const mine = new Uint16Array(tw * th);
    for (const x of eligible) {
      const k = index.get(x.id)!, own = meshesOf.get(k);
      if (!own?.length) continue;
      for (const [kk, ms] of meshesOf) for (const m of ms) m.visible = kk === k;
      gl.clear(); gl.render(scene, cam); read(mine);
      let full = 0, inFrame = 0, seen = 0, bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity, sx0 = Infinity, sy0 = Infinity, sx1 = -Infinity, sy1 = -Infinity, cx = 0, cy = 0;
      const by: Record<string, number> = {}, mask = want.has(x.id) ? new Uint8Array(tw * th) : null;
      for (let y = 0; y < th; y++) for (let xx = 0; xx < tw; xx++) {
        const i = y * tw + xx;
        if (mine[i] !== k) continue;
        full++; if (mask) mask[i] = 1;
        if (xx < bx0) bx0 = xx; if (xx > bx1) bx1 = xx; if (y < by0) by0 = y; if (y > by1) by1 = y;
        if (xx < ox || xx >= ox + gw || y < oy || y >= oy + gh) continue;
        inFrame++;
        const w = all[i];
        if (w === k || w === 0) { seen++; cx += xx - ox + 0.5; cy += y - oy + 0.5; if (xx < sx0) sx0 = xx; if (xx > sx1) sx1 = xx; if (y < sy0) sy0 = y; if (y > sy1) sy1 = y; }
        else { const who = eligible[w - 1]?.id ?? '?'; by[who] = (by[who] ?? 0) + 1; }
      }
      // (a word's ink is thin: a few cells are enough to be a thing on the frame)
      if (full < 3) continue;
      if (mask) alone.set(x.id, mask);
      const kx = FW / gw, ky = FH / gh, r1 = (v: number) => Math.round(v);
      const n: OwnNode = { id: x.id, type: x.type, full, inFrame, seen, by, box: [r1((bx0 - ox) * kx), r1((by0 - oy) * ky), r1((bx1 - bx0 + 1) * kx), r1((by1 - by0 + 1) * ky)] };
      if (seen) { n.seenBox = [r1((sx0 - ox) * kx), r1((sy0 - oy) * ky), r1((sx1 - sx0 + 1) * kx), r1((sy1 - sy0 + 1) * ky)]; n.centre = [r1(cx / seen * kx), r1(cy / seen * ky)]; }
      if (info.get(x.id)?.held) n.held = true;
      nodes.push(n);
    }
  } finally {
    pass.restore();
    scene.background = back.bg; scene.fog = back.fog; scene.overrideMaterial = back.over;
    gl.setRenderTarget(back.rt); gl.setClearColor(back.clear, back.alpha); gl.shadowMap.autoUpdate = back.auto;
    if (back.view?.enabled) cam.setViewOffset(back.view.fullWidth, back.view.fullHeight, back.view.offsetX, back.view.offsetY, back.view.width, back.view.height); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    target.dispose();
  }
  // the frame's cells: who shows there (the node's place in `nodes`, from 1), and the held nodes' cells
  const at = new Map(nodes.map((n, i) => [index.get(n.id)!, i + 1])), owner = new Uint16Array(gw * gh), held = new Uint8Array(gw * gh);
  let free = 0;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const k = all[(y + oy) * tw + x + ox], j = k ? at.get(k) ?? 0 : 0, i = y * gw + x;
    owner[i] = j; if (!j) free++; else if (nodes[j - 1].held) held[i] = 1;
  }
  const frame: OwnFrame = { grid: [gw, gh], pad, nodes, free: Math.round(free / (gw * gh) * 1000) / 1000, ...(skipped.size && { skipped: [...skipped].slice(0, 8) }) };
  // the pairs: from what shows of a to all of b (b drawn alone), and whether a lies behind b (higher on the screen)
  if (o.pairs?.length) {
    const gaps: OwnGap[] = [], dist = new Map<string, Float32Array>();
    for (const [a, b] of o.pairs) {
      const na = nodes.find(n => n.id === a), nb = nodes.find(n => n.id === b), mb = alone.get(b), ka = at.get(index.get(a) ?? -1);
      if (!na || !nb || !mb || !ka || !na.seen) continue;
      const d = dist.get(b) ?? dist.set(b, chamfer(mb, tw, th)).get(b)!;
      let best = Infinity;
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (owner[y * gw + x] === ka) { const v = d[(y + oy) * tw + x + ox]; if (v < best) best = v; }
      if (!Number.isFinite(best)) continue;
      const behind = !!na.centre && na.centre[1] < nb.box[1] + nb.box[3] * 0.4;
      gaps.push({ a, b, px: Math.round(best * FW / gw), behind });
    }
    frame.gaps = gaps;
  }
  return { frame, owner, held };
}
