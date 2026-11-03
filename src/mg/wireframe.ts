// The wireframe view: a frame of a graph drawn with no component code, every node as its box where evaluate puts it.
// A node not on screen (before its entrance, after its exit, or faded out) is a dashed outline; one coming in or going
// draws its box as far as it has come; its scale, turn and any channel in motion are written beside it. Through the
// camera it is the frame as the viewer sees it; from the world it is the whole stage with the camera's frame moving
// over it. It returns each node's outline on the canvas, to pick a node by.
import { SCREEN_KIT } from './kit.ts';
import type { FrameState, LayerState, View } from './types.ts';

export interface WireOptions {
  /** camera: through the scene's camera; world: the stage seen from `world`, with the camera's frame drawn on it. */
  mode: 'camera' | 'world';
  world?: View;
  selected?: string | null;
  /** Draw only these boxes: the rest show as faint outlines. */
  only?: Set<string> | null;
  /** The canvas background; transparent when false (a box drawn over a render). */
  background?: boolean;
}
/** A node's outline on the canvas, in frame px (1600 × 900). */
export interface Hit { id: string; pts: [number, number][] }

const W = 1600, H = 900;
const SELECT = '#e8603c', CAMERA = '#a58bd8', GRID = '#ffffff10', BG = '#111418', TEXT = '#e9eaec', MUTED = '#9aa2ad';
/** A steady colour per component type. */
export function typeColour(type: string) {
  let h = 0;
  for (let i = 0; i < type.length; i++) h = (h * 31 + type.charCodeAt(i)) >>> 0;
  return `hsl(${h % 360} 62% 66%)`;
}
const viewMatrix = ([x, y, z]: View) => new DOMMatrix().translate(W / 2, H / 2).scale(z, z).translate(-x, -y);
const apply = (m: DOMMatrix, x: number, y: number): [number, number] => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];

/** A view of the stage that holds every box the scene shows at the given frames, and the camera's frame in each. */
export function worldView(frames: FrameState[]): View {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x: number, y: number) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const f of frames) {
    const [cx, cy, z] = f.view;
    add(cx - W / 2 / z, cy - H / 2 / z); add(cx + W / 2 / z, cy + H / 2 / z);
    const walk = (l: LayerState, m: DOMMatrix) => {
      const k = m.translate(l.at.x, l.at.y).rotate(l.at.rot * 180 / Math.PI).scale(l.at.sc, l.at.sc), [bx, by, bw, bh] = l.box;
      if (bw > 0 && bh > 0 && l.space === 'world') for (const [px, py] of [[bx, by], [bx + bw, by + bh], [bx + bw, by], [bx, by + bh]]) add(...apply(k, px, py));
      l.children.forEach(c => walk(c, k));
    };
    f.layers.forEach(l => walk(l, new DOMMatrix()));
  }
  if (!isFinite(x0)) return [W / 2, H / 2, 1];
  const z = Math.min(W / ((x1 - x0) * 1.08), H / ((y1 - y0) * 1.12));
  return [(x0 + x1) / 2, (y0 + y1) / 2, z];
}

/** The in-progress channels worth writing beside a box: progress strictly between rest states. */
const moving = (l: LayerState) => Object.entries(l.ch).filter(([k, v]) => k !== 'in' && v > 0.001 && v < 0.999 && Math.abs(v - Math.round(v)) > 0.001);

