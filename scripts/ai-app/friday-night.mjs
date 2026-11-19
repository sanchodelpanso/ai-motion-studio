// Scene 4, friday-night, the first scene of launch@desk (docs/ai-app-million-users/plans/04-friday-night.md, v2: v1
// after review 1, renders/ai-app/reviews/04/merged.md). FRIDAY / NIGHT written on the paper to the phone's left on the words; on "share"
// the phone shows a group chat, the link sent, WEEKEND CREW typed on "group", "· 10" on "ten"; ten replies pop in one
// by one, each sending a teal bead (a tap) out along the line to queue at the BACKEND TOOL plot, where nothing answers
// ("10 TAPS"). On "three" two more plots ink in on the front row, all three drawn alike, numbered 1, 2, 3 in ink.
// The beads stay waiting into scene 5. Times on the take's clock (0 = the video's 53.78 s).
import { W, ROT, AIM, KP, DIAG, clayParams } from './desk.mjs';

export function build(X) {
  const { T, node, key } = X, A = 'friday-night';
  const cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  // ── the camera: on out of scene 3 at its speed, easing to a hold on the phone; one pull out from 4.2 ──
  cam(1.4, AIM(-1265, 10, 172, 1350, 26), 'eio'); cam(4.2, AIM(-1268, 12, 172, 1320, 26));
  // (the creator's target frame THREE THINGS) the whole row: the phone at the left, the three pieces down the diagonal
  cam(6.8, AIM(-430, 250, 40, 3200, 45), 'eio'); cam(X.S1(A), AIM(-430, 250, 40, 3100, 45));

  // ── beat 1: FRIDAY / NIGHT written on the clear paper above right of the phone ──
  node({ id: 'friday', type: 'note', about: 'A handwritten ink note: FRIDAY NIGHT.', at: { x: W(-1525, -40)[0], y: 0, z: W(-1525, -40)[2], rot: ROT + .04 }, params: { text: 'FRIDAY NIGHT', font: 'pen', px: 29, w: 300, d: 64 } });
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
    const arrive = +(5.6 + i * .11).toFixed(3), [ex, , ez] = qU(qEnd - i * 80);
    node({ id, type: 'bead', about: 'A teal bead: one friend\'s tap, a request sent from the phone.', at: { x: sx, y: 0, z: sz, sc: .001, a: 0 }, params: { r: 20 } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1);
    key(id, 'at.sc', 0, .001); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .2, 1, 'eout');
    // a hop onto the line, then rolling at its own speed to its place in the queue
    key(id, 'at.x', 0, sx); key(id, 'at.x', t + .1, sx); key(id, 'at.x', t + .4, lx, 'eio'); key(id, 'at.x', arrive, ex, 'eout');
    key(id, 'at.z', 0, sz); key(id, 'at.z', t + .1, sz); key(id, 'at.z', t + .4, lz, 'eio'); key(id, 'at.z', arrive, ez, 'eout');
    key(id, 'at.y', 0, 0); key(id, 'at.y', t + .1, 0); key(id, 'at.y', t + .25, 22, 'eout'); key(id, 'at.y', t + .4, 0, 'ein');
  }
  node({ id: 'taps', type: 'note', about: 'A handwritten ink note under the waiting beads: 10 TAPS.', at: { x: W(-620, 290)[0], y: 0, z: W(-620, 290)[2], rot: ROT + .04 }, params: { text: '10 TAPS', font: 'pen', px: 44, w: 260, d: 76 } });
  key('taps', 'typed', 0, 0); key('taps', 'typed', 5.4, 0); key('taps', 'typed', 5.9, 1); key('taps', 'typed', 7.4, 1); key('taps', 'typed', 7.8, 0);
  node({ id: 'taps-arrow', type: 'ink', about: 'An ink arrow from 10 TAPS up to the queue.', at: { x: W(0, 0)[0], y: 0, z: W(0, 0)[2], rot: ROT }, params: { pts: KP([[-600, 300], [-580, 230], [-600, 172]]), w: 2.4, y: .3 } });
  key('taps-arrow', 'draw', 0, 0); key('taps-arrow', 'draw', 5.7, 0); key('taps-arrow', 'draw', 6.1, 1, 'eio'); key('taps-arrow', 'draw', 7.4, 1); key('taps-arrow', 'draw', 7.7, 0);
  // plot 1 is no longer "done": its tick fades as the taps come; all three plots one size (0.65)
  key('slot', 'done', 0, 1); key('slot', 'done', 4.2, 1); key('slot', 'done', 5.0, 0, 'eio');
  key('slot', 'at.sc', 0, .62); key('slot', 'at.sc', 4.2, .62); key('slot', 'at.sc', 6.8, .55, 'eio');
  // ── "three": two more plots on the front row, padlocked; numbered 1, 2, 3 in ink inside each corner ──
  const PL = [['slot', -250, 0, 7.11, 'API Server'], ['slot-2', 0, 520, 7.3, 'Postgres'], ['slot-3', 420, 820, 7.5, 'S3 Storage']];
  for (const [id, u, v, tn, name] of PL) {
    if (id !== 'slot') {
      node({ id, type: 'plot', about: 'A place on the desk where one of the three things will land, padlocked.', at: { x: W(u, v)[0], y: 0, z: W(u, v)[2], rot: ROT, sc: .55 }, params: { w: 420, d: 300 } });
      const td = id === 'slot-2' ? 6.9 : 7.0;
      key(id, 'draw', 0, 0); key(id, 'draw', td, 0); key(id, 'draw', td + .35, 1, 'eio');
    }
    // (the creator's target frame THREE THINGS) its name written by hand under the plot
    const nid = `n-${id}`, [nx, , nz] = id === 'slot' ? W(u - 340, v - 120) : W(u, v + 190);
    node({ id: nid, type: 'note', about: `${name}, written by hand under its plot.`, at: { x: nx, y: 0, z: nz, rot: ROT }, params: { text: name, font: 'pen', px: 36, w: 300 } });
    key(nid, 'typed', 0, 0); key(nid, 'typed', tn, 0); key(nid, 'typed', tn + .3, 1);
  }
  // ── (the creator's target frame THREE THINGS) the three pieces land on their plots on "three things" (the cube and
  // Postgres are made by scenes 5 and 6, which drop them at these times; the bucket here); the phone's dashed arrow to
  // the cube, teal arcs from the cube to the other two; the stage note at the top; the title ──
  const tThree = T(A, 'three'), [bx, , bz] = W(420, 820);
  node({ id: 'bucket', type: 'clay', about: 'S3 storage: a concrete clay bucket on plot 3, its name cut into it.', at: { x: bx, y: 700, z: bz, rot: ROT, a: 0 }, params: clayParams('ai-bucket') });
  const tb = +(tThree + .75).toFixed(3);
  key('bucket', 'at.a', 0, 0); key('bucket', 'at.a', tb - .01, 0); key('bucket', 'at.a', tb, 1);
  key('bucket', 'at.y', 0, 700); key('bucket', 'at.y', tb, 700); key('bucket', 'at.y', tb + .33, 0, 'ein'); key('bucket', 'at.y', tb + .4, 5, 'eout'); key('bucket', 'at.y', tb + .47, 0, 'ein');
  const arc = (id, about, pts, t, o = {}) => { node({ id, type: 'ink', about, at: { x: 0, y: 0, z: 0 }, params: { pts, w: o.w ?? 2.6, y: .4, ...(o.col && { col: o.col }), ...(o.dash && { dash: o.dash }) } }); key(id, 'draw', 0, 0); key(id, 'draw', t, 0); key(id, 'draw', t + .45, 1, 'eio'); key(id, 'draw', 9.0, 1); key(id, 'draw', 9.4, 0, 'eio'); };
  const P = (u, v) => { const [x, , z] = W(u, v); return [x, z]; }, mid = (a, b, k) => [(a[0] + b[0]) / 2 - (b[1] - a[1]) * k, (a[1] + b[1]) / 2 + (b[0] - a[0]) * k];
  const c1 = P(-250, 0), c2 = P(0, 520), c3 = P(420, 820), ph = P(-1150, 40);
  const toward = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) / l * d, a[1] + (b[1] - a[1]) / l * d]; };
  { const a = toward(ph, c1, 90), b = toward(c1, ph, 120); arc('ph-cube', 'A dashed curved arrow from the phone to the API server: its requests.', [a, mid(a, b, .18), b].map(q => q.map(Math.round)), tThree + .45, { dash: [10, 7] }); }
  for (const [id, to, k] of [['cube-pg', c2, -.22], ['cube-s3', c3, .3]]) { const a = toward(c1, to, 110), b = toward(to, c1, 100); arc(id, `A curved teal arrow from the API server to ${id === 'cube-pg' ? 'Postgres' : 'S3 storage'}: data passing.`, [a, mid(a, b, k), b].map(q => q.map(Math.round)), tThree + .55, { col: '#5fa3b8', w: 3 }); }
  const [sx, , sz] = W(-150, -560);
  node({ id: 'stage', type: 'note', about: 'The stage note: Start of "Weekend Launch" stage, Weekend Launch underlined.', at: { x: sx, y: 0, z: sz, rot: ROT }, params: { text: 'Start of "Weekend Launch" stage', font: 'pen', px: 38, w: 640 } });
  key('stage', 'typed', 0, 0); key('stage', 'typed', tThree + .2, 0); key('stage', 'typed', tThree + .8, 1); key('stage', 'typed', 9.0, 1); key('stage', 'typed', 9.4, 0);
  node({ id: 'stage-line', type: 'ink', about: 'The underline under Weekend Launch.', at: { x: sx, y: 0, z: sz, rot: ROT }, params: { pts: [[-90, 30], [10, 32], [110, 29]], w: 2.4, head: 0, y: .4 } });
  key('slot', 'label', tThree + .2, 1); key('slot', 'label', tThree + .4, 0);
  key('stage-line', 'draw', 0, 0); key('stage-line', 'draw', tThree + .8, 0); key('stage-line', 'draw', tThree + 1.1, 1, 'eio'); key('stage-line', 'draw', 9.0, 1); key('stage-line', 'draw', 9.4, 0, 'eio');
  node({ id: 'title4', type: 'note', about: 'The title, typewriter caps, top left: THREE THINGS.', at: { a: 0 }, params: { text: 'THREE THINGS', face: 'code', px: 44, scale: 1, stand: 0, w: 520, d: 64, align: 'left' } });
  key('title4', 'typed', 0, 0); key('title4', 'typed', tThree, 0); key('title4', 'typed', tThree + .5, 1); key('title4', 'typed', 9.0, 1); key('title4', 'typed', 9.4, 0);
  X.held = [...(X.held ?? []), ['title4', tThree, 9.45, { wf: .25, w: 520, aspect: 64 / 520, mx: .025, my: .05, left: true }]];
  return 'Scene 4 (scripts/ai-app/friday-night.mjs, the creator\'s target frame THREE THINGS): FRIDAY NIGHT, the group chat and ten replies, each a teal bead queuing at the BACKEND TOOL plot (10 TAPS), three plots on "three" with the API server, Postgres and the S3 bucket landing on them, names by hand, the phone\'s dashed arrow and teal arcs, the stage note, THREE THINGS.';
}
