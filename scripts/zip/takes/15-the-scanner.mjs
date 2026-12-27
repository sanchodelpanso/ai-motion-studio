// SC 15 · the-scanner (machine): on its own the file is harmless; the danger is what opens it. Early scanners unpacked
// every layer and ran out of memory long before the bottom; today's count the layers and give up early.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('the-scanner', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's15', 'The envelope, quiet; a magnifier; early scanners go down every layer and the MEMORY tube bursts; today\'s count two layers and STOP.', { dark: 1, view: [800, 450, .96] });
  go('it', 'calm', 0, 1.6, 0, 1, 'linear');
  go('it', 'small', T('small') - .2, T('file') + .2, 0, 1, 'linear');
  go('it', 'mag', T('anything') + .15, T('look') + .1, 0, 1, 'linear');
  go('it', 'cols', T('early') - .2, T('scanners') + .3, 0, 1, 'linear');
  k('it', 'step', 0, 0); k('it', 'step', T('unpacked') - .1, 0); k('it', 'step', 8.9, 1, 'eio'); k('it', 'step', 9.0, 1); k('it', 'step', 9.6, 2, 'eio');
  k('it', 'step', 9.75, 2); k('it', 'step', 10.4, 3, 'eio'); k('it', 'step', 10.55, 3); k('it', 'step', 11.3, 4, 'eio'); k('it', 'step', 11.45, 4); k('it', 'step', T('memory'), 4.25, 'linear');
  k('it', 'mem', 0, 0); k('it', 'mem', 8.6, 0); k('it', 'mem', 8.95, .05, 'eout'); k('it', 'mem', 9.65, .14, 'eout'); k('it', 'mem', 10.45, .34, 'eout'); k('it', 'mem', 11.35, .7, 'eout'); k('it', 'mem', T('memory') - .05, 1, 'linear');
  go('it', 'burst', T('memory') - .05, T('bottom') + .9, 0, 1, 'linear');
  go('it', 'today', T('today\'s') - .2, T('scanners', 1) + .3, 0, 1, 'linear');
  k('it', 'count', 0, 0); k('it', 'count', 16.4, 0); k('it', 'count', T('count') + .25, 1, 'eio'); k('it', 'count', 16.85, 1); k('it', 'count', T('layers') + .3, 2, 'eio');
  go('it', 'stop', T('give') - .1, T('up') + .2, 0, 1, 'linear');
  go('it', 'mem2', 16.4, 17.3, 0, .05, 'linear');
  go('it', 'glow', T('files') - .2, T('one') + .3, 0, 1, 'linear');
  X.beat(0, ['it'], 'harmless on its own; a small file');
  X.beat(T('anything') + .15, ['it'], 'the danger: whatever opens it');
  X.beat(T('early') - .2, ['it'], 'early scanners unpacked every layer');
  X.beat(T('memory') - .05, ['it'], 'out of memory, long before the bottom');
  X.beat(T('today\'s') - .2, ['it'], 'today\'s count the layers and stop');
  X.cam(0, [800, 450, .96]); X.cam(1.6, [800, 450, 1.0], 'eio'); X.cam(3.4, [800, 448, 1.02], 'linear'); X.cam(T('look'), [800, 430, 1.1], 'eio');
  X.cam(T('early') - .2, [800, 430, 1.1], 'linear'); X.cam(T('scanners') + .3, [788, 450, 1.0], 'eio'); X.cam(T('memory'), [788, 452, 1.01], 'linear');
  X.cam(14.5, [792, 446, 1.025], 'linear'); X.cam(T('today\'s'), [800, 450, 1.0], 'eio'); X.cam(L, [800, 452, 1.02], 'linear');
  return { key: 'the-scanner@zip', graph: X.done('SC 15 staged by hand (scripts/zip/takes/15-the-scanner.mjs).') };
}
