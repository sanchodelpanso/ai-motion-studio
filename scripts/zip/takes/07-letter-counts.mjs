// SC 07 · letter-counts (machine → bench): single letters, stacked by how common; eight bits for every one of them.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('letter-counts', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's07', 'The tape winds up and goes; letter stacks e t o a z; eight bits under each; 12.7% and 0.07%.', { dark: 1, view: [800, 452, 1.02] });
  go('it', 'tapeOut', 0, 1.15, 0, 1, 'linear');
  X.lights(.85, 0, 1.2);
  go('it', 'fall', T('single') - .1, T('computer') + .3, 0, 1, 'linear');
  go('it', 'strips', T('eight') - .2, T('same') + .2, 0, 1, 'linear');
  go('it', 'lightE', T('e') - .1, T('e') + .3, 0, 1, 'eout'); go('it', 'lightZ', T('z') - .1, T('z') + .3, 0, 1, 'eout');
  go('it', 'lightE', 7.3, 7.85, 1, .25, 'linear'); go('it', 'lightZ', 7.3, 7.85, 1, .25, 'linear');
  go('it', 'tagE', T('e', 1) - .1, T('turns') + .2, 0, 1, 'linear');
  go('it', 'tagZ', T('z', 1) - .15, T('z', 1) + .35, 0, 1, 'linear');
  go('it', 'pulse', T('pay') - .1, T('same', 1) + .1, 0, 1, 'eout'); go('it', 'pulse', T('both') - .1, T('you') + .2, 1, .55, 'linear');
  X.beat(0, ['it'], 'lights on: single letters');
  X.beat(T('eight') - .2, ['it'], 'eight bits for every character');
  X.beat(T('e', 1) - .1, ['it'], 'e: 12.7%, z: 0.07%');
  X.beat(T('pay') - .1, ['it'], 'why pay the same for both?');
  X.cam(0, [800, 452, 1.02]); X.cam(2.2, [800, 466, 1.0], 'eio'); X.cam(L, [800, 472, 1.025], 'linear');
  return { key: 'letter-counts@zip', graph: X.done('SC 07 staged by hand (scripts/zip/takes/07-letter-counts.mjs).') };
}
