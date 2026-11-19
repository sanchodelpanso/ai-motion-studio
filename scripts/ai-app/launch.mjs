// The chapter "launch" (scenes 4–8) as one take, launch@desk, joined to open@desk's last frame: it starts with the
// camera and every desk piece exactly where scene 3 left them (carry), then each scene's own module adds its beats.
// Times are on this take's clock (0 = the video's 53.78 s).
import { W, ROT, stand, holdToFrame } from './desk.mjs';
import { build as fridayNight } from './friday-night.mjs';
import { build as theBrain } from './the-brain.mjs';
import { build as longMemory } from './long-memory.mjs';

/** what stood on the desk when scene 3 ended (the creator's target frames, front view): the phone in the middle, leaning
 *  back to face the camera, and the pinned card USERS: 10 → 1,000,000 / STATUS: GET READY; the phone then travels to
 *  the launch desk's left (W(-1250, 0), upright) with the camera turning to the desk view */
export function carry(X) {
  const { node, key } = X, hold = (id, ch, v) => key(id, ch, 0, v);
  const lean = 68 * Math.PI / 180, py = +(Math.sin(lean) * 180 + 1).toFixed(1), s0 = stand(0, lean), s1 = stand(ROT, Math.PI / 2), [px, , pz] = W(-1250, 0);
  node({ id: 'phone', type: 'phone', about: 'The phone running VibeLens: black outline, white screen.', at: { x: 0, y: py, z: 0, ...s0 }, params: { photo: 'vibelens-selfie', w: 180, h: 360, chatTitle: 'WEEKEND CREW · 10', link: 'vibelens.app' } });
  hold('phone', 'app', 1); hold('phone', 'photo', 1); hold('phone', 'chips', 3); hold('phone', 'pick', 1); hold('phone', 'launch', 1);
  for (const [ch, a, b] of [['at.x', 0, px], ['at.z', 0, pz], ['at.y', py, 181], ['at.rx', s0.rx, s1.rx], ['at.rot', s0.rot, s1.rot], ['at.rz', s0.rz, s1.rz]]) { key('phone', ch, .1, a); key('phone', ch, 1.4, b, 'eio'); }
  // the card as scene 3 left it, then (on "Friday night") the launch card in its place: USERS / LATENCY / HEALTHY
  node({ id: 'hud0', type: 'hud', about: 'The pinned card as scene 3 left it: USERS: 10 → 1,000,000 / STATUS: GET READY.', at: { a: 0 }, params: { texts: ['USERS: 10 → 1,000,000', 'STATUS: GET READY'], w: 440, d: 100, px: 24 } });
  hold('hud0', 'rows', 2);
  node({ id: 'hud', type: 'hud', about: 'The pinned card: USERS, LATENCY and a sage dot HEALTHY.', at: { a: 0 }, params: { lines: ['users', 'latency', 'state'], w: 360, d: 130, px: 24 } });
  hold('hud', 'rows', 3); hold('hud', 'users', 10); hold('hud', 'latency', 35); hold('hud', 'state', 0);
  node({ id: 'slot', type: 'plot', about: 'The first plot: BACKEND TOOL, unlocked.', at: { x: W(-250, 0)[0], y: 0, z: W(-250, 0)[2], rot: ROT }, params: { w: 420, d: 300, label: 'BACKEND TOOL' } });
  key('slot', 'draw', 0, 0); key('slot', 'draw', 1.6, 0); key('slot', 'draw', 2.0, 1, 'eio'); hold('slot', 'open', 1); hold('slot', 'label', 1); hold('slot', 'at.sc', .62);
  node({ id: 'camera', type: 'camera', about: 'The desk view.', params: { orbit: [0, 150, 40, 0, 28, 1500, 20] } });
  key('camera', 'orbit', 0, [0, 150, 40, 0, 28, 1500, 20]);
}

export function build(X) {
  const { key } = X;
  carry(X);
  const notes = [];
  if (X.scenes.some(s => s.id === 'friday-night')) notes.push(fridayNight(X));
  if (X.scenes.some(s => s.id === 'the-brain')) notes.push(theBrain(X));
  if (X.scenes.some(s => s.id === 'long-memory')) notes.push(longMemory(X));
  // the USERS card held to the frame over the whole take, once every camera key is laid
  for (const [id, t0, t1, o] of X.held ?? []) { holdToFrame(X, id, t0, t1, o); key(id, 'at.a', t1, 1); key(id, 'at.a', t1 + .01, 0); }
  holdToFrame(X, 'hud0', 0, .7, { wf: .23, w: 472, aspect: 132 / 472, mx: .02, my: .03 }); key('hud0', 'at.a', .7, 1); key('hud0', 'at.a', .71, 0);
  holdToFrame(X, 'hud', .71, X.L, { wf: .19, w: 392, aspect: 162 / 392, mx: .02, my: .03 });
  return `launch@desk (scripts/ai-app/launch.mjs): ${notes.join(' ')}`;
}
