// Ep 2 SC 04 · the-tilted-coin (keyframes 2 #3, 6 #4, 2 #4): the coin between its two cards and two real years of the Nasdaq,
// the pair's × 0.9 (no second square: the creator's review 2026-12-02), one player's ten flips and a hundred.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-2-why-50-then-50-loses-money';

export function build(style = 'collage') {
  const X = take(BOARD, 'the-tilted-coin', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; a mild tilt only while the coin is in the air.', at: { x: 0, y: 0 }, params: { view: [1110, 541, 1.36] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'swing', type: 'swing2', about: 'SC 03\'s three dollars, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'tilt', type: 'tilt', about: 'The nickel coin between HEADS +50% and TAILS −40%, the slip of their average, two newspaper clippings of the Nasdaq; the cards turn to × 1.5 and × 0.6, their product × 0.9, a dollar losing its tenth.', means: 'a bet that averages +5% a flip; two real years were one; one pair costs a tenth', at: { x: 800, y: 450 } });
  X.node({ id: 'flips', type: 'flips', about: 'One player\'s ten flips, paired off; then a hundred.', means: 'the typical player collects pairs of × 0.9', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['head', 0], ['line', 1], ['squares', 3], ['holes', 3], ['labels', 3], ['double', 1], ['four', 4], ['text', 1], ['up', 1], ['down', 1], ['meet', 1], ['sides', 2]]) k('swing', ch, 0, v);
  go('swing', 'at.x', .05, 1.05, 800, -1100, 'eio'); go('swing', 'in', 1.05, 1.1, 1, 0);
  // the coin and its two cards
  const tilt = T('tilt'), favor = T('favor'), flip = T('flip', 0, 'p0401'), coin = T('coin', 0, 'p0401'), heads = T('heads', 0, 'p0401'), f50 = T('50', 0, 'p0401'), tails = T('tails', 0, 'p0401'), f40 = T('40'), avg = T('average', 0, 'p0401'), five = T('5', 0, 'p0401');
  k('tilt', 'in', 0, 1); k('tilt', 'at.x', 0, 2700); go('tilt', 'at.x', .05, 1.05, 2700, 800, 'eio'); k('tilt', 'coin', 0, 1);
  k('tilt', 'toss', 0, 0); k('tilt', 'toss', flip - .25, 0); k('tilt', 'toss', coin + .95, 1, 'linear');
  go('tilt', 'heads', heads - .1, heads + .5, 0, 1, 'linear'); go('tilt', 'tails', tails - .1, tails + .5, 0, 1, 'linear');
  k('tilt', 'toss', tails - .9, 1); k('tilt', 'toss', tails + .3, 2, 'linear');
  const only = T('only', 0, 'p0401'); k('tilt', 'avg', 0, 0); k('tilt', 'avg', only - .1, 0); k('tilt', 'avg', f40 + .45, 1, 'linear'); k('tilt', 'avg', avg - .1, 1); k('tilt', 'avg', avg + .45, 2, 'linear'); k('tilt', 'avg', five - .3, 2); k('tilt', 'avg', five + .6, 3, 'linear');
  X.beat(0, ['tilt'], 'heads +50%, tails −40%: +5% a flip on average');
  // two real years
  const and = T('and', 0, 'p0402'), wild = T('wild'), year = T('year', 0, 'p0402'), came1 = T('came', 0, 'p0402'), tl = T('tails', 0, 'p0402'), n39 = T('39'), two2 = T('two', 1, 'p0402'), came2 = T('came', 1, 'p0402'), hd = T('heads', 0, 'p0402'), n50 = T('50', 0, 'p0402');
  const those = T('those'), nums = T('numbers'), nasT = T('nasdaq', 0, 'p0402');
  go('tilt', 'upH', those - .05, those + .4, 0, 1); go('tilt', 'upH', those + .55, nums + .3, 1, 0); go('tilt', 'upT', those + .1, those + .55, 0, 1); go('tilt', 'upT', those + .7, nums + .45, 1, 0);
  go('tilt', 'clipT', nasT - .2, nasT + .6, 0, 1, 'linear'); k('tilt', 'toss', came1 - .35, 2); k('tilt', 'toss', tl + .55, 3, 'linear'); go('tilt', 'upT', tl - .1, tl + .35, 0, 1); go('tilt', 'upT', n39 + .6, n39 + 1.1, 1, 0);
  go('tilt', 'clipH', two2 - .25, two2 + .55, 0, 1, 'linear'); k('tilt', 'toss', came2 - .35, 3); k('tilt', 'toss', hd + .55, 4, 'linear'); go('tilt', 'upH', hd - .1, hd + .35, 0, 1);
  X.beat(and, ['tilt'], 'the Nasdaq: 2000 was a tails, 2003 a heads');
  k('camera', 'view', 0, [1094, 541, 1.36]); k('camera', 'view', 1.0, [800, 452, 1.1], 'eio'); k('camera', 'view', flip - .35, [800, 452, 1.12]); k('camera', 'view', flip + .5, [800, 452, 1.55, 74, 0], 'eio'); k('camera', 'view', heads + .2, [800, 452, 1.5, 78, 0], 'linear'); k('camera', 'view', heads + 1.0, [800, 440, 1.3], 'eio'); k('camera', 'view', avg - .3, [800, 440, 1.31]); k('camera', 'view', avg + .6, [800, 372, 1.3], 'eio'); k('camera', 'view', nasT - .25, [800, 374, 1.3], 'linear'); k('camera', 'view', nasT + .9, [800, 514, 1.045], 'eio'); k('camera', 'view', year + .3, [804, 514, 1.047], 'linear'); k('camera', 'view', n39 + .2, [840, 514, 1.05], 'eio'); k('camera', 'view', two2 - .35, [842, 514, 1.052], 'linear'); k('camera', 'view', two2 + .45, [760, 514, 1.05], 'eio'); k('camera', 'view', n50 + .4, [758, 514, 1.052], 'linear');
  // (the two years in one frame, leaning to each in turn: the +5% slip whole above them, both cards and both clippings whole)
  // one heads and one tails, in either order: × 1.5 × 0.6 = × 0.9 (the creator's review 2026-12-02: the punchline, no second square)
  const oneH = T('one', 0, 'p0404'), hds = T('heads', 0, 'p0404'), tls = T('tails', 0, 'p0404'), eith = T('either', 0, 'p0404'), ordr = T('order', 0, 'p0404'), cost = T('cost', 0, 'p0404'), tenth = T('tenth'), mon = T('money', 0, 'p0404');
  go('tilt', 'clipOut', oneH - .45, oneH + .35, 0, 1, 'linear'); go('tilt', 'upH', oneH - .3, oneH + .05, 1, 0);
  go('tilt', 'multH', hds - .25, hds + .3, 0, 1, 'linear'); go('tilt', 'multT', tls - .25, tls + .3, 0, 1, 'linear');
  go('tilt', 'pair', tls + .05, eith + .1, 0, 1, 'linear'); go('tilt', 'swap', eith + .05, ordr + .35, 0, 1, 'linear'); go('tilt', 'tenth', cost - .15, mon + .35, 0, 1, 'linear');
  X.beat(oneH, ['tilt'], 'one heads and one tails, either order: × 1.5 × 0.6 = × 0.9, a tenth of the money gone');
  k('camera', 'view', oneH - .45, [758, 514, 1.052]); k('camera', 'view', oneH + .45, [800, 492, 1.1], 'eio'); k('camera', 'view', cost, [800, 498, 1.11], 'linear'); k('camera', 'view', mon + .3, [800, 500, 1.115], 'linear');
  // one player, ten flips
  const now = T('now', 0, 'p0405'), thr = T('through', 0, 'p0405'), fh = T('five', 0, 'p0405'), jum = T('jumbled'), order = T('order', 0, 'p0405'), pair = T('pair', 0, 'p0405'), off = T('off', 0, 'p0405'), fp = T('five', 2, 'p0405'), each = T('each', 0, 'p0405'), nt = T('nine', 0, 'p0405'), theirD = T('dollar', 0, 'p0405'), c59 = T('fifty-nine');
  k('flips', 'in', 0, 0); k('flips', 'in', now - .6, 1); k('flips', 'ten', 0, 1); k('flips', 'at.x', 0, 2700); go('tilt', 'at.x', now - .5, now + .65, 800, -1100, 'eio'); go('flips', 'at.x', now - .5, now + .65, 2700, 800, 'eio'); go('tilt', 'in', now + .65, now + .7, 1, 0);
  k('flips', 'step', 0, 0); k('flips', 'step', thr - .1, 0); k('flips', 'step', jum + .6, 10, 'linear');
  k('flips', 'pairs', 0, 0); k('flips', 'pairs', pair - .3, 0); k('flips', 'pairs', fp + .1, 2.8, 'linear'); k('flips', 'pairs', nt + .4, 5.2, 'linear'); k('flips', 'result', 0, 0); k('flips', 'result', nt - .2, 0); k('flips', 'result', c59 + .3, 6, 'linear');
  X.beat(now, ['flips'], 'five heads and five tails are five pairs of × 0.9: fifty-nine cents');
  k('camera', 'view', now - .5, [800, 500, 1.115]); k('camera', 'view', now + .65, [800, 450, 1.0], 'eio'); k('camera', 'view', order, [804, 450, 1.02], 'linear'); k('camera', 'view', off + .3, [800, 500, 1.06], 'eio'); k('camera', 'view', each, [800, 500, 1.06]); k('camera', 'view', theirD, [800, 446, 1.0], 'eio');
  // a hundred
  const fair = T('fair'), deal = T('dealing'), typ = T('typical'), coll = T('collecting'), prs = T('pairs', 0, 'p0406'), hun = T('hundred', 0, 'p0406'), fifty = T('fifty', 0, 'p0406'), and2 = T('and', 0, 'p0406'), hunD = T('hundred', 1, 'p0406'), avg2 = T('averages'), becomes = T('becomes'), c52 = T('fifty-two');
  go('flips', 'ten', fair - .35, fair + .75, 1, 0, 'linear'); go('flips', 'hundred', fair - .35, fair + .75, 0, 1, 'linear');
  k('flips', 'walk', 0, 0); k('flips', 'walk', deal - .4, 0); k('flips', 'walk', coll, .42, 'linear'); k('flips', 'walk', fifty + .5, 1, 'linear');
  k('flips', 'count', 0, 0); k('flips', 'count', typ - .1, .02); k('flips', 'count', typ - .2, 0); k('flips', 'count', coll, .42, 'linear'); k('flips', 'count', fifty + .4, 1, 'linear'); go('flips', 'eq', fifty + .3, and2, 0, 1, 'linear'); go('flips', 'avg', hunD + .2, avg2 + .6, 0, 1, 'linear'); go('flips', 'slip', becomes - .1, c52 + .4, 0, 1, 'linear');
  X.beat(fair, ['flips'], 'a hundred flips are fifty pairs: $100 becomes $0.52 while the average climbs off the sheet');
  k('camera', 'view', fair - .3, [800, 446, 1.0]); k('camera', 'view', hunD, [806, 448, 1.02], 'linear'); k('camera', 'view', avg2 - .2, [760, 440, 1.06], 'eio'); k('camera', 'view', becomes - .3, [764, 440, 1.06], 'linear'); k('camera', 'view', c52 + .2, [846, 490, 1.08], 'eio'); k('camera', 'view', L, [850, 491, 1.1], 'linear');
  X.lightFrom(1250, 500, 900);
  X.light(.2, 800, 440, 1080, .9); X.light(heads - .2, 560, 450, 920); X.light(tails - .2, 1040, 450, 920); X.light(avg - .3, 800, 300, 980); X.light(year - .3, 1000, 620, 960); X.light(two2 - .3, 600, 620, 960); X.light(oneH - .2, 800, 560, 1040); X.light(cost - .2, 800, 760, 920); X.light(now - .3, 800, 450, 1100); X.light(pair - .3, 800, 640, 960); X.light(fair - .2, 800, 450, 1100); X.light(avg2 - .4, 520, 380, 940); X.light(becomes - .4, 1080, 560, 880);
  return { key: 'the-tilted-coin@collage', graph: X.done('Ep 2 SC 04 staged by hand after the creator\'s keyframes (scripts/sff3d/ep2/takes/04-the-tilted-coin.mjs).') };
}
