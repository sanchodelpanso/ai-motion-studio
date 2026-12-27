// Episode 1 in Ledger · SC 07 why-it-broke: the histogram before the crash (taller middle, fat tails); the assumption
// that failed; coins against a crowd; pushes lining up; storms in the static; nine more days of −7%.
import { scene } from './_ep.mjs';
export function build() {
  const { T, S, k, go, N, show, hide, ramp, pulse, done, beat } = scene('why-it-broke', 'Straight on; pushes in on the histogram’s middle, then back.');
  const s2 = S('p0602'), s3 = S('p0603'), s4 = S('p0604'), s5 = S('p0605'), s6 = S('p0606'), s7 = S('p0607');
  // ── A · the flaw was already in the histogram (0 – 22 s) ──
  N('fit', 'daystack', 'The ten years before the crash, under the bell.', { x: 800, y: 470 }, { w: 1400, h: 640, span: 5.2, sigmas: 5 }, { means: 'the ten years before Black Monday' });
  N('when', 'label', 'Which days these are.', { x: 100, y: 84 }, { text: '1977 to Fri 16 Oct 1987 · before the crash', size: 30, weight: 500, bar: 'slate' });
  N('fat', 'headline', 'The term.', { x: 800, y: 190 }, { text: 'Fat tails', size: 150, w: 1400, bar: 'crimson' }, { means: 'statisticians call this fat tails' });
  const mid = T('middle'), edges = T('edges');
  k('fit', 'bell', 0, 1); show('when', T('before') - .4, .6);
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', mid - .4, [800, 450, 1]); k('camera', 'view', mid + .9, [810, 330, 1.9], 'eio'); k('camera', 'view', edges - 1.2, [812, 328, 1.95], 'linear'); k('camera', 'view', edges - .1, [800, 450, 1], 'eio');
  ramp('fit', 'excess', T('taller') - .3, T('taller') + .8);
  hide('when', mid - .6);
  k('fit', 'at.y', 0, 470); k('fit', 'at.y', edges - .2, 470); k('fit', 'at.y', edges + .9, 640, 'eio'); k('fit', 'at.sc', 0, 1); k('fit', 'at.sc', edges - .2, 1); k('fit', 'at.sc', edges + .9, .78, 'eio');
  k('fit', 'lift', 0, 1); k('fit', 'lift', edges, 1); k('fit', 'lift', edges + 1.6, 9, 'eio');
  show('fat', T('fat') - .5, .9); k('fat', 'bar', 0, 0); ramp('fat', 'bar', T('fat') + .2, T('fat') + 1.0);
  beat(0, ['fit'], 'the flaw was already in the ten-year histogram');
  beat(mid - .4, ['fit'], 'in the middle the real bars stand above the curve');
  beat(edges - .2, ['fit', 'fat'], 'and at the edges they stick out: fat tails');
  // ── B · the assumption (22 – 30 s) ──
  hide(['fit', 'fat'], s3.t - .35);
  N('sum', 'equation', 'The arithmetic, which was right.', { x: 130, y: 250 }, { text: '15.8% ÷ 16 ≈ 1.0% / DAY', mark: '15.8% ÷ 16 ≈ 1.0% / DAY', tone: 'cobalt', size: 84, align: 'left' });
  N('indep', 'headline', 'The assumption that broke.', { x: 800, y: 620 }, { text: 'Independence', size: 150, w: 1340, bar: 'crimson' }, { means: 'it broke on independence' });
  show('sum', s3.t, 1.0); k('sum', 'mark', 0, 0); ramp('sum', 'mark', T('arithmetic') - .3, T('arithmetic') + .5);
  show('indep', T('independence') - .6, .9); k('indep', 'bar', 0, 0); ramp('indep', 'bar', T('independence') + .2, T('independence') + .9);
  for (const id of ['sum']) ramp(id, 'at.a', T('broke') - .2, T('broke') + .5, 1, .35);
  beat(s3.t, ['sum', 'indep'], 'the arithmetic was right; the assumption of independence broke');
  // ── C · coins, and people (30 – 42 s) ──
  hide(['sum', 'indep'], s4.t - .35);
  const flips = [2.5, 3, 1.5, 4, 2]; flips.forEach((f, i) => { const id = 'c' + i; N(id, 'coin', 'A coin that knows nothing of the last flip.', { x: 150 + i * 104, y: 120 }, { glyph: 'H', back: 'T', r: 40 }); show(id, s4.t + i * .08, .4); { const tp = T('people'); k(id, 'at.x', 0, 400 + i * 200); k(id, 'at.x', tp - .5, 400 + i * 200); k(id, 'at.x', tp + .4, 150 + i * 104, 'eio'); k(id, 'at.y', 0, 450); k(id, 'at.y', tp - .5, 450); k(id, 'at.y', tp + .4, 120, 'eio'); k(id, 'at.sc', 0, 2); k(id, 'at.sc', tp - .5, 2); k(id, 'at.sc', tp + .4, 1, 'eio'); } k(id, 'flip', 0, 0); k(id, 'flip', s4.t + .3 + i * .2, 0); k(id, 'flip', T('people') + i * .1, f, 'eout'); });
  N('crowd', 'crowd', 'A crowd of traders; the selling spreads from one corner until it reaches you.', { x: 800, y: 520 }, { cols: 18, rows: 7, pitch: 72, you: 106 }, { means: 'people watch each other and sell together' });
  N('drop', 'callout', 'What they are watching.', { x: 1330, y: 120 }, { value: '−5%', label: 'before lunch', tone: 'crimson', size: 62, from: 'right' });
  show('crowd', T('people') - .3, 1.0); show('drop', T('5') - .4, .6); k('crowd', 'sell', 0, 0); k('crowd', 'sell', T('everyone') - .3, 0); k('crowd', 'sell', T('too') + .5, 1, 'linear');
  beat(s4.t, ['c0', 'c1', 'c2', 'c3', 'c4'], 'coins don’t care about the last flip');
  beat(T('people') - .3, ['crowd', 'drop'], 'people do: when everyone sells, you sell too');
  // ── D · the pushes line up (42 – 48 s) ──
  hide(['crowd', 'drop', 'c0', 'c1', 'c2', 'c3', 'c4'], s5.t - .35);
  N('push', 'pushes', 'Small pushes that cancelled, then all turned one way.', { x: 700, y: 380 }, { n: 20, w: 1040, len: 110, unit: 17, name: 'The day' }, { means: 'the pushes stop cancelling and line up' });
  show('push', s5.t, .8); k('push', 'align', 0, 0); k('push', 'align', T('suddenly') - .3, 0); k('push', 'align', T('direction') + .3, 1, 'linear');
  beat(s5.t, ['push'], 'instead of cancelling, the pushes line up in one direction');
  // ── E · storms (48 – 61 s) ──
  hide('push', s6.t - .35);
  N('static', 'daystack', 'The ten years of daily returns in order: quiet stretches and storms.', { x: 800, y: 520 }, { w: 1320, h: 600, span: 5.2 }, { means: 'wild days cluster' });
  N('calm', 'callout', 'Sigma in a quiet stretch.', { x: 330, y: 140 }, { value: '0.5%', label: 'σ in quiet stretches', tone: 'cobalt', size: 62, from: 'left' });
  N('storm', 'callout', 'Sigma in a storm.', { x: 1270, y: 140 }, { value: '1.7%', label: 'σ in storms', tone: 'crimson', size: 62, from: 'right' });
  k('static', 'stack', 0, 0); show('static', s6.t, .4); ramp('static', 'draw', s6.t + .1, T('cluster') + .6, 0, 1, 'linear');
  show('calm', T('half') - .3, .6); show('storm', T('17') - .3, .6);
  beat(s6.t, ['static'], 'wild days cluster');
  beat(T('half') - .3, ['calm', 'storm', 'static'], 'sigma swung from 0.5% in quiet stretches to 1.7% in storms');
  // ── F · not a one-time glitch (61 – 78 s) ──
  hide(['static', 'calm', 'storm'], s7.t - .35);
  N('since', 'spikes', 'Every day of −7% or worse since Black Monday, in bunches.', { x: 800, y: 560 }, { w: 1320, h: 520, at: [.012, .262, .362, .525, .542, .559, .576, .84, .862], level: '−7%', from: '1987', to: 'TODAY', title: 'The Dow: days of −7% or worse' }, { means: 'nine more days of −7% or worse' });
  N('bellWait', 'ruler', 'The sigma ruler again: the bell’s wait at 7σ, and where a −7% day falls.', { x: 800, y: 620 }, { w: 1320, near: 10.5, far: 10.5, bellH: 260, marks: [[7, '7σ · once in 1.5 billion years', 'cobalt', 300], [7.6, 'a −7% day', 'crimson', 150]] }, { means: 'a 7% drop is past seven sigma' });
  N('nine', 'bignum', 'How many came.', { x: 1300, y: 170 }, { text: '9', size: 170, tone: 'crimson', caption: 'since Black Monday' }, { means: 'nine times since Black Monday' });
  show('since', T('since') - .6, .6); k('since', 'draw', 0, 0); k('since', 'draw', T('since') - .4, 0); k('since', 'draw', T('nine') - .1, 1, 'linear');
  show('bellWait', s7.t, .7); k('bellWait', 'marks', 0, 0); k('bellWait', 'marks', T('seven-sigma') - .3, 0); k('bellWait', 'marks', T('seven-sigma') + .4, 1, 'eout'); k('bellWait', 'marks', T('7', 0, 'p0607') - .3, 1); k('bellWait', 'marks', T('7', 0, 'p0607') + .4, 2, 'eout'); hide('bellWait', T('since') - .9); show('nine', T('nine') - .2, .6);
  beat(s7.t, ['since', 'bellWait'], 'a 7σ day should take 1.5 billion years');
  beat(T('since') - .2, ['since', 'nine'], 'since Black Monday the Dow has dropped 7% or more nine times');
  return done('Episode 1 in Ledger: fat tails, the broken assumption, the crowd, the clusters.');
}
