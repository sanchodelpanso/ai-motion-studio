// S13 · pick-and-repeat (plan docs/ai-music-explained/plans/13-pick-and-repeat.md v2): isometric, orthographic, the
// camera zooming and panning only. One pick arcs from tray 1 into the row; three more trays arrive on "MusicGen … four";
// two guesses of four on the staircase; the guesses speed up to 50 by "50", the floor line keeping pace; the song's
// 3:00 card and the counter racing to 9,000 on "nine". Every key on a word.
import { take } from '../../sff/kit.mjs';
export const BOARD = 'ai-music-explained';

// the iso camera: screen axes in the world (yaw 45°, pitch 35.26°); a point on the screen as a world point
const YAW = 45, PITCH = 35.26, r = [Math.SQRT1_2, 0, -Math.SQRT1_2], d = [0.57735, 0.57735, 0.57735], u = [-0.40825, 0.8165, -0.40825];
const W3 = (sx, sy, depth = 0) => [0, 1, 2].map(i => sx * r[i] + sy * u[i] + depth * d[i]);
/** an orbit looking at screen point (sx, sy) of the world, H units tall */
const ISO = (sx, sy, H) => [...W3(sx, sy).map(v => +v.toFixed(1)), YAW, PITCH, 2400, 24, H];
// shots: [screen x, screen y, H]
const CLOSE = [20, 70, 860], CLOSE2 = [30, 66, 826], FOUR = [340, -140, 1400], FOUR2 = [344, -138, 1380];
const STAIR = [60, 110, 860], STAIR2 = [62, 110, 850], WIDE = [880, 598, 2290], WIDE2 = [890, 600, 2250];
// the counter stays above the row (close: over its end; wide: the empty upper left), so it never crosses it; the song's
// card lies below the row in the wide shot's empty lower right, in front and above the floor
const COUNT_CLOSE = [0, 470, 60], COUNT_WIDE = W3(2, 787).map(v => +v.toFixed(1)), CARD = W3(1635, -85, 300).map(v => +v.toFixed(1));

