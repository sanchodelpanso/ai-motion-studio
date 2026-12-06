// SC 10 · three-shares (docs/buffett/plans/05-16-staging.md, round 4): eleven, 1942, three shares of Cities Service at
// $38; it falls to 27, crawls back to 40, he sells; then it goes to 202. Scene 9's loop is held until the cream sheet
// covers it.
import { take } from '../../sff3d/kit.mjs';
import { S9_CAM } from './09-the-pipe.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
export const S10_CAM = [930, 400, 1.08];
export const S10_END = { card: 1, cardOut: 1, line: 1, sold: 1, rescale: 1, gap: 1, f202: 1 };

export function build(style = 'collage') {
  const X = take(BOARD, 'three-shares', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; a slow push on the certificate; on the card, then up to where the line ends.', at: { x: 0, y: 0 }, params: { view: S9_CAM } });
  X.node({ id: 's9', type: 's9', about: 'Scene 9 as it ended: the loop and the parts, until the cream sheet covers it.', at: { x: 800, y: 450 } });
  X.node({ id: 's10', type: 's10', about: 'Everything of scene 10, by channels (scripts/buffett/parts/s10.js).', means: 'he learned patience by selling too early', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // scene 9 as it ended (the loop keeps turning under the sheet until it is covered)
  const S9 = { tt: 35.6, paper: 1, tank1: 1, tank2: 1, tank3: 1, mini: 1, tanksOut: 1, navy1: 2, bars: 1, f19: 1, f178: 1, tie: 1, ftank: 1, ftap: 1, pipe: 1, bottle: 1, y1: 1, train: 1, y2: 1, apple: 1, y3: 1, ret: 1, loop: 1, navy2: 2, biz: 1, track: 1, dash: 1, one: 1, two: 1, tray: 1, earn: 1, coin: 1, dime: 1, d12: 1, d3: 1 };
  for (const [ch, v] of Object.entries(S9)) k('s9', ch, 0, v);
  for (const [ch, v0] of [['tt', 35.6], ['dots', 17.4], ['retF', 16.7], ['inF', 6.8]]) { k('s9', ch, 0, v0); k('s9', ch, .8, v0 + .8, 'linear'); }
  k('s9', 'paper', .7, 1); k('s9', 'paper', .72, 0, 'linear'); for (const ch of ['d12', 'd3', 'ftank', 'bottle', 'train', 'apple']) { k('s9', ch, .7, 1); k('s9', ch, .72, 0, 'linear'); }
  // eleven, 1942: the certificate; tags on each word; it fans into three; $38
  go('s10', 'paper', 0, .65, 0, 1, 'linear'); go('s10', 'cert', .25, .75, 0, 1, 'linear'); go('s10', 'push', .3, T('the', 0) - .2, 0, 1, 'linear');
  go('s10', 'age', T('eleven') - .1, T('eleven') + .3, 0, 1, 'linear'); go('s10', 'year', T('forty-two') - .1, T('forty-two') + .3, 0, 1, 'linear');
  go('s10', 'fan', T('three') - .15, T('shares') + .2, 0, 1, 'linear'); go('s10', 'three', T('shares') - .1, T('shares') + .3, 0, 1, 'linear');
  go('s10', 'price', T('thirty-eight') - .1, T('thirty-eight') + .3, 0, 1, 'linear');
  X.beat(.25, ['s10'], 'the Cities Service certificate: AGE 11, 1942, fanned into 3 SHARES, $38');
  // the price falls to 27, crawls back to 40, he sells
  const c0 = T('the', 0) - .45;
  go('s10', 'card', c0, c0 + .6, 0, 1, 'linear'); k('s10', 'cardOut', c0 + .62, 0); k('s10', 'cardOut', c0 + .64, 1, 'linear');
  k('s10', 'line', 0, 0); k('s10', 'line', c0 + .5, 0); k('s10', 'line', c0 + .62, .004, 'linear'); k('s10', 'line', T('falls') - .2, .004); k('s10', 'line', T('twenty-seven') + .4, .2, 'eio'); k('s10', 'line', T('crawls') - .1, .2); k('s10', 'line', T('forty') + .2, .5, 'linear');
  go('s10', 'sold', T('sells') - .05, T('sells') + .3, 0, 1, 'linear');
  X.beat(c0, ['s10'], 'the price line: 38 → 27 → back to 40, SOLD');
  // then it goes to 202: the card rescales, the line runs away, the gap in amber
  go('s10', 'rescale', T('then') - .2, T('goes') + .5, 0, 1, 'eio'); k('s10', 'line', T('then'), .5); k('s10', 'line', T('two', 1) + .1, 1, 'eio');
  go('s10', 'f202', T('two', 1) - .1, T('two', 1) + .3, 0, 1, 'linear'); go('s10', 'gap', T('hundred') - .1, L - .1, 0, 1, 'linear');
  X.beat(T('then') - .2, ['s10'], 'the card rescales: the line runs on to $202, what selling early cost in amber');
  // the camera
  k('camera', 'view', 0, S9_CAM); k('camera', 'view', .7, [800, 466, 1.0], 'eio'); k('camera', 'view', c0, [800, 460, 1.06], 'linear'); k('camera', 'view', c0 + .7, [800, 466, 1.0], 'eio');
  k('camera', 'view', T('sells'), [880, 420, 1.06], 'eio'); k('camera', 'view', T('then') - .2, [870, 424, 1.07], 'linear'); k('camera', 'view', T('two', 1) + .3, [820, 456, 1.0], 'eio'); k('camera', 'view', L, S10_CAM, 'linear');
  return { key: 'three-shares@collage', graph: X.done('Buffett SC 10 staged by hand (scripts/buffett/takes/10-three-shares.mjs), round 4.') };
}
