// SC 05 · reading-it-back (bench): the reader copies letters as they are; at the note it looks back 13 and copies 5; the
// line comes back exactly, every byte.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('reading-it-back', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's05', 'The stored row and its note; the reader; the restored row below; the ruler back to 18; ticks.', { dark: 0, view: [800, 446, 1.0] });
  go('it', 'rise', 0, 1.0, 0, 1, 'linear');
  go('it', 'pointer', .7, 1.1, 0, 1, 'linear');
  k('it', 'walk', 0, 0); k('it', 'walk', 1.1, 0); k('it', 'walk', 3.6, 13, 'linear'); k('it', 'walk', T('hits'), 13); k('it', 'walk', T('note') + .1, 14, 'eio');
  go('it', 'hit', T('note') - .05, T('note') + .3, 0, 1, 'eout');
  go('it', 'jump', T('looks') - .05, T('thirteen') + .15, 0, 1, 'linear');
  k('it', 'copy', 0, 0); k('it', 'copy', T('copies') - .05, 0); k('it', 'copy', T('back', 1) + .05, 5, 'linear');
  go('it', 'span', T('five') - .1, T('five') + .35, 0, 1, 'eout');
  go('it', 'ruler', T('exactly') - .3, T('exactly') + .35, 0, 1, 'linear');
  go('it', 'away', 9.2, 10.4, 0, 1, 'linear');
  k('it', 'ticks', 0, 0); k('it', 'ticks', 10.9, 0); k('it', 'ticks', T('byte') + .1, 18, 'linear');
  go('it', 'restore', T('byte') + .3, T('lossless') + .1, 0, 1, 'eio');
  X.beat(0, ['it'], 'unzipping is just reading');
  X.beat(T('hits') - .2, ['it'], 'at the note: back 13, copy 5');
  X.beat(T('exactly') - .3, ['it'], 'the line comes back exactly');
  X.beat(10.9, ['it'], 'not nearly the same: exactly, every byte');
  X.cam(0, [800, 446, 1.0]); X.cam(T('exactly'), [800, 452, 1.0], 'eio'); X.cam(10.8, [800, 560, 1.07], 'eio'); X.cam(T('byte') + .3, [800, 545, 1.06], 'linear'); X.cam(L, [800, 452, 1.03], 'eio');
  return { key: 'reading-it-back@zip', graph: X.done('SC 05 staged by hand (scripts/zip/takes/05-reading-it-back.mjs).') };
}
