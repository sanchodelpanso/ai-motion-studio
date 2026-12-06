// SC 13 · the-fright (docs/buffett/plans/05-16-staging.md, round 4): the builder lands on the hill; 3 May 2025, the
// annual meeting full screen, a slow push to him on the big screen; the Monday after, BRK.B falls 5.1 % on three times
// the usual trading (a navy panel); an amber ring on "fright"; scene 1's +0.39 % card on "not the day he died".
// Scene 12's hill is held until the photograph covers it.
import { take } from '../../sff3d/kit.mjs';
import { S12_CAM, S12_END } from './12-the-snowball.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
export const S13_CAM = [820, 455, 1.03];
export const S13_END = { navy: 1, line: 1, drop: 1, pct: 1, bars: 1, triple: 1, ring: 1, card: 1, arena: 1, builder: 1 };

export function build(style = 'collage') {
  const X = take(BOARD, 'the-fright', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; on the builder; still on the photograph (the push is inside it); a lean in on the fall; back for the card.', at: { x: 0, y: 0 }, params: { view: S12_CAM } });
  X.node({ id: 's12', type: 's12', about: 'Scene 12 as it ended: the hill, the snowball, the three parts.', at: { x: 800, y: 450 } });
  X.node({ id: 's13', type: 's13', about: 'Everything of scene 13, by channels (scripts/buffett/parts/s13.js).', means: 'the fright was the day he said he would go, not the day he died', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(S12_END)) k('s12', ch, 0, v);
  // which leaves the builder: his cut-out lands on the hill
  go('s13', 'builder', T('builder') - .25, T('builder') + .2, 0, 1, 'linear');
  X.beat(0, ['s13'], 'the builder: his cut-out lands on the hill beside the three parts');
  // 3 May 2025: the meeting, full screen; scene 12 goes once it is covered
  const a0 = T('the', 1) - .3;
  go('s13', 'arena', a0, a0 + .65, 0, 1, 'linear'); go('s13', 'push', a0 + .3, T('the', 3) - .3, 0, 1, 'linear');
  k('s12', 'paper', a0 + .68, 1); k('s12', 'paper', a0 + .7, 0, 'linear'); k('s12', 'p1', a0 + .68, 1); k('s12', 'p1', a0 + .7, 0, 'linear'); k('s12', 'p2', a0 + .68, 1); k('s12', 'p2', a0 + .7, 0, 'linear'); k('s12', 'p3', a0 + .68, 1); k('s12', 'p3', a0 + .7, 0, 'linear'); k('s12', 'tilt', a0 + .68, 1); k('s12', 'tilt', a0 + .7, 0, 'linear'); k('s12', 'own', a0 + .68, 1); k('s12', 'own', a0 + .7, 0, 'linear');
  go('s13', 'date', T('third') - .1, T('third') + .3, 0, 1, 'linear'); go('s13', 'age', T('ninety-four') - .1, T('ninety-four') + .3, 0, 1, 'linear');
  go('s13', 'ceo', T('step') - .1, T('step') + .35, 0, 1, 'linear');
  X.beat(a0, ['s13'], 'the 2025 annual meeting: 3 MAY 2025, AGE 94, CEO · 1970 – 2025');
  // the Monday after: the navy panel; the ten days, then the fall; the bars, then that Monday's, three times
  const n0 = T('the', 3) - .4;
  go('s13', 'navy', n0, n0 + .65, 0, 1, 'linear');
  go('s13', 'line', n0 + .55, T('falls') - .05, 0, 1, 'linear'); go('s13', 'drop', T('falls'), T('falls') + .45, 0, 1, 'linear'); go('s13', 'pct', T('five') - .1, T('five') + .3, 0, 1, 'linear');
  go('s13', 'bars', T('on') - .3, T('three') - .05, 0, 1, 'linear'); go('s13', 'triple', T('three'), T('times') + .35, 0, 1, 'linear');
  X.beat(n0, ['s13'], 'BRK.B · 5 MAY 2025: the line falls, −5.1%; that Monday\'s bar three times the rest');
  // that was the fright; not the day he died
  go('s13', 'ring', T('fright') - .15, T('fright') + .45, 0, 1, 'linear');
  go('s13', 'card', T('not') - .1, T('not') + .5, 0, 1, 'linear');
  X.beat(T('that'), ['s13'], 'an amber ring on the fall; scene 1\'s card slides in: 2 DEC 2026, +0.39%');
  // the camera
  k('camera', 'view', 0, S12_CAM); k('camera', 'view', a0, [700, 470, 1.06], 'eio'); k('camera', 'view', a0 + .65, [800, 450, 1], 'eio'); k('camera', 'view', n0, [800, 450, 1], 'linear');
  k('camera', 'view', n0 + .65, [800, 452, 1], 'linear'); k('camera', 'view', T('falls') + .2, [860, 452, 1.07], 'eio'); k('camera', 'view', T('that') - .1, [860, 456, 1.07], 'linear'); k('camera', 'view', T('not') + .3, [830, 458, 1.02], 'eio'); k('camera', 'view', L, S13_CAM, 'linear');
  return { key: 'the-fright@collage', graph: X.done('Buffett SC 13 staged by hand (scripts/buffett/takes/13-the-fright.mjs), round 4.') };
}
