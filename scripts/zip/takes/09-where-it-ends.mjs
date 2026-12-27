// SC 09 · where-it-ends (bench): codes of different lengths with no gaps; one rule: no code starts with another; the
// reader takes bits one at a time and a match is a letter: never a second way to read it.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('where-it-ends', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's09', 'One gapless strip; x = 01 or y = 010?; the codebook and its rule; a strip read into to_be.', { dark: 0, view: [815, 468, 1.0] });
  go('it', 'out', 0, 1.2, 0, 1, 'linear');
  go('it', 'join', .9, T('them') - .1, 0, 1, 'linear');
  go('it', 'slips', T('how') - .1, T('reader') + .1, 0, 1, 'linear');
  go('it', 'bx', T('know') - .15, T('where') + .3, 0, 1, 'linear');
  go('it', 'by', T('one') - .1, T('ends') + .35, 0, 1, 'linear');
  go('it', 'broke', T('rule') - .1, T('rule') + .75, 0, 1, 'linear');
  go('it', 'card', T('rule') + .1, T('no', 1) + .2, 0, 1, 'linear');
  go('it', 'rows', T('rule') + .45, T('no', 1) + .7, 0, 1, 'linear');
  go('it', 'ringE', T('e') - .1, T('zero-one-zero') + .2, 0, 1, 'eout');
  k('it', 'fpos', T('nothing') - .1, 0);
  k('it', 'fpos', T('else') + .05, 1, 'eio'); k('it', 'fpos', T('begin') + .05, 2, 'eio'); k('it', 'fpos', T('zero-one-zero', 1) + .05, 3, 'eio'); k('it', 'fpos', T('zero-one-zero', 1) + .55, 4, 'eio');
  go('it', 'checkOut', T('the', 2) - .2, T('reader', 1) + .2, 0, 1, 'linear');
  go('it', 'strip', T('takes') - .25, T('one', 2) + .1, 0, 1, 'linear');
  // a bit at a time, slow at first; a match is a letter
  const bitAt = [15.95, 16.45, 17.3, 18.0, 18.2, 18.4, 18.95, 19.15, 19.6, 19.75, 19.9, 20.05, 20.6, 20.75, 20.9];
  k('it', 'read', 0, 0); bitAt.forEach((t, i) => { k('it', 'read', t - .14, i); k('it', 'read', t + .06, i + 1, 'eio'); });
  const popAt = [T('match') - .1, 18.55, 19.25, 20.2, 21.05];
  k('it', 'pops', 0, 0); popAt.forEach((t, i) => { k('it', 'pops', t, i); k('it', 'pops', t + .35, i + 1, 'eout'); });
  go('it', 'gather', 21.55, 22.5, 0, 1, 'linear');
  X.beat(0, ['it'], 'codes with no gaps between them');
  X.beat(T('how') - .1, ['it'], 'where does a letter end? x = 01 or y = 010?');
  X.beat(T('rule') - .1, ['it'], 'one rule: no code starts with another');
  X.beat(T('takes') - .25, ['it'], 'a bit at a time: t o _ b e');
  X.cam(0, [815, 468, 1.0]); X.cam(3.4, [880, 615, 1.2], 'eio'); X.cam(T('rule') - .2, [870, 612, 1.22], 'linear');
  X.cam(T('no', 1) + .35, [272, 452, 1.62], 'eio'); X.cam(T('the', 2) - .3, [276, 455, 1.68], 'linear');
  X.cam(T('one', 2), [800, 470, 1.0], 'eio'); X.cam(L, [820, 480, 1.03], 'linear');
  return { key: 'where-it-ends@zip', graph: X.done('SC 09 staged by hand (scripts/zip/takes/09-where-it-ends.mjs).') };
}
