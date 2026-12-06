// SC 16 · teacher (docs/buffett/plans/05-16-staging.md, round 4): the 2017 meeting full screen, his own words on teaching
// on a slip as he says them; the lesson as the machine, its parts landing in a row as they are named, then the handover;
// last, scene 1's 2 December line: his cut-out lifts away, its outline stays, and the line runs on past it, flat and green.
// Scene 15's panel is held until the footage covers it.
import { take } from '../../sff3d/kit.mjs';
import { S15_CAM, S15_END } from './15-the-day-after.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
// his words inside the clip (seconds from where his voice starts), from the pauses in it
const SAID = [.07, .17, .45, .6, .95, 1.0, 1.1, 1.45, 1.68, 2.17, 2.3, 2.45, 2.55, 2.85, 3.05, 3.15, 3.63, 3.78, 3.92, 4.1, 4.24, 4.42];

export function build(style = 'collage') {
  const X = take(BOARD, 'teacher', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  // his voice: the pause after p1601 (ends 4.816 s), then 0.45 s in (scripts/buffett/place-clips.ts); his line is 6.08 s into the shot
  const C = 4.816 + .45, AT = 6.08 - C;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; still on the footage (the push is inside it); along the row of parts; a slow push on the line and the outline to the end.', at: { x: 0, y: 0 }, params: { view: S15_CAM } });
  X.node({ id: 's15', type: 's15', about: 'Scene 15 as it ended: the four foundations, until the footage covers it.', at: { x: 800, y: 450 } });
  X.node({ id: 's16', type: 's16', about: 'Everything of scene 16, by channels (scripts/buffett/parts/s16.js).', means: 'the lesson is the machine; built so well that the day he left was an ordinary day', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(S15_END)) k('s15', ch, 0, v);
  for (const ch of ['navy2', 'cream', 'navy']) { k('s15', ch, .7, 1); k('s15', ch, .72, 0, 'linear'); }
  // 6 May 2017: the meeting full screen; the shot plays at its own speed under the voice, to its last frame
  go('s16', 'ft', 0, .65, 0, 1, 'linear'); k('s16', 'play', 0, AT); k('s16', 'play', 10.04, 10.04 + AT, 'linear');
  go('s16', 'push', .3, 10.2, 0, 1, 'linear'); go('s16', 'tag', .6, 1.0, 0, 1, 'linear');
  X.beat(0, ['s16'], '6 MAY 2017: the meeting full screen; someone asks how he wants to be remembered');
  go('s16', 'low', C - .4, C + .1, 0, 1, 'linear'); go('s16', 'slip', C - .3, C + .2, 0, 1, 'linear');
  k('s16', 'words', 0, 0); SAID.forEach((s, i) => { k('s16', 'words', C + s, i); k('s16', 'words', C + s + .12, i + 1, 'linear'); });
  go('s16', 'sw', C + 2.45, C + 3.6, 0, 1, 'linear');
  X.beat(C - .4, ['s16'], 'his own words on the slip as he says them; amber on "a decent job of teaching"');
  // the lesson was the machine: the parts land in a row as they are named; then the handover
  const p0 = C + 4.608 + .1;
  go('s16', 'paper', p0, p0 + .62, 0, 1, 'linear'); go('s16', 'title', T('machine') - .1, T('machine') + .3, 0, 1, 'linear');
  go('s16', 'p1', T('buy') - .1, T('buy') + .35, 0, 1, 'linear'); go('s16', 'p2', T('pay') - .1, T('pay') + .35, 0, 1, 'linear');
  go('s16', 'p3', T('give') - .1, T('give') + .35, 0, 1, 'linear'); go('s16', 'p4', T('build') - .1, T('build') + .35, 0, 1, 'linear');
  X.beat(p0, ['s16'], "THE MACHINE: 1 See's, 2 the float, 3 time, 4 the handover (Abel and Howard)");
  // the day you leave is an ordinary day: scene 1's line; his cut-out lifts away; the line runs on past the outline
  const f0 = T('that', 2) - .4;
  go('s16', 'lineSheet', f0, f0 + .6, 0, 1, 'linear'); go('s16', 'dock', f0 - .05, f0 + .65, 0, 1, 'eio'); go('s16', 'date', f0 + .5, f0 + .85, 0, 1, 'linear');
  k('s16', 'line', 0, 0); k('s16', 'line', f0 + .55, 0); k('s16', 'line', T('ordinary') + .35, .62, 'linear'); k('s16', 'line', L - .4, 1, 'linear');
  go('s16', 'leave', T('leave') - .2, T('leave') + .65, 0, 1, 'linear'); go('s16', 'up', T('day', 1) - .1, T('day', 1) + .3, 0, 1, 'linear');
  X.beat(f0, ['s16'], '2 DEC 2026: the line; his cut-out lifts away, a white outline stays; the line runs on, flat, past it');
  // the camera
  k('camera', 'view', 0, S15_CAM); k('camera', 'view', .65, [800, 450, 1], 'eio'); k('camera', 'view', p0, [800, 450, 1], 'linear');
  k('camera', 'view', p0 + .62, [800, 440, 1.06], 'eio'); k('camera', 'view', T('long'), [800, 446, 1.02], 'linear'); k('camera', 'view', T('build') + .3, [800, 450, 1.0], 'eio');
  k('camera', 'view', f0, [800, 452, 1.01], 'linear'); k('camera', 'view', f0 + .6, [800, 450, 1], 'eio'); k('camera', 'view', T('leave'), [860, 452, 1.03], 'linear');
  k('camera', 'view', L, [870, 440, 1.05], 'linear');
  return { key: 'teacher@collage', graph: X.done('Buffett SC 16 staged by hand (scripts/buffett/takes/16-teacher.mjs), round 4.') };
}
