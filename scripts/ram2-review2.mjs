#!/usr/bin/env node
// "Why AI Is Eating All the World's RAM", v2: the creator's review 2 (2026-11-17, notes 169–182), applied to the takes
// as they are in the project. The takes were changed by hand and by the review loop after scripts/ram2-takes.mjs last
// wrote them, so this does not write them again: it reads the project, changes what the notes ask and writes it back.
// Every change sets a whole track or a value, so running it twice changes nothing more.
//
//   node scripts/ram2-review2.mjs            apply
//
// What it changes (the part code for the phone, the window and the x-ray's labels is edited in parts/ by hand):
// - 176, 173, 169, 170: the trays' numbers go as chapter 3 opens and never come back
// - 177: the board is 80 mm taller at its top, so the makers' logo cards lie inside it
// - 175: the nine small ovens stand across the whole world map, not in a heap over East Asia
// - 182: three-for-one is counted at one big oven (the middle one grows, the others and the logos leave, and return)
// - 171: the months tags say the same thing for both kinds, beside the oven: ORDINARY RAM / 2 MONTHS / IN THE OVEN
// - 183: the kit in chapter 4 floats clear of the desk, so its two sticks show whole and apart
// - 174: at the two windows the buyer, the kit and the tray sit inside the new hatch; the windows are numbered
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import path from 'node:path';

