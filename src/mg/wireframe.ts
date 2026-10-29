// The wireframe view: a frame of a graph drawn with no component code, every node as its box where evaluate puts it.
// A node not on screen (before its entrance, after its exit, or faded out) is a dashed outline; one coming in or going
// draws its box as far as it has come; its scale, turn and any channel in motion are written beside it. Through the
// camera it is the frame as the viewer sees it; from the world it is the whole stage with the camera's frame moving
// over it. It returns each node's outline on the canvas, to pick a node by.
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
