// The staging kit for the compression video (board how-zip-works, docs/compression/plan.md): the 2D take kit
// (scripts/sff/kit.mjs: nodes and keys in page pixels on the voice's word times) turned into a take of the paper world
// (scripts/sff3d/desk3d.js) with the video's own look, Bench and Machine (scripts/zip/look.tail.js).
//   · a node at page (x, y) stands at world (x − 800, 0, y − 450)
//   · camera `view` keys [cx, cy, zoom, pitch = 90, yaw = 0, lens = 24, lift = 0] become an orbit (straight down by default)
//   · X.lights(t, dark, d): the ground goes dark (1, the machine) or light (0, the bench) from t over d seconds
import { take as take2d } from '../sff/kit.mjs';
import { orbit } from '../sff3d/kit.mjs';

export const BOARD = 'how-zip-works';

export function take(sceneId, style = 'zip') {
  const X = take2d(BOARD, sceneId), done2d = X.done;
  X.style = style;
  X.cam = (t, view, e) => X.key('camera', 'view', t, view, e);
  X.lights = (t, dark, d = 1.2) => { const was = X.at('ground', 'dark', t) ?? (dark ? 0 : 1); X.key('ground', 'dark', t, was); X.key('ground', 'dark', t + d, dark, 'eio'); };
  X.done = (notes, o = {}) => {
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

/** The camera, the ground and the scene's own part: every take starts with these. */
export function stage(X, part, about, { dark = 0, view = [800, 450, 1] } = {}) {
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the paper.', at: { x: 0, y: 0 }, params: { view } });
  X.node({ id: 'ground', type: 'ground', about: 'The ground: graph paper (the bench) or the charcoal grid (the machine); dark turns the lights off.', at: { x: 800, y: 450 } });
  X.key('ground', 'dark', 0, dark);
  X.key('camera', 'view', 0, view);
  X.node({ id: 'it', type: part, about, at: { x: 800, y: 450 } });
}
