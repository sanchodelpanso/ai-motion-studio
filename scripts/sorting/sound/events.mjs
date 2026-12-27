// The sorting video's sound events: every take built offline (scripts/sorting/takes/*.mjs), its channels sampled, and
// what happens on screen turned into timed events for the stem renderer (render.py). A row's comparisons come from the
// simulation (sim/sorts.js): which two values were compared at each tick, and whether anything moved.
//   node --import tsx scripts/sorting/sound/events.mjs [take…]   → renders/sound-src/every-sorting-algorithm-raced/<scene>.json
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..'), HERE = path.join(ROOT, 'scripts/sorting');
const BOARD = 'every-sorting-algorithm-raced', OUT = path.join(ROOT, 'renders/sound-src', BOARD);
const SIM = new Function(`${readFileSync(path.join(HERE, 'sim/sorts.js'), 'utf8')}\nreturn { SORT_RUN, SORT_INPUT };`)();
const TAKES = ['01-the-race', '02-the-stage', '03-bubble-sort', '04-selection-sort', '05-insertion-sort', '06-the-rematch', '07-shell-sort',
  '08-merge-sort', '09-quick-sort', '10-heap-sort', '11-the-mystery-lane', '12-the-curves', '13-the-floor'];
const EASE = { linear: p => p, ein: p => p * p * p, eout: p => 1 - Math.pow(1 - p, 3), eio: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, expo: p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p) };
const DT = 1 / 1000;
const runs = new Map(), runOf = (algo, n, seed, kind, every = 1) => { const k = `${algo}|${n}|${seed}|${kind}|${every}`; if (!runs.has(k)) runs.set(k, SIM.SORT_RUN(algo, SIM.SORT_INPUT(n, seed, kind), every)); return runs.get(k); };

/** A channel's value at t, as the player eases it between keys (keys at shares of the take's length). */
function channels(graph) {
  const L = graph.length, map = new Map();
  for (const c of graph.clips) map.set(`${c.target}|${c.channel}`, c.keys);
  const at = (id, ch, t, d) => {
    const keys = map.get(`${id}|${ch}`); if (!keys) return d;
    const f = t / L; if (f <= keys[0][0]) return keys[0][1]; const last = keys[keys.length - 1]; if (f >= last[0]) return last[1];
    let i = 1; while (keys[i][0] < f) i++;
    const [f0, a] = keys[i - 1], [f1, b, e] = keys[i]; if (typeof a !== 'number' || typeof b !== 'number') return f < f1 ? a : b;
    return a + (b - a) * EASE[e ?? 'linear'](f1 > f0 ? (f - f0) / (f1 - f0) : 1);
  };
  return { at, has: (id, ch) => map.has(`${id}|${ch}`), L };
}
/** Each time a channel passes a whole number going up (or a threshold, for on/off channels): [time, the number]. */
function crossings(C, id, ch, { from = 0, to = C.L, d = 0, step = 1, offset = 0 } = {}) {
  if (!C.has(id, ch)) return [];
  const out = []; let prev = C.at(id, ch, from, d);
  for (let t = from + DT; t <= to + 1e-9; t += DT) {
    const v = C.at(id, ch, t, d), a = Math.floor((prev - offset) / step), b = Math.floor((v - offset) / step);
    if (b > a) for (let k = a + 1; k <= b; k++) { const x = k * step + offset, f = v > prev ? (x - prev) / (v - prev) : 1; out.push([+(t - DT + DT * f).toFixed(4), k]); }
    prev = v;
  }
  return out;
}
const rises = (C, id, ch, thr = 0.5) => crossings(C, id, ch, { step: 1, offset: thr - 1 }).filter(([, k]) => k === 1).map(([t]) => t);

