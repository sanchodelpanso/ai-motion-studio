// Shared by the row chapters' takes (4 on): the board, the simulation, the flat camera, the stage's defaults, the
// rule tag, the end of a take (a dissolve in, 0.8 s). The row stands at x 0 round the origin: a place k at x PX(k).
import { readFileSync } from 'node:fs';
import { take } from '../../sff/kit.mjs';
export { P } from '../kit.mjs';
export const BOARD = 'every-sorting-algorithm-raced';
export const SIM = new Function(`${readFileSync(new URL('../sim/sorts.js', import.meta.url), 'utf8')}; return { SORT_INPUT, SORT_RUN };`)();
export const FLAT = (x, y, H) => [+x.toFixed(1), +y.toFixed(1), 0, 0, 0, 2400, 24, H];
export const PX = (k, n = 32) => (k - (n - 1) / 2) * 24;
/** the row with its chips, counter and memo; the row and a half-size row under it; close on places a…b */
export const WIDE = FLAT(10, 150, 650), BOTH = FLAT(10, 40, 820), CLOSE = (a, b, H = 470, y = 130) => FLAT((PX(a) + PX(b)) / 2, y, H);
export const run = (algo, kind = 'shuffled', n = 32) => SIM.SORT_RUN(algo, SIM.SORT_INPUT(n, 5, kind));
/** a stage row's params: flat, tall, front plane */
export const ROW = (algo, extra = {}) => ({ algo, kind: 'shuffled', n: 32, seed: 5, tall: 8, plane: 'front', verdictAs: 'word', ...extra });
/** every stage channel a take may move, with its value at the take's start */
export const ROW0 = { in: 1, name: 0, meter: 1, tick: 0, hot: 0, values: 0, index: 0, ptr: 0, bracket: 0, arcs: 0, frame: 0, lift: 0, pause: 0, wave: 0, loop: 0, follow: 0, verdict: 0, sides: 0, flag: 0, floor: 0, m1: 0, m2: 0, m3: 0, tally: 0, travel: 0, marked: 0, links: 0, rename: 0 };
export function start(sceneId) {
  const X = take(BOARD, sceneId), k = (id, ch, t, v, e) => X.key(id, ch, t, v, e);
  const init = (id, over = {}) => { for (const [c, v] of Object.entries({ ...ROW0, ...over })) k(id, c, 0, v); };
  // a channel from where it is to v over [t0, t1] (its value before t0 must be keyed already)
  const to = (id, ch, t0, t1, a, b, e = 'eio') => { k(id, ch, t0, a); k(id, ch, t1, b, e); };
  return { X, T: X.T, L: X.L, k, init, to, go: X.go };
}
export const SLOW = ['ptr', 'bracket', 'verdict', 'lift', 'pause', 'values', 'index'];
export function finish(X, key, notes, transition = { kind: 'dissolve', length: 0.8 }) {
  const g = X.done(notes, { transition });
  g.dim = '3d';
  for (const n of g.instances) n.at = { x: 0, y: 0, z: 0, a: 1, rot: 0, sc: 1, ...(n.at ?? {}) };
  if (X.chase) chase(g, X.chase);
  return { key, graph: g };
}
/** race 1's counts, the textbook sorts in the order the video meets them (the chase tracker's rows) */
export const CHASE = [['bubble', 496], ['selection', 496], ['insertion', 278], ['shell', 149], ['merge', 122], ['quick', 138], ['heap', 224]];
/** the chase tracker on a take's graph: the sorts met before this scene, and this scene's own (`add`) slotting in at
 * `at` (default: when `target`'s tick first reaches its count); `upto` for a scene that adds none; `hide` [[t0, t1]…] */
export function chase(g, { add, upto, at, target = 'row', hide = [] }) {
  const L = g.length, i = CHASE.findIndex(([n]) => n === (add ?? upto)), f = (t) => +Math.min(1, Math.max(0, t / L)).toFixed(6);
  const rows = CHASE.slice(0, add ? i : i + 1).map(([n, v]) => `${n}:${v}`).join(','), mine = add ? `${add}:${CHASE[i][1]}` : '';
  let t = at;
  if (add && t == null) { const c = g.clips.find(c => c.target === target && c.channel === 'tick'), q = c?.keys.find(q => q[1] >= CHASE[i][1] - 1e-6); t = q ? q[0] * L : L - 2.5; }
  g.instances.push({ id: 'chase', type: 'chase', about: 'The chase tracker: race 1\'s counts so far under the ? lane\'s 114, in the frame\'s lower right corner.', means: 'which textbook sort comes closest to the ? lane', params: { rows, add: mine, q: 114 }, at: { x: 0, y: 0, z: 0, a: 1, rot: 0, sc: 1 } });
  const clip = (channel, keys) => ({ id: `chase-${channel}-k1`, target: 'chase', verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
  const inK = [[0, 1]]; for (const [a, b] of hide) { inK.push([f(a - 0.35), 1], [f(a), 0, 'eio']); if (b < L) inK.push([f(b), 0], [f(b + 0.35), 1, 'eio']); }
  g.clips.push(clip('in', inK));
  g.clips.push(clip('add', add ? [[0, 0], [f(t + 0.15), 0], [f(t + 0.95), 1, 'eio']] : [[0, 0]]));
  return g;
}
/** the rule tag over the row (as scenes 2 and 3 had it) */
export const rule = (X, id, text, at = {}) => X.node({ id, type: 'pill', about: 'The rule tag above the row.', means: 'the algorithm in one line', at: { x: -130, y: 392, z: 0, ...at }, params: { text, size: 20, dark: 0 } });
