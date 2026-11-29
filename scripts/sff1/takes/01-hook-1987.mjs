// SC 01 · hook-1987: the cold open on 19 Oct 1987 and the signature sting (plan docs/statistics-for-finance/ep1/plans/01-hook-1987.md, v2).
import { take } from '../kit.mjs';

export function build() {
  const X = take('hook-1987'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e);
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the open alabaster ground at the frame\'s centre; creeps in, pushes a little towards the collapse, and pulls back for the signature sting.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'chart', type: 'intraday', about: 'The chart of Monday 19 Oct 1987: the crimson line falling from 9:30 AM to 4:00 PM out of the A NORMAL DAY ±1% band, a large live readout at the right, ringed at 4 PM, −22.6% large inside it, the model\'s verdict on a dimension line; then the sting\'s cobalt S-curve.', means: 'the crash day', at: { x: 0, y: 0 } });
  X.node({ id: 'tag', type: 'eventtag', about: 'The event tag 19 OCT 1987 over the chart\'s top right.', means: 'the date', params: { text: '19 Oct 1987' }, at: { x: 962, y: 132 } });
  X.node({ id: 'ledger', type: 'ledger', about: 'The two closes and the fall: FRI 16 OCT 2,246.74, MON 19 OCT 1,738.74, ONE DAY −508.00 PTS.', means: 'the record of the day', params: { title: 'Dow Jones Industrial Average', w: 420, rows: [['Fri 16 Oct · close', '2,246.74'], ['Mon 19 Oct · close', '1,738.74'], ['One day', '−508.00 pts', 'rule crimson']] }, at: { x: 1330, y: 330 } });
  X.node({ id: 'worst', type: 'barslip', about: 'The three worst days in the Dow\'s history as crimson bars to scale: 1987 −22.6%, 2020 −12.9%, 1929 −12.8%.', means: 'it is the record, by far', params: { title: 'Worst days in the Dow\'s history', w: 460, max: 24, rows: [['19 Oct 1987', -22.61, '−22.6%'], ['16 Mar 2020', -12.93, '−12.9%'], ['28 Oct 1929', -12.82, '−12.8%']] }, at: { x: 1310, y: 330 } });
  X.node({ id: 'sphere', type: 'sphere', about: 'The matte cobalt signature sphere rolling in from the left along the floor in front of the S-curve and settling on the right with a clack.', means: 'the series\' mark', params: { r: 70 }, at: { x: -100, y: 705 } });
  X.node({ id: 'title', type: 'titlecard', about: 'Is the Stock Market Random? in black editorial serif, resolving word by word, a hairline, STATISTICS FOR FINANCE in tracked caps.', means: 'the episode\'s question', params: { lines: ['Is the Stock', 'Market Random?'] }, at: { x: 150, y: 300 } });

  const p1 = S('p0101'), p2 = S('p0102'), p3 = S('p0103'), p4 = S('p0104'), p5 = S('p0105'), p6 = S('p0106'), p7 = S('p0107');
  // 1–2: the day, the axes, the open
  k('tag', 'in', p1.t, 0); k('tag', 'in', p1.t + .7, 1);
  X.go('chart', 'axes', T('monday') + .1, T('october') + .4, 0, 1, 'eout');
  X.go('chart', 'band', T('october'), T('eighty-seven') + .3, 0, 1, 'eio');
  const open = T('opens');
  k('chart', 'readout', open - .2, 0); k('chart', 'readout', open + .3, 1);
  k('chart', 'hatch', open, 0); k('chart', 'hatch', open + .6, 1);
  k('chart', 'draw', open, 0); k('chart', 'draw', p1.e + .2, 2 / 13, 'eio');
  X.beat(p1.t, ['tag', 'chart'], 'the day: 19 Oct 1987');
  // 3–4: the late-morning lift, then the collapse, pinned to the words
  k('chart', 'draw', T('little'), 5 / 13, 'eio');
  k('chart', 'draw', T('final'), 10 / 13, 'eio');
  k('chart', 'draw', T('becomes'), 11.2 / 13, 'linear');
  k('chart', 'draw', E('collapse') + .15, 1, 'ein');
  X.beat(p2.t, ['chart'], 'the day\'s path');
  // 5: the ring, then the figure as it is said, then the ledger
  const four = T('four');
  k('chart', 'ring', four - .1, 0); k('chart', 'ring', four + .4, 1);
  k('chart', 'readout', T('index') - .3, 1); k('chart', 'readout', T('index') + .2, 0);
  k('chart', 'pulse', T('rings') - .05, 0); k('chart', 'pulse', T('rings') + .6, 1);
  const lost = T('lost');
  k('chart', 'big', lost - .1, 0); k('chart', 'big', E('226') + .2, 1);
  k('ledger', 'in', T('index') - .2, 0); k('ledger', 'in', T('index') + .4, 1);
  k('ledger', 'rows', T('index') - .2, 0); k('ledger', 'rows', T('index') + .5, 2, 'eio'); k('ledger', 'rows', lost, 2); k('ledger', 'rows', lost + .5, 3, 'eio');
  X.beat(p3.t, ['chart', 'ledger'], 'the close: −22.6%');
  // 6: the record, by far: the ledger gives way to the bars
  k('ledger', 'in', p4.t - .1, 1); k('ledger', 'in', p4.t + .5, 0, 'ein');
  const worst = T('worst');
  k('worst', 'in', worst - .5, 0); k('worst', 'in', worst + .1, 1);
  k('worst', 'grow', worst - .1, 0); k('worst', 'grow', worst + .7, 1, 'eout'); k('worst', 'grow', T('nothing') - .1, 1); k('worst', 'grow', T('nothing') + .5, 3, 'eio');
  X.beat(p4.t, ['worst', 'chart'], 'nearly twice the next worst');
  // 7: the model's verdict
  const std = T('standard');
  k('worst', 'in', std - .1, 1); k('worst', 'in', std + .5, 0, 'ein');
  k('chart', 'model', T('model', 0, 'p0105') - .1, 0); k('chart', 'model', T('model', 0, 'p0105') + .7, 1);
  k('chart', 'callout', T('market', 0, 'p0105') - .05, 0); k('chart', 'callout', T('bang') + .2, 1, 'eio');
  k('chart', 'verdict', T('open', 0, 'p0105') - .1, 0); k('chart', 'verdict', T('open', 0, 'p0105') + .5, 1); k('chart', 'verdict', T('big') - .05, 1); k('chart', 'verdict', T('bang') + .5, 2);
  X.beat(p5.t, ['chart'], 'the model: expected once in longer than the universe');
  // 8: it happened
  const any = T('anyway');
  k('chart', 'pulse', any - .1, 0); k('chart', 'pulse', any + .6, 1);
  const mon = T('monday', 1);
  k('chart', 'out', mon - .1, 0); k('chart', 'out', mon + .9, 1);
  k('tag', 'in', mon - .1, 1); k('tag', 'in', mon + .6, 0);
  X.beat(p6.t, ['chart'], 'it happened anyway');
  // 9: the signature sting, spoken over: the line fades, the S-curve draws, the sphere rolls in, the question resolves
  const so = p7.t, is2 = T('is', 1, 'p0107'), mkt = T('market', 0, 'p0107'), rnd = T('random');
  k('chart', 'lineout', so - .05, 0); k('chart', 'lineout', so + .5, 1);
  k('chart', 'curve', so + .05, 0); k('chart', 'curve', so + 1.3, 1, 'eout');
  k('sphere', 'in', so + .2, 0); k('sphere', 'in', so + .25, 1);
  k('sphere', 'at.x', so + .25, -100); k('sphere', 'at.x', rnd + .02, 1190, 'eout');
  k('sphere', 'spin', so + .25, 0); k('sphere', 'spin', rnd + .02, 1290 / (2 * Math.PI * 70), 'eout');
  k('sphere', 'settle', rnd, 0); k('sphere', 'settle', rnd + .35, 1);
  k('title', 'in', is2 - .1, 0); k('title', 'in', is2 + .4, 1); k('title', 'in', mkt - .05, 1); k('title', 'in', mkt + .35, 2); k('title', 'in', rnd - .05, 2); k('title', 'in', rnd + .35, 3);
  k('title', 'rule', rnd + .3, 0); k('title', 'rule', rnd + 1, 1);
  X.beat(p7.t, ['chart', 'sphere', 'title'], 'the episode\'s question');
  // the card holds, then clears for SC 02's empty ground
  for (const id of ['chart', 'sphere', 'title']) { k(id, 'at.a', L - .7, 1); k(id, 'at.a', L - .1, 0, 'ein'); }
  // camera: creep, a small push towards the collapse, back, then the sting's pull-back
  k('camera', 'view', 0, [800, 450, 1]);
  k('camera', 'view', T('final') - .3, [806, 452, 1.012], 'linear');
  k('camera', 'view', E('collapse') + .3, [835, 468, 1.04], 'eio');
  k('camera', 'view', four + 1.4, [808, 452, 1.02], 'eio');
  k('camera', 'view', T('big') - .2, [838, 452, 1.034], 'eio');
  k('camera', 'view', so - .1, [830, 450, 1.036], 'linear');
  k('camera', 'view', rnd + 1.2, [800, 445, .972], 'eio');
  k('camera', 'view', L, [800, 445, .978], 'linear');
  return { key: 'hook-1987@sff', graph: X.done('SC 01 staged by hand from plans/01-hook-1987.md v2 (scripts/sff1/takes/01-hook-1987.mjs). The intraday path is a placeholder of the confirmed shape.') };
}
