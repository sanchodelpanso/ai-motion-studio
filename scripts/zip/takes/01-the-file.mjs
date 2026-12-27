// SC 01 · the-file (machine): the envelope with 42 KB large under it from the first frame; it unzips: the flood and the
// counter to 4.5 PB; the flood settles into seventeen thousand phones (136 icons of 125, each phone 256 GB).
import { take, stage } from '../kit.mjs';

export function build(style = 'zip') {
  const X = take('the-file', style), { T, L } = X, go = X.go;
  stage(X, 's01', 'The envelope 42.zip · 42 KB, the counter large under it, the flood, the phones.', { dark: 1, view: [800, 450, 1] });
  const unzip = T('unzip'), becomes = T('becomes'), peta = T('petabytes'), enough = T('enough'), seventeen = T('seventeen'), thousand = T('thousand');
  go('it', 'env', 0, .5, .6, 1, 'eout');
  X.key('it', 'count', 0, 1);
  // the counter is the hero from the first frame, under the envelope; it goes to its corner when the phones come
  X.key('it', 'hero', 0, 1); X.key('it', 'hero', enough - .4, 1); X.key('it', 'hero', enough + .34, 0, 'linear');
  go('it', 'tape', T('kilobytes') - .1, unzip + .1, 1, 0, 'eio'); go('it', 'flap', T('it') - .1, T('it') + .45, 0, 1, 'eio');
  go('it', 'shake', unzip - .1, T('it') + .1, 0, 1, 'linear'); go('it', 'land', peta + .2, peta + .95, 0, 1, 'linear');
  go('it', 'flood', becomes - .1, becomes + .3, 0, .34, 'eout'); go('it', 'flood', becomes + .3, peta + .5, .34, 1, 'linear'); go('it', 'flood', peta + .5, L, 1, 1.3, 'linear');
  go('it', 'climb', becomes, peta + .25, 0, 1, 'linear');
  go('it', 'phones', enough - .3, enough + .7, 0, 1, 'eio');
  go('it', 'fill', enough + .45, thousand, 0, 1, 'linear'); go('it', 'num', enough - .05, seventeen + .25, 0, 1, 'linear');
  go('it', 'scale', enough + .15, enough + .55, 0, 1, 'eout'); go('it', 'each', seventeen + .2, seventeen + .6, 0, 1, 'eout');
  X.beat(0, ['it'], 'the file: 42 KB');
  X.beat(unzip - .05, ['it'], 'unzip: the flood, 4.5 PB');
  X.beat(enough - .3, ['it'], 'enough to fill 17,000 phones');
  X.cam(0, [800, 440, 1]); X.cam(unzip + .3, [800, 440, 1.07], 'linear'); X.cam(becomes + .45, [800, 450, .99], 'eout');
  // the number lands: a short knock on the camera, then the slow pull back
  X.cam(peta + .2, [800, 450, .985], 'linear'); X.cam(peta + .28, [809, 464, 1.012], 'eout'); X.cam(peta + .43, [795, 443, .98], 'eio'); X.cam(peta + .6, [802, 452, .979], 'eio'); X.cam(peta + .8, [800, 450, .975], 'eio'); X.cam(L, [800, 450, .965], 'linear');
  return { key: 'the-file@zip', graph: X.done('SC 01 staged by hand (scripts/zip/takes/01-the-file.mjs): opening rebuilt 2026-12-07.') };
}
