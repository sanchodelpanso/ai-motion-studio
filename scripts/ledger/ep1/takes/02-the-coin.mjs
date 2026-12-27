// Episode 1 in Ledger · SC 02 the-coin: Malkiel's coin chart under a chart reader's glass, the breakout he saw;
// the coin's chart beside the market's; what the coin predicts, set against real history still to come.
import { scene } from './_ep.mjs';
export function build() {
  const { T, S, k, go, N, show, hide, ramp, pulse, done, beat } = scene('the-coin');
  // ── A · the coin's chart and the chart reader (0 – 13 s) ──
  N('box', 'panel', 'The frame of Malkiel’s chart.', { x: 620, y: 440 }, { w: 960, h: 580, name: 'Coin flips', nameTone: 'ink' }, { means: 'a chart made only of coin flips' });
  N('line', 'linechart', 'A coin’s 120 flips as a price: sideways, then a climb.', { x: 620, y: 440 }, { series: 'malkiel', w: 880, h: 480, rules: 5, tone: 'ink', dot: 'yes', lw: 6 });
  N('coin', 'coin', 'The coin that makes the chart, flipping as the line grows.', { x: 1350, y: 330 }, { glyph: 'H', back: 'T', r: 96 });
  N('glass', 'magnifier', 'The chart reader’s glass, over the climb.', { x: 880, y: 330 }, { r: 150, handle: 140 }, { means: 'a professional chart reader looks' });
  N('res', 'level', 'The line he drew along the range’s top.', { x: 560, y: 372 }, { w: 760, text: 'Resistance', tone: 'cobalt' });
  N('buy', 'callout', 'What he saw, and what he wanted to do.', { x: 1340, y: 680 }, { value: 'BUY', label: 'Bullish breakout', tone: 'cobalt', size: 70, from: 'right' }, { means: 'he saw a bullish breakout in coin flips' });
  const pro = T('professional'), spot = T('spotted'), buy = T('buy'), s5 = S('p0205'), s6 = S('p0206');
  show('box', 0, .3); ramp('box', 'draw', 0, .9); ramp('box', 'name', .3, .9);
  show('line', .1, .6); ramp('line', 'draw', .4, pro - .3, 0, 1, 'linear');
  show('coin', .2, .4); ramp('coin', 'fall', .2, .7, 0, 1, 'eout'); k('coin', 'flip', 0, 0); k('coin', 'flip', .7, 0); k('coin', 'flip', pro - .3, 9, 'linear');
  // the page seen from the desk's edge while the coin turns in the air, then straight down for the chart reader
  k('camera', 'view', 0, [820, 500, .9, 58, -9]); k('camera', 'view', pro - 2.6, [810, 480, .94, 64, -5], 'eio'); k('camera', 'view', pro - .3, [800, 450, 1, 90, 0], 'eio');
  show('glass', pro - .2, .7); pulse('glass', spot);
  show('res', spot - .2, .8); show('buy', T('bullish') - .1, .6); pulse('buy', buy, 1.08);
  beat(0, ['line', 'coin'], 'a chart made purely of coin flips');
  beat(pro - .2, ['glass', 'res', 'buy'], 'a chart reader saw a breakout in it and wanted to buy');
  // ── B · beside the real market (13 – 22 s) ──
  const CH = { w: 540, h: 400, rules: 5, lo: 47.6, hi: 60.4, dot: 'no', lw: 5 };
  hide(['box', 'line', 'coin', 'glass', 'res', 'buy'], s5.t - .35);
  N('boxA', 'panel', 'The coin’s hundred flips, from the opening.', { x: 370, y: 440 }, { w: 620, h: 500, name: 'Coin flips', nameTone: 'ink' });
  N('boxB', 'panel', 'The market’s hundred days, from the opening.', { x: 1230, y: 440 }, { w: 620, h: 500, name: 'The real market', nameTone: 'cobalt' });
  N('lineA', 'linechart', 'The coin’s line.', { x: 370, y: 440 }, { ...CH, series: 'coin100', tone: 'ink' });
  N('lineB', 'linechart', 'The market’s line.', { x: 1230, y: 440 }, { ...CH, series: 'dow100', tone: 'cobalt' });
  N('eq', 'bignum', 'Are they the same thing?', { x: 800, y: 400 }, { text: '=', size: 190, tone: 'ink' });
  N('q', 'bignum', 'The question.', { x: 800, y: 590 }, { text: '?', size: 170, tone: 'crimson', font: 'serif' }, { means: 'is a day’s move just a coin toss?' });
  for (const id of ['boxA', 'boxB']) { show(id, s5.t, .3); ramp(id, 'draw', s5.t, s5.t + .8); ramp(id, 'name', s5.t + .5, s5.t + 1.1); }
  for (const id of ['lineA', 'lineB']) { show(id, s5.t + .1, .5); ramp(id, 'draw', s5.t + .3, T('randomness') + 1.2, 0, 1, 'linear'); }
  show('eq', T('looks') - .1, .5); show('q', T('maybe') - .1, .5); pulse('q', T('toss'), 1.1);
  beat(s5.t, ['lineA', 'lineB', 'q'], 'if randomness looks this much like the market, is a day just a coin toss?');
  // ── C · what the coin predicts (22 – 32 s) ──
  hide(['boxA', 'boxB', 'lineA', 'lineB', 'eq', 'q'], s6.t - .35);
  N('pred', 'binom', 'How often a coin’s day lands at each size: its strict prediction.', { x: 420, y: 480 }, { w: 660, h: 540, span: 3.4, count: 'no' }, { means: 'the coin predicts how often each size of day comes' });
  N('predName', 'label', 'Its name.', { x: 100, y: 150 }, { text: 'The coin predicts', size: 34, bar: 'cobalt', tone: 'cobalt' });
  N('rareL', 'arrow', 'A big loss: rare.', { x: 150, y: 600 }, { dir: 'down', tone: 'crimson', len: 100 });
  N('rareR', 'arrow', 'A big gain: rare.', { x: 690, y: 600 }, { dir: 'down', tone: 'crimson', len: 100 });
  N('real', 'panel', 'Real history, still empty.', { x: 1180, y: 480 }, { w: 660, h: 540 });
  N('realName', 'label', 'Its name.', { x: 850, y: 150 }, { text: 'Real history · 2,528 days', size: 34, bar: 'ink' });
  N('realQ', 'bignum', 'Not counted yet.', { x: 1180, y: 480 }, { text: '?', size: 220, tone: 'slate', font: 'serif' });
  const strict = T('strict'), big = T('big'), test = T('test');
  show('predName', s6.t + .2, .6); show('pred', s6.t + .3, .5); ramp('pred', 'grow', s6.t + .4, strict + .6, 0, 1, 'eout');
  // the prediction's bars grow under a low camera; flat again before the rare edges are pointed at
  k('camera', 'view', s6.t - .4, [800, 450, 1]); k('camera', 'view', s6.t + .6, [800, 425, .9, 62, -4], 'eio');
  k('camera', 'view', strict, [800, 425, .92, 66, -2], 'linear'); k('camera', 'view', big - .3, [800, 450, 1], 'eio');
  show('rareL', big - .2, .5); show('rareR', big + .1, .5);
  show('real', s6.t + .5, .3); ramp('real', 'draw', s6.t + .5, s6.t + 1.6); show('realName', test - .2, .6); show('realQ', T('real') - .1, .5);
  beat(s6.t, ['pred'], 'coin flips predict exactly how often big swings should come');
  beat(test - .5, ['real', 'realQ'], 'we can test that against real history');
  return done('Episode 1 in Ledger: the coin’s chart, the chart reader, and the test to come.');
}
