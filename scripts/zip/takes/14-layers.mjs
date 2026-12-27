// SC 14 · layers (bench → machine): 4 MB is still too big, but inside it is one tiny code repeated: a pattern, so it
// zips again, to a few KB; sixteen copies in one zip, sixteen of those in another, five layers deep; 16⁵ files of
// 4.3 GB: 4.5 PB in 42 KB.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('layers', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's14', 'The 4.2 MB card opens on one code repeated; it zips again to 4 KB; 16 copies a layer, five layers; 16⁵ × 4.3 GB = 4.5 PB in 42 KB.', { dark: 0, view: [780, 490, 1.03] });
  go('it', 'clear', 0, 1.0, 0, 1, 'linear');
  go('it', 'scroll', 0, 1.2, 877.3, 877.3 + 1.2 * 34, 'linear');
  X.lights(.55, 1, 1.2);
  go('it', 'card', .55, 1.3, 0, 1, 'linear');
  go('it', 'ctr', T('big') - .5, T('big') + .1, 0, 1, 'linear');
  go('it', 'open', T('look') - .1, T('inside') + .7, 0, 1, 'linear');
  go('it', 'hot', T('one') - .1, T('code') + .5, 0, 1, 'linear');
  go('it', 'rep', T('repeated') - .15, T('times') + .1, 0, 1, 'linear');
  go('it', 'wave', T('pattern') - .3, T('too', 1) + .45, 0, 1, 'linear');
  go('it', 'pack', T('so') - .05, T('rare') + .2, 0, 1, 'linear');
  go('it', 'mach', T('this') - .1, T('zip') + .1, 0, 1, 'linear');
  go('it', 'run', T('zip') + .1, T('down') - .15, 0, 1, 'linear');
  go('it', 'arcs', 10.25, 11.5, 0, 1, 'linear');
  go('it', 'kb', T('kilobytes') - .2, T('kilobytes') + .35, 0, 1, 'linear');
  go('it', 'machOut', T('kilobytes') + .15, T('now') + .1, 0, 1, 'linear');
  k('it', 'layer', 0, 0); k('it', 'layer', T('sixteen') - .1, 0); k('it', 'layer', T('copies') + .3, .75, 'linear'); k('it', 'layer', T('zip', 2) + .15, 1, 'linear');
  k('it', 'layer', T('sixteen', 1) - .1, 1); k('it', 'layer', T('zips') - .05, 2, 'linear');
  k('it', 'layer', 18.35, 2); k('it', 'layer', 19.1, 3, 'linear'); k('it', 'layer', 19.45, 3); k('it', 'layer', 20.2, 4, 'linear');
  k('it', 'layer', 20.35, 4); k('it', 'layer', 21.1, 5, 'linear');
  k('it', 'times', 0, 0); k('it', 'times', T('multiplies') + .25, 0); k('it', 'times', T('multiplies') + .75, 1, 'linear'); k('it', 'times', T('sixteen', 2) + .2, 2, 'linear'); k('it', 'times', T('adds') - .1, 3, 'linear');
  go('it', 'tw', 14.6, L, 0, L - 14.6, 'linear');
  k('it', 'nest', 0, 0); k('it', 'nest', 21.15, 0); k('it', 'nest', 23.2, 3, 'linear'); k('it', 'nest', T('each') + .7, 4, 'linear');
  go('it', 'adds', T('adds') - .05, T('outside') + .2, 0, 1, 'linear');
  go('it', 'pow', T('fifth') - .15, T('fifth') + .4, 0, 1, 'linear');
  go('it', 'gb', T('gigabytes') - .2, T('gigabytes') + .3, 0, 1, 'linear');
  go('it', 'fold', T('gigabytes') + .2, T('four', 2) + .1, 0, 1, 'linear');
  go('it', 'goal', 33.5, 34.3, 0, 1, 'linear');
  go('it', 'pb', T('petabytes') - .3, T('petabytes') + .25, 0, 1, 'linear');
  go('it', 'flood', T('four', 2), T('petabytes') + .6, 0, .62, 'linear'); go('it', 'flood', T('petabytes') + .6, L, .62, .7, 'linear');
  go('it', 'tick', T('forty-two') - .1, T('kilobytes', 1) + .3, 0, 1, 'linear');
  X.beat(0, ['it'], '4 MB, still too big');
  X.beat(T('look') - .1, ['it'], 'inside: one tiny code, repeated');
  X.beat(T('so') - .05, ['it'], 'it zips again, to a few KB');
  X.beat(T('sixteen') - .1, ['it'], 'sixteen copies in one zip');
  X.beat(T('sixteen', 1) - .1, ['it'], 'five layers deep');
  X.beat(T('each') - .1, ['it'], 'inside ×16 a layer; outside a little');
  X.beat(T('sixteen', 3) - .1, ['it'], '16⁵ files × 4.3 GB');
  X.beat(T('four', 2) - .1, ['it'], '4.5 PB in 42 KB');
  X.cam(0, [780, 490, 1.03]); X.cam(1.4, [800, 450, 1.1], 'eio'); X.cam(T('look'), [800, 450, 1.1], 'linear');
  // one tiny code, alone at the card's middle, then repeated
  X.cam(T('one') - .3, [800, 440, 1.1], 'eio'); X.cam(T('times'), [800, 440, 1.06], 'eio');
  X.cam(T('so'), [800, 442, 1.08], 'linear'); X.cam(T('rare'), [800, 450, 1.0], 'eio'); X.cam(T('down'), [790, 450, 1.0], 'linear');
  X.cam(T('now'), [800, 438, 1.12], 'eio'); X.cam(T('copies'), [800, 440, 1.08], 'linear'); X.cam(T('sixteen', 1) - .1, [800, 440, 1.0], 'eio'); X.cam(21.1, [800, 440, 1.0], 'linear');
  // five layers deep: dive in, file inside file, then back out on "each layer"
  X.cam(23.0, [733, 377, 2.4], 'eio'); X.cam(T('each') - .2, [733, 377, 2.45], 'linear'); X.cam(T('each') + .75, [800, 446, 1.07], 'eio');
  X.cam(T('adds'), [800, 450, 1.02], 'eio'); X.cam(33.0, [800, 450, 1.0], 'linear'); X.cam(T('kilobytes', 1), [800, 450, .97], 'eio'); X.cam(L, [800, 450, .96], 'linear');
  return { key: 'layers@zip', graph: X.done('SC 14 staged by hand (scripts/zip/takes/14-layers.mjs).') };
}
