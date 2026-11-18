#!/usr/bin/env node
// "Why AI Is Eating All the World's RAM", v2: the creator's last comments before release (2026-11-18, notes 444–464).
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

// 444: x4 on the tag, beside $450, and it travels with the tag (same offset) when the tag moves
{
  const t = take('price@desk'), OX = 165, OZ = 24;
  set(t, 'x4', { y: 7 }, null, 'x4, in red marker on the price tag beside $450, moving with the tag.');
  setK(t, 'x4', 'at.x', [[0, 280 + OX], [18.05, 280 + OX], [19.79, -470 + OX]]);
  setK(t, 'x4', 'at.z', [[0, 348 + OZ], [18.05, 348 + OZ], [19.79, 236 + OZ]]);
}

// 445: the kit arrives at the window as two sticks, the far one lagging (parallax), then they drift apart and back
{
  const t = take('auction@desk');
  setK(t, 'kit', 'dx1', [[0, 0], [64.82, -60], [65.5, 0, 'eout']]);
  setK(t, 'kit', 'dx2', [[0, 0], [64.82, -260], [65.95, 0, 'eout'], [67.2, 14, 'eio'], [68.9, 0, 'eio']]);
  setK(t, 'kit', 'lift2', [[0, 1], [64.82, .55], [66.1, 1, 'eout'], [67.4, .8, 'eio'], [68.9, 1, 'eio']]);
  setK(t, 'kit', 'sway2', [[0, 0], [64.82, -.12], [66.1, 0, 'eout'], [67.4, .05, 'eio'], [68.9, 0, 'eio']]);
}

// 446: the big kit leaves floating; lowered with its tilt it sank through the desk
{
  const t = take('bill@desk');
  setK(t, 'kit', 'lift', [[0, 0], [5.38, 0], [6.33, 1, 'eio']]);
  setK(t, 'kit', 'lift2', [[0, 0], [5.72, 0], [6.84, 1, 'eio']]);
}

// 447, 454, 455, 464: the rack's thick wire stops at the trays AI took instead of running through them; the coins
// beside the rack go once the payment is told (bill) and are not drawn later (casualty, build)
for (const key of ['bill@desk', 'casualty@desk', 'build@desk']) {
  const t = take(key);
  set(t, 'line-cobalt', {}, { pts: [[110, 114], [110, 133], [204, 133]] });
  const a = getK(t, 'rack-coins', 'at.a');
  if (key === 'bill@desk') setK(t, 'rack-coins', 'at.a', [[0, 1], [22, 1], [22.4, 0]]);
  else setK(t, 'rack-coins', 'at.a', [[0, 0]]);
  node(t, 'rack-coins').at.a = key === 'bill@desk' ? 1 : 0; void a;
}

// 449: the HBM team as one page, HBM | TEAM, torn apart, BROKEN UP stamped across the tear
{
  const t = take('bill@desk');
  setK(t, 'torn-l', 'at.x', [[0, -597], [66.84, -597], [67.55, -654, 'eio']]);
  setK(t, 'torn-r', 'at.x', [[0, -367], [66.84, -367], [67.55, -322, 'eio']]);
  add(t, { ch: {}, id: 'broke', type: 'stamp', about: 'BROKEN UP, stamped across the torn HBM team.', at: { x: -488, y: 6, z: 222, rot: -.12, a: 0 }, params: { text: 'BROKEN UP', px: 40, y: 4 } });
  setK(t, 'broke', 'at.a', [[0, 0], [67.5, 0], [67.55, 1]]);
  setK(t, 'broke', 'on', [[0, 0], [67.5, 0], [67.85, 1, 'eout']]);
  const out = getK(t, 'torn-l', 'at.a').find(k => k[0] > 66 && k[1] === 0);
  if (out) setK(t, 'broke', 'at.a', [[0, 0], [67.5, 0], [67.55, 1], [out[0] - .01, 1], [out[0], 0]]);
}

// 450, 451: Dell and AMD cards: more room above the logo and the figure
{ const t = take('casualty@desk'); for (const id of ['dell', 'amd']) set(t, id, {}, { headDy: 24 }); }

// 452: Intel's share line no longer runs on across the board
{ const t = take('casualty@desk'); setK(t, 'redline', 'draw', [[0, 0]]); setK(t, 'redline', 'at.a', [[0, 0]]); node(t, 'redline').at.a = 0; }

// 453: the crane stands over the oven being built, inside the board
{ const t = take('build@desk'); const k = getK(t, 'crane', 'at.x'); setK(t, 'crane', 'at.x', k.map(q => [q[0], +(q[1] - 95).toFixed(2), ...(q[2] ? [q[2]] : [])])); node(t, 'crane').at.x -= 95; }

// 456, 457: a recognizable Europe, the Dutch flag by the title, no "Other suppliers" line
{ const t = take('build@desk'), n = set(t, 'map', {}, { lonlat: [4.9, 52.4], flag: 1 }, 'The Netherlands on a map of Europe with its flag: one red pin, ASML.'); delete n.params.foot; delete n.params.dot; }

// 458, 459: CXMT's dashed line bends smoothly to the middle tray (the tight corners looped and showed gaps)
{ const t = take('build@desk'); set(t, 'conn', {}, { pts: [[330, -104], [318, -60], [250, -42], [40, -38], [-30, -20], [-39, 8]] }); }

// 460: CXMT on the Pentagon list set large and ringed in red
{ const t = take('build@desk'); set(t, 'list', {}, { ring: 1 }); }

// 465: the close's corner by the rack cleared: the wire stops at AI's trays, its packet run and the coins go, the
// data-centre tag lies on the board without a string across it
{
  const t = take('close@desk');
  set(t, 'line-cobalt', {}, { pts: [[110, 114], [110, 133], [204, 133]] });
  for (const id of ['run-cobalt', 'rack-coins']) { setK(t, id, 'at.a', [[0, 0]]); node(t, id).at.a = 0; }
  setK(t, 'bid-rack', 'cord', [[0, 0]]);
}

writeGraph(DIR, BOARD, g);
console.log('review 4 written');
