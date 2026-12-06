// SC 21 · autopilot (the end): one navy panel with both days, 5 May 2025 −5.1% and 2 December 2026 +0.39%; the loop,
// running by itself; his own words on teaching, 2017, full screen; the float, a bar a decade, sixty years of it; scene
// 1's line on graph paper: his cut-out lifts away, the outline stays, the line runs on, flat and green; in memory, his
// photo, WARREN BUFFETT, 1930 – 2026; the like and subscribe buttons pressed in turn, no words; black (../ending.mjs).
import { take } from '../../sff3d/kit.mjs';
import { CLIP_AT, SAID, words, LEAD, pauseAt } from '../kit2.mjs';
import { ending } from '../ending.mjs';
export const BOARD = 'buffett-legal-loophole';

export function build(style = 'collage') {
  const X = take(BOARD, 'autopilot', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go, E = ending(T('wednesday'), L);
  X.node({ id: 'camera', type: 'camera', about: 'A push on the two days; on the loop; still on the footage; a push on the bars; a slow push on the line; black.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 's15', type: 's15', about: 'Both days on one navy panel (scripts/buffett2/parts/s15.js).', at: { x: 800, y: 450 } });
  X.node({ id: 's9', type: 's9', about: 'The loop, running; the float bars.', at: { x: 800, y: 450 } });
  X.node({ id: 's16', type: 's16', about: 'His words on teaching, 2017; the line and his outline; in memory; like and subscribe (scripts/buffett2/parts/s16.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'reel', type: 'reel', about: 'Black at the very end.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // by December 2026, nothing left to break: both days; the fall of May 2025, then 2 December, flat and green
  k('s15', 'navy', 0, 1); go('s15', 'red', .1, .8, 0, 1, 'eio'); go('s15', 'redTag', .6, .9, 0, 1, 'linear');
  go('s15', 'green', T('december') - .1, T('twenty-six') + .2, 0, 1, 'eio'); go('s15', 'greenTag', T('twenty-six') + .1, T('twenty-six') + .45, 0, 1, 'linear');
  X.beat(0, ['s15'], 'both days: 5 MAY 2025 −5.1%, 2 DEC 2026 +0.39%');
  // the loophole was on autopilot: the loop, running by itself
  const a0 = T('the') - .1;
  k('s9', 'tt', 0, 30); k('s9', 'tt', L, 30 + L, 'linear');
  // (the circuit's paper slides in over the dark panel, everything on it already running; the dark panel goes once covered)
  const p0 = T('break') - .25, p1 = p0 + .6;   // (in on "break": the callback holds three seconds or more before the clip)
  go('s9', 'paper', p0, p1, 0, 1, 'linear');
  for (const ch of ['ftank', 'pipe', 'bottle', 'train', 'apple', 'y1', 'y2', 'y3', 'ret', 'loop', 'sh', 'div']) { k('s9', ch, p0 - .001, 0); k('s9', ch, p0, 1); }
  for (const ch of ['dots', 'retF', 'inF']) { k('s9', ch, 0, 0); k('s9', ch, p0 - .001, 0); k('s9', ch, p0, 20); k('s9', ch, L, 20 + L - p0, 'linear'); }
  k('s15', 'navy', p1 - .001, 1); k('s15', 'navy', p1, 0);
  // his cut-out at the valve; on "autopilot" he lifts away and the loop runs on without him
  k('s9', 'buff', p0 - .001, 0); k('s9', 'buff', p0, 1); go('s9', 'buffOut', T('autopilot') - .15, T('autopilot') + .55, 0, 1, 'linear');
  X.beat(a0, ['s9'], 'the loop at its valve, his cut-out beside it; he lifts away, the loop runs on by itself');
  // his own words, 2017: full screen, with its own sound
  const C = pauseAt(X, 'p2102') + LEAD, at = CLIP_AT['ft-2017-teach'], c0 = C - .4, c1 = pauseAt(X, 'p2103') - .05;
  k('s16', 'ft', 0, 0); k('s16', 'ft', c0 - .001, 0); k('s16', 'ft', c0, 1); k('s16', 'ft', c1 - .001, 1); k('s16', 'ft', c1, 0);
  go('s16', 'play', c0, c1, at - .4, at + (c1 - C), 'linear'); go('s16', 'push', c0, c1, 0, 1, 'linear'); go('s16', 'tag', c0 + .2, c0 + .55, 0, 1, 'linear');
  // (his words are heard, never subtitled)
  X.beat(c0, ['s16'], '6 MAY 2017: his own words on teaching');
  // sixty years building the greatest financial loophole in history: the float, a bar a decade
  go('s9', 'navy1', c1, c1 + .01, 0, 1, 'linear');
  k('s9', 'bars', 0, 0); k('s9', 'bars', c1, 0); k('s9', 'bars', c1 + .3, 1 / 8, 'eout'); k('s9', 'bars', T('history') + .1, 1, 'linear');
  go('s9', 'f19', c1 + .2, c1 + .5, 0, 1, 'linear'); go('s9', 'f178', T('history') - .2, T('history') + .2, 0, 1, 'linear');
  X.beat(c1, ['s9'], 'the float: $19M in 1967 … $178B in 2025');
  // engineered so well that the day he left was an ordinary Wednesday: the line; his cut-out lifts away; the line runs on
  const f0 = T('and') - .35;
  go('s16', 'lineSheet', f0, f0 + .55, 0, 1, 'linear'); go('s16', 'date', f0 + .45, f0 + .8, 0, 1, 'linear');
  k('s16', 'line', 0, 0); k('s16', 'line', f0 + .5, 0); k('s16', 'line', T('ordinary') + .35, .62, 'linear'); k('s16', 'line', E.lineEnd, 1, 'eout');
  go('s16', 'leave', T('finally') - .1, T('left', 1) + .5, 0, 1, 'linear'); go('s16', 'up', T('wednesday') - .1, T('wednesday') + .3, 0, 1, 'linear');
  X.beat(f0, ['s16'], 'the 2 December line; his cut-out lifts away; the line runs on, flat and green');
  // in memory: he died on 1 December 2026, at 96; a dark sheet over the line, his photo, his name, 1930 – 2026
  go('s16', 'mem', E.mem, E.mem + .9, 0, 1, 'linear'); go('s16', 'photo', E.photo, E.photo + .45, 0, 1, 'linear');
  go('s16', 'name', E.name, E.name + .5, 0, 1, 'linear'); go('s16', 'years', E.years, E.years + .5, 0, 1, 'linear');
  X.beat(E.mem, ['s16'], 'in memory: his photo, WARREN BUFFETT, 1930 – 2026');
  // like and subscribe, without a word: down the same dark sheet, then like, subscribe and the bell pressed in turn
  go('s16', 'card', E.card, E.card + 1, 0, 1, 'linear');
  ['like', 'sub', 'bell'].forEach((ch, i) => go('s16', ch, E.taps[i], E.taps[i] + .8, 0, 1, 'linear'));
  X.beat(E.card, ['s16'], 'like, subscribe, the bell: three paper buttons pressed in turn, no words');
  // black
  go('s16', 'fade', E.black0, E.black1, 0, 1, 'eio'); k('reel', 'black', 0, 0); k('reel', 'black', E.black1, 0); k('reel', 'black', E.black1 + .01, 1);
  X.beat(E.black0, ['reel'], 'black');
  // the camera
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', p0, [818, 454, 1.055], 'linear'); k('camera', 'view', p1, [785, 520, 1.04], 'eio'); k('camera', 'view', T('autopilot') + .6, [790, 518, 1.05], 'linear'); k('camera', 'view', c0 - .01, [800, 516, 1.08], 'eio');
  k('camera', 'view', c0, [800, 450, 1]); k('camera', 'view', c1 - .01, [800, 450, 1]); k('camera', 'view', c1, [760, 480, 1.16]); k('camera', 'view', T('history') + .2, [800, 452, 1.0], 'eio'); k('camera', 'view', f0, [800, 448, 1.04], 'linear');   // (close on the first bars, back as they grow)
  k('camera', 'view', f0 + .55, [800, 450, 1], 'eio'); k('camera', 'view', T('left', 1), [860, 452, 1.03], 'linear'); k('camera', 'view', E.mem, [868, 444, 1.055], 'linear');
  k('camera', 'view', E.mem + .9, [800, 450, 1], 'eio'); k('camera', 'view', E.card, [760, 450, 1.04], 'linear'); k('camera', 'view', E.card + 1, [800, 450, 1], 'eio'); k('camera', 'view', L, [800, 448, 1.025], 'linear');   // (a slow push on his photo; the buttons held)
  return { key: 'autopilot@collage', graph: X.done('Buffett recut SC 21 (scripts/buffett2/takes/21-autopilot.mjs).') };
}
