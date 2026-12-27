// Episode 1 in Ledger · SC 08 the-blind-spot: the fact sheet's volatility divided by 16; what that ruler is good for;
// what it cannot hold (October 1987, far off the ruler); the row to read it against; the next episode; thanks.
import { scene } from './_ep.mjs';
export function build() {
  const { T, S, k, go, N, show, hide, ramp, pulse, done, beat, L } = scene('the-blind-spot');
  const s2 = S('p0702'), s3 = S('p0703'), s6 = S('p0706'), s5 = S('p0705'), s8 = S('p0708');
  const ROWS = [['Volatility', 'cobalt', '15.8%', 'none'], ['Average return', 'ink', '9.4%', 'none'], ['Compound return', 'ink', '8.2%', 'none'], ['Beta', 'ink', '0.92', 'none'], ['Sharpe ratio', 'ink', '0.54', 'none'], ['Max drawdown', 'crimson', '−34.2%', 'none'], ['Value at risk', 'crimson', '−2.3%', 'none']];
  // ── A · the number, divided (0 – 18 s) ──
  N('sheet', 'table', 'The fund’s fact sheet; volatility picked, later the worst drop.', { x: 480, y: 470 }, { rows: ROWS, w: 820, rowH: 84, size: 40, title: 'Global Equity Fund · fact sheet', pick: 0 }, { means: 'the fact sheet’s volatility' });
  N('div', 'bignum', 'What to do with it.', { x: 1250, y: 180 }, { text: '÷ 16', size: 120, tone: 'cobalt' }, { means: 'divide by sixteen' });
  N('day', 'bignum', 'What comes out.', { x: 1250, y: 330 }, { text: '≈ 1% a day', size: 86, tone: 'ink' }, { means: 'about 1% on an ordinary day' });
  N('tues', 'linechart', 'Ordinary days, staying inside the band.', { x: 1250, y: 620 }, { kind: 'calm', n: 60, w: 560, h: 190, rules: 0, axis: 'no', tone: 'slate', dot: 'yes', lw: 5 });
  N('up1', 'level', 'One percent up.', { x: 1250, y: 520 }, { w: 600, text: '+1%', tone: 'cobalt' });
  N('dn1', 'level', 'One percent down.', { x: 1250, y: 720 }, { w: 600, text: '', tone: 'cobalt' });
  N('dnName', 'label', 'Its name.', { x: 950, y: 748 }, { text: '−1%', size: 22, tone: 'cobalt' });
  show('sheet', .1, .6); k('sheet', 'rows', 0, 0); k('sheet', 'rows', 1.5, 7, 'linear'); ramp('sheet', 'pick', T('volatility') - .3, T('volatility') + .6);
  k('sheet', 'at.x', 0, 800); k('sheet', 'at.x', T('divide') - 1.1, 800); k('sheet', 'at.x', T('divide') - .3, 480, 'eio');
  show('div', T('divide') - .3, .6); show('day', T('roughly') - .2, .6);
  show('up1', T('ruler') - .3, .7); show('dn1', T('ruler') - .1, .7); show('dnName', T('ruler') + .2, .5); show('tues', T('bumpy') - .5, .4); ramp('tues', 'draw', T('bumpy') - .4, T('feel') + .2, 0, 1, 'linear');
  beat(0, ['sheet'], 'the fact sheet’s volatility: 15.8% a year');
  beat(T('divide') - .3, ['div', 'day'], 'divide by sixteen: about 1% on an ordinary day');
  beat(s2.t, ['tues', 'up1', 'dn1'], 'a useful ruler for an ordinary day');
  // ── B · what it cannot hold (18 – 29 s) ──
  hide(['sheet', 'div', 'day', 'tues', 'up1', 'dn1', 'dnName'], s3.t - .35);
  N('ruler', 'ruler', 'The sigma ruler: the coin’s bell at its near end, October 1987 far beyond it.', { x: 800, y: 620 }, { w: 1360, bellH: 190, marks: [[1, 'an ordinary day', 'cobalt', 250], [24.6, 'Oct 1987', 'crimson', 330]] }, { means: 'the coin model has no October 1987 inside it' });
  N('coin', 'coin', 'The coin model, baked into the number.', { x: 330, y: 200 }, { glyph: 'H', back: 'T', r: 84 }, { means: 'the coin model' });
  N('inside', 'label', 'What is baked in.', { x: 440, y: 200 }, { text: 'inside the number: the coin model', size: 30, weight: 500 });
  show('ruler', s3.t, .7); k('ruler', 'marks', 0, 0); k('ruler', 'marks', s3.t + .5, 0); k('ruler', 'marks', s3.t + 1.1, 1, 'eout');
  ramp('ruler', 'reach', T('worst') - .3, T('worst') + 1.6);
  show('coin', T('coin') - .5, .4); ramp('coin', 'fall', T('coin') - .5, T('coin'), 0, 1, 'eout'); k('coin', 'flip', 0, 0); k('coin', 'flip', T('coin'), 0); k('coin', 'flip', T('coin') + 1.2, 2, 'eout'); show('inside', T('baked') - .3, .7);
  k('ruler', 'marks', T('october') - .3, 1); k('ruler', 'marks', T('october') + .4, 2, 'eout');
  beat(s3.t, ['ruler'], 'it cannot tell you how bad the worst days get');
  beat(T('coin') - .5, ['coin', 'ruler'], 'the coin model has no October 1987 inside it');
  // ── C · never alone (29 – 43 s) ──
  hide(['ruler', 'coin', 'inside'], s6.t - .35);
  N('sheet2', 'table', 'The fact sheet again; the pick moves from volatility to the worst drop.', { x: 600, y: 470 }, { rows: ROWS, w: 900, rowH: 84, size: 42, title: 'Global Equity Fund · fact sheet', pick: 0 }, { means: 'read volatility against the worst drop' });
  N('hist', 'callout', 'Where that row comes from.', { x: 1330, y: 596 }, { value: 'history', label: 'not a bell curve', tone: 'crimson', size: 64, from: 'right' }, { means: 'that number comes from history' });
  N('storms', 'linechart', 'A calm stretch that turns into a storm.', { x: 800, y: 480 }, { kind: 'calmstorm', n: 90, w: 1320, h: 520, rules: 5, axis: 'no', lw: 6 }, { means: 'calm promises nothing: wild days cluster' });
  show('sheet2', s6.t, .5); k('sheet2', 'pick', 0, 1); k('sheet2', 'row', 0, 0); k('sheet2', 'row', T('worst', 0, 'p0706') - .4, 0); k('sheet2', 'row', T('worst', 0, 'p0706') + .5, 5, 'eio');
  show('hist', T('history') - .4, .6);
  hide(['sheet2', 'hist'], T('remember') - .4);
  show('storms', T('remember') - .1, .5); ramp('storms', 'draw', T('calm') - .3, s5.t - .6, 0, 1, 'linear');
  beat(s6.t, ['sheet2'], 'never read it alone: check it against the worst drop');
  beat(T('remember') - .1, ['storms'], 'calm stretches promise nothing: wild days come in clusters');
  // ── D · next, and thanks (43 – 63 s) ──
  hide('storms', s5.t - .35);
  N('next', 'label', 'What comes next.', { x: 130, y: 110 }, { text: 'Next · episode 2', size: 38, bar: 'cobalt', tone: 'cobalt' });
  N('sumNext', 'equation', 'Episode 2’s sum.', { x: 800, y: 330 }, { text: '$100 +50% −50% = $75', mark: '', size: 104 }, { means: '+50% then −50% does not get you back' });
  N('tax', 'headline', 'Episode 2’s subject.', { x: 800, y: 620 }, { text: 'The hidden tax\non every investment', size: 104, w: 1340, bar: 'crimson' }, { means: 'the tax volatility charges' });
  show('next', s5.t, .6); k('sumNext', 'in', 0, 0); k('sumNext', 'in', T('gaining') - .3, 0); k('sumNext', 'in', T('started') + .2, 1, 'linear');
  show('tax', T('hidden') - .5, 1.0); k('tax', 'bar', 0, 0); ramp('tax', 'bar', T('tax') + .1, T('tax') + .9);
  const th = s8.t;
  hide(['sumNext', 'tax'], th - .4);
  N('thanks', 'headline', 'Thanks.', { x: 500, y: 300 }, { text: 'Thanks for\nwatching', size: 120, w: 760, bar: 'cobalt' });
  N('sub', 'subscribe', 'The subscribe button, pressed; its bell rings.', { x: 345, y: 640 }, {}, { means: 'subscribe' });
  N('card', 'panel', 'Where YouTube’s card for the next video goes.', { x: 1210, y: 450 }, { w: 620, h: 350 });
  show('thanks', th, .9); k('thanks', 'bar', 0, 0); ramp('thanks', 'bar', th + .6, th + 1.3);
  k('next', 'at.x', 0, 130); k('next', 'at.x', th - .3, 130); k('next', 'at.x', th + .5, 900, 'eio'); k('next', 'at.y', 0, 110); k('next', 'at.y', th - .3, 110); k('next', 'at.y', th + .5, 230, 'eio');
  show('card', th + .2, .3); ramp('card', 'draw', th + .2, th + 1.2);
  show('sub', T('subscribe') - .9, .5); ramp('sub', 'press', T('subscribe') + .1, T('subscribe') + .7, 0, 1, 'linear'); ramp('sub', 'ring', T('subscribe') + .7, T('subscribe') + 3.2, 0, 1, 'linear');
  beat(s5.t, ['sumNext', 'tax'], 'next: why +50% and −50% don’t cancel, and volatility’s hidden tax');
  beat(th, ['thanks', 'sub'], 'thanks; subscribe');
  return done('Episode 1 in Ledger: how to read the number, and what comes next.');
}
