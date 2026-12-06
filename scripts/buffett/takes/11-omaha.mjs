// SC 11 · omaha (docs/buffett/plans/05-16-staging.md, round 4): his own voice, PBS 1985, full screen; he stays out of the
// noise: the trading floor against his office; the same house since 1958; the same office; he reads, and he waits.
// Scene 10's card is held until the footage covers it.
import { take } from '../../sff3d/kit.mjs';
import { S10_CAM, S10_END } from './10-three-shares.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
export const S11_CAM = [800, 496, 1.07];
export const S11_END = { office: 1, play2: 23, push2: 1, kiewit: 1, dim: 1, reports: 1, turn: 1, clip: 1, houseOut: 1 };
// his last line inside the clip (seconds from where his voice starts), from the pauses in it
const SAID = [8.9, 9.05, 9.3, 9.42, 9.62, 9.7, 10.2, 10.33, 10.48, 10.85, 11.0, 11.35];

export function build(style = 'collage') {
  const X = take(BOARD, 'omaha', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const C = .45;   // his voice: 0.45 s into the pause (scripts/buffett/place-clips.ts)
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; still on the footage; on the split; a push on the house; a push on the reports.', at: { x: 0, y: 0 }, params: { view: S10_CAM } });
  X.node({ id: 's10', type: 's10', about: 'Scene 10 as it ended, until the footage covers it.', at: { x: 800, y: 450 } });
  X.node({ id: 's11', type: 's11', about: 'Everything of scene 11, by channels (scripts/buffett/parts/s11.js).', means: 'he stays out of the noise: the same house, the same office; he reads and waits', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(S10_END)) k('s10', ch, 0, v);
  k('s10', 'card', .55, 1); k('s10', 'card', .57, 0, 'linear');
  // PBS, 1985: full screen, his voice; his last line on the slip
  go('s11', 'clip', 0, .5, 0, 1, 'linear'); go('s11', 'play', 0, 12.8, C + 5.74, C + 5.74 + 12.8, 'linear'); go('s11', 'push', 0, 12.3, 0, 1, 'linear');
  go('s11', 'tag', .55, .95, 0, 1, 'linear');
  go('s11', 'low', C + 8.3, C + 8.8, 0, 1, 'linear'); go('s11', 'slip', C + 8.4, C + 8.9, 0, 1, 'linear');
  k('s11', 'words', 0, 0); SAID.forEach((s, i) => { k('s11', 'words', C + s, i); k('s11', 'words', C + s + .12, i + 1, 'linear'); });
  go('s11', 'sw', C + 10.45, C + 11.3, 0, 1, 'linear');
  X.beat(0, ['s11'], 'PBS, 1985: Buffett walking in Omaha, his own voice; "facts, not stimulation"');
  // the noise and the calm
  const n0 = T('so') - .35;
  go('s11', 'ht', n0, n0 + .5, 0, 1, 'linear'); go('s11', 'go', n0 + .2, n0 + 1.0, 0, 1, 'linear'); go('s11', 'floor', n0 + .35, n0 + 1.05, 0, 1, 'linear');
  go('s11', 'lbl', T('noise') - .1, T('noise') + .3, 0, 1, 'linear'); go('s11', 'lbl2', E('noise') + .05, E('noise') + .45, 0, 1, 'linear');
  X.beat(n0, ['s11'], 'the trading floor, THE NOISE, against his office frozen into print, THE CALM');
  // the same house since 1958
  const h0 = T('the', 1) - .3;
  go('s11', 'house', h0, h0 + .65, 0, 1, 'linear'); k('s11', 'houseOut', h0 + .67, 0); k('s11', 'houseOut', h0 + .69, 1, 'linear');
  go('s11', 'omaha', T('omaha') - .1, T('omaha') + .3, 0, 1, 'linear'); go('s11', 'since', T('since') - .05, T('fifty-eight') + .1, 0, 1, 'linear');
  X.beat(h0, ['s11'], 'the house fills the width: OMAHA, SINCE 1958');
  // the same office; he reads, and he waits
  const o0 = T('the', 2) - .25;
  go('s11', 'office', o0, o0 + .45, 0, 1, 'linear'); go('s11', 'play2', o0, L, 20.5, 20.5 + (L - o0), 'linear'); go('s11', 'push2', o0, L, 0, 1, 'linear');
  go('s11', 'kiewit', T('office') - .05, T('office') + .35, 0, 1, 'linear');
  go('s11', 'dim', T('reads') - .3, T('reads') + .1, 0, 1, 'linear'); go('s11', 'reports', T('reads') - .25, T('reads') + .55, 0, 1, 'linear'); go('s11', 'turn', T('waits') - .1, T('waits') + .6, 0, 1, 'linear');
  X.beat(o0, ['s11'], 'his office, full screen; annual reports land; a page turns');
  // the camera
  k('camera', 'view', 0, S10_CAM); k('camera', 'view', .5, [800, 450, 1], 'eio'); k('camera', 'view', n0 + .2, [800, 450, 1], 'linear'); k('camera', 'view', n0 + 1.1, [800, 466, 1.02], 'eio'); k('camera', 'view', h0, [800, 464, 1.04], 'linear');
  k('camera', 'view', h0 + .7, [800, 456, 1.0], 'eio'); k('camera', 'view', o0, [800, 452, 1.04], 'linear'); k('camera', 'view', o0 + .45, [800, 450, 1], 'eio'); k('camera', 'view', T('reads'), [800, 462, 1.02], 'linear'); k('camera', 'view', L, S11_CAM, 'eio');
  return { key: 'omaha@collage', graph: X.done('Buffett SC 11 staged by hand (scripts/buffett/takes/11-omaha.mjs), round 4.') };
}
