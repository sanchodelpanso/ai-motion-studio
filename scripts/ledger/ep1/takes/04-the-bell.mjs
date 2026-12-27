// Episode 1 in Ledger · SC 04 the-bell: the coin's day built from twenty flips, laid on the Dow's days; the bean machine
// (small independent pushes pile into a bell); the bell's two numbers; sigma built from squared gaps; 0.92% and its odds.
import { scene } from './_ep.mjs';
export function build() {
  const { T, S, k, go, N, show, hide, ramp, pulse, done, beat } = scene('the-bell');
  const s2 = S('p0402'), s3 = S('p0403'), s4 = S('p0404'), s5 = S('p0405'), s6 = S('p0406'), s7 = S('p0407'), s8 = S('p0408'), s9 = S('p0409');
  // ── A · the coin's day, then on the Dow's axis (0 – 18 s) ──
  const AX = { w: 1280, h: 640, span: 5.2 };
  N('days', 'daystack', 'The Dow’s 2,528 days, as the last scene left them.', { x: 800, y: 470 }, AX, { means: 'the Dow’s real days' });
  N('coinDay', 'binom', 'What a coin’s day adds up to, from one flip to twenty.', { x: 800, y: 470 }, { ...AX, dens: .554, size: 34 }, { means: 'a coin’s day: twenty small flips added up' });
  N('coin', 'coin', 'The coin, flipping.', { x: 1270, y: 230 }, { glyph: 'H', back: 'T', r: 78 });
  N('step', 'label', 'One flip’s push.', { x: 160, y: 250 }, { text: 'each flip ±0.2%', size: 30, weight: 500, tone: 'cobalt' });
  N('nameC', 'label', 'The outline’s name.', { x: 1440, y: 150 }, { text: 'The coin · 2,528 days', size: 32, bar: 'none', tone: 'cobalt', align: 'right' });
  N('nameD', 'label', 'The bars’ name.', { x: 1440, y: 200 }, { text: 'The Dow · 2,528 days', size: 32, tone: 'slate', align: 'right' });
  const single = T('single'), twenty = T('twenty'), add = T('add');
  k('days', 'in', 0, 0);
  show('coinDay', .2, .6); k('coinDay', 'k', 0, 1); k('coinDay', 'grow', 0, 0); ramp('coinDay', 'grow', single, single + .8, 0, 1, 'eout');
  k('coinDay', 'k', twenty - .2, 1); k('coinDay', 'k', add + .6, 20, 'linear');
  // the coin's day builds flip by flip under a low camera (the coin turns in the air); flat as the two shapes are laid together
  k('camera', 'view', 0, [800, 465, .96, 82, -1]); k('camera', 'view', single + .6, [800, 500, .86, 60, -6], 'eio');
  k('camera', 'view', add - 1.2, [800, 480, .9, 66, -2], 'linear'); k('camera', 'view', add + .4, [800, 450, 1], 'eio');
  show('coin', .3, .4); ramp('coin', 'fall', .3, .8, 0, 1, 'eout'); k('coin', 'flip', 0, 0); k('coin', 'flip', single - .3, 0); k('coin', 'flip', single + .4, 1, 'eout'); k('coin', 'flip', twenty - .2, 1); k('coin', 'flip', add + .6, 11, 'linear');
  show('step', T('fifth') - .3, .6);
  hide(['coin', 'step'], s2.t - .2);
  ramp('coinDay', 'line', s2.t, s2.t + .9); go('days', 'in', T('onto') - .2, T('onto') + .5, 0, 1); k('days', 'draw', 0, 1);
  show('nameC', s2.t + .3, .6); show('nameD', T('onto') + .2, .6);
  beat(0, ['coinDay', 'coin'], 'a coin’s day: one flip is two bars, twenty flips a spread');
  beat(s2.t, ['days', 'coinDay'], 'on the same axis the coin’s days and the Dow’s make almost the same shape');
  // ── B · why: small independent pushes pile into a bell (18 – 41 s) ──
  hide(['days', 'coinDay', 'nameC', 'nameD'], s3.t - .35);
  N('bean', 'galton', 'A bean machine: every peg one small random push; the balls pile into a bell.', { x: 520, y: 450 }, { w: 860, h: 720, rows: 12, max: 140, fly: 10, pegs: .44, spread: 1.3 }, { means: 'many small random pushes pile into a bell' });
  N('pegKey', 'label', 'What a peg is.', { x: 990, y: 170 }, { text: 'each peg: one small push', size: 30, weight: 500 });
  N('push', 'pushes', 'Twenty small pushes, half up and half down.', { x: 1160, y: 330 }, { n: 12, w: 420, len: 64, unit: 10, name: 'Sum' });
  show('bean', s3.t, .6); k('bean', 'n', 0, 0); k('bean', 'n', T('sum') - .3, 0); k('bean', 'n', T('bell', 0, 'p0403') + 1.2, 150, 'linear');
  show('pegKey', T('small') - .3, .6); show('push', T('twenty', 0, 'p0403') - .3, .8);
  N('cond', 'label', 'The condition.', { x: 990, y: 520 }, { text: 'Condition: independent', size: 36, bar: 'crimson' }, { means: 'the pushes must be independent' });
  const flips = [3, 2.5, 4, 1.5, 3.5]; flips.forEach((f, i) => { const id = 'c' + i; N(id, 'coin', 'A coin that knows nothing of the others.', { x: 1010 + i * 110, y: 650 }, { glyph: 'H', back: 'T', r: 42 }); show(id, T('coin', 0, 'p0404') - .4 + i * .08, .4); k(id, 'flip', 0, 0); k(id, 'flip', T('coin', 0, 'p0404') + i * .25, 0); k(id, 'flip', T('did') + .4 + i * .1, f, 'eout'); });
  show('cond', T('independent') - .5, .6); pulse('cond', T('independent') + .2, 1.06);
  beat(s3.t, ['bean'], 'a sum of many small random pushes piles into a bell');
  beat(s4.t, ['cond'], 'one condition: the pushes must be independent');
  // ── C · two numbers (41 – 55 s) ──
  hide(['bean', 'pegKey', 'push', 'cond', 'c0', 'c1', 'c2', 'c3', 'c4'], s5.t - .35);
  N('curve', 'bell', 'The bell curve, moved by its average and widened by its spread.', { x: 800, y: 500 }, { w: 1200, h: 600, span: 3.3, sigmas: 1 }, { means: 'a bell is fixed by two numbers' });
  N('mu', 'callout', 'Its first number.', { x: 330, y: 210 }, { value: 'μ', label: 'the average', tone: 'cobalt', size: 84, from: 'left' });
  N('sg', 'callout', 'Its second number.', { x: 1290, y: 210 }, { value: 'σ', label: 'the spread', tone: 'cobalt', size: 84, from: 'right' });
  const cen = T('center'), wide = T('wide');
  show('curve', s5.t, .5); ramp('curve', 'draw', s5.t + .2, T('simple') + .2, 0, 1, 'eio'); k('curve', 'sig', 0, 0); ramp('curve', 'sig', T('two', 0, 'p0405') - .2, T('two', 0, 'p0405') + .8);
  show('mu', cen - .2, .6); k('curve', 'shift', 0, 0); k('curve', 'shift', cen, 0); k('curve', 'shift', cen + .8, .7, 'eio'); k('curve', 'shift', cen + 1.7, -.5, 'eio'); k('curve', 'shift', wide - .2, 0, 'eio');
  show('sg', wide - .2, .6); k('curve', 'wide', 0, 1); k('curve', 'wide', wide, 1); k('curve', 'wide', wide + .8, 1.5, 'eio'); k('curve', 'wide', wide + 1.7, .7, 'eio'); k('curve', 'wide', s6.t - .1, 1, 'eio');
  beat(s5.t, ['curve'], 'a bell curve is fixed by two numbers');
  beat(cen - .2, ['curve', 'mu'], 'where its centre sits: the average');
  beat(wide - .2, ['curve', 'sg'], 'and how wide it spreads');
  // ── D · sigma, built (55 – 71 s) ──
  hide(['curve', 'mu', 'sg'], s6.t + .3);
  N('sdName', 'label', 'The term.', { x: 160, y: 110 }, { text: 'Standard deviation · sigma σ', size: 40, bar: 'cobalt' });
  N('gaps', 'sqgaps', 'Six days’ gaps from the average, squared, and the root of their average.', { x: 800, y: 470 }, { unit: 150, gap: 44, h: 480 }, { means: 'sigma: gaps squared, averaged, rooted' });
  show('sdName', T('standard') - .3, .7); show('gaps', T('standard') + .3, .5); k('gaps', 'bar', 0, 0); k('gaps', 'sq', 0, 0); k('gaps', 'root', 0, 0);
  ramp('gaps', 'bar', T('strays') - .8, T('normal') + .3, 0, 1, 'linear'); ramp('gaps', 'sq', T('squares') - .2, T('heavier') + .2, 0, 1, 'linear'); ramp('gaps', 'root', T('root') - .3, T('root') + .9, 0, 1, 'linear');
  beat(s6.t, ['gaps'], 'sigma squares each day’s gap, so big swings weigh more, then takes the root');
  // ── E · 0.92%, and the odds it hands you (71 – 106 s) ──
  hide(['gaps', 'sdName'], s7.t - .35);
  N('fit', 'daystack', 'The Dow’s days again, under the bell that sigma fixes.', { x: 520, y: 480 }, { w: 880, h: 620, span: 4.2, sigmas: 3 }, { means: 'the Dow’s days under the bell' });
  N('sig', 'bignum', 'The Dow’s sigma for these ten years.', { x: 1250, y: 190 }, { text: 'σ = 0.92%', size: 96, tone: 'cobalt' }, { means: 'sigma is 0.92% a day' });
  N('odds', 'table', 'The odds the bell hands you, row by row.', { x: 1250, y: 520 }, { rows: [['Within 1σ', 'cobalt', '2 days in 3', 'none'], ['Beyond 2σ', 'ink', '1 day in 20', 'none'], ['Beyond 3σ', 'crimson', 'every 1.5 years', 'none']], w: 620, rowH: 100, size: 34, title: 'What the bell promises' }, { means: 'exact odds for any move' });
  show('fit', s7.t, .5); k('fit', 'tail', 0, 0); ramp('fit', 'bell', T('plug') - .2, T('curve', 0, 'p0408') + .4, 0, 1, 'eio'); ramp('fit', 'drops', T('typical') - .3, T('typical') + .9);
  show('sig', T('092') - .4, .6); pulse('sig', T('single', 0, 'p0408'), 1.06);
  show('odds', T('exact', 0, 'p0408') - .3, .7); k('odds', 'rows', 0, 0); k('odds', 'rows', T('within') - .1, 0); k('odds', 'rows', T('within') + .6, 1, 'eout'); k('odds', 'rows', T('beyond') - .1, 1); k('odds', 'rows', T('beyond') + .6, 2, 'eout'); k('odds', 'rows', T('beyond', 1) - .1, 2); k('odds', 'rows', T('beyond', 1) + .6, 3, 'eout');
  k('fit', 'tail', T('beyond') - .1, 0); k('fit', 'tail', T('beyond'), 2); k('fit', 'tail', T('beyond', 1) - .1, 2); k('fit', 'tail', T('beyond', 1), 3);
  k('fit', 'lift', 0, 1); k('fit', 'lift', T('beyond') - .2, 1); k('fit', 'lift', T('beyond') + 1, 3, 'eio');
  beat(s7.t, ['fit', 'sig'], 'for the Dow, sigma is 0.92%');
  beat(s8.t, ['fit', 'odds'], 'plug it into the bell and it hands you exact odds');
  return done('Episode 1 in Ledger: the coin’s bell, why it forms, its two numbers, sigma, and the odds.');
}
