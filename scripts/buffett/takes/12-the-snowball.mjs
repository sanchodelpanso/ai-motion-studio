// SC 12 · the-snowball (docs/buffett/plans/05-16-staging.md, round 4): his fortune by age on graph paper, the snowball
// riding the head of the line; under 1 % at 50, 3 % at 65, 97 % after; then the card tilts into a hill and the snowball
// rolls down it through the last sentence, the cash, See's and the float sticking to it, the ages lighting as it passes;
// the machine's three parts land, the third the snowball. Scene 11's office is held until the card covers it.
import { take } from '../../sff3d/kit.mjs';
import { take as take2d } from '../../sff/kit.mjs';
import { S11_CAM, S11_END } from './11-omaha.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
export const S12_CAM = [830, 468, 1.04];
export const S12_END = { rateUp: 1, paper: 1, age: 96, own: 1, ball: 96, tilt: 1, rolling: 1, cash: 1, sees: 1, tank: 1, p1: 1, p2: 1, p3: 1, brk: 1, rate: 1, span: 1, spanOut: 1, one: 1, arrow: 1, big: 1, dollarOut: 1, d50: 1, d65: 1, d65t: 1, fill: 1, f97: 1, ret: 1, pop: 1 };

export function build(style = 'collage') {
  const X = take(BOARD, 'the-snowball', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; close on the flat years, back for the turn up; wide on the hill, then riding the snowball down it.', at: { x: 0, y: 0 }, params: { view: S11_CAM } });
  X.node({ id: 's11', type: 's11', about: 'Scene 11 as it ended: his office, the reports on it.', at: { x: 800, y: 450 } });
  X.node({ id: 's12', type: 's12', about: 'Everything of scene 12, by channels (scripts/buffett/parts/s12.js).', means: 'his fortune came late: a snowball needs wet snow (cash) and a long hill (time)', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // scene 11 as it ended, the office still playing, until the card covers it
  const S11 = take2d(BOARD, 'omaha'), o11 = S11.T('the', 2) - .25, play2 = 20.5 + (S11.L - o11);
  for (const [ch, v] of Object.entries(S11_END)) if (ch !== 'play2') k('s11', ch, 0, v);
  k('s11', 'play2', 0, play2); k('s11', 'play2', .8, play2 + .8, 'linear'); k('s11', 'office', .72, 1); k('s11', 'office', .74, 0, 'linear');
  // the card: his fortune by age; ×1.2 a year, for sixty years; $1 → $56,000
  go('s12', 'paper', 0, .7, 0, 1, 'linear');
  go('s12', 'brk', .45, .85, 0, 1, 'linear'); go('s12', 'rate', T('twenty') - .1, T('twenty') + .3, 0, 1, 'linear'); go('s12', 'rateUp', T('that') - .2, T('that') + .45, 0, 1, 'eio');
  go('s12', 'span', T('sixty') - .1, E('years') + .2, 0, 1, 'linear');
  go('s12', 'one', T('one') - .1, T('one') + .3, 0, 1, 'linear'); go('s12', 'arrow', T('dollar') + .15, T('fifty') + .05, 0, 1, 'linear'); go('s12', 'big', T('fifty') - .1, T('fifty') + .3, 0, 1, 'linear');
  X.beat(0, ['s12'], 'HIS FORTUNE · BY AGE: ×1.2 A YEAR, 60 YEARS; $1 at the start, $56,000 at the end');
  // the first twenty years: the line flat, the snowball tiny at its head; the camera close
  const b0 = T('but') - .1;
  go('s12', 'dollarOut', b0, b0 + .4, 0, 1, 'linear'); go('s12', 'spanOut', b0, b0 + .4, 0, 1, 'linear');
  k('s12', 'age', 0, 35); k('s12', 'age', T('first'), 35); k('s12', 'age', E('nothing'), 55, 'linear'); k('s12', 'age', T('sixty-five') + .1, 65, 'linear');
  X.beat(b0, ['s12'], 'the line from 35, flat; a tiny snowball rides its head');
  go('s12', 'd50', T('less') - .1, T('less') + .3, 0, 1, 'linear');
  go('s12', 'd65', T('sixty-five') - .05, T('sixty-five') + .3, 0, 1, 'linear'); go('s12', 'd65t', T('few') - .1, T('few') + .3, 0, 1, 'linear');
  X.beat(T('at'), ['s12'], '<1% at 50; 3% at 65');
  // everything else: the line turns up; amber after 65; 97 %; the line at 65 on "retired"
  const e0 = T('everything') - .05;
  k('s12', 'age', e0, 65); k('s12', 'age', T('after') + .15, 96, 'eio');
  go('s12', 'fill', e0 + .2, e0 + .7, 0, 1, 'linear'); go('s12', 'f97', T('after') + .05, T('after') + .45, 0, 1, 'linear'); go('s12', 'ret', T('retired') - .1, T('retired') + .45, 0, 1, 'linear');
  X.beat(e0, ['s12'], 'the line turns up after 65: 97% AFTER 65, amber under it');
  // he called it a snowball: it swells once; the card tilts into a hill (1.5 s), the snowball back to its top
  const s0 = T('snowball') - .05, t0 = s0 + .3, t1 = t0 + 1.5;
  go('s12', 'pop', s0, s0 + .45, 0, 1, 'linear');
  k('s12', 'own', t0 - .02, 0); k('s12', 'own', t0, 1, 'linear');
  go('s12', 'tilt', t0, t1, 0, 1, 'eio');
  k('s12', 'ball', 0, 96); k('s12', 'ball', t0, 96); k('s12', 'ball', t1, 35, 'eio');
  X.beat(s0, ['s12'], 'the snowball named; the card tilts: the line is a long hill, the ages flags on it');
  // it rolls through the whole of the last sentence: slow on the flat years, fast at the end; things stick to it
  k('s12', 'rolling', t1 + .1, 0); k('s12', 'rolling', t1 + .12, 1, 'linear');
  k('s12', 'ball', t1 + .1, 35); k('s12', 'ball', T('the', 2), 47, 'linear'); k('s12', 'ball', T('float'), 63, 'linear'); k('s12', 'ball', T('time') + .25, 96, 'eout');
  go('s12', 'cash', T('cash') - .15, T('cash') + .4, 0, 1, 'linear'); go('s12', 'sees', T('candy') - .1, T('candy') + .45, 0, 1, 'linear'); go('s12', 'tank', T('float') - .1, T('float') + .45, 0, 1, 'linear');
  go('s12', 'p1', T('candy') + .35, T('candy') + .7, 0, 1, 'linear'); go('s12', 'p2', T('float') + .35, T('float') + .7, 0, 1, 'linear'); go('s12', 'p3', T('hill', 1) - .1, T('hill', 1) + .3, 0, 1, 'linear');
  X.beat(T('the', 2), ['s12'], 'the snowball rolls down: a bill, See\'s, the float stick to it; the ages light; parts 1, 2, 3');
  // the camera
  k('camera', 'view', 0, S11_CAM); k('camera', 'view', .75, [800, 466, 1], 'eio'); k('camera', 'view', b0, [800, 460, 1.03], 'linear');
  k('camera', 'view', b0 + .9, [470, 640, 1.75], 'eio'); k('camera', 'view', E('nothing'), [560, 640, 1.75], 'linear'); k('camera', 'view', T('less'), [560, 632, 1.72], 'linear');
  k('camera', 'view', T('sixty-five') + .1, [690, 620, 1.5], 'eio'); k('camera', 'view', e0, [700, 615, 1.48], 'linear'); k('camera', 'view', T('after') + .2, [800, 466, 1], 'eio');
  k('camera', 'view', s0, [800, 462, 1.03], 'linear'); k('camera', 'view', t1, [800, 460, 1], 'eio'); k('camera', 'view', T('the', 2) + .2, [740, 440, 1.08], 'linear');
  k('camera', 'view', T('cash'), [600, 410, 1.28], 'eio'); k('camera', 'view', T('candy'), [720, 428, 1.26], 'linear'); k('camera', 'view', T('float') + .2, [880, 450, 1.22], 'linear');   // (the part discs land at the top: kept in frame)
  k('camera', 'view', T('time') - .1, [820, 470, 1], 'eio'); k('camera', 'view', L, S12_CAM, 'eio');
  return { key: 'the-snowball@collage', graph: X.done('Buffett SC 12 staged by hand (scripts/buffett/takes/12-the-snowball.mjs), round 4.') };
}
