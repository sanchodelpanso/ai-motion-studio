// The staging kit for Statistics for Finance in 3D space: the 2D take kit (scripts/sff/kit.mjs: nodes and keys in page
// pixels, on the voice's word times), turned into a take of the desk's world when it is done.
//   · a node at page (x, y) stands at world (x − 800, 0, y − 450); its `at.x` / `at.y` keys follow
//   · the camera's `view` keys [cx, cy, zoom, pitch = 90, yaw = 0, lens = 24, lift = 0] become an orbit: looking at the
//     page point (cx, cy) (lift above the desk), from `pitch` degrees above the desk (90 straight down), `yaw` degrees
//     round from the page's foot, at the distance that shows the page at that zoom
import { take as take2d } from '../sff/kit.mjs';

export const LENS = 24;
const dist = (zoom, lens = LENS) => +(450 / Math.tan(lens * Math.PI / 360) / zoom).toFixed(1);
export const orbit = (v) => { const [cx, cy, z, pitch = 90, yaw = 0, lens = LENS, lift = 0] = v; return [+(cx - 800).toFixed(2), lift, +(cy - 450).toFixed(2), yaw, pitch, dist(z, lens), lens]; };

/**
 * X.light(t, x, y, size, d = 1.3): from t, in d seconds, the window moves to the page point (x, y) at that size.
 * X.lightFrom(x, y, size): where the scene before left it.
 */
export function take(BOARD, sceneId, style = '') {
  const X = take2d(BOARD, sceneId), done2d = X.done, moves = []; let from = [800, 450, 1100];
  // (the creator, 2026-12-01: "widen a bit window light, cause sometimes it's a bit tight": the narrow ones are opened most)
  const wide = (size) => Math.round(size + 60 + Math.max(0, 1000 - size) * .42);
  X.light = (t, x, y, size, d = 1.3) => moves.push({ t, v: [x, y, wide(size)], d });
  X.lightFrom = (x, y, size) => { from = [x, y, wide(size)]; };
  X.style = style;
  X.done = (notes, o = {}) => {
    moves.sort((a, b) => a.t - b.t); let at = from;
    ['x', 'y', 'size'].forEach((ch, i) => X.key('light', ch, 0, from[i]));
    moves.forEach((m, j) => { const end = Math.min(m.t + m.d, moves[j + 1]?.t ?? Infinity, X.L); ['x', 'y', 'size'].forEach((ch, i) => { X.key('light', ch, Math.max(.01, m.t), at[i]); X.key('light', ch, Math.max(.02, end), m.v[i], 'eio'); }); at = m.v; });
    X.lightEnd = at;
    const g = done2d(notes, o);
    g.dim = '3d';
    for (const n of g.instances) {
      if (style && n.type !== 'camera') n.params = { ...n.params, style };
      if (n.type === 'camera') { n.params = { orbit: orbit(n.params.view ?? [800, 450, 1]) }; n.at = { x: 0, y: 0, z: 0 }; continue; }
      const { x = 0, y = 0, a = 1, rot = 0, sc = 1 } = n.at ?? {};
      n.at = { x: x - 800, y: 0, z: y - 450, a, rot, sc }; delete n.space;
    }
    for (const c of g.clips) {
      const map = (f) => { c.keys = c.keys.map(([t, v, e]) => e ? [t, f(v), e] : [t, f(v)]); };
      if (c.target === 'camera' && c.channel === 'view') { c.channel = 'orbit'; c.id = c.id.replace('-view-', '-orbit-'); map(orbit); }
      else if (c.channel === 'at.x') map(v => v - 800);
      else if (c.channel === 'at.y') { c.channel = 'at.z'; c.id = c.id.replace('-aty-', '-atz-'); map(v => v - 450); }
    }
    return g;
  };
  return X;
}
