// Scene 3, vibelens, on from scene 2 in the same take, built to the creator's target frame "VIBELENS" (docs/
// ai-app-million-users/targets/README.md, 2026-11-19), seen from the front (yaw 0). "So instead of memorizing a list of
// definitions": a typed DEFINITIONS sheet slides in; on "build" it is swept off and the phone slides into the middle,
// large, leaning back to face the camera. Its screen fills on the words (photo, the round filter chips on "filter", a
// tap restyles it, the title on "VibeLens"); the title VIBELENS top left. On "viral" the pinned card USERS: 10 →
// 1,000,000 and the note "The challenge: ten to a million users!" with an arrow to the phone. On "die" a terracotta
// starburst APP DIES at the right; on "unlock" a dashed arrow down to a dashed padlocked plot, which opens, BACKEND TOOL
// written in it. STATUS: GET READY and LAUNCH → LIVE on "Let's launch".
import { stand } from './desk.mjs';

const deg = d => d * Math.PI / 180;

export function build(X) {
  const { T, S1, node, key } = X, A = 'vibelens', L = S1(A);
  const front = (x, y, z, d, p = 32) => [x, y, z, 0, p, d, 20], cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  // ── the camera: on the sheet, onto the phone as its screen fills, back to the whole frame on "viral", a slow push,
  // still moving at the cut ──
  cam(36.2, front(0, 20, 30, 1700, 40), 'eout'); cam(38.5, front(0, 20, 30, 1640, 40));
  cam(39.6, front(0, 175, 20, 1420, 24), 'eio'); cam(43.0, front(0, 175, 20, 1340, 24));
  // (the creator's comments: words lie on the paper) higher, so what is written on the paper reads
  cam(T(A, 'viral') + .6, front(0, 60, 60, 2050, 44), 'eio'); cam(52.3, front(0, 60, 60, 1960, 44));
  cam(L, front(0, 150, 40, 1500, 28), 'eio');

  // ── beat 1: the definitions sheet slides in, swept off on "build" ──
  node({ id: 'sheet', type: 'sheet', about: 'A typed sheet headed DEFINITIONS: the list you would memorise.', at: { x: 1600, y: 0, z: 40, a: 0 },
    params: { title: 'DEFINITIONS', w: 480, d: 620, lines: ['API: an interface between two programs', 'CACHE: a store of answers kept close', 'QUEUE: a line of jobs waiting their turn', 'CONTAINER: a package of code and all it needs'] } });
  key('sheet', 'at.a', 0, 0); key('sheet', 'at.a', 35.39, 0); key('sheet', 'at.a', 35.4, 1); key('sheet', 'at.a', 38.95, 1); key('sheet', 'at.a', 38.96, 0);
  key('sheet', 'at.x', 0, 1600); key('sheet', 'at.x', 35.4, 1600); key('sheet', 'at.x', 36.2, 0, 'eout'); key('sheet', 'at.x', 38.5, 0); key('sheet', 'at.x', 38.9, -1800, 'ein');
  key('sheet', 'typed', 0, 0); key('sheet', 'typed', T(A, 'definitions') - .05, 0); key('sheet', 'typed', 37.5, 1);

  // ── beat 2: the phone slides into the middle, leaning back to face the camera; its screen fills on the words ──
  const H = 360, lean = deg(68), py = +(Math.sin(lean) * H / 2 + 1).toFixed(1), st = stand(0, lean);
  node({ id: 'phone', type: 'phone', about: 'The phone running VibeLens: black outline, white screen, the round filter chips.', at: { x: -1700, y: py, z: 0, ...st, a: 0 }, params: { photo: 'vibelens-selfie', w: 180, h: H } });
  const tb = T(A, 'build');
  key('phone', 'at.a', 0, 0); key('phone', 'at.a', tb - .01, 0); key('phone', 'at.a', tb, 1);
  key('phone', 'at.x', 0, -1700); key('phone', 'at.x', tb, -1700); key('phone', 'at.x', tb + .8, 0, 'eout');
  const ph = (ch, t, v, d = .3) => { key('phone', ch, t, 0); key('phone', ch, t + d, v, 'eout'); };
  key('phone', 'photo', 0, 0); ph('photo', T(A, 'photo'), 1);
  key('phone', 'chips', 0, 0); key('phone', 'chips', T(A, 'filter'), 0); key('phone', 'chips', T(A, 'filter') + .6, 3);
  key('phone', 'app', 0, 0); ph('app', T(A, 'vibelens'), 1, .4);
  // the taps: a chip fills with a ripple and the photo takes its style, the soft anime style last
  const taps = [[41.5, 3], [T(A, 'watch'), 2], [44.3, 1]];
  key('phone', 'pick', 0, 0); key('phone', 'tap', 0, 0);
  let was = 0;
  for (const [t, k] of taps) { key('phone', 'pick', t - .01, was); key('phone', 'pick', t, k); was = k; key('phone', 'tap', t - .01, 1); key('phone', 'tap', t, 0); key('phone', 'tap', t + .4, 1); }
  // ── beat 5: LAUNCH rises on "let's", fills, LIVE on "launch" ──
  key('phone', 'launch', 0, 0); key('phone', 'launch', T(A, "let's"), 0); key('phone', 'launch', T(A, 'launch'), 1);

  // ── beat 3: the challenge, written at the left with an arrow to the phone, on "viral" ──
  const tv = T(A, 'viral'), tTen = T(A, 'ten'), tMil = T(A, 'million');
  node({ id: 'challenge', type: 'note', about: 'The challenge, by hand: ten to a million users.', at: { x: -360, y: 0, z: 20 }, params: { text: 'The challenge:\nten to a million users!', font: 'pen', px: 38, w: 400, d: 120, stand: 0 } });
  key('challenge', 'typed', 0, 0); key('challenge', 'typed', tTen - .1, 0); key('challenge', 'typed', tMil + .3, 1);
  const ink = (id, about, pts, t, dur, o = {}) => { node({ id, type: 'ink', about, at: { x: 0, y: 0, z: 0 }, params: { pts, w: o.w ?? 2.6, y: .3, ...(o.dash && { dash: o.dash }) } }); key(id, 'draw', 0, 0); key(id, 'draw', t, 0); key(id, 'draw', t + dur, 1, 'eio'); };
  ink('to-phone', 'An ink arrow from the challenge to the phone.', [[-200, 58], [-150, 72], [-108, 40]], tMil + .1, .5);
  // ── beat 4: on "die" the burst at the right; on "unlock" a dashed arrow down to the padlocked plot, which opens ──
  const tDie = T(A, 'die'), tUn = T(A, 'unlock');
  node({ id: 'crash', type: 'mark', about: 'A terracotta starburst with APP DIES in it: the app dies.', at: { x: 340, y: 0, z: -30 }, params: { kind: 'burst', size: 200, col: '#b9634b', text: 'APP\nDIES' } });
  key('crash', 'k', 0, 0); key('crash', 'k', tDie, 0); key('crash', 'k', tDie + .3, 1, 'eout');
  ink('to-slot', 'A dashed arrow from the crash down to the plot: the crash unlocks the tool.', [[345, 40], [370, 95], [355, 135]], tUn - .1, .5, { dash: [10, 7] });
  node({ id: 'slot', type: 'plot', about: 'A dashed square with a padlock, BACKEND TOOL written in it: the tool built to save the app.', at: { x: 360, y: 0, z: 240 }, params: { w: 260, d: 190 } });
  key('slot', 'draw', 0, 0); key('slot', 'draw', tDie + .3, 0); key('slot', 'draw', tDie + .8, 1, 'eio');
  key('slot', 'open', 0, 0); key('slot', 'open', tUn + .3, 0); key('slot', 'open', tUn + .7, 1, 'eout');
  key('slot', 'done', 0, 0); key('slot', 'done', tUn + .5, 0); key('slot', 'done', tUn + .7, 1, 'eout');
  // BACKEND TOOL in Inter caps under the plot, written on "exact … tool"
  node({ id: 'slot-name', type: 'note', about: 'BACKEND TOOL, under the plot: the tool built to save the app.', at: { x: 360, y: 0, z: 410 }, params: { text: 'BACKEND TOOL', font: 'inter', face: 'label', px: 30, w: 340, stand: 0, slant: .2, col: '#2b2825' } });
  key('slot-name', 'typed', 0, 0); key('slot-name', 'typed', T(A, 'exact'), 0); key('slot-name', 'typed', T(A, 'tool') + .1, 1);

  // ── what has been said leaves on "Let's launch" as the camera closes on the phone: the launch take starts on the phone
  // and the card alone ──
  const o0 = 52.8, o1 = 53.3;
  key('crash', 'k', o0, 1); key('crash', 'k', o1, 0, 'eio');
  for (const id of ['to-slot', 'to-phone']) { key(id, 'draw', o0, 1); key(id, 'draw', o1, 0, 'eio'); }
  for (const ch of ['draw', 'open', 'done']) { key('slot', ch, o0, 1); key('slot', ch, o1, 0, 'eio'); }
  for (const id of ['slot-name', 'challenge']) { key(id, 'typed', o0, 1); key(id, 'typed', o1, 0); }
  // ── the pinned card, from "viral" (the first scene with users) ──
  // (2026-11-19, the creator) no heading on screen
  // (the creator's comments) a paper note lying on the desk at the top right, bent, pinned, typed in the worn typewriter
  // face; slid in on "viral", its STATUS line typed on "Let's"
  const HX = 470, HZ = -250;
  node({ id: 'hud3', type: 'hud', about: 'A paper note pinned on the desk: USERS: 10 → 1,000,000 / STATUS: GET READY.', at: { x: HX, y: 0, z: HZ - 900, rot: -.06, a: 0 }, params: { desk: 1, texts: ['USERS: 10 -> 1,000,000', 'STATUS: GET READY'], w: 330, d: 110, px: 9 } });
  key('hud3', 'at.a', 0, 0); key('hud3', 'at.a', tv - .01, 0); key('hud3', 'at.a', tv, 1);
  key('hud3', 'at.z', 0, HZ - 900); key('hud3', 'at.z', tv, HZ - 900); key('hud3', 'at.z', tv + .5, HZ, 'eout');
  key('hud3', 'rows', 0, 0); key('hud3', 'rows', tMil, 0); key('hud3', 'rows', tMil + .4, 1); key('hud3', 'rows', T(A, "let's"), 1); key('hud3', 'rows', T(A, "let's") + .4, 2);
  return 'Scene 3 (scripts/ai-app/vibelens.mjs, the creator\'s target frame VIBELENS): DEFINITIONS swept off on "build", the phone large in the middle filling on the words, the title, the challenge with an arrow, USERS: 10 → 1,000,000, APP DIES burst on "die", a dashed arrow to the padlocked plot opening on "unlock", BACKEND TOOL, GET READY and LIVE on "Let\'s launch".';
}
