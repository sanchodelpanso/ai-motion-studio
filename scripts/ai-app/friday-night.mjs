// Scene 4, friday-night, the first scene of launch@desk (docs/ai-app-million-users/plans/04-friday-night.md, v2: v1
// after review 1, renders/ai-app/reviews/04/merged.md). FRIDAY / NIGHT written on the paper to the phone's left on the words; on "share"
// the phone shows a group chat, the link sent, WEEKEND CREW typed on "group", "· 10" on "ten"; ten replies pop in one
// by one, each sending a teal bead (a tap) out along the line to queue at the BACKEND TOOL plot, where nothing answers
// ("10 TAPS"). On "three" two more plots ink in on the front row, all three drawn alike, numbered 1, 2, 3 in ink.
// The beads stay waiting into scene 5. Times on the take's clock (0 = the video's 53.78 s).
import { W, ROT, AIM } from './desk.mjs';

export function build(X) {
  const { T, node, key } = X, A = 'friday-night';
  const cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  // ── the camera: on out of scene 3 at its speed, easing to a hold on the phone; one pull out from 4.2 ──
  cam(.3, AIM(-1265, 10, 172, 1350, 26), 'eout'); cam(4.2, AIM(-1268, 12, 172, 1320, 26));
  cam(6.8, AIM(-500, 230, 50, 3150, 38), 'eio'); cam(X.S1(A), AIM(-505, 230, 50, 3120, 38));

  // ── beat 1: FRIDAY / NIGHT written on the clear paper above right of the phone ──
  node({ id: 'friday', type: 'note', about: 'A handwritten ink note: FRIDAY NIGHT.', at: { x: W(-1525, -40)[0], y: 0, z: W(-1525, -40)[2], rot: ROT + .04 }, params: { text: 'FRIDAY NIGHT', font: 'hand', px: 29, w: 300, d: 64 } });
  key('friday', 'typed', 0, 0); key('friday', 'typed', .6, 6 / 12); key('friday', 'typed', T(A, 'night'), 6 / 12); key('friday', 'typed', 1.2, 1); key('friday', 'typed', 2.4, 1); key('friday', 'typed', 2.65, 0);

  // ── beat 2: the group chat on the phone ──
  const tShare = T(A, 'share'), tGroup = T(A, 'group'), tTen = T(A, 'ten');
  key('phone', 'chat', 0, 0); key('phone', 'chat', tShare, 0); key('phone', 'chat', tShare + .4, 1, 'eout');
  key('phone', 'title', 0, 0); key('phone', 'title', tGroup, 0); key('phone', 'title', tGroup + .45, 12 / 17); key('phone', 'title', tTen, 12 / 17); key('phone', 'title', tTen + .25, 1);
  // ── beat 3: ten replies, each sending a bead out along the line to queue at plot 1 ──
  key('phone', 'replies', 0, 0);
  const qU = u => W(u, 140), qEnd = -250 - 136 - 32;
  for (let i = 0; i < 10; i++) {
    const t = +(tTen + .11 * i).toFixed(3), id = `tap-${i}`, [sx, , sz] = W(-1230, 40), [lx, , lz] = qU(-1130);
    key('phone', 'replies', t - .01, i); key('phone', 'replies', t, i + 1);
    const arrive = +(5.6 + i * .11).toFixed(3), [ex, , ez] = qU(qEnd - i * 42);
    node({ id, type: 'bead', about: 'A teal bead: one friend\'s tap, a request sent from the phone.', at: { x: sx, y: 0, z: sz, sc: .001, a: 0 }, params: { r: 20 } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1);
    key(id, 'at.sc', 0, .001); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .2, 1, 'eout');
    // a hop onto the line, then rolling at its own speed to its place in the queue
    key(id, 'at.x', 0, sx); key(id, 'at.x', t + .1, sx); key(id, 'at.x', t + .4, lx, 'eio'); key(id, 'at.x', arrive, ex, 'eout');
    key(id, 'at.z', 0, sz); key(id, 'at.z', t + .1, sz); key(id, 'at.z', t + .4, lz, 'eio'); key(id, 'at.z', arrive, ez, 'eout');
    key(id, 'at.y', 0, 0); key(id, 'at.y', t + .1, 0); key(id, 'at.y', t + .25, 22, 'eout'); key(id, 'at.y', t + .4, 0, 'ein');
  }
  node({ id: 'taps', type: 'note', about: 'A handwritten ink note under the waiting beads: 10 TAPS.', at: { x: W(-620, 290)[0], y: 0, z: W(-620, 290)[2], rot: ROT + .04 }, params: { text: '10 TAPS', font: 'hand', px: 44, w: 260, d: 76 } });
  key('taps', 'typed', 0, 0); key('taps', 'typed', 5.4, 0); key('taps', 'typed', 5.9, 1); key('taps', 'typed', 7.4, 1); key('taps', 'typed', 7.8, 0);
  node({ id: 'taps-arrow', type: 'ink', about: 'An ink arrow from 10 TAPS up to the queue.', at: { x: W(0, 0)[0], y: 0, z: W(0, 0)[2], rot: ROT }, params: { pts: [[-560, 250], [-540, 210], [-560, 172]], w: 4, y: .3 } });
  key('taps-arrow', 'draw', 0, 0); key('taps-arrow', 'draw', 5.7, 0); key('taps-arrow', 'draw', 6.1, 1, 'eio'); key('taps-arrow', 'draw', 7.4, 1); key('taps-arrow', 'draw', 7.7, 0);
  // plot 1 is no longer "done": its tick fades as the taps come; all three plots one size (0.65)
  key('slot', 'done', 0, 1); key('slot', 'done', 4.2, 1); key('slot', 'done', 5.0, 0, 'eio');
  key('slot', 'at.sc', 0, 1); key('slot', 'at.sc', 4.2, 1); key('slot', 'at.sc', 6.8, .65, 'eio');
  // ── "three": two more plots on the front row, padlocked; numbered 1, 2, 3 in ink inside each corner ──
  const PL = [['slot', -250, 0, 7.11], ['slot-2', -120, 420, 7.3], ['slot-3', 180, 420, 7.5]];
  for (const [id, u, v, tn] of PL) {
    if (id !== 'slot') {
      node({ id, type: 'plot', about: 'A place on the desk where one of the three things will land, padlocked.', at: { x: W(u, v)[0], y: 0, z: W(u, v)[2], rot: ROT, sc: .65 }, params: { w: 420, d: 300 } });
      const td = id === 'slot-2' ? 6.9 : 7.0;
      key(id, 'draw', 0, 0); key(id, 'draw', td, 0); key(id, 'draw', td + .35, 1, 'eio');
    }
    const nid = `n-${id}`, [nx, , nz] = W(u - 100, v - 55);
    node({ id: nid, type: 'note', about: `The number ${PL.findIndex(p => p[0] === id) + 1} written in ink in the plot's corner.`, at: { x: nx, y: .5, z: nz, rot: ROT }, params: { text: String(PL.findIndex(p => p[0] === id) + 1), font: 'hand', px: 90, w: 90, d: 110 } });
    key(nid, 'typed', 0, 0); key(nid, 'typed', tn, 0); key(nid, 'typed', tn + .3, 1);
  }
  return 'Scene 4 (scripts/ai-app/friday-night.mjs, plan v2): FRIDAY NIGHT, the group chat and ten replies, each a teal bead queuing at the BACKEND TOOL plot (10 TAPS), three plots numbered 1 2 3 on "three", the beads left waiting.';
}
