// SC 17 · prediction (machine): every trick was a prediction; the better you predict, the smaller the file; the prize
// for compressing Wikipedia; a file of nothing but zeros, perfectly predictable, holds 4.5 PB in 42 KB. To black.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('prediction', style), { T, L } = X, go = X.go;
  stage(X, 's17', 'The print goes; three "?" chips turn into the three tricks, their sizes shrinking; the Hutter Prize card; a tape of zeros packs into the 42 KB envelope: 4.5 PB → 42 KB; to black.', { dark: 1, view: [800, 450, .98] });
  go('it', 'out', 0, 1.4, 0, 1, 'linear');
  go('it', 'chips', T('prediction') - .3, T('prediction') + .5, 0, 1, 'linear');
  go('it', 'f1', T('repeat') - .15, T('repeat') + .35, 0, 1, 'eio');
  go('it', 'f2', T('common') - .15, T('common') + .35, 0, 1, 'eio');
  go('it', 'f3', T('detail') - .15, T('detail') + .35, 0, 1, 'eio');
  go('it', 'bars', T('better') - .2, T('predict') + .1, 0, 1, 'linear');
  go('it', 'shrink', T('smaller') - .1, T('file') + .5, 0, 1, 'linear');
  go('it', 'card', T('prize') - .35, T('prize') + .45, 0, 1, 'linear');
  go('it', 'wiki', T('wikipedia') - .2, T('wikipedia') + .4, 0, 1, 'linear');
  go('it', 'best', T('best') - .1, T('best') + .8, 0, 1, 'linear');
  go('it', 'clear', T('and'), T('file', 1) + .3, 0, 1, 'linear');
  go('it', 'zeros', T('file', 1), T('zeros') + .3, 0, 1, 'linear');
  go('it', 'arcs', T('perfectly') - .1, T('predictable') + .5, 0, 1, 'linear');
  go('it', 'env', T('can') - .1, T('four'), 0, 1, 'linear');
  go('it', 'pack', T('hold'), T('half') + .1, 0, 1, 'linear');
  go('it', 'shut', T('half'), T('petabytes') + .5, 0, 1, 'linear');
  go('it', 'pb', T('petabytes') - .2, T('petabytes') + .3, 0, 1, 'linear');
  go('it', 'kb', T('forty-two') - .1, T('kilobytes') + .3, 0, 1, 'linear');
  go('it', 'black', L - 1.05, L - .15, 0, 1, 'linear');
  X.beat(0, ['it'], 'every trick was a prediction');
  X.beat(T('better') - .2, ['it'], 'the better the guess, the smaller the file');
  X.beat(T('prize') - .35, ['it'], 'the prize for compressing Wikipedia');
  X.beat(T('and'), ['it'], 'a file of zeros, perfectly predictable: 4.5 PB in 42 KB');
  X.cam(0, [800, 450, .98]); X.cam(1.4, [800, 440, 1.0], 'eio'); X.cam(T('prediction') + .5, [800, 430, 1.04], 'eio'); X.cam(T('smaller') + .9, [800, 428, 1.06], 'linear');
  X.cam(T('prize') + .45, [800, 440, 1.0], 'eio'); X.cam(T('intelligence') + .6, [800, 446, 1.02], 'linear');
  X.cam(T('zeros') + .3, [800, 450, 1.0], 'eio'); X.cam(T('petabytes') + .5, [800, 450, 1.0], 'linear'); X.cam(L, [800, 452, 1.04], 'linear');
  return { key: 'prediction@zip', graph: X.done('SC 17 staged by hand (scripts/zip/takes/17-prediction.mjs).') };
}
