// SC 03 · one-line (bench): lights on; the line of eighteen tiles, counted; the ruler at 18 bytes; read like a computer;
// "to be" jumps out and is highlighted twice.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('one-line', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's03', 'The line of eighteen tiles, counted; the ruler; the caret; the two to_be, highlighted.', { dark: 1, view: [800, 452, 1.01] });
  go('it', 'goal', 0, .9, 0, 1, 'linear');
  X.lights(.15, 0, 1.3);
  const line = T('line'), eighteen = T('eighteen'), bytes = T('bytes'), comp = T('computer'), jumps = T('jumps');
  k('it', 'tiles', 0, 0); k('it', 'tiles', line - .25, 0); k('it', 'tiles', line + .85, 18, 'linear');
  go('it', 'ripple', eighteen - .05, T('characters') + .6, 0, 1, 'linear');
  k('it', 'ruler', 0, 0); go('it', 'ruler', bytes - .55, bytes + .25, 0, 1, 'eout');
  go('it', 'caret', T('like') - .1, T('does') + .5, 0, 1, 'eio');
  go('it', 'jump', jumps - .1, jumps + .4, 0, 1, 'eout'); go('it', 'jump', T('to') - .2, T('to') + .5, 1, 0, 'eio');
  go('it', 'hl1', T('to') - .15, T('be') + .25, 0, 1, 'linear'); go('it', 'hl2', T('is') - .05, twiceEnd(T('twice')), 0, 1, 'linear');
  X.beat(0, ['it'], 'lights on: the line of eighteen tiles');
  X.beat(bytes - .55, ['it'], '18 bytes');
  X.beat(jumps - .1, ['it'], 'one thing jumps out: to_be, twice');
  X.cam(0, [800, 452, 1.01]); X.cam(L, [800, 452, 1.035], 'linear');
  return { key: 'one-line@zip', graph: X.done('SC 03 staged by hand (scripts/zip/takes/03-one-line.mjs).') };
}
function twiceEnd(t) { return t + .35; }
