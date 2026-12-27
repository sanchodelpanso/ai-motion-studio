// v3.1 SC 04 · coin-pile: the coin model as a Galton board; its ten years pile into the same shape; why (many small pushes, almost
// whatever they are); a market day as a crowd tapping a price; plant "independent" (plans: v3/plans/04-coin-pile.md, made lively in
// v3/lively-plan.md; pilot reviews folded)
import { take } from '../kit.mjs';

export const HALF_LEFT = [-79, 193, .58], HALF_RIGHT = [727, 193, .58], BIG = [80, 67, .9];

const lerp = (a, b, t) => a + (b - a) * t;

export function build() {
  const X = take('coin-pile'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const at = (a) => ({ x: a[0], y: a[1], sc: a[2] }), move = (id, t0, t1, a, b) => ['at.x', 'at.y', 'at.sc'].forEach((ch, i) => go(id, ch, t0, t1, a[i], b[i]));
  X.node({ id: 'camera', type: 'camera', about: 'In close on the board\'s top peg for one flip; back as the board grows to twenty rows; in again to follow one ball down the first rows; the board for the rain; then the whole frame.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s pile at half size on the right, glass tubes of warm-steel balls, its outline; it fades when the bell takes the frame.', means: 'the market\'s ten years', params: { handY: 360, countAt: [1430, 92], outlineCobalt: true, tubes: true }, at: at(HALF_RIGHT) });
  X.node({ id: 'ghost', type: 'histogram', about: 'A dashed warm-stone ghost of the Dow\'s outline, scaled to the coin\'s 0.4% tubes (days per percent), sliding over from the Dow\'s pile onto the coin\'s: the same shape.', means: 'the same shape', params: { outlineOnly: true, vs: .8 }, at: at(HALF_RIGHT) });
  X.node({ id: 'coin', type: 'coindays', about: 'The coin\'s tubes on the Dow\'s own axis at half size on the left, 0.4% apart, under the board, filling with cobalt balls as it drops them; then the bell it comes close to, large at the centre, with MIDDLE and HOW WIDE? as handles that move it.', means: 'the coin\'s ten years', params: { ts: 2, demoY: 530, dropFrom: 300, tubes: true, air: false, labelY: -78, glassH: 387 }, at: at(HALF_LEFT) });
  X.node({ id: 'board', type: 'galton', about: 'The coin model as a Galton board over the coin\'s tubes: twenty rows of brass pegs, each bounce one flip of ±0.2%; the top peg\'s two ways down (50% each); one coin day followed through all twenty with a tag at each bounce and a ONE COIN DAY slip adding its flips; three more; the rain of ten years with a count; then day 0\'s path lit, its flips as one line, thirty paths braiding into the middle, and the lone path where all twenty agree.', means: 'a coin day is twenty pushes added', params: { top: 40, rowH: 17, tallyX: 1318, tallyY: 60, every: 5, countX: 1560, countY: 380, lineY: 972, lineSize: 40 }, at: at(HALF_LEFT) });
  X.node({ id: 'cghost', type: 'coindays', about: 'The coin\'s outline in cobalt, scaled to half-percent tubes, sliding from the coin\'s pile onto the Dow\'s: and it does.', means: 'and it does', params: { tubes: false, air: false, vs: 1.25, outlineOnly: true }, at: at(HALF_LEFT) });
  X.node({ id: 'dowlabel', type: 'note', about: 'THE DOW · 2,528 DAYS over the right pile.', params: { text: 'The Dow · 2,528 days', align: 'center', tone: 'ink', size: 22 }, at: { x: 1191, y: 296 } });
  X.node({ id: 'clt', type: 'note', about: 'CENTRAL LIMIT THEOREM in small caps at the top: the name of why, on screen only (the voice gives the reason).', means: 'the name of why', params: { text: 'Central limit theorem', align: 'center', tone: 'muted', size: 20 }, at: { x: 800, y: 56 } });
  X.node({ id: 'funnel', type: 'funnel', about: 'Three odd shapes of push (flat, lopsided, two-humped) arrowing into the same bell: almost whatever the pushes are.', means: 'almost whatever the pushes are', params: { x: 738, y: 128 }, at: { x: 0, y: 0 } });
  X.node({ id: 'crowd', type: 'crowd', about: 'Over the dimmed coin side, twelve lit figurines, buyers and sellers, under a rail of one day\'s return; one by one they reach up and tap a steel price ball along it, its running total riding on it; it rolls off and drops into its tube in the Dow\'s pile. Then each pushes on its own beat: independent.', means: 'a market day is a total of many pushes', params: { n: 12, x0: 150, x1: 740, y: 812, h: 150, rows: 2, railX0: 170, railX1: 710, railY: 520, railC: 440, railPx: 270, tx: 1209, ty: 342, taps: [.12, -.08, .1, .05, -.11, .07, -.04, .09, -.06, .08, -.05, .13] }, at: { x: 0, y: 0 } });
  X.node({ id: 'indep', type: 'note', about: 'INDEPENDENT in serif over the crowd: the assumption planted.', means: 'hold on to this', params: { serif: 'Independent', align: 'center', vsize: 64, size: 1 }, at: { x: 445, y: 318 } });
  X.node({ id: 'bellname', type: 'note', about: 'NORMAL DISTRIBUTION in small caps at the top: the bell\'s formal name, on screen only.', params: { text: 'Normal distribution', align: 'center', tone: 'muted', size: 20 }, at: { x: 800, y: 76 } });

  // SC 03's end (the coin's axis already drawn on "coin")
  for (const [ch, v] of [['axis', 1], ['titles', 0], ['sides', 0], ['yaxis', 0], ['mu', 1], ['drop', 2678], ['flight', 150], ['ymax', 650]]) k('hist', ch, 0, v);
  k('coin', 'axis', 0, 1); k('coin', 'glass', 0, 0);
  const BOARD = [385, 440, 1.6], PEG = [385, 205, 6];
  // 1: one flip can only land in two places (in close on the top peg)
  // zoom onto the top peg keeping it on screen: its screen place moves to just under the centre as the zoom grows
  const pegF = [385, 193 + .58 * 40], zoomTo = (t0, t1, from, to) => { for (let q = 0; q <= 6; q++) { const u = q / 6, e = u * u * (3 - 2 * u), z = Math.exp(Math.log(from[2]) + (Math.log(to[2]) - Math.log(from[2])) * e), sp = [lerp(from[3][0], to[3][0], e), lerp(from[3][1], to[3][1], e)]; k('camera', 'view', lerp(t0, t1, u), [pegF[0] - (sp[0] - 800) / z, pegF[1] - (sp[1] - 450) / z, z], 'linear'); } };
  k('camera', 'view', 0, [800, 450, 1]); zoomTo(.45, 1.6, [800, 450, 1, [pegF[0], pegF[1]]], [385, 205, 6, [800, 450 + (pegF[1] - 205) * 6]]);
  for (const id of ['coin', 'board']) k(id, 'ymax', 0, 33);
  go('board', 'in', .05, .45, 0, 1); k('board', 'rows', 0, 1);
  k('board', 'f0', T('flip', 0, 'p0401'), 0); k('board', 'f0', T('lands') + .1, 1, 'ein');
  go('board', 'two', T('two', 0, 'p0401') - .3, T('bins', 0, 'p0401') + .3, 0, 1);
  X.beat(S('p0401').t, ['board'], 'one flip can only land in two places');
  // 2: twenty flips, each ±0.2%, added up: the board grows; one ball followed down, then the whole board
  const so = T('so', 0, 'p0401'), tw = T('twenty', 0, 'p0401'), ad = T('sum', 0, 'p0401'), f0a = tw + .3, f0b = ad + .1, rowT = r => f0a + r * (f0b - f0a) / 20;
  go('board', 'two', so - .1, so + .4, 1, 0);
  zoomTo(so, tw, [385, 205, 6, [800, 450 + (pegF[1] - 205) * 6]], [385, 440, 1.6, [800, 450 + (pegF[1] - 440) * 1.6]]);
  k('board', 'rows', so + .2, 1); k('board', 'rows', tw, 20, 'linear'); go('coin', 'glass', so + .4, tw + .3, 0, 1);
  k('camera', 'view', f0a, BOARD); k('camera', 'view', rowT(1), [385, 232, 4], 'eio'); k('camera', 'view', rowT(6), [385, 268, 4], 'linear'); k('camera', 'view', rowT(10), BOARD, 'eio');
  go('board', 'tally', rowT(8), rowT(10), 0, 1);
  k('board', 'f0', f0a, 1); k('board', 'f0', f0b, 21, 'linear'); k('board', 'f0', f0b + .4, 22, 'ein');
  k('coin', 'drop', f0b + .35, 0); k('coin', 'drop', f0b + .4, 1);
  X.beat(tw, ['board'], 'twenty flips, each nudging the price ±0.2%, added up: one coin day');
  // 3: ten years of coin days: three more, one after another; then the rain, counted
  const tn = T('ten', 0, 'p0402'), rainEnd = S('p0404').t - .2;
  [[tn - .1, 1], [tn + .7, 2], [tn + 1.5, 3]].forEach(([t0, j]) => { k('board', 'f' + j, t0, 0); k('board', 'f' + j, t0 + 1.05, 21, 'linear'); k('board', 'f' + j, t0 + 1.2, 22, 'ein'); k('coin', 'drop', t0 + 1.15, j); k('coin', 'drop', t0 + 1.2, j + 1); });
  const rs = tn + 2.7, R = (2528 + 380 - 4) / (rainEnd - rs);
  go('board', 'tally', rs - .3, rs + .1, 1, 0);
  k('board', 'rain', rs, 4); k('board', 'rain', rainEnd, 2528 + 380, 'linear');
  k('coin', 'drop', rs + 380 / R, 4); k('coin', 'drop', rainEnd, 2528, 'linear');
  for (const id of ['coin', 'board']) { k(id, 'ymax', rs - .1, 33); k(id, 'ymax', rs + .7, 650, 'eio'); }
  k('camera', 'view', rs - .1, BOARD); k('camera', 'view', rs + .7, [385, 452, 1.45], 'eio');
  go('board', 'count', rs - .2, rs + .3, 0, 1);
  X.beat(S('p0402').t, ['board', 'coin'], 'ten years of coin days fall through the board');
  // 4: the same shape: both piles in the frame, the Dow's outline sliding onto the coin's
  const sm = T('same', 0, 'p0404'), sh = T('shape', 0, 'p0404'), wy = T('why');
  k('camera', 'view', sm - .5, [385, 452, 1.45]); k('camera', 'view', sm + .7, [800, 450, 1], 'eio');
  go('board', 'count', sm - .3, sm + .2, 1, 0);
  go('dowlabel', 'in', sm - .2, sm + .3, 0, 1); go('coin', 'label', sm - .2, sm + .3, 0, 1); go('board', 'hopper', sm - .3, sm + .3, 1, .35);
  go('coin', 'outline', sh - .1, sh + .7, 0, 1); go('hist', 'outline', sh - .1, sh + .7, 0, 1);
  go('ghost', 'outline', sm - .1, sm + .3, 0, 1); go('ghost', 'at.x', sm + .1, wy, HALF_RIGHT[0], HALF_LEFT[0], 'eio'); go('ghost', 'outline', T('each', 0, 'p0405') + .2, T('each', 0, 'p0405') + .7, 1, 0);
  X.beat(S('p0404').t, ['coin', 'hist'], 'the same shape. why?');
  // 5: each day a total of many small pushes; added up enough they braid into the middle; almost whatever the pushes are
  const ec = T('each', 0, 'p0405'), ps = T('pushes', 0, 'p0405'), au = T('add', 0, 'p0405'), cl = T('converge', 0, 'p0405'), al = T('almost', 0, 'p0405'), fi = T('if', 0, 'p0406');
  go('clt', 'in', ec - .1, ec + .4, 0, 1);
  k('board', 'path', ec - .1, 0); k('board', 'path', ps + .2, 1, 'linear'); go('board', 'line', ps - .2, ps + .4, 0, 1);
  go('board', 'braid', au - .1, cl - .3, 0, 1, 'linear');
  go('board', 'lone', cl - .2, al - .1, 0, 1, 'linear');
  go('funnel', 'in', al - .2, al + .4, 0, 1); go('funnel', 'arrows', al + .2, al + .8, 0, 1); go('funnel', 'bell', al + .7, al + 1.2, 0, 1);
  X.beat(S('p0405').t, ['board', 'funnel'], 'many small pushes, added, come out close to this shape, almost whatever the pushes are');
  // 6: a market day is such a total: a crowd taps a price ball along one day's rail; it drops into the Dow's pile; and it does
  const th = T('thousands'), ex = T('its', 0, 'p0406'), sa = T('same', 0, 'p0406'), dz = T('does');
  for (const [id, ch] of [['clt', 'in'], ['funnel', 'in'], ['board', 'line'], ['board', 'path'], ['board', 'braid'], ['board', 'lone']]) go(id, ch, fi - .1, fi + .4, 1, 0);
  for (const id of ['coin', 'board']) go(id, 'at.a', fi, fi + .6, 1, .12);
  go('crowd', 'in', fi + .1, fi + .9, 0, 1); go('crowd', 'railIn', fi + .8, fi + 1.4, 0, 1); go('crowd', 'ball', th - .3, th + .1, 0, 1);
  k('crowd', 'taps', th, 0); k('crowd', 'taps', ex - .2, 12, 'linear');
  go('crowd', 'roll', ex - .1, ex + .9, 0, 1); go('crowd', 'drop', ex + .9, ex + 1.2, 0, 1, 'linear'); go('crowd', 'ball', ex + 1.25, ex + 1.5, 1, 0);
  k('cghost', 'drop', 0, 2528); go('cghost', 'outline', sa - .4, sa, 0, 1); go('cghost', 'at.x', sa - .2, dz, HALF_LEFT[0], HALF_RIGHT[0], 'eio'); go('cghost', 'outline', dz + 1.0, dz + 1.4, 1, 0);
  X.beat(S('p0406').t, ['crowd', 'hist'], 'a market day: thousands of buyers and sellers each nudging the price');
  // 7: plant: independent; each pushes on its own beat
  const hd = T('hold'), ind = T('independence', 0, 'p0407'), dd = E('matter', 0, 'p0407');   // INDEPENDENT stays through "that condition is going to matter"
  go('crowd', 'indep', hd, hd + .3, 0, 1); go('crowd', 'ball2', hd - .1, hd + .4, 0, 1); go('crowd', 'railIn', hd - .1, hd + .4, 0, 1); k('crowd', 'time', hd, 0); k('crowd', 'time', dd + .5, dd + .5 - hd, 'linear');
  for (const id of ['coin', 'board']) go(id, 'at.a', hd - .2, hd + .4, .12, 0);
  go('indep', 'in', ind - .2, ind + .4, 0, 1);
  go('crowd', 'in', dd - .1, dd + .5, 1, 0); go('indep', 'in', dd - .2, dd + .3, 1, 0);
  X.beat(S('p0407').t, ['indep', 'crowd'], 'the pushes are independent: none knows what the others did');
  // 8: the bell curve, large at the centre, and its two numbers as handles that move it
  const bl = T('bell', 0, 'p0408'), mi = T('center', 0, 'p0408') - .25, wi = T('spread', 0, 'p0408') - .3, q = Math.min(1, (L - .1 - wi) / .95);   // the last handle's move ends inside the scene
  go('board', 'in', bl - .8, bl - .3, 1, 0); go('coin', 'at.a', S('p0408').t - .2, S('p0408').t + .4, 0, 1); go('coin', 'glass', bl - .2, bl + .6, 1, .25);
  k('camera', 'view', bl + .9, [800, 450, 1]); k('camera', 'view', L, [800, 450, 1]);
  go('coin', 'outline', bl - .3, bl + .2, 1, 0); go('coin', 'label', bl - .3, bl + .1, 1, 0);
  for (const id of ['hist', 'dowlabel']) go(id, 'at.a', bl - .3, bl + .4, 1, 0);
  move('coin', bl - .2, bl + .9, HALF_LEFT, BIG);
  go('coin', 'bell', bl - .2, bl + 1.0, 0, 1, 'eio'); go('bellname', 'in', bl, bl + .5, 0, 1);
  go('coin', 'mid', mi - .1, mi + .5, 0, 1); k('coin', 'shift', mi, 0); k('coin', 'shift', mi + .45, 1, 'eio'); k('coin', 'shift', mi + .95, 0, 'eio');
  go('coin', 'wide', wi - .1, wi + .5, 0, 1); k('coin', 'squeeze', wi, 1); k('coin', 'squeeze', wi + .3 * q, .65, 'eio'); k('coin', 'squeeze', wi + .65 * q, 1.35, 'eio'); k('coin', 'squeeze', wi + .95 * q, 1, 'eio');
  X.beat(S('p0408').t, ['coin', 'bellname'], 'the bell curve: a center and a spread, two handles');
  return { key: 'coin-pile@sff', graph: X.done('v3.1 SC 04 staged by hand from v3/plans/04-coin-pile.md made lively (v3/lively-plan.md), pilot reviews folded: the coin model as a Galton board, a market day as a crowd (scripts/sff1/takes/v3-04-coin-pile.mjs).') };
}
