// SC 07 · off-the-ruler: 19 October 1987 on the Dow's own ruler, in obsidian crash mode (plan docs/statistics-for-finance/ep1/plans/07-off-the-ruler.md, v2).
import { take } from '../kit.mjs';

export function build() {
  const X = take('off-the-ruler'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e);
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the ground at the frame\'s centre, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'ground', type: 'ground', about: 'The ground, completing its dissolve to matte obsidian.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s pile, then shrunk to the right at the scale of the long axis (0.38).', means: 'the ordinary decade', params: { handY: 360, countAt: [1430, 92] }, at: { x: 0, y: 0 } });
  X.node({ id: 'bell', type: 'bell', about: 'The bell, its sigma ruler and the σ = 0.92% chip, moving with the pile.', means: 'the model', at: { x: 0, y: 0 } });
  X.node({ id: 'axis', type: 'crashaxis', about: 'The Dow\'s ruler carried far to the left at the same scale, sigma ticks to −25σ, and the crimson pin of 19 Oct 1987 at −22.6% with its labels; the dimension line and THE MODEL: IMPOSSIBLE.', means: '1987 on the ruler', params: { zero: 1210, px: 39.9, base: 700, under: true }, at: { x: 0, y: 0 } });
  X.node({ id: 'ladder', type: 'ladder', about: 'The ladder of waiting times at the centre, adding 7σ once in 1,500,000,000 years.', params: { rows: 6, w: 360 }, at: { x: 725, y: 45 } });
  X.node({ id: 'digits', type: 'digits', about: '10σ, 20σ and the universe\'s age as whole numbers of days: 23, 89 and 13 digits.', means: 'how long the waits are', at: { x: 0, y: 0 } });
  X.node({ id: 'label', type: 'note', about: 'THE DOW · 17 OCT 1977 – 16 OCT 1987 over the pile.', params: { text: 'The Dow · 17 Oct 1977 – 16 Oct 1987', align: 'center', tone: 'ink', size: 18 }, at: { x: 800, y: 190 } });
  X.node({ id: 'ledger', type: 'ledger', about: 'The two closes and the fall, on a dark slip.', means: 'the record', params: { title: 'Dow Jones · close', w: 420, rows: [['Fri 16 Oct 1987', '2,246.74'], ['Mon 19 Oct 1987', '1,738.74'], ['One day', '−508.00 pts', 'rule crimson']] }, at: { x: 1335, y: 170 } });

  for (const [ch, v] of [['axis', 1], ['yaxis', 1], ['mu', 1], ['drop', 2678], ['flight', 150], ['ymax', 650], ['titles', 0], ['k', .4]]) k('hist', ch, 0, v);
  for (const [ch, v] of [['draw', 1], ['ticks', 1], ['chip', 1], ['k', .4]]) k('bell', ch, 0, v);
  k('ladder', 'in', 0, 1); k('ladder', 'rows', 0, 5); k('ladder', 'model', 0, 1);
  // 1: an ordinary market; the dark comes in
  for (const [id, ch] of [['ground', 'dark'], ['hist', 'k'], ['bell', 'k'], ['ladder', 'k']]) { k(id, ch, 0, .4); k(id, ch, 1.4, 1, 'eio'); }
  k('ladder', 'in', .3, 1); k('ladder', 'in', .9, 0);
  // the ladder leaves from where SC 06 left it, then waits unseen at the centre
  k('ladder', 'at.x', 0, 1230); k('ladder', 'at.x', .95, 1230); k('ladder', 'at.x', 1.0, 725, 'linear');
  k('ladder', 'at.y', 0, 70); k('ladder', 'at.y', .95, 70); k('ladder', 'at.y', 1.0, 45, 'linear');
  k('ladder', 'at.sc', 0, 1); k('ladder', 'at.sc', .95, 1); k('ladder', 'at.sc', 1.0, 1.1, 'linear');
  const sgA = T('sigma', 0, 'p0701');
  k('hist', 'band', sgA - .1, 0); k('hist', 'band', sgA + .6, 1, 'eio');
  k('label', 'k', 0, 1); k('label', 'in', T('dow', 0, 'p0701') - .2, 0); k('label', 'in', T('dow', 0, 'p0701') + .4, 1);
  X.beat(S('p0701').t, ['hist', 'bell'], 'the Dow up to Friday 16 Oct 1987: σ just under 1%');
  // 2: Monday added on the same ruler
  const now = T('now', 0, 'p0702');
  k('label', 'in', now - .1, 1); k('label', 'in', now + .3, 0);
  k('hist', 'band', now - .1, 1); k('hist', 'band', now + .3, 0);
  for (const id of ['hist', 'bell']) for (const [ch, a, b] of [['at.x', 0, 906], ['at.y', 0, 407], ['at.sc', 1, .38]]) { k(id, ch, now - .1, a); k(id, ch, now + 1.1, b, 'eio'); }
  // the pile's small print leaves as it shrinks; the long axis carries full-size ticks under it
  for (const [id, ch] of [['hist', 'axis'], ['hist', 'yaxis'], ['bell', 'ticks'], ['bell', 'chip']]) { k(id, ch, now - .1, 1); k(id, ch, now + .6, 0); }
  k('axis', 'axis', T('add') , 0); k('axis', 'axis', T('october', 0, 'p0702') + .3, 1, 'eio');
  k('axis', 'dot', T('monday', 0, 'p0702') - .1, 0); k('axis', 'dot', T('monday', 0, 'p0702') + .3, 1);
  k('axis', 'pin', T('minus') - .1, 0); k('axis', 'pin', T('minus') + .5, 1);
  k('axis', 'fig', T('226') - .1, 0); k('axis', 'fig', T('226') + .4, 1);
  k('axis', 'sticks', T('more', 0, 'p0702') - .1, 0); k('axis', 'sticks', T('more', 0, 'p0702') + 1.0, 1, 'linear');
  k('axis', 'sig', T('more', 0, 'p0702') - .1, 0); k('axis', 'sig', T('more', 0, 'p0702') + .4, 1);
  X.beat(S('p0702').t, ['axis'], '19 Oct 1987: −22.6%, more than 20σ, on the same ruler');
  // 3: the ladder climbs
  k('ladder', 'in', T('our', 0, 'p0703') - .1, 0); k('ladder', 'in', T('our', 0, 'p0703') + .5, 1);
  const kc = T('our', 0, 'p0703');
  for (const id of ['hist', 'bell']) { k(id, 'at.a', kc - .1, 1); k(id, 'at.a', kc + .5, .2); }
  k('axis', 'dim', kc - .1, 0); k('axis', 'dim', kc + .5, 1);
  k('ladder', 'rows', T('seven') - .1, 5); k('ladder', 'rows', T('seven') + .6, 6);
  X.beat(S('p0703').t, ['ladder'], '7σ: once in 1,500,000,000 years');
  // 4–6: the waits as numbers of days
  const ten = T('ten', 0, 'p0704');
  k('ladder', 'in', ten - .1, 1); k('ladder', 'in', ten + .5, 0);
  k('digits', 'r10', ten, 0); k('digits', 'r10', ten + 1.1, 1);
  k('digits', 'n10', T('23') - .1, 0); k('digits', 'n10', T('23') + .3, 1);
  k('digits', 'r20', T('twenty', 0, 'p0705') - .1, 0); k('digits', 'r20', T('89') + .1, 1, 'linear');
  k('digits', 'n20', T('89') - .1, 0); k('digits', 'n20', T('89') + .4, 1);
  k('digits', 'ru', T('five', 0, 'p0706') - .1, 0); k('digits', 'ru', T('days', 0, 'p0706') + .2, 1);
  k('digits', 'nu', T('thirteen') - .1, 0); k('digits', 'nu', T('thirteen') + .4, 1);
  X.beat(S('p0704').t, ['digits'], '10σ: 23 digits of days; 20σ: 89; the universe: 13');
  // 7: impossible
  k('digits', 'at.a', 36.5 > S('p0707').t ? S('p0707').t + 1.9 : 36.5, 1); k('digits', 'at.a', T('it', 1, 'p0707') + .1, 0);
  const calls = T('calls'), imp = T('impossible');
  k('axis', 'verdict', calls - .5, 0); k('axis', 'verdict', E('impossible'), 1, 'eio');
  k('axis', 'word', imp - .1, 0); k('axis', 'word', imp + .5, 1);
  for (const id of ['hist', 'bell']) { k(id, 'at.a', imp - .2, .2); k(id, 'at.a', imp + .5, 1); }
  k('axis', 'dim', imp - .2, 1); k('axis', 'dim', imp + .5, 0);
  X.beat(S('p0707').t, ['axis'], 'the model calls it impossible');
  // 9: in the record books
  k('ledger', 'k', 0, 1);
  k('ledger', 'in', T('there', 0, 'p0709') - .2, 0); k('ledger', 'in', T('record') + .1, 1);
  k('ledger', 'rows', T('there', 0, 'p0709') - .2, 0); k('ledger', 'rows', T('record'), 3);
  X.beat(S('p0709').t, ['ledger', 'axis'], 'and there it is, in the record books');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [790, 450, 1.015], 'linear');
  return { key: 'off-the-ruler@sff', graph: X.done('SC 07 staged by hand from plans/07-off-the-ruler.md v2 (scripts/sff1/takes/07-off-the-ruler.mjs).') };
}