export function build() {
  const X = take(BOARD, 'pick-and-repeat'), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Isometric, orthographic: close on the row\'s end and tray 1; out as the four trays arrive; out again to the 50 columns and the 3:00 card.', at: { x: 0, y: 0, z: 0 }, params: { orbit: ISO(...CLOSE) } });
  X.node({ id: 'gs', type: 'guesses', about: 'The row of token chips (columns of four, table 1 on top), four trays of 2,048 entries with the odds as pillars, the picks, the staircase, the counter, the 1-second line and the 3:00 card.', means: 'the model writing music one guess at a time', at: { x: 0, y: 0, z: 0 } });

  const picks = T('picks'), one = T('one'), row = T('row'), asks = T('asks'), mg = T('music-gen'), four = T('four'), tables = T('tables'), once = T('once');
  const step = T('step'), behind = T('behind'), second = T('second'), fifty = T('50'), three = T('three-minute'), nine = T('nine'), thousand = T('thousand');

  // ── the camera: out as the trays arrive, in on the staircase for "behind the one above", out to the whole row ──
  const cam = [[0, CLOSE], [4.6, CLOSE2, 'linear'], [6.8, FOUR, 'eio'], [8.75, FOUR2, 'linear'], [9.5, STAIR, 'eio'], [9.65, STAIR2, 'linear'], [10.95, WIDE, 'eio'], [L, WIDE2, 'linear']];
  for (const [t, s, e] of cam) k('camera', 'orbit', t, ISO(...s), e);

  // ── 1 · the pillars rise (S12's bars standing on their entries); "2,048 entries"; the pick on "picks" ──
  k('gs', 'rise', 0, 0); go('gs', 'rise', 0.02, 0.38, 0, 1, 'eout');
  k('gs', 'ent', 0, 1); go('gs', 'ent', mg - 0.25, mg + 0.15, 1, 0, 'linear');
  k('gs', 'win', 0, 0); go('gs', 'win', picks, picks + 0.2, 0, 1); go('gs', 'win', 2.1, 2.4, 1, 0);
  k('gs', 'idTag', 0, 0); go('gs', 'idTag', picks + 0.03, picks + 0.3, 0, 1, 'eout'); go('gs', 'idTag', row, row + 0.3, 1, 0, 'linear');
  k('gs', 'pick', 0, 0); go('gs', 'pick', one - 0.02, one + 0.16, 0, 0.18, 'eout'); k('gs', 'pick', row, 1, 'eio');
  k('gs', 'lit0', 0, 0); k('gs', 'lit0', one - 0.04, 0); k('gs', 'lit0', one, 1); go('gs', 'lit0', 2.1, 2.5, 1, 0, 'linear');
  X.beat(0, ['gs'], 'the odds rise on tray 1, 2,048 entries');
  X.beat(picks, ['gs'], 'the pick: entry washed sage, its chip arcs into level 1 of column 10');

  // ── 2 · "asks again": new odds on tray 1 ──
  k('gs', 'odds', 0, 0); go('gs', 'odds', asks, asks + 0.6, 0, 1, 'linear');
  X.beat(asks, ['gs'], 'asks again: new odds');

  // ── 3 · the trays arrive on their words, one after another; MusicGen names them; the levels' tags on "four" ──
  k('gs', 'mg', 0, 0); go('gs', 'mg', mg - 0.05, mg + 0.3, 0, 1, 'eout'); go('gs', 'mg', 8.95, 9.35, 1, 0, 'linear');
  k('gs', 'trayTags', 0, 0); go('gs', 'trayTags', mg - 0.15, mg + 0.2, 0, 1, 'eout');
  for (const [ch, t] of [['t2', mg], ['t3', 5.86], ['t4', four]]) { k('gs', ch, 0, 0); go('gs', ch, t, t + 0.45, 0, 1, 'eout'); }
  k('gs', 'lv', 0, 0); go('gs', 'lv', four, four + 0.45, 0, 1, 'linear');
  k('gs', 'amp2', 0, 0); go('gs', 'amp2', tables, tables + 0.3, 0, 1, 'eout');
  X.beat(mg, ['gs'], 'MusicGen fills all four tables: trays 2, 3, 4 arrive');

  // ── 4 · four picks turn sage, then their chips arc at once; the next four after "behind"; the step-line traces it ──
  go('gs', 'win', 7.0, 7.12, 0, 1); go('gs', 'win', once + 0.05, once + 0.2, 1, 0, 'linear');
  k('gs', 'g', 0, 0); k('gs', 'g', once, 0); k('gs', 'g', once + 0.6, 1, 'eio');
  go('gs', 'odds', 8.0, 8.3, 1, 2, 'linear'); go('gs', 'win', 8.3, 8.42, 0, 1); go('gs', 'win', 8.5, 8.62, 1, 0, 'linear');
  k('gs', 'g', 8.45, 1); k('gs', 'g', 8.95, 2, 'eio');
  k('gs', 'step', 0, 0); go('gs', 'step', 8.95, 9.35, 0, 1, 'linear');
  k('gs', 'stepOut', 0, 0); go('gs', 'stepOut', 9.6, 9.9, 0, 1, 'linear');
  X.beat(once, ['gs'], 'four chips at once, one in each level, on a diagonal');
  X.beat(step, ['gs'], 'each a step behind the one above: the next guess one column on, the step-line round the staircase');

  // ── 5 · the trays leave; guesses speed up to 50 on "50"; the floor line keeps pace; "1 s" and "50" ──
  k('gs', 'calm', 0, 0); go('gs', 'calm', 8.95, 9.65, 0, 1, 'eio');
  k('gs', 'g', 9.9, 2); k('gs', 'g', 10.2, 4, 'linear'); k('gs', 'g', 10.5, 8, 'linear'); k('gs', 'g', 10.8, 16, 'linear'); k('gs', 'g', 11.0, 27, 'linear'); k('gs', 'g', fifty, 39, 'linear');
  k('gs', 'span', 0, 0); k('gs', 'span', second, 0); k('gs', 'span', 10.5, 18, 'eout'); k('gs', 'span', 10.8, 26, 'linear'); k('gs', 'span', 11.0, 37, 'linear'); k('gs', 'span', fifty, 49, 'linear');
  k('gs', 'spanTag', 0, 0); go('gs', 'spanTag', fifty, fifty + 0.3, 0, 1, 'eout');
  X.beat(second, ['gs'], 'a second of music: the guesses run to 50, the floor line under them');

  // ── the counter: it keeps one size on screen as the camera moves; a bump when a guess lands; over the row's end,
  // then up to the wide shot's upper left ──
  ['cx', 'cy', 'cz'].forEach((ch, i) => { k('gs', ch, 0, COUNT_CLOSE[i]); k('gs', ch, 9.65, COUNT_CLOSE[i]); k('gs', ch, 10.95, COUNT_WIDE[i], 'eio'); });
  const cs = [[0, 0.9], [row, 0.9], [row + 0.1, 1.02, 'eout'], [row + 0.35, 0.9, 'eio'], [4.6, 0.9], [6.8, 1.45, 'eio'], [once + 0.6, 1.45], [once + 0.7, 1.62, 'eout'], [once + 0.95, 1.45, 'eio'],
    [8.75, 1.45], [9.5, 0.9, 'eio'], [9.65, 0.9], [10.95, 2.6, 'eio'], [nine, 2.6], [nine + 0.18, 3.0, 'eout'], [thousand + 0.12, 2.8, 'eio']];
  for (const [t, v, e] of cs) k('gs', 'cs', t, v, e);

  // ── 6 · the song: the card on "three-minute"; its cursor and the counter race together to 9,000 on "nine"; × 180 ──
  ['kx', 'ky', 'kz'].forEach((ch, i) => k('gs', ch, 0, CARD[i])); k('gs', 'ks', 0, 1.9);
  k('gs', 'card', 0, 0); go('gs', 'card', three, 13.1, 0, 1, 'eout');
  k('gs', 'curA', 0, 0); go('gs', 'curA', 13.0, 13.2, 0, 1, 'linear');
  k('gs', 'x180', 0, 0); go('gs', 'x180', 13.1, 13.4, 0, 1, 'linear');
  k('gs', 'cur', 0, 1 / 180); k('gs', 'cur', 13.2, 1 / 180); k('gs', 'cur', nine, 1, 'eio');
  k('gs', 'extra', 0, 0); k('gs', 'extra', 13.2, 0); k('gs', 'extra', nine, 8950, 'eio');
  X.beat(three, ['gs'], 'the whole song: 1 s × 180 = 3:00; the counter to 9,000');

  const g = X.done('S13 staged by hand from plan docs/ai-music-explained/plans/13-pick-and-repeat.md v2 (scripts/ai-music/takes/13-pick-and-repeat.mjs).', { transition: { kind: 'dissolve', length: 0.6 } });
  g.dim = '3d';
  for (const n of g.instances) n.at = { x: 0, y: 0, z: 0, a: 1, rot: 0, sc: 1, ...(n.at ?? {}) };
  return { key: 'pick-and-repeat@pencil', graph: g };
}
