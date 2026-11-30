// v3 SC 09 · fat-tails: the pile warned us; the assumption that broke; wild days in bunches; nine more falls (plan docs/statistics-for-finance/ep1/v3/plans/09-fat-tails.md; review folded: v3/plan-review.md)
import { take } from '../kit.mjs';
import { RULER } from './v3-08-off-the-ruler.mjs';

export function build() {
  const X = take('fat-tails'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const move = (id, t0, t1, a, b) => ['at.x', 'at.y', 'at.sc'].forEach((ch, i) => go(id, ch, t0, t1, a[i], b[i]));
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the ground, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'ground', type: 'ground', about: 'Obsidian dissolving back to sunlit alabaster on "warning".', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'axis', type: 'crashaxis', about: 'SC 08\'s long ruler, pin and verdict, leaving.', params: { zero: 1210, px: 39.9, base: 700, under: true, sigText: 'more than 24σ  (24.6σ)' }, at: { x: 0, y: 0 } });
  X.node({ id: 'worst', type: 'barslip', about: 'SC 08\'s worst-days slip, leaving.', params: { title: "The Dow's worst days, 1987 to today", w: 760, max: 24, rows: [['19 Oct 1987', -22.61, '−22.6%'], ['16 Mar 2020', -12.93, '−12.9%'], ['12 Mar 2020', -9.99, '−10.0%']] }, at: { x: 800, y: 290 } });
  X.node({ id: 'dowl', type: 'note', about: 'SC 08\'s THE DOW\'S 2,528 DAYS over the small pile, leaving.', params: { text: "The Dow's 2,528 days", align: 'center', tone: 'muted', size: 18 }, at: { x: 1210, y: 482, a: .25 } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s pile, back to full size; it ghosts and leaves for the pushes.', means: 'the ordinary decade', params: { handY: 360, countAt: [1430, 92], tubes: true }, at: { x: RULER[0], y: RULER[1], sc: RULER[2], a: .25 } });
  X.node({ id: 'bell', type: 'bell', about: 'The bell over the pile.', means: 'the model', at: { x: RULER[0], y: RULER[1], sc: RULER[2], a: .25 } });
  X.node({ id: 'tails', type: 'tails', about: 'One claim at a time: the middle\'s excess over the bell hatched warm stone (MORE QUIET DAYS), the shoulders\' shortfall hatched cobalt (FEWER IN BETWEEN), both tails beyond ±3σ hatched crimson; FAT TAILS.', means: 'the pile was warning us', params: { midStone: true, fatH: 150, t3only: true }, at: { x: 0, y: 0 } });
  X.node({ id: 'counts', type: 'note', about: 'WITHIN ±1σ: THE MARKET 1,846 · THE BELL 1,726 under the pile.', params: { value: '1,846 market · 1,726 bell', text: 'Days within ±1 sigma', align: 'left', tone: 'ink', size: 16, vsize: 30 }, at: { x: 915, y: 392 } });
  X.node({ id: 'chain', type: 'chain', about: 'Our reasoning as four slips: THE PUSHES ARE INDEPENDENT → THEY ADD UP → A BELL → σ = 0.92%; the arithmetic ticks in cobalt, the assumption turns crimson.', means: 'where the reasoning went wrong', at: { x: 0, y: 0 } });
  X.node({ id: 'indep', type: 'note', about: 'INDEPENDENT, the assumption from SC 04, lifted out of the chain; struck through when the pushes stop being independent.', means: 'the assumption that broke', params: { serif: 'Independent', align: 'center', vsize: 90, size: 1 }, at: { x: 270, y: 384, sc: .3 } });
  X.node({ id: 'coin', type: 'coin', about: 'A coin dropped onto the page and tossed three times, each face it lands on left behind as a chip (H T T), then a blank chip: NO MEMORY.', means: 'no memory', params: { seq: 'HTT' }, at: { x: 800, y: 372, sc: 1.42 } });
  X.node({ id: 'board', type: 'tipboard', about: 'The Galton board on its card at the right, the pile of ordinary days in its bins, every nail with a paddle swinging left or right on its own clock; three balls zigzag down into the middle. Then row after row the paddles lock to the left and turn crimson, each as the one above; one crimson ball bounces down the left nails, leaves the card and rolls out across the bare page to −22.6% past the break in the ruler: 19 OCT 1987.', means: 'the pushes stop being independent: every nail sends the ball the same way', params: { tag: '19 Oct 1987' }, at: { x: 800, y: 450 } });
  X.node({ id: 'herdnote', type: 'note', about: 'SELLING BECAUSE OTHERS SELL, in crimson caps under INDEPENDENT at the left.', means: 'why the nails copy', params: { text: 'Selling because others sell', align: 'left', tone: 'crimson', size: 24 }, at: { x: 84, y: 336 } });
  X.node({ id: 'wild', type: 'rollsig', about: 'The Dow\'s ten years of daily returns and, under it, how wild the last 60 days were: calm 0.51%, wild 1.67%, against one fixed σ = 0.92%.', means: 'wild days come in bunches', params: { caption: 'How wild the last 60 days were', bandY: 300, sigY: 740, sh: 300, fixX: 1020 }, at: { x: 0, y: 0 } });
  X.node({ id: 'falls', type: 'falls', about: 'The Dow\'s one-day falls of 7% or more on one scale: 19 Oct 1987 −22.6% heading the slip; the bell\'s 7% as a dashed bar, 7% = 7.65σ, then the dashed line all nine dated bars since that Monday cross; at the right THE BELL: ONCE IN 1,500,000,000 YEARS over THE DOW SINCE THAT MONDAY: 9.', means: 'nine more', params: { crash: true }, at: { x: 0, y: 0 } });

  // SC 08's end
  for (const [ch, v] of [['axis', 1], ['sticks', 1], ['pin', 1], ['fig', 1], ['sig', 1], ['verdict', 1], ['word', 0], ['dim', 1]]) k('axis', ch, 0, v);
  k('worst', 'in', 0, 1); k('worst', 'grow', 0, 3); k('dowl', 'in', 0, 1);
  for (const [ch, v] of [['axis', 0], ['titles', 0], ['sides', 0], ['yaxis', 0], ['mu', 1], ['drop', 2678], ['flight', 150], ['ymax', 650], ['k', 1]]) k('hist', ch, 0, v);
  k('bell', 'draw', 0, 1); k('bell', 'k', 0, 1); k('ground', 'dark', 0, 1);
  // 1: the model is broken; the pile was warning us
  const fk = T('freak');
  go('axis', 'out', fk - .6, fk - .2, 0, 1); go('worst', 'in', fk - .6, fk - .25, 1, 0); go('dowl', 'at.a', fk - .6, fk - .25, .25, 0); go('bell', 'at.a', fk - .6, fk - .25, .25, 0);
  const g0 = fk - .2, g1 = T('pile', 0, 'p0901') + .3, br = fk - .4;
  for (const [id, ch] of [['ground', 'dark'], ['hist', 'k'], ['bell', 'k']]) go(id, ch, g0, g0 + 1.1, 1, 0);
  move('hist', g0, g1, RULER, [0, 0, 1]); go('hist', 'at.a', g0, g0 + 1, .25, 1); go('hist', 'axis', g1 - .6, g1, 0, 1);
  [['at.x', RULER[0], 0], ['at.y', RULER[1], 0], ['at.sc', RULER[2], 1]].forEach(([ch, a0, v]) => { k('bell', ch, 0, a0); k('bell', ch, br + .45, a0); k('bell', ch, br + .5, v); });
  const lk = T('look', 0, 'p0902');
  k('bell', 'draw', br + .5, 0); k('bell', 'draw', lk - .1, 0); k('bell', 'draw', T('closely') + .7, 1, 'eio'); k('bell', 'at.a', lk - .15, 0); k('bell', 'at.a', lk - .1, 1);
  X.beat(S('p0901').t, ['hist', 'bell'], 'the model is broken; the pile was warning us all along');
  // 2: one claim at a time: taller, thinner, fatter
  const tl = T('taller'), qu = T('quiet'), th = T('thinner'), ft = T('fatter'), md = T('middle', 0, 'p0902');
  go('tails', 'mid', md - .1, md + .7, 0, 1); go('tails', 'midTag', qu - .1, qu + .4, 0, 1); go('counts', 'in', qu + .2, qu + .7, 0, 1);
  go('tails', 'mid', th - .2, th + .3, 1, .3); go('tails', 'midTag', th - .2, th + .2, 1, 0);
  go('tails', 'shoulder', th - .1, th + .6, 0, 1); go('tails', 'shTag', th, th + .4, 0, 1);
  go('tails', 'shTag', ft - .2, ft + .2, 1, 0); go('counts', 'in', ft - .2, ft + .2, 1, 0);
  go('tails', 'fat', ft - .1, ft + .5, 0, 1);
  go('tails', 'dots', ft - .1, ft + 1.1, 0, 1, 'linear');
  go('tails', 'crim', T('violent') - .3, T('violent') + .5, 0, 1, 'linear');
  X.beat(S('p0902').t, ['tails', 'hist'], 'the middle taller, the shoulders thinner, the edges fatter');
  // 3: fat tails
  go('tails', 'fatName', T('fat') - .1, T('fat') + .4, 0, 1);
  X.beat(S('p0903').t, ['tails'], 'fat tails');
  // 4: the assumption: independent
  const wr = T('wrong'), as = T('assumption'), ind = T('independent', 0, 'p0904');
  go('tails', 'out', wr, wr + .8, 0, 1);
  for (const id of ['hist', 'bell']) { go(id, 'at.a', wr + .1, wr + 1.3, 1, .2); go(id, 'at.a', ind - .3, ind + .2, .2, 0); }
  const rs = T('reasoning'), ar = T('arithmetic');
  k('chain', 'in', rs - .1, 0); k('chain', 'in', wr + .6, 4, 'linear');
  k('chain', 'tick', ar - .1, 0); k('chain', 'tick', ar + .9, 3, 'linear');
  go('chain', 'bad', as - .1, as + .4, 0, 1); go('chain', 'out', ind - .15, ind + .3, 0, 1);
  k('indep', 'in', 0, 0); go('indep', 'in', ind - .25, ind, 0, 1);
  for (const [ch, a, b] of [['at.x', 270, 800], ['at.y', 384, 300], ['at.sc', .3, 1]]) { k('indep', ch, 0, a); go('indep', ch, ind - .1, ind + .5, a, b, 'eio'); }
  X.beat(S('p0904').t, ['indep'], 'where did our reasoning go wrong? in one assumption: independent');
  // 5: a coin never knows; people do; on some days people sell because others are selling
  const cn = T('coin', 0, 'p0905'), pp = T('people', 0, 'p0905'), se = T('sell', 0, 'p0905');
  for (const [ch, a, b] of [['at.sc', 1, .55], ['at.y', 300, 80]]) go('indep', ch, cn - .6, cn - .1, a, b);
  const lf = T('last', 0, 'p0905'), fl = T('flip', 0, 'p0905');
  // three tosses of .42 s, each landed face left as a chip; the blank chip on "last flip", NO MEMORY held before the board
  go('coin', 'in', cn - .3, cn, 0, 1); k('coin', 'flips', cn + .02, 0); k('coin', 'flips', cn + 1.28, 3, 'linear');
  go('coin', 'ask', lf + .12, lf + .42, 0, 1); go('coin', 'mem', lf + .25, lf + .55, 0, 1);
  go('coin', 'at.a', pp - .3, pp + .05, 1, 0);
  // the board comes in on "People do": three balls, each nail its own coin; INDEPENDENT moves to the left third
  go('board', 'in', pp - .15, pp + .3, 0, 1); k('board', 'time', pp, 0); k('board', 'time', L, L - pp, 'linear');
  for (const [ch, a, b] of [['at.x', 800, 262], ['at.y', 80, 250], ['at.sc', .55, .62]]) go('indep', ch, pp - .55, pp - .05, a, b, 'eio');
  // "because other people are selling": the paddles begin to copy the one above, row after row
  const bc = T('because'), sp = T('stop', 0, 'p0906'), ln = T('line', 0, 'p0906'), cr = T('crash');
  go('herdnote', 'in', bc - .1, bc + .4, 0, 1);
  k('board', 'herd', bc - .25, 0); k('board', 'herd', sp, 1, 'linear');
  X.beat(S('p0905').t, ['coin', 'board'], 'a coin never knows what the last flip did; people do');
  // 6: they stop being independent; they line up: the ball goes down the left nails, off the board, a ripple becomes a crash
  go('indep', 'strike', sp - .1, sp + .5, 0, 1);
  // the ball is let go on "they", leaves the card on "a day", and stops on "crash" (run .9 is the landing)
  const th0 = T('they', 0, 'p0906') - .15; k('board', 'run', th0, 0); k('board', 'run', th0 + (cr - th0) / .9, 1, 'linear');
  X.beat(S('p0906').t, ['board'], 'they line up: a ripple becomes a crash');
  // 7: wild days come in bunches
  const bu = T('bunches'), hf = T('half'), fx = T('fixed');
  const an7 = S('p0907').t;
  go('board', 'in', an7 - .1, an7 + .45, 1, 0); go('indep', 'in', an7 - .1, an7 + .45, 1, 0); go('herdnote', 'in', an7 - .1, an7 + .35, 1, 0);
  go('wild', 'in', an7 + .25, an7 + .85, 0, 1);
  const sg7 = T('ten', 0, 'p0907');
  k('wild', 'draw', sg7 - .2, 0); k('wild', 'draw', T('between', 0, 'p0907') + .2, 1, 'linear'); go('wild', 'ghost', sg7 - .2, sg7 + .8, 0, 1);
  k('wild', 'ext', hf - .1, 0); k('wild', 'ext', hf + .4, .5); k('wild', 'ext', T('17') - .1, .5); k('wild', 'ext', T('17') + .4, 1);
  go('wild', 'fixed', fx - .2, fx + .6, 0, 1);
  k('wild', 'gap', T('calm') - .1, 0); k('wild', 'gap', T('calm') + .4, .5); k('wild', 'gap', T('storms') - .1, .5); k('wild', 'gap', T('storms') + .4, 1);
  X.beat(S('p0907').t, ['wild'], 'the market\'s own sigma swung from 0.5% to 1.7%: one fixed sigma can\'t hold both');
  // 8: nine more falls since that Monday
  const it = T('it', 0, 'p0908'), ni = T('nineteen', 0, 'p0908'), s7 = T('7', 0, 'p0908'), bn = T('billion'), si = T('since'), nn = T('nine', 0, 'p0908');
  go('wild', 'in', it - .1, it + .4, 1, 0);
  go('falls', 'in', it + .1, it + .6, 0, 1); go('falls', 'crash', ni - .1, E('eighty-seven', 0, 'p0908') + .2, 0, 1);
  const fa = T('fall', 0, 'p0908');
  go('falls', 'seven', fa - .1, s7 + .3, 0, 1); go('falls', 'sig', s7 - .1, s7 + .4, 0, 1);
  go('falls', 'foot', bn - .1, bn + .5, 0, 1);
  go('falls', 'rows', T('years', 0, 'p0908') + .1, nn - .3, 0, 9, 'linear'); go('falls', 'count', nn - .15, nn + .35, 0, 1);
  X.beat(S('p0908').t, ['falls'], 'since that Monday, nine more falls of 7% or more');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 448, 1.012], 'linear');
  return { key: 'fat-tails@sff', graph: X.done('v3 SC 09 staged by hand from v3/plans/09-fat-tails.md with its plan review folded (scripts/sff1/takes/v3-09-fat-tails.mjs).') };
}
