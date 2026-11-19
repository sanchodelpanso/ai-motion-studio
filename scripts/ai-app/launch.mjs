// The chapter "launch" (scenes 4–8) as one take, launch@desk, joined to open@desk's last frame: it starts with the
// camera and every desk piece exactly where scene 3 left them (carry), then each scene's own module adds its beats.
// Times are on this take's clock (0 = the video's 53.78 s).
import { W, ROT, AIM, stand, holdToFrame, GLB, clayParams, K } from './desk.mjs';
import { build as fridayNight } from './friday-night.mjs';
import { build as theBrain } from './the-brain.mjs';
import { build as longMemory } from './long-memory.mjs';

/** what stood on the desk when scene 3 ended */
export function carry(X) {
  const { node, key, L } = X, hold = (id, ch, v) => key(id, ch, 0, v);
  const [px, , pz] = W(-1250, 0);
  node({ id: 'phone', type: 'phone', about: 'The phone running VibeLens: black outline, white screen.', at: { x: px, y: 181, z: pz, ...stand(ROT, Math.PI / 2) }, params: { photo: 'vibelens-selfie', w: 180, h: 360, chatTitle: 'WEEKEND CREW · 10', link: 'vibelens.app' } });
  hold('phone', 'app', 1); hold('phone', 'photo', 1); hold('phone', 'chips', 3); hold('phone', 'pick', 1); hold('phone', 'launch', 1);
  node({ id: 'hud', type: 'hud', about: 'The USERS card, pinned top right.', at: { a: 0 }, params: { lines: ['users'], w: 300, d: 96, model: GLB('ai-users-pill') } });
  hold('hud', 'rows', 2); hold('hud', 'users', 10); hold('hud', 'goal', 1);
  node({ id: 'path', type: 'dashline', about: 'The dashed ink line from the phone across the desk: the app\'s path.', at: { x: W(-1150, 140)[0], y: 0, z: W(-1150, 140)[2], rot: ROT }, params: { len: 1550 * K, w: 2.4 } });
  hold('path', 'draw', 1);
  node({ id: 'slot', type: 'plot', about: 'The first plot: BACKEND TOOL, unlocked.', at: { x: W(-250, 0)[0], y: 0, z: W(-250, 0)[2], rot: ROT }, params: { w: 420, d: 300, label: 'BACKEND TOOL' } });
  hold('slot', 'draw', 1); hold('slot', 'open', 1); hold('slot', 'label', 1); hold('slot', 'at.sc', .62);
  node({ id: 'camera', type: 'camera', about: 'The desk view.', params: { orbit: AIM(-1180, 20, 160, 1500, 28) } });
  key('camera', 'orbit', 0, AIM(-1180, 20, 160, 1500, 28));
}

export function build(X) {
  carry(X);
  const notes = [];
  if (X.scenes.some(s => s.id === 'friday-night')) notes.push(fridayNight(X));
  if (X.scenes.some(s => s.id === 'the-brain')) notes.push(theBrain(X));
  if (X.scenes.some(s => s.id === 'long-memory')) notes.push(longMemory(X));
  // the USERS card held to the frame over the whole take, once every camera key is laid
  holdToFrame(X, 'hud', 0, X.L, { wf: .13, w: 300, aspect: 96 / 300, mx: .03, my: .045 });
  return `launch@desk (scripts/ai-app/launch.mjs): ${notes.join(' ')}`;
}
