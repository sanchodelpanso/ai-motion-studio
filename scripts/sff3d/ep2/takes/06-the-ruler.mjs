// Ep 2 SC 06 · the-ruler (keyframes 3 #3 and 5 #2): the room's strips on the wooden rule in equal dollars, then in equal
// multiples; the heads step and the longer tails step; the bell, and the typical player and the average going apart.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-2-why-50-then-50-loses-money';

export function build(style = 'collage') {
  const X = take(BOARD, 'the-ruler', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; pushes in on the crush at the left end, pulls back as the marks slide; low along the desk for the two big steps and the sum of steps (episode 1\'s tilted macro), back straight down while the bell slides.', at: { x: 0, y: 0 }, params: { view: [800, 446, 1.14] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'room', type: 'room', about: 'SC 05\'s piles and the average, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'log', type: 'logrule', about: 'The room\'s strips on the wooden rule: equal dollars, then equal multiples; steps of one length; the bell; the typical player goes left, the average right.', means: 'on a log ruler multiplying is taking steps, and the left step is longer', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['head', 1], ['tiles', 1], ['card', 1], ['seq', 2], ['one', 1], ['legend', 1], ['half', 1], ['note', 1], ['flip', 10], ['promise', 1], ['pile', 1], ['line', 1], ['counts', 1], ['c638', 1], ['mid', 1], ['ball', 1], ['c176', 1], ['money', 1], ['p69', 1], ['solo', 1], ['tokens', 10], ['tokA', 0], ['pale', 1], ['path', 1]]) k('room', ch, 0, v);
  go('room', 'at.x', .02, 1.4, 800, -800, 'eio'); go('room', 'in', 1.4, 1.45, 1, 0);
  // in equal dollars
  const avg = T('average', 0, 'p0601'), typ = T('typical', 0, 'p0601'), lay = T('lay'), out = T('out', 0, 'p0601'), ruler = T('ruler', 0, 'p0601'), much = T('much'), ord = T('ordinary'), use = T('useless'), lucky = T('lucky'), scale = T('scale', 0, 'p0601'), nearly = T('nearly', 0, 'p0601'), crushed = T('crushed'), zero = T('zero');
  k('log', 'in', 0, 1); k('log', 'at.x', 0, 2400); go('log', 'at.x', .02, 1.4, 2400, 800, 'eio'); k('log', 'rule', 0, 1); k('log', 'flips', 0, 10);
  go('log', 'grow', lay - .2, ruler + .6, 0, 1, 'linear');
  // the two of them, close together on the dollar ruler
  go('log', 'arider', avg - .2, avg + .5, 0, 1, 'linear'); go('log', 'riders', typ - .3, typ + .4, 0, 1, 'linear'); go('log', 'arider', ord - .5, ord + .1, 1, 0, 'linear'); go('log', 'riders', ord - .5, ord + .1, 1, 0, 'linear'); go('log', 'lone', lucky - .2, scale + .2, 0, 1, 'linear'); go('log', 'crush', nearly - .1, crushed + .6, 0, 1, 'linear');
  // before the strips stand, the two names on the two places: typical and average (they are named again later)
  X.beat(lay, ['log'], 'on an ordinary ruler one player sets the scale and 848 are crushed under $2');
  // re-marked
  const so = T('so', 0, 'p0602'), remark = T('re-mark'), inst = T('instead'), eq2 = T('equal', 2, 'p0602'), mult = T('multiples'), every = T('every', 0, 'p0602'), ten = T('ten', 0, 'p0602'), before = T('before'), log = T('log'), scl = T('scale', 0, 'p0602');
  go('log', 'log', inst + .9, mult + .5, 0, 1, 'linear'); k('log', 'hop', 0, 0); k('log', 'hop', every - .1, 0); k('log', 'hop', before + .3, 4, 'linear'); go('log', 'head', log - .2, scl + .4, 0, 1); go('log', 'hopOut', scl + .3, scl + .8, 0, 1);
  X.beat(so, ['log'], 'equal steps for equal multiples: a log scale');
  k('camera', 'view', 0, [800, 446, 1.14]); k('camera', 'view', 1.4, [800, 500, .98], 'eio'); k('camera', 'view', ord - .2, [800, 510, .995], 'linear'); k('camera', 'view', use + .5, [688, 520, 1.19], 'eio'); k('camera', 'view', lucky - .3, [690, 520, 1.195], 'linear'); k('camera', 'view', lucky + .5, [1000, 470, 1.06], 'eio'); k('camera', 'view', nearly - .2, [1006, 470, 1.06], 'linear'); k('camera', 'view', crushed + .1, [430, 534, 1.42], 'eio'); k('camera', 'view', so - .1, [428, 534, 1.43], 'linear'); k('camera', 'view', inst + .4, [800, 450, 1.0], 'eio'); k('camera', 'view', every, [800, 452, 1.01], 'linear'); k('camera', 'view', scl + .4, [800, 446, 1.02], 'linear');   // ($60 whole at the rule's right end)
  // steps
  const now = T('now', 0, 'p0603'), steps = T('steps', 0, 'p0603'), heads1 = T('heads', 0, 'p0603'), right = T('right', 0, 'p0603'), dime = T('dime'), hund = T('hundred'), tails1 = T('tails', 0, 'p0603'), left1 = T('left', 0, 'p0603'), only = T('only'), arent = T('aren\'t'), equal = T('equal', 0, 'p0603'), heads2 = T('heads', 1, 'p0603'), n15 = T('15', 0, 'p0603'), tails2 = T('tails', 1, 'p0603'), n17 = T('17'), left2 = T('left', 1, 'p0603'), longer = T('longer'), step = T('step', 2, 'p0603');
  k('log', 'sink', 0, 0); k('log', 'sink', every - .25, 0); k('log', 'sink', every + .3, .5); k('log', 'sink', now - .1, .5); k('log', 'sink', steps + .2, 1);
  k('log', 'hsteps', 0, 0); k('log', 'hsteps', steps - .3, 0); k('log', 'hsteps', right + .1, 1, 'linear'); k('log', 'hsteps', dime - .5, 1); k('log', 'hsteps', hund + .5, 3, 'linear');
  k('log', 'tsteps', 0, 0); k('log', 'tsteps', tails1 - .05, 0); k('log', 'tsteps', left1 + .3, 3, 'linear');
  go('log', 'big', only + .1, equal + .2, 0, 1, 'linear'); go('log', 'bigT', tails2 - .2, tails2 + .7, 0, 1, 'linear'); go('log', 'extra', n17 + .2, left2 + .5, 0, 1, 'linear');
  X.beat(now, ['log'], 'heads is one step right, tails a longer step left, wherever you stand');
  k('camera', 'view', heads1 - .3, [800, 450, 1.02]); k('camera', 'view', heads1 + .6, [800, 474, 1.0], 'eio'); k('camera', 'view', only - .1, [800, 474, 1.005], 'linear');
  // the two big steps from one line, seen low along the desk (episode 1's tilted macro on its ruler), then in on the extra length
  k('camera', 'view', equal + .4, [798, 382, 1.04, 56, 0], 'eio'); k('camera', 'view', n17, [798, 388, 1.04, 54, 0], 'linear'); k('camera', 'view', longer, [792, 370, 1.03, 50, 2], 'eio'); k('camera', 'view', step + .3, [793, 372, 1.035, 50, 2], 'linear');   // (both ends of the rule whole: $0.01 at the left, +50% and $100 at the right)
  // a sum of steps is a bell
  const and = T('and', 0, 'p0604'), end = T('end'), sum = T('sum'), ind = T('independent'), room = T('room', 0, 'p0604'), piles = T('piles'), bellW = T('bell', 0, 'p0604'), curve = T('curve');
  go('log', 'bigOut', and + .1, and + .8, 0, 1, 'linear'); go('log', 'hsteps', and - .3, and + .2, 3, 0, 'linear'); go('log', 'tsteps', and - .3, and + .2, 3, 0, 'linear'); go('log', 'sum', and - .05, ind + .9, 0, 1, 'linear'); go('log', 'sumOut', room + .1, room + .6, 0, 1); go('log', 'head', only - .3, only + .2, 1, 0);
  k('log', 'sink', room - .1, 1); k('log', 'sink', piles + .6, 0); go('log', 'counts', piles, bellW, 0, 1, 'linear'); go('log', 'bell', bellW - .25, curve + .45, 0, 1, 'linear');
  X.beat(and, ['log'], 'where you end up is a sum of steps: a bell');
  k('camera', 'view', and - .25, [793, 372, 1.035, 50, 2]); k('camera', 'view', and + .5, [790, 318, 1.42, 60, -4], 'eio'); k('camera', 'view', ind + .6, [784, 352, 1.38, 60, -4], 'linear'); k('camera', 'view', room + .3, [800, 450, 1.0], 'eio');
  // and then they go apart
  const keep = T('keep', 0, 'p0605'), flipg = T('flipping'), apart = T('apart', 0, 'p0605'), bell2 = T('bell', 0, 'p0605'), typ2 = T('typical', 0, 'p0605'), slides = T('slides'), left3 = T('left', 0, 'p0605'), five1 = T('5', 0, 'p0605'), avg2 = T('average', 0, 'p0605'), moves = T('moves', 0, 'p0605'), five2 = T('5', 1, 'p0605'), held = T('held'), fewer = T('fewer', 0, 'p0605'), far = T('farther', 0, 'p0605');
  go('log', 'counts', keep - .2, keep + .2, 1, 0); go('log', 'flabel', keep - .1, flipg + .2, 0, 1);
  go('log', 'riders', typ2 - .5, typ2 + .3, 0, 1, 'linear'); go('log', 'arider', avg2 - .4, avg2 + .4, 0, 1, 'linear'); go('log', 'share', held - .2, fewer + .1, 0, 1);
  k('log', 'flips', flipg, 10); k('log', 'flips', bell2, 14, 'linear'); k('log', 'flips', slides - .2, 18, 'linear'); k('log', 'flips', avg2 - .3, 38, 'linear'); k('log', 'flips', held, 62, 'linear'); k('log', 'flips', E('out', 0, 'p0605') + .05, 100, 'linear');
  X.beat(keep, ['log'], 'the typical player slides left, the average moves right, held up by fewer and fewer');
  k('camera', 'view', keep, [800, 450, 1.0]); k('camera', 'view', L, [815, 450, .975], 'linear');   // (1% of players and its arrow inside the frame at the end)
  X.lightFrom(800, 470, 1080);
  X.light(.3, 800, 460, 1120, .9); X.light(lucky - .3, 1150, 480, 940); X.light(crushed - .5, 320, 500, 880); X.light(inst, 800, 470, 1100); X.light(heads1 - .3, 800, 560, 1040); X.light(only, 800, 340, 1040); X.light(longer - .4, 520, 400, 880); X.light(and, 800, 440, 1080); X.light(bell2, 700, 500, 1100); X.light(avg2, 900, 500, 1100);
  return { key: 'the-ruler@collage', graph: X.done('Ep 2 SC 06 staged by hand after the creator\'s keyframes (scripts/sff3d/ep2/takes/06-the-ruler.mjs).') };
}
