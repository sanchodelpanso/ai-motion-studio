#!/usr/bin/env node
// Every Type of Computer Memory Explained: chapters 2 on (Why a ladder, Registers, …), written by hand in the board's
// Cream Studio world, the way chapter 1 was (scripts/memory-takes.mjs). Unlike that script, writing here only adds
// this script's takes and its new parts' descriptions: the board's look patch, the other parts and the takes edited by
// hand since (the-clock@ch) are left exactly as they are.
//
//   node scripts/memory-chapters.mjs write [take…]       write takes (and the new parts' descriptions) and play them
//   node scripts/memory-chapters.mjs frames <take> [t…]   draw a take at moments (seconds into it) → renders/memory/frames
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const BOARD = 'every-type-of-computer-memory-explained';
const API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'renders/memory/frames');
const deg = (a) => a * Math.PI / 180;
const num = (d, about) => ({ kind: 'number', default: d, about });
const text = (d, about) => ({ kind: 'text', default: d, about });

// ── the new parts (their code: storyboards/motion/<board>/parts/<type>/<type>.js) ──
export const TYPES = {
  motherboard: {
    about: 'A motherboard at real size (ATX, 305 × 244 mm), the processor socket at the origin: charcoal board and traces, the socket frame and lever (the processor itself is its own node, a cpu at .375), VRM chokes under two brushed heatsinks, polymer capacitors, four DIMM slots to the right with two DDR5 sticks standing in slots 2 and 4 (60 and 78 mm from the core), a steel-armoured PCIe slot and an M.2 socket below it (the SSD its own node), the chipset heatsink, power connectors, mounting holes, small chips and passives.',
    size: [305, 244], params: {},
    channels: { pale: num(0, 'all of it an unlit pale model'), fade: num(0, 'everything but the socket goes pale (what lies outside the reach of one step)') },
  },
  'reach-ring': {
    about: 'How far something travels in one step: a flat disc of light lying on the board round a centre, faint inside, a bright rim at its edge (coral for light, gold for a signal in a copper wire).',
    size: [200, 200], params: { col: text('coral', "the light's colour: coral or gold") },
    channels: { r: num(0, 'its radius, mm'), on: num(1, 'how strongly it shows, 0 → 1') },
  },
  'sram-cell': {
    about: 'One bit of the fastest memory (static RAM) on silicon, much enlarged (128 × 96 mm): six transistors (two access, two inverters of two) as raised active areas crossed by gates, the word line and two bit lines, the cross-coupling wires; the node that holds the bit glows coral. Around it, more cells of the same array can show.',
    size: [128, 96], params: {},
    channels: { count: num(6, 'transistors lit and numbered, 0 → 6'), array: num(0, 'the cells round it shown, 0 → 1 (a 15 × 15 sheet)') },
  },
  'chip-field': {
    about: 'Thousands of memory chips laid out on the paper in a grid (60 × 50, 40 mm chips on a 52 mm pitch), black epoxy with a cobalt die window and gold legs; they appear from the middle outward.',
    size: [3100, 2600], params: {}, channels: { n: num(1, 'how far out they have spread, 0 (none) → 1 (all 3,000)') },
  },
  keepsake: {
    about: 'The things you keep near or far, as small models: a brass house key on a ring (kind key), a short wooden shelf of books between bookends (books), a taped cardboard box (box).',
    size: [160, 120], params: { kind: text('key', 'key | books | box') }, channels: { pale: num(0, '1 an unlit pale model, 0 in its colours') },
  },
  'ladder-arrow': {
    about: 'A long white arrow lying on the paper along the foot of the ladder, pointing down it: FAST · TINY printed at its top end, SLOW · HUGE at its point; BIGGER, CHEAPER and SLOWER, each with a chevron down, printed along it as they are said.',
    size: [80, 1600], params: { len: num(1600, 'its length along -z, mm') },
    channels: { grow: num(1, 'drawn out from its top end, 0 → 1'), b: num(0, 'BIGGER shown, 0 → 1'), c: num(0, 'CHEAPER shown'), s: num(0, 'SLOWER shown') },
  },
  'register-file': {
    about: "Inside a processor core, much enlarged: a cobalt roof over a charcoal floor (360 × 200 mm) that lifts off to show the register file, sixteen trays side by side (RAX … R15), each a row of 64 bit cells (coral a one, dark a zero), the register's name at its left end and an adder at the right with short wires from the trays to it and from it back.",
    size: [360, 200],
    params: { regs: { kind: 'list', default: [], about: '16 values (numbers), one a tray' }, op: { kind: 'list', default: [0, 1, 2], about: 'the add: [a, b, into] tray indices' } },
    channels: { lid: num(0, 'the roof lifted away, 0 → 1'), names: num(16, 'names lit, 0 → 16'), pick: num(0, 'the two operand trays and the target lit, 0 → 1'), flow: num(0, 'the operands carried along the wires into the adder, 0 → 1'), land: num(0, 'the sum carried back and written into the target, 0 → 1'), drop: num(0, 'the byte dropping into tray 0, 0 → 1') },
  },
  latch: {
    about: "One register bit, much enlarged (160 × 110 mm): two inverting gates facing opposite ways on silicon, the output of each wired into the input of the other, so each holds the other; the wire that carries a one glows coral, the other is dark, a white badge on each reads 1 or 0; a write line comes in from the right.",
    size: [160, 110], params: {},
    channels: { q: num(0, 'the stored bit: 0 or 1 (between, the gates flip over)'), write: num(0, 'a write pulse travelling in along the write line, 0 → 1'), badges: num(1, 'the 1 / 0 badges shown, 0 → 1') },
  },
};

