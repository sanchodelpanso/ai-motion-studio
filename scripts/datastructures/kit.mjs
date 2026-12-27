// The scene kit for "Every Data Structure": a scene is a model of elements (the ds part draws them) changed step by step,
// each step snapped as a state on a spoken word. The stage moves from one state to the next over `dur` seconds.
//   const S = scene('ten'); S.put(...); S.snap(S.w('names')); ...; return S.done(notes)
// Coordinates are frame px (1600 × 900) at the home shot.
import { take } from '../sff/kit.mjs';
export const BOARD = 'every-data-structure';
export const HOME = [0, 240, 0, 0, 0, 3000, 20, 900];
const DN = ['10', '10,000', '1,000,000', '100,000,000', '1,000,000,000', '10,000,000,000'];
const DP = ['a family chat', 'a small town', 'a city', 'a country', 'the biggest apps', 'more than people'];
export const lat = (v) => v < 1e-6 ? `${+(v * 1e9).toPrecision(2)} ns` : v < 1e-3 ? `${+(v * 1e6).toPrecision(2)} µs` : v < 1 ? `${+(v * 1e3).toPrecision(2)} ms` : `${+v.toPrecision(2)} s`;
export const tagW = (t, s = 24) => String(t).replace(/…/g, '...').length * s * 0.6 + s;

