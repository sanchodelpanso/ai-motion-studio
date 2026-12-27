// SC 02 · inside it (machine): the flood runs back; sixteen zips come out of the envelope; the dive, five layers down to
// a million files of 4.3 GB; it all folds back into 42 KB (the question); the goal note: two ideas, then build it.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('the-promise', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's02', 'The envelope opened: sixteen zips in sixteen, five layers; the one 4.3 GB file; folded back to 42 KB; the goal note.', { dark: 1, view: [800, 450, .965] });
  const sixteen = T('sixteen'), inside2 = T('inside', 1), five = T('five'), four = T('four'), so = T('so'), fortytwo = T('forty-two'), it = T('it'), two = T('two');
  go('it', 'back', .05, 1.05, 0, 1, 'linear');
  go('it', 'out', .6, sixteen + .55, 0, 1, 'linear');
  // into one of the sixteen: sixteen more; then three faster dives on "five layers down, that's a million files"
  go('it', 'pick', inside2 - .05, inside2 + .35, 0, 1, 'eout'); go('it', 'pick', T('sixteen', 1), T('sixteen', 1) + .3, 1, 0, 'linear');
  k('it', 'd', 0, 0); k('it', 'd', inside2 + .55, 0); k('it', 'd', T('more', 1) + .1, 1, 'eio');
  k('it', 'd', five - .1, 1); k('it', 'd', five + .5, 2, 'eio'); k('it', 'd', five + .75, 2); k('it', 'd', five + 1.35, 3, 'eio'); k('it', 'd', five + 1.6, 3); k('it', 'd', five + 2.2, 4, 'eio');
  // the one file at the bottom
  go('it', 'file', four - .1, four + .7, 0, 1, 'linear'); go('it', 'file', so - .15, so + .2, 1, 0, 'linear');
  // the question: the dive runs backward and it all folds into the envelope, 42 KB
  k('it', 'd', so + .05, 4); k('it', 'd', so + 1.15, 0, 'eio');
  go('it', 'out', so + 1.05, so + 1.7, 1, 0, 'linear');
  go('it', 'home', so + 1.35, so + 2.15, 0, 1, 'linear'); go('it', 'shut', so + 1.8, so + 2.3, 0, 1, 'linear');
  go('it', 'hero', fortytwo - .2, fortytwo + .3, 0, 1, 'linear'); go('it', 'hero', two - .15, two + .5, 1, 0, 'linear');
  go('it', 'sum', fortytwo, fortytwo + .6, 0, 1, 'linear'); go('it', 'sum', two - .2, two + .15, 1, 0, 'linear');
  // two ideas, and we build one: the goal note
  go('it', 'goal', two - .15, two + .75, 0, 1, 'linear'); go('it', 'caps', two + .75, two + 1.05, 0, 1, 'eout');
  X.beat(0, ['it'], 'look inside: sixteen more zip files');
  X.beat(inside2 - .05, ['it'], 'inside each, sixteen more; five layers down, a million files');
  X.beat(four - .1, ['it'], 'four gigabytes each');
  X.beat(so, ['it'], 'how does that fit in 42 KB?');
  X.beat(two - .15, ['it'], 'two ideas, and we build one: the goal note');
  X.cam(0, [800, 450, .965]); X.cam(1.6, [800, 450, 1], 'eio'); X.cam(so, [800, 450, 1.015], 'linear'); X.cam(so + 2.1, [800, 450, 1], 'eio');
  // the envelope shuts: a short knock
  X.cam(so + 2.18, [806, 462, 1.01], 'eout'); X.cam(so + 2.32, [797, 444, .997], 'eio'); X.cam(so + 2.5, [800, 450, 1], 'eio'); X.cam(L, [800, 452, 1.01], 'linear');
  return { key: 'the-promise@zip', graph: X.done('SC 02 staged by hand (scripts/zip/takes/02-the-promise.mjs): opening rebuilt 2026-12-07.') };
}
