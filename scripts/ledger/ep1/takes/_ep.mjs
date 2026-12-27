// What every take of episode 1 in Ledger starts from: the scene's words, and short verbs for the usual moves.
import { take } from '../../../sff/kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-ledger';
export function scene(id, cam = 'Straight on the page.') {
  const X = take(BOARD, id), { T, E, P: S } = X, k = X.key, seen = new Set();
  const go = (n, ch, t0, t1, a = 0, b = 1, e = 'linear') => X.go(n, ch, t0, t1, a, b, e);
  const N = (nid, type, about, at, params = {}, extra = {}) => X.node({ id: nid, type, about, at, params, ...extra });
  const zero = (n, ch, v = 0) => { if (!seen.has(n + ch)) { seen.add(n + ch); k(n, ch, 0, v); } };
  /** in at t over d seconds */
  const show = (n, t, d = .5, ch = 'in') => { zero(n, ch); go(n, ch, t, t + d, 0, 1, 'eout'); };
  /** gone at t (fades over d) */
  const hide = (n, t, d = .35) => { for (const id of [].concat(n)) { zero(id, 'at.a', 1); go(id, 'at.a', t, t + d, 1, 0); } };
  /** a channel held at a until t0, then to b by t1 */
  const ramp = (n, ch, t0, t1, a = 0, b = 1, e = 'eio') => { zero(n, ch, a); go(n, ch, t0, t1, a, b, e); };
  const pulse = (n, t, s = 1.05) => { zero(n, 'at.sc', 1); k(n, 'at.sc', t - .25, 1); k(n, 'at.sc', t + .2, s, 'eout'); k(n, 'at.sc', t + .9, 1, 'eio'); };
  N('camera', 'camera', cam, { x: 0, y: 0 }, { view: [800, 450, 1] });
  N('paper', 'paper', 'Cream graph paper.', { x: 800, y: 450 }, {}, { space: 'screen' });
  const done = (notes) => ({ key: `${id}@ledger`, graph: X.done(notes) });
  return { X, T, E, S, k, go, N, show, hide, ramp, pulse, done, L: X.L, beat: X.beat };
}
