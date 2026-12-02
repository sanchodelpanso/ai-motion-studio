// Ep 2 SC 05 · a-thousand-players (keyframes 3 #1, #2, 5 #1), straight down all scene: the room of 1,024 tiles, ten flips,
// eleven stacks of players, their money, the pan up the last strip, a hundred flips, one path.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-2-why-50-then-50-loses-money';

export function build(style = 'collage') {
  const X = take(BOARD, 'a-thousand-players', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down all scene; one long pan up the desk along the last strip, and back.', at: { x: 0, y: 0 }, params: { view: [880, 491, 1.1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'flips', type: 'flips', about: 'SC 04\'s hundred flips, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'room', type: 'room', about: 'The room of 1,024 players: tiles that turn at every flip, then eleven piles with a strip of money above each and the average across them.', means: 'the average is real and belongs to the room; one player gets one path', at: { x: 800, y: 450 } });
  X.node({ id: 'after', type: 'after100', about: 'A hundred balls after a hundred flips: eighty-six losing, one at the average; it lies at the top of the last strip.', means: 'the crowd empties out', at: { x: 620, y: -2600 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words, its ground the camera.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['ten', 0], ['step', 10], ['pairs', 5.2], ['result', 6], ['hundred', 1], ['walk', 1], ['avg', 1], ['count', 1], ['eq', 1], ['slip', 1]]) k('flips', ch, 0, v);
  go('flips', 'at.x', .5, 1.55, 800, -1400, 'eio'); go('flips', 'in', 1.55, 1.6, 1, 0);
  // the tiles are dealt
  const real = T('real', 0, 'p0501'), crowd = T('crowd'), give = T('give'), thou1 = T('thousand', 0, 'p0501'), dollar = T('dollar', 0, 'p0501'), oneP = T('one', 1, 'p0501'), every = T('every', 0, 'p0501'), ten = T('ten', 0, 'p0501'), land = T('land');
  k('room', 'in', 0, 1); go('room', 'tiles', real - .75, thou1 + 1.1, 0, 1, 'linear'); go('room', 'head', thou1 - .2, thou1 + .5, 0, 1);
  go('room', 'deal', dollar - .1, T('each', 0, 'p0501') + .55, 0, 1, 'linear'); go('room', 'card', oneP - .25, oneP + .45, 0, 1, 'linear'); k('room', 'seq', 0, 0); k('room', 'seq', every - .02, 0); k('room', 'seq', every, 1); k('room', 'seq', ten - .42, 1); k('room', 'seq', ten - .4, 2); go('room', 'one', ten + .1, land + .1, 0, 1, 'linear');
  X.beat(give, ['room'], '1,024 players, one for every way ten flips can fall');
  // one flip
  const on = T('on', 0, 'p0502'), flip1 = T('flip', 0, 'p0502'), half1 = T('half', 0, 'p0502'), fifty = T('fifty', 0, 'p0502'), half2 = T('half', 1, 'p0502'), forty = T('forty'), total = T('total'), exact = T('exactly'), five = T('5', 0, 'p0502');
  go('room', 'note', on - .1, flip1 + .5, 0, 1, 'linear'); go('room', 'legend', half1 - .4, half1 + .3, 0, 1, 'linear');
  k('room', 'flip', 0, 0); k('room', 'flip', flip1 - .15, 0); k('room', 'flip', T('room', 0, 'p0502') + .35, 1, 'linear'); go('room', 'pb', fifty - .1, T('dollar', 0, 'p0502') + .4, 0, 1, 'linear'); go('room', 'pr', T('loses', 0, 'p0502') - .1, forty + .7, 0, 1, 'linear'); go('room', 'half', total - .5, exact + .2, 0, 1, 'linear');
  // ten flips
  const p3 = E('5', 0, 'p0502') + .25, t4 = T('ten', 0, 'p0504'); k('room', 'flip', p3 + .1, 1); k('room', 'flip', t4 - .25, 10, 'linear');
  const become = T('become'), sixty = T('sixty-eight'), that = T('that\'s', 0, 'p0504'), prom = T('promised'); go('room', 'promise', sixty - .3, that + .9, 0, 1, 'linear'); k('room', 'deal', become - .1, 0); k('room', 'deal', sixty + .7, 1, 'linear');
  X.beat(p3, ['room'], 'ten flips: the room\'s money grows 5% a flip, to $1,668');
  k('camera', 'view', 0, [850, 491, 1.1]); k('camera', 'view', .5, [850, 491, 1.1]); k('camera', 'view', 1.55, [800, 450, 1.0], 'eio'); k('camera', 'view', oneP - .2, [800, 452, 1.01], 'linear'); k('camera', 'view', oneP + .7, [740, 462, 1.06], 'eio'); k('camera', 'view', land + .2, [742, 462, 1.07], 'linear'); k('camera', 'view', half1 - .1, [800, 466, 1.04], 'eio'); k('camera', 'view', t4 - .2, [800, 466, 1.05], 'linear'); k('camera', 'view', become + .2, [818, 466, 1.05], 'eio'); k('camera', 'view', prom + .2, [820, 466, 1.055], 'linear');
  // lined up, poorest to richest: as many tiles as players in each stack
  const now = T('now', 0, 'p0505'), line = T('line'), poor = T('poorest'), rich = T('richest'), n638 = T('638'), losing = T('losing', 0, 'p0505'), mid = T('middle'), c59 = T('fifty-nine'), foll = T('followed');
  go('room', 'pile', now - .25, rich + .5, 0, 1, 'linear'); go('room', 'line', line - .1, poor + .4, 0, 1, 'linear'); go('room', 'counts', rich - .1, n638 + .5, 0, 1, 'linear');
  go('room', 'c638', n638 - .05, losing + .3, 0, 1, 'linear'); go('room', 'mid', mid - .5, c59 + .1, 0, 1, 'linear'); go('room', 'ball', foll - .75, foll - .1, 0, 1, 'linear'); go('room', 'mid', T('other', 0, 'p0506') - .4, T('other', 0, 'p0506') + .1, 1, 0);
  X.beat(now, ['room'], 'eleven stacks of players, poorest to richest: 638 behind, the middle one at $0.59');
  k('camera', 'view', now - .25, [820, 466, 1.055]); k('camera', 'view', poor + .3, [800, 462, 1.09], 'eio'); k('camera', 'view', n638 - .2, [802, 462, 1.095], 'linear'); k('camera', 'view', losing + .3, [770, 478, 1.13], 'eio'); k('camera', 'view', mid - .5, [772, 478, 1.135], 'linear'); k('camera', 'view', c59, [800, 468, 1.11], 'eio'); k('camera', 'view', foll, [802, 468, 1.115], 'linear');
  // (the whole room in frame, leaning only: a closer push cut the end stacks and their counts at the edges)
  // the other end: the stacks turn into their money
  const oth = T('other', 0, 'p0506'), n176 = T('176'), about = T('about', 0, 'p0506'), six = T('six', 0, 'p0506'), hold = T('hold'), two = T('two', 0, 'p0506'), thirds = T('thirds'), money = T('money', 0, 'p0506'), oneH = T('one', 1, 'p0506'), threw = T('threw'), heads = T('heads', 0, 'p0506'), row = T('row'), has = T('has', 0, 'p0506'), f58 = T('fifty-eight'), dol = T('dollars', 0, 'p0506');
  k('room', 'c176', n176 - .1, 0); k('room', 'c176', n176 + .8, .7, 'linear'); k('room', 'c176', six - .3, .7); k('room', 'c176', six + .3, 1, 'linear');
  go('room', 'money', hold - .3, thirds + .5, 0, 1, 'linear'); go('room', 'p69', thirds, money + .3, 0, 1, 'linear');
  k('camera', 'view', oth - .4, [802, 468, 1.115]); k('camera', 'view', n176 - .1, [905, 500, 1.19], 'eio'); k('camera', 'view', about, [908, 500, 1.195], 'linear'); k('camera', 'view', hold - .1, [820, 470, 1.1], 'eio'); k('camera', 'view', money + .3, [822, 470, 1.105], 'linear');
  go('room', 'solo', oneH - .35, threw, 0, 1, 'linear'); k('room', 'tokens', 0, 0); k('room', 'tokens', threw - .2, 0); k('room', 'tokens', heads + .1, 4, 'linear'); k('room', 'tokens', has - .05, 10, 'linear');
  const up0 = oneH - .1, up1 = dol - .05, Y1 = -2600; k('camera', 'view', up0, [822, 470, 1.105]); k('camera', 'view', threw + .35, [1430, 380, 1.1], 'eio'); k('camera', 'view', up1, [1200, -2650, 1.05], 'eio'); k('camera', 'view', T('keep', 0, 'p0507') + .2, [1190, -2648, 1.05], 'linear');
  X.beat(n176, ['room'], '176 players: their stacks of money are 69% of it; ten heads in a row is $57.67, far up the desk');
  // keep playing
  const keep = T('keep'), lone = T('lonelier'), aft = T('after', 0, 'p0507'), hund = T('hundred', 0, 'p0507'), e6 = T('eighty-six'), los = T('losing', 0, 'p0507'), bar1 = T('barely'), one1 = T('one', 0, 'p0507'), well = T('well'), avg = T('average', 0, 'p0507');
  go('after', 'balls', keep - .1, lone + .2, 0, 1, 'linear'); k('room', 'tokA', keep + .1, 1); k('room', 'tokA', keep + 1.1, 0, 'linear'); k('after', 'head', 0, 0); go('after', 'head', aft - .2, hund + .2, 0, 1); go('after', 'red', e6 - .15, e6 + .75, 0, 1, 'linear'); go('after', 'behind', e6 + .2, e6 + .9, 0, 1, 'linear'); go('after', 'ring', one1 - .15, one1 + .55, 0, 1, 'linear'); go('after', 'one', well - .2, avg + .3, 0, 1, 'linear');
  k('camera', 'view', keep + 1.0, [800, Y1 + 20, 1.0], 'eio'); k('camera', 'view', e6 - .3, [760, Y1 + 26, 1.0], 'eio'); k('camera', 'view', bar1, [762, Y1 + 26, 1.005], 'linear'); k('camera', 'view', one1 + .6, [800, Y1 + 18, 1.02], 'eio'); k('camera', 'view', E('average', 0, 'p0507') + .1, [804, Y1 + 18, 1.025], 'linear');
  X.beat(keep, ['after'], 'after a hundred flips 86 in 100 are losing, 1 is at the average');
  // one path
  const so = T('so', 0, 'p0508'), real2 = T('real', 0, 'p0508'), bel = T('belongs'), room1 = T('room', 0, 'p0508'), youre = T('you\'re'), only = T('only'), path = T('path', 0, 'p0508');
  k('camera', 'view', so - .25, [804, Y1 + 18, 1.025]); k('camera', 'view', real2 + .5, [800, 440, 1.0], 'eio'); k('camera', 'view', only - .2, [800, 440, 1.02], 'linear'); k('camera', 'view', L, [800, 446, 1.14], 'eio');
  go('room', 'pale', bel - .1, room1 + .3, 0, 1, 'linear'); go('room', 'path', youre + .4, path + .35, 0, 1, 'linear');
  X.beat(so, ['room'], 'the average belongs to the room; you get one path');
  X.lightFrom(1080, 560, 880);
  X.light(.3, 800, 450, 1080, .9); X.light(oneP - .2, 480, 480, 940); X.light(half1 - .2, 800, 460, 1100); X.light(become - .2, 1180, 480, 920); X.light(now - .2, 800, 480, 1120); X.light(n638 - .2, 520, 600, 980); X.light(mid - .4, 760, 420, 900); X.light(n176 - .3, 1180, 600, 960); X.light(hold - .2, 800, 380, 1080);
  const lc = (t, y) => k('light', 'cy', t, y); k('light', 'cy', 0, 0); lc(threw + .5, 0); k('light', 'cy', up1, Y1 - 450, 'eio'); lc(so - .25, Y1 - 450); k('light', 'cy', real2 + .5, 0, 'eio');
  X.light(so + .4, 800, 470, 1080);
  return { key: 'a-thousand-players@collage', graph: X.done('Ep 2 SC 05 staged by hand after the creator\'s keyframes (scripts/sff3d/ep2/takes/05-a-thousand-players.mjs).') };
}
