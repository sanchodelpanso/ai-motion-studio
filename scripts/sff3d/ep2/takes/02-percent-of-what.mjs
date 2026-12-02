// Ep 2 SC 02 · percent-of-what (keyframes 6 #2, 1 #4, 6 #3): tiles and two lengths on a rule of dollars, the two multipliers,
// the way back on three cards, the Nasdaq's five years added and multiplied.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-2-why-50-then-50-loses-money';

export function build(style = 'collage') {
  const X = take(BOARD, 'percent-of-what', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1.006] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'title', type: 'title2', about: 'SC 01\'s title, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'piles', type: 'piles', about: 'A hundred tiles, fifty more, half of all gone; the fifty and the seventy-five as lengths on a wooden rule of dollars; × 1.5 and × 0.5 change places; two routes meet at $75.', means: 'the loss bites into a larger pile; a return multiplies; order does not matter', at: { x: 800, y: 450 } });
  X.node({ id: 'way', type: 'wayback', about: 'Three cards on one line: what is left, what was lost, and what has to grow back.', means: 'the way back: lost ÷ left', at: { x: 800, y: 450 } });
  X.node({ id: 'years', type: 'fiveyears', about: 'The Nasdaq\'s five years as six strips on a wooden rule of years: added on one slip, multiplied on another; the last +50% lands on $61.', means: 'averaging adds, money multiplies', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  // the title leaves
  for (const [ch, v] of [['in', 1], ['ribbon', 1], ['title', 1], ['sub', 1], ['sphere', 1], ['coin', 1], ['toss', 1]]) k('title', ch, 0, v);
  go('title', 'at.y', .02, .55, 450, -560, 'ein'); go('title', 'in', .55, .6, 1, 0);
  // tiles: a hundred, fifty more, the upper half of all gone
  const plus = T('plus', 0, 'p0201'), f1 = T('50', 0, 'p0201'), minus = T('minus', 0, 'p0201'), f2 = T('50', 1, 'p0201'), cancel = T('cancel'), perc = T('percentages'), match = T('match'), bases = T('bases'), loss = T('loss', 0, 'p0201'), bites = T('bites'), larger = T('larger'), gain = T('gain', 0, 'p0201'), from = T('from', 0, 'p0201');
  k('piles', 'in', 0, 1); go('piles', 'base', .42, plus + .3, 0, 1, 'linear'); go('piles', 'add', f1 - .1, f1 + .85, 0, 1, 'linear'); go('piles', 'cut', f2 - .25, f2 + 1.15, 0, 1, 'linear');
  go('piles', 'split', perc - .25, perc + .8, 0, 1, 'linear'); go('piles', 'match', match - .1, match + .4, 0, 1, 'eout'); k('piles', 'labels', 0, 0); k('piles', 'labels', bases - .2, 0); k('piles', 'labels', bases + .3, .5, 'linear'); k('piles', 'labels', bases + .5, .5); k('piles', 'labels', bases + 1.0, 1, 'linear');
  go('piles', 'rule', loss + .5, loss + 1.3, 0, 1, 'linear'); go('piles', 'strips', loss + .15, bites + .9, 0, 1, 'linear'); go('piles', 'texts', bites + .75, larger + .7, 0, 1, 'linear'); go('piles', 'more', larger + .2, larger + 1.0, 0, 1, 'linear');
  X.beat(.3, ['piles'], '$100, fifty more, half of it all gone: the loss is half of a larger pile');
  // not added: multiplied, and order does not matter
  const ret = T('return', 0, 'p0202'), isnt = T('isn\'t', 0, 'p0202'), add = T('add', 0, 'p0202'), num = T('number', 0, 'p0202'), mult = T('multiply', 0, 'p0202'), x15 = T('15', 0, 'p0202'), xhalf = T('half', 0, 'p0202'), ign = T('ignores'), order = T('order', 0, 'p0202'), losing = T('losing', 0, 'p0202'), first = T('first', 0, 'p0202'), winning = T('winning'), second = T('second'), same = T('same', 0, 'p0202'), place = T('place');
  go('piles', 'eq', ret - .25, ret + .4, 0, 1, 'linear'); go('piles', 'strike', add - .35, add + .3, 0, 1, 'linear'); go('piles', 'eqOut', num + .1, mult + .55, 0, 1, 'linear');
  const plus2 = T('plus', 0, 'p0202'), minus2 = T('minus', 0, 'p0202'), times1 = T('times', 0, 'p0202'), times2 = T('times', 1, 'p0202'), mby = T('by', 0, 'p0202');
  go('piles', 'f1', plus2 - .15, plus2 + .5, 0, 1, 'linear'); go('piles', 't1', times1 - .1, x15 + .15, 0, 1, 'linear'); go('piles', 'f2', minus2 - .15, minus2 + .45, 0, 1, 'linear'); go('piles', 't2', times2 - .05, xhalf + .2, 0, 1, 'linear');
  k('piles', 'r1', 0, 0); k('piles', 'r1', x15 + .45, 0); k('piles', 'r1', x15 + 1.15, 1, 'linear'); k('piles', 'r1', xhalf + .3, 1); k('piles', 'r1', xhalf + 1.0, 2, 'linear');
  go('piles', 'swap', ign - .1, order + .5, 0, 1, 'linear');
  k('piles', 'r2', 0, 0); k('piles', 'r2', losing - .1, 0); k('piles', 'r2', first + .4, 1, 'linear'); k('piles', 'r2', winning, 1); k('piles', 'r2', second + .4, 2, 'linear'); go('piles', 'ring', same - .1, place + .3, 0, 1, 'linear');
  X.beat(ret, ['piles'], 'a return is a number you multiply by; in either order it lands on $75');
  // the camera: down on the block, out to the groups, along the rule
  k('camera', 'view', 0, [800, 450, 1.006]); k('camera', 'view', .9, [770, 470, 1.42], 'eio'); k('camera', 'view', f2 + .9, [774, 470, 1.43], 'linear'); k('camera', 'view', perc + .5, [850, 440, 1.15], 'eio'); k('camera', 'view', loss - .1, [852, 440, 1.155], 'linear'); k('camera', 'view', bites + .4, [760, 470, 1.08], 'eio'); k('camera', 'view', from + .4, [764, 466, 1.1], 'linear'); k('camera', 'view', ret + .2, [806, 472, 1.055], 'eio'); k('camera', 'view', place, [808, 474, 1.065], 'linear');   // (the cards' tops and the $50 row both 45 px in)
  // ── the way back ──
  const also = T('it', 0, 'p0203'), every = T('every', 0, 'p0203'), harder = T('harder'), undo = T('undo'), l10 = T('10', 0, 'p0203'), n11 = T('11'), l20 = T('20', 0, 'p0203'), n25 = T('25', 0, 'p0203'), lh = T('half', 0, 'p0203'), dbl = T('double');
  k('way', 'in', 0, 1); k('way', 'at.x', 0, 2700); go('piles', 'at.x', also - .45, also + .75, 800, -1200, 'eio'); go('way', 'at.x', also - .45, also + .75, 2700, 800, 'eio'); go('piles', 'in', also + .75, also + .8, 1, 0);
  k('way', 'cards', 0, 0); k('way', 'cards', also - .25, 0); k('way', 'cards', also + .55, 3, 'linear'); go('way', 'line', also + .4, every + 1.2, 0, 1, 'linear');
  k('way', 'lost', 0, 0); k('way', 'need', 0, 0); [[T('lose', 0, 'p0203'), n11], [T('lose', 1, 'p0203'), n25], [T('lose', 2, 'p0203'), dbl]].forEach(([a, b], i) => { k('way', 'lost', a - .05, i); k('way', 'lost', a + .8, i + 1, 'linear'); k('way', 'need', b - .75, i); k('way', 'need', b + .55, i + 1, 'linear'); });
  X.beat(also, ['way'], 'lose 10% and you need 11; 20 needs 25; half needs double');
  const divide = T('divide', 0, 'p0204'), lost = T('lost', 0, 'p0204'), by = T('by', 0, 'p0204'), left = T('left', 0, 'p0204'), tw = T('twenty'), over = T('over', 0, 'p0204'), eighty = T('eighty'), p25 = T('25', 0, 'p0204');
  k('way', 'mark', 0, 0); k('way', 'mark', lost - .35, 0); k('way', 'mark', lost + .25, 1, 'linear'); k('way', 'mark', left - .35, 1); k('way', 'mark', left + .3, 2, 'linear'); k('way', 'mark', p25 + .2, 2); k('way', 'mark', p25 + .7, 3, 'linear');
  k('way', 'sum', 0, 0); k('way', 'sum', lost - .1, 0); k('way', 'sum', lost + .35, 2, 'linear'); k('way', 'sum', by - .05, 2); k('way', 'sum', by + .3, 3, 'linear'); k('way', 'sum', left - .1, 3); k('way', 'sum', left + .35, 5, 'linear'); k('way', 'sum', p25 - .45, 5); k('way', 'sum', p25 + .25, 7, 'linear');
  go('way', 'under', p25 + .15, p25 + .65, 0, 1, 'linear');
  k('camera', 'view', also - .45, [808, 474, 1.065]); k('camera', 'view', also + .75, [800, 450, 1], 'eio'); k('camera', 'view', l10 - .2, [800, 452, 1.01], 'linear'); k('camera', 'view', l10 + .7, [640, 450, 1.12], 'eio'); k('camera', 'view', l20 - .2, [650, 450, 1.13], 'linear'); k('camera', 'view', l20 + .6, [800, 450, 1.14], 'eio'); k('camera', 'view', lh - .3, [806, 450, 1.15], 'linear'); k('camera', 'view', lh + .6, [950, 450, 1.12], 'eio'); k('camera', 'view', dbl + .6, [950, 452, 1.13], 'linear'); k('camera', 'view', divide + .1, [800, 474, 1.03], 'eio'); k('camera', 'view', p25 + .2, [800, 476, 1.035], 'linear'); k('camera', 'view', p25 + 1.1, [800, 466, 1.01], 'eio');
  X.beat(divide, ['way'], '20 lost ÷ 80 left = 25%');
  // ── the five years ──
  const now = T('and', 0, 'p0205'), see = T('see', 0, 'p0205'), hid = T('hiding'), avg = T('averaging'), adds = T('adds'), five1 = T('five', 0, 'p0205'), div = T('divides'), five2 = T('five', 1, 'p0205'), money = T('money', 0, 'p0205'), muls = T('multiplies'), one = T('one', 0, 'p0205'), other = T('other', 0, 'p0205'), when = T('when', 0, 'p0205'), full = T('full'), only = T('only', 0, 'p0205'), n61 = T('sixty-one'), left2 = T('left', 0, 'p0205');
  k('years', 'in', 0, 1); k('years', 'at.x', 0, 2700); go('way', 'at.x', now - .45, now + .7, 800, -1200, 'eio'); go('years', 'at.x', now - .45, now + .7, 2700, 800, 'eio'); go('way', 'in', now + .7, now + .75, 1, 0);
  k('years', 'grow', 0, 0); k('years', 'grow', now + .15, 0); k('years', 'grow', avg - .1, 6, 'linear');
  k('years', 'rets', 0, 0); k('years', 'rets', avg - .05, 0); k('years', 'rets', five1 + .3, 5, 'linear');
  k('years', 'avg', 0, 0); k('years', 'avg', adds + .2, 0); k('years', 'avg', five1 + .4, .5, 'linear'); k('years', 'avg', div - .1, .5); k('years', 'avg', five2 + .35, 2, 'linear');
  k('years', 'mult', 0, 0); k('years', 'mult', money + .05, 0); k('years', 'mult', one - .1, 2, 'linear'); k('years', 'mult', other - .2, 5, 'linear'); k('years', 'mult', other + .5, 7, 'linear');
  go('years', 'sink', when - .1, when + .8, 0, 1, 'linear'); go('years', 'hundred', full - .5, full + .5, 0, 1, 'linear'); go('years', 'ring', only - .1, n61 + .3, 0, 1, 'linear'); go('years', 'piece', n61 + .25, n61 + 1.0, 0, 1, 'linear');
  k('camera', 'view', now - .4, [800, 466, 1.01]); k('camera', 'view', now + .7, [800, 452, .985], 'eio'); k('camera', 'view', when - .2, [800, 452, .99], 'linear'); k('camera', 'view', only - .1, [872, 474, 1.08], 'eio'); k('camera', 'view', L, [874, 476, 1.1], 'linear');   // (both slips 45 px in; at the end Dec 1998 and $100 both clear of the edges)
  X.beat(now, ['years'], 'averaging adds the five years; money multiplies them; the last +50% had $61 to work on');
  X.lightFrom(800, 440, 1100);
  X.light(.3, 780, 420, 1040, .9); X.light(perc - .2, 800, 330, 1060); X.light(loss - .2, 760, 480, 1000); X.light(ret, 800, 300, 1040); X.light(losing - .3, 820, 620, 1040); X.light(also - .3, 800, 450, 1080); X.light(l10 - .3, 430, 450, 880); X.light(l20 - .3, 800, 450, 880); X.light(lh - .3, 1200, 450, 900); X.light(divide, 800, 600, 960); X.light(now - .3, 800, 440, 1100); X.light(money - .2, 800, 520, 1080); X.light(only - .3, 1040, 520, 880);
  return { key: 'percent-of-what@collage', graph: X.done('Ep 2 SC 02 staged by hand after the creator\'s keyframes (scripts/sff3d/ep2/takes/02-percent-of-what.mjs).') };
}