const BOARD = 'why-ai-is-eating-all-the-worlds-ram-v2';
const DIR = path.join(path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), 'storyboards/motion');
const g = readGraph(DIR, BOARD);
const take = (key) => g.sequences[key];
const node = (t, id) => { const n = t.instances.find(x => x.id === id); if (!n) throw new Error(`no node ${id}`); return n; };
const clipOf = (t, id, ch) => t.clips.find(c => c.target === id && c.channel === ch && c.verb === 'keys');
/** A track's keys in seconds: [[s, value, ease?]…], or null when the node has none on that channel. */
const getK = (t, id, ch) => { const c = clipOf(t, id, ch); return c ? c.keys.map(([f, v, e]) => e ? [+((c.start?.at ?? 0) + f * c.length).toFixed(3), v, e] : [+((c.start?.at ?? 0) + f * c.length).toFixed(3), v]) : null; };
/** A track written whole, from keys in seconds. */
const setK = (t, id, ch, pts) => {
  node(t, id);
  const L = t.length; pts = [...pts].sort((a, b) => a[0] - b[0]); if (pts[0][0] > 0) pts = [[0, pts[0][1]], ...pts];
  let last = 0;
  const keys = pts.map(([s, v, e]) => { const f = Math.max(last, Math.min(1, +(s / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
  const c = clipOf(t, id, ch);
  if (c) { c.keys = keys; c.start = { at: 0 }; c.length = L; }
  else t.clips.push({ id: `${id}-${ch.replace(/\W/g, '')}-r2`, target: id, verb: 'keys', channel: ch, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
};
/** A track's values changed where they are (times kept): f(value, seconds) → value. */
const mapK = (t, id, ch, f) => { const k = getK(t, id, ch); if (k) setK(t, id, ch, k.map(([s, v, e]) => e ? [s, f(v, s), e] : [s, f(v, s)])); };
const near = (a, b, tol = .02) => Math.abs(a - b) <= tol;
// a paper piece slid in from the top to its place, and out to the top (as the takes' desk() does it)
const inTop = (t, id, s, at, far = 600, dur = .6) => ({ a: [[s - .01, 0], [s, 1]], z: [[s, at.z - far], [s + dur * .78, at.z + 4.8, 'eout'], [s + dur, at.z, 'eio']], rot: [[s, at.rot + .05], [s + dur, at.rot, 'eout']] });
const outTop = (t, id, s, at, far = 600, dur = .6) => ({ a: [[s + dur, 1], [s + dur + .01, 0]], z: [[s, at.z], [s + dur, at.z - far, 'ein']], rot: [[s, at.rot], [s + dur, at.rot - .04, 'ein']] });

const LATER = ['auction@desk', 'bill@desk', 'casualty@desk', 'build@desk', 'close@desk'];
const ALL = ['trays@desk', 'customer@desk', ...LATER];
const TRAYS = Array.from({ length: 10 }, (_, i) => `t${i}`);

// ── 176, 173, 169, 170: "at this point no need for numbers above wafers, viewer already got concept" ──
// chapter 2 counts the ten trays; as chapter 3 opens their numbers are rubbed out, and they stay off to the end
{
  const t = take('customer@desk');
  for (const id of TRAYS) setK(t, id, 'lab', [[0, 1], [.3, 1], [.85, 0, 'eio']]);
  for (const key of LATER) for (const id of TRAYS) setK(take(key), id, 'lab', [[0, 0]]);
}

// ── 177: "make grey blueprint bigger so everything fits, cause now companies labels not fitting inside" ──
// the board grows 80 mm at its top (its foot and all that is drawn on it stay): the logo cards at z −304 lie inside it
const BRD = { d: 740, z: -20 };
for (const key of ALL) {
  const t = take(key), b = node(t, 'board');
  b.params = { ...b.params, d: BRD.d }; b.at = { ...b.at, z: BRD.z };
  mapK(t, 'board', 'at.z', (v) => near(v, 20, .01) || near(v, BRD.z, .01) ? BRD.z : near(v, 11.2, .01) || near(v, 11.2 - 40, .01) ? 11.2 - 40 : v);
}

// ── 175: "move it across world, even if its produced only in asia" ──
// the nine small ovens stand on every continent of the map (map px → the desk: x −770 + px, z −38 + py)
{
  const t = take('trays@desk');
  const PLACE = { mini0: [435, 57], mini1: [261, 35], mini2: [354, 83], mini3: [382, 37], mini4: [410, 104], mini5: [281, 97], mini6: [97, 44], mini7: [169, 124], mini8: [437, 141] };
  for (const [id, [px, py]] of Object.entries(PLACE)) {
    const n = node(t, id), x0 = n.at.x, z0 = n.at.z, x = -770 + px, z = -38 + py;
    mapK(t, id, 'at.x', (v) => near(v, x0) || near(v, x) ? x : v); mapK(t, id, 'at.z', (v) => near(v, z0) || near(v, z) ? z : v);
    n.at = { ...n.at, x, z };
    n.params = { ...n.params, lw: 7 };          // a heavier line: at this size the oven was a pale ghost
  }
}

// ── 182, 171: three-for-one at one big oven; the months tags ──
{
  const t = take('customer@desk');
  const S0 = 48.358, T11 = 81.092;                      // three-for-one starts; "Today" (two-of-ten)
  const BIG = { sc: 1.587, z: -200, in: 48.85, out: T11 - .4 };   // the middle oven, 270 × 189 mm, and when it grows and shrinks back
  // "do we still need 3 ovens with companies logo, instead of one bigger to proceed with explananition": as "Here's the
  // catch" is said the logo cards slide off the top, the outer ovens are rubbed out and the middle one grows; the two
  // trays bake inside it side by side; at "Today" it shrinks back, the others are drawn again, the cards return
  setK(t, 'oven2', 'at.sc', [[0, 1], [BIG.in, 1], [BIG.in + .8, BIG.sc, 'eio'], [BIG.out, BIG.sc], [BIG.out + .8, 1, 'eio']]);
  setK(t, 'oven2', 'at.z', [[0, -170], [BIG.in, -170], [BIG.in + .8, BIG.z, 'eio'], [BIG.out, BIG.z], [BIG.out + .8, -170, 'eio']]);
  setK(t, 'oven2', 'hot', [[0, 0], [50.98, 0], [51.77, 1, 'eio'], [52.85, 1], [53.35, 0, 'eio']]);
  setK(t, 'oven1', 'hot', [[0, 0]]);
  for (const id of ['oven1', 'oven3']) {
    setK(t, id, 'erase', [[0, 0], [S0 + .44, 0], [S0 + .84, 1, 'eio'], [T11 - .2, 1], [T11 - .19, 0]]);
    setK(t, id, 'at.a', [[0, 1], [5.4, 1], [5.45, 0], [48.2, 0], [48.3, 1], [S0 + .84, 1], [S0 + .94, 0], [T11 - .19, 0], [T11 - .18, 1]]);
    setK(t, id, 'draw', [[0, 1], [T11 - .2, 1], [T11 - .19, 0], [T11 + .45, 1, 'eout']]);
  }
  ['logo-samsung', 'logo-hynix', 'logo-micron'].forEach((id, i) => {
    const n = node(t, id), at = { z: -304, rot: n.at.rot ?? 0 }, o = outTop(t, id, S0 + .36 + i * .06, at), b = inTop(t, id, T11 - .04 + i * .07, at);
    setK(t, id, 'at.z', [[0, at.z], ...o.z, ...b.z]); setK(t, id, 'at.rot', [[0, at.rot], ...o.rot, ...b.rot]); setK(t, id, 'at.a', [[0, 1], ...o.a, ...b.a]);
  });
  // the two trays in the big oven: larger, side by side on its shelf (they went into the small first oven)
  const IN = { z: BIG.z + 26, sc: 1.17, dx: 56 };
  mapK(t, 't0', 'at.x', (v) => near(v, -286) || near(v, -IN.dx) ? -IN.dx : v); mapK(t, 't9', 'at.x', (v) => near(v, -234) || near(v, IN.dx) ? IN.dx : v);
  for (const id of ['t0', 't9']) { mapK(t, id, 'at.z', (v) => near(v, -162) || near(v, IN.z) ? IN.z : v); mapK(t, id, 'at.sc', (v) => near(v, .55) || near(v, IN.sc) ? IN.sc : v); }
  // the camera stays close on the count until "Today" (it had pulled back at "third" for tags hung outside the board)
  const cam = getK(t, 'camera', 'orbit'), close = [10, 0, 5, 0, 90, 2100, 20], full = [0, 0, 0, 0, 90, 2552.1, 20];
  setK(t, 'camera', 'orbit', [...cam.filter(k => k[0] < 54.2), [T11 - .5, close], [T11 + .7, full, 'eio']]);
  // (seen while checking 178–181) under the tilted camera the trays showed through the dark sheet beside the chip:
  // they and the ovens are hidden while the sheet covers the board (it lands at 5.4 s; the camera is level again at 48.3 s)
  const UNDER = [[5.4, 1], [5.45, 0], [48.2, 0], [48.3, 1]];
  for (const id of TRAYS) { const k = (getK(t, id, 'at.a') ?? [[0, 1]]).filter(q => q[0] < 5.3 || q[0] > 48.31); setK(t, id, 'at.a', [...k, ...UNDER]); }
  setK(t, 'oven2', 'at.a', [[0, 1], ...UNDER]);
  // "not clear meaning of text": both tags say the same thing of their kind, each beside the oven over its own wafers,
  // and count together: ordinary RAM stops at 2 months, HBM goes on to 3
  const TAG = { w: 310, h: 146, rows: [{ h: 26 }, { h: 40 }, { h: 26 }] };
  const tags = [['months3', { x: -335, z: -205, rot: -.02 }, 70.6, 'Ordinary memory, left of the oven over the blue wafer: ORDINARY RAM / 2 MONTHS / IN THE OVEN (it counts 1 month, 2 months).', [['ORDINARY RAM', '1 MONTH', 'IN THE OVEN'], ['ORDINARY RAM', '2 MONTHS', 'IN THE OVEN']]],
    ['still', { x: 335, z: -205, rot: .02 }, 70.68, 'HBM, right of the oven over the coral wafers: HBM / 3 MONTHS / IN THE OVEN (it counts on past 2 months to 3).', [['HBM', '1 MONTH', 'IN THE OVEN'], ['HBM', '2 MONTHS', 'IN THE OVEN'], ['HBM', '3 MONTHS', 'IN THE OVEN']]]];
  for (const [id, at, s, about, readings] of tags) {
    const n = node(t, id), o = outTop(t, id, T11 - .4, at), b = inTop(t, id, s, at);
    n.about = about; n.at = { ...n.at, x: at.x, z: at.z, rot: at.rot, y: 4.2, a: 0 }; n.params = { ...TAG, readings };
    setK(t, id, 'at.x', [[0, at.x]]); setK(t, id, 'at.z', [[0, at.z - 600], ...b.z, ...o.z]); setK(t, id, 'at.rot', [[0, at.rot + .05], ...b.rot, ...o.rot]); setK(t, id, 'at.a', [[0, 0], ...b.a, ...o.a]);
    setK(t, id, 'i', readings.length > 2 ? [[0, 0], [71.85, 0], [72.25, 1, 'linear'], [72.75, 1], [73.15, 2, 'linear']] : [[0, 0], [71.85, 0], [72.25, 1, 'linear']]);
  }
}

// ── 174: "revise this window representation, not visually clear" ──
// the window is now a kiosk with an awning and a counter (parts/chalk), a little taller: the buyer stands in its opening,
// the kit and the contracts lie on its counter, the tray goes into the opening; the two are numbered ("At one window …
// At the other")
{
  const t = take('auction@desk');
  const setZ = (id, was, z) => { const n = node(t, id); mapK(t, id, 'at.z', (v) => was.some(q => near(v, q)) || near(v, z) ? z : v); if (was.some(q => near(n.at.z, q))) n.at = { ...n.at, z }; };
  for (const id of ['win-left', 'win-right']) { const n = node(t, id); n.params = { ...n.params, h: 150 }; n.at = { ...n.at, z: 247 }; }
  setZ('buyer', [212, 244], 249); setZ('unserved', [214, 240], 246); setZ('pile', [277, 286], 292);
  { const n = node(t, 'unserved'); n.params = { ...n.params, px: 44, w: 40, h: 56 }; }
  mapK(t, 'kit', 'at.z', (v, s) => s < 30 ? (near(v, 280) || near(v, 297) || near(v, 296) ? 296 : near(v, 284) || near(v, 301) || near(v, 300) ? 300 : v) : v);
  // the tray goes into the second window a little smaller, to stand inside its opening
  mapK(t, 't6', 'at.z', (v) => near(v, 215) || near(v, 238) || near(v, 245) ? 245 : v);
  setK(t, 't6', 'at.sc', [...getK(t, 't6', 'at.sc').filter(k => k[0] < 22.2 || k[0] > 24.4), [22.3, 1], [23.0, .8, 'eio'], [23.62, .8], [24.32, 1, 'eio']]);
  for (const [id, text] of [['winlab-l', 'WINDOW 1'], ['winlab-r', 'WINDOW 2']]) { const n = node(t, id); n.params = { ...n.params, text }; n.at = { ...n.at, z: 148 }; mapK(t, id, 'at.z', (v) => near(v, 142) || near(v, 166) ? 148 : v); n.about = `${text}, chalked over the ${id.endsWith('l') ? 'left' : 'right'} window.`; }
  node(t, 'win-left').about = 'Window 1, a kiosk window with an awning and a counter: someone buying one kit.';
  node(t, 'win-right').about = 'Window 2, a kiosk window with an awning and a counter: the biggest buyers.';
}

// ── 183: "memory goes beyond screen, also make 2 ram sticks not more like one it looks unnatural" ──
// in chapter 4 the kit floated 5 mm up on a 0.3 tilt: its near stick sank through the desk and the two read as one. It
// floats high enough to clear the desk at the size it is shown (×1.6 beside Crucial), so both sticks show whole
{
  const n = node(take('auction@desk'), 'kit');
  n.params = { ...n.params, float: 16 };
}

writeGraph(DIR, BOARD, g);
console.log('review 2 applied to', ALL.join(', '));