export function paintWireframe(c: CanvasRenderingContext2D, frame: FrameState, o: WireOptions): Hit[] {
  const hits: Hit[] = [], cam = viewMatrix(frame.view), eye = o.mode === 'world' ? viewMatrix(o.world ?? frame.view) : cam;
  const base = c.getTransform();
  c.save();
  if (o.background !== false) { c.fillStyle = BG; c.fillRect(0, 0, W, H); }
  // the stage's grid, every 100 px of the world
  if (o.background !== false) {
    c.save(); c.setTransform(base.multiply(eye)); c.strokeStyle = GRID; c.lineWidth = 1 / eye.a;
    const inv = eye.inverse(), [gx0, gy0] = apply(inv, 0, 0), [gx1, gy1] = apply(inv, W, H);
    c.beginPath();
    for (let x = Math.floor(gx0 / 100) * 100; x <= gx1; x += 100) { c.moveTo(x, gy0); c.lineTo(x, gy1); }
    for (let y = Math.floor(gy0 / 100) * 100; y <= gy1; y += 100) { c.moveTo(gx0, y); c.lineTo(gx1, y); }
    c.stroke(); c.restore();
  }
  // screen-space nodes stand on the camera's frame: through the camera at the frame, from the world where the frame is
  const screen = o.mode === 'world' ? eye.multiply(cam.inverse()) : new DOMMatrix();
  const labels: (() => void)[] = [];
  const paint = (l: LayerState, m: DOMMatrix, alpha: number) => {
    const k = m.translate(l.at.x, l.at.y).rotate(l.at.rot * 180 / Math.PI).scale(l.at.sc, l.at.sc);
    const a = alpha * l.at.a, inn = l.ch.in ?? 1, here = a * inn > 0.001, sel = o.selected === l.id, dim = !!o.only && !o.only.has(l.id);
    const [bx, by, bw, bh] = l.box;
    if (bw > 0 && bh > 0 && !(dim && o.background === false)) {
      const pts = [apply(k, bx, by), apply(k, bx + bw, by), apply(k, bx + bw, by + bh), apply(k, bx, by + bh)];
      hits.push({ id: l.id, pts });
      const col = sel ? SELECT : typeColour(l.type);
      c.save(); c.setTransform(base);
      c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
      // a group, or anything as big as the frame, is a container: its outline only, so what is in it shows
      const container = l.type === 'group' || l.children.length > 0 && bw * bh * l.at.sc * l.at.sc > W * H * .5;
      if (here && !dim && !container) { c.globalAlpha = 0.1 + 0.12 * a * inn; c.fillStyle = col; c.fill(); }
      if (container) c.setLineDash([2, 4]);
      c.globalAlpha = dim ? 0.12 : here ? 0.35 + 0.65 * a : 0.3;
      c.strokeStyle = col; c.lineWidth = sel ? 2.5 : 1.5;
      if (!container) c.setLineDash(here ? [] : [6, 5]);
      c.stroke(); c.setLineDash([]);
      // an entrance or exit under way: the box's edge drawn as far as it has come
      if (inn > 0 && inn < 1 && !dim) {
        const per = pts.map((p, i) => Math.hypot(pts[(i + 1) % 4][0] - p[0], pts[(i + 1) % 4][1] - p[1])), L = per.reduce((s, v) => s + v, 0);
        let left = L * inn;
        c.globalAlpha = 1; c.lineWidth = 3; c.beginPath(); c.moveTo(...pts[0]);
        for (let i = 0; i < 4 && left > 0; i++) {
          const f = Math.min(1, left / per[i]), [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % 4];
          c.lineTo(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f); left -= per[i];
        }
        c.stroke();
      }
      c.restore();
      if (!dim) labels.push(() => {
        const top = pts.reduce((p, q) => (q[1] < p[1] || (q[1] === p[1] && q[0] < p[0]) ? q : p));
        const notes = [l.at.sc !== 1 ? `×${l.at.sc.toFixed(2)}` : '', l.at.rot ? `↻ ${(l.at.rot * 180 / Math.PI).toFixed(0)}°` : '', l.at.a < 1 ? `a ${l.at.a.toFixed(2)}` : '',
          inn > 0 && inn < 1 ? `in ${inn.toFixed(2)}` : '', ...moving(l).map(([ch, v]) => `${ch} ${v.toFixed(2)}`)].filter(Boolean);
        c.save(); c.setTransform(base);
        c.globalAlpha = here ? 1 : 0.55;
        c.font = '600 15px "DM Mono", ui-monospace, monospace'; c.textBaseline = 'bottom';
        const name = l.id.split('/').pop()!, tx = Math.max(4, Math.min(W - 200, top[0])), ty = Math.max(18, top[1] - 4);
        c.fillStyle = '#000a'; c.fillRect(tx - 3, ty - 18, c.measureText(name).width + 6, 19);
        c.fillStyle = sel ? SELECT : TEXT; c.fillText(name, tx, ty);
        if (notes.length) {
          c.font = '500 13px "DM Mono", ui-monospace, monospace';
          const line = notes.join('  ');
          c.fillStyle = '#000a'; c.fillRect(tx - 3, ty + 1, c.measureText(line).width + 6, 17);
          c.fillStyle = MUTED; c.textBaseline = 'top'; c.fillText(line, tx, ty + 2);
        }
        c.restore();
      });
    }
    for (const ch of l.children) paint(ch, k, a);
  };
  for (const l of frame.layers) paint(l, l.space === 'screen' ? screen : eye, 1);
  // the camera's frame, from the world
  if (o.mode === 'world') {
    const [x, y, z] = frame.view, hw = W / 2 / z, hh = H / 2 / z;
    const pts = [apply(eye, x - hw, y - hh), apply(eye, x + hw, y - hh), apply(eye, x + hw, y + hh), apply(eye, x - hw, y + hh)];
    c.save(); c.setTransform(base);
    c.strokeStyle = o.selected === 'camera' ? SELECT : CAMERA; c.lineWidth = 2.5;
    c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.stroke();
    c.font = '600 15px "DM Mono", ui-monospace, monospace'; c.fillStyle = CAMERA; c.textBaseline = 'top';
    c.fillText(`camera  ×${z.toFixed(2)}`, pts[0][0] + 6, pts[0][1] + 6);
    c.restore();
  }
  labels.forEach(f => f());
  c.restore();
  return hits;
}

