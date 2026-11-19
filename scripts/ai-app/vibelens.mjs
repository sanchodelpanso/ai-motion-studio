// Scene 3, vibelens, on from scene 2 in the same take (docs/ai-app-million-users/plans/03-vibelens.md, v2: v1 after
// review 1, renders/ai-app/reviews/03/merged.md). "So instead of memorizing a list of definitions": a typed DEFINITIONS
// sheet slides in; on "build" it is swept off and the black-outline phone slides in standing at the left. Its screen
// fills on the words (photo, chips on "filter", a tap restyles it, the title on "VibeLens"). The USERS card pins top
// right on "viral" (USERS: 10, the goal → 1,000,000 under it). A dashed ink line runs from the phone across the desk;
// on "die" a red burst and APP DIES land on it; on "unlock" the one plot's padlock opens and an arrow runs from the
// crash to it; BACKEND TOOL writes itself in; a sage tick on "save". LAUNCH → LIVE on "launch".
import { W, ROT, AIM, stand, holdToFrame, GLB, clayParams, KP, K } from './desk.mjs';

export function build(X) {
  const { T, S1, node, key } = X, A = 'vibelens', L = S1(A);
  const cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  // ── the camera: settling on the sheet, onto the phone at its own height, one pull out to hold the phone, the crash
  // and the plot, still moving at the cut ──
  cam(36.2, AIM(-930, 60, 0, 1850, 42), 'eout'); cam(38.5, AIM(-940, 60, 0, 1780, 42));
  cam(39.6, AIM(-1250, -40, 170, 1250, 22), 'eio'); cam(43.0, AIM(-1250, -40, 170, 1150, 22));
  cam(48.2, AIM(-720, 80, 50, 2300, 40), 'eio'); cam(52.3, AIM(-720, 80, 50, 2240, 40));
  // on "let's launch" onto the phone, where scene 4 shares the link: still moving at the cut
  cam(L, AIM(-1180, 20, 160, 1500, 28), 'ein');

  // ── beat 1: the definitions sheet ──
  const [sx, , sz] = W(-900, 40), [fx, , fz] = W(400, 40), [ox, , oz] = W(700, 40);
  node({ id: 'sheet', type: 'sheet', about: 'A typed sheet headed DEFINITIONS: the list you would memorise.', at: { x: fx, y: 0, z: fz, rot: ROT, a: 0 },
    params: { title: 'DEFINITIONS', w: 480, d: 620, lines: ['API: an interface between two programs', 'CACHE: a store of answers kept close', 'QUEUE: a line of jobs waiting their turn', 'CONTAINER: a package of code and all it needs'] } });
  key('sheet', 'at.a', 0, 0); key('sheet', 'at.a', 35.39, 0); key('sheet', 'at.a', 35.4, 1); key('sheet', 'at.a', 38.95, 1); key('sheet', 'at.a', 38.96, 0);
  key('sheet', 'at.x', 0, fx); key('sheet', 'at.x', 35.4, fx); key('sheet', 'at.x', 36.2, sx, 'eout'); key('sheet', 'at.x', 38.5, sx); key('sheet', 'at.x', 38.9, ox, 'ein');
  key('sheet', 'at.z', 0, fz); key('sheet', 'at.z', 35.4, fz); key('sheet', 'at.z', 36.2, sz, 'eout'); key('sheet', 'at.z', 38.5, sz); key('sheet', 'at.z', 38.9, oz, 'ein');
  key('sheet', 'typed', 0, 0); key('sheet', 'typed', T(A, 'definitions') - .05, 0); key('sheet', 'typed', 37.5, 1);

  // ── beat 2: the phone slides in standing at the left; its screen fills on the words ──
  const st = stand(ROT, Math.PI / 2), [px, , pz] = W(-1250, 0), [qx, , qz] = W(-1950, 0), H = 360;
  node({ id: 'phone', type: 'phone', about: 'The phone running VibeLens: black outline, white screen.', at: { x: qx, y: H / 2 + 1, z: qz, ...st, a: 0 }, params: { photo: 'vibelens-selfie', w: 180, h: H } });
  const tb = T(A, 'build');
  key('phone', 'at.a', 0, 0); key('phone', 'at.a', tb - .01, 0); key('phone', 'at.a', tb, 1);
  key('phone', 'at.x', 0, qx); key('phone', 'at.x', tb, qx); key('phone', 'at.x', tb + .8, px, 'eout');
  key('phone', 'at.z', 0, qz); key('phone', 'at.z', tb, qz); key('phone', 'at.z', tb + .8, pz, 'eout');
  const ph = (ch, t, v, d = .3) => { key('phone', ch, t, 0); key('phone', ch, t + d, v, 'eout'); };
  key('phone', 'photo', 0, 0); ph('photo', T(A, 'photo'), 1);
  key('phone', 'chips', 0, 0); key('phone', 'chips', T(A, 'filter'), 0); key('phone', 'chips', T(A, 'filter') + .6, 3);
  key('phone', 'app', 0, 0); ph('app', T(A, 'vibelens'), 1, .4);
  // the taps: a chip fills with a ripple and the photo takes its style (noir on "filter"'s heels, anime on "watch",
  // pixel after "viral")
  // (frames: the pixel style turned the line art to noise) the soft anime style last, so the app is left on the drawing
  const taps = [[41.5, 3], [T(A, 'watch'), 2], [44.3, 1]];
  key('phone', 'pick', 0, 0); key('phone', 'tap', 0, 0);
  let was = 0;
  for (const [t, k] of taps) { key('phone', 'pick', t - .01, was); key('phone', 'pick', t, k); was = k; key('phone', 'tap', t - .01, 1); key('phone', 'tap', t, 0); key('phone', 'tap', t + .4, 1); }
  // ── beat 5: LAUNCH rises on "let's", fills, LIVE on "launch" ──
  key('phone', 'launch', 0, 0); key('phone', 'launch', T(A, "let's"), 0); key('phone', 'launch', T(A, 'launch'), 1);

  // ── beat 3: the USERS card, held top right at one size, on "viral"; USERS: 10 on "ten"; the goal under it ──
  node({ id: 'hud', type: 'hud', about: 'The USERS card, pinned top right: USERS: 10, and the goal → 1,000,000.', at: { a: 0 }, params: { lines: ['users'], w: 300, d: 96, model: GLB('ai-users-pill') } });
  const tv = T(A, 'viral');
  holdToFrame(X, 'hud', +(tv - .05).toFixed(2), L, { wf: .13, w: 300, aspect: 96 / 300, mx: .03, my: .045, slide: [tv, .4] });
  key('hud', 'rows', 0, 1); key('hud', 'rows', T(A, 'to', 1), 1); key('hud', 'rows', T(A, 'to', 1) + .2, 2);
  key('hud', 'users', 0, 1); key('hud', 'users', T(A, 'ten'), 1); key('hud', 'users', T(A, 'ten') + .3, 10, 'eout');
  key('hud', 'goal', 0, 0); key('hud', 'goal', T(A, 'to', 1), 0); key('hud', 'goal', T(A, 'million') + .3, 1);

  // ── beat 4: the line, the crash, the plot unlocked, the tool named, saved ──
  node({ id: 'path', type: 'dashline', about: 'A dashed ink line from the phone across the desk: the app\'s path.', at: { x: W(-1150, 140)[0], y: 0, z: W(-1150, 140)[2], rot: ROT }, params: { len: 1550 * K, w: 2.4 } });
  key('path', 'draw', 0, 0); key('path', 'draw', T(A, 'every'), 0); key('path', 'draw', 48.6, 1, 'eio');
  const tDie = T(A, 'die'), tUn = T(A, 'unlock'), tSave = T(A, 'save'), out0 = 52.8, out1 = 53.3;
  node({ id: 'crash', type: 'mark', about: 'A red ink burst on the line: the app dies.', at: { x: W(-660, 140)[0], y: 0, z: W(-660, 140)[2], rot: ROT }, params: { kind: 'burst', size: 150 } });
  key('crash', 'k', 0, 0); key('crash', 'k', tDie, 0); key('crash', 'k', tDie + .18, 1, 'eout'); key('crash', 'k', out0, 1); key('crash', 'k', out1, 0, 'eio');
  node({ id: 'dies', type: 'note', about: 'A handwritten ink note under the burst: APP DIES.', at: { x: W(-760, 380)[0], y: 0, z: W(-760, 380)[2], rot: ROT }, params: { text: 'APP DIES', font: 'pen', px: 52, w: 320, d: 90 } });
  key('dies', 'typed', 0, 0); key('dies', 'typed', tDie + .05, 0); key('dies', 'typed', tDie + .5, 1); key('dies', 'typed', out0, 1); key('dies', 'typed', out1, 0);
  node({ id: 'slot', type: 'plot', about: 'The place the first backend tool will land, padlocked; BACKEND TOOL written in it.', at: { x: W(-250, 0)[0], y: 0, z: W(-250, 0)[2], rot: ROT }, params: { w: 420, d: 300, label: 'BACKEND TOOL' } }); key('slot', 'at.sc', 0, .62);
  key('slot', 'draw', 0, 0); key('slot', 'draw', 49.0, 0); key('slot', 'draw', 49.5, 1, 'eio');
  key('slot', 'open', 0, 0); key('slot', 'open', tUn, 0); key('slot', 'open', tUn + .4, 1, 'eout');
  key('slot', 'done', 0, 0); key('slot', 'done', tUn + .2, 0); key('slot', 'done', tUn + .4, 1, 'eout');
  key('slot', 'label', 0, 0); key('slot', 'label', T(A, 'exact'), 0); key('slot', 'label', T(A, 'tool') + .1, 1);
  node({ id: 'to-slot', type: 'ink', about: 'An ink arrow from the crash to the plot: the crash unlocks the tool.', at: { x: W(0, 0)[0], y: 0, z: W(0, 0)[2], rot: ROT }, params: { pts: KP([[-520, 345], [-440, 280], [-400, 172]]), w: 2.6, y: .3 } });
  key('to-slot', 'draw', 0, 0); key('to-slot', 'draw', tUn, 0); key('to-slot', 'draw', tUn + .75, 1, 'eio'); key('to-slot', 'draw', out0, 1); key('to-slot', 'draw', out1, 0, 'eio');
  node({ id: 'saved', type: 'mark', about: 'A sage disc with a white tick on the APP DIES note: saved.', at: { x: W(-560, 430)[0], y: 0, z: W(-560, 430)[2], rot: ROT }, params: { kind: 'tick', size: 70 } });
  key('saved', 'k', 0, 0); key('saved', 'k', tSave, 0); key('saved', 'k', tSave + .3, 1, 'eout'); key('saved', 'k', out0, 1); key('saved', 'k', out1, 0, 'eio');
  return 'Scene 3 (scripts/ai-app/vibelens.mjs, plan v2): DEFINITIONS swept off on "build", the phone slides in and fills on the words, USERS: 10 → 1,000,000 pinned on "viral", the line, APP DIES on "die", the plot unlocked with an arrow on "unlock", BACKEND TOOL written in, saved on "save", LIVE on "launch".';
}
