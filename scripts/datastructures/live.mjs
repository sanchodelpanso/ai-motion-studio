// The scene kit of the restaged stage ("One app, breaking"; part `live`): a scene is a model of elements changed step
// by step, each step snapped as a state on a spoken word; the stage moves from one state to the next over `dur`.
//   const S = scene('the-flood'); S.put(...); S.snap(S.w('request'), 0.8); ...; return S.done(notes)
// Coordinates are frame px (1600 × 900); elements with wd: 1 live in the world, which S.view(ox, oy, zoom) moves.
import { take } from '../sff/kit.mjs';
export const BOARD = process.env.DSBOARD ?? 'every-data-structure-pilot';
export const HOME = [0, 240, 0, 0, 0, 3000, 20, 900];
export function scene(id) {
  const X = take(BOARD, id), V = X.V, M = new Map(), states = [], times = [];
  let cur = 0;
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const find = (word, after) => { const want = [].concat(word).map(norm); const v = V.find(x => x.t >= after - 1e-6 && want.includes(norm(x.said))); if (!v) throw new Error(`"${want}" is not said in ${id} after ${after.toFixed(2)}: ${V.filter(x => x.t >= after - 1e-6).slice(0, 40).map(x => x.said).join(' ')}`); return v; };
  const S = { X, L: X.L, V, M };
  /** the next time `word` is said from the cursor on (the cursor moves past it): keep the time to use it twice */
  S.w = (word) => { const v = find(word, cur); cur = v.t + 0.01; return v.t; };
  S.put = (...els) => { for (const e of els.flat(5)) if (e) M.set(e.id, e); return S; };
  S.set = (eid, ch) => { const e = M.get(eid); if (!e) throw new Error(`no element ${eid} in ${id}`); M.set(eid, { ...e, ...ch }); return S; };
  S.each = (pre, f) => { for (const [k, e] of M) if (k.startsWith(pre)) M.set(k, { ...e, ...f(e) }); return S; };
  S.del = (...ids) => { for (const d of ids.flat()) { if (d.endsWith('*')) { for (const k of [...M.keys()]) if (k.startsWith(d.slice(0, -1))) M.delete(k); } else M.delete(d); } return S; };
  S.get = (eid) => M.get(eid);
  /** draw these last (over a veil put before them) */
  S.raise = (...ids) => { for (const d of ids) { const e = M.get(d); if (e) { M.delete(d); M.set(d, e); } } return S; };
  /** snap the model as a state reached at t: the move starts `lead` before t and takes dur */
  S.snap = (t, dur = 0.7, lead = 0.25) => { states.push([...M.values()].map(e => ({ ...e }))); times.push([t - lead, dur]); return S; };
  S.view = (ox, oy, z) => S.put({ id: 'view', k: 'view', fx: 0, fy: 0, ox, oy, lz: Math.log(z) });
  /** the camera: the world point (fx, fy) sits at the screen point (ax, ay), zoomed z: a move between two of these keeps its subject in frame */
  S.cam = (fx, fy, z, ax = 800, ay = 450) => S.put({ id: 'view', k: 'view', fx, fy, ox: ax, oy: ay, lz: Math.log(z) });
  /** dim the frame but one window (screen px); S.veil() lifts it. Put it after what it should dim: later elements of the same layer stay lit */
  S.veil = (x, y, w, h, v = 0.8) => { M.delete('veil'); if (x !== undefined) M.set('veil', { id: 'veil', k: 'veil', x, y, w, h, v }); return S; };
  S.chip = (t) => t ? S.put({ id: 'chip', k: 'chip', x: 44, y: 58, t, s: 30 }) : S.del('chip');
  S.done = (notes, o2 = {}) => {
    X.node({ id: 'camera', type: 'camera', params: { orbit: HOME }, about: 'the flat front view of the whole stage, drifting in a little' });
    X.node({ id: 'stage', type: 'live', params: { spec: JSON.stringify({ states }) }, about: `the stage: ${states.length} states` });
    X.key('camera', 'orbit', 0, HOME); X.key('camera', 'orbit', X.L, HOME, 'linear');
    X.key('stage', 't', 0, 0); X.key('stage', 't', X.L, X.L, 'linear');
    X.key('stage', 'b', 0, 0);
    let last = 0;
    times.forEach(([t, dur], i) => { if (!i) return; const t0 = Math.max(last + 0.02, Math.min(t, X.L - dur - 0.05)), t1 = Math.min(X.L - 0.02, t0 + dur); X.key('stage', 'b', t0, i - 1); X.key('stage', 'b', t1, i, 'eio'); last = t1; });
    const g = X.done(notes, { transition: o2.transition ?? { kind: 'dissolve', length: 0.8 } });
    g.dim = '3d';
    for (const n of g.instances) n.at = { x: 0, y: 0, z: 0, a: 1, rot: 0, sc: 1, ...(n.at ?? {}) };
    return { key: `${id}@live`, graph: g, times: times.map(([t, d]) => +(t + d).toFixed(2)) };
  };
  return S;
}
