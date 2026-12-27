// SC 08 · short-codes (bench): codes by how common a letter is: the common ones three bits, the rare ones ten; on
// Hamlet the average falls from 8 bits a letter to about 4.5.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('short-codes', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's08', 'Scissors cut the e, t, o, a strips to 010, 011, 100, 1011; z gets ten squares; 8 → 4.5 bits.', { dark: 0, view: [800, 472, 1.025] });
  go('it', 'tagsOut', 0, .6, 0, 1, 'linear'); go('it', 'warmOut', 0, .8, 0, 1, 'linear');
  go('it', 'scA', 2.3, 2.8, 0, 1, 'linear'); go('it', 'scA', 6.45, 6.95, 1, 0, 'linear');
  go('it', 'fade', 2.9, 3.35, 0, 1, 'linear');
  // the scissors: arrive at e, then hop t, o, a, then leave
  k('it', 'scPos', 2.3, 0); k('it', 'scPos', 3.35, 1, 'eio');
  k('it', 'scPos', 3.95, 1); k('it', 'scPos', 4.3, 2, 'linear');
  k('it', 'scPos', 4.72, 2); k('it', 'scPos', 5.05, 3, 'linear');
  k('it', 'scPos', 5.38, 3); k('it', 'scPos', 5.65, 4, 'linear');
  k('it', 'scPos', 6.05, 4); k('it', 'scPos', 6.95, 5, 'eio');
  const snip = (t) => { k('it', 'scOpen', t - .15, .6); k('it', 'scOpen', t + .1, .04, 'ein'); k('it', 'scOpen', t + .32, .6, 'eout'); };
  k('it', 'scOpen', 0, .6); snip(3.7); snip(4.5); snip(5.2); snip(5.8);
  go('it', 'cutE', 3.55, 4.45, 0, 1, 'linear'); go('it', 'cutT', 4.35, 5.25, 0, 1, 'linear');
  go('it', 'cutO', 5.05, 5.95, 0, 1, 'linear'); go('it', 'cutA', 5.65, 6.55, 0, 1, 'linear');
  go('it', 'zOld', T('ten') - .1, T('ten') + .5, 0, 1, 'linear');
  go('it', 'zNew', T('ten') + .3, T('ten') + 1.2, 0, 1, 'linear');
  go('it', 'zTape', T('ten') + 1.2, T('ten') + 1.75, 0, 1, 'linear');
  go('it', 'ripple', T('across') - .1, T('hamlet') + .45, 0, 1, 'linear');
  go('it', 'ghost', T('eight') - .15, T('bits', 1) + .35, 0, 1, 'linear');
  k('it', 'tag', T('falls') + .05, 0); k('it', 'tag', T('eight') - .05, 1, 'eout'); k('it', 'tag', T('eight') + .15, 2, 'linear');
  k('it', 'tag', T('four') - .15, 2); k('it', 'tag', T('half') + .15, 3, 'linear');
  X.beat(0, ['it'], 'codes by how common');
  X.beat(3.55, ['it'], 'the common get three bits: 010, 011, 100, 1011');
  X.beat(T('ten') - .1, ['it'], 'the rare get ten');
  X.beat(T('across') - .1, ['it'], 'across all of Hamlet');
  X.beat(T('falls') + .05, ['it'], 'the old eight; 8 → 4.5 bits a letter');
  X.cam(0, [800, 472, 1.025]); X.cam(2.8, [815, 498, .985], 'eio'); X.cam(L, [815, 490, 1.0], 'linear');
  return { key: 'short-codes@zip', graph: X.done('SC 08 staged by hand (scripts/zip/takes/08-short-codes.mjs).') };
}
