// SC 10 · deflate (bench → machine): that's all zip is: repeats become notes, the rest gets short codes; Deflate,
// unchanged since the early nineties; Hamlet 190 KB in, about 70 out.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('deflate', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's10', 'The Deflate machine: the Hamlet tape through two stations; DEFLATE · 1993; 190 → 100 → 70 KB.', { dark: 0, view: [820, 480, 1.03] });
  go('it', 'clear', 0, .85, 0, 1, 'linear');
  X.lights(.45, 1, 1.1);
  go('it', 'mach', .7, 2.0, 0, 1, 'linear');
  go('it', 'flow', 1.35, L, 0, (L - 1.35) * 24, 'linear');
  k('it', 'arcs', 0, 0); k('it', 'arcs', T('repeats') + .1, 0); k('it', 'arcs', T('notes') - .1, 1, 'eout'); k('it', 'arcs', T('then') + .2, 1); k('it', 'arcs', T('left'), .4, 'eio');
  go('it', 'glow1', T('repeats') + .05, T('become') + .15, 0, 1, 'eout'); go('it', 'glow1', T('notes') + .5, T('then') + .3, 1, 0, 'eio');
  go('it', 'glow2', T('gets') - .1, T('short') + .2, 0, 1, 'eout'); go('it', 'glow2', T('codes') + .4, T('the') + .3, 1, 0, 'eio');
  go('it', 'goal', T('then') - .1, T('everything') + .5, 0, 1, 'linear');
  k('it', 'tick', 0, 1); k('it', 'tick', T('codes') - .05, 1); k('it', 'tick', T('codes') + .45, 2, 'linear');
  go('it', 'tag', T('deflate') - .15, T('deflate') + .45, 0, 1, 'linear');
  go('it', 'year', T('nineties') - .05, T('nineties') + .5, 0, 1, 'linear');
  go('it', 'c1', T('hundred') - .1, T('kilobytes') + .3, 0, 1, 'linear');
  go('it', 'c2', T('in') - .1, T('in') + .45, 0, 1, 'linear');
  go('it', 'c3', T('seventy') - .1, T('seventy') + .4, 0, 1, 'linear');
  X.beat(0, ['it'], "that's all zip is");
  X.beat(.7, ['it'], 'the machine: tape, two stations');
  X.beat(T('repeats') + .05, ['it'], 'station 1: repeats become notes');
  X.beat(T('gets') - .1, ['it'], 'station 2: short codes');
  X.beat(T('deflate') - .15, ['it'], 'DEFLATE · 1993');
  X.beat(T('hundred') - .1, ['it'], '190 KB → 100 → 70 KB');
  X.cam(0, [820, 480, 1.03]); X.cam(1.7, [800, 420, 1.0], 'eio'); X.cam(L, [800, 424, 1.025], 'linear');
  return { key: 'deflate@zip', graph: X.done('SC 10 staged by hand (scripts/zip/takes/10-deflate.mjs).') };
}
