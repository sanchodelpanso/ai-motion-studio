// The take kit without words (scripts/sff/kit.mjs's take(), for a sample or a template with times in seconds): nodes,
// keys, the sorting simulation, notes per moment. done() gives the take.
import { readFileSync } from 'node:fs';
const EASE = { linear: p => p, eio: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, eout: p => 1 - Math.pow(1 - p, 3), ein: p => p * p * p };
export const SIM = new Function(`${readFileSync(new URL('./sim/sorts.js', import.meta.url), 'utf8')}; return { SORT_INPUT, SORT_RUN, SORT_PLACED, SORTS };`)();
export function take(L, scene = '__sample') {
  const I = [], K = new Map(), NOTES = [];
  const S = { L, I, K, NOTES, SIM };
  S.node = (o) => { if (I.some(x => x.id === o.id)) throw new Error(`two nodes ${o.id}`); I.push({ params: {}, ch: {}, about: `${o.id}: ${o.type} (a sample)`, ...o, at: { x: 0, y: 0, z: 0, a: 1, rot: 0, sc: 1, ...o.at } }); return o.id; };
  S.key = (id, ch, t, v, e) => { const k = `${id}|${ch}`; if (!K.has(k)) K.set(k, []); const tt = +Math.max(0, Math.min(L, t)).toFixed(3); K.get(k).push(e ? [tt, v, e] : [tt, v]); };
  S.go = (id, ch, t0, t1, a, b, e = 'eio') => { S.key(id, ch, t0, a); S.key(id, ch, t1, b, e); };
  S.note = (t, text) => { NOTES.push([t, text]); NOTES.sort((a, b) => a[0] - b[0]); };
  S.at = (id, ch, t) => {
    const pts = [...(K.get(`${id}|${ch}`) ?? [])].sort((a, b) => a[0] - b[0]); if (!pts.length) return undefined;
    if (t <= pts[0][0]) return pts[0][1]; if (t >= pts.at(-1)[0]) return pts.at(-1)[1];
    const i = pts.findIndex(q => q[0] >= t), [ta, a] = pts[i - 1], [tb, b, e] = pts[i], f = EASE[e ?? 'linear'](tb > ta ? (t - ta) / (tb - ta) : 1);
    return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * f) : a + (b - a) * f;
  };
  S.done = (notes) => {
    const clips = [...K.entries()].map(([k, pts], n) => {
      const [target, channel] = k.split('|'); pts.sort((a, b) => a[0] - b[0]);
      if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
      let last = 0;
      const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
      return { id: `${target}-${channel.replace(/\W/g, '')}-k${n + 1}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' };
    });
    return { scene, length: L, dim: '3d', transition: { kind: 'cut', length: 0 }, instances: I, clips, made: { by: 'hand', at: Date.now(), notes } };
  };
  return S;
}