/** The node under a point (frame px), the one drawn last first. */
export function hitAt(hits: Hit[], x: number, y: number): string | null {
  for (let i = hits.length - 1; i >= 0; i--) {
    const p = hits[i].pts;
    let inside = false;
    for (let a = 0, b = p.length - 1; a < p.length; b = a++)
      if ((p[a][1] > y) !== (p[b][1] > y) && x < (p[b][0] - p[a][0]) * (y - p[a][1]) / (p[b][1] - p[a][1]) + p[a][0]) inside = !inside;
    if (inside) return hits[i].id;
  }
  return null;
}

/**
 * A 3D world's frame from above (MG-19): every node's footprint on the ground (x across, z down the picture), turned as
 * it stands, its path when it is laid along one, faded as it is there; and the camera, where its eye stands and what it
 * looks at. Fitted to the world and the camera together. Returns what each node covers, to pick by.
 */
export function paintWorld3d(c: CanvasRenderingContext2D, frame: FrameState, o: { selected?: string | null; only?: Set<string> | null } = {}): Hit[] {
  type Foot = { l: LayerState; pts: [number, number][]; path?: [number, number][]; presence: number };
  const feet: Foot[] = [];
  const walk = (l: LayerState, px: number, pz: number, prot: number, psc: number, pa: number) => {
    const cs = Math.cos(prot), sn = Math.sin(prot);
    const x = px + (l.at.x * cs + l.at.z * sn) * psc, z = pz + (-l.at.x * sn + l.at.z * cs) * psc, rot = prot + l.at.rot, sc = psc * l.at.sc;
    const presence = pa * l.at.a * Math.max(.15, Math.min(1, l.ch.in ?? 1));
    const place = ([u, v]: [number, number]): [number, number] => [x + (u * Math.cos(rot) + v * Math.sin(rot)) * sc, z + (-u * Math.sin(rot) + v * Math.cos(rot)) * sc];
    const [, , w, d] = l.box, path = Array.isArray(l.params.points) ? (l.params.points as [number, number][]).filter(p => Array.isArray(p) && p.length >= 2).map(place) : undefined;
    // (the kit's 2D types are drawn over the picture, not on the ground)
    if (SCREEN_KIT.has(l.type)) return;
    if (l.type !== 'group' && (w > 0 || path)) feet.push({ l, presence, path, pts: ([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as [number, number][]).map(place) });
    for (const k of l.children) walk(k, x, z, rot, sc, pa * l.at.a);
  };
  for (const l of frame.layers) if (!o.only || o.only.has(l.id)) walk(l, 0, 0, 0, 1, 1);
  const v = frame.view3d ?? [0, 60, 80, 0, 0, 0, 35];
  const all = [...feet.flatMap(f => [...f.pts, ...(f.path ?? [])]), [v[0], v[2]] as [number, number], [v[3], v[5]] as [number, number]];
  const xs = all.map(p => p[0]), zs = all.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const k = Math.min((W - 120) / Math.max(1, x1 - x0), (H - 120) / Math.max(1, z1 - z0)), ox = W / 2 - (x0 + x1) / 2 * k, oz = H / 2 - (z0 + z1) / 2 * k;
  const S = ([x, z]: [number, number]): [number, number] => [ox + x * k, oz + z * k];
  c.save();
  c.fillStyle = BG; c.fillRect(0, 0, W, H);
  // the ground's grid, every 20 units
  c.strokeStyle = GRID; c.lineWidth = 1;
  for (let gx = Math.floor(x0 / 20) * 20; gx <= x1; gx += 20) { const [a] = S([gx, 0]); c.beginPath(); c.moveTo(a, 0); c.lineTo(a, H); c.stroke(); }
  for (let gz = Math.floor(z0 / 20) * 20; gz <= z1; gz += 20) { const [, b] = S([0, gz]); c.beginPath(); c.moveTo(0, b); c.lineTo(W, b); c.stroke(); }
  const hits: Hit[] = [];
  for (const f of feet) {
    const on = o.selected === f.l.id, col = on ? SELECT : typeColour(f.l.type);
    c.globalAlpha = .25 + .75 * f.presence; c.strokeStyle = col; c.lineWidth = on ? 3 : 1.5;
    if (f.path && f.path.length > 1) {
      c.beginPath(); f.path.map(S).forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
      const xs2 = f.path.map(p => S(p)[0]), ys2 = f.path.map(p => S(p)[1]);
      hits.push({ id: f.l.id, pts: [[Math.min(...xs2) - 6, Math.min(...ys2) - 6], [Math.max(...xs2) + 6, Math.min(...ys2) - 6], [Math.max(...xs2) + 6, Math.max(...ys2) + 6], [Math.min(...xs2) - 6, Math.max(...ys2) + 6]] });
    } else {
      const p = f.pts.map(S);
      c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath();
      c.fillStyle = col; c.globalAlpha *= .12; c.fill(); c.globalAlpha = .25 + .75 * f.presence; c.stroke();
      hits.push({ id: f.l.id, pts: p });
    }
    const [lx, ly] = S(f.path?.[0] ?? f.pts[0]);
    c.fillStyle = on ? SELECT : TEXT; c.font = '500 14px "DM Mono", monospace'; c.textBaseline = 'bottom'; c.fillText(f.l.id, lx + 4, ly - 3);
  }
  // the camera: its eye, and the line to what it looks at
  c.globalAlpha = 1; c.strokeStyle = CAMERA; c.fillStyle = CAMERA; c.lineWidth = 2;
  const [ex, ey] = S([v[0], v[2]]), [tx, ty] = S([v[3], v[5]]);
  c.setLineDash([8, 6]); c.beginPath(); c.moveTo(ex, ey); c.lineTo(tx, ty); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.arc(ex, ey, 8, 0, Math.PI * 2); c.fill();
  c.font = '500 14px "DM Mono", monospace'; c.textBaseline = 'top'; c.fillText(`camera · ${Math.round(v[1])} up · ${v[7] ? `isometric, ${Math.round(v[7])} tall` : `${Math.round(v[6])}°`}`, ex + 12, ey + 6);
  c.fillStyle = MUTED; c.textBaseline = 'bottom'; c.fillText('seen from above · x across, z down', 16, H - 14);
  c.restore();
  return hits;
}