function sceneEvents(graph, words) {
  const C = channels(graph), E = [], add = (t, kind, o = {}) => { if (t >= 0 && t <= C.L) E.push({ t: +t.toFixed(4), kind, ...o }); };
  for (const inst of graph.instances) {
    const id = inst.id, p = inst.params ?? {}, type = inst.type;
    if (type === 'stage') {
      const algo = p.algo || 'bubble', n = p.n || 32, run = runOf(algo, n, p.seed || 5, p.kind || 'shuffled');
      const visible = (t) => C.at(id, 'in', t, 1) > 0.3 && C.at(id, 'at.a', t, 1) > 0.3;
      let held = -1;
      for (const [t, k] of crossings(C, id, 'tick')) {
        const i = k - 1; if (i < 0 || i >= run.ticks || !visible(t)) continue;
        const pi = run.pairs[2 * i], pj = run.pairs[2 * i + 1], fr = (q, x) => run.frames[q * n + x];
        const va = fr(i, pi), vb = fr(i, pj), moved = i + 1 < run.frames.length / n && [...Array(n).keys()].some(x => fr(i, x) !== fr(i + 1, x));
        const h = run.held[i], hop = algo === 'selection' && h !== held; held = h;
        add(t, 'cmp', { v: Math.max(va, vb), w: Math.min(va, vb), n, pan: ((pi + pj) / 2 - (n - 1) / 2) / (n - 1), moved, span: Math.abs(pi - pj), hop, node: id, algo, small: (inst.at?.sc ?? 1) < 0.8 || id === 'row2' || id === 'row64' });
      }
      for (const t of rises(C, id, 'in')) add(t, 'appear', { node: id });
      // the row sorted: its last comparison made (the hero wash across it, where the take shows one, is the same moment)
      for (const [t, k] of crossings(C, id, 'tick')) if (k === run.ticks && visible(t)) add(t + 0.05, 'finish', { n, node: id, soft: !!(inst.at?.sc < 0.8 || id === 'row2' || id === 'row64') });
      for (const t of rises(C, id, 'wave', 0.1)) add(t, 'finish', { n, node: id, soft: true, wave: true });
      for (const ch of ['loop']) for (const t of rises(C, id, ch)) add(t, 'circle', { node: id });
      for (const ch of ['flag', 'flagUp']) for (const t of rises(C, id, ch)) add(t, 'latch', { node: id });
      for (const t of rises(C, id, 'floorHot')) add(t, 'motif', { node: id });
      // the floor mark pencilled in (its dashes drawn out), and its ? coming into focus (floorA up to sharp: the ? named)
      for (const t of rises(C, id, 'floor', 0.05)) add(t, 'scratch', { dur: 0.6, node: id });
      for (const t of rises(C, id, 'floorA', 0.7)) add(t, 'motif', { node: id, said: true });
      for (const t of rises(C, id, 'rename')) add(t, 'flip', { node: id });
      for (const t of rises(C, id, 'marked')) add(t, 'tap', { node: id });
      for (const ch of ['m1', 'm2', 'm3', 'tally']) for (const t of rises(C, id, ch)) add(t, 'tap', { node: id, soft: true });
      // the travel arcs draw in pencil
      if (C.has(id, 'travel')) { const r = crossings(C, id, 'travel', { step: 0.05 }); if (r.length) add(r[0][0], 'scratch', { dur: Math.max(0.4, r.at(-1)[0] - r[0][0]), node: id }); }
    } else if (type === 'race') {
      const R = { n: 32, seed: 5, algos: ['bubble', 'selection', 'insertion', 'shell', 'heap', 'quick', 'merge', 'tim'] };
      for (const [ch, kind] of [['tick', 'shuffled'], ['tick2', 'almost']]) {
        const rs = R.algos.map(a => runOf(a, R.n, R.seed, kind));
        const cr = crossings(C, id, ch); if (!cr.length || cr.at(-1)[0] - cr[0][0] < 0.5) continue;
        for (const [t, k] of cr) rs.forEach((run, lane) => {
          const i = k - 1; if (i >= run.ticks) return;
          const pi = run.pairs[2 * i], pj = run.pairs[2 * i + 1], v = Math.max(run.frames[i * 32 + pi], run.frames[i * 32 + pj]);
          add(t, 'cmp', { v, n: 32, pan: ((pi + pj) / 2 - 15.5) / 31 * 0.6, lane, race: true, node: id });
          if (k === run.ticks) add(t, 'done', { lane, place: rs.filter(r => r.ticks < run.ticks).length + 1, mystery: lane === 7, race: ch });
        });
      }
      for (let i = 0; i < 8; i++) { for (const t of rises(C, id, `r${i}`)) add(t, 'tap', { node: id, soft: true }); for (const t of rises(C, id, `s${i}`)) add(t, 'tap', { node: id }); }
      for (const t of rises(C, id, 'grow', 0.05)) add(t, 'cascade', { node: id });
      for (const t of rises(C, id, 'growQ', 0.05)) add(t, 'cascade', { node: id, lone: true });
      for (const t of rises(C, id, 'deal', 0.05)) add(t, 'cascade', { node: id, lift: true });
      for (const t of rises(C, id, 'flash')) add(t, 'chord', { node: id });
      for (const t of rises(C, id, 'flashB')) add(t, 'finish', { n: 32, node: id, soft: true });
      for (const ch of ['loopC', 'loopR', 'loopQ']) for (const t of rises(C, id, ch)) add(t, 'circle', { node: id });
      for (const [t] of crossings(C, id, 'logos')) add(t, 'pop', { node: id });
    } else if (type === 'flights') {
      for (const t of rises(C, id, 'press')) add(t, 'click', { node: id });
      for (const t of rises(C, id, 'sorted', 0.05)) add(t, 'snap', { node: id });
      for (const t of rises(C, id, 'fold', 0.05)) add(t, 'whoosh', { node: id });
      for (const t of rises(C, id, 'in')) add(t, 'appear', { node: id });
      if (C.has(id, 'spin')) { let on = null; for (let t = 0; t <= C.L; t += 0.02) { const moving = Math.abs(C.at(id, 'spin', t + 0.02, 0) - C.at(id, 'spin', t, 0)) > 1e-4; if (moving && on === null) on = t; if (!moving && on !== null) { add(on, 'spinner', { dur: t - on }); on = null; } } if (on !== null) add(on, 'spinner', { dur: C.L - on }); }
    } else if (type === 'stopwatch') {
      for (const t of rises(C, id, 'press')) add(t, 'watch', { node: id });
      for (const t of rises(C, id, 'in')) add(t, 'appear', { node: id });
      if (C.has(id, 'secs')) { const cr = crossings(C, id, 'secs', { step: p.fmt === 'mmss' ? 20 : 1e9 }); if (cr.length > 2) add(cr[0][0], 'ticking', { dur: cr.at(-1)[0] - cr[0][0], node: id }); }
    } else if (type === 'pill') {
      for (const t of rises(C, id, 'in')) add(t, id === 'fact' ? 'drop' : 'tap', { node: id, soft: true });
    } else if (type === 'logos') {
      for (const [t] of crossings(C, id, 'in', { step: 0.5, offset: 0.25 })) add(t, 'pop', { node: id });
    } else if (type === 'code') {
      for (const t of rises(C, id, 'in')) add(t, 'keys', { node: id });
    } else if (type === 'board') {
      for (const t of rises(C, id, 'in')) add(t, 'appear', { node: id });
      for (const [t] of crossings(C, id, 'rows')) add(t, 'stack', { node: id });
      for (const t of rises(C, id, 'flip')) add(t, 'flip', { node: id });
      for (const ch of ['hot', 'hot2']) for (const t of rises(C, id, ch)) add(t, 'motif', { node: id });
      for (const ch of ['loop', 'loop2']) for (const t of rises(C, id, ch)) add(t, 'circle', { node: id });
    } else if (type === 'tiers') {
      const run = runOf('merge', p.n || 32, p.seed || 5, p.kind || 'shuffled');
      for (const [t, k] of crossings(C, id, 'split')) add(t, 'fold', { level: k, node: id });
      for (const [t, k] of crossings(C, id, 'tick')) { const i = k - 1; if (i >= run.ticks) continue; const pi = run.pairs[2 * i], pj = run.pairs[2 * i + 1]; add(t, 'cmp', { v: Math.max(run.frames[i * 32 + pi], run.frames[i * 32 + pj]), n: 32, pan: ((pi + pj) / 2 - 15.5) / 31, moved: true, node: id, algo: 'merge' }); }
      for (const t of rises(C, id, 'ghost')) add(t, 'whoosh', { node: id, soft: true });
      for (const t of rises(C, id, 'loop')) add(t, 'circle', { node: id });
      for (const ch of ['m1', 'm2']) for (const t of rises(C, id, ch)) add(t, 'tap', { node: id, soft: true });
    } else if (type === 'heap') {
      const run = runOf('heap', p.n || 32, p.seed || 5, p.kind || 'shuffled'), n = run.n;
      for (const t of rises(C, id, 'tree', 0.05)) add(t, 'sweep', { node: id, dur: 1.4 });
      for (const [t, k] of crossings(C, id, 'tick')) {
        const i = k - 1; if (i >= run.ticks) continue; const pi = run.pairs[2 * i], pj = run.pairs[2 * i + 1], fr = (q, x) => run.frames[q * n + x];
        const moved = i + 1 < run.frames.length / n && [...Array(n).keys()].some(x => fr(i, x) !== fr(i + 1, x));
        add(t, 'cmp', { v: Math.max(fr(i, pi), fr(i, pj)), n, pan: ((pi + pj) / 2 - 15.5) / 31 * 0.6, moved, node: id, algo: 'heap' });
        if (moved) add(t + 0.04, 'thud', { depth: Math.floor(Math.log2(Math.max(pi, pj) + 1)), node: id });
      }
      for (const t of rises(C, id, 'loop')) add(t, 'circle', { node: id });
    } else if (type === 'skyline') {
      const run = runOf(p.algo || 'tim', p.n || 1000, p.seed || 5, p.kind || 'shuffled', p.every || 20), n = run.n;
      for (const t of rises(C, id, 'in', 0.05)) add(t, 'appear', { node: id });
      // a texture: at most 45 grains a second, each at the value compared then
      let last = -1;
      for (const [t, k] of crossings(C, id, 'tick', { step: 1 })) {
        if (t - last < 1 / 45) continue; last = t; const i = Math.min(run.ticks - 1, k - 1), q = Math.min(Math.floor(i / run.every), run.frames.length / n - 1);
        const v = run.frames[q * n + run.pairs[2 * i]]; add(t, 'grain', { v, n, algo: p.algo || 'tim', pan: (run.pairs[2 * i] / n - 0.5) * 0.8, node: id });
      }
      for (const t of rises(C, id, 'loop')) add(t, 'circle', { node: id });
    } else if (type === 'chart') {
      for (const ch of ['c1', 'c2']) { const r = crossings(C, id, ch, { step: 0.04 }); if (r.length) add(r[0][0], ch === 'c1' ? 'rise' : 'hum', { dur: Math.max(0.5, r.at(-1)[0] - r[0][0]), node: id }); }
      for (const t of rises(C, id, 'dots')) add(t, 'pop', { node: id });
      for (const t of rises(C, id, 'gap')) add(t, 'tap', { node: id });
      for (const t of rises(C, id, 'in')) add(t, 'appear', { node: id });
    } else if (type === 'halve') {
      const cuts = p.cuts || 118;
      let last = -1; for (const [t, k] of crossings(C, id, 'cut')) { if (k > cuts) continue; if (t - last < 1 / 28 && k < cuts) continue; last = t; add(t, 'chop', { k, of: cuts, node: id, search: p.unit === 'flights' }); }
      for (const t of rises(C, id, 'in')) add(t, 'appear', { node: id });
    } else if (type === 'dots') {
      for (const [t] of crossings(C, id, 'rain', { step: 1 / 400 })) add(t, 'patter', { node: id });
      for (const t of rises(C, id, 'one')) add(t, 'motif', { node: id });
      for (const t of rises(C, id, 'avg')) add(t, 'ding', { node: id, place: 2 });
      for (const t of rises(C, id, 'in')) add(t, 'appear', { node: id });
    } else if (type === 'radix') {
      for (const [t, k] of crossings(C, id, 'pass', { step: 1 / 32 })) { const pass = Math.floor((k - 1) / 32); if (pass % 2 === 0) add(t, 'plop', { k: (k - 1) % 32, node: id }); else if ((k - 1) % 4 === 0) add(t, 'tap', { node: id, soft: true }); }
      for (const t of rises(C, id, 'in')) add(t, 'appear', { node: id });
    } else if (type === 'bogo') {
      for (const [t] of crossings(C, id, 'shuf')) add(t, 'shuffle', { node: id });
      for (const t of rises(C, id, 'bar', 0.05)) add(t, 'rise', { dur: 1.6, node: id, soft: true });
      for (const t of rises(C, id, 'in')) add(t, 'appear', { node: id });
    } else if (type === 'chase') {
      for (const t of rises(C, id, 'add', 0.2)) add(t, 'tap', { node: id, soft: true });
    } else if (type === 'cards') {
      for (const t of rises(C, id, 'in', 0.05)) add(t, 'cascade', { node: id, lone: true });
      for (const t of rises(C, id, 'slot', 0.3)) add(t, 'scratch', { node: id, dur: 0.8 });
      for (const t of rises(C, id, 'slot', 0.95)) add(t, 'tap', { node: id });
    } else if (type === 'structs' || type === 'title') {
      for (const t of rises(C, id, 'in', 0.05)) add(t, type === 'title' ? 'chord' : 'cascade', { node: id, end: type === 'title' });
      if (type === 'structs') { for (const [t, k] of crossings(C, id, 'in', { step: 1, offset: 0.05 })) if (k >= 1) add(t, 'cascade', { node: id, lone: true }); for (const t of rises(C, id, 'lanes', 0.05)) add(t, 'scratch', { node: id, dur: 1.1 }); }
    }
  }
  // the ? motif on the words "question mark"
  words.forEach((w, i) => { if (w.said === 'question' && /^mark/.test(words[i + 1]?.said ?? '')) add(words[i + 1].t, 'motif', { said: true }); });
  // each scene comes in on a dissolve: a soft paper swoosh under it
  if ((graph.transition?.kind ?? 'cut') !== 'cut') add(0, 'whoosh', { soft: true });
  return E.sort((a, b) => a.t - b.t);
}

const { voiceWords } = await import(path.join(HERE, '../sff/kit.mjs'));
const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
mkdirSync(OUT, { recursive: true });
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : TAKES) {
  const m = await import(path.join(HERE, 'takes', `${name}.mjs`)), { graph } = m.build(), scene = doc.scenes.find(s => s.id === graph.scene);
  const E = sceneEvents(graph, voiceWords(BOARD, scene));
  writeFileSync(path.join(OUT, `${graph.scene}.json`), JSON.stringify({ scene: graph.scene, start: scene.start, length: graph.length, words: voiceWords(BOARD, scene).map(w => [w.said, w.t]), events: E }));
  const kinds = {}; for (const e of E) kinds[e.kind] = (kinds[e.kind] ?? 0) + 1;
  console.log(`${graph.scene}: ${E.length} events · ${Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(' · ')}`);
}