// ── the voice: each word of a scene, where it is spoken on the video's clock (renders/voice/<board>) ──
const doc = () => JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
function voiceWords() {
  const d = doc(), dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const clips = new Map(man.clips.map(c => [c.id, c])), out = {};
  for (const s of d.scenes) {
    const list = out[s.id] = [];
    for (const p of s.narration) {
      if (!p.say) continue;
      const c = clips.get(`${s.id}__${p.id}`), words = p.say.split(/\s+/).filter(Boolean), a = JSON.parse(readFileSync(path.join(dir, `clip-${c.id}.align.json`), 'utf8'));
      const starts = []; let inWord = false;
      a.characters.forEach((ch, i) => { if (/\s/.test(ch)) inWord = false; else if (!inWord) { inWord = true; starts.push(a.starts[i]); } });
      words.forEach((w, i) => list.push({ part: p.id, word: i, said: w, t: c.start + (starts[i] ?? c.seconds * i / words.length) }));
    }
  }
  return out;
}

/**
 * A chapter as one shot: its scenes, a node list, clips on its clock, and cues on the voice's words.
 * T(scene, word, nth) is when a word is spoken (seconds into the chapter); track() keys a property through the whole
 * shot at moments in seconds; drv() drives a channel from a moment.
 */
function chapter(id) {
  const d = doc(), scenes = d.scenes.filter(s => s.chapter === id), W = voiceWords(), t0 = scenes[0].start;
  const L = +(scenes.at(-1).end - t0).toFixed(3);
  const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9%×]+/g, '');
  const T = (scene, word, nth = 0) => {
    const want = norm(word); let seen = 0;
    const w = W[scene].find(x => norm(x.said) === want && seen++ === nth);
    if (!w) throw new Error(`"${word}" is not spoken in ${scene}: ${W[scene].map(x => x.said).join(' ')}`);
    return +(w.t - t0).toFixed(3);
  };
  const sceneAt = (sid) => { const s = d.scenes.find(x => x.id === sid); return [+(s.start - t0).toFixed(3), +(s.end - t0).toFixed(3)]; };
  const instances = [], clips = [];
  let n = 0;
  const node = (o) => instances.push({ ch: {}, ...o, at: { x: 0, y: 0, z: 0, ...o.at } });
  const track = (target, channel, pts) => {
    pts = [...pts].sort((a, b) => a[0] - b[0]);
    if (pts[0][0] > 0) pts = [[0, pts[0][1]], ...pts];
    let last = 0;
    const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
    clips.push({ id: `${target}-${channel.replace(/\W/g, '')}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
  };
  const drv = (target, channel, t, from, to, length = .6, ease = 'eio') => clips.push({ id: `${target}-${channel.replace(/\W/g, '')}-d${++n}`, target, verb: 'drive', channel, from, to, start: { at: +t.toFixed(3) }, length: +length.toFixed(3), ease, by: 'hand', moment: `at-${t.toFixed(2)}` });
  const seq = (notes) => ({ scene: scenes[0].id, length: L, dim: '3d', transition: { kind: 'cut', length: 0 }, instances, clips, made: { by: 'hand', at: Date.now(), notes }, span: scenes.map(s => s.id) });
  return { scenes, L, T, sceneAt, node, track, drv, seq, instances };
}
const O = (t, yaw, pitch, dist, lens = 24) => [...t, yaw, pitch, dist, lens];
const model = (name) => { try { return JSON.parse(readFileSync(path.join(ROOT, 'blender/models', name, 'latest.json'), 'utf8')).glb; } catch { return ''; } };

/**
 * The ladder as chapter 1 leaves it (the-clock@ch at its end): the road lifted into nine steps falling away from the
 * processor along -z, each memory on its step at x 32 and its clock card at the back of the step at x -92, turned to
 * the ladder's camera. Places it in a chapter (ids prefixed), lit or pale, shown or not.
 */
const LADDER = {
  SP: 190, N: 9, RISER: 56, TOP: 6, DEV_X: 32, DEV_DZ: -12, CARD_X: -92, CARD_DZ: 50, DEV_SC: 1.35, YAW: deg(130),
  items: [['core', 'cpu', null], ['cache', 'cache-chip', ['3', 'SECONDS', '1 ns'], 'CACHE'], ['ram', 'ram-pair', ['6', 'MINUTES', '100 ns'], 'RAM'], ['vram', 'gpu-card', ['6', 'MINUTES', '100 ns'], 'VRAM'], ['hbm', 'hbm-package', ['6', 'MINUTES', '100 ns'], 'HBM'],
    ['firmware', 'bios-chip', ['3', 'HOURS', '3 µs'], 'FIRMWARE'], ['ssd', 'm2-ssd', ['4', 'DAYS', '0.1 ms'], 'SSD'], ['disk', 'hard-disk', ['1', 'YEAR', '10 ms'], 'HARD DISK'], ['tape', 'tape-cart', ['6K', 'YEARS', '60 s'], 'TAPE']],
  y: (i) => 6 + 56 * (9 - 1 - i), z: (i) => -i * 190,
};
function ladder(C, o = {}) {
  if (o.from) return carryLadder(C, o.from, o);
  const L = LADDER, a = o.a ?? 1, ids = {};
  C.node({ id: 'road', type: 'road', about: 'The road of memories lifted into the ladder.', params: { n: L.N, step: L.SP, width: 290, lead: 110, riser: L.RISER }, ch: { rise: o.rise ?? 1 } });
  L.items.forEach(([id, type, reading, name], i) => {
    const core = id === 'core';
    C.node({ id, type, about: `${name ?? 'The processor'} on its step.`, at: core ? { x: 20, y: L.y(0), z: 0, sc: 1.15, a } : { x: L.DEV_X, y: L.y(i), z: L.z(i) + L.DEV_DZ, sc: L.DEV_SC, a }, ...(id === 'disk' && { params: { model: model('hard-disk') } }) });
    const tag = core ? 'clock' : `tag-${id}`;
    C.node({ id: tag, type: 'clock-card', about: core ? 'The clock: one step of the processor is one second.' : `${name}: its time on the clock.`, at: { x: L.CARD_X, y: L.y(i), z: L.z(i) + L.CARD_DZ, rot: L.YAW, sc: 1.3, a }, params: core ? { times: o.clockTimes ?? [['1', 'SECOND', '0.3 ns']] } : { name, times: [reading], ...(id === 'tape' && { numw: .44 }) } });
    ids[id] = { item: id, tag, i };
  });
  return ids;
}

/**
 * Every node of a take as it stands at the take's end: its at, params and channels with each clip's last value held
 * (keys: the last key; a drive: its `to`). The next chapter starts from this, so a hand edit to the take before it
 * carries over instead of a second copy of the layout drifting.
 */
function endOf(key) {
  const seq = readGraph(path.join(ROOT, 'storyboards/motion'), BOARD).sequences[key];
  if (!seq) throw new Error(`no take ${key} on ${BOARD}`);
  const out = Object.fromEntries(seq.instances.map(n => [n.id, { ...n, at: { ...n.at }, params: { ...n.params }, ch: {} }]));
  const clips = [...seq.clips].sort((a, b) => (a.start?.at ?? 0) - (b.start?.at ?? 0));
  for (const c of clips) {
    const n = out[c.target], v = c.verb === 'keys' ? c.keys.at(-1)[1] : c.verb === 'drive' ? c.to ?? 1 : c.verb === 'exit' ? 0 : c.verb === 'enter' ? 1 : undefined;
    if (!n || v === undefined) continue;
    if (c.channel.startsWith('at.')) n.at[c.channel.slice(3)] = v;
    else if (n.type === 'camera') n.params[c.channel] = v;
    else n.ch[c.channel] = v;
  }
  return out;
}

/**
 * The ladder exactly as take `from` leaves it: road (its params and rise), each memory and its card, the arrow, all
 * where that take's last frame has them, every channel held at its end value through this chapter (a node's `ch` is no
 * rest value, so each is a held track). Returns the ids as ladder() does, plus `end` (the whole end state, the camera
 * in it) so a chapter can aim at where things really stand.
 */
function carryLadder(C, from, o = {}) {
  const end = endOf(from), ids = {}, hold = new Set(o.hold ?? []);
  const place = (id) => {
    const n = end[id];
    if (!n) throw new Error(`${from} has no ${id}: the ladder there is not the one this expects`);
    const { ch, ...rest } = n;
    C.node({ ...rest, ch: {}, ...(o.params?.[id] && { params: { ...rest.params, ...o.params[id] } }) });
    for (const [k, v] of Object.entries(ch)) if (!hold.has(`${id}.${k}`)) C.track(id, k, [[0, v], [C.L, v]]);
  };
  place('road');
  LADDER.items.forEach(([id], i) => { const tag = id === 'core' ? 'clock' : `tag-${id}`; place(id); place(tag); ids[id] = { item: id, tag, i }; });
  if (end.arrow) place('arrow');
  ids.end = end;
  return ids;
}

// ── the takes ──
const TAKES = {
  // Chapter 2 · Why a ladder (light, the-ladder) as one shot in three places. light: a motherboard at real size seen
  // from above; in one step (the clock card flipping 0 → 1 SECOND as it ends) a ring of light spreads 9 cm from the core
  // and stops, past the RAM; a signal in a copper wire, 4.5 cm, short of it; everything outside goes pale and the reach
  // closes onto the processor itself. the-ladder: one bit of SRAM, its six transistors counted; the cells round it, the
  // sheet becoming a chip, 3,000 chips for a terabyte; a key, books and a box beside the road, each memory lighting
  // by its keepsake (instant, near, far); the road lifting into chapter 1's ladder with the arrow along its foot
  // (BIGGER · CHEAPER · SLOWER), then only the top step left lit.
  'ladder@ch': () => {
    const C = chapter('ladder'), { T, track, drv, node, L: Lc } = C, LD = LADDER;
    const MBX = -3000, SCX = 4000, eioJs = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const tOne = T('light', 'one'), tCm = T('light', 'centimetres'), tHand = T('light', 'hand'), tSig = T('light', 'signal'), tLess = T('light', 'less');
    const tSo = T('light', 'So'), tMm = T('light', 'millimetres'), tTiny = T('light', 'tiny');
    const tStart = C.sceneAt('the-ladder')[0], tSix = T('the-ladder', 'six'), tBit = T('the-ladder', 'bit'), tTera = T('the-ladder', 'terabyte'), tChips = T('the-ladder', 'chips');
    const tThings = T('the-ladder', 'So'), tKeys = T('the-ladder', 'Keys'), tBooks = T('the-ladder', 'Books'), tBoxes = T('the-ladder', 'boxes');
    const tInstant = T('the-ladder', 'instant'), tNear = T('the-ladder', 'near'), tFar = T('the-ladder', 'far'), tLadder = T('the-ladder', 'ladder');
    const tBigger = T('the-ladder', 'bigger'), tCheaper = T('the-ladder', 'cheaper'), tSlower = T('the-ladder', 'slower'), tTake = T('the-ladder', "We'll");

    node({ id: 'camera', type: 'camera', about: 'One camera through the chapter.', params: { orbit: O([MBX + 20, 0, 25], 0, 58, 640, 30) } });
    // ── light: the board, its processor and SSD, the clock, the rings and their labels ──
    node({ id: 'mb', type: 'motherboard', about: 'A motherboard at real size.', at: { x: MBX } });
    node({ id: 'mbcpu', type: 'cpu', about: 'The processor in its socket (45 mm).', at: { x: MBX, y: 4.9, z: 0, sc: .375 } });
    node({ id: 'mbssd', type: 'm2-ssd', about: 'The SSD in its M.2 slot.', at: { x: MBX + 3, y: 3.2, z: 118, sc: .667 } });
    node({ id: 'mbclock', type: 'clock-card', about: 'The clock: one step of the processor is one second.', at: { x: MBX + 226, z: -40, sc: .85 }, params: { times: [['0', 'SECONDS', '0 ns'], ['1', 'SECOND', '0.3 ns'], ['0', 'SECONDS', '0 ns'], ['1', 'SECOND', '0.3 ns']] } });
    node({ id: 'ring-light', type: 'reach-ring', about: 'How far light gets in one step: 9 cm.', at: { x: MBX, y: 1.9 }, params: { col: 'coral' } });
    node({ id: 'ring-wire', type: 'reach-ring', about: 'How far a signal in a copper wire gets: about 4.5 cm.', at: { x: MBX, y: 2.0 }, params: { col: 'gold' } });
    node({ id: 'patch', type: 'reach-ring', about: 'The only place memory can be reached in one step: millimetres round the core.', at: { x: MBX, y: 7.4 }, params: { col: 'coral' } });
    const lab = (id, about, at, params) => node({ id, type: 'label', about, at: { x: MBX + at[0], y: at[1], z: at[2] }, params: { yaw: 0, ...params } });
    const ang = deg(122), ex = 90 * Math.cos(ang), ez = 90 * Math.sin(ang);
    lab('l-light', 'Light, in one step.', [-70, 44, 128], { text: '9 CM', sub: 'LIGHT, IN ONE STEP', size: 13, to: [ex + 70, 2 - 44, ez - 128] });
    lab('l-hand', 'About a hand.', [-70, 44, 128], { text: '9 CM', sub: 'ABOUT A HAND’S WIDTH', size: 13, to: [ex + 70, 2 - 44, ez - 128] });
    lab('l-wire', 'A signal in a wire.', [-14, 36, -104], { text: '4.5 CM', sub: 'A SIGNAL IN A WIRE', col: 'blue', size: 11, to: [14 + 45 * Math.cos(deg(-100)), 2 - 36, 104 + 45 * Math.sin(deg(-100))] });
    lab('l-mm', 'Within millimetres.', [34, 22, -30], { text: 'WITHIN MILLIMETRES', sub: 'ONLY A LITTLE FITS HERE', size: 3.6, to: [-34 + 6, 7.4 - 22, 30 - 6] });
    for (const id of ['l-light', 'l-hand', 'l-wire', 'l-mm']) track(id, 'on', [[0, 0]]);

    // the step: the clock flips over as the ring stops; the pulse crosses the core once while it spreads
    const s0 = tOne, s1 = tCm + .1;
    track('mbcpu', 'beat', [[0, 0], [s0, 0], [s1, .42], [s1 + .05, 1], [tSig, 1], [tLess + .1, 1.42], [tLess + .15, 2]]);
    track('mbclock', 'i', [[s1 - .45, 0], [s1, 1, 'linear'], [tSig - .5, 1], [tSig - .05, 2, 'linear'], [tLess - .25, 2], [tLess + .2, 3, 'linear']]);
    track('ring-light', 'r', [[s0, 0], [s1, 90]]);                       // light: one speed, so linear
    track('ring-light', 'on', [[0, 1], [tSig - .2, 1], [tSig + .4, .35, 'eio'], [tSo + .2, .35], [tSo + 1.1, 0, 'eio']]);
    track('l-light', 'on', [[s1 - .1, 0], [s1 + .45, 1, 'eout'], [tHand - .6, 1], [tHand - .3, 0]]);
    track('l-hand', 'on', [[tHand - .3, 0], [tHand, 1, 'eout'], [tSig - .3, 1], [tSig + .2, 0]]);
    track('ring-wire', 'r', [[tSig, 0], [tLess + .2, 45], [tMm - .7, 45], [tMm + .3, 23, 'eio']]);
    track('ring-wire', 'on', [[0, 1], [tMm + .2, 1], [tMm + .7, 0, 'eio']]);
    track('l-wire', 'on', [[tLess + .1, 0], [tLess + .55, 1, 'eout'], [tSo + .6, 1], [tSo + 1, 0]]);
    track('mb', 'fade', [[tSo + .3, 0], [tSo + 1.4, 1, 'eio']]);
    track('mbssd', 'pale', [[tSo + .3, 0], [tSo + 1.4, 1, 'eio']]);
    track('patch', 'r', [[tMm, 0], [tMm + .7, 9, 'eout']]);
    track('l-mm', 'on', [[tMm + .3, 0], [tMm + .8, 1, 'eout']]);

    // ── the price: one bit, its six transistors; the sheet; a chip; three thousand of them ──
    node({ id: 'cell', type: 'sram-cell', about: 'One bit of the fastest memory: six transistors.', at: { x: SCX, a: 0 } });
    node({ id: 'chips', type: 'chip-field', about: 'A terabyte of it: some 3,000 chips.', at: { x: SCX, a: 0 } });
    node({ id: 'l-bit', type: 'label', about: 'One bit.', at: { x: SCX + 74, y: 0, z: 72 }, params: { text: 'ONE BIT', sub: 'SIX TRANSISTORS', size: 7, yaw: 15, to: [-74, 16, -72] } });
    node({ id: 'tb', type: 'clock-card', about: 'A terabyte of it.', at: { x: SCX + 900, z: 1300, rot: deg(15), sc: 10, a: 0 }, params: { name: '1 TB OF IT', numw: .5, times: [['3,000', 'CHIPS', '']] } });
    track('cell', 'at.a', [[tStart - .001, 0], [tStart, 1], [tChips - .3, 1], [tChips + .2, 0]]);
    track('cell', 'count', [[0, 0], [tSix - .05, 0], [tSix + 1.25, 6]]);
    track('l-bit', 'on', [[0, 0], [tBit - .5, 0], [tBit, 1, 'eout'], [tTera - .4, 1], [tTera, 0]]);
    track('cell', 'array', [[tTera - .45, 0], [tTera + .7, 1, 'eout']]);
    track('cell', 'at.sc', [[tTera + .75, 1], [tTera + 1.35, 40 / (15 * 128), 'eio']]);
    track('chips', 'at.a', [[tTera + 1.1, 0], [tTera + 1.15, 1]]);
    track('chips', 'n', [[tTera + 1.15, 0], [tThings - .1, 1, 'eout']]);
    track('tb', 'at.a', [[tChips - .5, 0], [tChips, 1, 'eout'], [tThings - .1, 1], [tThings, 0]]);

    // ── keepsakes beside the road; each memory lighting by its own; the road rising into the ladder ──
    const ids = ladder(C, { a: 0, rise: 0 });
    const KX = -262, keep = [['key', 'key', 'Keys in your pocket.', 0, 2.3, tKeys], ['books', 'books', 'Books on a shelf.', 2, 1.4, tBooks], ['box', 'box', 'Old boxes in the attic.', 7, 2, tBoxes]];
    const R0 = tLadder - .05, R1 = tLadder + 2.1, N = LD.N, ST = .08;
    // all three arrive on "your own things", nearest first; each card lands on its own word
    const tComp = T('the-ladder', 'computer');
    keep.forEach(([id, kind, about, i, sc], j) => {
      const t = tComp + .25 + j * .45;
      node({ id, type: 'keepsake', about, at: { x: KX, z: LD.z(i) + 20, sc, a: 0 }, params: { kind } });
      track(id, 'at.a', [[t - .15, 0], [t + .1, 1], [R0, 1], [R0 + .7, 0, 'eio']]);
      track(id, 'at.y', [[t - .15, 40], [t + .35, 0, 'eout'], [R0, 0], [R0 + .7, -60, 'ein']]);
    });
    const kl = [['l-key', 'IN YOUR POCKET', 0, tKeys], ['l-books', 'ON A SHELF', 2, tBooks], ['l-box', 'IN THE ATTIC', 7, tBoxes]];
    // each keepsake's card standing on the paper in front of it
    for (const [id, text, i, t] of kl) {
      node({ id, type: 'label', about: text, at: { x: KX + 10, y: 0, z: LD.z(i) + (i === 7 ? 270 : 150) }, params: { text, size: 26, yaw: 18 } });
      track(id, 'on', [[t, 0], [t + .4, 1, 'eout'], [R0 - .2, 1], [R0 + .3, 0]]);
    }
    // the memory by each keepsake, with its own clock card on the paper at the road's right: the processor (1 second:
    // instant), RAM (6 minutes: near), the hard disk (1 year: far); on "ladder" each card walks to its step
    const ml = [['core', 0, tInstant], ['ram', 2, tNear], ['disk', 7, tFar]], mlIds = ml.map(m => m[0]);
    const ROAD_YAW = deg(18);
    for (const [item, i, t] of ml) {
      const tag = ids[item].tag, [, b] = [0, R0 + (R1 - R0) * (1 + ST * i) / (1 + ST * (N - 1))];
      track(item, 'at.a', [[t - .55, 0], [t - .2, 1, 'eout']]);
      track(tag, 'at.a', [[t - .35, 0], [t, 1, 'eout'], ...(item === 'core' ? [] : [[tTake, 1], [tTake + .6, .25, 'eio']])]);
      track(tag, 'at.x', [[R0, 205], [b + .2, LD.CARD_X, 'eio']]);
      track(tag, 'at.z', [[R0, LD.z(i) + 70], [b + .2, LD.z(i) + LD.CARD_DZ, 'eio']]);
      track(tag, 'at.rot', [[R0, ROAD_YAW], [b + .2, LD.YAW, 'eio']]);
      track(tag, 'at.sc', [[R0, 1.8], [b + .2, 1.3, 'eio']]);
    }
    // every step: its height as the road lifts (each step's own eased stretch), the others arriving with it
    const stepAt = (i) => [R0 + (R1 - R0) * (ST * i) / (1 + ST * (N - 1)), R0 + (R1 - R0) * (1 + ST * i) / (1 + ST * (N - 1))];
    track('road', 'rise', [[R0, 0], [R1, 1]]);
    LD.items.forEach(([id], i) => {
      const [a, b] = stepAt(i), top = LD.y(i), tag = ids[id].tag;
      track(id, 'at.y', [[a, LD.TOP], [b, top, 'eio']]);
      track(tag, 'at.y', mlIds.includes(id) ? [[R0, 0], [a, LD.TOP, 'eio'], [b, top, 'eio']] : [[a, LD.TOP], [b, top, 'eio']]);
      // from the top: every step but the first goes pale, its card dim
      const core = id === 'core';
      // the others stand pale on the road from the start of the rise and take their colours as their step arrives (as in
      // chapter 1: a fade in through transparency flared white on their glossy parts)
      if (!mlIds.includes(id)) {
        track(id, 'at.a', [[R0 - .06, 0], [R0 - .05, 1]]);
        track(tag, 'at.a', [[b - .1, 0], [b + .35, 1, 'eout'], [tTake, 1], [tTake + .6, .25, 'eio']]);
      }
      if (!core) track(id, 'pale', mlIds.includes(id) ? [[tTake, 0], [tTake + .6, 1, 'eio']] : [[0, 1], [b - .2, 1], [b + .35, 0, 'eio'], [tTake, 0], [tTake + .6, 1, 'eio']]);
    });
    node({ id: 'arrow', type: 'ladder-arrow', about: 'Down the ladder: bigger, cheaper, slower.', at: { x: 262, z: 60 }, params: { len: 1720 } });
    drv('disk', 'lid', 0, 2, 2, .01, 'linear'); track('disk', 'spin', [[0, 0], [Lc, 1.5 * Lc]]);   // as chapter 1 has it: lid off, turning
    track('arrow', 'grow', [[0, 0], [tLadder + .8, 0], [tLadder + 1.8, 1, 'eio']]);
    track('arrow', 'b', [[tBigger - .1, 0], [tBigger + .25, 1]]); track('arrow', 'c', [[tCheaper - .1, 0], [tCheaper + .25, 1]]); track('arrow', 's', [[tSlower - .1, 0], [tSlower + .25, 1]]);
    track('arrow', 'at.a', [[0, 1], [tTake, 1], [tTake + .6, .3, 'eio']]);

    // ── the camera ──
    const MB0 = O([MBX + 40, 0, 25], 0, 58, 650, 30), MB1 = O([MBX + 34, 0, 22], 0, 60, 600, 30), MB2 = O([MBX + 4, 4, 2], 0, 62, 250, 30), MB3 = O([MBX + 2, 6, 0], 4, 64, 150, 30);
    const SC0 = O([SCX, 8, 0], 15, 52, 330, 30), SC1 = O([SCX, 8, 0], 18, 50, 290, 30), SC2 = O([SCX, 0, 0], 15, 55, 1900, 30), SC3 = O([SCX + 120, 0, 260], 15, 52, 5600, 30);
    const RD0 = O([-150, 10, 20], 18, 26, 880, 30), RD1 = O([-110, 10, -260], 18, 24, 1350, 30), RD2 = O([-60, 20, -540], 18, 25, 1960, 30);
    const LW = O([0, 200, -800], 128, 35, 3000, 25), LT = O([20, 440, 10], 128, 30, 1000, 24);
    track('camera', 'orbit', [
      [0, MB0], [s0, MB1, 'eio'], [tSo + .2, MB1], [tMm + .3, MB2, 'eio'], [tStart - .001, MB3, 'eio'],
      [tStart, SC0], [tTera - .5, SC1, 'eio'], [tTera + .75, SC2, 'eio'], [tThings - .001, SC3, 'eio'],
      [tThings, RD1], [T('the-ladder', 'own') + .6, RD2, 'eio'], [R0, RD2], [R0 + 1.1, O([-60, 160, -700], 80, 42, 3000, 26), 'eio'], [R1 + .4, LW, 'eio'], [tTake, LW], [Lc, LT, 'eio'],
    ]);
    return C.seq('Chapter 2 (Why a ladder) drawn by hand (scripts/memory-chapters.mjs): the reach of one step on a real motherboard, the price of one bit, keepsakes near and far, the ladder.');
  },

  // Chapter 3 · Registers (registers-where, registers-how) as one shot. From the top step of the ladder the camera dives
  // into the processor; inside one core the roof lifts on the register file: sixteen named trays of 64 bits. The byte
  // from the road drops into RAX (5); RBX holds 7; on "add" both are picked out, carried along their wires into the adder,
  // and 12 lands in RCX. The names light, all sixteen: 128 bytes. One bit, enlarged: two gates bracing each other, a
  // write flips it to one and it stays; back on the trays the wires run straight into the adder; on the ladder the top
  // step's card turns over: REGISTERS, one second, about a hundred bytes.
  'registers@ch': () => {
    const C = chapter('registers'), { T, track, drv, node, L: Lc } = C, LD = LADDER;
    const RFX = 3000, LX = 6000;
    const tProc = T('registers-where', 'processor'), tItself = T('registers-where', 'itself'), tRegs = T('registers-where', 'Registers:'), tFew = T('registers-where', 'few'), tNumbers = T('registers-where', 'numbers');
    const tAdd = T('registers-where', 'add'), tFirst = T('registers-where', 'first,'), tAnd = T('registers-where', 'and'), tLands = T('registers-where', 'lands'), tThird = T('registers-where', 'third.');
    const tOn = T('registers-where', 'On', 1),   // (the first "on" is "working on")
          tProgram = T('registers-where', 'program'), tSixteen = T('registers-where', 'sixteen'), tBytes = T('registers-where', 'bytes.');
    const tHow = C.sceneAt('registers-how')[0], tLoop = T('registers-how', 'loop,'), tEachHalf = T('registers-how', 'each', 1), tFlip = T('registers-how', 'Flip'), tOne = T('registers-how', 'one,'), tLocks = T('registers-how', 'locks');
    const tNothing = T('registers-how', 'Nothing'), tWires = T('registers-how', 'wires'), tCore = T('registers-how', 'core.'), tClockOn = T('registers-how', 'On'), tSecond = T('registers-how', 'second.'), tAlmost = T('registers-how', 'almost');

    // the ladder exactly as chapter 2's last frame leaves it (read from ladder@ch, so its hand edits carry over): the top
    // step lit, the rest pale and their cards dim, the arrow faint along its foot; the camera where chapter 2's stops
    const ids = ladder(C, { from: 'ladder@ch', hold: ['clock.i', 'core.beat', 'disk.spin'], params: { clock: { times: [['1', 'SECOND', '0.3 ns'], ['1', 'SECOND', '0.3 ns', 'REGISTERS', '100 BYTES']] } } });
    const E = ids.end, L0 = E.camera.params.orbit;
    node({ id: 'camera', type: 'camera', about: 'One camera through the chapter.', params: { orbit: L0 } });
    const spin0 = E.disk.ch.spin ?? 0; track('disk', 'spin', [[0, spin0], [Lc, spin0 + 1.5 * Lc]]);
    track('clock', 'i', [[tSecond - .45, 0], [tSecond + .1, 1, 'linear']]);
    track('core', 'beat', [[0, 0], [Lc, 0]]);

    // the register file inside one core, the byte that drops into it, the count card
    const regs = [5, 7, 98765, 3735928559, 1, 4294967296, 255, 123456789012, 16, 0, 77, 2048, 9007199254740991, 42, 65535, 999];
    node({ id: 'rf', type: 'register-file', about: 'Inside one core: the register file, sixteen trays of 64 bits, and an adder.', at: { x: RFX }, params: { regs, op: [0, 1, 2] } });
    node({ id: 'byte', type: 'byte', about: 'The byte from the road, dropping into RAX.', at: { x: RFX + 80, y: 90, z: -76, a: 0 } });
    node({ id: 'count', type: 'clock-card', about: 'A program can name sixteen registers: 128 bytes.', at: { x: RFX + 212, y: 0, z: 120, rot: deg(10), sc: 1.25, a: 0 }, params: { numw: .36, times: [['16', 'REGISTERS', '', 'A PROGRAM NAMES', '128 BYTES']] } });
    node({ id: 'l-direct', type: 'label', about: 'Wired straight in.', at: { x: RFX + 172, y: 4, z: -8 }, params: { text: 'NO TRIP', sub: 'WIRED STRAIGHT IN', size: 6.5, yaw: 16 } });
    // one bit of a register, enlarged
    node({ id: 'latch', type: 'latch', about: 'One register bit: two gates holding each other.', at: { x: LX } });
    node({ id: 'l-loop', type: 'label', about: 'Each holds the other.', at: { x: LX, y: 0, z: 78 }, params: { text: 'EACH HOLDS THE OTHER', size: 6.5, yaw: 6 } });
    node({ id: 'l-lock', type: 'label', about: 'It stays.', at: { x: LX + 96, y: 0, z: 40 }, params: { text: 'IT STAYS A ONE', size: 6, yaw: 6, col: '' } });
    for (const id of ['l-direct', 'l-loop', 'l-lock']) track(id, 'on', [[0, 0]]);

    // ── registers-where ──
    track('rf', 'lid', [[tRegs - .2, 0], [tRegs + .9, 1, 'eio']]);
    track('rf', 'names', [[0, 0], [tProgram, 0], [tSixteen + .2, 16]]);
    track('byte', 'at.a', [[tFew - .6, 0], [tFew - .4, 1], [tNumbers + .05, 1], [tNumbers + .1, 0]]);
    track('byte', 'at.y', [[tFew - .4, 90], [tNumbers, 8, 'ein']]);
    track('rf', 'drop', [[0, 0], [tNumbers - .05, 0], [tNumbers + .05, 1]]);
    track('rf', 'pick', [[tAdd - .1, 0], [tAdd + .35, 1, 'eout'], [tOn, 1], [tOn + .5, 0], [tNothing, 0], [tNothing + .3, 1], [tClockOn - .2, 1], [tClockOn, 0]]);
    track('rf', 'flow', [[0, 0], [tFirst + .05, 0], [tAnd - .05, 1, 'linear'], [tNothing, 1], [tNothing + .01, 0], [tWires, 0], [tCore + .1, 1, 'linear']]);
    track('rf', 'land', [[0, 0], [tAnd + .1, 0], [tThird + .1, 1, 'linear']]);
    track('count', 'at.a', [[tSixteen - .1, 0], [tSixteen + .35, 1, 'eout'], [tHow - .1, 1], [tHow, 0]]);
    // ── registers-how ──
    track('latch', 'q', [[0, 0], [tOne - .1, 0], [tOne + .15, 1, 'eio']]);
    track('latch', 'write', [[0, 0], [tFlip, 0], [tOne - .1, 1, 'linear'], [tOne - .09, 0]]);
    track('latch', 'badges', [[0, 0], [tLoop - .1, 0], [tLoop + .3, 1, 'eout']]);
    track('l-loop', 'on', [[tEachHalf - .1, 0], [tEachHalf + .35, 1, 'eout']]);
    track('l-lock', 'on', [[tLocks - .1, 0], [tLocks + .35, 1, 'eout']]);
    track('l-direct', 'on', [[tWires - .2, 0], [tWires + .2, 1, 'eout'], [tClockOn - .2, 1], [tClockOn, 0]]);

    // ── the camera ──
    const coreAt = [E.core.at.x + 20.7, E.core.at.y + 7, E.core.at.z - 20.7];
    const L1 = O(coreAt, 128, 56, 70, 24);
    const R0 = O([RFX, 14, 0], 10, 54, 520, 30), R1 = O([RFX + 20, 0, -10], 10, 52, 700, 30), R2 = O([RFX + 118, 0, -56], 14, 50, 330, 30), R3 = O([RFX + 40, 0, 0], 10, 52, 720, 30);
    const R4 = O([RFX + 90, 6, -56], 10, 58, 70, 30);
    const LA0 = O([LX, 8, 4], 6, 54, 330, 30), LA1 = O([LX + 6, 8, 4], 8, 54, 300, 30);
    const R5 = O([RFX + 122, 0, -56], 16, 48, 320, 30);
    // back on the top step for the card: aimed between the processor and its clock card, wherever chapter 2 left them
    const mid = [(E.core.at.x + E.clock.at.x) / 2, E.core.at.y + 14, (E.core.at.z + E.clock.at.z) / 2];
    const LT0 = O([mid[0] + 10, mid[1], mid[2] - 10], 128, 24, 760, 24), LT1 = O(mid, 128, 24, 680, 24);
    track('camera', 'orbit', [
      [0, L0], [tItself + .05, L1, 'eio'],
      [tItself + .06, R0], [tRegs + 1, R1, 'eio'], [tAdd + .1, R1], [tAdd + 1, R2, 'eio'], [tOn - .1, R2], [tOn + .6, R3, 'eio'],
      [tHow, R3], [tHow + .85, R4, 'eio'],
      [tHow + .86, LA0], [tNothing - .15, LA1, 'eio'],
      [tNothing - .14, R5], [tClockOn - .15, R5],
      [tClockOn - .14, LT0], [Lc, LT1, 'eio'],
    ]);
    return C.seq('Chapter 3 (Registers) drawn by hand (scripts/memory-chapters.mjs): into the core, the register file and an add, one latching bit, the first card.');
  },

  // A bench to look at new parts on, in the board's own light (never played).
  'lab@parts': () => {
    const C = chapter('ladder'), part = process.env.PART ?? 'motherboard', at = JSON.parse(process.env.AT ?? '{}'), params = JSON.parse(process.env.PARAMS ?? '{}'), ch = JSON.parse(process.env.CH ?? '{}');
    const cam = JSON.parse(process.env.CAM ?? '[[0,0,0],20,48,600,30]');
    C.node({ id: 'camera', type: 'camera', about: 'The bench camera.', params: { orbit: O(cam[0], cam[1], cam[2], cam[3], cam[4]) } });
    C.node({ id: 'thing', type: part, about: 'The part on the bench.', at, params, ch });
    for (const extra of JSON.parse(process.env.EXTRA ?? '[]')) C.node(extra);
    // channels held at a value through the bench: [[node, channel, value], …]
    for (const [id, chn, v] of JSON.parse(process.env.HOLD ?? '[]')) C.track(id, chn, [[0, v], [C.L, v]]);
    const s = C.seq('A bench for new parts.'); delete s.span; s.scene = 'light'; return s;
  },
};

// ── writing and drawing ──
// Takes restaged by hand in their files after this script wrote them: writing them again would throw those edits away
// (FORCE=1 to do it anyway). Later chapters read where these end (ladder(C, { from })) instead of copying them.
const HAND_EDITED = new Set(['ladder@ch']);
function write(keys) {
  const blocked = keys.filter(k => HAND_EDITED.has(k));
  if (blocked.length && !process.env.FORCE) throw new Error(`${blocked.join(', ')} edited by hand in its files since this script wrote it; writing it would lose those edits (FORCE=1 to overwrite)`);
  const dir = path.join(ROOT, 'storyboards/motion'), motion = readGraph(dir, BOARD);
  // a part's description here is its first draft: what was added to it by hand since (a param, a channel) is kept
  for (const [type, def] of Object.entries(TYPES)) if (existsSync(path.join(dir, BOARD, 'parts', type, `${type}.js`))) {
    const was = motion.components[type] ?? {};
    motion.components[type] = { ...def, ...was, params: { ...def.params, ...was.params }, channels: { ...def.channels, ...was.channels }, code: { file: `parts/${type}/${type}.js` }, made: { by: 'hand', at: was.made?.at ?? Date.now() } };
  }
  for (const key of keys) {
    const seq = TAKES[key]();
    motion.sequences[key] = seq;
    if (!key.startsWith('lab@')) motion.play = { ...motion.play, ...Object.fromEntries((seq.span ?? [seq.scene]).map(sc => [sc, key])) };
    console.log(`${key}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s`);
  }
  writeGraph(dir, BOARD, motion);
}
async function frames(key, times) {
  const r = await fetch(`${API}/api/storyboards/${BOARD}/motion/${encodeURIComponent(key)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times, width: Number(process.env.WIDTH ?? 1600) }) });
  const j = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 600));
  mkdirSync(OUT, { recursive: true });
  for (const f of j.frames) {
    const file = path.join(OUT, `${key.replace(/[@/]/g, '_')}-${f.t.toFixed(2).padStart(6, '0')}.jpg`);
    if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
    console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
  }
}
export { TAKES, chapter, ladder, LADDER, O };

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'write') write(args.length ? args : Object.keys(TAKES).filter(k => !k.startsWith('lab@')));
  else if (cmd === 'frames') { const [key, ...ts] = args; await frames(key, ts.length ? ts.map(Number) : [1, 4, 8, 12, 18]); }
  else console.log('node scripts/memory-chapters.mjs write [take…] · frames <take> [t…]');
}
