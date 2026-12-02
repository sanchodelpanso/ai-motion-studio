// Ep 2 SC 01 · down-a-quarter (keyframes 1 #1, #2, #3 and 6 #1): the title's sum on a card, the Nasdaq's five years on the
// black torn sheet, the fund's fact sheet with its two returns, the title.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-2-why-50-then-50-loses-money';

export function build(style = 'collage') {
  const X = take(BOARD, 'down-a-quarter', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; a slow push on each thing, and along the fact sheet\'s first rows.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'title', type: 'title2', about: 'The title: Why +50% Then −50% Loses Money over a printed grid, the ribbon, the sphere, a coin.', means: 'the episode\'s question', at: { x: 800, y: 450 } });
  X.node({ id: 'fund', type: 'fund2', about: 'The fund\'s fact sheet, clean: the two returns looped, 8.2% underlined, an arrow up to the volatility row; a path of ups and downs losing a red piece at every turn.', means: 'two returns, and the reason one line above', at: { x: 800, y: 450 } });
  X.node({ id: 'nasdaq', type: 'nasdaq', about: 'The Nasdaq\'s five years on a black torn sheet, the average of them on a pinned card, $91 looped.', means: 'it happens with real money', at: { x: 800, y: 450 } });
  X.node({ id: 'blocks', type: 'blocks2', about: 'The card with the two blocks of cut paper: $100 → $150 → $75, −25%.', means: 'the title\'s own sum', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  // the sum
  const g50 = T('gain'), lose = T('lose'), not = T('not', 0, 'p0101'), back = T('back', 0, 'p0101'), started = T('started'), down = T('down', 0, 'p0101'), quarter = T('quarter');
  k('blocks', 'in', 0, 1); go('blocks', 'up', g50 + .05, g50 + 1.1, 0, 1, 'eout');
  go('blocks', 'arrow', lose - .35, lose + .3, 0, 1, 'linear'); go('blocks', 'down', lose + .1, lose + 1.15, 0, 1, 'eio');
  go('blocks', 'ring', back - .35, started + .2, 0, 1, 'linear'); go('blocks', 'gap', down - .7, down + .25, 0, 1, 'linear'); go('blocks', 'brace', quarter - .2, quarter + .35, 0, 1, 'linear');
  k('camera', 'view', 0, [800, 452, 1.02]); k('camera', 'view', quarter + .6, [818, 458, 1.06], 'linear');
  X.beat(0, ['blocks'], '+50% then −50%: $100 → $150 → $75, down a quarter');
  // the Nasdaq: the camera slides along the desk onto the black sheet
  const it = T('it', 0, 'p0102'), from = T('from', 0, 'p0102'), real = T('real'), three = T('three', 0, 'p0102'), nas = T('nasdaq\'s'), avg = T('average', 0, 'p0102'), plus = T('plus', 0, 'p0102'), p87 = T('87'), hund = T('hundred', 0, 'p0102'), became = T('became'), n91 = T('ninety-one');
  k('nasdaq', 'in', 0, 1); k('nasdaq', 'at.x', 0, 2700); go('blocks', 'at.x', it - .5, it + .75, 800, -1200, 'eio'); go('nasdaq', 'at.x', it - .5, it + .75, 2700, 800, 'eio'); go('blocks', 'in', it + .75, it + .8, 1, 0);
  go('nasdaq', 'start', real - .1, real + 1.0, 0, 1, 'linear');
  k('nasdaq', 'line', 0, 0); k('nasdaq', 'line', from - .5, 0); k('nasdaq', 'line', from + .6, .2, 'linear'); k('nasdaq', 'line', three + .5, .8, 'linear'); k('nasdaq', 'line', nas + .5, 1, 'linear');
  go('nasdaq', 'note', T('thousand', 0, 'p0102') - .2, nas - .1, 0, 1, 'linear');
  k('nasdaq', 'tags', 0, 0); k('nasdaq', 'tags', nas + .2, 0); k('nasdaq', 'tags', plus + .1, 5, 'linear');
  go('nasdaq', 'card', plus - .15, plus + .6, 0, 1, 'linear'); go('nasdaq', 'loop', became + .1, n91 + .45, 0, 1, 'linear');
  k('camera', 'view', it - .5, [820, 458, 1.06]); k('camera', 'view', it + .75, [806, 462, 1.02], 'eio'); k('camera', 'view', hund, [808, 466, 1.03], 'linear'); k('camera', 'view', n91 + .4, [826, 470, 1.05], 'eio');
  X.beat(it - .3, ['nasdaq'], 'the Nasdaq, 1998–2003: the average year +8.7%, $100 → $91');
  // the fact sheet: a tax on every up and down; two returns; the reason one line above
  const what = T('what', 0, 'p0103'), hid = T('hidden'), updn = T('up', 0, 'p0103'), its = T('it\'s', 0, 'p0103'), fact = T('fact'), two = T('two', 0, 'p0103'), ret = T('returns'), only = T('only', 0, 'p0103'), earned = T('earned'), reason = T('reason'), printed = T('printed'), above = T('above');
  k('fund', 'in', 0, 1); k('fund', 'dim', 0, 1); k('fund', 'at.x', 0, 2700); go('nasdaq', 'at.x', what - .35, what + .9, 800, -1250, 'eio'); go('fund', 'at.x', what - .35, what + .9, 2700, 800, 'eio'); go('nasdaq', 'in', what + .9, what + .95, 1, 0);
  go('fund', 'path', what + .75, updn + .9, 0, 1, 'linear');
  go('fund', 'loopA', two - .1, two + .45, 0, 1, 'linear'); go('fund', 'loopC', ret - .05, ret + .5, 0, 1, 'linear');
  go('fund', 'wipeA', only + .05, only + .6, 0, 1, 'linear'); go('fund', 'ul', T('money', 0, 'p0103') - .2, earned + .2, 0, 1, 'linear');
  go('fund', 'pathOut', its - .1, its + .6, 0, 1, 'linear');
  go('fund', 'arrow', reason - .25, printed + .15, 0, 1, 'linear'); go('fund', 'q', printed + .05, printed + .5, 0, 1, 'linear'); go('fund', 'lineV', T('one', 1, 'p0103') - .1, T('line', 0, 'p0103') + .1, 0, 1, 'linear');
  k('camera', 'view', what - .35, [826, 470, 1.05]); k('camera', 'view', what + .9, [800, 470, 1], 'eio'); k('camera', 'view', its - .2, [800, 472, 1.01], 'linear'); k('camera', 'view', fact + .6, [832, 498, 1.1], 'eio'); k('camera', 'view', reason - .3, [840, 497, 1.115], 'linear'); k('camera', 'view', above - .1, [872, 496, 1.1], 'eio');   // (the clip whole at the top, the dimmed fifth row clear of the foot)
  X.beat(what, ['fund'], 'two returns on one sheet, and the reason is printed one line above');
  // the title
  const ti = above - .12;
  go('fund', 'at.y', ti, ti + .62, 450, 1800, 'ein'); go('fund', 'in', ti + .62, ti + .66, 1, 0); k('camera', 'view', ti + .8, [800, 450, 1], 'eio'); k('camera', 'view', L, [800, 450, 1.006], 'linear');
  k('title', 'in', 0, 0); go('title', 'in', ti + .25, ti + .6, 0, 1); go('title', 'ribbon', ti + .42, ti + 1.3, 0, 1, 'eout'); go('title', 'title', ti + .38, ti + 1.0, 0, 1, 'eout'); go('title', 'sub', ti + .85, ti + 1.2, 0, 1); go('title', 'sphere', ti + .5, Math.min(L - .05, ti + 1.6), 0, 1, 'linear');
  go('title', 'coin', ti + .5, ti + .62, 0, 1); go('title', 'toss', ti + .5, Math.min(L - .02, ti + 1.6), 0, 1, 'linear');
  X.beat(ti, ['title'], 'the title');
  X.lightFrom(800, 470, 1060);
  X.light(lose - .2, 900, 470, 1000); X.light(it - .4, 780, 460, 1060); X.light(hund - .2, 980, 520, 900); X.light(what - .2, 760, 470, 1080); X.light(fact - .3, 980, 520, 860); X.light(reason - .3, 1060, 470, 820); X.light(ti, 800, 440, 1100, .9);
  return { key: 'down-a-quarter@collage', graph: X.done('Ep 2 SC 01 staged by hand after the creator\'s keyframes (scripts/sff3d/ep2/takes/01-down-a-quarter.mjs).') };
}
