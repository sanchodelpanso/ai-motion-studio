#!/usr/bin/env node
// "Why AI Is Eating All the World's RAM", v2: the ending restaged (2026-11-18, after an outside review: dead air on the empty card, the punchline beat, the payoff).
// Patches the takes as they stand, the way ram2-review2/3 do; every block writes whole tracks, so it can be run again.
//
//   node scripts/ram2-review4.mjs
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import path from 'node:path';

const BOARD = 'why-ai-is-eating-all-the-worlds-ram-v2';
const DIR = path.join(path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), 'storyboards/motion');
const g = readGraph(DIR, BOARD);
const take = (key) => g.sequences[key];
const node = (t, id) => { const n = t.instances.find(x => x.id === id); if (!n) throw new Error(`no node ${id}`); return n; };
const clipOf = (t, id, ch) => t.clips.find(c => c.target === id && c.channel === ch && c.verb === 'keys');
const getK = (t, id, ch) => { const c = clipOf(t, id, ch); return c ? c.keys.map(([f, v, e]) => e ? [+((c.start?.at ?? 0) + f * c.length).toFixed(3), v, e] : [+((c.start?.at ?? 0) + f * c.length).toFixed(3), v]) : null; };
const setK = (t, id, ch, pts) => {
  node(t, id);
  const L = t.length; pts = [...pts].sort((a, b) => a[0] - b[0]); if (pts[0][0] > 0) pts = [[0, pts[0][1]], ...pts];
  let last = 0;
  const keys = pts.map(([s, v, e]) => { const f = Math.max(last, Math.min(1, +(s / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
  const c = clipOf(t, id, ch);
  if (c) { c.keys = keys; c.start = { at: 0 }; c.length = L; }
  else t.clips.push({ id: `${id}-${ch.replace(/\W/g, '')}-r4`, target: id, verb: 'keys', channel: ch, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
};
const set = (t, id, at, params, about) => { const n = node(t, id); n.at = { ...n.at, ...at }; if (params) n.params = { ...n.params, ...params }; if (about) n.about = about; return n; };
const add = (t, n) => { if (!t.instances.some(x => x.id === n.id)) t.instances.push(n); return node(t, n.id); };

const t = take('close@desk');
// 1. the 0.5 s beat before "As is tradition" (narration p2201b): everything after "…the memory game." moves 0.32 s
//    later. Run once: the take's length says whether it is done.
const A = 12.545 + 7.02, SH = .32;
if (Math.abs(t.length - 23.242) < .01) {
  const m = (x) => x <= A ? x : x <= A + .18 ? A + (x - A) * (.18 + SH) / .18 : x + SH;
  for (const c of t.clips) { const at = c.start?.at ?? 0, L = c.length, na = m(at), nL = m(at + L) - na;
    if (c.keys && L > 0 && nL > 0) for (const k of c.keys) k[0] = +((m(at + k[0] * L) - na) / nL).toFixed(6);
    c.start = { ...c.start, at: +na.toFixed(4) }; c.length = +nL.toFixed(4); }
  t.length = +(t.length + SH).toFixed(3);
  for (const s of t.clips.$scenes ?? []) if (s.at > A) s.at = +(s.at + SH).toFixed(3);
}
const END = t.length, TRAD = 12.545 + 7.52;   // "As is tradition."

// 2. no dead air on the empty card: "…for where new memory could come from" draws a dashed oven and a question mark
//    on it in ink; on "Intel" they are rubbed out as the 1103 slides in
add(t, { ch: {}, id: 'oven-q', type: 'chalk', about: 'A dashed oven in ink on the Intel card: where could new memory come from?', at: { x: -40, y: 7, z: 40, a: 1 }, params: { kind: 'oven', w: 190, h: 133, lw: 2, dash: 1, desk: 1, slots: 3, col: 'ink' } });
setK(t, 'oven-q', 'draw', [[0, 0], [15.5, 0], [16.7, 1, 'eio']]);
setK(t, 'oven-q', 'erase', [[0, 0], [17.25, 0], [17.7, 1, 'eio']]);
setK(t, 'oven-q', 'at.a', [[0, 0], [15.45, 0], [15.5, 1], [17.72, 1], [17.75, 0]]);
add(t, { ch: {}, id: 'q-mark', type: 'note', about: 'A question mark beside the dashed oven.', at: { x: 95, y: 7, z: 20, rot: .06, a: 1 }, params: { lines: ['?'], px: 110 } });
setK(t, 'q-mark', 'write', [[0, 0], [16.4, 0], [16.9, 1]]);
setK(t, 'q-mark', 'at.a', [[0, 0], [16.35, 0], [16.4, 1], [17.3, 1], [17.6, 0]]);

// 3. the payoff on "As is tradition": the camera pulls back and the cycle lands either side of the 1103: 1985, too
//    cheap, Intel quits memory | the kit's price today, $450 (the hero tag, underlined)
const IN = (id, from, x, s) => { setK(t, id, 'at.x', [[0, from], [s, from], [s + .55, x * 1.02, 'eout'], [s + .7, x, 'eio']]); setK(t, id, 'at.a', [[0, 0], [s - .01, 0], [s, 1]]); };
set(t, 'cheap', { x: -545, z: -30, rot: -.03, sc: 1 });
IN('cheap', -1800, -545, TRAD);
setK(t, 'cheap', 'at.z', [[0, -30]]); setK(t, 'cheap', 'at.rot', [[0, -.07], [TRAD, -.07], [TRAD + .7, -.03, 'eout']]);
add(t, { ch: {}, id: 'hero', type: 'flaptag', about: "The kit's price today, $450, underlined: the price the video began with.", at: { x: 545, y: 0, z: -30, rot: .03, sc: 1, a: 0 }, params: { w: 440, h: 230, rows: [{ h: 64 }, { h: 84 }], readings: [['TODAY', '$450']], under: 1 } });
IN('hero', 1800, 545, TRAD + .25);
setK(t, 'hero', 'at.rot', [[0, .07], [TRAD + .25, .07], [TRAD + .95, .03, 'eout']]);
setK(t, 'hero', 'under', [[0, 0], [TRAD + .9, 0], [TRAD + 1.5, 1, 'eio']]);
// the caption keeps only what the 1103 is (the 1985 line is the tag now)
set(t, 'cap1103', {}, { lines: ["1103 · INTEL'S FIRST DRAM, 1970"] });
// the camera: no push in at the end; it eases back so the three read as one line
const cam = getK(t, 'camera', 'orbit').filter(k => k[0] <= TRAD - .5);
setK(t, 'camera', 'orbit', [...cam, [TRAD - .3, [0, 0, 0, 0, 90, 2552.1, 20]], [END, [0, 0, -10, 0, 90, 2950, 20], 'eio']]);

writeGraph(DIR, BOARD, g);
console.log('review 5 written', END);
