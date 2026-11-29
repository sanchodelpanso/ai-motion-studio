// The staging kit for Statistics for Finance, episode 1 (board sff-1-is-the-stock-market-random): a 2D take per scene,
// its nodes and keys laid on the voice's real word times (renders/voice/<board>/), written as plain motion-graph data.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const BOARD = 'sff-1-is-the-stock-market-random';
export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');

/** Each word of a scene's voice: {said, t, e} in scene seconds. */
export function voiceWords(scene) {
  const dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8')), out = [];
  for (const c of man.clips.filter(c => c.id.startsWith(`${scene.id}__`))) {
    const f = path.join(dir, `clip-${c.id}.align.json`);
    if (!existsSync(f)) throw new Error(`no word times for ${c.id}`);
    const a = JSON.parse(readFileSync(f, 'utf8'));
    // words from the characters: split on spaces, a word from its first character's start to its last's end
    let word = '', t0 = null, t1 = 0;
    const flush = () => { const said = word.toLowerCase().replace(/[^a-z0-9'’-]+/g, ''); if (said) out.push({ part: c.id.split('__')[1], said, text: word, t: +(c.start - scene.start + t0).toFixed(3), e: +(c.start - scene.start + t1).toFixed(3) }); word = ''; t0 = null; };
    a.characters.forEach((ch, i) => { if (/\s/.test(ch)) { flush(); return; } if (t0 === null) t0 = a.starts[i]; word += ch; t1 = a.ends[i]; });
    flush();
  }
  return out;
}

const EASE = { linear: p => p, ein: p => p * p * p, eout: p => 1 - Math.pow(1 - p, 3), eio: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, expo: p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p) };

/** A take of one scene: X.T(word, nth) / X.E(word, nth) the word's start / end; X.node, X.key, X.beat; X.done() the graph. */
export function take(sceneId) {
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
  const scene = doc.scenes.find(s => s.id === sceneId); if (!scene) throw new Error(`no scene ${sceneId}`);
  const L = +(scene.end - scene.start).toFixed(3), V = voiceWords(scene);
  const find = (word, nth, part) => { let seen = 0; const w = V.find(x => x.said === word && (!part || x.part === part) && seen++ === nth); if (!w) throw new Error(`"${word}" (${nth}${part ? ' in ' + part : ''}) is not spoken in ${sceneId}: ${V.map(x => x.said).join(' ')}`); return w; };
  const parts = {}; for (const w of V) { const p = parts[w.part] ??= { t: w.t, e: w.e }; p.e = w.e; }
  const I = [], K = new Map(), BEATS = [], ALLOW = [];
  const X = { doc, scene, L, V, I, K, BEATS, ALLOW, parts };
  X.T = (word, nth = 0, part) => find(word, nth, part).t;
  X.E = (word, nth = 0, part) => find(word, nth, part).e;
  /** a sentence's first word start and last word end */
  X.P = (id) => parts[id] ?? (() => { throw new Error(`no part ${id} in ${sceneId}`); })();
  X.node = (o) => { if (I.some(x => x.id === o.id)) throw new Error(`two nodes ${o.id}`); I.push({ params: {}, ...o, at: { x: 0, y: 0, a: 1, rot: 0, sc: 1, ...o.at } }); return o.id; };
  /** a key: the channel of node id is v at t (eased into it by e) */
  X.key = (id, ch, t, v, e) => { const k = `${id}|${ch}`; if (!K.has(k)) K.set(k, []); const tt = +Math.max(0, Math.min(L, t)).toFixed(3); K.get(k).push(e ? [tt, v, e] : [tt, v]); };
  /** a channel moves from a to b between t0 and t1 */
  X.go = (id, ch, t0, t1, a, b, e = 'eio') => { X.key(id, ch, t0, a); X.key(id, ch, t1, b, e); };
  X.beat = (t, ids, why) => { BEATS.push({ t: +t.toFixed(3), ids: [].concat(ids), ...(why && { why }) }); };
  X.allow = (key, why) => { ALLOW.push({ key, why }); };
  X.done = (notes, o = {}) => {
    const clips = [...K.entries()].map(([k, pts], n) => {
      const [target, channel] = k.split('|'); pts.sort((a, b) => a[0] - b[0]);
      if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
      let last = 0;
      const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
      return { id: `${target}-${channel.replace(/\W/g, '')}-k${n + 1}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' };
    });
    const beats = [...BEATS].sort((a, b) => a.t - b.t), focus = beats.map((b, i) => ({ at: [b.t, +(beats[i + 1]?.t ?? L).toFixed(3)], ids: b.ids, ...(b.why && { why: b.why }) })).filter(f => f.at[1] > f.at[0]);
    return { scene: sceneId, length: L, transition: o.transition ?? { kind: 'cut', length: 0 }, instances: I, clips, ...(focus.length && { focus }), ...(ALLOW.length && { allow: ALLOW }), made: { by: 'hand', at: Date.now(), notes } };
  };
  /** a channel's value at t from the keys laid so far */
  X.at = (id, ch, t) => {
    const pts = [...(K.get(`${id}|${ch}`) ?? [])].sort((a, b) => a[0] - b[0]); if (!pts.length) return undefined;
    if (t <= pts[0][0]) return pts[0][1]; if (t >= pts.at(-1)[0]) return pts.at(-1)[1];
    const i = pts.findIndex(q => q[0] >= t), [t0, a] = pts[i - 1], [t1, b, e] = pts[i], f = EASE[e ?? 'linear'](t1 > t0 ? (t - t0) / (t1 - t0) : 1);
    return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * f) : a + (b - a) * f;
  };
  return X;
}
