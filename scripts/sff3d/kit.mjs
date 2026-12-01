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

export function take(BOARD, sceneId) {
  const X = take2d(BOARD, sceneId), done2d = X.done;
  X.done = (notes, o = {}) => {
    const g = done2d(notes, o);
    g.dim = '3d';
    for (const n of g.instances) {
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
