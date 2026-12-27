// SC 06 · hamlet (bench → machine): three bytes saved on a line; on a real file repeats are everywhere: Hamlet,
// 190 KB; the computer finds thousands in a blink (the, my lord, runs of spaces); pointers alone: 190 → 100 KB.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('hamlet', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's06', 'The line (15 bytes); the roll and the Hamlet tape; the reader and its arcs; the goal note; 190 → 100 KB.', { dark: 0, view: [800, 452, 1.03] });
  go('it', 'ticksOff', 0, .7, 0, 1, 'linear');
  go('it', 'compress', T('saves') - .3, T('bytes') + .1, 0, 1, 'linear');
  X.lights(T('real') - .1, 1, 1.2);
  go('it', 'rulerOut', T('real') - .05, T('file') + .4, 0, 1, 'linear');
  go('it', 'roll', T('real') - .1, T('file') + .3, 0, 1, 'linear');
  go('it', 'unroll', T('file') - .1, T('repeats') + .45, 0, 1, 'linear');
  go('it', 'pointer', T('repeats') + .2, T('repeats') + .6, 0, 1, 'linear');
  k('it', 'read', 0, 0); k('it', 'read', T('repeats') + .35, 0); k('it', 'read', T('hamlet') + .1, 1, 'eio'); k('it', 'read', T('finds') - .05, 1.004, 'linear');
  k('it', 'read', 11.85, 2, 'eio'); k('it', 'read', L, 2.24, 'linear');
  go('it', 'count', T('ninety') - .2, T('thousand') + .2, 0, 1, 'linear');
  go('it', 'ex1', T('the') - .15, T('the') + .45, 0, 1, 'eout');
  go('it', 'ex2', T('my') - .05, T('lord') + .45, 0, 1, 'eout');
  go('it', 'ex3', T('spaces') - .15, T('spaces') + .45, 0, 1, 'eout');
  go('it', 'exOut', 16.4, 17.4, 0, 1, 'linear');
  go('it', 'goal', 17.6, 18.5, 0, 1, 'linear');
  go('it', 'tick', 20.0, 20.5, 0, 1, 'linear');
  go('it', 'trail', T('kilobytes') - .1, T('hundred', 2) + .2, 0, 1, 'linear');
  go('it', 'thin', T('pointers') - .1, T('hundred', 2) + .4, 0, 1, 'linear');
  X.beat(0, ['it'], 'on one line: three bytes saved');
  X.beat(T('real') - .1, ['it'], 'a real file: Hamlet on a tape');
  X.beat(T('finds') - .05, ['it'], 'thousands of repeats in a blink');
  X.beat(T('the') - .15, ['it'], 'the · my lord · runs of spaces');
  X.beat(T('pointers') - .1, ['it'], 'pointers alone: 190 → 100 KB');
  X.cam(0, [800, 452, 1.03]); X.cam(T('repeats') + .5, [800, 450, 1.0], 'eio'); X.cam(L, [800, 452, 1.02], 'linear');
  return { key: 'hamlet@zip', graph: X.done('SC 06 staged by hand (scripts/zip/takes/06-hamlet.mjs).') };
}