export function scene(id, o = {}) {
  const X = take(process.env.DRY ? '../renders/dry/every-data-structure' : BOARD, id), V = X.V, M = new Map(), states = [], times = [];
  let cur = 0;
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  /** the next time `word` is said from the cursor on (the cursor moves to it); w0 searches from the start */
  const find = (word, after) => { const want = [].concat(word).map(norm); const v = V.find(x => x.t >= after - 1e-6 && want.includes(norm(x.said))); if (!v) throw new Error(`"${want}" is not said in ${id} after ${after.toFixed(2)}: ${V.filter(x => x.t >= after - 1e-6).slice(0, 40).map(x => x.said).join(' ')}`); return v; };
  const S = { X, L: X.L, V, M };
  S.w = (word) => { const v = find(word, cur); cur = v.t + 0.01; return v.t; };
  S.we = (word) => { const v = find(word, cur); cur = v.t + 0.01; return v.e; };
  S.w0 = (word) => find(word, 0).t;
  S.part = (pid) => X.P(pid);
  S.put = (...els) => { for (const e of els.flat(5)) if (e) M.set(e.id, e); return S; };
  S.set = (eid, ch) => { const e = M.get(eid); if (!e) throw new Error(`no element ${eid} in ${id}`); M.set(eid, { ...e, ...ch }); return S; };
  S.each = (pre, f) => { for (const [k, e] of M) if (k.startsWith(pre)) M.set(k, { ...e, ...f(e) }); return S; };
  S.del = (...ids) => { for (const d of ids.flat()) { if (d.endsWith('*')) { for (const k of [...M.keys()]) if (k.startsWith(d.slice(0, -1))) M.delete(k); } else M.delete(d); } return S; };
  S.has = (eid) => M.has(eid);
  S.get = (eid) => M.get(eid);
  /** snap the model as a state reached at t (the move starts 0.25 s before t and takes dur) */
  S.snap = (t, dur = 0.7) => { states.push([...M.values()].map(e => ({ ...e }))); times.push([t, dur]); return S; };
  // ── the stage's fixed things ──
  S.chip = (t) => S.put({ id: 'chip', k: 'chip', x: 44, y: 58, t, s: 30 });
  S.dial = (i, hot = 0, n) => S.put({ id: 'dial', k: 'dial', i, t: n ?? DN[Math.round(i)], place: DP[Math.round(Math.min(5, i))], hot });
  S.lat = (v, label) => S.put({ id: 'meter', k: 'meter', lv: Math.log10(v), t: lat(v), label: label ?? 'latency' });
  /** the answer tags under the chip: name, answer (hot = orange) */
  S.tags = (name, ans, hot = 1) => { S.del('tagN', 'tagA'); if (name != null) S.put({ id: 'tagN', k: 'tag', x: 44, y: 132, t: name, s: 28 }); if (ans != null) S.put({ id: 'tagA', k: 'tag', x: 44 + (name != null ? tagW(name, 28) + 14 : 0), y: 132, t: ans, hot, s: 28 }); return S; };
  /** a strip of cells: items [{key, t, hot, ptr, p, q, n, page}] (a string is {t}); o: x0, y (top), w, h, label, a0 (first number) */
  S.strip = (pre, items, o = {}) => {
    const w = o.w ?? 96, h = o.h ?? 84, y = o.y ?? 690, n = items.length, x0 = o.x0 ?? Math.round(800 - n * w / 2 + (o.dx ?? 50));
    S.del(pre + '*');
    items.forEach((it, i) => { const c = typeof it === 'string' ? { t: it } : it; const { key, ...rest } = c; S.put({ id: `${pre}${key ?? i}`, k: 'cell', x: x0 + i * w, y, w, h, n: String((o.a0 ?? 0) + i), ...rest }); });
    if (o.label !== false) S.put({ id: `${pre}~label`, k: 'cap', x: x0 - 20, y: y + h / 2, t: o.label ?? 'memory', align: 'right', s: 17 });
    return { x: (i) => x0 + i * w + w / 2, top: y, bot: y + h, x0, w, h };
  };
  /** the leap from cell centre a to cell centre b above a strip (under: below it) */
  S.leap = (eid, g, a, b, o = {}) => S.put({ id: eid, k: 'arc', x0: g.x(a), y0: o.under ? g.bot + 34 : g.top - 6, x1: g.x(b), y1: o.under ? g.bot + 34 : g.top - 6, lift: o.lift ?? Math.min(70, 16 + Math.abs(g.x(b) - g.x(a)) * 0.1) * (o.under ? -1 : 1), col: o.col ?? 'line', t: o.t, lw: o.lw, dash: o.dash });
  S.flag = (eid, g, i, t, o = {}) => S.put({ id: eid, k: 'txt', x: g.x(i), y: g.bot + 62, t, s: 18, face: 'strong', col: o.col ?? 'ink' }, { id: eid + ':l', k: 'line', x0: g.x(i), y0: g.bot + 46, x1: g.x(i), y1: g.bot + 30, head: true, hs: 8, lw: 2.2, col: o.col ?? 'ink' });
  /** keys and the take */
  S.done = (notes, o2 = {}) => {
    X.node({ id: 'camera', type: 'camera', params: { orbit: HOME }, about: 'the flat front view of the whole stage, drifting in a little' });
    X.node({ id: 'ds', type: 'ds', params: { spec: JSON.stringify({ states }) }, about: `the stage: ${states.length} states` });
    X.key('camera', 'orbit', 0, o2.from ?? HOME); X.key('camera', 'orbit', X.L, o2.to ?? [0, 240, 0, 0, 0, 3000, 20, 884], 'linear');
    X.key('ds', 'b', 0, 0);
    let last = 0;
    times.forEach(([t, dur], i) => { if (!i) return; const t0 = Math.max(last + 0.02, Math.min(t - 0.25, X.L - dur - 0.05)), t1 = Math.min(X.L - 0.02, t0 + dur); X.key('ds', 'b', t0, i - 1); X.key('ds', 'b', t1, i, 'eio'); last = t1; });
    const g = X.done(notes, { transition: o2.transition ?? { kind: 'dissolve', length: 0.8 } });
    g.dim = '3d';
    for (const n of g.instances) n.at = { x: 0, y: 0, z: 0, a: 1, rot: 0, sc: 1, ...(n.at ?? {}) };
    return { key: `${id}@ds`, graph: g };
  };
  return S;
}
