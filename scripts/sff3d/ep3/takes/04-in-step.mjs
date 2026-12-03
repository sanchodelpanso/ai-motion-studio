// Ep 3 SC 04 · in-step: two coins and the news they share; a hundred days in two rows, sorted into agree and disagree;
// the wooden rule from −1 to +1 with a rider; the mix's swing as one strip to scale: 20 at +1, nothing at −1, 14.1 at 0
// (29% gone), 15.5 at +0.2.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-3-why-diversification-works';

export function build(style = 'collage') {
  const X = take(BOARD, 'in-step', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down: on the coins and their clippings, then on the rule and the two rows, back for the strip under them.', at: { x: 0, y: 0 }, params: { view: [808, 474, 1.015] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'days', type: 'days100', about: 'SC 03\'s mat and sum, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'paths', type: 'paths3', about: 'SC 03\'s small card, leaving.', at: { x: 1196, y: 620 } });
  X.node({ id: 'agr', type: 'agree', about: 'Two coins tipped the same way by three clippings; a hundred days in two rows sorted into agree | disagree; the rule −1…+1 with its rider; the live sum; the mix\'s swing as a strip to scale.', means: 'correlation is how much more often they agree than disagree, and it sets how much of the swing is left', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['deal', 100], ['coins', 0], ['sortU', 1], ['sortD', 1], ['sortF', 1], ['pairs', 3], ['counts', 3], ['ask', 1], ['no', 1], ['topOut', 1], ['wave', 1], ['dim', 1], ['sqr', 2], ['rip', 2], ['macroOut', 1], ['mat', 1], ['toMat', 1], ['rule', 1], ['one', 0], ['gone', 1], ['root', 1], ['sq', 1], ['mark1', 1], ['mark1Out', 1], ['mark71', 1], ['tab', 1], ['tags', 2], ['rows', 4], ['rowsOut', 1], ['sum', 3], ['loop', 1]]) k('days', ch, 0, v);
  for (const [ch, v] of [['in', 1], ['tags', 1], ['pathA', 1], ['pathB', 1], ['labA', 1], ['labB', 1], ['mix', 1], ['pathM', 1], ['labM', 1], ['avg', 1], ['under', 0], ['ball', 0], ['gap', 0], ['price', 0], ['drop', 0], ['sc', .42]]) k('paths', ch, 0, v);
  go('days', 'at.x', .05, 1.25, 800, -1250, 'eio'); go('days', 'in', 1.25, 1.3, 1, 0); k('paths', 'at.y', 0, 620); go('paths', 'at.x', .05, 1.25, 1196, -854, 'eio'); go('paths', 'in', 1.25, 1.3, 1, 0);
  // two coins, and the news they share
  const share = T('share', 0, 'p0401'), eco = T('economy'), inter = T('interest'), rates = T('rates'), same = T('same', 0, 'p0401'), heads = T('headlines'), so = T('so', 0, 'p0401'), more = T('more'), time = T('time', 0, 'p0401'), and = T('and', 0, 'p0401'), num = T('number'), often = T('often', 1, 'p0401'), called = T('called'), corr = T('correlation');
  k('agr', 'in', 0, 1); k('agr', 'at.x', 0, 2750); go('agr', 'at.x', .05, 1.25, 2750, 800, 'eio'); k('agr', 'rows', 0, 1); k('agr', 'n', 0, 50);
  go('agr', 'coins', .5, 1.5, 0, 1, 'linear');
  k('agr', 'news', 0, 0); k('agr', 'news', share - .15, 0); k('agr', 'news', eco + .25, 1, 'linear'); k('agr', 'news', inter - .2, 1); k('agr', 'news', inter + .4, 2, 'linear'); k('agr', 'news', same - .2, 2); k('agr', 'news', same + .4, 3, 'linear');
  k('agr', 'hop', 0, 0); k('agr', 'hop', eco + .1, 0); k('agr', 'hop', eco + .9, 1, 'linear'); k('agr', 'hop', rates - .05, 1); k('agr', 'hop', rates + .75, 2, 'linear'); k('agr', 'hop', heads - .05, 2); k('agr', 'hop', heads + .8, 3, 'linear');
  X.beat(share, ['agr'], 'the same news tips both coins the same way');
  // they agree more often than half the time
  go('agr', 'stage', so - .15, more + .35, 0, 1, 'linear'); go('agr', 'labels', more + .1, more + .6, 0, 1); k('agr', 'n', more + .2, 50); k('agr', 'n', time + .2, 64, 'eio');
  go('agr', 'rule', and - .15, num + .1, 0, 1, 'linear'); go('agr', 'pointer', num, often + .1, 0, 1, 'linear'); go('agr', 'head', corr - .15, corr + .45, 0, 1);
  X.beat(so, ['agr'], 'a hundred days in two rows: more of them agree than disagree, and a rule says how many more');
  // agree minus disagree
  const sh2 = T('share', 0, 'p0402'), ag2 = T('agree', 0, 'p0402'), minus = T('minus', 0, 'p0402'), dis2 = T('disagree', 0, 'p0402'), f50 = T('50', 0, 'p0402'), zero = T('zero', 0, 'p0402'), f60 = T('60'), f40 = T('40'), plus = T('plus', 0, 'p0402'), ag3 = T('agree', 1, 'p0402'), day1 = T('day', 0, 'p0402'), one1 = T('one', 0, 'p0402'), dis3 = T('disagree', 1, 'p0402'), day2 = T('day', 1, 'p0402'), one2 = T('one', 1, 'p0402');
  k('agr', 'sumk', 0, 0); k('agr', 'sumk', ag2 - .2, 0); k('agr', 'sumk', ag2 + .2, 1); k('agr', 'sumk', minus - .1, 1); k('agr', 'sumk', minus + .25, 2); k('agr', 'sumk', dis2 - .1, 2); k('agr', 'sumk', dis2 + .3, 3); k('agr', 'sumk', dis2 + .5, 3); k('agr', 'sumk', dis2 + .95, 5, 'linear');
  k('agr', 'n', f50 - .15, 64); k('agr', 'n', zero - .1, 50, 'eio'); k('agr', 'n', f60 - .15, 50); k('agr', 'n', plus - .1, 60, 'eio'); k('agr', 'n', ag3 - .15, 60); k('agr', 'n', one1 - .1, 100, 'eio'); k('agr', 'n', dis3 - .15, 100); k('agr', 'n', one2 - .05, 0, 'eio');
  X.beat(sh2, ['agr'], '50 against 50 is zero, 60 against 40 is +0.2, every day +1, never −1');
  // at +1 and at −1
  const at1 = T('at', 0, 'p0403'), p1 = T('one', 0, 'p0403'), noth = T('nothing', 0, 'p0403'), mixW = T('mix', 0, 'p0403'), full = T('full', 0, 'p0403'), n20 = T('20', 0, 'p0403'), at2 = T('at', 1, 'p0403'), m1 = T('one', 1, 'p0403'), evth = T('everything'), canc = T('cancels', 1, 'p0403'), all = T('all', 0, 'p0403'), real = T('real', 0, 'p0403'), live = T('live'), betw = T('between');
  k('agr', 'n', at1 - .1, 0); k('agr', 'n', p1 + .35, 100, 'eio'); go('agr', 'bar', noth + .5, mixW + .45, 0, 1, 'linear'); go('agr', 'headS', noth + .3, mixW + .3, 0, 1, 'linear');
  go('agr', 'figLoop', full - .1, n20 + .5, 0, 1, 'linear'); go('agr', 'figLoop', at2 - .3, at2 - .1, 1, 0);
  k('agr', 'n', at2 - .1, 100); k('agr', 'n', canc + .8, 0, 'eio'); k('agr', 'n', real - .5, 0); k('agr', 'n', live + .2, 74, 'eio'); k('agr', 'n', betw + .55, 56, 'eio');
  X.beat(at1, ['agr'], 'always agreeing: the full 20%; never agreeing: nothing; real stocks in between');
  // zero again
  const now = T('now', 0, 'p0404'), z2 = T('zero', 0, 'p0404'), again = T('again'), those = T('those'), opp = T('opposites'), ign = T('ignore'), other = T('other', 0, 'p0404'), alone = T('alone'), n29 = T('29'), sw = T('swing', 0, 'p0404'), you = T('you', 0, 'p0404'), against = T('against', 0, 'p0404'), other2 = T('other', 1, 'p0404'), you2 = T('you', 1, 'p0404'), dont = T('don\'t', 1, 'p0404'), tog = T('together');
  k('agr', 'n', now, 56); k('agr', 'n', again, 50, 'eio');
  go('agr', 'shuffle', ign - .35, other + .45, 0, 1, 'linear'); go('agr', 'full', alone - .3, alone + .2, 0, 1); go('agr', 'cut', alone, n29 + .75, 0, 1, 'linear');
  go('agr', 'strike', opp - .2, opp + .5, 0, 1, 'linear'); go('agr', 'strike2', against - .1, other2 + .1, 0, 1, 'linear'); go('agr', 'loop0', dont - .2, tog + .4, 0, 1, 'linear');
  X.beat(now, ['agr'], 'at zero the two only ignore each other, and 29% of the swing is gone');
  // a little above zero
  const two5 = T('two', 0, 'p0405'), sit = T('sit'), above = T('above'), say = T('say'), p02 = T('plus', 0, 'p0405'), sixty = T('sixty'), forty = T('forty'), not = T('not', 0, 'p0405'), keeps = T('keeps'), n77 = T('77'), fif = T('fifteen'), half5 = T('half', 0, 'p0405'), inst = T('instead'), twenty = T('twenty');
  go('agr', 'shuffle', two5 - .2, two5 + .9, 1, 0, 'linear'); go('agr', 'cut', two5 - .25, two5 + .2, 1, 0); go('agr', 'strike', two5 - .25, two5 + .1, 1, 0); go('agr', 'strike2', two5 - .25, two5 + .1, 1, 0); go('agr', 'loop0', two5 - .25, two5 + .1, 1, 0);
  k('agr', 'n', sit - .1, 50); k('agr', 'n', above + .4, 54, 'eio'); k('agr', 'n', say + .1, 54); k('agr', 'n', p02 + .45, 60, 'eio');
  k('agr', 'pick', 0, 0); k('agr', 'pick', other2 + .15, 0); k('agr', 'pick', tog + .35, 2, 'linear'); k('agr', 'pick', sixty - .1, 2); k('agr', 'pick', sixty + 1.25, 3, 'linear'); k('agr', 'pick', forty - .1, 3); k('agr', 'pick', not + .55, 4, 'linear');   // the shuffled days hop one after another, never together; then the sixty, then the forty
  go('agr', 'share', keeps - .1, n77 + .35, 0, 1); go('agr', 'figLoop', fif - .1, half5 + .5, 0, 1, 'linear');
  X.beat(two5, ['agr'], 'at +0.2, sixty days against forty, the mix keeps 77% of the swing: 15.5% instead of 20%');
  k('camera', 'view', 0, [808, 474, 1.015]); k('camera', 'view', 1.25, [800, 450, 1.04], 'eio'); k('camera', 'view', so - .2, [800, 452, 1.07], 'linear'); k('camera', 'view', more + .5, [800, 392, 1.12], 'eio'); k('camera', 'view', and - .2, [800, 390, 1.125], 'linear'); k('camera', 'view', num + .3, [800, 316, 1.13], 'eio'); k('camera', 'view', corr + .6, [800, 314, 1.14], 'linear'); k('camera', 'view', sh2 + .9, [800, 346, 1.12], 'eio'); k('camera', 'view', one2 + .4, [800, 350, 1.135], 'linear');
  k('camera', 'view', noth + .6, [800, 430, 1.0], 'eio'); k('camera', 'view', all + .3, [800, 434, 1.015], 'linear'); k('camera', 'view', betw + .5, [806, 436, 1.02], 'linear'); k('camera', 'view', alone + .5, [822, 443, 1.015], 'eio'); k('camera', 'view', tog + .4, [826, 443, 1.02], 'linear'); k('camera', 'view', two5 + .9, [800, 432, 1.0], 'eio'); k('camera', 'view', keeps, [800, 436, 1.01], 'linear'); k('camera', 'view', n77 + .5, [790, 432, 1.045], 'eio'); k('camera', 'view', L, [786, 434, 1.055], 'linear');
  X.lightFrom(1160, 520, 1040);
  X.light(.3, 800, 450, 1100, .9); X.light(so, 800, 360, 1000); X.light(and, 800, 200, 960); X.light(sh2, 800, 480, 980); X.light(noth, 800, 640, 1040); X.light(real, 800, 300, 1040); X.light(alone - .3, 1100, 640, 960); X.light(you, 500, 240, 960); X.light(two5, 800, 400, 1100); X.light(keeps, 760, 640, 1000);
  return { key: 'in-step@collage', graph: X.done('Ep 3 SC 04 staged by hand (scripts/sff3d/ep3/takes/04-in-step.mjs).') };
}
