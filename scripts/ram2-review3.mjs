#!/usr/bin/env node
// "Why AI Is Eating All the World's RAM", v2: the creator's review 3 (2026-11-17 night, notes 184–188 and "look on
// frames of scenes from composition perspective"): scenes recomposed so that what the sentence is about is the largest
// thing in the middle, what the viewer already understood is cleared, and nothing is squeezed against an edge.
// Like review 2 it patches the takes as they stand; every block writes whole tracks, so it can be run again.
//
//   node scripts/ram2-review3.mjs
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
  else t.clips.push({ id: `${id}-${ch.replace(/\W/g, '')}-r3`, target: id, verb: 'keys', channel: ch, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
};
const dropK = (t, id, ch) => { const c = clipOf(t, id, ch); if (c) t.clips.splice(t.clips.indexOf(c), 1); };
const after = (t, id, ch, s) => (getK(t, id, ch) ?? []).filter(k => k[0] > s);
const eio = (p) => { p = Math.max(0, Math.min(1, p)); return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
const set = (t, id, at, params, about) => { const n = node(t, id); n.at = { ...n.at, ...at }; if (params) n.params = { ...n.params, ...params }; if (about) n.about = about; return n; };
const outTop = (s, at, far = 600, dur = .6) => ({ a: [[s + dur, 1], [s + dur + .01, 0]], z: [[s, at.z], [s + dur, at.z - far, 'ein']], rot: [[s, at.rot], [s + dur, at.rot - .04, 'ein']] });

// ── 188 (and the creator's picture of it): two-windows recomposed ──
// "why we still have this 3 companies, its no longer needed for viewer, plus we could not clearly fit buyer window, fix
// this scene composition". The scene is about one maker's trays and two windows, so that is all the board holds: it
// slides to the middle of the frame, the three ovens and the logo cards go, the trays are ringed alone in its middle
// ("looking at your trays"), then rise to its top,
// and the two windows stand large in its middle, each with its own tag outside the board on its own side. Everything
// goes back to where the later scenes expect it while the board is off the frame (30 s).
{
  const t = take('auction@desk');
  const OFF = -250, C0 = .2, C1 = 1.2, BACK = 30, UP = -265, R0 = 3.7, R1 = 4.5;   // the board's shift to the middle and when; when it steps home; the trays' row
  const TRAYS = Array.from({ length: 10 }, (_, i) => `t${i}`);
  // the pieces that ride the board: those that leave with it at 26.4 s. at.x: home, to the middle, off with the board,
  // home again unseen; `mid` are a piece's own moves in between, as home places
  const rides = t.instances.filter(n => (getK(t, n.id, 'at.x') ?? []).some(k => Math.abs(k[0] - 27.7) < .02)).map(n => n.id);
  const rideX = (id, H, mid = []) => {
    const was = getK(t, id, 'at.x'), H0 = was[0][1], k = [[0, H]];
    for (let s = C0; s <= C1 + 1e-6; s += .05) k.push([+s.toFixed(2), +(H + OFF * eio((s - C0) / (C1 - C0))).toFixed(2)]);
    for (const [s, v, e] of mid) k.push(e ? [s, v + OFF, e] : [s, v + OFF]);
    const last = (mid.at(-1)?.[1] ?? H);
    k.push([26.4, last + OFF], [27.7, last + OFF + 1300, 'eio'], [BACK - .02, last + OFF + 1300], [BACK, H + 1300]);
    setK(t, id, 'at.x', [...k, ...was.filter(q => q[0] > BACK + .01).map(q => [q[0], +(q[1] + H - H0).toFixed(2), ...(q[2] ? [q[2]] : [])])]);
    node(t, id).at.x = H;
  };
  const HOME = { 'win-left': 35, 'win-right': 465, pile: 365 };
  for (const id of rides) if (id !== 't6') rideX(id, HOME[id] ?? getK(t, id, 'at.x')[0][1]);
  // the contested tray: out of the row to between the windows, then onto the second window's booth, then back
  rideX('t6', 367, [[5.72, 367], [6.32, 250, 'eout'], [22.3, 250], [23, 582, 'eio'], [23.62, 582], [24.32, 367, 'eio']]);
  setK(t, 't6', 'at.z', [[0, 50], [R0, 50], [R1, UP, 'eio'], [5.72, UP], [6.32, 60, 'eout'], [22.3, 60], [23, 232, 'eio'], [23.62, 232], [24.32, UP, 'eio'], [BACK - .02, UP], [BACK, 50], ...after(t, 't6', 'at.z', BACK + .01)]);
  setK(t, 't6', 'at.sc', [[0, 1], [22.3, 1], [23, .8, 'eio'], [23.62, .8], [24.32, 1, 'eio'], ...after(t, 't6', 'at.sc', BACK + .01)]);
  // the trays rise to the top of the board with their line; the ovens are rubbed out, the logo cards slide off
  for (const id of TRAYS) if (id !== 't6') setK(t, id, 'at.z', [[0, 50], [R0, 50], [R1, UP, 'eio'], [BACK - .02, UP], [BACK, 50], ...after(t, id, 'at.z', BACK + .01)]);
  setK(t, 'bus', 'at.z', [[0, 0], [R0, 0], [R1, UP - 50, 'eio'], [BACK - .02, UP - 50], [BACK, 0]]);
  for (const id of ['oven1', 'oven2', 'oven3']) { setK(t, id, 'erase', [[0, 0], [.3, 0], [.7, 1, 'eio']]); setK(t, id, 'at.a', [[0, 1], [.7, 1], [.8, 0]]); }   // (they stay off: see below)
  ['logo-samsung', 'logo-hynix', 'logo-micron'].forEach((id, i) => { const at = { z: -304, rot: node(t, id).at.rot ?? 0 }, o = outTop(.2 + i * .06, at);
    setK(t, id, 'at.z', [[0, at.z], ...o.z, [BACK - .02, at.z - 600], [BACK, at.z]]); setK(t, id, 'at.rot', [[0, at.rot], ...o.rot, [BACK - .02, at.rot - .04], [BACK, at.rot]]); setK(t, id, 'at.a', [[0, 1], ...o.a]); });
  // the buyers, the rack and their lines go as the board starts to move (they had stayed 3 s under the windows)
  for (const n of t.instances) if (/^(buy-|drop-)/.test(n.id) || ['rack', 'line-coral', 'line-cobalt', 'bus2', 'rack-coins'].includes(n.id)) {
    const k = getK(t, n.id, 'at.a'); if (!k) continue;
    setK(t, n.id, 'at.a', k.map(q => Math.abs(q[0] - 2.87) < .02 || Math.abs(q[0] - .5) < .02 ? [.5, q[1], ...(q[2] ? [q[2]] : [])] : Math.abs(q[0] - 3.47) < .02 || Math.abs(q[0] - 1) < .02 ? [1, q[1], ...(q[2] ? [q[2]] : [])] : q));
  }
  // "… one of those three makers, looking at your trays": YOU and its arrow at the row, the row ringed
  set(t, 'you', { x: -705, z: 28 }, { arrow: [[140, 22], [190, 28], [240, 22]] }, 'YOU, with an arrow to your trays.');
  set(t, 'ring', { z: 50 });
  setK(t, 'ring', 'draw', [[0, 0], [2.1, 0], [3.0, 1, 'eio']]); setK(t, 'ring', 'erase', [[0, 0], [3.3, 0], [3.7, 1, 'eio']]); setK(t, 'ring', 'at.a', [[0, 1], [3.7, 1], [3.8, 0]]);
  // the colour key over the row once it is up; it stays to the end of the scene (SOLD OUT is written under the row)
  [['key-blue', -117, 4.6], ['key-coral', 273, 4.8]].forEach(([id, x, s]) => { set(t, id, { x, z: UP - 70 }, { px: 22, h: 34 }); setK(t, id, 'draw', [[0, 0], [s, 0], [s + .7, 1, 'eio']]); setK(t, id, 'erase', [[0, 0], [23.22, 0], [23.82, 1, 'eio']]); setK(t, id, 'at.a', [[0, 1], [23.87, 1], [24.17, 0, 'eio']]); });
  // the two windows, large, in the middle of the board (places from the board's middle; the frame's middle while it is centred)
  const W1 = -215, W2 = 215, WZ = 115, WIN = { w: 300, h: 300 }, OPEN = [WZ - 150 + 80, WZ - 150 + 210];   // the opening, top to counter
  set(t, 'win-left', { z: WZ }, WIN, 'Window 1, a kiosk window with an awning and a counter, large on the left of the board: someone buying one kit.');
  set(t, 'win-right', { z: WZ }, WIN, 'Window 2, a kiosk window with an awning and a counter, large on the right of the board: the biggest buyers.');
  setK(t, 'win-left', 'draw', [[0, 0], [4.3, 0], [5.5, 1, 'eio']]); setK(t, 'win-right', 'draw', [[0, 0], [8.9, 0], [10.0, 1, 'eio']]);
  setK(t, 'winlab-l', 'draw', [[0, 0], [5.0, 0], [5.6, 1, 'eio']]);
  for (const [id, x, text] of [['winlab-l', W1, 'WINDOW 1'], ['winlab-r', W2 - 20, 'WINDOW 2']]) { set(t, id, { x, z: WZ - 190 }, { text, px: 30, w: 240, h: 40 }); dropK(t, id, 'at.z'); }
  set(t, 'buyer', { x: W1 - 30, z: OPEN[1] - 60 }, { w: 100, h: 118 }, 'The one buyer: a chalk figure standing in the first window.'); dropK(t, 'buyer', 'at.z');
  set(t, 'unserved', { x: W1 + 86, z: OPEN[0] + 62 }, { px: 80, w: 70, h: 100 }); dropK(t, 'unserved', 'at.z');
  // the kit on the first window's counter
  { const k = getK(t, 'kit', 'at.x'); setK(t, 'kit', 'at.x', k.map(q => q[0] < BACK ? [q[0], W1, ...(q[2] ? [q[2]] : [])] : q));
    const z = getK(t, 'kit', 'at.z'), ZK = OPEN[1] + 34; setK(t, 'kit', 'at.z', z.map(q => q[0] < BACK && q[1] < 700 ? [q[0], Math.abs(q[0] - 6.57) < .02 ? ZK - 4 : ZK, ...(q[2] ? [q[2]] : [])] : q));
    const sc = getK(t, 'kit', 'at.sc'); setK(t, 'kit', 'at.sc', sc.map(q => q[0] < 61.89 ? [q[0], 1.1] : q)); }
  // its tag outside the board on its side: THIS BUYER / 1 KIT / EVERY 5 YEARS
  set(t, 'years', { x: -615, z: WZ }, { w: 340, h: 180, rows: [{ h: 30 }, { h: 54 }, { h: 34 }], readings: [['THIS BUYER', '1 KIT', ''], ['THIS BUYER', '1 KIT', 'EVERY 5 YRS']] }, 'THIS BUYER / 1 KIT, then EVERY 5 YRS under it, left of the board beside the first window.');
  setK(t, 'years', 'at.x', [[0, -1915], [6.5, -1915], [6.97, -606.2, 'eout'], [7.1, -615, 'eio'], [23.22, -615], [23.82, -1915, 'ein']]); setK(t, 'years', 'at.z', [[0, WZ]]);
  // the richest companies stand in the second window; the contracts on its counter; +8 MORE on its booth
  [['rich-microsoft', 0, 0], ['rich-google', 1, 0], ['rich-aws', 0, 1], ['rich-meta', 1, 1], ['rich-openai', 0, 2], ['rich-nvidia', 1, 2]].forEach(([id, c, r]) => {
    const X = W2 + (c ? 58 : -58), Z = OPEN[0] + 24 + r * 41, k = getK(t, id, 'at.x');
    setK(t, id, 'at.x', k.map((q, i) => [q[0], i < 2 ? X + 760 : i === 2 ? X - 5.6 : X, ...(q[2] ? [q[2]] : [])])); setK(t, id, 'at.z', [[0, Z]]); setK(t, id, 'at.sc', [[0, .9]]);
    set(t, id, { x: X, z: Z, sc: .9 });
  });
  set(t, 'pile', { z: OPEN[1] + 44 });
  set(t, 'more8', { x: W2 + 10, z: OPEN[1] + 56 }, { px: 24, w: 150, h: 36 });
  // every tray's line runs to the second window (drawn in the piece's own places: the board's middle is x 250)
  { const xs = Array.from({ length: 10 }, (_, i) => -101 + 78 * i), top = UP + 38, busZ = UP + 58;
    set(t, 'claims', {}, { paths: [[[xs[0], top], [xs[0], busZ], [xs[9], busZ]], ...xs.slice(1).map(x => [[x, top], [x, busZ]]), [[602, busZ], [602, WZ - 140]]] }, 'A line from every tray down to the second window: everything you can bake.'); }
  // its tag outside the board on its side
  set(t, 'count', { x: 615, z: WZ });
  setK(t, 'count', 'at.x', [[0, 1915], [15.4, 1915], [15.87, 606.2, 'eout'], [16, 615, 'eio'], [23.32, 615], [23.92, 1915, 'ein']]); setK(t, 'count', 'at.z', [[0, WZ]]);
  // SOLD OUT THROUGH 2029 under the trays, where the colour key was; NOT ENOUGH FOR BOTH across the middle once the windows are gone
  set(t, 'y2026', { x: -30, z: UP + 110 }, { px: 38, w: 760, h: 54 }); setK(t, 'y2026', 'at.x', [[0, -30]]);
  set(t, 'short', { z: 40 }, { px: 50, w: 840, h: 76 });
}

// ── 184–187: chapter 1 ──
{
  const t = take('price@desk');
  // 184 "overlap": under the low camera the price tag lay over the motherboard's corner; it lies clear of it, nearer the
  // camera, its cord still tied to the kit (the cord's points are in the tag's own frame)
  const TAG = { x: 250, z: 318 }, KIT = [-137, 94, 97];
  set(t, 'tag', TAG, { cord: [[-236, 28, -24], [-268, 66, -74], [KIT[0] - TAG.x + 40, 90, KIT[2] - TAG.z + 34], [KIT[0] - TAG.x, KIT[1], KIT[2] - TAG.z]] });
  setK(t, 'tag', 'at.x', getK(t, 'tag', 'at.x').map(q => q[0] < 15.5 ? [q[0], TAG.x, ...(q[2] ? [q[2]] : [])] : q));
  setK(t, 'tag', 'at.z', getK(t, 'tag', 'at.z').map(q => q[0] < 15.5 && q[1] < 900 ? [q[0], Math.abs(q[0] - 3.55) < .02 ? TAG.z - 8.8 : TAG.z, ...(q[2] ? [q[2]] : [])] : q));
  // the guess (a factory burned, a mine closed), the real factory and the chart sat along the top with the middle of
  // the frame empty: the whole row comes down 70 mm so the frame is held from top to bottom
  const DZ = 70, ROW = -120;
  for (const id of ['fac', 'facP', 'facD', 'mine']) set(t, id, { z: ROW });
  set(t, 'fire', { z: ROW - 110 + 92 - 18 - 75 }, { h: 150 });        // 185: its foot just over the roof's valleys, taller
  set(t, 'smoke', { z: ROW - 110 + 92 - 18 - 150 - 60 });
  set(t, 'closed', { z: ROW + 46 });
  set(t, 'askD', { z: ROW - 110 - 52 });
  set(t, 'stream', { z: DZ }); set(t, 'ask', { z: 300 });
  // 187 "could we make it more informative chart": values on the axis, every second year, what is counted, and the
  // rise named at its end (illustrative: an index of chips made, 2016 = 100)
  const PTS = [100, 118, 140, 160, 190, 225, 240, 255, 320, 400, 500].map((v, i) => [i / 10, +(v / 600).toFixed(3)]);
  set(t, 'clip', { z: 222 }, { title: 'memory chips made, by year', unit: 'index: 2016 = 100', points: PTS, yticks: [100, 200, 300, 400, 500].map(v => [+(v / 600).toFixed(3), String(v)]), years: [[0, '2016'], [.2, '2018'], [.4, '2020'], [.6, '2022'], [.8, '2024'], [1, '2026']], xticks: 1, mark: '5 × as many as 2016', markBelow: 0, markLeft: 1, markPx: 17, source: 'industry estimates, illustrative' });
  setK(t, 'clip', 'at.z', [[0, 222]]);
  setK(t, 'clip', 'line', [[0, .879], [22.9, .879], [24.0, 1, 'eio']]);
}

// ── "companies oven stay on later scenes when there is not value in that for viewer" ──
// The three ovens and the makers' logo cards leave the board at two-windows (above) and stay off through the rest of
// chapter 4 and chapters 5 and 6, where no sentence uses them. They are drawn back as chapter 7 opens on "why isn't
// everyone building new ovens", which is about them. The freed top of the board is where each scene's subject goes.
const OVENS = ['oven1', 'oven2', 'oven3'], CARDS = ['logo-samsung', 'logo-hynix', 'logo-micron'];
for (const key of ['bill@desk', 'casualty@desk']) for (const id of [...OVENS, ...CARDS]) setK(take(key), id, 'at.a', [[0, 0]]);
{
  const t = take('build@desk');
  for (const id of OVENS) { setK(t, id, 'at.a', [[0, 0], [.1, 0], [.11, 1]]); setK(t, id, 'draw', [[0, 0], [.1, 0], [1.0, 1, 'eio']]); }
  CARDS.forEach((id, i) => { const z = -304, r = node(t, id).at.rot ?? 0, s0 = .25 + i * .08;
    setK(t, id, 'at.a', [[0, 0], [s0 - .01, 0], [s0, 1]]); setK(t, id, 'at.z', [[0, z - 600], [s0, z - 600], [s0 + .47, z + 4.8, 'eout'], [s0 + .6, z, 'eio']]); setK(t, id, 'at.rot', [[0, r + .05], [s0, r + .05], [s0 + .6, r, 'eout']]); });
}
// a piece that rides the board to a new home on it (its whole at.x track moves by the difference)
const rehome = (t, id, H, ref = 0) => { const k = getK(t, id, 'at.x'); if (k) { const d = H - k.at(ref)[1];   // ref −1: its home is where its track ends
    if (d) setK(t, id, 'at.x', k.map(q => [q[0], +(q[1] + d).toFixed(2), ...(q[2] ? [q[2]] : [])])); } node(t, id).at.x = H; };

// ── chapter 5, same-trays: the money, large, where the ovens were ──
// (the creator, of this frame: "do u think that scene is good from composition perspective?") The sentence is the
// money growing five times from the same trays: the two coin stacks and ×5 are the subject, so they stand large across
// the top of the board; the dotted trail of money runs up from the rack to the tall stack.
{
  const t = take('bill@desk');
  const COIN = { w: 110, h: 250 }, CZ = -175;
  rehome(t, 'stack0', 60); set(t, 'stack0', { z: CZ }, COIN);
  rehome(t, 'stack5', 210); set(t, 'stack5', { z: CZ }, COIN);
  rehome(t, 'lbl-ago', 60); set(t, 'lbl-ago', { z: CZ + 28 }, { px: 26, w: 140, h: 72 });
  rehome(t, 'lbl-now', 210); set(t, 'lbl-now', { z: CZ - 152 }, { px: 28, w: 100, h: 38 });
  rehome(t, 'x5', 400); set(t, 'x5', { z: CZ - 15 }, { px: 110, w: 230, h: 150 });
  set(t, 'pay', {}, { pts: [[410, 270], [410, CZ + 95], [28, CZ + 95]] });
  set(t, 'still10', { z: -12 }, { px: 26, w: 240, h: 34 });
  // other-side: SK Hynix's early bet, the same way: the years as a long line across the top, a stack of HBM standing on
  // it for each maker under its name
  set(t, 'timeline', {}, { pts: [[-290, -110], [150, -110]], tpx: 24 });
  const ST = { w: 100, h: 145 };
  rehome(t, 'waiting', 10); set(t, 'waiting', { z: -205 }, ST);
  rehome(t, 'sam-stack', 250); set(t, 'sam-stack', { z: -205 }, ST);
  // the coin (80 cents of every dollar) beside them at the top, not over the trays and the rack's lines
  rehome(t, 'coin', 570); set(t, 'coin', { z: -190 });
  for (const [id, x] of [['lbl-sk', 10], ['lbl-sam', 250]]) { rehome(t, id, x); set(t, id, { x, z: -302 }, { px: 22, w: 130, h: 30 }); }
  rehome(t, 'few', 160); set(t, 'few', { x: 160, z: -205 }, { text: 'HBM:\nfew buyers', px: 24, w: 160, h: 70 });
}

// ── chapter 6, fewer-pcs: Intel's two halves, large, where the ovens were ──
{
  const t = take('casualty@desk');
  rehome(t, 'halves', 250, -1); set(t, 'halves', { z: -190 }, { w: 390, h: 300 });
  for (const id of ['dcline', 'dcflow']) set(t, id, {}, { pts: [[205, -190], [368, -190], [368, 150]] });
  // its logo card beside them; it goes back to its place by the rack as the board slides right for the crash
  set(t, 'logo-intel', {}, { w: 180, d: 72 });
  const X = getK(t, 'logo-intel', 'at.x'), fresh = X.some(q => Math.abs(q[1] - 60) < .01 && q[0] > 14 && q[0] < 30);
  if (fresh) setK(t, 'logo-intel', 'at.x', X.map(q => q[0] >= 13.89 ? [q[0], +(q[1] - 370 * (310 - q[1]) / 250).toFixed(2), ...(q[2] ? [q[2]] : [])] : q));
  setK(t, 'logo-intel', 'at.z', [[0, -890], [14.41, -890], [14.88, -184.4, 'eout'], [15.01, -190, 'eio'], [29.99, -190], [31.09, 110, 'eio']]);
}

// ── chapter 6, the-crash: the board leaves, the crash plays in the middle of the frame ──
// The board had nothing to do with the warning, the share chart or Dell and AMD, yet held the right half of the frame
// while they were stacked small down its left. It slides off as the scene opens; the date, the forecast and the
// shortfall sit in the middle, then the share chart large with Dell and AMD on either side; for "hostage to those ten
// trays" the board comes back, the chart moves left, and the fall runs on across the board.
{
  const t = take('casualty@desk'), GO = [29.99, 31.09], COME = [50.4, 51.4];
  if (Math.abs(getK(t, 'board', 'at.x').at(-1)[1] - 250) < 1 && !getK(t, 'board', 'at.x').some(q => q[0] > 40)) {
    for (const n of t.instances) { const k = getK(t, n.id, 'at.x'); if (!k || !k.some(q => Math.abs(q[0] - GO[1]) < .011) || k.some(q => q[0] > GO[1] + .02)) continue;
      const v0 = k.filter(q => q[0] <= GO[0] + .011).at(-1)[1], v1 = k.at(-1)[1];
      setK(t, n.id, 'at.x', [...k.map(q => q[0] > GO[0] ? [q[0], +(q[1] + (v1 - v0 ? (q[1] - v0) / (v1 - v0) : 1) * 1050).toFixed(2), ...(q[2] ? [q[2]] : [])] : q), [COME[0], v1 + 1050], [COME[1], v1, 'eio']]); }
  }
  set(t, 'oct29b', { x: 0, z: -320 }); setK(t, 'oct29b', 'at.x', [[0, -1300], [30.81, -1300], [31.28, 8.8, 'eout'], [31.41, 0, 'eio'], [38.82, 0], [39.42, -1300, 'ein']]); setK(t, 'oct29b', 'at.z', [[0, -320]]);
  set(t, 'pod6', { x: 0, z: 190 }); setK(t, 'pod6', 'at.x', [[0, -1300], [32.21, -1300], [32.68, 8.8, 'eout'], [32.81, 0, 'eio'], [34.61, 0], [35.21, -1300, 'ein']]); setK(t, 'pod6', 'at.z', [[0, 190]]);
  set(t, 'forecast', { x: 0, z: 130, sc: 1.7 });
  set(t, 'short', { x: 0, z: -110 }); setK(t, 'short', 'at.x', [[0, -1300], [36.81, -1300], [37.42, 0, 'eout'], [38.92, 0], [39.52, -1300, 'ein']]); setK(t, 'short', 'at.z', [[0, -110]]);
  // the share chart, large in the middle; it moves left as the board returns
  const CH = { w: 620, d: 440 }, CZ = -70, LEFT = -455;
  set(t, 'share', { x: 0, z: CZ }, CH); setK(t, 'share', 'at.z', [[0, CZ]]);
  setK(t, 'share', 'at.x', [[0, -1300], [38.92, -1300], [39.46, 8.8, 'eout'], [39.62, 0, 'eio'], [COME[0] - .2, 0], [COME[1] - .2, LEFT, 'eio']]);
  set(t, 'fall', { x: 0, z: 300 }); setK(t, 'fall', 'at.x', [[0, -1300], [40.68, -1300], [41.15, 8.8, 'eout'], [41.28, 0, 'eio'], [45.7, 0], [46.3, -1300, 'ein']]); setK(t, 'fall', 'at.z', [[0, 300]]);
  set(t, 'dell', { x: -520, z: 100 }); setK(t, 'dell', 'at.x', [[0, -1400], [46.2, -1400], [46.75, -515, 'eout'], [46.9, -520, 'eio'], [50.0, -520], [50.6, -1400, 'ein']]); setK(t, 'dell', 'at.z', [[0, 100]]);
  setK(t, 'dell', 'at.a', [[0, 0], [46.19, 0], [46.2, 1], [50.6, 1], [50.61, 0]]);
  set(t, 'amd', { x: 520, z: 100 }); setK(t, 'amd', 'at.x', [[0, 520]]); setK(t, 'amd', 'at.z', [[0, 900], [48.2, 900], [48.75, 96, 'eout'], [48.9, 100, 'eio'], [50.0, 100], [50.6, 900, 'ein']]);
  setK(t, 'amd', 'at.a', [[0, 0], [48.19, 0], [48.2, 1], [50.6, 1], [50.61, 0]]);
  // the fall runs on from the chart's last point across the board
  const P0 = [LEFT - CH.w / 2 + CH.w * .1 + .84 * CH.w * .84, CZ - CH.d / 2 + CH.d * .24 + 1.25 * CH.d * .6], END = [468, 198], dx = END[0] - P0[0], dz = END[1] - P0[1];
  set(t, 'redline', { x: P0[0] - .4, z: P0[1] - .3 }, { pts: [[0, 0], [.045, .27], [.165, .6], [.39, .73], [.62, .81], [.8, .88], [.93, .95], [1, 1]].map(([a, b]) => [+(.4 + a * dx).toFixed(1), +(.3 + b * dz).toFixed(1)]) });
  setK(t, 'redline', 'draw', [[0, 0], [COME[1] - .1, 0], [53.6, 1, 'eio']]);
}

// ── chapter 4, the-trays-move: the two captions come up onto the board ──
// AI CUSTOMERS and LEFT FOR YOU: 2 OF 10 were marker notes squeezed under the board's foot at the frame's edge; with
// the ovens gone they are chalk on the free top of the board, each over the trays it names
{
  const t = take('auction@desk');
  for (const [id, text, x, z, w, h] of [['left-you', 'LEFT FOR YOU:\n2 OF 10', 20, -120, 400, 110], ['ai-cust', 'AI CUSTOMERS', 452, -95, 370, 54]]) {
    const n = node(t, id); n.type = 'chalk'; n.at = { x, y: 0, z, a: 1 }; n.params = { kind: 'text', text, px: 36, w, h, col: 'chalk', layer: 1 };
    n.about = text.replace('\n', ' ') + ', in chalk on the top of the board over the trays it names.';
    const c = clipOf(t, id, 'write'); if (c) c.channel = 'draw';
  }
}

writeGraph(DIR, BOARD, g);
console.log('review 3 applied');
