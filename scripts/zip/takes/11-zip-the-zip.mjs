// SC 11 · zip-the-zip (machine): zip the zip and it gets bigger; nothing left to find: no repeats, every bit pattern as
// common as any other; it looks like noise, and noise can't be compressed.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('zip-the-zip', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's11', 'The 70 KB card through the machine again: 70.1 KB; its bits as noise; even bars; Hamlet striped; push in.', { dark: 1, view: [800, 424, 1.025] });
  const F0 = (14.29 - 1.35) * 24;
  go('it', 'flow', 0, L, F0, F0 + L * 24, 'linear');
  go('it', 'clear', 0, .9, 0, 1, 'linear');
  k('it', 'path', 0, 0); k('it', 'path', .3, 0); k('it', 'path', 1.0, 1, 'linear'); k('it', 'path', 2.05, 2, 'linear'); k('it', 'path', 3.75, 3, 'linear');
  go('it', 'grow', T('bigger') - .15, T('bigger') + .45, 0, 1, 'linear');
  go('it', 'machOut', T('after') - .1, T('two') + .4, 0, 1, 'linear');
  go('it', 'lift', T('after'), T('tricks') + .3, 0, 1, 'linear');
  go('it', 'open', T('nothing') - .1, T('left') + .25, 0, 1, 'linear');
  go('it', 'arcs', T('no') - .15, T('no') + 2.95, 0, 1, 'linear');
  go('it', 'bars', T('every') - .1, T('bits') + .2, 0, 1, 'linear');
  go('it', 'shrink', T('find') + .2, T('no') + .25, 0, 1, 'linear');
  go('it', 'ham', T('no') - .05, T('repeats') + .35, 0, 1, 'linear');
  go('it', 'hBars', T('every') - .1, T('bits') + .2, 0, 1, 'linear');
  go('it', 'hOut', T('looks') - .1, T('noise') + .3, 0, 1, 'linear');
  X.beat(0, ['it'], 'zip the zip');
  X.beat(T('bigger') - .15, ['it'], 'it gets bigger: 70.1 KB');
  X.beat(T('nothing') - .1, ['it'], 'nothing left to find: noise');
  X.beat(T('every') - .1, ['it'], 'every pattern as common as any other');
  X.beat(T('no') - .05, ['it'], 'Hamlet beside it: striped; uneven bars');
  X.beat(T('looks') - .1, ['it'], "it looks like noise: noise can't be compressed");
  X.cam(0, [800, 424, 1.025]); X.cam(4.4, [800, 430, 1.0], 'eio'); X.cam(T('left') + .2, [820, 470, 1.0], 'eio');
  X.cam(T('repeats') + .3, [770, 466, 1.0], 'eio'); X.cam(T('looks'), [776, 468, 1.01], 'linear'); X.cam(L, [1170, 471, 1.34], 'eio');
  return { key: 'zip-the-zip@zip', graph: X.done('SC 11 staged by hand (scripts/zip/takes/11-zip-the-zip.mjs).') };
}
