// SC 16 · jpeg (bench; the lights go off on the push near the end): everything so far gives back every bit; photos
// don't need that. JPEG cuts the picture into 8 × 8 blocks, keeps each block's overall colour and broad shading and
// drops the fine detail; the quality slider sets how much. Up close the blocks show; from here they don't.
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('jpeg', style), { T, L } = X, k = X.key, go = X.go;
  stage(X, 's16', 'Lights on; every bit given back; the lighthouse print, 36 MB, zip barely dents it; JPEG cuts it into 8 × 8 blocks and keeps only their broad tones; the slider; up close the blocks show.', { dark: 1, view: [800, 452, 1.02] });
  X.lights(.1, 0, 1.2);
  go('it', 'leave', 0, 1.4, 0, 1, 'linear');
  go('it', 'strip', .6, 1.8, 0, 1, 'linear');
  go('it', 'ticks', T('every') - .1, T('bit') + .3, 0, 1, 'linear');
  go('it', 'stripOut', T('photos') - .1, T('photos') + .7, 0, 1, 'linear');
  go('it', 'print', T('photos'), T('need') + .3, 0, 1, 'linear');
  go('it', 'tape', T('that'), T('is') + .2, 0, 1, 'linear');
  go('it', 'mp', T('twelve') - .1, T('megapixels') + .3, 0, 1, 'linear');
  go('it', 'ruler', T('thirty-six') - .3, T('million') + .2, 0, 1, 'linear');
  go('it', 'icons', T('zip') - .1, T('barely') + .2, 0, 1, 'linear');
  go('it', 'dent', T('barely'), T('it') + .2, 0, 1, 'linear');
  go('it', 'shift', T('because'), T('camera') + .4, 0, 1, 'linear');
  go('it', 'patch', T('camera'), T('noise') + .5, 0, 1, 'linear');
  go('it', 'jpeg', T('jpeg') - .1, T('does') + .1, 0, 1, 'linear');
  go('it', 'unzip', T('zip', 1), T('never') + .2, 0, 1, 'linear');
  go('it', 'toss', T('throws'), T('away') + .3, 0, 1, 'linear');
  go('it', 'grid', T('cuts') - .05, T('eight-by-eight') + .5, 0, 1, 'linear');
  k('it', 'pick', 0, 0); k('it', 'pick', 19.3, 0); k('it', 'pick', T('blocks') - .1, 1, 'linear'); k('it', 'pick', T('keeps') + .2, 2, 'linear'); k('it', 'pick', T('block\'s') + .25, 3, 'linear');
  go('it', 'kept', T('overall') - .2, T('colour') + .4, 0, 1, 'linear');
  go('it', 'shade', T('broad') - .1, T('shading') + .4, 0, 1, 'linear');
  go('it', 'drop', T('drops'), T('detail') + .3, 0, 1, 'linear');
  go('it', 'back', T('inside'), T('weakest') + .1, 0, 1, 'linear');
  go('it', 'wave', 28.1, 36.0, 0, 1, 'linear');
  go('it', 'year', T('ninety-two') - .3, T('ninety-two') + .5, 0, 1, 'linear');
  go('it', 'slider', T('and', 2) - .4, T('quality') + .4, 0, 1, 'linear');
  k('it', 'q', 0, 0); k('it', 'q', T('slider') - .05, 0); k('it', 'q', T('slider') + .3, 1, 'eio'); k('it', 'q', T('how') - .05, 1); k('it', 'q', T('how') + .3, 2, 'eio'); k('it', 'q', T('drop') - .05, 2); k('it', 'q', T('drop') + .3, 3, 'eio');
  go('it', 'sliderOut', T('up') - .1, T('close', 1) + .4, 0, 1, 'linear');
  go('it', 'move', T('up') - .1, T('close', 1) + .9, 0, 1, 'linear');
  X.lights(T('up') - .1, 1, 1.0);
  go('it', 'outline', T('see') - .3, T('blocks', 1) + .3, 0, 1, 'linear');
  go('it', 'outlineOff', T('from', 1), T('can\'t') + .2, 0, 1, 'linear');
  go('it', 'sum', T('thirty-six', 1) - .1, T('megabytes') + .2, 0, 1, 'linear');
  go('it', 'down', T('down') - .05, T('two') + .35, 0, 1, 'linear');
  X.beat(0, ['it'], 'lights on; every bit given back');
  X.beat(T('photos'), ['it'], 'a photo: 12 MP, 36 MB; zip barely dents it');
  X.beat(T('camera'), ['it'], 'camera noise: close to random');
  X.beat(T('jpeg') - .1, ['it'], 'JPEG throws information away');
  X.beat(T('cuts') - .05, ['it'], '8 × 8 blocks; one lifted out: overall colour, broad shading, the fine detail dropped');
  X.beat(28.1, ['it'], 'block after block goes soft; the size steps down');
  X.beat(T('and', 2) - .4, ['it'], 'the quality slider');
  X.beat(T('up') - .1, ['it'], 'up close the blocks show; from here they don\'t');
  X.cam(0, [800, 452, 1.02]); X.cam(1.4, [800, 450, 1.0], 'eio'); X.cam(3.6, [800, 450, 1.0], 'linear'); X.cam(6.2, [800, 446, 1.04], 'eio');
  X.cam(T('thirty-six') - .3, [800, 452, 1.02], 'linear'); X.cam(T('million') + .3, [800, 456, 1.0], 'eio');
  X.cam(T('because'), [800, 456, 1.0], 'linear'); X.cam(T('noise') + .5, [840, 452, 1.0], 'eio'); X.cam(T('away') + .3, [834, 452, 1.0], 'linear');
  X.cam(T('cuts'), [826, 452, 1.0], 'linear'); X.cam(T('weakest'), [826, 455, 1.0], 'linear');
  X.cam(28.6, [700, 462, 1.06], 'eio'); X.cam(35.6, [690, 460, 1.08], 'linear');
  X.cam(T('quality'), [860, 455, 1.0], 'eio'); X.cam(T('up') - .1, [862, 455, 1.0], 'linear'); X.cam(T('close', 1) + .9, [900, 400, 2.5], 'eio'); X.cam(T('from', 1), [904, 398, 2.55], 'linear');
  X.cam(T('can\'t') + .5, [800, 450, 1.0], 'eio'); X.cam(L, [800, 450, .98], 'linear');
  return { key: 'jpeg@zip', graph: X.done('SC 16 staged by hand (scripts/zip/takes/16-jpeg.mjs).') };
}
