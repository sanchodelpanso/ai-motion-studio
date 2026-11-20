// The chapter "launch" (scenes 4–8) as one take, launch@desk, joined to open@desk's last frame: it starts with the
// camera and every desk piece exactly where scene 3 left them (carry), then each scene's own module adds its beats.
// Times are on this take's clock (0 = the video's 53.78 s).
import { W, ROT, stand, holdToFrame, holdToDesk } from './desk.mjs';
import { STATUS3, NOTE_AT } from './vibelens.mjs';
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
  // (the creator's comments) the paper note as scene 3 left it on the desk; it slides away as the camera turns to the
  // launch desk, where the launch's note lies (USERS / LATENCY / HEALTHY)
  node({ id: 'hud0', type: 'hud', about: 'The status note as scene 3 left it: USERS 10, STATUS LAUNCHING.', at: { x: 0, y: 0, z: 0 }, params: STATUS3 });
  hold('hud0', 'rows', 2); hold('hud0', 'users', 10); hold('hud0', 'state', 4); hold('hud0', 'pin', 1);
  X.deskHold = [['hud0', 0, .3]];   // laid where scene 3 left it once the camera's keys are in (build, below); it slides away as the camera turns
  const [nx, , nz] = W(460, -380);
  // the launch's status note (the creator's scene 4 picture): falls flat and is pinned once the phone has arrived,
  // USERS 10, LATENCY –, LAUNCHING; on "three things" 35 ms and HEALTHY with its clay drop. Kept lying on the paper
  // at the top right (holdToDesk, in build once the camera's keys are in)
  node({ id: 'hud', type: 'hud', about: 'A paper note pinned on the desk: USERS, LATENCY, STATUS (LAUNCHING, then HEALTHY with a clay drop).', at: { x: 0, y: 320, z: 0, a: 0 }, params: { desk: 1, lines: ['users', 'latency', 'state'], states: [['LAUNCHING'], ['HEALTHY', null, 1]], w: 290, d: 150, px: 10.5 } });
  { const tN = 1.6, tL = 2.02; key('hud', 'at.a', 0, 0); key('hud', 'at.a', tN - .01, 0); key('hud', 'at.a', tN, 1);
    key('hud', 'at.y', 0, 320); key('hud', 'at.y', tN, 320); key('hud', 'at.y', tL, 0, 'ein'); key('hud', 'at.y', tL + .1, 5, 'eout'); key('hud', 'at.y', tL + .22, 0, 'ein');
    key('hud', 'at.rz', 0, .07); key('hud', 'at.rz', tN, .07); key('hud', 'at.rz', tL, -.02, 'eio'); key('hud', 'at.rz', tL + .25, 0, 'eio');
    key('hud', 'pin', 0, 0); key('hud', 'pin', tL + .2, 0); key('hud', 'pin', tL + .42, 1, 'ein'); }
  hold('hud', 'rows', 3); hold('hud', 'users', 10); key('hud', 'latency', 0, 0); key('hud', 'latency', 7.2, 0); key('hud', 'latency', 7.5, 35, 'eout');
  key('hud', 'state', 0, 0); key('hud', 'state', 7.19, 0); key('hud', 'state', 7.2, 1);
  key('hud', 'drop', 0, 0); key('hud', 'drop', 7.3, 0); key('hud', 'drop', 7.55, 1, 'ein');
  key('hud', 'flat', 0, 0); key('hud', 'flat', 7.54, 0); key('hud', 'flat', 7.63, 1.3, 'eout'); key('hud', 'flat', 7.76, .82, 'eio'); key('hud', 'flat', 7.9, 1.06, 'eio'); key('hud', 'flat', 8.04, 1, 'eio');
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
  for (const [id, t0, t1] of X.deskHold ?? []) holdToDesk(X, id, t0, t1, NOTE_AT);
  holdToDesk(X, 'hud', 1.6, X.L, NOTE_AT);
  { const x = X.valueAt('hud0', 'at.x', .3), z = X.valueAt('hud0', 'at.z', .3); key('hud0', 'at.z', .32, z); key('hud0', 'at.z', 1.0, z - 1300, 'ein'); key('hud0', 'at.x', .32, x); key('hud0', 'at.a', 1.0, 1); key('hud0', 'at.a', 1.01, 0); }
  for (const [id, t0, t1, o] of X.held ?? []) { holdToFrame(X, id, t0, t1, o); key(id, 'at.a', t1, 1); key(id, 'at.a', t1 + .01, 0); }
  return `launch@desk (scripts/ai-app/launch.mjs): ${notes.join(' ')}`;
}
