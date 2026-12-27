// Episode 1 in Ledger · SC 05 the-rule-of-16: the fact sheet's yearly figure; days stacked into a square whose side is
// the swing (1, 2, 4, ≈16); the rule run backwards on 15.8%; and its condition.
import { scene } from './_ep.mjs';
export function build() {
  const { T, S, k, go, N, show, hide, ramp, pulse, done, beat } = scene('the-rule-of-16');
  const s2 = S('p0802'), s3 = S('p0808'), s4 = S('p0809'), s5 = S('p0804'), s6 = S('p0807');
  // ── A · a yearly number (0 – 16 s) ──
  const ROWS = [['Volatility', 'cobalt', '15.8%', 'none'], ['Average return', 'ink', '9.4%', 'none'], ['Compound return', 'ink', '8.2%', 'none'], ['Beta', 'ink', '0.92', 'none'], ['Sharpe ratio', 'ink', '0.54', 'none'], ['Max drawdown', 'crimson', '−34.2%', 'none'], ['Value at risk', 'crimson', '−2.3%', 'none']];
  N('sheet', 'table', 'The fund’s fact sheet from the opening; its volatility row picked.', { x: 800, y: 470 }, { rows: ROWS, w: 1040, rowH: 88, size: 46, title: 'Global Equity Fund · fact sheet', pick: 0 }, { means: 'a fact sheet gives a yearly volatility' });
  N('ask', 'equation', 'The question: a year’s figure into a day’s.', { x: 800, y: 450 }, { text: '15.8% A YEAR → ? A DAY', mark: '15.8% A YEAR', size: 88, tone: 'cobalt' }, { means: 'how does a yearly number become a daily swing?' });
  show('sheet', .1, .6); k('sheet', 'rows', 0, 0); k('sheet', 'rows', 1.6, 7, 'linear'); ramp('sheet', 'pick', T('annual') - .3, T('annual') + .6);
  hide('sheet', s2.t - .1); show('ask', T('turn') - .3, 1.6); k('ask', 'mark', 0, 0); ramp('ask', 'mark', T('yearly') - .1, T('yearly') + .6);
  beat(0, ['sheet'], 'a fact sheet shows a yearly volatility, like 15.8%');
  beat(s2.t, ['ask'], 'how do you turn a year’s figure into a day’s?');
  // ── B · the square of days (16 – 43 s) ──
  hide('ask', s3.t - .35);
  N('rootName', 'label', 'The law.', { x: 130, y: 96 }, { text: 'Swings grow with √time', size: 38, bar: 'cobalt' });
  N('sq', 'daysquare', 'Days stacked into a square; the swing is its side.', { x: 470, y: 540 }, { side: 540, size: 150 }, { means: 'the swing grows as the side of a square of days' });
  N('steps', 'table', 'The steps so far.', { x: 1200, y: 540 }, { rows: [['1 day', 'ink', '×1', 'none'], ['4 days', 'ink', '×2', 'none'], ['16 days', 'ink', '×4', 'none'], ['252 days', 'cobalt', '×16', 'none']], w: 560, rowH: 96, size: 42, title: 'The typical swing', figTones: ['cobalt'] });
  N('root', 'equation', 'The year’s root.', { x: 1200, y: 190 }, { text: '√252 ≈ 16', mark: '', size: 100 }, { means: 'a year’s swing is about sixteen days’ worth' });
  const four = T('four', 0, 'p0808'), six = T('sixteen', 0, 'p0808'), yr = T('trading');
  show('rootName', T('root') - .6, .7); show('sq', s3.t + .2, .6); k('sq', 'n', 0, 1);
  k('sq', 'n', four - .1, 1); k('sq', 'n', four + .7, 4, 'eio'); k('sq', 'n', six - .1, 4); k('sq', 'n', six + .9, 16, 'eio'); k('sq', 'n', yr - .1, 16); k('sq', 'n', T('252', 0, 'p0808') + .8, 252, 'eio');
  show('steps', T('side') - .2, .6); k('steps', 'rows', 0, 0); k('steps', 'rows', T('side'), 0); k('steps', 'rows', T('side') + .5, 1, 'eout'); k('steps', 'rows', T('two') - .2, 1); k('steps', 'rows', T('two') + .3, 2, 'eout'); k('steps', 'rows', T('four', 1, 'p0808') - .2, 2); k('steps', 'rows', T('four', 1, 'p0808') + .3, 3, 'eout'); k('steps', 'rows', T('roughly') - .2, 3); k('steps', 'rows', T('roughly') + .4, 4, 'eout');
  show('root', T('sixteen', 0, 'p0809') - .3, .5); pulse('root', T('magic'), 1.06);
  beat(s3.t, ['sq', 'steps'], 'stack days into a square: the swing is its side');
  beat(s4.t, ['root', 'sq'], 'a year’s swing is about 16 times a day’s, not 252 times');
  // ── C · the rule, backwards (43 – 58 s) ──
  hide(['rootName', 'sq', 'steps', 'root'], s5.t - .35);
  N('rule', 'headline', 'The rule’s name.', { x: 800, y: 230 }, { text: 'The Rule of 16', size: 150, w: 1340, bar: 'cobalt' }, { means: 'the Rule of 16' });
  N('form', 'label', 'The rule in general.', { x: 130, y: 430 }, { text: 'Annual volatility ÷ 16 = a typical day', size: 36, weight: 500 });
  N('work', 'equation', 'The fund’s own figure worked.', { x: 800, y: 620 }, { text: '15.8% ÷ 16 ≈ 1.0% / DAY', mark: '15.8% ÷ 16', size: 104 }, { means: '15.8% a year is about 1% a day' });
  show('rule', s5.t, 1.0); k('rule', 'bar', 0, 0); ramp('rule', 'bar', T('rule') + .2, T('rule') + 1.0);
  show('form', T('annual', 0, 'p0804') - .3, .7);
  k('work', 'in', 0, 0); k('work', 'in', T('158', 0, 'p0804') - .4, 0); k('work', 'in', T('1', 0, 'p0804') + .5, 1, 'linear'); k('work', 'mark', 0, 0); ramp('work', 'mark', T('normal') - .2, T('normal') + .6);
  beat(s5.t, ['rule', 'work'], 'the Rule of 16: annual volatility ÷ 16 is a typical day');
  // ── D · the catch (58 – 68 s) ──
  N('catch', 'label', 'The condition it rests on.', { x: 130, y: 800 }, { text: 'Condition: independent days', size: 40, bar: 'crimson', tone: 'crimson' }, { means: 'it only works if days are independent' });
  const flips = [2.5, 3, 1.5, 4]; flips.forEach((f, i) => { const id = 'c' + i; N(id, 'coin', 'A coin that knows nothing of the others.', { x: 1090 + i * 110, y: 800 }, { glyph: 'H', back: 'T', r: 44 }); show(id, T('only') + i * .1, .4); k(id, 'flip', 0, 0); k(id, 'flip', T('every') + i * .25, 0); k(id, 'flip', T('flip') + .9 + i * .1, f, 'eout'); });
  for (const id of ['rule', 'form', 'work']) ramp(id, 'at.a', T('catch') - .2, T('catch') + .6, 1, .62);
  show('catch', T('only') - .3, .7); pulse('catch', T('independent'), 1.04);
  beat(s6.t, ['catch'], 'the catch: it only works if every day is independent');
  return done('Episode 1 in Ledger: the Rule of 16, from a square of days.');
}
