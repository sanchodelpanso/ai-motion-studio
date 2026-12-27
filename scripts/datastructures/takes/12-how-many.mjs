// Scene 12 · how many. Count different accounts; exactly: sixteen gigabytes (orange); scramble to bits, count leading
// zeros; twenty heads ≈ one in a million; sixteen thousand counters picked by the first bits; twelve kilobytes.
import { scene } from '../kit.mjs';
const BITS = '100110100000000110100110';
export function build() {
  const S = scene('how-many');
  S.chip('N = 10B | BLOOM FILTER').dial(5);
  S.snap(0);
  S.put({ id: 'big', k: 'txt', x: 800, y: 400, t: '≈', s: 150, col: 'hero' }); S.snap(S.w('lie'), 0.7);
  S.del('big'); S.chip('N = 10B'); S.put({ id: 'cnt', k: 'box', x: 44, y: 104, w: 340, h: 56, t: '?', s: 28, fill: 'cream', tc: 'ink' }, { id: 'cntc', k: 'cap', x: 44, y: 186, t: 'different accounts today' }); S.snap(S.w('count'), 0.8);
  S.put({ id: 'ex', k: 'bar', x: 400, y: 380, w: 800, label: 'remember every one seen', val: '16 GB', v: 1, hot: 1 }); S.snap(S.w('remembering'), 0.9);
  // scramble, count the zeros it starts with
  S.del('ex');
  S.put({ id: 'acc', k: 'txt', x: 470, y: 330, t: '48,210,377', s: 28, face: 'strong' }, { id: 'a1', k: 'line', x0: 570, y0: 330, x1: 630, y1: 330, head: true, lw: 2.4 }, { id: 'gr', k: 'grind', x: 670, y: 330, s: 62 }, { id: 'a2', k: 'line', x0: 710, y0: 330, x1: 770, y1: 330, head: true, lw: 2.4 }); S.snap(S.w('scramble'), 0.8);
  const row = (bits, o = {}) => { S.del('bt:*'); bits.split('').forEach((b, i) => S.put({ id: `bt:${i}`, k: 'box', x: 790 + i * 30, y: 308, w: 28, h: 44, t: b, s: 18, r: 3, fill: 'cream', hot: o.hot?.(i) ? 1 : 0 })); };
  const B2 = '000001101001101100100110';
  row(B2); S.snap(S.w('bits'), 0.8);
  row(B2, { hot: i => i < 5 }); S.put({ id: 'z', k: 'bracket', x0: 790, x1: 790 + 5 * 30 - 2, y: 372, below: true, t: '5 zeros', col: 'hero', tcol: 'hero' }); S.snap(S.w('zeros'), 0.7);
  const coins = (n) => { for (let i = 0; i < n; i++) S.put({ id: `coin${i}`, k: 'node', x: 420 + i * 40, y: 480, r: 15, t: 'H', s: 13 }); };
  coins(10); S.snap(S.w('rare'), 0.6);
  coins(20); S.put({ id: 'odds', k: 'txt', x: 800, y: 530, t: '20 heads in a row ≈ 1 in 1,000,000', s: 22, face: 'strong' }); S.snap(S.w('heads'), 1.0);
  S.put({ id: 'run', k: 'box', x: 420, y: 570, w: 170, h: 50, t: 'longest: 5', s: 18, fill: 'cream' }); S.snap(S.w('longest'), 0.5);
  S.set('run', { t: 'longest: 20', hot: 1 }); S.snap(S.w('seen'), 0.6);
  S.put({ id: 'est', k: 'txt', x: 640, y: 596, t: '→ ≈ 1,000,000 accounts', s: 22, face: 'strong', align: 'left' }); S.snap(S.w('came'), 0.6);
  // sixteen thousand counters
  S.del('coin*', 'odds', 'est', 'z', 'run');
  const C = ['3', '7', '2', '4', '6', '3', '3', '8', '2', '5', '4', '6'];
  const g = S.strip('m:', C.map((t, i) => ({ key: i, t, n: (9726 + i).toLocaleString('en-US'), ns: 14 })), { w: 92 }); S.snap(S.w('shaky'), 0.4);
  S.snap(S.w('counters'), 1.0);
  S.set('acc', { t: '7,301,554' }); row('10011000000110' + '0000011010', { hot: i => i < 14 }); S.put({ id: 'pick', k: 'bracket', x0: 790, x1: 790 + 14 * 30 - 2, y: 372, below: true, t: 'counter 9,731' }); S.snap(S.w('pick'), 0.8);
  row('10011000000110' + '0000011010', { hot: i => i >= 14 && i < 19 }); S.put({ id: 'run', k: 'bracket', x0: 790 + 14 * 30, x1: 790 + 19 * 30 - 2, y: 372, below: true, t: '5 zeros', col: 'hero', tcol: 'hero' }); S.snap(S.w('rest'), 0.7);
  S.strip('m:', C.map((t, i) => ({ key: i, t: i === 5 ? '5' : t, n: (9726 + i).toLocaleString('en-US'), ns: 14, hot: i === 5 ? 1 : 0 })), { w: 92 }); S.put({ id: 'to', k: 'line', x0: 1010, y0: 420, x1: g.x(5), y1: g.top - 8, head: true, col: 'hero', lw: 2.6 }); S.snap(S.w('longest'), 0.9);
  S.del('to'); S.put({ id: 'avg', k: 'txt', x: 800, y: 560, t: 'one average of all 16,384', s: 22, face: 'strong' }); S.snap(S.w('average'), 0.6);
  S.del('avg'); S.put({ id: 'kb', k: 'bracket', x0: g.x(0) - 44, x1: g.x(11) + 44, y: g.bot + 46, below: true, t: '16,384 counters = 12 KB' }); S.snap(S.w('twelve'), 0.8);
  S.set('cnt', { t: '≈ 2,013,000,000' }); S.snap(S.w('percent'), 0.6);
  S.put({ id: 'to', k: 'line', x0: 1010, y0: 420, x1: g.x(5), y1: g.top - 8, head: true, col: 'hero', lw: 2.6 }); S.set('m:5', { hot: 1 }); S.snap(S.w('twice'), 0.5);
  S.del('to'); S.set('m:5', { hot: 0 }); S.chip('N = 10B | HYPERLOGLOG'); S.snap(S.w(['hyperloglog']), 0.5);
  return S.done('exact counting costs 16 GB; zeros it starts with; coins; sixteen thousand counters; 12 KB');
}
