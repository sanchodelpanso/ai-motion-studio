// SC 12 · counting (machine → bench): it's arithmetic: eight three-bit files, seven shorter ones; if all had to shrink,
// two would share one, and unzipping couldn't tell them apart; compression only works on a pattern: build a bomb.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('counting', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's12', '8 three-bit files, 7 shorter slots; the eighth shares; the cross; one 0, then two.', { dark: 1, view: [1170, 471, 1.34] });
  go('it', 'out', 0, .6, 0, 1, 'linear');
  X.lights(.3, 0, 1.2);
  go('it', 'noiseOff', T('there') - .2, T('eight') + .1, 0, 1, 'linear');
  go('it', 'fan', T('eight') - .1, T('files') + .1, 0, 1, 'linear');
  go('it', 'eight', T('files') - .2, T('files') + .2, 0, 1, 'linear');
  go('it', 'aside', T('shorter') - .5, T('shorter') + .5, 0, 1, 'linear');
  go('it', 'slots', T('shorter') - .2, T('together') + .2, 0, 1, 'linear');
  go('it', 'dig2', T('two') - .1, T('bits') + .3, 0, 1, 'linear');
  go('it', 'dig1', T('one') - .05, T('bit') + .3, 0, 1, 'linear');
  go('it', 'empty', T('empty') - .1, T('file') + .5, 0, 1, 'linear');
  go('it', 'seven', T('seven') - .1, T('seven') + .3, 0, 1, 'linear');
  go('it', 'fly', T('every') - .15, T('them') - .25, 0, 7, 'linear');
  k('it', 'tw', 0, 0); k('it', 'tw', 13.75, 0); k('it', 'tw', 14.2, 1, 'eout'); k('it', 'tw', T('share') + .25, 2, 'linear'); k('it', 'tw', 16.1, 3, 'linear');
  go('it', 'lines', T('couldn\'t') - .1, T('apart') + .1, 0, 1, 'linear');
  go('it', 'cross', T('apart') + .25, T('apart') + .85, 0, 1, 'linear');
  go('it', 'away', T('pattern') - .15, T('pattern') + .85, 0, 1, 'linear');
  go('it', 'zero', T('pattern') + .45, T('which') + .25, 0, 1, 'linear');
  go('it', 'pulse', T('bomb') - .1, T('bomb') + .65, 0, 1, 'linear');
  go('it', 'zero2', T('most') - .15, T('most') + .45, 0, 1, 'linear');
  X.beat(0, ['it'], "not zip's weakness: arithmetic");
  X.beat(T('eight') - .1, ['it'], 'eight three-bit files');
  X.beat(T('shorter') - .2, ['it'], 'seven shorter files');
  X.beat(T('every') - .15, ['it'], 'seven fit; the eighth shares');
  X.beat(T('couldn\'t') - .1, ['it'], "unzipping can't tell them apart");
  X.beat(T('pattern') - .15, ['it'], 'only a pattern compresses: one 0, then two');
  // hold on the noise square (re-centred as the bars go) until it slides off; travel to the cards as they fan out and
  // follow the stack down as it grows
  X.cam(0, [1170, 471, 1.34]); X.cam(2.2, [1170, 396, 1.32], 'eio'); X.cam(T('there') - .2, [1166, 392, 1.31], 'linear');
  X.cam(T('eight') + .6, [797, 385, 1.08], 'eio'); X.cam(5.7, [797, 440, 1.08], 'eio'); X.cam(T('every'), [805, 442, 1.1], 'linear');
  // the cards go right: follow them; close in on the shared slot and its two cards; back out as it all slides away;
  // close in on the zeros
  X.cam(14.6, [915, 452, 1.1], 'eio'); X.cam(16.8, [1015, 456, 1.12], 'linear'); X.cam(T('apart') + .3, [905, 660, 2.0], 'eio');
  X.cam(T('compression') - .1, [893, 660, 2.0], 'linear'); X.cam(T('pattern') + .2, [800, 450, 1.2], 'eio');
  X.cam(T('which') + .2, [800, 450, 1.6], 'eio'); X.cam(T('bomb') - .2, [800, 450, 1.68], 'linear'); X.cam(T('most') + .2, [800, 450, 1.9], 'eio'); X.cam(L, [800, 450, 2.0], 'linear');
  return { key: 'counting@zip', graph: X.done('SC 12 staged by hand (scripts/zip/takes/12-counting.mjs).') };
}
