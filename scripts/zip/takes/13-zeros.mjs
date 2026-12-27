// SC 13 · zeros (bench): the most patterned file, nothing but zeros (4.3 GB); trick one writes one zero, then a note:
// go back one, copy 258, the longest zip allows; millions of the same note; trick two gives it a 2-bit code: 4.2 MB.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('zeros', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's13', 'A row of zeros off a roll; one 0 and the note ← 1 |— 258 —|; a stack of the same note × 16,647,160; cut to 1 0; 4.3 GB → 4.2 MB.', { dark: 0, view: [800, 450, 2.0] });
  go('it', 'warm', 0, .8, 1, 0, 'linear');
  go('it', 'fill', .15, 2.3, 0, 1, 'linear');
  go('it', 'reel', 1.7, 2.9, 0, 1, 'linear');
  go('it', 'scroll', 2.9, L, 0, (L - 2.9) * 34, 'linear');
  go('it', 'ruler', T('gigabytes') - .35, T('gigabytes') + .4, 0, 1, 'linear');
  go('it', 'lift', T('trick') - .1, T('dream') + .5, 0, 1, 'linear');
  k('it', 'one', 0, 0); k('it', 'one', T('write') - .5, 0); k('it', 'one', T('one', 1), 1, 'linear'); k('it', 'one', T('zero') + .25, 2, 'linear'); k('it', 'one', T('then') + .15, 3, 'linear');
  go('it', 'slip', T('then') - .1, T('note') + .2, 0, 1, 'linear');
  go('it', 'kd', T('back') - .15, T('one', 2) + .3, 0, 1, 'linear');
  go('it', 'arc', T('back'), T('one', 2) + .2, 0, 1, 'linear');
  go('it', 'kl', T('copy'), T('fifty-eight') + .45, 0, 1, 'linear');
  go('it', 'under', T('longest') - .05, T('longest') + .45, 0, 1, 'linear');
  go('it', 'stack', T('millions') - .3, T('same') - .2, 0, 1, 'linear');
  go('it', 'count', T('millions') - .1, T('them', 1) + .45, 0, 1, 'linear');
  go('it', 'square', T('same') - .1, T('note', 3) + .3, 0, 1, 'linear');
  k('it', 'cut', 0, 0); k('it', 'cut', T('trick', 1) - .2, 0); k('it', 'cut', T('two', 1) + .2, 1, 'linear'); k('it', 'cut', T('code') + .3, 2, 'linear'); k('it', 'cut', T('bits') + .6, 3, 'linear');
  go('it', 'morph', T('code') - .55, T('code') + .25, 0, 1, 'linear');
  go('it', 'shrink', T('code') + .1, T('four', 1) - .25, 0, 1, 'linear');
  go('it', 'mb', T('become') - .1, T('megabytes') + .3, 0, 1, 'linear');
  X.beat(0, ['it'], 'the most patterned file: nothing but zeros');
  X.beat(T('gigabytes') - .35, ['it'], '4.3 GB of them');
  X.beat(T('write') - .5, ['it'], 'write one zero');
  X.beat(T('then') - .1, ['it'], 'a note: go back 1, copy 258');
  X.beat(T('millions') - .3, ['it'], 'millions of the same note');
  X.beat(T('trick', 1) - .2, ['it'], 'trick two: a code of two bits');
  X.beat(T('become') - .1, ['it'], '4.3 GB → 4.2 MB');
  X.cam(0, [800, 450, 2.0]); X.cam(.15, [800, 450, 1.98], 'linear'); X.cam(2.6, [800, 450, 1.0], 'eio'); X.cam(5.2, [800, 452, 1.0], 'linear');
  X.cam(7.4, [790, 480, 1.05], 'eio'); X.cam(9.5, [620, 560, 1.18], 'eio'); X.cam(13.5, [630, 562, 1.2], 'linear');
  X.cam(15.9, [780, 520, 1.08], 'eio'); X.cam(T('trick', 1), [790, 522, 1.1], 'linear'); X.cam(21.2, [790, 556, 1.15], 'eio');
  X.cam(23.0, [792, 556, 1.15], 'linear'); X.cam(25.0, [760, 500, 1.04], 'eio'); X.cam(L, [780, 490, 1.03], 'linear');
  return { key: 'zeros@zip', graph: X.done('SC 13 staged by hand (scripts/zip/takes/13-zeros.mjs).') };
}
