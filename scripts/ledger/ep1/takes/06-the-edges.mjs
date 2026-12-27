// Episode 1 in Ledger · SC 06 the-edges: the Dow's days under the bell, magnified at the edges; what the bell expects
// beyond 3, 4 and 5 sigma against what the Dow had; the last day; Monday's fall; the sigma ruler out to 24; the waits.
import { scene } from './_ep.mjs';
export function build() {
  const { T, S, k, go, N, show, hide, ramp, pulse, done, beat } = scene('the-edges');
  const s2 = S('p0502'), s3 = S('p0503'), s4 = S('p0504'), s5 = S('p0505'), s6 = S('p0506'), s7 = S('p0507'), s8 = S('p0508'), s9 = S('p0509'), s10 = S('p0510');
  // ── A · the fit, then its edges (0 – 30 s) ──
  N('fit', 'daystack', 'The Dow’s days under the bell; its heights magnified so the edge days show.', { x: 800, y: 470 }, { w: 1400, h: 640, span: 5.2, sigmas: 5 }, { means: 'the real days under the model’s curve' });
  N('tally', 'table', 'What the bell expects against what the Dow had.', { x: 800, y: 196 }, { rows: [['Beyond 3σ', 'ink', '7 days', '20 days', 'none'], ['Beyond 4σ', 'ink', '1 in 63 years', '8 days', 'none'], ['Beyond 5σ', 'ink', '1 in 7,000 years', '3 days', 'none']], w: 1180, rowH: 74, size: 36, heads: ['The bell expects', 'The Dow had'], figTones: ['cobalt', 'crimson'] }, { means: 'expected against counted' });
  k('fit', 'bell', 0, 1); k('fit', 'in', 0, 1);
  const edges = T('edges');
  k('fit', 'at.y', 0, 470); k('fit', 'at.y', edges - .3, 470); k('fit', 'at.y', edges + 1, 640, 'eio'); k('fit', 'at.sc', 0, 1); k('fit', 'at.sc', edges - .3, 1); k('fit', 'at.sc', edges + 1, .78, 'eio');
  k('fit', 'lift', 0, 1); k('fit', 'lift', edges - .1, 1); k('fit', 'lift', edges + 1.6, 8, 'eio'); k('fit', 'lift', T('beyond', 1) - .3, 8); k('fit', 'lift', T('beyond', 1) + 1.2, 12, 'eio'); k('fit', 'lift', T('beyond', 2) - .3, 12); k('fit', 'lift', T('beyond', 2) + 1.2, 17, 'eio'); ramp('fit', 'drops', edges + .6, edges + 1.8);
  show('tally', s2.t - .2, .6); k('tally', 'rows', 0, 0); k('tally', 'cells', 0, 0);
  const row = (i, tr, te, td) => { k('tally', 'rows', tr - .2, i); k('tally', 'rows', tr + .4, i + 1, 'eout'); k('tally', 'cells', te - .15, i * 2); k('tally', 'cells', te, i * 2 + 1); k('tally', 'cells', td - .15, i * 2 + 1); k('tally', 'cells', td, i * 2 + 2); };
  row(0, T('beyond'), T('seven'), T('twenty')); row(1, T('beyond', 1), T('sixty-three'), T('eight')); row(2, T('beyond', 2), T('seven', 1), T('three', 1));
  k('fit', 'tail', 0, 0); k('fit', 'tail', T('twenty') - .3, 0); k('fit', 'tail', T('twenty') - .2, 3); k('fit', 'tail', T('eight') - .3, 3); k('fit', 'tail', T('eight') - .2, 4); k('fit', 'tail', T('three', 1) - .3, 4); k('fit', 'tail', T('three', 1) - .2, 5);
  beat(0, ['fit'], 'the curve looks like a fit; test it at the edges');
  beat(s2.t, ['tally', 'fit'], 'beyond 3σ the bell expects 7 days; the Dow had 20');
  beat(s3.t, ['tally', 'fit'], 'beyond 4σ: once in 63 years; the Dow had 8');
  beat(s4.t, ['tally', 'fit'], 'beyond 5σ: once in 7,000 years; the Dow had 3');
  // ── B · the last day (30 – 38 s) ──
  N('fri', 'callout', 'The third five-sigma day: the window’s last.', { x: 440, y: 560 }, { value: '−4.6%', label: 'Fri 16 Oct 1987 · the last day', tone: 'crimson', size: 66, from: 'left' }, { means: 'the third landed on the last day' });
  show('fri', T('last') - .4, .6);
  beat(s5.t, ['fri', 'fit'], 'the third one was the very last day: Friday 16 October 1987');
  // ── C · Monday (38 – 49 s) ──
  const mon = s6.t;
  N('wedge', 'wedge', 'The dark ground sweeping in.', { x: 800, y: 450 }, { head: 0, foot: .4 });
  N('date', 'label', 'The date.', { x: 932, y: 100 }, { text: 'Monday, 19 Oct 1987', size: 38, night: 'yes', bar: 'crimson' });
  N('fall', 'linechart', 'Monday inside the day: a slide, a steadier late morning, then the afternoon giving way.', { x: 620, y: 452 }, { kind: 'crash', series: 'monday', w: 700, h: 760, tone: 'crimson', night: 'yes', rules: 0, axis: 'no', lw: 7 }, { means: 'Monday’s fall' });
  N('open', 'label', 'The open.', { x: 280, y: 60 }, { text: '9:30', size: 24, weight: 500, night: 'yes' });
  N('loss', 'bignum', 'The day’s loss.', { x: 1236, y: 236 }, { text: '−22.6%', size: 160, night: 'yes' }, { means: 'down 22.6% by the close' });
  for (const id of ['fit', 'tally', 'fri']) { k(id, 'at.x', 0, id === 'fri' ? 440 : 800); k(id, 'at.x', mon - .7, id === 'fri' ? 440 : 800); k(id, 'at.x', mon + .2, (id === 'fri' ? 440 : 800) - 1900, 'eio'); }
  show('wedge', mon - .7, 1.0); show('date', mon + .1, .6); show('open', s7.t - .2, .5);
  show('fall', s7.t - .2, .3); k('fall', 'draw', 0, 0); k('fall', 'draw', s7.t, 0); k('fall', 'draw', T('steadied') - .2, .2, 'linear'); k('fall', 'draw', T('then') - .1, .4, 'linear'); k('fall', 'draw', T('close') + .2, 1, 'ein');
  show('loss', T('226') - .1, .6);
  beat(mon - .5, ['date', 'fall'], 'the next trading day was Monday');
  beat(T('close'), ['loss', 'fall'], 'by the close the Dow was down 22.6%');
  // ── D · the sigma ruler, and the waits (49 – 81 s) ──
  hide(['fall', 'date', 'open'], s8.t - .4); ramp('paper', 'dark', s8.t - .5, s8.t + .3); hide('wedge', s8.t + .3, .1);
  k('loss', 'at.x', 0, 1236); k('loss', 'at.x', s8.t - .4, 1236); k('loss', 'at.x', s8.t + .5, 1330, 'eio'); k('loss', 'at.sc', 0, 1); k('loss', 'at.sc', s8.t - .4, 1); k('loss', 'at.sc', s8.t + .5, .62, 'eio'); k('loss', 'at.y', 0, 236); k('loss', 'at.y', s8.t - .4, 236); k('loss', 'at.y', s8.t + .5, 150, 'eio');
  N('ruler', 'ruler', 'The sigma ruler: the bell at its near end; Friday at 5; Monday past 24.', { x: 800, y: 700 }, { w: 1360, night: 'yes', bellH: 170, marks: [[5, 'Fri 16 Oct', 'crimson', 90], [24.6, 'Mon 19 Oct', 'crimson', 300], [7, '7σ · 1.5 billion years', 'cobalt', 170]] }, { means: 'Monday on the sigma ruler: over 24' });
  N('wait', 'digits', 'The wait for a twenty-sigma day, in days.', { x: 110, y: 140 }, { name: 'Wait for a 20σ day · 89 digits', max: 89, per: 30, size: 40, night: 'yes', lead: '3', unit: 'DAYS' }, { means: 'an 89-digit wait' });
  N('age', 'label', 'The universe’s age in days.', { x: 110, y: 372 }, { text: 'Age of the universe · 5,000,000,000,000 days · 13 digits', size: 30, weight: 500, night: 'yes' }, { means: 'the universe: 13 digits' });
  const five = T('five', 0, 'p0508'), over = T('over'), t24 = T('twenty-four');
  show('ruler', s8.t, .8); k('ruler', 'marks', 0, 0); k('ruler', 'marks', five - .3, 0); k('ruler', 'marks', five + .3, 1, 'eout');
  ramp('ruler', 'reach', over - .4, t24 + .2); k('ruler', 'marks', t24, 1); k('ruler', 'marks', t24 + .7, 2, 'eout');
  k('ruler', 'marks', T('seven-sigma') - .2, 2); k('ruler', 'marks', T('billion') - .2, 3, 'eout');
  show('wait', T('twenty', 0, 'p0509') - .4, .5); k('wait', 'n', 0, 0); k('wait', 'n', T('expected') - .2, 0); k('wait', 'n', T('number') + .4, 89, 'linear');
  show('age', T('universe') - .3, .6);
  { const t = T('impossible'); k('loss', 'at.sc', t - .25, .62); k('loss', 'at.sc', t + .2, .7, 'eout'); k('loss', 'at.sc', t + .9, .62, 'eio'); }
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', s10.t - .2, [800, 450, 1]); k('camera', 'view', s10.t + 8.6, [800, 456, 1.05], 'eio');
  beat(s8.t, ['ruler', 'loss'], 'on the sigma ruler Monday is not five sigma: over twenty-four');
  beat(s9.t, ['ruler', 'wait', 'age'], 'a 7σ day: 1.5 billion years; a 20σ wait in days has 89 digits; the universe 13');
  beat(s10.t, ['loss', 'ruler'], 'under the bell that day was impossible');
  return done('Episode 1 in Ledger: the edges counted, Monday, and the sigma ruler.');
}
