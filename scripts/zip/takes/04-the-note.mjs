// SC 04 · the-note (bench): pull the second to_be out, leave a note: ← 13 |—5—|; it costs two letters; 18 → 15 bytes.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('the-note', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's04', 'The row; the tweezers pull out the second to_be and bring a note: ← 13 |—5—|; the ruler 18 → 15 bytes.', { dark: 0, view: [800, 452, 1.035] });
  go('it', 'grab', T('pull') - .55, T('leave') - .1, 0, 1, 'linear');
  go('it', 'bring', T('leave') - .2, T('note') + .2, 0, 1, 'linear');
  go('it', 'release', T('note') + .25, T('place') + .55, 0, 1, 'linear');
  go('it', 'dist', T('go') - .05, T('thirteen') + .35, 0, 1, 'linear');
  go('it', 'arc', T('back') - .05, T('thirteen') + .7, 0, 1, 'eio');
  go('it', 'len', T('copy') - .05, T('five') + .35, 0, 1, 'linear');
  go('it', 'span', T('five') - .05, T('five') + .45, 0, 1, 'eout');
  k('it', 'tape', 6.75, 0); k('it', 'tape', 7.15, .5, 'eout'); k('it', 'tape', 7.55, .5); k('it', 'tape', 7.95, 1, 'eout');
  go('it', 'clean', 8.1, 8.9, 0, 1, 'linear');
  go('it', 'two', T('about') - .15, T('letters') + .6, 0, 1, 'linear');
  go('it', 'recentre', T('eighteen') + .05, T('now') + .1, 0, 1, 'eio');
  go('it', 'ruler', T('fifteen') - .2, T('fifteen') + .45, 0, 1, 'linear');
  X.beat(0, ['it'], "don't store it twice");
  X.beat(T('pull') - .55, ['it'], 'pull out the second to_be');
  X.beat(T('leave') - .2, ['it'], 'leave a note: go back 13, copy 5');
  X.beat(T('about') - .15, ['it'], 'the note costs about two letters');
  X.beat(T('eighteen') + .05, ['it'], '18 bytes are now 15');
  X.cam(0, [800, 452, 1.035]); X.cam(T('go'), [830, 420, 1.06], 'eio'); X.cam(8.2, [830, 425, 1.06], 'linear'); X.cam(L, [800, 446, 1.0], 'eio');
  return { key: 'the-note@zip', graph: X.done('SC 04 staged by hand (scripts/zip/takes/04-the-note.mjs).') };
}
