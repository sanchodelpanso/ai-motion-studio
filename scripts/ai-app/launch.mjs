// The chapter "launch" (scenes 4–8) as one take, launch@desk, joined to open@desk's last frame: it starts with the
// camera and every desk piece exactly where scene 3 left them (carry), then each scene's own module adds its beats.
// Times are on this take's clock (0 = the video's 53.78 s). Built to the creator's launch pictures (2026-11-20, plan
// docs/ai-app-million-users/plans/04-08-launch-v3.md, its review renders/ai-app/reviews/launch-v3/merged.md).
import { holdToDesk } from './desk.mjs';
import { STATUS3, NOTE_AT, END3 } from './vibelens.mjs';
import { ROW } from './row.mjs';
import { build as fridayNight } from './friday-night.mjs';
import { build as theBrain } from './the-brain.mjs';
import { build as longMemory } from './long-memory.mjs';
import { build as theBucket } from './the-bucket.mjs';
import { build as stopHere } from './stop-here.mjs';

/** what stood on the desk when scene 3 ended: the VibeLens drawing on the paper (comment 33), the camera over it, the
 *  status note USERS 10 / LAUNCHING pinned at the top right */
export function carry(X) {
  const { node, key } = X, hold = (id, ch, v) => key(id, ch, 0, v);
  node({ id: 'camera', type: 'camera', about: 'The desk view.', params: { orbit: END3 } });
  key('camera', 'orbit', 0, END3);
  node({ id: 'phone', type: 'phone', about: 'VibeLens: drawn in pencil on the paper, then a slim black phone lying flat, its screen the same drawing.', at: { x: ROW.phone, y: 0, z: 0 }, params: { photo: 'vibelens-selfie', w: 180, h: 360, styles: ['Anime', 'Pixel', 'Cyberpunk'], chatTitle: 'WEEKEND CREW · 10', link: 'vibelens.app' } });
  hold('phone', 'sketch', 1); hold('phone', 'solid', 0); hold('phone', 'chat', 0); hold('phone', 'gen', 0); hold('phone', 'noir', 0);
  // (review: the swap done before "build") scene 3's note slides off while the launch note falls and is pinned
  node({ id: 'hud0', type: 'hud', about: 'The status note as scene 3 left it: USERS 10, STATUS LAUNCHING.', at: { x: 0, y: 0, z: 0 }, params: STATUS3 });
  hold('hud0', 'rows', 2); hold('hud0', 'users', 10); hold('hud0', 'state', 4); hold('hud0', 'pin', 1);
  node({ id: 'hud', type: 'hud', about: 'A paper note pinned on the desk: USERS, LATENCY, STATUS (LAUNCHING, then HEALTHY with a clay drop).', at: { x: 0, y: 320, z: 0, a: 0 }, params: { desk: 1, lines: ['users', 'latency', 'state'], states: [['LAUNCHING'], ['HEALTHY', null, 1]], w: 290, d: 150, px: 10.5 } });
  { const tN = .45, tL = .8; key('hud', 'at.a', 0, 0); key('hud', 'at.a', tN - .01, 0); key('hud', 'at.a', tN, 1);
    key('hud', 'at.y', 0, 200); key('hud', 'at.y', tN, 200); key('hud', 'at.y', tL, 0, 'ein'); key('hud', 'at.y', tL + .08, 3, 'eout'); key('hud', 'at.y', tL + .18, 0, 'ein');
    key('hud', 'at.rz', 0, .07); key('hud', 'at.rz', tN, .07); key('hud', 'at.rz', tL, -.02, 'eio'); key('hud', 'at.rz', tL + .22, 0, 'eio');
    key('hud', 'pin', 0, 0); key('hud', 'pin', tL + .12, 0); key('hud', 'pin', tL + .3, 1, 'ein'); }
  hold('hud', 'rows', 3); hold('hud', 'users', 10); key('hud', 'latency', 0, 0); key('hud', 'state', 0, 0); key('hud', 'drop', 0, 0); key('hud', 'flat', 0, 0);
}

export function build(X) {
  const { key } = X, has = (id) => X.scenes.some(s => s.id === id);
  carry(X);
  const notes = [];
  if (has('friday-night')) notes.push(fridayNight(X));
  if (has('the-brain')) notes.push(theBrain(X));
  if (has('long-memory')) notes.push(longMemory(X));
  if (has('the-bucket')) notes.push(theBucket(X));
  if (has('stop-here')) notes.push(stopHere(X));
  // the notes held to their place on the paper (top right), one size on the screen, once every camera key is laid
  holdToDesk(X, 'hud0', 0, .1, NOTE_AT);
  { const x = X.valueAt('hud0', 'at.x', .1), z = X.valueAt('hud0', 'at.z', .1); key('hud0', 'at.x', .12, x); key('hud0', 'at.z', .12, z); key('hud0', 'at.z', .55, z - 700, 'ein'); key('hud0', 'at.a', .55, 1); key('hud0', 'at.a', .56, 0); }
  holdToDesk(X, 'hud', .44, X.L, NOTE_AT);
  return `launch@desk (scripts/ai-app/launch.mjs): ${notes.join(' ')}`;
}
