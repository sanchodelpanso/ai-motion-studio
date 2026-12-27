// Episode 1 in Ledger · SC 03 the-shape: ten years of the Dow; why points lie; every day as a percent return (the static);
// the days stacked by size into the histogram; its crowded middle, thin edges and the small average gain.
import { scene } from './_ep.mjs';
export function build() {
  const { T, S, k, go, N, show, hide, ramp, pulse, done, beat } = scene('the-shape', 'Straight on; pushes in on the histogram’s middle for the average.');
  // ── A · ten years of prices (0 – 27 s) ──
  N('title', 'label', 'What the line is.', { x: 160, y: 96 }, { text: 'Dow Jones Industrial Average', size: 34, bar: 'ink' });
  N('price', 'linechart', 'Ten years of the Dow’s closes, to the Friday before the crash.', { x: 800, y: 440 }, { series: 'dow10y', w: 1280, h: 560, rules: 5, tone: 'ink', dot: 'yes', lw: 4.5 }, { means: 'ten years of prices' });
  N('y77', 'label', 'Where it starts.', { x: 160, y: 760 }, { text: '1977', size: 28, weight: 500 });
  N('y87', 'label', 'Where it ends.', { x: 1440, y: 760 }, { text: 'Fri 16 Oct 1987', size: 28, weight: 500, align: 'right' });
  N('lv800', 'level', 'The Dow at 800.', { x: 330, y: 667 }, { w: 300, text: '800', tone: 'cobalt', align: 'right', size: 32 });
  N('lv2000', 'level', 'The Dow at 2,000.', { x: 1290, y: 373 }, { w: 300, text: '2,000', tone: 'cobalt', size: 32 });
  N('p77', 'callout', 'Twenty points when the Dow sat at 800.', { x: 450, y: 500 }, { value: '2.5%', label: '+20 points at 800', tone: 'cobalt', size: 64, from: 'left' }, { means: 'twenty points was a big day' });
  N('p87', 'callout', 'The same twenty points at 2,000.', { x: 1060, y: 250 }, { value: '1.0%', label: '+20 points at 2,000', tone: 'slate', size: 64, from: 'right' }, { means: 'the same twenty points, a ripple' });
  N('rule', 'equation', 'A day’s return.', { x: 800, y: 836 }, { text: 'TODAY ÷ YESTERDAY − 1 = % RETURN', mark: '', size: 46 }, { means: 'every day becomes a percent return' });
  const s2 = S('p0302'), s3 = S('p0303'), s4 = S('p0304'), s5 = S('p0305'), s6 = S('p0306'), s8 = S('p0308'), s9 = S('p0309');
  show('title', .1, .6); show('price', .1, .6); ramp('price', 'draw', .4, T('crash') + .3, 0, 1, 'linear'); show('y77', .5, .5); show('y87', T('friday') - .2, .5);
  k('camera', 'view', T('crash') + .3, [800, 450, 1]); k('camera', 'view', T('800') + .3, [720, 480, 1.1], 'eio'); k('camera', 'view', T('later') - .4, [720, 480, 1.1]); k('camera', 'view', T('thousand') + .4, [850, 430, 1.1], 'eio'); k('camera', 'view', T('strip') - .3, [850, 430, 1.1]); k('camera', 'view', T('strip') + .8, [800, 450, 1], 'eio');
  show('lv800', T('800') - .3, .6); show('p77', T('25') - .3, .6); show('lv2000', T('later') - .2, .6); show('p87', T('thousand') - .2, .6);
  show('rule', T('strip') - .2, 1.4);
  ramp('price', 'at.a', T('turn'), T('turn') + 1, 1, .3); hide(['lv800', 'lv2000', 'p77', 'p87'], T('turn'), .5);
  beat(0, ['price'], 'ten years of the Dow');
  beat(s3.t, ['p77', 'p87'], 'the same 20 points: 2.5% then, 1% later');
  beat(s4.t, ['rule'], 'so every day becomes a percent return');
  // ── B · the static, then the stack (27 – 46 s) ──
  hide(['title', 'y77', 'y87', 'rule'], s5.t - .4); go('price', 'at.a', s5.t - .4, s5.t - .05, .3, 0);
  N('count', 'label', 'How many days.', { x: 160, y: 84 }, { text: '2,528 daily returns', size: 40, bar: 'slate' });
  N('days', 'daystack', 'Every day’s return: in order as static, then stacked by size.', { x: 800, y: 460 }, { w: 1280, h: 640, span: 5.2 }, { means: 'the 2,528 days, in order and then by size' });
  N('bins', 'label', 'How they are sorted.', { x: 1440, y: 84 }, { text: 'Losses ← quarter-percent bins → gains', size: 26, weight: 500, align: 'right', tone: 'inkSoft' });
  show('count', s5.t, .6); show('days', s5.t, .4); k('days', 'stack', 0, 0); ramp('days', 'draw', s5.t + .2, T('order') + .4, 0, 1, 'linear');
  k('days', 'stack', T('stack') - .2, 0); k('days', 'stack', s8.t - .4, 1, 'linear'); show('bins', T('stack') - .2, .6);
  beat(s5.t, ['days', 'count'], '2,528 daily returns: in order they are static');
  beat(s6.t, ['days'], 'stacked by size: losses left, gains right');
  // ── C · the shape (46 – 73 s) ──
  N('mid', 'callout', 'How many days stay within one percent.', { x: 1170, y: 250 }, { value: '77%', label: 'of days within ±1%', tone: 'slate', size: 72, from: 'right' }, { means: 'most days barely move' });
  N('outL', 'arrow', 'Outward: big losses thin out.', { x: 330, y: 600 }, { dir: 'left', tone: 'crimson', len: 150 });
  N('outR', 'arrow', 'Outward: big gains thin out.', { x: 1270, y: 600 }, { dir: 'right', tone: 'crimson', len: 150 });
  N('avg', 'callout', 'The average day.', { x: 1010, y: 560 }, { value: '+0.04%', label: 'the average day', tone: 'cobalt', size: 40, from: 'right' }, { means: 'the centre sits just right of zero' });
  N('dec', 'linechart', 'What that average did in ten years.', { x: 1270, y: 470 }, { series: 'dow10y', w: 300, h: 200, rules: 0, axis: 'no', tone: 'cobalt', dot: 'yes', lw: 4 });
  N('x27', 'bignum', 'The decade.', { x: 1270, y: 250 }, { text: '×2.7', size: 120, tone: 'cobalt', caption: 'the Dow in ten years' }, { means: 'it nearly tripled' });
  show('mid', T('crowd') - .2, .6); show('outL', T('outward') - .2, .5); show('outR', T('outward') + .1, .5);
  hide(['mid', 'outL', 'outR', 'bins'], s9.t - .4);
  const cen = T('center'), comp = T('compounded');
  ramp('days', 'mean', cen - .2, cen + .8);
  k('camera', 'view', 0, [800, 450, 1]);
  // the stack builds under a low camera so the day marks stand up as blocks; flat again before the 77% has to be read
  const st = T('stack');
  // tilted by the time the days start to fly, flat again as the narration names the shape; then a slow push so the held histogram never freezes
  k('camera', 'view', T('order') + .6, [800, 450, 1]); k('camera', 'view', st - .3, [790, 470, .84, 58, -5], 'eio');
  k('camera', 'view', s8.t - 2.4, [795, 465, .88, 64, -2], 'linear'); k('camera', 'view', s8.t - .1, [800, 450, 1], 'eio');
  k('camera', 'view', cen - .3, [800, 456, 1.05], 'linear'); k('camera', 'view', cen + 1.3, [830, 600, 2.3], 'eio'); k('camera', 'view', comp - .5, [834, 598, 2.36], 'linear'); k('camera', 'view', comp + .8, [800, 450, 1], 'eio');
  show('avg', T('004') - .3, .6); hide('avg', comp - .3);
  show('x27', T('tripled') - .5, .6); show('dec', comp + .6, .4); ramp('dec', 'draw', comp + .7, T('tripled') + .3, 0, 1, 'linear');
  beat(s8.t, ['days', 'mid'], 'a clear shape: crowded round zero, thin at the edges');
  beat(cen - .2, ['days', 'avg'], 'its centre sits just right of zero');
  beat(comp, ['x27', 'dec'], 'compounded, that small average nearly tripled the Dow');
  return done('Episode 1 in Ledger: prices to returns to the histogram, every day one mark.');
}
