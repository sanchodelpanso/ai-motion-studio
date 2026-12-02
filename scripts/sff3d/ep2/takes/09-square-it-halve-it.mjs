// Ep 2 SC 09 · square-it-halve-it (keyframes 4 #50 and 5 #4): sixteen by sixteen tiles halved, the three investments with their
// squares, a year counted day by day, two funds over thirty years.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-2-why-50-then-50-loses-money';

export function build(style = 'collage') {
  const X = take(BOARD, 'square-it-halve-it', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the tiles, then along three cards, out until the largest square fits.', at: { x: 0, y: 0 }, params: { view: [812, 462, 1.02] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'cent', type: 'century', about: 'SC 08\'s path and bars, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'two', type: 'twofunds', about: 'Two funds that both average 10% a year: ±10% ends at $1,541, ±20% at $1,054.', means: 'the calm one ends 46% ahead', at: { x: 800, y: 450 } });
  X.node({ id: 'daily', type: 'daily', about: 'A year of ±4% days walks from $100 to $82; with 20% a year in it, back to $100.', means: 'at 64% it has to average 20% to stand still', at: { x: 800, y: 450 } });
  X.node({ id: 'halve', type: 'halve', about: 'A fund\'s volatility row and its swing; 16 × 16 tiles, halved, ÷ 100; three investments with the squares of their swings to scale.', means: 'square it, halve it: the points a year it costs', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['head', 1], ['lay', 101], ['tags', 3], ['avg', 1], ['glass', 1], ['band', 1], ['bell', 1], ['square', 1], ['half', 1], ['rule', 1.8], ['fold', 1], ['actual', 1], ['tick', 1], ['loop19', 1], ['cardsOut', 1], ['wline', 1], ['wedge', 1], ['end1', 1], ['end2', 1], ['bars', 1], ['ate', 1], ['small', 1]]) k('cent', ch, 0, v);
  go('cent', 'at.x', .02, 1.0, 800, -1300, 'eio'); go('cent', 'in', 1.0, 1.05, 1, 0);
  // in the head: 16 × 16, halved, over a hundred
  const best = T('best'), head = T('head'), funds = T('fund\'s', 0, 'p0901'), vol = T('volatility', 0, 'p0901'), size = T('size', 0, 'p0901'), typ = T('typical', 0, 'p0901'), swg = T('swing', 0, 'p0901'), square = T('square', 0, 'p0901'), halve = T('halve', 0, 'p0901'), div = T('divide', 0, 'p0901'), hund = T('hundred', 0, 'p0901'), pts = T('points', 0, 'p0901'), loses = T('loses', 0, 'p0901');
  k('halve', 'in', 0, 1); k('halve', 'at.x', 0, 2700); go('halve', 'at.x', .05, 1.05, 2700, 800, 'eio'); go('halve', 'head', .75, 1.45, 0, 1);
  go('halve', 'row', funds - .1, vol + .2, 0, 1, 'linear'); go('halve', 'swing', size - .1, swg + .3, 0, 1, 'linear');
  go('halve', 'tiles', square - .35, square + .75, 0, 1, 'linear'); go('halve', 'sides', square - .1, square + .5, 0, 1, 'linear'); go('halve', 'n256', square + .5, halve - .2, 0, 1); go('halve', 'half', halve, div - .05, 0, 1, 'linear'); go('halve', 'n128', halve + .35, div + .05, 0, 1); go('halve', 'div', div + .1, hund + .6, 0, 1, 'linear'); go('halve', 'res', pts - .15, T('year', 0, 'p0901') + .5, 0, 1, 'linear');
  X.beat(funds, ['halve'], '16 × 16 = 256, halved 128, ÷ 100: 1.28 points a year');
  k('camera', 'view', 0, [812, 462, 1.02]); k('camera', 'view', 1.05, [800, 450, 1.0], 'eio'); k('camera', 'view', funds, [800, 452, 1.0]); k('camera', 'view', typ, [880, 454, 1.05], 'eio'); k('camera', 'view', square - .3, [884, 454, 1.05], 'linear'); k('camera', 'view', square + .5, [770, 470, 1.02], 'eio'); k('camera', 'view', halve + .6, [774, 470, 1.025], 'linear'); k('camera', 'view', hund, [800, 474, 1.02], 'eio'); k('camera', 'view', loses, [840, 480, 1.05], 'eio'); k('camera', 'view', E('moving', 0, 'p0901') + .1, [842, 480, 1.055], 'linear');
  // three investments
  const eight = T('eight', 0, 'p0903');
  const tri = T('three', 0, 'p0902'), bond = T('bond', 0, 'p0902'), n8 = T('8', 0, 'p0902'), third = T('third'), glob = T('global'), n16 = T('16', 0, 'p0902'), n13 = T('13', 0, 'p0902'), tech = T('tech'), n64 = T('64', 0, 'p0902'), tw = T('twenty', 0, 'p0902'), every = T('every', 0, 'p0902');
  go('halve', 'out', T('try', 0, 'p0902') - .25, tri - .1, 0, 1, 'linear'); go('halve', 'line', tri - .2, tri + .5, 0, 1, 'linear');
  k('halve', 'cards', 0, 0); k('halve', 'cards', tri - .1, 0); k('halve', 'cards', T('investments') + .5, 3, 'linear');
  k('halve', 'squares', 0, 0); k('halve', 'labels', 0, 0); [[n8, third, 0], [n16, n13, 1], [n64, tw, 2]].forEach(([t0, t1, i]) => { k('halve', 'squares', t0 - .1, i); k('halve', 'squares', t0 + .8, i + 1, 'linear'); k('halve', 'labels', t1 - .2, i); k('halve', 'labels', t1 + .5, i + 1, 'linear'); });
  X.beat(tri, ['halve'], '8% costs 0.3 points, 16% 1.3, 64% 20');
  k('camera', 'view', T('try', 0, 'p0902') - .2, [842, 480, 1.055]); k('camera', 'view', tri, [800, 462, 1.0], 'eio'); k('camera', 'view', bond - .2, [800, 464, 1.0]); k('camera', 'view', bond + .6, [480, 600, 1.45], 'eio'); k('camera', 'view', glob - .2, [484, 600, 1.46], 'linear'); k('camera', 'view', glob + .6, [496, 600, 1.45], 'eio'); k('camera', 'view', tech - .2, [500, 600, 1.46], 'linear'); go('halve', 'head', bond + .1, bond + .5, 1, 0); go('halve', 'head', tech + .4, tech + .8, 0, 1); go('halve', 'head', eight + .1, eight + .5, 1, 0); k('camera', 'view', tech + .7, [880, 470, 1.04], 'eio'); k('camera', 'view', every, [880, 470, 1.045], 'linear');
  // eight times, sixty-four times
  const bf = T('bond', 0, 'p0903'), n64x = T('sixty-four'), drag = T('drag', 0, 'p0903'), bec = T('because'), sqr = T('square', 0, 'p0903'), at64 = T('at', 0, 'p0903'), yr = T('year', 0, 'p0903'), four = T('4', 0, 'p0903'), day = T('day', 0, 'p0903'), avg = T('average', 0, 'p0903'), twy = T('20', 0, 'p0903'), just = T('just', 0, 'p0903'), still = T('still', 0, 'p0903');
  go('halve', 'x8', eight - .1, bf + .6, 0, 1, 'linear'); go('halve', 'x64', n64x - .1, bec + .2, 0, 1, 'linear');
  k('camera', 'view', eight - .2, [880, 470, 1.045]); k('camera', 'view', eight + .6, [850, 540, 1.05], 'eio'); k('camera', 'view', sqr, [852, 540, 1.055], 'linear');
  X.beat(eight, ['halve'], 'eight times the swing, sixty-four times the drag');
  k('daily', 'in', 0, 0); k('daily', 'in', at64 - .6, 1); k('daily', 'at.x', 0, 2700); go('halve', 'at.x', at64 - .5, at64 + .65, 800, -1500, 'eio'); go('daily', 'at.x', at64 - .5, at64 + .65, 2700, 800, 'eio'); go('halve', 'in', at64 + .65, at64 + .7, 1, 0);
  go('daily', 'eq', yr - .1, four + .3, 0, 1, 'linear'); go('daily', 'walk', yr + .4, avg - .1, 0, 1, 'linear'); go('daily', 'tag', day - .1, day + .5, 0, 1); go('daily', 'l82', avg - .15, avg + .35, 0, 1); go('daily', 'need', twy - .25, twy + .4, 0, 1, 'linear'); go('daily', 'up', twy + .5, still + .1, 0, 1, 'linear'); go('daily', 'l100', still - .05, still + .4, 0, 1);
  X.beat(at64, ['daily'], '±4% a day turns $100 into $82; 20% a year only stands still');
  k('camera', 'view', at64 - .5, [852, 540, 1.055]); k('camera', 'view', at64 + .65, [800, 450, 1.0], 'eio'); k('camera', 'view', avg, [806, 450, 1.015], 'linear'); k('camera', 'view', still + .3, [810, 450, 1.02], 'linear');
  // two funds
  const its = T('it\'s', 0, 'p0904'), same = T('same', 0, 'p0904'), diff = T('different'), say = T('say'), n10 = T('10', 0, 'p0904'), s10 = T('10', 1, 'p0904'), n20 = T('20', 0, 'p0904'), thirty = T('thirty'), years = T('years', 0, 'p0904'), calm = T('calm'), alm = T('almost'), fifty = T('50', 0, 'p0904'), more = T('more', 0, 'p0904');
  k('two', 'in', 0, 0); k('two', 'in', its - .6, 1); k('two', 'at.x', 0, 2700); go('daily', 'at.x', its - .45, its + .75, 800, -1400, 'eio'); go('two', 'at.x', its - .45, its + .75, 2700, 800, 'eio'); go('daily', 'in', its + .75, its + .8, 1, 0);
  k('two', 'calm', 0, 0); k('two', 'calm', its + .8, 0); k('two', 'calm', say - .1, .45, 'linear'); k('two', 'calm', s10 + .2, .72, 'linear'); k('two', 'calm', years + .3, 1, 'linear'); k('two', 'wild', 0, 0); k('two', 'wild', its + .8, 0); k('two', 'wild', say - .1, .45, 'linear'); k('two', 'wild', s10 + .2, .55, 'linear'); k('two', 'wild', n20 + .3, .74, 'linear'); k('two', 'wild', years + .3, 1, 'linear');
  go('two', 'avg', say - .1, E('year', 0, 'p0904') + .1, 0, 1, 'linear'); go('two', 'la', s10 - .2, s10 + .5, 0, 1, 'linear'); go('two', 'lb', n20 - .2, n20 + .5, 0, 1, 'linear'); go('two', 'eb', years + .15, years + .6, 0, 1); go('two', 'ea', calm - .05, calm + .4, 0, 1); go('two', 'gap', fifty - .15, fifty + .4, 0, 1);
  X.beat(its, ['two'], 'the same 10% average: $1,541 against $1,054 after thirty years');
  k('camera', 'view', its - .45, [810, 450, 1.02]); k('camera', 'view', its + .75, [800, 450, 1.0], 'eio'); k('camera', 'view', thirty, [806, 452, 1.0], 'linear'); k('camera', 'view', alm, [815, 446, 1.1], 'eio'); k('camera', 'view', L, [818, 446, 1.12], 'linear');
  X.lightFrom(780, 640, 1080);
  X.light(.2, 800, 450, 1100, .9); X.light(funds, 1080, 420, 1000); X.light(square - .3, 440, 520, 960); X.light(div, 900, 600, 1060); X.light(tri - .2, 800, 560, 1120); X.light(bond, 380, 620, 880); X.light(glob, 700, 620, 880); X.light(tech, 1180, 500, 980); X.light(eight, 1200, 580, 960); X.light(at64, 800, 450, 1120); X.light(avg, 1000, 480, 1060); X.light(its, 800, 450, 1120); X.light(alm - .3, 1180, 330, 960);
  return { key: 'square-it-halve-it@collage', graph: X.done('Ep 2 SC 09 staged by hand after the creator\'s keyframes (scripts/sff3d/ep2/takes/09-square-it-halve-it.mjs).') };
}
