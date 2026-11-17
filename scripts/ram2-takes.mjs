#!/usr/bin/env node
// "Why AI Is Eating All the World's RAM", v2: the takes, written by hand from the story plan (docs/ram-story-v2.md), one
// span take per chapter on the voice's words. The look is a flat paper collage on cream graph paper seen from straight
// above (the creator's three style frames); the camera only drifts, the paper moves. Parts are code in
// storyboards/motion/<board>/parts/<type>/<type>.js; this script writes their descriptions (TYPES), the takes and the
// look patch (from look/patch.src.js).
//
//   node scripts/ram2-takes.mjs look                       build look/patch.json from look/patch.src.js
//   node scripts/ram2-takes.mjs write [take…]              write takes (and the parts' descriptions) and play them
//   node scripts/ram2-takes.mjs frames <take> [t…]         draw a take at moments (seconds into it) → renders/ram2/frames
//   node scripts/ram2-takes.mjs words <scene>              the scene's words and when each is spoken (seconds into its chapter)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import { guardGenerated, wroteGenerated } from '../tools/motion/lineage.ts';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const BOARD = 'why-ai-is-eating-all-the-worlds-ram-v2';
const API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'storyboards/motion'), MY = path.join(DIR, BOARD);
const OUT = path.join(ROOT, 'renders/ram2/frames'), SCRIPT = new URL(import.meta.url).pathname;
const num = (d, about) => ({ kind: 'number', default: d, about });
const text = (d, about) => ({ kind: 'text', default: d, about });
const list = (d, about) => ({ kind: 'list', default: d, about });

// ── the parts (their code: storyboards/motion/<board>/parts/<type>/<type>.js) ──
export const TYPES = {
  kit: {
    about: 'The kit of RAM, one of the four 3D objects: two bare black 16 GB DDR5 sticks, chips and gold contacts showing. Flat on the desk it is its own print; lifted, it floats tilted toward the camera and turns slowly.',
    size: [140, 80], params: { gap: num(-1, 'which chip of the first stick can be missing (channel gap)'), board: text('boardBlack', "the boards' role"), float: num(30, 'how high it floats, mm (before at.sc): more than its half-depth × sin(tilt)'), tilt: num(.62, 'its tilt toward the camera when lifted, radians') },
    channels: { lift: num(0, '0 flat on the desk → 1 floating, tilted'), spin: num(0, 'turns on its tilt (1 = a whole revolution)'), gap: num(0, '1: the chip at params.gap is missing') },
  },
  flaptag: {
    about: 'A luggage tag lying on the desk: cream card the colour of the desk, clipped corners, a copper eyelet; its reading is rows of dark split-flap tiles, one character a tile, cream bold condensed capitals, left-aligned.',
    size: [300, 160], params: { w: num(300, 'width, mm'), h: num(160, 'height, mm'), rows: list([{ h: 50 }], '[{h: tile height mm}]'), readings: list([['']], '[[row text, …], …]'), under: text('', 'the row a red marker underlines') },
    channels: { i: num(0, 'the reading (the tiles flip between whole values)'), under: num(0, 'the underline drawn, 0 → 1') },
  },
  note: {
    about: 'A marker note written on the desk: thin felt-tip capitals in black ink, then a curved arrow drawn to what it names.',
    size: [200, 80], params: { lines: list(['NOTE'], 'its lines'), px: num(22, "the capitals' height, mm"), arrow: list([], 'the arrow, [[x, z]] mm from the text’s top-left') },
    channels: { write: num(0, 'written: the words, then the arrow, 0 → 1') },
  },
  clipping: {
    about: 'A clipping lying on the desk: off-white printed paper with a title and an inked chart line (a pencil guess that can be rubbed out, a dot at the end), or one bar inked in parts.',
    size: [420, 300], params: { w: num(420, 'width, mm'), d: num(300, 'depth, mm'), kind: text('line', 'line | bar'), title: text('', 'its title'), source: text('', 'its source line'),
      points: list([[0, .2], [1, .8]], 'the line, [[x, y]] 0 → 1'), from: num(-1, 'the point the guess starts from'), guess: list([], 'the pencil guess after it, [[x, y]]'), years: list([], '[[x, label]]'), mark: text('', "the last point's label"), bars: list([], '[[share, label]]') },
    channels: { line: num(0, 'the ink line (or the bars) drawn, 0 → 1'), guess: num(0, 'the pencil guess drawn'), rub: num(0, 'the guess rubbed out'), dot: num(0, "the last point's dot and label") },
  },
  trail: {
    about: 'A dotted ink line drawn across the desk, ending in a marker question mark.',
    size: [400, 200], params: { pts: list([[0, 0], [100, 0]], 'its path, [[x, z]] mm'), q: list([], 'the question mark [x, z, px]'), step: num(11, 'between dots, mm') },
    channels: { draw: num(0, 'the line drawn, 0 → 1'), q: num(0, 'the question mark written, 0 → 1') },
  },
};

Object.assign(TYPES, {
  wafer: {
    about: 'The wafer, one of the four 3D objects: a 300 mm silicon disc printed with about a thousand chips. Lifted it floats tilted toward the camera, turning slowly; a band of light can sweep across its chips.',
    size: [300, 300], params: { float: num(96, 'how high it floats, mm (before at.sc): more than its radius × sin(tilt), or it dips under the desk'), tilt: num(.52, 'its tilt when lifted, radians') },
    channels: { lift: num(0, '0 flat → 1 floating, tilted'), spin: num(0, 'turns'), shine: num(-1, 'the band of light across it, 0 → 1') },
  },
  record: { about: 'A vinyl record as a die-cut print lying on the desk: black grooves, a plain label, a white cut edge.', size: [300, 300], params: { d: num(300, 'its diameter, mm') }, channels: {} },
  die: { about: 'One memory chip lifted off the wafer: a small dark die, in 3D so it can fly.', size: [12, 14], params: { w: num(12.4, 'width, mm'), d: num(14, 'depth, mm') }, channels: {} },
  logocard: { about: "A company's real logo on a small cream card.", size: [160, 60], params: { logo: text('', 'the logo asset'), w: num(160, 'width, mm'), d: num(60, 'depth, mm') }, channels: {} },
  board: { about: 'The board: a charcoal card with a cream deckled border and a fine halftone texture; chalk is drawn on it.', size: [960, 660], params: { w: num(960, 'width, mm'), d: num(660, 'depth, mm') }, channels: {} },
  chalk: {
    about: 'Chalk drawn on the board: white hand-drawn lines and flat dusty cobalt or coral fills (an oven, a tray of chips, a buyer, a line).',
    size: [60, 80], params: { kind: text('tray', 'oven | tray | phone | laptop | console | car | server | rack | chat | chip | path | paths | box | text'), w: num(60, 'its box width, mm'), h: num(80, 'its box height, mm'),
      pts: list([], "a path's points [[x, z]]"), paths: list([], 'several paths'), dash: num(0, '1: dashed'), cols: num(4, "a tray's chips across"), rows: num(5, "a tray's chips down"), label: text('', "a tray's number"), lw: num(0, 'line width, mm'), text: text('', 'chalk handwriting'), px: num(30, "the handwriting's size"), layer: num(0, 'drawn over lower layers') },
    channels: { draw: num(0, 'its lines drawn on, 0 → 1'), fill: num(0, "a tray's chips filled, 0 → 1"), hot: num(0, 'the fill from cobalt to coral, 0 → 1'), erase: num(0, 'rubbed out to a smudge, 0 → 1'), lab: num(0, 'its number written, 0 → 1'), dim: num(0, 'dimmed, 0 → 1') },
  },
});

Object.assign(TYPES, {
  hbm: { about: 'The stacked AI memory (HBM), one of the four 3D objects: twelve thin layers on a base die, coral wires through them; lifted it floats tilted, turning slowly.', size: [11, 10],
    params: { float: num(9, 'how high it floats (before at.sc)'), tilt: num(.5, 'its tilt when lifted') },
    channels: { lift: num(0, '0 flat → 1 floating'), spin: num(0, 'turns'), layers: num(12, 'layers dropped in, 0 → 12'), wires: num(0, 'the wires lit, 0 → 1'), crack: num(0, 'a layer cracks, 0 → 1'), dark: num(0, 'the stack goes dead grey, 0 → 1') } },
  chip1103: { about: "Intel's 1103 memory chip (white ceramic, gold lid, gold pins), or a processor (kind cpu), one of the four 3D objects: flat it is its own print; lifted it floats tilted, turning slowly.", size: [23, 9],
    params: { logo: text('', "the maker's logo on its lid"), text: text('1103', 'its number'), kind: text('dip', 'dip | cpu'), float: num(9, 'how high it floats'), tilt: num(.55, 'its tilt') },
    channels: { lift: num(0, '0 flat → 1 floating'), spin: num(0, 'turns') } },
  stamp: { about: 'A red ink stamp landing on the paper (SOLD, CLOSED).', size: [140, 70], params: { text: text('SOLD', 'its word'), px: num(40, "its capitals' height"), y: num(4.2, 'height above the desk') }, channels: { on: num(0, 'lands, 0 → 1') } },
  photo: { about: 'A real photograph as a die-cut halftone print lying on the desk.', size: [240, 240], params: { photo: text('', 'the cut-out asset'), crop: list([0, 0, 1, 1], '[x0, y0, x1, y1] shares of the picture'), w: num(240, 'width, mm'), ratio: num(1, 'height over width'), y: num(2, 'height above the desk') }, channels: {} },
  core: { about: 'A panel of magnetic core memory as a die-cut print: woven rings on crossing wires.', size: [220, 160], params: { w: num(220, 'width'), d: num(160, 'depth') }, channels: {} },
  age: { about: 'The flashback: a warm aged tint over the whole desk, faded by at.a.', size: [2200, 1400], params: { w: num(2200, 'width'), d: num(1400, 'depth') }, channels: {} },
  pile: { about: 'A pile of contracts: small white sheets with a heading, grey terms and a signature.', size: [120, 150], params: { max: num(14, 'how many it holds'), w: num(120, 'width'), d: num(150, 'depth') }, channels: { n: num(0, 'how many are on it') } },
});
// (2026-11-17, review 1) the creator's 16 notes on chapters 1–3: what the narration says is shown, scenes change when the
// subject does (the dark sheet for how AI uses memory, an x-ray for HBM), trays stay round wafers, nothing stands still
Object.assign(TYPES, {
  mobo: { about: 'A motherboard as a PC builder sees it (processor in its socket, heat sinks, four memory slots with latches, a graphics slot); the kit’s two black sticks hang over slots 2 and 4 and press home.', size: [300, 240], params: {},
    channels: { seat: num(0, '0 the sticks hang over their slots → 1 pressed home'), latch: num(0, 'the slots’ latches swing shut, 0 → 1') } },
  stream: { about: 'A stream of memory chips flowing one behind another along a path across the desk, out of the frame.', size: [400, 200],
    params: { pts: list([[0, 0], [400, 0]], 'its path, [[x, z]] mm'), gap: num(30, 'mm between chips'), size: num(15, 'a chip’s width, mm'), y: num(1.4, 'height over the desk') },
    channels: { on: num(0, 'how far along the path the stream reaches, 0 → 1'), go: num(0, 'how far the chips have moved, in places') } },
  vinyl: { about: 'A 12-inch vinyl record in 3D, lit like the wafer: black grooves, a cream label with a dusty coral half.', size: [300, 300], params: { float: num(0, 'height over the desk, mm') },
    channels: { land: num(1, 'it drops onto the desk, 0 → 1'), spin: num(0, 'turns') } },
  loupe: { about: 'A magnifier over the wafer, its lens showing one die enlarged (four banks of memory cells, the spine, gold pads), a thread back to that die, its name under it.', size: [300, 300],
    params: { r: num(150, 'the lens radius, mm'), from: list([-200, 0], 'the die it shows, [x, z] mm from the node'), label: text('', 'its name') },
    channels: { open: num(0, 'grows out of the die into its place, 0 → 1'), cells: num(0, 'the cells light row by row, 0 → 1') } },
  sharecard: { about: 'Who makes the world’s memory: a printed card with ten memory chips standing on it; nine go dark (the three makers), brackets group them 4, 3 and 2 with their shares, the tenth stays pale.', size: [840, 440], params: {},
    channels: { fill: num(0, 'chips gone dark, 0 → 9'), a: num(0, 'Samsung’s bracket and share'), b: num(0, 'SK Hynix’s'), c: num(0, 'Micron’s'), rest: num(0, 'the tenth’s label') } },
  blueprint: { about: 'The dark sheet: the board’s charcoal made big enough to fill the frame, cream deckled border, fine grid; it slides over the desk.', size: [3800, 2600], params: { w: num(3800, 'width, mm'), d: num(2600, 'depth, mm') }, channels: {} },
  aiscene: { about: 'How an AI model uses memory, full frame on the dark sheet: the model as a network, then a stack of layers of numbers; the AI chip; a chat answered one word per full read of the stack; the chip waiting at a bottleneck; the circuit board where 4 CM might as well be miles.', size: [1600, 900],
    params: { y: num(6.8, 'height of its print') },
    channels: { net: num(0, 'the network drawn'), cards: num(0, 'network → stack of layers'), label: num(0, '400 GB OF NUMBERS'), chat: num(0, 'the chat drawn'), gpu: num(0, 'the chip drawn'), scan: num(0, 'reads: whole numbers are words written'), instant: num(0, 'MATH: AN INSTANT'), wait: num(0, 'the busy meter'), neck: num(0, 'the bottleneck'), flow: num(0, 'numbers moving, in places'), pcb: num(0, 'the circuit board'), miles: num(0, '4 CM struck, = MILES') } },
  device: { about: 'An everyday device opened like a model kit, its memory chips lit cobalt from within: laptop, phone, console (the Switch 2), xbox (the Series X), gpu.', size: [300, 220],
    params: { kind: text('laptop', 'laptop | phone | console | xbox | gpu'), logo: text('', 'a brand logo on it'), cpu: text('', 'the processor’s logo (laptop)') },
    channels: { open: num(0, 'the cover lifted off'), glow: num(0, 'its memory chips lit') } },
  pc: { about: 'A home desktop PC with its side panel off: tower cooler, two RAM sticks in their slots, a graphics card.', size: [200, 400], params: { noPanel: num(0, '1: no glass panel at all') },
    channels: { glow: num(0, 'its sticks lit, 0 → 1'), open: num(1, 'the side panel off') } },
  xray: { about: 'HBM as an x-ray schematic on the dark sheet: an AI chip, its memory moving in against it and building upward; one stack in a red dotted box built from chips ground thinner than paper, twelve high, wires drilled through; the whole chip with eight stacks (288 GB), eighteen laptops folding into it, a rack of 72.', size: [1500, 900], params: { pitch: num(45, 'the callouts face a camera pitched this much, degrees'), yaw: num(-14, 'and turned this much') },
    channels: { on: num(0, 'drawn'), near: num(0, 'the memory moves in against the chip'), up: num(0, 'built upward into stacks'), box: num(0, 'the red inspection box'), xr: num(0, 'the rest dimmed, the hero stack opened'), demo: num(0, 'one ordinary chip'), thin: num(0, 'ground thinner than paper'), layers: num(12, 'the hero stack’s layers, 0 → 12'), wires: num(0, 'the wires drilled down'), hbm: num(0, 'HBM'), eight: num(0, 'the whole chip, eight stacks, Nvidia'), gb: num(0, '288 GB'), lap: num(0, 'eighteen laptops drawn'), fold: num(0, 'they fold into the chip'), rack: num(0, 'into a rack of 72') } },
});
Object.assign(TYPES.chalk.params, { col: text('chalk', 'line colour: chalk | cobalt | coral | red | gold | pencil'), icon: text('laptop', "a swarm's icon"), n: num(18, "a swarm's count (a coin stack's height in coins)"), gcols: num(6, "a swarm's columns"), cross: num(-1, 'the swarm icon crossed out (v2)'),
  dots: num(72, "a rack's dots"), dotCols: num(6, "a rack's dot columns"), values: list([-.12, -.1], "bars' values"), textA: text('PCs', "the left half's name"), textB: text('DATA CENTRES', "the right half's name"), ticks: list([], "a timeline's ticks [[0 → 1, label]]"), packets: num(0, "1: a flow's packets only, along a line already drawn"), marks: list([], "a timeline's marks [[label, colour]]"), step: num(26, "a flow's packet spacing, mm"), desk: num(0, '1: lies on the desk, not the board') });
Object.assign(TYPES.chalk.channels, { v1: num(0, "what the kind moves: packets, gathering, a half's size, a mark's place, a coin's share, a chat's words"), v2: num(0, 'a second value: the other half, the other mark, a crossed icon, a tray turning coral from the bottom') });
Object.assign(TYPES.clipping.params, { lines: list([], "a document's lines ('~' a grey placeholder line)"), mark: num(-1, 'the line the highlighter runs over (-2: every line of a quote, in turn)'), big: num(0, '1: lines set large (a quote)'), logo: text('', 'a logo at its head'), px: num(0, 'its print size'), dot: list([.39, .3], "a map's dot"), zero: text('', 'a zero line at this height'), redFrom: num(-1, 'the line red after this point'), crosses: list([], 'red crosses at these points') });
Object.assign(TYPES.clipping.channels, { cross: num(0, 'the crosses drawn, in turn, 0 → 1') });
Object.assign(TYPES.flaptag.params, { back: text('', 'a logo on its back') }); Object.assign(TYPES.flaptag.channels, { turn: num(0, 'turned over, 0 → 1') });
Object.assign(TYPES.logocard.channels, { strike: num(0, 'struck through in red, 0 → 1') });
Object.assign(TYPES.trail.params, { col: text('ink', 'ink | red'), solid: num(0, '1: a solid line'), lw: num(3.2, "a solid line's width") });
Object.assign(TYPES.chalk.params, { dies: num(6, "a round tray's dies across"), slots: num(0, "an oven's shelves side by side") });

// ── the voice and the chapters ──
const doc = () => JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
function voiceWords() {
  const d = doc(), dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const clips = new Map(man.clips.map(c => [c.id, c])), out = {};
  for (const s of d.scenes) {
    const words = out[s.id] = [];
    for (const p of s.narration) {
      if (!p.say) continue;
      const c = clips.get(`${s.id}__${p.id}`), ws = p.say.split(/\s+/).filter(Boolean), a = JSON.parse(readFileSync(path.join(dir, `clip-${c.id}.align.json`), 'utf8'));
      const starts = []; let inWord = false;
      a.characters.forEach((ch, i) => { if (/\s/.test(ch)) inWord = false; else if (!inWord) { inWord = true; starts.push(a.starts[i]); } });
      ws.forEach((w, i) => words.push({ part: p.id, word: i, said: w, t: c.start + (starts[i] ?? c.seconds * i / ws.length) }));
    }
  }
  return out;
}
/**
 * A chapter as one shot: its scenes, a node list, clips on its clock, and cues on the voice's words.
 * T(scene, word, nth) is when a word is spoken (seconds into the chapter); track() keys a property through the whole
 * shot at moments in seconds (one track per node and channel).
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
  const instances = [], clips = [], used = new Set();
  let n = 0;
  const node = (o) => { if (instances.some(x => x.id === o.id)) throw new Error(`two nodes ${o.id}`); instances.push({ ch: {}, ...o, at: { x: 0, y: 0, z: 0, ...o.at } }); };
  const track = (target, channel, pts) => {
    const key = `${target}|${channel}`; if (used.has(key)) throw new Error(`two tracks for ${key}`); used.add(key);
    pts = [...pts].sort((a, b) => a[0] - b[0]);
    if (pts[0][0] > 0) pts = [[0, pts[0][1]], ...pts];
    let last = 0;
    const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
    clips.push({ id: `${target}-${channel.replace(/\W/g, '')}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
  };
  const api = { scenes, L, T, sceneAt, node, track, instances };
  api.seq = (notes) => ({ scene: scenes[0].id, length: L, dim: '3d', transition: { kind: 'cut', length: 0 }, instances, clips, made: { by: 'hand', at: Date.now(), notes }, span: scenes.map(s => s.id) });
  return api;
}
export const O = (t, yaw, pitch, dist, lens = 20) => [...t, yaw, pitch, dist, lens];

// ── the desk (docs/ram-story-v2.md, "Visual language") ──
// The frame shows 1600 × 900 mm of desk from straight above (a 20° lens at 2552 mm: next to no perspective on the
// paper, a little on the 3D objects). F(u, v): a point of the frame, u −1 (left) → 1 (right), v −1 (bottom) → 1 (top).
export const FR = { w: 1600, h: 900, lens: 20 };
FR.dist = +(FR.h / 2 / Math.tan(FR.lens * Math.PI / 360)).toFixed(1);
export const F = (u, v) => ({ x: +(u * FR.w / 2).toFixed(1), z: +(-v * FR.h / 2).toFixed(1) });
const EDGE = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };

/**
 * A chapter's desk: every piece is put once (hidden or shown), then the story slides pieces in and out, moves them and
 * keys their channels at moments. in(id, t, {from, dur, turn}) slides a piece in from an edge to where it was put,
 * settling with a small overshoot and turn; out(id, t, {to, dur}) slides it off; move(id, t, dur, to, e) moves it (the
 * new place is where later moves start); ch(id, channel, keys) keys a channel; done(drift) writes the camera (a push
 * of a few percent over the chapter) and every track.
 */
function desk(C, o = {}) {
  const base = {}, rest = {}, keys = new Map();
  const key = (id, ch, t, v, e) => { const k = `${id}|${ch}`; if (!keys.has(k)) keys.set(k, []); keys.get(k).push(e ? [+t.toFixed(3), v, e] : [+t.toFixed(3), v]); };
  const put = (n, shown = false) => {
    const at = { x: 0, y: 0, z: 0, ...n.at };
    base[n.id] = { x: at.x, y: at.y, z: at.z, sc: at.sc ?? 1, rot: at.rot ?? 0, rx: at.rx ?? 0, a: shown ? 1 : 0 };
    rest[n.id] = { ...base[n.id], a: 1 };
    C.node({ ...n, at: { ...at, a: shown ? 1 : 0 } });
    for (const [ch, v] of Object.entries(n.ch0 ?? {})) key(n.id, ch, 0, v);
  };
  // where a piece is when it is off the frame on one side: far enough that nothing of it shows (o.size its half-size)
  const off = (id, side, far) => { const r = rest[id], [dx, dz] = EDGE[side]; return { x: r.x + dx * (far ?? 1300), z: r.z + dz * (far ?? 900) }; };
  const inn = (id, t, q = {}) => {
    const r = rest[id], side = q.from ?? 'left', s = off(id, side, q.far), dur = q.dur ?? .8, turn = q.turn ?? .05, [dx, dz] = EDGE[side];
    const over = Math.min(10, (q.far ?? 1100) * .008);
    key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1);
    key(id, 'at.x', t, s.x); key(id, 'at.x', t + dur * .78, r.x - dx * over, 'eout'); key(id, 'at.x', t + dur, r.x, 'eio');
    key(id, 'at.z', t, s.z); key(id, 'at.z', t + dur * .78, r.z - dz * over, 'eout'); key(id, 'at.z', t + dur, r.z, 'eio');
    key(id, 'at.rot', t, r.rot + turn); key(id, 'at.rot', t + dur, r.rot, 'eout');
  };
  const out = (id, t, q = {}) => {
    const r = rest[id], s = off(id, q.to ?? 'left', q.far), dur = q.dur ?? .7;
    key(id, 'at.x', t, r.x); key(id, 'at.x', t + dur, s.x, 'ein');
    key(id, 'at.z', t, r.z); key(id, 'at.z', t + dur, s.z, 'ein');
    key(id, 'at.rot', t, r.rot); key(id, 'at.rot', t + dur, r.rot - (q.turn ?? .04), 'ein');
    key(id, 'at.a', t + dur, 1); key(id, 'at.a', t + dur + .01, 0);
  };
  const move = (id, t, dur, to, e = 'eio') => {
    const r = rest[id];
    for (const [k, v] of Object.entries(to)) { key(id, `at.${k}`, t, r[k]); key(id, `at.${k}`, t + dur, v, e); r[k] = v; }
  };
  const fade = (id, t, dur, a) => { key(id, 'at.a', t, a ? 0 : 1); key(id, 'at.a', t + dur, a ? 1 : 0, 'eio'); };
  const ch = (id, channel, pts) => { for (const [t, v, e] of pts) key(id, channel, t, v, e); };
  // shift(ids, t0, t1, dx, dz): many pieces move together (the board and all that is drawn on it), on top of their own
  // moves: in done() their x and z tracks are sampled through the window with the offset added, and moved by it after
  const shifts = [];
  const shift = (ids, t0, t1, dx, dz = 0) => shifts.push({ ids: new Set(ids), t0, t1, dx, dz });
  const EASE = { linear: p => p, ein: p => p * p * p, eout: p => 1 - Math.pow(1 - p, 3), eio: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, expo: p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p) };
  const evalKeys = (ks, t) => {
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1, e] = ks[i], f = t1 > t0 ? (t - t0) / (t1 - t0) : 1; return v0 + (v1 - v0) * (EASE[e ?? 'linear'] ?? EASE.linear)(f); }
    return ks[ks.length - 1][1];
  };
  const applyShifts = () => {
    for (const sh of shifts) for (const id of sh.ids) for (const [axis, d] of [['x', sh.dx], ['z', sh.dz]]) {
      if (!d) continue;
      const k = `${id}|at.${axis}`, raw = (keys.get(k) ?? [[0, base[id][axis]]]).slice().sort((a, b) => a[0] - b[0]);
      const ks = raw[0][0] > 0 ? [[0, raw[0][1]], ...raw] : raw, off = (t) => d * EASE.eio(Math.max(0, Math.min(1, (t - sh.t0) / (sh.t1 - sh.t0))));
      const out = ks.filter(q => q[0] < sh.t0);
      for (let t = sh.t0; t <= sh.t1 + 1e-6; t += .05) out.push([+t.toFixed(3), +(evalKeys(ks, t) + off(t)).toFixed(2)]);
      for (const q of ks) if (q[0] > sh.t1) out.push(q.length > 2 ? [q[0], +(q[1] + d).toFixed(2), q[2]] : [q[0], +(q[1] + d).toFixed(2)]);
      keys.set(k, out);
    }
  };
  // the camera breathes: a push of a few percent toward the middle of the chapter and back, so every chapter starts and
  // ends on the same frame and the takes meet without a jump
  // (review 1: "change perspective") the camera may move: cam(t, dur, {x, z, y, yaw, pitch, dist, lens}) travels from
  // where it is to there; o.cam0 is where a chapter starts (default: straight above the middle). Without moves it breathes.
  const camMoves = [];
  const camMove = (t, dur, to, e = 'eio') => camMoves.push({ t, dur, to, e });
  const done = (drift = .025) => {
    const cam = o.cam ?? [0, 0], at0 = O([cam[0], 0, cam[1]], 0, 90, FR.dist, FR.lens);
    if (camMoves.length || o.cam0) {
      let cur = { x: cam[0], y: 0, z: cam[1], yaw: 0, pitch: 90, dist: FR.dist, lens: FR.lens, ...(o.cam0 ?? {}) };
      const orb = (q) => O([+q.x.toFixed(1), +q.y.toFixed(1), +q.z.toFixed(1)], +q.yaw.toFixed(2), +q.pitch.toFixed(2), +q.dist.toFixed(1), +q.lens.toFixed(2));
      const ks = [[0, orb(cur)]];
      for (const m of camMoves.sort((a, b) => a.t - b.t)) { ks.push([m.t, orb(cur)]); cur = { ...cur, ...m.to }; ks.push([m.t + m.dur, orb(cur), m.e]); }
      C.node({ id: 'camera', type: 'camera', about: 'The camera: straight above the desk, tilting down into a scene where it needs depth.', at: { x: 0, y: 0, z: 0 }, params: { orbit: ks[0][1] } });
      C.track('camera', 'orbit', ks);
    } else {
    C.node({ id: 'camera', type: 'camera', about: 'The camera, straight above the desk: it only drifts.', at: { x: 0, y: 0, z: 0 }, params: { orbit: at0 } });
    C.track('camera', 'orbit', [[0, at0], [C.L * .5, O([cam[0] + (o.driftX ?? 6), 0, cam[1] + (o.driftZ ?? 3)], 0, 90, +(FR.dist * (1 - drift)).toFixed(1), FR.lens), 'eio'], [C.L, at0, 'eio']]);
    }
    applyShifts();
    for (const [k, pts] of keys) { const [id, chn] = k.split('|'); C.track(id, chn, pts); }
  };
  // a new resting place for a piece that is off the frame (the next in() brings it there)
  // (with t: the change keyed as a step at t, while the piece is off the frame)
  const place = (id, to, t) => { if (t != null) for (const [k, v] of Object.entries(to)) { key(id, `at.${k}`, t - .02, rest[id][k]); key(id, `at.${k}`, t, v); } Object.assign(rest[id], to); };
  // a slow sway of a 3D object on its tilt: spin keyed between ±amp every half period, back to 0 at t1
  const sway = (id, t0, t1, amp = .022, period = 13) => {
    key(id, 'spin', t0, 0); let t = t0 + period / 4, sgn = 1;
    while (t < t1 - period / 4) { key(id, 'spin', t, sgn * amp, 'eio'); sgn = -sgn; t += period / 2; }
    key(id, 'spin', t1, 0, 'eio');
  };
  return { put, in: inn, out, move, fade, ch, done, rest, place, sway, key, shift, cam: camMove };
}

// ── the takes ──
const TAKES = {};

// ── CHAPTER 1, THE PRICE TAG (rebuilt 2026-11-17 from the creator's review 1) ──
// "change perspective, and make animation it inserted into motherboard"; "explain visually that supply collapse, factory
// destroyed etc, cause we narrating it"; "when we say where it goes we dont show anything visually"; "where this line
// goes?". A low three-quarter view: the kit pressed into a motherboard's slots; the camera rises to the desk for the
// price. The guess (a factory burning, a mine boarded up) is sketched in pencil and rubbed out; the real factory, in
// ink, turns out a stream of chips that flows past the kit and off the desk, a question mark where it leaves; a second
// factory is sketched in dashed pencil, with its own question mark.
const C1 = { mb0: { x: -330, z: -60, sc: 2.3 }, mb: { x: -575, z: -178, sc: 1.55 }, tag0: { x: 175, z: 205 }, tag: { x: -530, z: 236 },
  fac: { x: 30, z: -190 }, mine: { x: 440, z: -190 }, clip: { x: 478, z: 196 } };
const DOOR = { x: C1.fac.x - 39, z: C1.fac.z + 108 };
const STREAM = [[DOOR.x, DOOR.z + 4], [DOOR.x - 14, DOOR.z + 90], [DOOR.x - 40, DOOR.z + 180], [DOOR.x + 10, DOOR.z + 300], [DOOR.x + 90, DOOR.z + 410], [DOOR.x + 130, DOOR.z + 560]];
const GO = 1.6; // the stream's speed, places a second (44 mm apart: 70 mm/s)
function ch1Pieces(D, end) {
  const E = (o) => end ? { ch0: o } : {};
  D.put({ id: 'mobo', type: 'mobo', about: 'The motherboard, the kit pressed into slots 2 and 4.', at: { ...(end ? C1.mb : C1.mb0) }, ...E({ seat: 1, latch: 1 }) }, true);
  D.put({ id: 'tag', type: 'flaptag', about: "The kit's price tag: MID-2025 / $108, then TODAY / $450.", at: { ...(end ? C1.tag : C1.tag0), y: 0, rot: .035 },
    params: { w: 520, h: 230, rows: [{ h: 64 }, { h: 84 }], readings: [['MID-2025', '$108'], ['TODAY', '$450']], under: 1 }, ...E({ i: 1, under: 1 }) }, end);
  D.put({ id: 'x4', type: 'chalk', about: 'x4, in red marker by the price.', at: { x: C1.tag.x + 318, z: C1.tag.z + 36, rot: -.06 }, params: { kind: 'text', text: 'x4', px: 64, w: 120, h: 80, col: 'red', desk: 1 }, ...E({ draw: 1 }) }, true);
  D.put({ id: 'fac', type: 'chalk', about: 'The real factory, in ink: smoking, turning out chips.', at: { ...C1.fac }, params: { kind: 'factory', w: 300, h: 220, col: 'ink' }, ...E({ draw: 1, v1: 1 }) }, true);
  D.put({ id: 'stream', type: 'stream', about: 'The chips it turns out, flowing past the kit and off the desk.', at: { x: 0, z: 0 }, params: { pts: STREAM, gap: 44, size: 24 }, ...E({ on: 1 }) }, true);
  D.put({ id: 'clip', type: 'clipping', about: 'Memory made, by year: more than ever.', at: { ...C1.clip, rot: -.04 },
    params: { w: 560, d: 400, title: 'memory made, by year', source: 'industry estimates, illustrative',
      points: [[0, .14], [.1, .18], [.2, .24], [.3, .27], [.4, .34], [.5, .33], [.6, .42], [.7, .5], [.8, .58], [.9, .68], [1, .92]], from: 9, years: [[0, '2016'], [.5, '2021'], [.9, '2025']], mark: '2026' }, ...E({ line: 1, dot: 1 }) }, end);
  D.put({ id: 'ask', type: 'note', about: 'Where is it all going? A question mark where the chips leave.', at: { x: DOOR.x + 185, z: 296, rot: .05 }, params: { lines: ['?'], px: 100 }, ...E({ write: 1 }) }, true);
  D.put({ id: 'facD', type: 'chalk', about: 'Another factory? Sketched in dashed pencil.', at: { ...C1.mine }, params: { kind: 'factory', w: 300, h: 220, col: 'pencil', dash: 1 }, ...E({ draw: 1 }) }, true);
  D.put({ id: 'askD', type: 'chalk', about: 'Its question mark.', at: { x: C1.mine.x + 205, z: C1.mine.z - 20 }, params: { kind: 'text', text: '?', px: 84, w: 90, h: 100, col: 'pencil', desk: 1 }, ...E({ draw: 1 }) }, true);
}
TAKES['price@desk'] = () => {
  const C = chapter('price'), { T, L } = C, D = desk(C, { cam0: { x: -285, y: 105, z: 45, pitch: 32, yaw: -16, dist: 1150, lens: 28 } });
  const K = 'the-kit', M = 'more-than-ever';
  ch1Pieces(D, false);
  D.put({ id: 'gb', type: 'note', about: '32 GB, with an arrow to the sticks.', at: { x: -20, y: 9, z: -165, rot: -.03 }, params: { lines: ['32 GB'], px: 44, arrow: [[-12, 30], [-60, 95], [-112, 160]] } }, true);
  D.put({ id: 'same', type: 'note', about: 'SAME CHIPS / SAME FACTORIES, with an arrow to the chips.', at: { x: -600, y: 9, z: 262, rot: -.02 }, params: { lines: ['SAME CHIPS', 'SAME FACTORIES'], px: 34, arrow: [[250, -24], [290, -80], [300, -128]] } }, true);
  D.put({ id: 'facP', type: 'chalk', about: 'The guess: a factory, in pencil.', at: { ...C1.fac }, params: { kind: 'factory', w: 300, h: 220, col: 'pencil' } }, true);
  D.put({ id: 'fire', type: 'chalk', about: 'It burns.', at: { x: C1.fac.x - 39, z: C1.fac.z - 95 }, params: { kind: 'flames', w: 220, h: 110, desk: 1 } }, true);
  D.put({ id: 'smoke', type: 'chalk', about: 'Smoke over it.', at: { x: C1.fac.x - 39, z: C1.fac.z - 205 }, params: { kind: 'smoke', w: 240, h: 170, desk: 1 } }, true);
  D.put({ id: 'mine', type: 'chalk', about: 'The guess: a mine, in pencil, boarded up.', at: { ...C1.mine }, params: { kind: 'mine', w: 280, h: 200, col: 'pencil' } }, true);
  D.put({ id: 'closed', type: 'stamp', about: 'CLOSED, across the mine.', at: { x: C1.mine.x + 6, z: C1.mine.z + 52, rot: -.16 }, params: { text: 'CLOSED', px: 40, y: 4 } }, true);
  // "Look at this kit of RAM: thirty-two gigabytes." The kit presses home; its latches snap shut; 32 GB.
  D.ch('mobo', 'seat', [[0, 0], [.25, 0], [T(K, 'thirty-two') - .05, 1, 'eio']]);
  D.ch('mobo', 'latch', [[0, 0], [T(K, 'thirty-two'), 0], [T(K, 'gigabytes') + .1, 1, 'eout']]);
  D.ch('gb', 'write', [[0, 0], [T(K, 'thirty-two') + .1, 0], [T(K, 'gigabytes') + .8, 1, 'linear']]);
  D.fade('gb', T(K, 'you') - .3, .5, 0);
  D.cam(0, 2.4, { y: 70, dist: 980, yaw: -12 });
  // "In the summer of 2025, you could buy it for a hundred and eight dollars." The camera pulls back; the tag slides in.
  D.cam(T(K, 'In') - .1, 2.6, { x: -110, y: 0, z: 85, pitch: 52, yaw: -8, dist: 2050, lens: 24 });
  D.in('tag', T(K, 'summer') - .3, { from: 'bottom', dur: .8 });
  // "Today, the exact same kit costs about four hundred and fifty." The tiles flip; a red line under the price.
  D.ch('tag', 'i', [[0, 0], [T(K, 'Today') - .05, 0], [T(K, 'Today') + 1.0, 1, 'linear']]);
  D.ch('tag', 'under', [[0, 0], [T(K, 'fifty') - .2, 0], [T(K, 'fifty') + .45, 1, 'eout']]);
  // "And nothing inside it got better. It's the same chips, out of the same factories." Closer on the chips; the note.
  D.cam(T(K, 'nothing') - .2, 2.4, { x: -240, z: 70, pitch: 50, dist: 1650 });
  D.ch('same', 'write', [[0, 0], [T(K, 'nothing') - .1, 0], [T(K, 'factories') + .5, 1, 'linear']]);
  D.fade('same', T(M, 'Usually') - .5, .5, 0);
  // the camera rises to straight above the desk; the kit and its tag make room on the left
  const tUp = T(K, 'factories') + .15;
  D.cam(tUp, 1.6, { x: 0, y: 0, z: 0, pitch: 90, yaw: 0, dist: FR.dist, lens: FR.lens });
  D.move('mobo', tUp + .1, 1.4, { ...C1.mb }); D.move('tag', tUp + .15, 1.4, { ...C1.tag });
  // "Usually, when a price quadruples like that": x4 by the price
  D.ch('x4', 'draw', [[0, 0], [T(M, 'quadruples') - .1, 0], [T(M, 'quadruples') + .55, 1, 'eout']]);
  // "it's because supply collapsed: a factory burned down, a mine closed." The guess, in pencil: it burns; it closes.
  D.ch('facP', 'draw', [[0, 0], [T(M, 'supply') - .3, 0], [T(M, 'factory') + .2, 1, 'eio']]);
  D.ch('fire', 'draw', [[0, 0], [T(M, 'burned') - .15, 0], [T(M, 'down') + .3, 1, 'eout']]);
  D.ch('smoke', 'draw', [[0, 0], [T(M, 'burned'), 0], [T(M, 'down') + .6, 1, 'eio']]);
  D.ch('mine', 'draw', [[0, 0], [T(M, 'down') + .05, 0], [T(M, 'mine') + .3, 1, 'eio']]);
  D.ch('mine', 'v1', [[0, 0], [T(M, 'mine') + .2, 0], [T(M, 'closed') + .35, 1, 'linear']]);
  D.ch('closed', 'on', [[0, 0], [T(M, 'closed') + .15, 0], [T(M, 'closed') + .5, 1, 'linear']]);
  // "Except memory factories are turning out more chips right now than at any time in history." The guess is rubbed
  // out; the real factory, in ink, smokes and turns out a stream of chips; the clipping: more than ever.
  const tX = T(M, 'Except');
  ['facP', 'mine'].forEach(id => { D.ch(id, 'erase', [[0, 0], [tX - .05, 0], [tX + .6, 1, 'eio']]); D.fade(id, tX + .65, .3, 0); });
  ['fire', 'smoke'].forEach(id => D.fade(id, tX - .05, .5, 0)); D.fade('closed', tX, .4, 0);
  D.ch('fac', 'draw', [[0, 0], [tX + .2, 0], [T(M, 'factories') + .5, 1, 'eio']]);
  D.ch('fac', 'v1', [[0, 0], [T(M, 'factories') + .3, 0], [T(M, 'factories') + 1.0, 1]]);
  const tGo = T(M, 'turning') - .2;
  D.ch('stream', 'on', [[0, 0], [tGo + .1, 0], [T(M, 'history') + .3, 1, 'linear']]);
  D.ch('stream', 'go', [[0, 0], [tGo, 0], [L, +((L - tGo) * GO).toFixed(3), 'linear']]);
  D.in('clip', T(M, 'memory') - .4, { from: 'right', dur: .8 });
  D.ch('clip', 'line', [[0, .78], [T(M, 'more') - .1, .78], [T(M, 'history') - .1, 1, 'eio']]);
  D.ch('clip', 'dot', [[0, 0], [T(M, 'history') - .3, 0], [T(M, 'history') + .2, 1, 'eout']]);
  // "So where is all of it going?" The chips flow on past the kit and off the desk; a question mark where they leave.
  D.ch('ask', 'write', [[0, 0], [T(M, 'where') - .1, 0], [T(M, 'going') + .3, 1, 'linear']]);
  // "… why doesn't someone just build another factory?" Another factory, sketched in dashed pencil, and its question.
  D.ch('facD', 'draw', [[0, 0], [T(M, 'why') - .2, 0], [T(M, 'factory', 1) + .1, 1, 'eio']]);
  D.ch('askD', 'draw', [[0, 0], [T(M, 'factory', 1) - .2, 0], [T(M, 'factory', 1) + .5, 1, 'eout']]);
  D.done();
  return C.seq('Chapter 1, the price tag (review 1): the kit pressed into a motherboard seen low, the price, the guess (a factory burning, a mine closed) rubbed out, the real factory turning out a stream of chips that leaves the desk, another factory in dashed pencil.');
};

// CHAPTER 2, TEN TRAYS (rebuilt 2026-11-17 from review 1): who makes it (a card of ten chips, nine dark: "card stays empty
// too long, also make card itself more visually interesting"), the wafer flat and large beside a record lit the same way
// ("dont tilt it, and make it larger on screen with more details on cells", "wafer has shades vinyl record not"), a
// magnifier on one die, the oven on the board with a machine laying layer after layer over the wafer while the months
// flip ("show 2d blueprint like animation of machine going on top of wafer"), its three shelves full and a queue of
// wafers waiting ("show like wafers filled on 3 shelves and no more space so we show a queue of waiting wafers"), every
// oven on Earth on a map, and the row of ten round trays ("why now its rectangular not circle?") feeding five buyers.
const BRD = { x: 250, z: 20, w: 900, d: 660 };
const OVEN = { w: 300, h: 210, slot: [-80, 0, 80], slotZ: 29.5 };
// the row of ten trays and the five buyers, on the board (world mm)
const ROW = { z: BRD.z + 30, x: (i) => BRD.x - 351 + i * 78, w: 72, h: 72 };
const BUY = { z: BRD.z + 245, x: [-320, -160, 0, 160, 320].map(v => BRD.x + v),
  kinds: [['phone', 70, 84], ['laptop', 104, 72], ['console', 104, 66], ['car', 126, 66], ['server', 72, 84]] };
const OVENS3 = { x: [-260, 0, 260].map(v => BRD.x + v), z: BRD.z - 190, sc: .567 };
const SLOTS = { t0: 0, t2: 1, t3: 2, t4: 3, t1: 4, t5: 5, t6: 6, t7: 7, t8: 8, t9: 9 };
const busZ = ROW.z + ROW.h / 2 + 22;
const BUY0 = [-320, -160, 0, 160, 320], BUY6 = [-350, -210, -70, 70, 210], RACK_X = 350;
const LOGOS = [['samsung', 'samsung-logo'], ['hynix', 'sk-hynix-logo'], ['micron', 'micron-logo']];
// memory flowing down to each buyer (packets on its drop), laid as the drops are (their x from BUY.x, offset by at.x)
const FLOW = (i, BX, bx) => { const [kind, , h] = BUY.kinds[i]; return { id: `run-${kind}`, type: 'chalk', about: `Memory flowing to the ${kind}.`, at: { x: BX - 250 + ((bx ?? BUY0)[i] - BUY0[i]), z: 0 }, params: { kind: 'flow', packets: 1, pts: [[BUY.x[i], busZ], [BUY.x[i], BUY.z - h / 2 - 8]], step: 22, lw: 1.5 } }; };
// the big oven of chapter 2 (oven1 at sc 1.2): its window's three shelves, where a wafer stands on each
const OVB = { x: 40, z: -40, sc: 1.2 }, SHELF = [0, 1, 2].map(i => ({ x: OVB.x - 180 + 25.2 + (i + .5) * 103.2, z: 1 }));
const FAB = { x: 478, z: -6, w: 400, h: 500 }, LENS = { x: FAB.x, z: FAB.z - FAB.h / 2 + 196, r: 190 };
TAKES['trays@desk'] = () => {
  const C = chapter('trays'), { T, L } = C, D = desk(C);
  const A = 'three-makers', B = 'the-oven', Z = 'ten-trays';
  const P1 = chapter('price'), G1 = +((P1.L - (P1.T('more-than-ever', 'turning') - .2)) * GO).toFixed(3);
  ch1Pieces(D, true);
  // 1. "Start with who makes it." Chapter 1's desk clears.
  D.ch('stream', 'go', [[0, G1], [1.4, +(G1 + 1.4 * GO).toFixed(3), 'linear']]); D.fade('stream', .1, .9, 0);
  D.out('mobo', .1, { to: 'left', dur: .8 }); D.out('tag', .15, { to: 'bottom', dur: .8 }); D.out('clip', .2, { to: 'right', dur: .8 });
  ['fac', 'facD'].forEach(id => { D.ch(id, 'erase', [[0, 0], [.1, 0], [.7, 1, 'eio']]); D.fade(id, .75, .3, 0); });
  ['x4', 'askD', 'ask'].forEach(id => D.fade(id, .1, .5, 0));
  // "Nearly nine-tenths of the world's memory comes from just three companies: Samsung, SK Hynix and Micron." The card
  // of ten chips arrives already printed; nine go dark as it is said; a bracket, a share and a logo for each maker.
  const SH = { x: 0, z: -14, sc: 1.32 }, LX = [-222, 37, 222];
  D.put({ id: 'share', type: 'sharecard', about: "Who makes the world's memory: ten chips, nine of them the three makers'.", at: { ...SH, rot: .012 } });
  LOGOS.forEach(([k, logo], i) => D.put({ id: `logo-${k}`, type: 'logocard', about: `The ${k} logo.`, at: { x: SH.x + LX[i] * SH.sc, y: 3.2, z: SH.z + 140 * SH.sc, sc: 1.35, rot: [-.02, .015, -.01][i] }, params: { logo, w: 150, d: 56 } }));
  D.in('share', T(A, 'who') - .3, { from: 'left', dur: .9, turn: .03 });
  D.ch('share', 'fill', [[0, 0], [T(A, 'Nearly') - .1, 0], [T(A, 'companies') + .1, 9, 'eio']]);
  const named = [T(A, 'Samsung'), T(A, 'SK'), T(A, 'Micron')];
  ['a', 'b', 'c'].forEach((k, i) => D.ch('share', k, [[0, 0], [named[i] - .3, 0], [named[i] + .35, 1, 'eout']]));
  LOGOS.forEach(([k], i) => D.in(`logo-${k}`, named[i] - .35, { from: 'top', dur: .6, far: 700 }));
  D.ch('share', 'rest', [[0, 0], [named[2] + .4, 0], [named[2] + .9, 1]]);
  // 2. "What they actually manufacture is this: a disc of silicon about the size of a vinyl record, called a wafer."
  // The wafer slides in flat and large, turning slowly; a record of the same size slides in beside it, lit the same.
  const t2 = T(A, 'What');
  D.out('share', t2 - .25, { to: 'left', dur: .75 }); LOGOS.forEach(([k], i) => D.out(`logo-${k}`, t2 - .25 + i * .04, { to: 'left', dur: .75 }));
  D.put({ id: 'wafer', type: 'wafer', about: 'The wafer, flat and large, its thousand dies showing.', at: { x: -370, z: 10, sc: 2.3 }, params: { float: 5, tilt: 0 } });
  D.ch('wafer', 'lift', [[0, 1]]);
  D.in('wafer', T(A, 'is') - .55, { from: 'left', dur: 1.0, turn: .35 });
  D.ch('wafer', 'spin', [[0, 0], [T(A, 'is') - .55, 0], [T(B, 'Think') + .8, .1, 'linear']]);
  D.ch('wafer', 'shine', [[0, -1], [T(A, 'disc') - .1, 0], [T(A, 'silicon') + .7, 1, 'eio'], [T(A, 'silicon') + .71, -1]]);
  D.put({ id: 'vinyl', type: 'vinyl', about: 'A vinyl record, the wafer’s size, lit the same way.', at: { x: 372, z: 10, sc: 2.3 }, params: { float: 5 } });
  D.in('vinyl', T(A, 'size') - .55, { from: 'right', dur: .9, turn: .35 });
  D.ch('vinyl', 'spin', [[0, 0], [T(A, 'size') - .55, 0], [T(A, 'wafer') + .9, .14, 'linear']]);
  D.out('vinyl', T(A, 'called') - .15, { to: 'right', dur: .8 });
  D.move('wafer', T(A, 'called') - .1, .9, { x: -210 });
  D.put({ id: 'nwafer', type: 'note', about: 'WAFER, with an arrow to it.', at: { x: -770, z: 300, rot: -.03 }, params: { lines: ['WAFER'], px: 44, arrow: [[150, -30], [230, -70], [300, -92]] } }, true);
  D.ch('nwafer', 'write', [[0, 0], [T(A, 'called'), 0], [T(A, 'wafer') + .7, 1, 'linear']]);
  D.fade('nwafer', T(A, 'thousand'), .5, 0);
  // 3. "Printed on it are roughly a thousand memory chips, just like the ones on our kit." The light crosses the dies;
  // a magnifier rises off one of them: its banks of memory cells; then the kit, one chip missing; a die flies to it.
  D.cam(T(A, 'Printed') - .3, 1.6, { x: 120, z: -10, dist: 2080 });
  D.put({ id: 'loupe', type: 'loupe', about: 'A magnifier on one die: banks of memory cells.', at: { x: 430, z: -36 }, params: { r: 240, from: [-530, 6], label: 'ONE OF ABOUT 1,000 CHIPS' } }, true);
  D.ch('loupe', 'open', [[0, 0], [T(A, 'Printed') + .1, 0], [T(A, 'thousand') + .1, 1, 'eio'], [T(A, 'just', 1) - 1.1, 1], [T(A, 'just', 1) - .6, 0, 'ein']]);
  D.ch('loupe', 'cells', [[0, 0], [T(A, 'roughly') - .2, 0], [T(A, 'chips') - .2, 1, 'linear']]);
  D.cam(T(A, 'just', 1) - .6, 1.1, { x: 0, z: 0, dist: FR.dist });
  const KIT = { x: -600, z: -40, sc: 2.4 }, land = { x: KIT.x - 27 * KIT.sc, z: KIT.z + 17.2 * KIT.sc }, t3 = T(A, 'just', 1), t3b = T(A, 'kit') + .3;
  D.put({ id: 'kit', type: 'kit', about: 'The kit of RAM, one chip missing.', at: { ...KIT, rot: 0 }, params: { float: 30, tilt: .62, gap: 2 } });
  D.move('wafer', t3 - .6, .8, { x: 60 });
  D.in('kit', t3 - .9, { from: 'left', dur: .75 });
  D.ch('kit', 'gap', [[0, 1], [t3b, 1], [t3b + .02, 0]]);
  const DIE0 = { x: 60 - 110, z: 10 - 40 };
  D.put({ id: 'die', type: 'die', about: 'One chip off the wafer.', at: { ...DIE0, y: 8, sc: 1.4 } });
  const t3a = t3 - .05;
  D.fade('die', t3a, .15, 1);
  D.key('die', 'at.x', t3a, DIE0.x); D.key('die', 'at.x', t3b, land.x, 'eio');
  D.key('die', 'at.z', t3a, DIE0.z); D.key('die', 'at.z', t3b, land.z, 'eio');
  D.key('die', 'at.y', t3a, 8); D.key('die', 'at.y', (t3a + t3b) / 2, 180, 'eout'); D.key('die', 'at.y', t3b, 1.2 * KIT.sc, 'ein');
  D.key('die', 'at.sc', t3a, 1.4); D.key('die', 'at.sc', t3b, KIT.sc, 'eio');
  D.key('die', 'at.rot', t3a, .4); D.key('die', 'at.rot', t3b, 0, 'eio');
  D.key('die', 'at.a', t3b, 1); D.key('die', 'at.a', t3b + .02, 0);
  // 4. "Think of a memory factory as a giant, very precise oven: a blank wafer slides in, and takes about three months of
  // baking, layer by microscopic layer, to come out finished." The board slides in; the wafer settles on it as a blank
  // round wafer; the oven is drawn with its three shelves; the wafer goes onto the middle one; the oven glows; a lens
  // opens on it: a machine runs over the wafer, laying one layer each pass, while the months flip; it comes out finished.
  const t4 = T(B, 'Think');
  D.out('kit', t4 - .15, { to: 'left', dur: .7 });
  D.put({ id: 'board', type: 'board', about: 'The board.', at: { x: BRD.x, z: BRD.z }, params: { w: BRD.w, d: BRD.d } });
  D.in('board', t4 - .25, { from: 'bottom', dur: .95, turn: .02 });
  const BLANK = { x: 330, z: 0 };
  D.move('wafer', t4 + .3, 1.0, { x: BLANK.x, z: BLANK.z, sc: .27 });
  D.key('wafer', 'at.a', T(B, 'giant') - .1, 1); D.key('wafer', 'at.a', T(B, 'giant') + .35, 0, 'eio');
  D.put({ id: 'oven1', type: 'chalk', about: 'The oven, in chalk, with three shelves.', at: { ...OVB }, params: { kind: 'oven', w: OVEN.w, h: OVEN.h, slots: 3 } }, true);
  D.ch('oven1', 'draw', [[0, 0], [T(B, 'giant') - .2, 0], [T(B, 'oven') + .35, 1, 'eio']]);
  const TR = (id, at, ch0) => D.put({ id, type: 'chalk', about: `Tray ${SLOTS[id] + 1}: a round wafer.`, at, params: { kind: 'tray', w: ROW.w, h: ROW.h, label: String(SLOTS[id] + 1), layer: 1 }, ch0 }, true);
  TR('t1', { ...BLANK, sc: 1.08 });
  D.ch('t1', 'draw', [[0, 0], [T(B, 'giant') - .2, 0], [T(B, 'giant') + .5, 1, 'eout']]);
  D.move('t1', T(B, 'slides') - .3, .8, { x: SHELF[1].x, z: SHELF[1].z });
  D.ch('oven1', 'hot', [[0, 0], [T(B, 'takes') - .2, 0], [T(B, 'takes') + .5, 1, 'eio'], [T(B, 'finished') - .2, 1], [T(B, 'finished') + .4, 0, 'eio'], [T(B, 'full') - .3, 0], [T(B, 'full') + .3, 1, 'eio'], [T(Z, 'So') + .2, 1], [T(Z, 'So') + .7, 0, 'eio']]);
  D.put({ id: 'lens', type: 'chalk', about: 'Inside the oven, enlarged: a machine laying the wafer’s layers, one pass at a time.', at: { x: FAB.x, z: FAB.z }, params: { kind: 'fab', w: FAB.w, h: FAB.h, layer: 2 } }, true);
  D.put({ id: 'zoom', type: 'chalk', about: 'The lens’s lines from the shelf.', at: { x: 0, z: 0 }, params: { kind: 'paths', paths: [[[SHELF[1].x + 30, SHELF[1].z - 30], [LENS.x - 92, LENS.z - 166]], [[SHELF[1].x + 30, SHELF[1].z + 30], [LENS.x - 92, LENS.z + 166]]], lw: 1.3, layer: 1 } }, true);
  const tL0 = T(B, 'takes') - .1, tL1 = T(B, 'finished') - .1;
  D.ch('zoom', 'draw', [[0, 0], [tL0, 0], [tL0 + .6, 1, 'eio']]);
  D.ch('lens', 'draw', [[0, 0], [tL0 + .2, 0], [tL0 + .9, 1, 'eio']]);
  D.ch('lens', 'v1', [[0, 0], [tL0 + .8, 0], [tL1, 7, 'linear']]);
  D.ch('lens', 'fill', [[0, 0], [tL0 + 1.0, 0], [tL1 - .1, 1, 'linear']]);
  ['lens', 'zoom'].forEach(id => { D.ch(id, 'erase', [[0, 0], [tL1 + .05, 0], [tL1 + .6, 1, 'eio']]); D.fade(id, tL1 + .65, .3, 0); });
  D.put({ id: 'months', type: 'flaptag', about: 'How long a wafer bakes: 1, 2, 3 MONTHS, then YEARS for a new oven.', at: { x: -560, z: -40, rot: -.03 },
    params: { w: 470, h: 140, rows: [{ h: 64 }], readings: [['1 MONTH'], ['2 MONTHS'], ['3 MONTHS'], ['YEARS']] } });
  D.in('months', T(B, 'three') - .7, { from: 'left', dur: .75 });
  D.ch('months', 'i', [[0, 0], [tL0 + 1.6, 0], [tL0 + 2.1, 1, 'linear'], [tL0 + 3.0, 1], [tL0 + 3.5, 2, 'linear'], [T(B, 'years') - .55, 2], [T(B, 'years') + .25, 3, 'linear']]);
  D.ch('t1', 'fill', [[0, 0], [tL1 - .5, 0], [tL1 + .2, 1, 'eio']]);
  const OUT1 = { x: 590, z: 250 };
  D.move('t1', T(B, 'finished') + .2, .9, { ...OUT1 });
  // 5. "And like any oven, it only has so many shelves. Once every shelf is full, you can't bake any faster. You'd have
  // to build a whole new oven, and that takes years." The shelves are counted; a wafer goes onto each; more arrive and
  // queue outside, waiting; a second oven, dashed, the months flip to YEARS.
  [0, 1, 2].forEach(i => { D.put({ id: `n${i}`, type: 'chalk', about: `Shelf ${i + 1}.`, at: { x: SHELF[i].x, z: SHELF[i].z + 64 }, params: { kind: 'text', text: String(i + 1), px: 26, w: 40, h: 36 } }, true);
    const tn = T(B, 'like') + i * .55; D.ch(`n${i}`, 'draw', [[0, 0], [tn, 0], [tn + .35, 1, 'eout']]); });
  [['t2', 0], ['t3', 1], ['t4', 2]].forEach(([id, i], j) => { TR(id, { x: SHELF[i].x + 600, z: SHELF[i].z, sc: 1.08 }); const t = T(B, 'Once') - .1 + j * .3;
    D.ch(id, 'draw', [[0, 0], [t - .2, 0], [t + .2, 1, 'eout']]); D.move(id, t, .7, { x: SHELF[i].x }); });
  const QZ = 168, QX = [-110, -20, 70, 160];
  [['t5', 0], ['t6', 1], ['t7', 2], ['t8', 3]].forEach(([id, i], j) => { TR(id, { x: QX[i] + 620, z: QZ, sc: 1.0 }); const t = T(B, 'you') - .5 + j * .4;
    D.ch(id, 'draw', [[0, 0], [t - .25, 0], [t + .15, 1, 'eout']]);
    D.key(id, 'at.x', t, QX[i] + 620); D.key(id, 'at.x', t + .55, QX[i] - 6, 'ein'); D.key(id, 'at.x', t + .7, QX[i] + 7, 'eout'); D.key(id, 'at.x', t + .9, QX[i], 'eio'); D.rest[id].x = QX[i]; });
  D.put({ id: 'wait', type: 'chalk', about: 'WAITING, under the queue.', at: { x: 25, z: QZ + 64 }, params: { kind: 'text', text: 'WAITING...', px: 26, w: 220, h: 36 } }, true);
  D.ch('wait', 'draw', [[0, 0], [T(B, 'faster') - .4, 0], [T(B, 'faster') + .5, 1, 'linear']]);
  D.put({ id: 'oven-ghost', type: 'chalk', about: 'A second oven, dashed: years away.', at: { x: 500, z: -60 }, params: { kind: 'oven', w: OVEN.w, h: OVEN.h, dash: 1 } }, true);
  D.ch('oven-ghost', 'draw', [[0, 0], [T(B, 'build') - .3, 0], [T(B, 'oven', 2) + .5, 1, 'eio']]);
  // 6. "So add up every oven on Earth, and call the total ten trays." The oven shrinks to the board's top edge and its
  // wafers file into the row; a map of the world comes in at the left with every memory factory on it; they fly to the
  // board and become three ovens, a maker's logo over each; two more wafers come out: ten in a row.
  const t6 = T(Z, 'So');
  D.out('months', t6 - .2, { to: 'left', dur: .7 });
  D.ch('oven-ghost', 'erase', [[0, 0], [t6 - .1, 0], [t6 + .5, 1, 'eio']]); D.fade('oven-ghost', t6 + .55, .3, 0);
  ['wait', 'n0', 'n1', 'n2'].forEach(id => { D.ch(id, 'erase', [[0, 0], [t6 - .1, 0], [t6 + .4, 1, 'eio']]); D.fade(id, t6 + .45, .3, 0); });
  D.move('oven1', t6 + .1, 1.0, { x: OVENS3.x[0], z: OVENS3.z, sc: OVENS3.sc });
  [['t2', 1], ['t3', 2], ['t4', 3], ['t1', 4], ['t5', 5], ['t6', 6], ['t7', 7], ['t8', 8]].forEach(([id, slot], j) => {
    D.move(id, t6 + .25 + j * .08, .9, { x: ROW.x(slot), z: ROW.z, sc: 1 });
    if (id !== 't1') D.ch(id, 'fill', [[0, 0], [t6 + .3 + j * .08, 0], [t6 + 1.5 + j * .1, 1, 'eio']]);
  });
  // the map: a clipping at the left, the world in ink, the factories on it
  const MAPC = { x: -520, z: 30, w: 540, d: 330 };
  D.put({ id: 'mapcard', type: 'clipping', about: 'Every memory factory on Earth.', at: { x: MAPC.x, z: MAPC.z, rot: -.02 }, params: { kind: 'doc', w: MAPC.w, d: MAPC.d, title: 'memory factories, 2026', lines: [], px: 14 } });
  const WM = { x: MAPC.x, z: MAPC.z + 22, w: 500, h: 180 };
  D.put({ id: 'world', type: 'chalk', about: 'The world, in ink.', at: { x: WM.x, y: 4.6, z: WM.z, rot: -.02 }, params: { kind: 'world', w: WM.w, h: WM.h, col: 'ink', lw: 1.6 } }, true);
  D.in('mapcard', T(Z, 'add') - .4, { from: 'left', dur: .75 });
  D.key('world', 'at.a', 0, 0); D.key('world', 'at.a', T(Z, 'add') + .35, 0); D.key('world', 'at.a', T(Z, 'add') + .36, 1);
  D.ch('world', 'draw', [[0, 0], [T(Z, 'add') + .35, 0], [T(Z, 'Earth') + .1, 1, 'eio']]);
  const geo = (lon, lat) => ({ x: WM.x - WM.w / 2 + (lon + 180) / 360 * WM.w, z: WM.z - WM.h / 2 + (75 - lat) / 130 * WM.h });
  const SITES = [[0, 127.1, 37.2, -9, -8], [0, 127.1, 37.0, 4, 6], [0, 108.9, 34.3, 0, 0], [1, 127.4, 37.3, 12, -12], [1, 127.5, 36.6, 16, 9], [1, 120.3, 31.5, 0, 4], [2, -116.2, 43.6, 0, 0], [2, 132.5, 34.4, 6, 4], [2, 120.7, 24.1, 0, 0]];
  SITES.forEach(([mk, lon, lat, dx, dz], i) => {
    const g = geo(lon, lat), id = `mini${i}`, tp = T(Z, 'oven') - .2 + i * .09, tf = T(Z, 'call') - .3 + i * .07;
    D.put({ id, type: 'chalk', about: 'A memory factory: a small oven on the map.', at: { x: g.x + dx * 1.6, y: 4.8, z: g.z + dz * 1.6, sc: .17 }, params: { kind: 'oven', w: OVEN.w, h: OVEN.h, col: 'ink', desk: 1 } }, true);
    D.ch(id, 'draw', [[0, 0], [tp, 0], [tp + .3, 1, 'eout']]);
    D.move(id, tf, .9, { x: OVENS3.x[mk], z: OVENS3.z, sc: OVENS3.sc * .8 });
    D.fade(id, tf + .75, .25, 0);
  });
  [[2, 'oven2'], [3, 'oven3']].forEach(([i, k]) => { D.put({ id: k, type: 'chalk', about: `Oven ${i}, in chalk.`, at: { x: OVENS3.x[i - 1], z: OVENS3.z }, params: { kind: 'oven', w: OVEN.w * OVENS3.sc, h: OVEN.h * OVENS3.sc, lw: 1.45, slots: 3 } }, true);
    D.ch(k, 'draw', [[0, 0], [T(Z, 'call') + .3, 0], [T(Z, 'total') + .4, 1, 'eio']]); });
  LOGOS.forEach(([k, logo], i) => { D.place(`logo-${k}`, { x: OVENS3.x[i], y: 3.8, z: BRD.z - BRD.d / 2 + 6, sc: 1, rot: [-.02, .015, -.01][i] }, T(Z, 'call')); D.in(`logo-${k}`, T(Z, 'total') - .2 + i * .15, { from: 'top', dur: .65, far: 500 }); });
  D.out('mapcard', T(Z, 'ten') - .2, { to: 'left', dur: .7 }); D.out('world', T(Z, 'ten') - .2, { to: 'left', dur: .7 });
  const tten = T(Z, 'ten');
  [['t0', 0, 0], ['t9', 9, 2]].forEach(([id, slot, ov], j) => { TR(id, { x: OVENS3.x[ov], z: OVENS3.z + 10, sc: .55 }); const t = tten - .5 + j * .15;
    D.ch(id, 'draw', [[0, 0], [t - .3, 0], [t, 1, 'eout']]); D.ch(id, 'fill', [[0, 0], [t - .3, 0], [t + .5, 1, 'eio']]);
    D.move(id, t, .75, { x: ROW.x(slot), z: ROW.z, sc: 1 }); });
  // 7. "For the next few years, those ten trays are all the memory there is: for every phone, laptop, console, car and
  // server." The trays are counted; the line runs under them; a buyer is drawn on each word, its line down to it, and
  // memory starts flowing down every line.
  const t7 = T(Z, 'For');
  D.put({ id: 'bus', type: 'chalk', about: 'The line under the trays, a drop from each.', at: { x: 0, z: 0 },
    params: { kind: 'paths', paths: [[[ROW.x(0), busZ], [ROW.x(9), busZ]], ...Array.from({ length: 10 }, (_, i) => [[ROW.x(i), ROW.z + ROW.h / 2 + 2], [ROW.x(i), busZ]])], lw: 1.5 } }, true);
  D.ch('bus', 'draw', [[0, 0], [t7 - .1, 0], [T(Z, 'is') + .1, 1, 'linear']]);
  Object.entries(SLOTS).forEach(([id, n]) => D.ch(id, 'lab', [[0, 0], [T(Z, 'those') - .3 + n * .1, 0], [T(Z, 'those') + n * .1, 1, 'eout']]));
  BUY.kinds.forEach(([kind, w, h], i) => {
    D.put({ id: `buy-${kind}`, type: 'chalk', about: `A ${kind}, in chalk.`, at: { x: BUY.x[i], z: BUY.z }, params: { kind, w, h } }, true);
    D.put({ id: `drop-${kind}`, type: 'chalk', about: `The line to the ${kind}.`, at: { x: 0, z: 0 }, params: { kind: 'path', pts: [[BUY.x[i], busZ], [BUY.x[i], BUY.z - h / 2 - 8]], lw: 1.5 } }, true);
    D.put(FLOW(i, BRD.x), true);
    const tw = T(Z, kind);
    D.ch(`buy-${kind}`, 'draw', [[0, 0], [tw - .25, 0], [tw + .45, 1, 'eout']]);
    D.ch(`drop-${kind}`, 'draw', [[0, 0], [tw - .1, 0], [tw + .35, 1, 'eio']]);
    D.ch(`run-${kind}`, 'v1', [[0, 0], [tw + .3, 0], [L, +((L - tw - .3) * 2.2).toFixed(2), 'linear']]);
  });
  // the board and all on it slide to the frame's middle once the map has gone
  const ONB = ['board', 'oven1', 'oven2', 'oven3', 'bus', ...Object.keys(SLOTS), ...BUY.kinds.flatMap(([k]) => [`buy-${k}`, `drop-${k}`, `run-${k}`]), ...LOGOS.map(([k]) => `logo-${k}`)];
  D.shift(ONB, T(Z, 'trays') + .1, T(Z, 'trays') + 1.3, -BRD.x);
  D.done(.02);
  return C.seq('Chapter 2, ten trays (review 1): the card of ten chips, the wafer flat beside a record, a magnifier on one die, a chip to the kit, the oven with a machine laying layers while the months flip, three shelves full and a queue waiting, every factory on a map becoming three ovens, ten round trays, five buyers with memory flowing to them.');
};

// ── the board as chapter 2 leaves it, for every chapter after ──
// Its lasting pieces are put with exactly chapter 2's params (so a take starts on the frame the one before ended on),
// laid out from the board's centre BX. o.buyers: the buyers' places (board x); o.trays: per-tray {slot, x, z, sc, ch};
// o.hide: pieces put hidden. Returns the ids on the board (for D.shift).
function lasting(D, BX, o = {}) {
  const hide = new Set(o.hide ?? []), shown = (id) => !hide.has(id), ids = [];
  const put = (n) => { if (o.ch?.[n.id]) n = { ...n, ch0: { ...(n.ch0 ?? {}), ...o.ch[n.id] } }; if (o.at?.[n.id]) n = { ...n, at: { ...n.at, ...o.at[n.id] } }; D.put(n, shown(n.id)); ids.push(n.id); };
  put({ id: 'board', type: 'board', about: 'The board.', at: { x: BX, z: BRD.z }, params: { w: BRD.w, d: BRD.d } });
  put({ id: 'oven1', type: 'chalk', about: 'The oven, in chalk, with three shelves.', at: { x: BX - 260, z: OVENS3.z, sc: OVENS3.sc }, params: { kind: 'oven', w: OVEN.w, h: OVEN.h, slots: 3 }, ch0: { draw: 1 } });
  [[2, 'oven2'], [3, 'oven3']].forEach(([i, k]) => put({ id: k, type: 'chalk', about: `Oven ${i}, in chalk.`, at: { x: BX + (i - 2) * 260, z: OVENS3.z }, params: { kind: 'oven', w: OVEN.w * OVENS3.sc, h: OVEN.h * OVENS3.sc, lw: 1.45, slots: 3 }, ch0: { draw: 1 } }));
  LOGOS.forEach(([k, logo], i) => put({ id: `logo-${k}`, type: 'logocard', about: `The ${k} logo.`, at: { x: BX + (i - 1) * 260, y: 3.8, z: BRD.z - BRD.d / 2 + 6, rot: [-.02, .015, -.01][i] }, params: { logo, w: 150, d: 56 } }));
  for (let i = 0; i < 10; i++) {
    const id = `t${i}`, sl = SLOTS[id], t = o.trays?.[id] ?? {};
    put({ id, type: 'chalk', about: `Tray ${sl + 1}: a round wafer.`, at: { x: t.x ?? BX - 351 + 78 * sl, z: t.z ?? ROW.z, sc: t.sc ?? 1 }, params: { kind: 'tray', w: ROW.w, h: ROW.h, label: String(sl + 1), layer: 1 }, ch0: { draw: 1, fill: 1, lab: 1, ...(t.ch ?? {}) } });
  }
  put({ id: 'bus', type: 'chalk', about: 'The line under the trays, a drop from each.', at: { x: BX - 250, z: 0 }, params: { kind: 'paths', paths: [[[ROW.x(0), busZ], [ROW.x(9), busZ]], ...Array.from({ length: 10 }, (_, i) => [[ROW.x(i), ROW.z + ROW.h / 2 + 2], [ROW.x(i), busZ]])], lw: 1.5 }, ch0: { draw: 1 } });
  const bx = o.buyers ?? BUY0;
  BUY.kinds.forEach(([kind, w, h], i) => {
    put({ id: `buy-${kind}`, type: 'chalk', about: `A ${kind}, in chalk.`, at: { x: BX + bx[i], z: BUY.z }, params: { kind, w, h }, ch0: { draw: 1 } });
    put({ id: `drop-${kind}`, type: 'chalk', about: `The line to the ${kind}.`, at: { x: BX - 250 + (bx[i] - BUY0[i]), z: 0 }, params: { kind: 'path', pts: [[BUY.x[i], busZ], [BUY.x[i], BUY.z - h / 2 - 8]], lw: 1.5 }, ch0: { draw: 1 } });
  });
  return ids;
}
// a place on the board (board x, board z from its centre) in the world, for a board at BX
const onB = (BX, lx, lz) => ({ x: BX + lx, z: BRD.z + lz });
// the AI customer (review 1: "give a hint that this is AI"): a rack marked with AI's sparkle, its seventy-two chips
const AIRACK = (BX) => ({ id: 'rack', type: 'chalk', about: 'The new customer: an AI rack, seventy-two chips, marked AI.', at: { ...onB(BX, RACK_X, 238) }, params: { kind: 'ai', w: 92, h: 134 } });

// CHAPTER 3, THE NEW CUSTOMER (rebuilt 2026-11-17 from review 1): "new kind of customer arrives … give a hint that this
// is ai", "make it more explanatory that this is ai data center or model", "all of this does not even close explains
// what narration says", "make dark blueprint full screen and remove ovens", "use xray like schematics to explain hbm",
// "why we still show oven when we talk about hbm". The AI rack joins the buyers and pulls memory in a torrent; the dark
// sheet slides over the board: the model, its numbers, one word per read, the chip waiting at the bottleneck, the
// circuit board; HBM in x-ray; back on the board, three trays for one counted close up on round wafers.
TAKES['customer@desk'] = () => {
  const C = chapter('customer'), { T, L } = C, D = desk(C);
  const A = 'the-bottleneck', H = 'hbm', K = 'three-for-one', Z = 'two-of-ten';
  const ON = lasting(D, 0);
  const add = (n, shown = true) => { D.put(n, shown); ON.push(n.id); };
  const B = (lx, lz) => onB(0, lx, lz);
  // the flows from chapter 2, running on
  const P2 = chapter('trays');
  BUY.kinds.forEach(([kind], i) => { const v0 = +((P2.L - P2.T('ten-trays', kind) - .3) * 2.2).toFixed(2); add({ ...FLOW(i, 0), ch0: { v1: v0 } });
    // (review 1: "it doesn't use memory the way your laptop does") the laptop's flow slows to a trickle; the rest run on
    const ta = T(A, 'and') - .2, va = +(v0 + ta * 2.2).toFixed(2);
    const v = kind === 'laptop' ? [[0, v0], [ta, va], [L, +(va + (L - ta) * .35).toFixed(2), 'linear']] : [[0, v0], [L, +(v0 + L * 2.2).toFixed(2), 'linear']];
    D.ch(`run-${kind}`, 'v1', v); });
  // 1. "Then a new kind of customer arrived …" The buyers make room; the AI rack is drawn at the end of the row, its line
  // from the trays thick, memory pouring down it.
  BUY.kinds.forEach(([k], i) => { const dx = BUY6[i] - BUY0[i]; D.move(`buy-${k}`, .05, .8, { x: B(BUY6[i], 0).x }); D.move(`drop-${k}`, .05, .8, { x: -250 + dx }); D.move(`run-${k}`, .05, .8, { x: -250 + dx }); });
  add(AIRACK(0));
  D.ch('rack', 'draw', [[0, 0], [T(A, 'new') - .1, 0], [T(A, 'arrived') + .2, 1, 'eout']]);
  D.ch('rack', 'fill', [[0, 0], [T(A, 'arrived'), 0], [T(A, 'does'), 1, 'linear']]);
  add({ id: 'drop-ai', type: 'chalk', about: 'The line to the AI rack, thick.', at: { x: 0, z: 0 }, params: { kind: 'path', pts: [[RACK_X, busZ], [RACK_X, BRD.z + 238 - 67 - 8]], lw: 4.2 } });
  add({ id: 'run-ai', type: 'chalk', about: 'Memory pouring down to the AI rack.', at: { x: 0, z: 0 }, params: { kind: 'flow', packets: 1, pts: [[RACK_X, busZ], [RACK_X, BRD.z + 238 - 67 - 8]], step: 9, lw: 4 } });
  D.ch('drop-ai', 'draw', [[0, 0], [T(A, 'customer'), 0], [T(A, 'arrived') + .3, 1, 'eio']]);
  D.ch('run-ai', 'v1', [[0, 0], [T(A, 'arrived') + .2, 0], [L, +((L - T(A, 'arrived') - .2) * 7).toFixed(2), 'linear']]);
  // 2. "A large AI model is hundreds of gigabytes of numbers …" The dark sheet slides over the board: the ovens and
  // trays are not what this is about. The model as a network, then as layers of numbers; one word per read of them all.
  const tS = T(A, 'large') - .5;
  D.put({ id: 'sheet', type: 'blueprint', about: 'The dark sheet, full frame.', at: { x: 0, z: 0 }, params: { w: 6000, d: 4400 } });
  D.in('sheet', tS, { from: 'bottom', dur: 1.0, far: 2800, turn: 0 });
  D.put({ id: 'ai', type: 'aiscene', about: 'How an AI model uses memory, drawn on the dark sheet.', at: { x: 0, z: 0 } }, true);
  D.ch('ai', 'net', [[0, 0], [T(A, 'large') - .05, 0], [T(A, 'model') + .5, 1, 'linear']]);
  D.ch('ai', 'cards', [[0, 0], [T(A, 'hundreds') - .1, 0], [T(A, 'numbers') + .1, 1, 'eio']]);
  D.ch('ai', 'label', [[0, 0], [T(A, 'gigabytes') - .1, 0], [T(A, 'numbers') + .4, 1]]);
  D.ch('ai', 'chat', [[0, 0], [T(A, 'write') - .3, 0], [T(A, 'word') + .2, 1, 'eio']]);
  D.ch('ai', 'gpu', [[0, 0], [T(A, 'chip') - .5, 0], [T(A, 'chip') + .2, 1, 'eio']]);
  const s0 = T(A, 'read') - .2, s1 = T(A, 'stack') + .3, s2 = T(A, 'Then', 1) - .1, s3 = T(A, 'word', 1) + .1;
  const i0 = T(A, 'arithmetic') - .3, i1 = T(A, 'instant') - .1;
  D.ch('ai', 'scan', [[0, 0], [s0, 0], [s1, 1, 'linear'], [s2, 1], [s3, 2, 'linear'], [i0, 2], [i1, 2.98, 'linear'], [i1 + .4, 3, 'linear'], [L, 3.62, 'linear']]);
  D.ch('ai', 'instant', [[0, 0], [T(A, 'arithmetic'), 0], [T(A, 'instant') + .2, 1, 'eout']]);
  D.ch('ai', 'wait', [[0, 0], [T(A, 'bottleneck') - .6, 0], [T(A, 'bottleneck') + .3, 1, 'eio']]);
  D.ch('ai', 'neck', [[0, 0], [T(A, 'bottleneck') - .2, 0], [T(A, 'getting') + .2, 1, 'eio']]);
  D.ch('ai', 'flow', [[0, 0], [T(A, 'bottleneck') - .2, 0], [T(H, 'So') + .5, +((T(H, 'So') + .7 - T(A, 'bottleneck')) * 1.1).toFixed(2), 'linear']]);
  D.ch('ai', 'pcb', [[0, 0], [T(A, 'Across') - .1, 0], [T(A, 'board') + .4, 1, 'eio']]);
  D.ch('ai', 'miles', [[0, 0], [T(A, 'might') - .1, 0], [T(A, 'miles') + .5, 1, 'linear']]);
  D.fade('ai', T(H, 'So') - .1, .6, 0);
  // 3. "So engineers moved the memory right up against the chip, and built upward …" The camera tilts down into an x-ray
  // of the chip: its memory far out on the board slides in against it and builds upward; one stack in a red dotted box:
  // an ordinary chip, ground thinner than paper, twelve dropped onto the stack, a thousand wires drilled down: HBM.
  D.put({ id: 'xr', type: 'xray', about: 'HBM in x-ray, on the dark sheet.', at: { x: 0, y: 6.6, z: 0 }, params: { pitch: 46, yaw: -13 } }, true);
  const tX = T(H, 'So');
  D.cam(tX - .3, 1.5, { x: 0, y: 40, z: 40, pitch: 48, yaw: -14, dist: 1750, lens: 24 });
  D.ch('xr', 'on', [[0, 0], [tX - .1, 0], [tX + .6, 1, 'eio']]);
  D.ch('xr', 'near', [[0, 0], [T(H, 'moved') - .1, 0], [T(H, 'chip') + .1, 1, 'eio']]);
  D.ch('xr', 'up', [[0, 0], [T(H, 'built') - .2, 0], [T(H, 'upward') + .5, 1, 'eio']]);
  const tB = T(H, 'They') - .3;
  D.ch('xr', 'box', [[0, 0], [tB, 0], [tB + .45, 1]]);
  D.ch('xr', 'xr', [[0, 0], [tB + .1, 0], [tB + .8, 1, 'eio']]);
  D.cam(tB, 1.3, { x: 525, y: 40, z: 135, pitch: 38, yaw: -12, dist: 1060 });
  D.ch('xr', 'layers', [[0, 12], [tB + .2, 12], [tB + .8, 0, 'ein'], [T(H, 'stack') - .2, 0], [T(H, 'them', 1) + .4, 12, 'linear']]);
  D.ch('xr', 'demo', [[0, 0], [T(H, 'ordinary') - .3, 0], [T(H, 'ordinary') + .3, 1, 'eout']]);
  D.ch('xr', 'thin', [[0, 0], [T(H, 'grind') - .1, 0], [T(H, 'paper') + .1, 1, 'eio']]);
  D.ch('xr', 'wires', [[0, 0], [T(H, 'drill') - .1, 0], [T(H, 'silicon') - .1, 1, 'eio']]);
  D.ch('xr', 'hbm', [[0, 0], [T(H, 'called') - .1, 0], [T(H, 'HBM') + .2, 1, 'eout']]);
  // 4. "One of Nvidia's newest chips carries 288 GB of it: eighteen laptops' worth of memory, on one chip. A single rack
  // holds seventy-two of those." The whole chip again, eight stacks, Nvidia's logo; 288 GB; eighteen laptops behind it
  // fold into it; the chip flies into its slot in a rack whose other seventy-one slots fill.
  const tN = T(H, 'One');
  D.cam(tN - .4, 1.4, { x: 0, y: 40, z: 10, pitch: 50, yaw: -14, dist: 1700 });
  D.ch('xr', 'eight', [[0, 0], [tN - .3, 0], [tN + .5, 1, 'eio']]);
  D.ch('xr', 'gb', [[0, 0], [T(H, 'two') - .2, 0], [T(H, 'gigabytes') + .2, 1, 'eout']]);
  D.cam(T(H, 'eighteen') - .5, 1.0, { x: 0, y: 40, z: -230, pitch: 52, dist: 2150 });
  D.ch('xr', 'lap', [[0, 0], [T(H, 'eighteen') - .3, 0], [T(H, 'worth') + .2, 1, 'linear']]);
  D.ch('xr', 'fold', [[0, 0], [T(H, 'on') - .2, 0], [T(H, 'chip', 1) + .3, 1, 'eio']]);
  D.cam(T(H, 'single') - .8, 1.1, { x: 0, y: 320, z: -40, pitch: 34, yaw: -10, dist: 2300 });
  D.ch('xr', 'rack', [[0, 0], [T(H, 'single') - .6, 0], [T(H, 'those') + .4, 1, 'linear']]);
  // back to the board: the camera rises, the x-ray fades, the dark sheet slides away
  const tR = C.sceneAt(H)[1] - .6;
  D.cam(tR - .3, 1.0, { x: 0, y: 0, z: 0, pitch: 90, yaw: 0, dist: FR.dist, lens: FR.lens });
  D.fade('xr', tR - .1, .4, 0);
  D.move('sheet', tR + .1, .8, { z: 2900 }); D.key('sheet', 'at.a', tR + .92, 1); D.key('sheet', 'at.a', tR + .93, 0);
  // 5. "Here's the catch: HBM is baked in the very same ovens as laptop memory …" Tray 10 turns coral; it and tray 1 go
  // into the same oven, which glows; they come out large and the camera closes in; the rest of the board dims.
  const tC = T(K, 'catch');
  D.ch('t9', 'hot', [[0, 0], [T(K, 'HBM') - .2, 0], [T(K, 'HBM') + .5, 1, 'eio']]);
  const OV1 = { x: -260, z: OVENS3.z + 8 };
  D.move('t0', T(K, 'baked') - .2, .8, { x: OV1.x - 26, z: OV1.z, sc: .55 }); D.move('t9', T(K, 'baked') - .1, .8, { x: OV1.x + 26, z: OV1.z, sc: .55 });
  D.ch('oven1', 'hot', [[0, 0], [T(K, 'same') - .3, 0], [T(K, 'ovens') + .1, 1, 'eio'], [T(K, 'memory') + .2, 1], [T(K, 'memory') + .7, 0, 'eio']]);
  const TA = B(-320, 4), TB = [B(20, 4), B(180, 4), B(340, 4)], SC = 1.95, D0 = ROW.w * SC;
  const tOut = T(K, 'memory') + .1;
  D.move('t0', tOut, .9, { x: TA.x, z: TA.z, sc: SC }); D.move('t9', tOut + .1, .9, { x: TB[0].x, z: TB[0].z, sc: SC });
  D.cam(tOut + .2, 1.2, { x: 10, z: 40, dist: 2060 });
  // (review 1: "nothing stays that the line is not about") only the ovens stay while the trays are counted
  const awayIds = ['bus', 'drop-ai', 'rack', 'run-ai', 't2', 't3', 't4', 't1', 't5', 't6', ...BUY.kinds.flatMap(([k]) => [`buy-${k}`, `drop-${k}`, `run-${k}`])];
  awayIds.forEach(id => { D.fade(id, tOut, .6, 0); D.fade(id, T(Z, 'Today') - .2, .6, 1); });
  // "You'd think a gigabyte of one takes the same oven space as a gigabyte of the other": the same room under each
  const BXA = B(-320, 205), BXB = B(180, 205), CELL = 31, BOX = [3 * CELL + 14, 4 * CELL + 16];
  add({ id: 'boxA', type: 'chalk', about: 'Room for twelve blocks.', at: { ...BXA }, params: { kind: 'box', w: BOX[0], h: BOX[1], dash: 1, lw: 1.8 } });
  add({ id: 'boxB', type: 'chalk', about: 'The same room, for HBM.', at: { ...BXB }, params: { kind: 'box', w: BOX[0], h: BOX[1], dash: 1, lw: 1.8 } });
  D.ch('boxA', 'draw', [[0, 0], [T(K, 'same', 1) - .3, 0], [T(K, 'space') + .2, 1, 'eio']]); D.ch('boxB', 'draw', [[0, 0], [T(K, 'same', 1) - .1, 0], [T(K, 'space') + .4, 1, 'eio']]);
  add({ id: 'eq', type: 'chalk', about: 'The guess: the same.', at: { ...B(-70, 205) }, params: { kind: 'text', text: '=', px: 60, w: 70, h: 70 } });
  D.ch('eq', 'draw', [[0, 0], [T(K, 'gigabyte', 1) - .2, 0], [T(K, 'other') + .1, 1, 'eout']]);
  // the blocks: twelve over the cobalt wafer; twelve over the coral one, which the wires make bigger: eight stay, four fall off
  const slotsBox = (bx) => Array.from({ length: 12 }, (_, i) => ({ x: bx.x - CELL + (i % 3) * CELL, z: bx.z + BOX[1] / 2 - 8 - CELL / 2 - Math.floor(i / 3) * CELL }));
  const g12 = (cx, cz, b) => [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [1, 3], [2, 3]].map(([i, j]) => ({ x: cx + (i - 1.5) * b, z: cz + (j - 1.5) * b }));
  const bA = D0 / 4.75, bB = D0 / 4.2, sA = slotsBox(BXA), sB = slotsBox(BXB);
  const GA = g12(TA.x, TA.z, bA), GB = g12(TB[0].x, TB[0].z, bA);
  const K8 = [[-.5, -1], [.5, -1], [-1.5, 0], [-.5, 0], [.5, 0], [1.5, 0], [-.5, 1], [.5, 1]].map(([i, j]) => ({ x: TB[0].x + i * bB, z: TB[0].z + j * bB }));
  // which of the twelve keep a place (row 0 → top two, row 1 → middle four, row 3 → bottom two) and which fall (row 2)
  const KEEP = [0, 1, 2, 3, 4, 5, 10, 11], FALL = [6, 7, 8, 9];
  GA.forEach((q, i) => add({ id: `bA${i}`, type: 'chalk', about: 'A block of ordinary memory.', at: { ...q }, params: { kind: 'block', w: bA * .86, h: bA * .86, col: 'cobalt', lw: 1.2, layer: 2 } }));
  GB.forEach((q, i) => add({ id: `bB${i}`, type: 'chalk', about: 'A block of HBM, its wires through it.', at: { ...q }, params: { kind: 'block', w: bA * .86, h: bA * .86, col: 'coral', lw: 1.2, layer: 2 } }));
  const t7 = T(K, 'First');
  D.ch('t0', 'v1', [[0, 0], [T(K, 'watch') - .1, 0], [T(K, 'tray') + .3, 1, 'eio'], [t7 + .6, 1], [t7 + 1.0, 0]]); D.ch('t9', 'v1', [[0, 0], [T(K, 'watch'), 0], [T(K, 'tray') + .4, 1, 'eio'], [t7 + .9, 1], [t7 + 1.3, 0]]);
  D.ch('t0', 'fill', [[0, 1], [t7, 1], [t7 + .6, 0, 'eio']]); D.ch('t9', 'fill', [[0, 1], [t7 + .3, 1], [t7 + .9, 0, 'eio']]);
  GA.forEach((q, i) => D.ch(`bA${i}`, 'draw', [[0, 0], [t7 + i * .03, 0], [t7 + .5 + i * .03, 1, 'eout']]));
  GB.forEach((q, i) => D.ch(`bB${i}`, 'draw', [[0, 0], [t7 + .3 + i * .03, 0], [t7 + .8 + i * .03, 1, 'eout']]));
  GB.forEach((q, i) => D.ch(`bB${i}`, 'v1', [[0, 0], [T(K, 'wires') - .1, 0], [T(K, 'wires') + .5, 1, 'eout']]));
  const tg = T(K, 'bigger') - .3;
  KEEP.forEach((n, j) => D.move(`bB${n}`, tg + j * .04, .8, { x: K8[j].x, z: K8[j].z, sc: bB / bA }));
  FALL.forEach((n, j) => { const q = GB[n], out = q.x < TB[0].x ? -1 : 1; D.move(`bB${n}`, tg + .1 + j * .05, .9, { x: q.x + out * D0 * .62, z: q.z + 16, sc: bB / bA });
    add({ id: `xB${j}`, type: 'chalk', about: 'No room: crossed out.', at: { x: q.x + out * D0 * .62, z: q.z + 16 }, params: { kind: 'cross', w: 34, h: 34, lw: 3.2, layer: 3 } });
    D.ch(`xB${j}`, 'draw', [[0, 0], [T(K, 'fewer') - .1 + j * .08, 0], [T(K, 'fewer') + .3 + j * .08, 1, 'eout']]);
    [`bB${n}`, `xB${j}`].forEach(id => D.fade(id, T(K, 'wafer') + .3, .4, 0)); });
  // "Second, fusing twelve paper-thin layers is so delicate that one bad bond ruins the whole stack." The eight pair up
  // into four stacks; a red crack strikes one, and both of its blocks are lost
  const t8 = T(K, 'fusing'), S4 = [[-.62, -.55], [.62, -.55], [-.62, .6], [.62, .6]].map(([i, j]) => ({ x: TB[0].x + i * bB, z: TB[0].z + j * bB }));
  const PAIRS = [[0, 2], [1, 5], [3, 6], [4, 7]];
  PAIRS.forEach(([lo, hi], k) => { D.move(`bB${KEEP[lo]}`, t8 + k * .45, .7, { x: S4[k].x, z: S4[k].z }); D.move(`bB${KEEP[hi]}`, t8 + .25 + k * .45, .7, { x: S4[k].x + 6, z: S4[k].z - 7 }); });
  add({ id: 'crack', type: 'chalk', about: 'A red cross: one bad bond.', at: { x: S4[3].x + 3, z: S4[3].z - 3 }, params: { kind: 'cross', w: 40, h: 40, lw: 3.6, layer: 3 } });
  D.ch('crack', 'draw', [[0, 0], [T(K, 'one', 1) - .4, 0], [T(K, 'bond') + .3, 1, 'linear']]);
  [`bB${KEEP[4]}`, `bB${KEEP[7]}`].forEach(id => { D.ch(id, 'dim', [[0, 0], [T(K, 'ruins'), 0], [T(K, 'whole') + .2, 1, 'eio']]); D.fade(id, T(K, 'stack') + .3, .4, 0); });
  D.fade('crack', T(K, 'stack') + .3, .4, 0);
  // "And third, they take longer to bake." The months flip; the twelve cobalt blocks fill their box by three months; only
  // four coral blocks reach theirs; the last two are still baking
  const t9 = T(K, 'third'), MON = { x: -170, z: -236 };
  D.put({ id: 'months3', type: 'flaptag', about: 'Months in the oven.', at: { ...MON, y: 4.2, rot: -.02 }, params: { w: 380, h: 112, rows: [{ h: 56 }], readings: [['1 MONTH'], ['2 MONTHS'], ['3 MONTHS']] } });
  D.in('months3', t9 - .5, { from: 'top', dur: .6, far: 600 });
  D.ch('months3', 'i', [[0, 0], [t9 + .5, 0], [t9 + .9, 1, 'linear'], [t9 + 1.5, 1], [t9 + 1.9, 2, 'linear']]);
  GA.forEach((q, i) => D.move(`bA${i}`, t9 + .2 + i * .14, .5, { x: sA[i].x, z: sA[i].z, sc: (CELL - 3) / (bA * .86) }));
  const in4 = [KEEP[0], KEEP[2], KEEP[1], KEEP[5]];
  in4.forEach((n, j) => D.move(`bB${n}`, t9 + 1.0 + j * .3, .55, { x: sB[j].x, z: sB[j].z, sc: (CELL - 3) / (bA * .86) }));
  [`bB${KEEP[3]}`, `bB${KEEP[6]}`].forEach(id => D.ch(id, 'dim', [[0, 0], [t9 + 2.0, 0], [t9 + 2.6, .6, 'eio']]));
  D.put({ id: 'still', type: 'flaptag', about: 'STILL BAKING.', at: { x: 260, y: 4.2, z: -236, rot: .02 }, params: { w: 330, h: 150, rows: [{ h: 46 }, { h: 46 }], readings: [['STILL', 'BAKING']] } });
  D.in('still', T(K, 'bake') - .1, { from: 'top', dur: .6, far: 600 });
  // "So over the same months, in the same oven, HBM takes about three trays to give what ordinary RAM gives from one."
  // Two more coral trays come down; their blocks fill the box; then it is written: 1 TRAY = 3 TRAYS
  const t10 = T(K, 'So') + .4;
  [['t8', 1], ['t7', 2]].forEach(([id, k], j) => {
    D.move(id, t10 - .2 + j * .2, .9, { x: TB[k].x, z: TB[k].z, sc: SC }); D.ch(id, 'hot', [[0, 0], [t10 + j * .2, 0], [t10 + .8 + j * .2, 1, 'eio'], [T(Z, 'Today') - .2, 1], [T(Z, 'Today') + .6, id === 't8' ? 1 : 0, 'eio']]);
    D.fade(id, tOut, .6, 0); D.fade(id, t10 - .3 + j * .2, .4, 1);
    D.ch(id, 'fill', [[0, 1], [T(K, 'HBM', 1) - .2, 1], [T(K, 'HBM', 1) + .4, 0, 'eio'], [T(Z, 'Today'), 0], [T(Z, 'Today') + .8, 1, 'eio']]);
    [0, 1, 2, 3].forEach(i => { const sx = [-.5, .5, -.5, .5][i], sz = [-.5, -.5, .5, .5][i];
      add({ id: `bC${k}${i}`, type: 'chalk', about: 'A block of HBM.', at: { x: TB[k].x + sx * bB * 1.1, z: TB[k].z + sz * bB * 1.1, sc: bB / bA }, params: { kind: 'block', w: bA * .86, h: bA * .86, col: 'coral', lw: 1.2, layer: 2 } });
      D.ch(`bC${k}${i}`, 'draw', [[0, 0], [T(K, 'HBM', 1) - .1 + i * .06, 0], [T(K, 'HBM', 1) + .4 + i * .06, 1, 'eout']]);
      const n = 4 + (k - 1) * 4 + i; D.move(`bC${k}${i}`, T(K, 'three') - .4 + (k - 1) * .5 + i * .13, .5, { x: sB[n].x, z: sB[n].z, sc: (CELL - 3) / (bA * .86) }); }); });
  add({ id: 'equal', type: 'chalk', about: '1 TRAY = 3 TRAYS, in chalk.', at: { ...B(-70, 290) }, params: { kind: 'text', text: '1 TRAY = 3 TRAYS', px: 30, w: 470, h: 44, layer: 3 } });
  D.ch('eq', 'erase', [[0, 0], [T(K, 'what') - 1.2, 0], [T(K, 'what') - .8, 1, 'eio']]); D.fade('eq', T(K, 'what') - .75, .3, 0);
  D.ch('equal', 'draw', [[0, 0], [T(K, 'what') - .7, 0], [T(K, 'one', 2) + .1, 1, 'linear']]);
  // 6. "Today, about two of the world's ten trays go to HBM. Next year, three." The camera pulls back; the count clears;
  // the trays go back into the row, 9 and 10 coral; the board slides right for two tags; tray 8 turns coral from the
  // bottom up, like an hourglass
  const t11 = T(Z, 'Today');
  D.cam(t11 - .5, 1.2, { x: 0, z: 0, dist: FR.dist });
  const gone = ['boxA', 'boxB', 'equal', 'still', 'months3', ...GA.map((_, i) => `bA${i}`), ...KEEP.filter(n => ![KEEP[4], KEEP[7]].includes(n)).map(n => `bB${n}`), ...[1, 2].flatMap(k => [0, 1, 2, 3].map(i => `bC${k}${i}`))];
  gone.forEach(id => (id === 'still' || id === 'months3') ? D.out(id, t11 - .4, { to: 'top', dur: .6, far: 600 }) : D.fade(id, t11 - .4, .5, 0));
  [['t0', 0], ['t9', 9], ['t8', 8], ['t7', 7]].forEach(([id, sl], j) => D.move(id, t11 - .2 + j * .1, .8, { ...B(-351 + 78 * sl, 30), sc: 1 }));
  D.ch('t0', 'fill', [[t11 - .2, 0], [t11 + .6, 1, 'eio']]); D.ch('t9', 'fill', [[t11, 0], [t11 + .8, 1, 'eio']]);
  D.put(SPEC.today(), false); D.put(SPEC.next(), false);
  D.in('today', t11 + .9, { from: 'left', dur: .7 });
  D.in('next', T(Z, 'Next') - .3, { from: 'left', dur: .7 });
  D.ch('t7', 'v2', [[0, 0], [T(Z, 'three') - .2, 0], [T(Z, 'stop') + .3, 1, 'linear']]);
  // 7. "And it doesn't stop there. Every one of those racks also needs ordinary memory, by the terabyte." A coral line
  // to the rack, then a thicker cobalt one; memory pours along both; the phone's and laptop's lines thin.
  add({ ...SPEC.lineCoral(0) }); add({ ...SPEC.lineCobalt(0) });
  D.ch('line-coral', 'draw', [[0, 0], [T(Z, 'stop'), 0], [T(Z, 'there') + .5, 1, 'eio']]);
  D.ch('line-cobalt', 'draw', [[0, 0], [T(Z, 'ordinary') - .3, 0], [T(Z, 'memory') + .4, 1, 'eio']]);
  add({ id: 'pour-coral', type: 'chalk', about: 'HBM pouring to the rack.', at: { x: 0, z: 0 }, params: { kind: 'flow', packets: 1, pts: SPEC.lineCoral(0).params.pts, step: 14, lw: 3 } });
  add({ id: 'pour-cobalt', type: 'chalk', about: 'Ordinary memory pouring to the rack, by the terabyte.', at: { x: 0, z: 0 }, params: { kind: 'flow', packets: 1, pts: SPEC.lineCobalt(0).params.pts, step: 10, lw: 7 } });
  D.ch('pour-coral', 'v1', [[0, 0], [T(Z, 'there') + .5, 0], [L, +((L - T(Z, 'there') - .5) * 5).toFixed(2), 'linear']]);
  D.ch('pour-cobalt', 'v1', [[0, 0], [T(Z, 'memory') + .4, 0], [L, +((L - T(Z, 'memory') - .4) * 8).toFixed(2), 'linear']]);
  ['pour-coral', 'pour-cobalt'].forEach(id => D.fade(id, L - .7, .6, 0));
  ['drop-phone', 'drop-laptop'].forEach(id => D.ch(id, 'dim', [[0, 0], [T(Z, 'terabyte') - .4, 0], [T(Z, 'terabyte') + .4, .45, 'eio']]));
  // the drops' flows and the AI rack's own line give way to the two lines into the rack (chapter 4 has only those)
  ['run-ai', 'drop-ai', ...BUY.kinds.map(([k]) => `run-${k}`)].forEach(id => D.fade(id, T(Z, 'there') + .2, .6, 0));
  D.shift(ON, t11 - .2, t11 + 1.0, 250);
  D.done(.02);
  return C.seq('Chapter 3, the new customer (review 1): the AI rack pulls memory in a torrent; on the dark sheet the model, its numbers, one word per read, the chip waiting at the bottleneck, the circuit board; HBM in x-ray; three trays for one counted close up on round wafers; two of ten trays; the rack drawing on both colours.');
};

// the pieces later chapters carry, with chapter 3's (and later) params exactly
const SPEC = {
  rack: (BX) => AIRACK(BX),
  lineCoral: (BX) => ({ id: 'line-coral', type: 'chalk', about: 'The rack draws on the coral trays.', at: { x: BX, z: 0 }, params: { kind: 'path', pts: [[273, BRD.z + 74], [273, BRD.z + 152], [RACK_X, BRD.z + 152], [RACK_X, BRD.z + 186]], lw: 3, col: 'coral' } }),
  lineCobalt: (BX) => ({ id: 'line-cobalt', type: 'chalk', about: 'And on the blue ones, by the terabyte.', at: { x: BX, z: 0 }, params: { kind: 'path', pts: [[110, BRD.z + 94], [110, BRD.z + 168], [RACK_X - 14, BRD.z + 168], [RACK_X - 14, BRD.z + 186]], lw: 7, col: 'cobalt' } }),
  today: () => ({ id: 'today', type: 'flaptag', about: 'TODAY / 2 OF 10.', at: { x: -480, z: -120, rot: -.03 }, params: { w: 400, h: 190, rows: [{ h: 56 }, { h: 66 }], readings: [['TODAY', '2 OF 10']] } }),
  next: () => ({ id: 'next', type: 'flaptag', about: 'NEXT YEAR / 3.', at: { x: -480, z: 140, rot: .025 }, params: { w: 420, h: 190, rows: [{ h: 56 }, { h: 66 }], readings: [['NEXT YEAR', '3']] } }),
  // the line under the trays that are left (chapter 4 on): drops from trays 1 and 2, out to the buyers
  bus2: (BX) => ({ id: 'bus2', type: 'chalk', about: 'The line under the trays left to everyone else.', at: { x: BX, z: 0 }, params: { kind: 'paths', paths: [[[-410, BRD.z + 94], [210, BRD.z + 94]], [[-351, BRD.z + 74], [-351, BRD.z + 94]], [[-273, BRD.z + 74], [-273, BRD.z + 94]]], lw: 1.5 } }),
  coins: (BX) => ({ id: 'rack-coins', type: 'chalk', about: 'Coins beside the rack.', at: { ...onB(BX, 405, 250) }, params: { kind: 'coins', w: 34, h: 110, n: 12 } }),
  kit: (at) => ({ id: 'kit', type: 'kit', about: 'The kit of RAM, in 3D.', at, params: { float: 30, tilt: .62, gap: 2 } }),
  kitTag: (at) => ({ id: 'tag', type: 'flaptag', about: "The kit's price tag; SK Hynix on its back.", at, params: { w: 520, h: 230, rows: [{ h: 64 }, { h: 84 }], readings: [['MID-2025', '$108'], ['TODAY', '$450']], under: 1, back: 'sk-hynix-logo' } }),
};
// where the trays end up beside the rack (chapter 4 on), board places
const RACKCOL = { t6: [300, 205], t5: [300, 250], t1: [300, 295], t4: [270, 205], t3: [270, 250] };
// the buyers crowded under the two blue trays left (chapter 5 on)
const CROWD = [-392, -322, -252, -182, -112], CROWD_SC = .74;
const END3 = { buyers: BUY6, trays: { t7: { ch: { hot: 0, v2: 1 } }, t8: { ch: { hot: 1 } }, t9: { ch: { hot: 1 } } }, ch: { 'drop-phone': { dim: .45 }, 'drop-laptop': { dim: .45 } } };
const trayAt = (BX, id) => RACKCOL[id] ? { ...onB(BX, ...RACKCOL[id]), sc: .5 } : onB(BX, -351 + 78 * SLOTS[id], 30);
const END4 = { ...END3, trays: Object.fromEntries(Object.keys(SLOTS).map(id => [id, { ...trayAt(250, id), ch: END3.trays[id]?.ch }])), hide: ['bus'] };
const END5 = { ...END4, buyers: CROWD, at: Object.fromEntries(BUY.kinds.map(([k]) => [`buy-${k}`, { sc: CROWD_SC }])) };

// CHAPTER 4, THE AUCTION (reworked 2026-11-17 for review 1: every line shown, the board away while the line is not about
// it): YOU on the makers' ovens; two windows, one kit every five years against the richest companies (their real logos)
// with a line from every tray; 2026 to 2029 each stamped SOLD; then, the board slid away, the filing, Altman and his words
// large; the board back for Crucial and the trays going where the money is.
TAKES['auction@desk'] = () => {
  const C = chapter('auction'), { T, L } = C, D = desk(C), BX = 250, b = (x, z) => onB(BX, x, z);
  const A = 'two-windows', Wn = 'the-warnings', M = 'the-trays-move';
  const ON = lasting(D, BX, END3);
  const add = (n, shown = true) => { D.put(n, shown); ON.push(n.id); };
  for (const f of [SPEC.rack, SPEC.lineCoral, SPEC.lineCobalt]) add({ ...f(BX), ch0: { draw: 1, fill: 1 } });
  D.put(SPEC.today(), true); D.put(SPEC.next(), true);
  add({ ...SPEC.bus2(BX) }); add({ ...SPEC.coins(BX) });
  // 13. "Now put yourself in the place of one of those three makers, looking at your trays." YOU, with an arrow to the
  // ovens; the row of trays ringed in chalk.
  D.out('today', .1, { to: 'left', dur: .6 }); D.out('next', .2, { to: 'left', dur: .6 });
  D.put({ id: 'you', type: 'note', about: 'YOU, with an arrow to the makers’ ovens.', at: { x: -640, z: -300, rot: -.03 }, params: { lines: ['YOU'], px: 64, arrow: [[150, 20], [300, 40], [420, 70]] } }, true);
  D.ch('you', 'write', [[0, 0], [T(A, 'yourself') - .2, 0], [T(A, 'makers') + .2, 1, 'linear']]);
  D.fade('you', T(A, 'window') + .2, .5, 0);
  add({ id: 'ring', type: 'chalk', about: 'Your trays, ringed.', at: { ...b(0, 30) }, params: { kind: 'box', w: 800, h: 104, lw: 2.4 } });
  D.ch('ring', 'draw', [[0, 0], [T(A, 'looking') - .2, 0], [T(A, 'trays') + .3, 1, 'eio']]);
  D.ch('ring', 'erase', [[0, 0], [T(A, 'At') + .2, 0], [T(A, 'At') + .8, 1, 'eio']]); D.fade('ring', T(A, 'At') + .85, .3, 0);
  // 14. "At one window: someone who buys a single kit of RAM every five years." The buyers give way to two windows; the
  // kit at the left one; the years flip and it stays the same kit.
  const away = ['bus2', 'line-coral', 'line-cobalt', 'rack', 'rack-coins', ...BUY.kinds.flatMap(([k]) => [`buy-${k}`, `drop-${k}`])];
  away.forEach(id => D.fade(id, T(A, 'At') - .3, .6, 0));
  add({ id: 'win-left', type: 'chalk', about: 'A window: someone buying one kit.', at: { ...b(-250, 250) }, params: { kind: 'window', w: 190, h: 150 } });
  add({ id: 'win-right', type: 'chalk', about: 'A window: the biggest buyers.', at: { ...b(110, 250) }, params: { kind: 'window', w: 190, h: 150 } });
  D.ch('win-left', 'draw', [[0, 0], [T(A, 'At') - .1, 0], [T(A, 'window') + .3, 1, 'eio']]);
  D.ch('win-right', 'draw', [[0, 0], [T(A, 'At', 1) - .3, 0], [T(A, 'other') + .3, 1, 'eio']]);
  D.put(SPEC.kit({ ...b(-250, 262), y: 3.6, sc: 1.9, rot: 0 }));
  D.in('kit', T(A, 'single') - .5, { from: 'bottom', dur: .7, far: 500 });
  D.ch('kit', 'lift', [[0, 0], [T(A, 'kit') - .2, 0], [T(A, 'kit') + .6, 1, 'eio']]); D.sway('kit', T(A, 'kit'), T(Wn, 'Even') - .3, .02, 10);
  D.put({ id: 'years', type: 'flaptag', about: 'One kit every five years: 2026 to 2031.', at: { x: -520, z: 250, rot: .02 }, params: { w: 330, h: 120, rows: [{ h: 62 }], readings: ['2026', '2027', '2028', '2029', '2030', '2031'].map(y => [y]) } });
  D.in('years', T(A, 'kit') - .4, { from: 'left', dur: .6 });
  D.ch('years', 'i', [[0, 0], [T(A, 'every') - .1, 0], [T(A, 'years') + .5, 5, 'linear']]);
  // 15. "At the other: the richest companies on Earth, offering to buy everything you can bake, years in advance. SK Hynix
  // has fourteen customers like that, and has already sold all it will make through 2029." Their logos crowd the right
  // window; a line runs from every tray to it; contracts pile up, counted to fourteen; 2026, 2027, 2028, 2029 each SOLD.
  const RICH = [['microsoft', 'microsoft-logo'], ['google', 'google-logo'], ['aws', 'amazon-web-services-logo'], ['meta', 'meta-logo'], ['openai', 'openai-logo'], ['nvidia', 'nvidia-logo']];
  RICH.forEach(([k, logo], i) => { add({ id: `rich-${k}`, type: 'logocard', about: `${k}: among the richest companies on Earth.`, at: { ...b(-20 + (i % 3) * 132, 112 + Math.floor(i / 3) * 56), y: 4.2, rot: [-.03, .02, .01, -.02, .03, -.01][i] }, params: { logo, w: 124, d: 46 } }, false);
    D.in(`rich-${k}`, T(A, 'richest') - .4 + i * .18, { from: 'right', dur: .6, far: 700 }); });
  add({ id: 'claims', type: 'chalk', about: 'A line from every tray to their window: everything you can bake.', at: { x: 0, z: 0 }, params: { kind: 'paths', paths: Array.from({ length: 10 }, (_, i) => [[BX - 351 + 78 * i, ROW.z + 40], [BX - 351 + 78 * i, ROW.z + 70 + (i % 3) * 6], [BX + 110, BRD.z + 168]]), lw: 1.3, col: 'coral' } });
  D.ch('claims', 'draw', [[0, 0], [T(A, 'offering') - .1, 0], [T(A, 'bake') + .2, 1, 'eio']]);
  add({ id: 'pile', type: 'pile', about: 'Contracts, years in advance.', at: { ...b(110, 262), y: 3.4, rot: -.04 }, params: { max: 14, w: 92, d: 110 } });
  D.ch('pile', 'n', [[0, 0], [T(A, 'years', 1) - .3, 0], [T(A, 'fourteen') + .3, 14, 'eio']]);
  D.put({ id: 'count', type: 'flaptag', about: 'Fourteen customers.', at: { x: -520, z: 60, rot: -.02 }, params: { w: 300, h: 150, rows: [{ h: 34 }, { h: 62 }], readings: Array.from({ length: 14 }, (_, i) => ['CUSTOMERS', String(i + 1)]) } });
  D.in('count', T(A, 'SK') - .5, { from: 'left', dur: .6 });
  D.ch('count', 'i', [[0, 0], [T(A, 'SK') - .2, 0], [T(A, 'customers') + .1, 13, 'eio']]);
  ['2026', '2027', '2028', '2029'].forEach((y, i) => { const at = b(-330 + i * 120, -95);
    add({ id: `y${y}`, type: 'chalk', about: `${y}, a year of trays.`, at, params: { kind: 'text', text: y, px: 34, w: 110, h: 46, layer: 2 } });
    D.ch(`y${y}`, 'draw', [[0, 0], [T(A, 'already') - .2 + i * .08, 0], [T(A, 'already') + .3 + i * .08, 1, 'eout']]);
    add({ id: `sold${y}`, type: 'stamp', about: `SOLD, ${y}.`, at: { x: at.x, z: at.z + 40, rot: [-.18, .1, -.08, .14][i] }, params: { text: 'SOLD', px: 28, y: 7 } });
    D.ch(`sold${y}`, 'on', [[0, 0], [T(A, 'sold') + i * .42, 0], [T(A, 'sold') + .3 + i * .42, 1, 'linear']]); });
  // 16. "Who would you serve?" A tray starts toward one window, stops, turns to the other.
  D.move('t6', T(A, 'Who') - .1, .6, { ...b(-140 + 78 * 0, 118) }, 'eout'); D.move('t6', T(A, 'serve') - .2, .7, { ...b(110, 128) }, 'eio');
  // 17. "Even the AI companies know there aren't enough trays for both …" The windows clear; the board slides away; the
  // filing, large, its risk line highlighted as it is said, the three makers' logos beside it, RISK stamped on it.
  const t17 = T(Wn, 'Even');
  ['win-left', 'win-right', 'claims', ...['2026', '2027', '2028', '2029'].map(y => `y${y}`)].forEach(id => { D.ch(id, 'erase', [[0, 0], [t17 - .2, 0], [t17 + .4, 1, 'eio']]); D.fade(id, t17 + .45, .3, 0); });
  D.out('kit', t17 - .2, { to: 'bottom', dur: .6, far: 500 }); D.out('years', t17 - .2, { to: 'left', dur: .6 }); D.out('count', t17 - .1, { to: 'left', dur: .6 });
  ['pile', ...['2026', '2027', '2028', '2029'].map(y => `sold${y}`)].forEach(id => D.fade(id, t17 - .1, .3, 0));
  RICH.forEach(([k], i) => D.out(`rich-${k}`, t17 + i * .04, { to: 'right', dur: .6, far: 700 }));
  D.move('t6', t17 + .2, .7, { ...b(-351 + 78 * 6, 30) });
  add({ id: 'short', type: 'chalk', about: 'NOT ENOUGH FOR BOTH, in red over the trays.', at: { ...b(0, -88) }, params: { kind: 'text', text: 'NOT ENOUGH FOR BOTH', px: 40, w: 640, h: 56, col: 'red', layer: 3 } });
  D.ch('short', 'draw', [[0, 0], [T(Wn, 'aren\'t') - .2, 0], [T(Wn, 'both') + .2, 1, 'linear']]);
  D.ch('short', 'erase', [[0, 0], [T(Wn, 'When') - .3, 0], [T(Wn, 'When') + .2, 1, 'eio']]); D.fade('short', T(Wn, 'When') + .25, .3, 0);
  const tOff = T(Wn, 'When') - .9, tBack = T(M, 'You') - .3;
  D.shift(ON, tOff, tOff + 1.0, 1300); D.shift(ON, tBack, tBack + 1.0, -1300);
  D.put({ id: 'filing', type: 'clipping', about: "Anthropic's filing: the three makers named among its risks.", at: { x: -70, y: 4.2, z: -20, rot: -.025 }, params: { kind: 'doc', w: 760, d: 470, logo: 'anthropic-logo', title: '', lines: ['Form S-1 · Risk factors', '~', '~', 'We depend on SK Hynix, Samsung and Micron', 'for the memory our systems need; they may', 'not be able to make enough, fast enough.', '~', '~'], mark: 3, px: 19 } });
  D.in('filing', tOff + .35, { from: 'left', dur: .8 });
  D.cam(tOff + .9, T(Wn, 'Three', 1) - tOff - 1.2, { x: -60, z: -30, dist: 1950 }, 'linear'); D.cam(T(Wn, 'Three', 1) - .3, .9, { x: 0, z: 0, dist: FR.dist });
  D.ch('filing', 'line', [[0, 0], [T(Wn, 'three') - .3, 0], [T(Wn, 'enough', 2) + .2, 1, 'linear']]);
  LOGOS.forEach(([k, logo], i) => { D.put({ id: `f-${k}`, type: 'logocard', about: `The ${k} logo.`, at: { x: 470, y: 4.6, z: -150 + i * 100, rot: [-.03, .02, -.01][i] }, params: { logo, w: 190, d: 70 } }); D.in(`f-${k}`, T(Wn, 'makers') - .4 + i * .15, { from: 'right', dur: .6, far: 700 }); });
  D.put({ id: 'risk', type: 'stamp', about: 'RISK, on the filing.', at: { x: 160, z: 150, rot: -.14 }, params: { text: 'RISK', px: 56, y: 9 } }, true);
  D.ch('risk', 'on', [[0, 0], [T(Wn, 'fast') - .1, 0], [T(Wn, 'fast') + .25, 1, 'linear']]);
  // 18. "Three days later, on a podcast, OpenAI's Sam Altman was asked about people who run AI on their own computers, and
  // said the quiet part out loud." The date flips 26 OCT → 29 OCT; the podcast; Altman, large, OpenAI's logo; a home
  // computer, its memory glowing.
  const t18 = T(Wn, 'Three', 1);
  D.out('filing', t18 - .3, { to: 'left', dur: .7 }); D.fade('risk', t18 - .3, .3, 0); LOGOS.forEach(([k], i) => D.out(`f-${k}`, t18 - .3 + i * .05, { to: 'right', dur: .6, far: 700 }));
  D.put({ id: 'date', type: 'flaptag', about: '26 OCT, then three days later, 29 OCT.', at: { x: -560, z: -290, rot: -.02 }, params: { w: 320, h: 120, rows: [{ h: 60 }], readings: [['26 OCT'], ['27 OCT'], ['28 OCT'], ['29 OCT']] } });
  D.in('date', t18 - .4, { from: 'left', dur: .6 });
  D.ch('date', 'i', [[0, 0], [T(Wn, 'days') - .2, 0], [T(Wn, 'later') + .4, 3, 'linear']]);
  D.put({ id: 'podcast', type: 'clipping', about: 'The podcast episode.', at: { x: -520, z: -110, rot: -.03 }, params: { kind: 'doc', w: 340, d: 150, title: 'Cheeky Pint · the podcast', lines: ['~', '~'], px: 13 } });
  D.in('podcast', T(Wn, 'later') - .2, { from: 'left', dur: .6 });
  D.put({ id: 'altman', type: 'photo', about: 'Sam Altman, a real photo cut out.', at: { x: -60, z: -40, rot: .02 }, params: { photo: 'sam-altman-2019-cutout', w: 330, ratio: .978 } });
  D.in('altman', T(Wn, 'Sam') - .6, { from: 'top', dur: .7, far: 800 });
  D.put({ id: 'oai', type: 'logocard', about: 'OpenAI.', at: { x: -60, y: 3, z: 200, rot: -.02 }, params: { logo: 'openai-logo', w: 220, d: 80 } });
  D.in('oai', T(Wn, "OpenAI's") - .3, { from: 'bottom', dur: .6, far: 600 });
  D.put({ id: 'pc', type: 'chalk', about: "Someone's own computer, in ink, its memory bar.", at: { x: 470, z: 10 }, params: { kind: 'pc', w: 380, h: 320, col: 'ink', lw: 3, desk: 1 } }, true);
  D.ch('pc', 'draw', [[0, 0], [T(Wn, 'asked') - .3, 0], [T(Wn, 'computers') + .3, 1, 'linear']]);
  D.put({ id: 'npc', type: 'note', about: 'THEIR OWN COMPUTER.', at: { x: 330, z: 190, rot: .02 }, params: { lines: ['THEIR OWN', 'COMPUTER'], px: 30 } }, true);
  D.ch('npc', 'write', [[0, 0], [T(Wn, 'own') - .1, 0], [T(Wn, 'computers') + .6, 1, 'linear']]);
  D.put({ id: 'loud', type: 'note', about: 'THE QUIET PART, OUT LOUD.', at: { x: -330, y: 4, z: 230, rot: -.03 }, params: { lines: ['THE QUIET PART,', 'OUT LOUD'], px: 32, arrow: [[200, -30], [240, -80], [250, -120]] } }, true);
  D.ch('loud', 'write', [[0, 0], [T(Wn, 'said') - .2, 0], [T(Wn, 'loud') + .3, 1, 'linear']]); D.fade('loud', T(Wn, 'Quote') - .3, .4, 0);
  // 19. "Quote: from a global allocation perspective, it's quite terrible …" The quote, large, each phrase highlighted as
  // it is said; the computer's memory: a bunch of the world's supply, sitting there, used five percent of the time.
  const t19 = T(Wn, 'Quote');
  D.out('podcast', t19 - .3, { to: 'left', dur: .6 }); D.out('date', t19 - .3, { to: 'left', dur: .6 }); D.out('oai', t19 - .2, { to: 'bottom', dur: .6, far: 600 });
  D.move('altman', t19 - .3, .8, { x: -610, z: -150, sc: .78 }); D.fade('npc', t19 - .2, .4, 0);
  D.put({ id: 'quote', type: 'clipping', about: "Altman's words, exactly.", at: { x: -110, y: 4.2, z: 60, rot: .012 }, params: { kind: 'doc', w: 760, d: 400, title: 'Sam Altman, on the podcast', big: 1, mark: -2, px: 21,
    lines: ['From a global allocation perspective,', "it's quite terrible to have everybody", "have a bunch of the world's limited", 'supply of DRAM sitting in their own', 'computer, being used 5% of the time.'] } });
  D.in('quote', t19 - .2, { from: 'bottom', dur: .8, far: 800 });
  D.ch('quote', 'line', [[0, 0], [T(Wn, 'from') - .1, 0], [T(Wn, 'time') + .4, 1, 'linear']]);
  D.move('pc', t19 - .2, .8, { x: 520, z: 40 });
  D.ch('pc', 'v1', [[0, 0], [T(Wn, 'bunch') - .2, 0], [T(Wn, 'supply') + .3, 1, 'eio'], [T(Wn, 'being') - .2, 1], [T(Wn, 'percent') + .3, .05, 'eio']]);
  D.put({ id: 'five', type: 'note', about: '5% USED.', at: { x: 560, z: 220, rot: -.02 }, params: { lines: ['5% USED'], px: 40 } }, true);
  D.ch('five', 'write', [[0, 0], [T(Wn, 'five') - .1, 0], [T(Wn, 'time') + .3, 1, 'linear']]);
  // 20. "You can see the result on the board. In December 2025, Micron shut down Crucial …" The board comes back; trays slide
  // from the buyers to the rack before the name is said; Crucial, 1996–2025, CLOSED; its tray follows.
  const t20 = T(M, 'You');
  ['quote', 'altman'].forEach((id, j) => D.out(id, t20 - .5 + j * .05, { to: j ? 'top' : 'bottom', dur: .7, far: 800 }));
  ['pc', 'five'].forEach(id => D.fade(id, t20 - .5, .4, 0));
  away.forEach(id => D.fade(id, t20 + .5, .6, 1));
  D.fade('bus', t20 + .4, .5, 0);
  const toRack = (id, t) => D.move(id, t, .8, { ...onB(BX, ...RACKCOL[id]), sc: .5 });
  toRack('t6', T(M, 'board') + .3); toRack('t5', T(M, 'board') + .6);
  D.ch('bus2', 'draw', [[0, 0], [T(M, 'board') + .8, 0], [T(M, 'board') + 1.6, 1, 'eio']]);
  D.put({ id: 'logo-crucial', type: 'logocard', about: 'The Crucial logo.', at: { x: -520, z: -80, rot: -.03 }, params: { logo: 'crucial-logo', w: 320, d: 128 } });
  D.put({ id: 'crucial-years', type: 'flaptag', about: '1996, then 1996–2025: twenty-nine years.', at: { x: -520, z: 110, rot: .02 }, params: { w: 420, h: 120, rows: [{ h: 58 }], readings: [['1996'], ['1996-2025']] } });
  D.put({ id: 'closed', type: 'stamp', about: 'CLOSED, on the Crucial card’s corner.', at: { x: -430, z: -20, rot: -.18 }, params: { text: 'CLOSED', px: 40, y: 6 } }, true);
  D.put({ id: 'dec25', type: 'flaptag', about: 'DEC 2025.', at: { x: -560, z: -250, rot: -.02 }, params: { w: 330, h: 110, rows: [{ h: 56 }], readings: [['DEC 2025']] } });
  D.in('dec25', T(M, 'In') - .3, { from: 'left', dur: .6 }); D.out('dec25', T(M, 'Nobody') - .2, { to: 'left', dur: .6 });
  D.place('kit', { x: -500, y: 3.6, z: 260, sc: 1.6, rot: -.05 }, T(M, 'brand') - .6); D.in('kit', T(M, 'brand') - .5, { from: 'left', dur: .7 });
  D.move('kit', T(M, 'sent') - .1, 1.1, { ...onB(BX, RACK_X - 30, 238), sc: .4 }); D.key('kit', 'at.a', T(M, 'sent') + .9, 1); D.key('kit', 'at.a', T(M, 'sent') + 1.1, 0);
  D.in('logo-crucial', T(M, 'Micron') - .3, { from: 'left', dur: .6 });
  D.sway('kit', T(M, 'brand'), T(M, 'sent') - .1, .03, 6);
  D.in('crucial-years', T(M, 'PC') - .3, { from: 'left', dur: .6 }); D.ch('crucial-years', 'i', [[0, 0], [T(M, 'twenty-nine') - .2, 0], [T(M, 'years') + .4, 1, 'linear']]);
  D.ch('closed', 'on', [[0, 0], [T(M, 'down') - .1, 0], [T(M, 'down') + .25, 1, 'linear']]);
  toRack('t1', T(M, 'sent') - .1);
  // 21. "Nobody broke a rule. The ovens just went where the money was." Coins stack beside the rack; the last trays go.
  const t21 = T(M, 'Nobody');
  D.out('logo-crucial', t21 - .1, { to: 'left', dur: .6 }); D.out('crucial-years', t21, { to: 'left', dur: .6 }); D.fade('closed', t21 - .1, .3, 0);
  D.ch('rack-coins', 'draw', [[0, 0], [t21 + .2, 0], [t21 + .6, 1, 'eout']]); D.ch('rack-coins', 'fill', [[0, 0], [t21 + .3, 0], [T(M, 'money') - .3, 1, 'eio']]);
  toRack('t4', T(M, 'money') - .9); toRack('t3', T(M, 'money') - .5);
  D.done(.02);
  return C.seq('Chapter 4, the auction (review 1): YOU on the ovens, one kit every five years against the richest companies with a line from every tray, 2026–2029 sold, the filing, Altman and his words large, Crucial closed, the trays going where the money is.');
};

// CHAPTER 5, THE BILL (reworked 2026-11-17 for review 1): bids rising over the buyers crowded under two blue trays; money
// pouring up to the makers as it grows five times; the same ten trays, sold for more; the board slid away for the
// devices memory is in (their memory glowing, a price landing on each), the Switch 2 and the Xbox repriced, six phones and
// one gone beside the sharpest fall; the board back for who collects: SK Hynix's years of HBM, eighty cents of a dollar,
// Samsung behind.
TAKES['bill@desk'] = () => {
  const C = chapter('bill'), { T, L } = C, D = desk(C), BX = 250, b = (x, z) => onB(BX, x, z);
  const A = 'same-trays', E = 'everything', O = 'other-side';
  const ON = lasting(D, BX, END4);
  const add = (n, shown = true) => { D.put(n, shown); ON.push(n.id); };
  for (const f of [SPEC.rack, SPEC.lineCoral, SPEC.lineCobalt, SPEC.bus2, SPEC.coins]) add({ ...f(BX), ch0: { draw: 1, fill: 1 } });
  D.put(SPEC.kit({ x: -480, y: 0, z: -90, sc: 3.0, rot: -.08 }));
  D.put(SPEC.kitTag({ x: -470, y: 0, z: 190, rot: .03 }));
  // 22. "Look at what's left on the board. Everyone else is bidding for the few blue trays that remain …" The buyers crowd
  // under the two blue trays; bids rise over them, $ to $$$; a red arrow rises on each tray; the kit at $450 again.
  BUY.kinds.forEach(([k], i) => { D.move(`buy-${k}`, .3 + i * .08, .9, { x: b(CROWD[i], 0).x, sc: CROWD_SC }); D.move(`drop-${k}`, .3 + i * .08, .9, { x: BX - 250 + (CROWD[i] - BUY0[i]) }); });
  BUY.kinds.forEach(([k], i) => { add({ id: `bid${i}`, type: 'chalk', about: 'A bid, rising.', at: { ...b(CROWD[i], 170) }, params: { kind: 'text', text: ['$$', '$$$', '$$', '$$$$', '$$$'][i], px: 26, w: 70, h: 36, col: 'gold' } });
    D.ch(`bid${i}`, 'draw', [[0, 0], [T(A, 'bidding') - .3 + i * .22, 0], [T(A, 'bidding') + .1 + i * .22, 1, 'eout']]);
    D.ch(`bid${i}`, 'erase', [[0, 0], [T(A, 'In') - .1, 0], [T(A, 'In') + .4, 1, 'eio']]); D.fade(`bid${i}`, T(A, 'In') + .45, .3, 0); });
  for (const [i, x] of [[0, -351], [1, -273]]) { add({ id: `arrow${i}`, type: 'chalk', about: 'The price of these trays rising.', at: { x: BX + x, z: 0 }, params: { kind: 'arrow', pts: [[0, BRD.z - 40], [0, BRD.z - 110]], lw: 2.2, col: 'red' } });
    D.ch(`arrow${i}`, 'draw', [[0, 0], [T(A, 'remain') - .6 + i * .2, 0], [T(A, 'remain') + .1 + i * .2, 1, 'eout']]); }
  D.in('kit', T(A, 'kit') - .9, { from: 'left', dur: .7 });
  D.ch('kit', 'lift', [[0, 0], [T(A, 'kit') - .2, 0], [T(A, 'kit') + .7, 1, 'eio']]); D.sway('kit', T(A, 'kit'), T(A, 'In') + .6, .02, 12);
  D.in('tag', T(A, 'kit') - .6, { from: 'left', dur: .7 });
  D.ch('tag', 'i', [[0, 0], [T(A, 'four') - .1, 0], [T(A, 'four') + .9, 1, 'linear']]); D.ch('tag', 'under', [[0, 0], [T(A, 'fifty') - .1, 0], [T(A, 'fifty') + .5, 1, 'eout']]);
  // 23. "In one year, the money flowing to memory makers grew almost five times, to nearly two hundred billion dollars in a
  // single quarter." Money pours up the board from the buyers to the ovens, faster and faster; a stack of coins by the
  // ovens grows five times its height, x5; $200 BILLION; extra trays drawn dashed: the guess.
  const t23 = T(A, 'In');
  D.ch('kit', 'lift', [[t23 - .1, 1], [t23 + .6, 0, 'eio']]); D.out('kit', t23 + .5, { to: 'left', dur: .6 }); D.out('tag', t23 + .3, { to: 'left', dur: .6 });
  [0, 1].forEach(i => { D.ch(`arrow${i}`, 'erase', [[0, 0], [t23, 0], [t23 + .5, 1, 'eio']]); D.fade(`arrow${i}`, t23 + .55, .3, 0); });
  const PAY = [[RACK_X + 60, BRD.z + 250], [RACK_X + 60, BRD.z - 60], [-130, BRD.z - 60], [-130, BRD.z - 120]];
  add({ id: 'pay', type: 'chalk', about: 'Money flowing to the memory makers.', at: { x: BX, z: 0 }, params: { kind: 'flow', packets: 1, pts: PAY, step: 26, lw: 3, col: 'gold' } });
  const tp = T(A, 'money') - .3;
  D.ch('pay', 'v1', [[0, 0], [tp, 0], [T(A, 'five'), 3, 'ein'], [T(A, 'Yet'), 18, 'linear'], [T(A, 'more', 1), 26, 'eout']]);
  D.fade('pay', T(A, 'more', 1), .4, 0);
  add({ id: 'stack5', type: 'chalk', about: 'The money to memory makers: five times in a year.', at: { ...b(-130, -70) }, params: { kind: 'coins', w: 56, h: 130, n: 20 } });
  D.ch('stack5', 'draw', [[0, 0], [T(A, 'money') - .2, 0], [T(A, 'money') + .2, 1]]);
  D.ch('stack5', 'fill', [[0, 0], [T(A, 'money') - .25, 0], [T(A, 'money') - .2, .2], [T(A, 'five') - .2, .2], [T(A, 'times') + .4, 1, 'eio']]);
  add({ id: 'x5', type: 'chalk', about: 'x5.', at: { ...b(-40, -80) }, params: { kind: 'text', text: 'x5', px: 44, w: 90, h: 60, col: 'gold' } });
  D.ch('x5', 'draw', [[0, 0], [T(A, 'times') - .1, 0], [T(A, 'times') + .5, 1, 'eout']]);
  D.put({ id: 'money', type: 'flaptag', about: '$200 BILLION a quarter.', at: { x: -480, z: -100, rot: -.02 }, params: { w: 420, h: 200, rows: [{ h: 64 }, { h: 50 }], readings: [['$200', 'BILLION']] } });
  D.in('money', T(A, 'billion') - .9, { from: 'left', dur: .6 });
  for (const sl of [2, 3, 4, 5, 6]) add({ id: `guess${sl}`, type: 'chalk', about: 'A tray that is not there: the guess.', at: { ...b(-351 + 78 * sl, -96) }, params: { kind: 'tray', w: ROW.w, h: ROW.h, dash: 1, lw: 1.6 } });
  for (const [j, sl] of [2, 3, 4, 5, 6].entries()) D.ch(`guess${sl}`, 'draw', [[0, 0], [T(A, 'billion') - .5 + j * .12, 0], [T(A, 'billion') + .2 + j * .12, 1, 'eout']]);
  // 24. "Yet almost none of that is more memory. It's the same ten trays, sold for more." The dashed trays are rubbed out;
  // the ten are counted again; a price goes up on each.
  for (const sl of [2, 3, 4, 5, 6]) { D.ch(`guess${sl}`, 'erase', [[0, 0], [T(A, 'none') - .1, 0], [T(A, 'none') + .6, 1, 'eio']]); D.fade(`guess${sl}`, T(A, 'none') + .65, .3, 0); }
  Object.entries(SLOTS).forEach(([id, sl]) => D.ch(id, 'lab', [[0, 1], [T(A, 'same') - .5, 1], [T(A, 'same') - .45, 0], [T(A, 'same') - .3 + sl * .1, 0], [T(A, 'same') + sl * .1, 1, 'eout']]));
  D.out('money', T(A, 'more', 1) + .1, { to: 'left', dur: .6 });
  ['stack5', 'x5'].forEach(id => { D.ch(id, 'erase', [[0, 0], [T(A, 'more', 1), 0], [T(A, 'more', 1) + .5, 1, 'eio']]); D.fade(id, T(A, 'more', 1) + .55, .3, 0); });
  // 25. "And because memory is in everything, the bill lands everywhere …" The board slides away; the camera tilts over
  // the things memory is in: a laptop, a phone, the Switch 2, the Xbox, opened, their memory lit; a price lands on each.
  // Nintendo's +$50, Microsoft's +$150, each with its logo.
  const t25 = T(E, 'And'), tB2 = T(O, 'Of') - .4;
  D.shift(ON, t25 - .3, t25 + .7, 1500); D.shift(ON, tB2, tB2 + 1.0, -1500);
  D.cam(t25 - .1, 1.2, { x: 0, z: 70, pitch: 58, yaw: -6, dist: 2350, lens: 22 });
  D.cam(T(E, 'Nintendo') - .5, 1.4, { x: 170, z: 40, pitch: 58, yaw: -6, dist: 1750, lens: 22 }); D.cam(T(E, 'Microsoft') - .4, 1.2, { x: 500, z: 30, dist: 1750 });
  D.cam(T(E, 'Phone') - .4, 1.0, { x: 0, z: 0, pitch: 90, yaw: 0, dist: FR.dist, lens: FR.lens });
  const DEV = [['laptop', 'laptop', -520, 0, 1.3, ''], ['phone', 'phone', -170, 20, 1.6, ''], ['switch', 'console', 170, 0, 1.25, 'nintendo-logo'], ['xbox', 'xbox', 520, -10, 1.15, 'xbox-logo']];
  DEV.forEach(([id, kind, x, z, sc, logo], i) => { D.put({ id: `dev-${id}`, type: 'device', about: `A ${id}, opened, its memory lit.`, at: { x, z, sc, rot: [-.06, .04, -.03, .05][i] }, params: { kind, logo } });
    D.in(`dev-${id}`, t25 + .1 + i * .15, { from: 'bottom', dur: .8, far: 900 });
    D.ch(`dev-${id}`, 'open', [[0, 0], [T(E, 'memory') - .1 + i * .1, 0], [T(E, 'everything') + .3 + i * .1, 1, 'eio']]);
    D.ch(`dev-${id}`, 'glow', [[0, 0], [T(E, 'everything') - .2 + i * .1, 0], [T(E, 'everything') + .4 + i * .1, 1, 'eout']]); });
  const PRICE = { laptop: [['$999'], ['$1,199']], phone: [['$799'], ['$899']], switch: [['$449.99'], ['$499.99']], xbox: [['$649.99'], ['$799.99']] };
  DEV.forEach(([id, , x, z], i) => { D.put({ id: `p-${id}`, type: 'flaptag', about: `${id}'s price.`, at: { x: x - 10, y: 6, z: z + 230, rot: [.03, -.02, .02, -.03][i] }, params: { w: 300, h: 100, rows: [{ h: 50 }], readings: PRICE[id] } });
    D.in(`p-${id}`, T(E, 'bill') - .2 + i * .14, { from: 'top', dur: .55, far: 900 }); });
  D.ch('p-laptop', 'i', [[0, 0], [T(E, 'everywhere') - .2, 0], [T(E, 'everywhere') + .5, 1, 'linear']]); D.ch('p-phone', 'i', [[0, 0], [T(E, 'everywhere'), 0], [T(E, 'everywhere') + .7, 1, 'linear']]);
  D.ch('p-switch', 'i', [[0, 0], [T(E, 'fifty') - .3, 0], [T(E, 'fifty') + .5, 1, 'linear']]);
  D.ch('p-xbox', 'i', [[0, 0], [T(E, 'raised', 1) - .1, 0], [T(E, 'fifty', 1) + .3, 1, 'linear']]);
  D.put({ id: 'logo-nintendo', type: 'logocard', about: 'Nintendo.', at: { x: 170, y: 6, z: -230, rot: -.03 }, params: { logo: 'nintendo-logo', w: 220, d: 80 } });
  D.in('logo-nintendo', T(E, 'Nintendo') - .5, { from: 'top', dur: .6, far: 700 });
  D.put({ id: 'nmem', type: 'note', about: 'MEMORY: the biggest reason.', at: { x: 330, y: 6, z: -150, rot: .02 }, params: { lines: ['MEMORY'], px: 34, arrow: [[-10, 14], [-60, 50], [-110, 90]] } }, true);
  D.ch('nmem', 'write', [[0, 0], [T(E, 'named') - .1, 0], [T(E, 'reason') + .3, 1, 'linear']]);
  D.put({ id: 'logo-xbox', type: 'logocard', about: 'Xbox.', at: { x: 520, y: 6, z: -250, rot: .02 }, params: { logo: 'xbox-logo', w: 220, d: 80 } });
  D.in('logo-xbox', T(E, 'Microsoft') - .5, { from: 'top', dur: .6, far: 700 });
  D.fade('nmem', T(E, 'Microsoft') - .3, .4, 0);
  // 26. "Phone makers are heading for the sharpest fall in sales ever recorded: one phone in six, gone." The devices go; a
  // chart of phone sales falls off its edge; six phones, one crossed out and gone.
  const t26 = T(E, 'Phone');
  DEV.forEach(([id], i) => { D.out(`dev-${id}`, t26 - .5 + i * .05, { to: 'bottom', dur: .6, far: 900 }); D.out(`p-${id}`, t26 - .5 + i * .05, { to: 'top', dur: .6, far: 900 }); });
  ['logo-nintendo', 'logo-xbox'].forEach(id => D.out(id, t26 - .5, { to: 'top', dur: .6, far: 700 }));
  D.put({ id: 'sales', type: 'clipping', about: 'Phone sales, the sharpest fall ever recorded.', at: { x: -330, z: -20, rot: -.025 }, params: { w: 600, d: 420, title: 'phones sold, by year', points: [[0, .5], [.12, .58], [.25, .62], [.37, .66], [.5, .64], [.62, .68], [.75, .7], [.86, .69], [1, .32]], redFrom: 7, years: [[0, '2014'], [.5, '2020'], [.86, '2025'], [1, '2026']], source: 'IDC forecast, illustrative' } });
  D.in('sales', t26 - .2, { from: 'left', dur: .7 });
  D.ch('sales', 'line', [[0, 0], [t26 + .3, 0], [T(E, 'recorded') + .2, 1, 'linear']]);
  D.put({ id: 'phones', type: 'chalk', about: 'Six phones; one gone.', at: { x: 400, z: 0 }, params: { kind: 'swarm', icon: 'phone', n: 6, gcols: 3, w: 420, h: 360, col: 'ink', cross: 5, desk: 1 } }, true);
  D.ch('phones', 'draw', [[0, 0], [T(E, 'sales') - .2, 0], [T(E, 'one') + .2, 1, 'linear']]);
  D.ch('phones', 'v2', [[0, 0], [T(E, 'six') - .3, 0], [T(E, 'six') + .3, 1, 'eout']]);
  // 27. "Of course, someone is on the other side of every price tag." The board comes back; the kit's tag slides in and
  // turns over: SK Hynix.
  const t27 = T(O, 'Of');
  D.out('sales', t27 - .5, { to: 'left', dur: .6 }); D.ch('phones', 'erase', [[0, 0], [t27 - .5, 0], [t27, 1, 'eio']]); D.fade('phones', t27 + .05, .3, 0);
  D.place('tag', { x: -470, z: 120 }, t27 - .3); D.in('tag', t27, { from: 'left', dur: .6 });
  D.ch('tag', 'turn', [[0, 0], [T(O, 'someone') - .1, 0], [T(O, 'tag') + .3, 1, 'eio']]);
  // 28. "SK Hynix showed its first HBM back in 2013, and kept building it for ten years while almost nobody was buying …"
  // A line from 2013 to 2023, SK Hynix's mark along it, HBM piling up unsold; then one coin, eighty cents of it gold; $62
  // BILLION of profit.
  add({ id: 'timeline', type: 'chalk', about: 'SK Hynix building HBM from 2013 to 2023; Samsung behind.', at: { x: BX, z: 0 }, params: { kind: 'timeline', pts: [[-40, BRD.z + 205], [300, BRD.z + 205]], ticks: [[0, '2013'], [.55, '2018'], [1, '2023']], marks: [['SK HYNIX', 'coral'], ['SAMSUNG', 'cobalt']], lw: 2 } });
  add({ id: 'waiting', type: 'chalk', about: 'HBM waiting, no buyers.', at: { ...b(-40, 140) }, params: { kind: 'stack', w: 58, h: 96 } });
  add({ id: 'coin', type: 'chalk', about: 'Eighty cents of every dollar.', at: { ...b(300, 100) }, params: { kind: 'coin', w: 150, h: 150 } });
  D.ch('timeline', 'draw', [[0, 0], [T(O, 'SK') - .3, 0], [T(O, 'SK') + .7, 1, 'eio']]);
  D.ch('timeline', 'v1', [[0, 0], [T(O, 'first') - .2, .001], [T(O, 'buying') + .1, 1, 'linear']]);
  D.ch('waiting', 'draw', [[0, 0], [T(O, 'HBM') - .2, 0], [T(O, 'HBM') + .3, 1]]); D.ch('waiting', 'fill', [[0, 0], [T(O, 'HBM'), 0], [T(O, 'buying'), 1, 'linear']]);
  D.out('tag', T(O, 'Last') - .6, { to: 'left', dur: .6 });
  D.ch('coin', 'draw', [[0, 0], [T(O, 'Last') - .1, 0], [T(O, 'quarter') + .4, 1, 'eout']]);
  D.ch('coin', 'v1', [[0, 0], [T(O, 'eighty') - .3, 0], [T(O, 'dollar') + .5, .8, 'eio']]);
  D.put({ id: 'cents', type: 'flaptag', about: '80 CENTS OF $1, then $62 BILLION profit.', at: { x: -480, z: 120, rot: .02 }, params: { w: 420, h: 180, rows: [{ h: 56 }, { h: 50 }], readings: [['80 CENTS', 'OF $1'], ['$62 BILLION', 'PROFIT']] } });
  D.in('cents', T(O, 'Last') + .05, { from: 'left', dur: .6 });
  D.ch('cents', 'i', [[0, 0], [T(O, 'sixty-two') - .2, 0], [T(O, 'billion') + .4, 1, 'linear']]);
  // 29. "Samsung, the biggest of the three, went the other way …" Samsung, 2019, its HBM team torn in two; Samsung's mark
  // trails SK Hynix's and catches up; everything clears off half a beat before the chapter ends.
  const t29 = T(O, 'Samsung');
  D.out('cents', t29 - .4, { to: 'left', dur: .6 });
  D.put({ id: 'logo-samsung2', type: 'logocard', about: 'Samsung.', at: { x: -560, z: -170, rot: -.02 }, params: { logo: 'samsung-logo', w: 220, d: 80 } });
  D.put({ id: 'y2019', type: 'flaptag', about: '2019.', at: { x: -560, z: -20, rot: .02 }, params: { w: 300, h: 120, rows: [{ h: 62 }], readings: [['2019']] } });
  for (const [k, dx] of [['torn-l', -86], ['torn-r', 86]]) D.put({ id: k, type: 'clipping', about: 'The HBM team, torn in two.', at: { x: -470 + dx, z: 220, rot: dx < 0 ? -.03 : .04 }, params: { kind: 'doc', w: 170, d: 170, title: dx < 0 ? 'HBM' : 'team', lines: ['~', '~', '~'], px: 12 } });
  D.in('logo-samsung2', t29 - .3, { from: 'left', dur: .6 });
  D.move('logo-samsung2', T(O, 'biggest') - .1, .4, { sc: 1.18 }, 'eout'); D.move('logo-samsung2', T(O, 'three') - .1, .5, { sc: 1 }, 'eio'); D.in('y2019', T(O, 'nineteen') - .6, { from: 'left', dur: .6 });
  ['torn-l', 'torn-r'].forEach((id, j) => D.in(id, T(O, 'press') - .3 + j * .1, { from: 'bottom', dur: .6, far: 600 }));
  D.move('torn-l', T(O, 'broke') - .1, .6, { x: -470 - 130, rot: -.12 }); D.move('torn-r', T(O, 'broke') - .1, .6, { x: -470 + 130, rot: .14 });
  // (review 1) Samsung's mark: ahead as it is named, sliding back as it "went the other way", catching up after
  D.ch('timeline', 'v2', [[0, 0], [T(O, 'Samsung') - .1, 0], [T(O, 'Samsung') + .3, .7, 'eout'], [T(O, 'went') - .1, .7], [T(O, 'way') + .3, .32, 'eio'], [T(O, 'team') - .1, .32], [T(O, 'up', 1) + .3, .86, 'linear']]);
  const tEnd = L - .9;
  ['timeline', 'waiting', 'coin'].forEach(id => { D.ch(id, 'erase', [[0, 0], [tEnd - .4, 0], [tEnd + .2, 1, 'eio']]); D.fade(id, tEnd + .25, .25, 0); });
  ['logo-samsung2', 'y2019', 'torn-l', 'torn-r'].forEach((id, j) => D.out(id, tEnd - .5 + j * .05, { to: 'left', dur: .55 }));
  D.done(.02);
  return C.seq('Chapter 5, the bill (review 1): bids over the crowded buyers, money pouring to the makers five times over, the same ten trays, the devices memory is in with a price landing on each, the Switch 2 and Xbox repriced, phones falling, SK Hynix collecting, Samsung behind.');
};

// CHAPTER 6, THE CASUALTY: Intel, which sells no memory.
TAKES['casualty@desk'] = () => {
  const C = chapter('casualty'), { T, L } = C, D = desk(C), BX = 250, b = (x, z) => onB(BX, x, z);
  const F = 'fewer-pcs', R = 'the-crash';
  const ON6 = lasting(D, BX, END5);
  for (const f of [SPEC.rack, SPEC.lineCoral, SPEC.lineCobalt, SPEC.bus2, SPEC.coins]) { D.put({ ...f(BX), ch0: { draw: 1, fill: 1 } }, true); ON6.push(f(BX).id); }
  D.put({ id: 'logo-intel', type: 'logocard', about: 'Intel.', at: { ...b(60, 90), y: 4.4, rot: .03 }, params: { logo: 'intel-logo', w: 130, d: 52 } });
  D.put({ id: 'halves', type: 'chalk', about: "Intel's money in two halves: PCs and data centres.", at: { ...b(60, 192) }, params: { kind: 'halves', w: 260, h: 170 } }, true);
  D.put({ id: 'dcline', type: 'chalk', about: 'The data-centre half, sold to the rack.', at: { x: BX, z: 0 }, params: { kind: 'path', pts: [[178, BRD.z + 180], [236, BRD.z + 180], [236, BRD.z + 140], [RACK_X, BRD.z + 140], [RACK_X, BRD.z + 186]], lw: 2.2, col: 'coral' } }, true);
  D.put({ id: 'oct29b', type: 'flaptag', about: '29 OCT.', at: { x: -480, z: -190, rot: -.02 }, params: { w: 300, h: 120, rows: [{ h: 60 }], readings: [['29 OCT']] } });
  D.put({ id: 'forecast', type: 'chalk', about: 'The next quarter, short of what was expected.', at: { ...b(30, 180) }, params: { kind: 'forecast', w: 330, h: 54 } }, true);
  D.put({ id: 'short', type: 'flaptag', about: '$1.5 BILLION short.', at: { x: -480, z: 10, rot: .02 }, params: { w: 400, h: 170, rows: [{ h: 60 }, { h: 52 }], readings: [['$1.5', 'BILLION']] } });
  const SC = { x: -380, z: -110, w: 470, d: 330 };
  D.put({ id: 'share', type: 'clipping', about: "Intel's share price, falling off a cliff.", at: { x: SC.x, z: SC.z, rot: -.025 }, params: { w: SC.w, d: SC.d, logo: 'intel-logo', title: 'shares', points: [[0, .62], [.1, .64], [.2, .6], [.3, .66], [.4, .63], [.5, .67], [.6, .65], [.7, .68], [.78, .66], [.8, .3], [.84, -.25]], redFrom: 8, years: [[0, 'JUL'], [.5, 'SEP'], [.8, '30 OCT']] } });
  D.put({ id: 'fall', type: 'flaptag', about: '−28.6%, worst day since 1974.', at: { x: -540, z: 250, rot: .02 }, params: { w: 430, h: 170, rows: [{ h: 50 }, { h: 58 }], readings: [['', '-28.6%'], ['WORST DAY', 'SINCE 1974']] } });
  D.put({ id: 'dell', type: 'clipping', about: 'Dell, −13%.', at: { x: 590, y: 4.2, z: -230, rot: .03 }, params: { w: 230, d: 150, logo: 'dell-logo', title: '-13%', points: [[0, .7], [.4, .72], [.7, .7], [.78, .35], [1, .3]] } });
  D.put({ id: 'amd', type: 'clipping', about: 'AMD, −10%.', at: { x: 590, y: 4.2, z: -60, rot: -.02 }, params: { w: 230, d: 150, logo: 'amd-logo', title: '-10%', points: [[0, .66], [.4, .7], [.7, .68], [.78, .42], [1, .38]] } });
  // the red line off the share price's paper, across the desk to the board's first tray
  const end = { x: SC.x + (SC.w * .1 + .84 * SC.w * .84 - SC.w / 2), z: SC.z + (SC.d * .24 + 1.25 * SC.d * .6 - SC.d / 2) };
  D.put({ id: 'redline', type: 'trail', about: 'The fall, running off the paper to the trays.', at: { x: end.x, z: end.z }, params: { pts: [[0, 0], [18, 70], [70, 125], [-160 - end.x, 95 - end.z], [-138 - end.x, 52 - end.z]], col: 'red', solid: 1, lw: 4.2, y: 4.3 } }, true);

  // 30. "The strangest casualty is a company that doesn't sell memory at all." (review 1) The board slides away; a laptop,
  // large, opens: inside, its memory and its processor; Intel's logo by the processor, a note: NOT MEMORY.
  const tAway = .15, tBack6 = T(F, 'And', 1) - .5;
  D.shift(ON6, tAway, tAway + 1.0, 1500); D.shift(ON6, tBack6, tBack6 + 1.0, -1500);
  D.put({ id: 'lap6', type: 'device', about: 'A laptop, opened: its memory and its Intel processor.', at: { x: -330, z: 50, sc: 1.4, rot: -.04 }, params: { kind: 'laptop', cpu: 'intel-logo' } });
  D.in('lap6', .4, { from: 'bottom', dur: .9, far: 900 });
  D.ch('lap6', 'open', [[0, 0], [T(F, 'company') - .4, 0], [T(F, 'company') + .6, 1, 'eio']]);
  D.ch('lap6', 'glow', [[0, 0], [T(F, 'memory') - .3, 0], [T(F, 'memory') + .3, 1, 'eout'], [T(F, 'all') + .4, 1], [T(F, 'all') + .9, .3, 'eio']]);
  D.put({ id: 'intel6', type: 'logocard', about: 'Intel.', at: { x: -560, y: 6, z: -300, rot: .03 }, params: { logo: 'intel-logo', w: 220, d: 90 } });
  D.in('intel6', T(F, 'company') - .3, { from: 'top', dur: .6, far: 700 });
  D.put({ id: 'nmem6', type: 'note', about: 'NOT MEMORY: the processor is Intel’s.', at: { x: -120, y: 6, z: -330, rot: .02 }, params: { lines: ['THE PROCESSOR,', 'NOT THE MEMORY'], px: 30, arrow: [[-20, 60], [-60, 160], [-100, 270]] } }, true);
  D.ch('nmem6', 'write', [[0, 0], [T(F, 'doesn\'t') - .2, 0], [T(F, 'all') + .5, 1, 'linear']]);
  // 31. "When a laptop costs more, fewer people buy one. Intel itself expects the PC market to shrink twelve percent this
  // year, and ten percent next." Its price goes up; the crowd of buyers thins; PCs sold step down: −12%, −10%.
  D.fade('nmem6', T(F, 'When') - .2, .4, 0);
  D.put({ id: 'p6', type: 'flaptag', about: "The laptop's price.", at: { x: -360, y: 6, z: 330, rot: .02 }, params: { w: 300, h: 100, rows: [{ h: 50 }], readings: [['$999'], ['$1,199']] } });
  D.in('p6', T(F, 'laptop') - .4, { from: 'bottom', dur: .55, far: 700 });
  D.ch('p6', 'i', [[0, 0], [T(F, 'costs') - .1, 0], [T(F, 'more') + .3, 1, 'linear']]);
  D.put({ id: 'crowd6', type: 'chalk', about: 'The people buying laptops; fewer of them.', at: { x: 470, z: 150 }, params: { kind: 'swarm', icon: 'laptop', n: 20, gcols: 5, w: 520, h: 300, col: 'ink', desk: 1 } }, true);
  D.ch('crowd6', 'draw', [[0, 0], [T(F, 'fewer') - .6, 0], [T(F, 'fewer') + .1, 1, 'linear'], [T(F, 'one') + .2, 1], [T(F, 'one') + .7, .8, 'eio'], [T(F, 'twelve') - .2, .8], [T(F, 'twelve') + .3, .7, 'eio'], [T(F, 'next') - .2, .7], [T(F, 'next') + .3, .62, 'eio']]);
  ['intel6', 'lap6', 'p6'].forEach((id, j) => D.out(id, T(F, 'Intel') - .5 + j * .05, { to: j === 0 ? 'top' : 'bottom', dur: .6, far: 900 }));
  D.put({ id: 'pcsold', type: 'clipping', about: 'PCs sold, by year: down 12%, then 10%.', at: { x: -300, z: -10, rot: -.025 }, params: { w: 560, d: 400, title: 'PCs sold, by year', logo: 'intel-logo', points: [[0, .62], [.25, .66], [.5, .7], [.75, .62], [1, .56]], redFrom: 2, years: [[0, '2024'], [.5, '2025'], [.75, '2026'], [1, '2027']], source: "Intel's forecast" } });
  D.in('pcsold', T(F, 'Intel') - .3, { from: 'left', dur: .7 });
  D.ch('pcsold', 'line', [[0, 0], [T(F, 'market') - .3, 0], [T(F, 'market') + .2, .55, 'eio'], [T(F, 'twelve') - .1, .55], [T(F, 'percent') + .3, .78, 'eio'], [T(F, 'ten') - .1, .78], [T(F, 'next') + .2, 1, 'eio']]);
  D.put({ id: 'pcs', type: 'flaptag', about: '2026 −12% / 2027 −10%.', at: { x: 120, y: 4, z: 300, rot: .02 }, params: { w: 470, h: 160, rows: [{ h: 50 }, { h: 50 }], readings: [['2026 -12%', ''], ['2026 -12%', '2027 -10%']] } });
  D.in('pcs', T(F, 'twelve') - .5, { from: 'bottom', dur: .6, far: 600 });
  D.ch('pcs', 'i', [[0, 0], [T(F, 'ten') - .2, 0], [T(F, 'ten') + .5, 1, 'linear']]);
  const t32a = T(F, 'And', 1);
  D.out('pcsold', t32a - .6, { to: 'left', dur: .6 }); D.out('pcs', t32a - .55, { to: 'bottom', dur: .6, far: 600 });
  D.ch('crowd6', 'erase', [[0, 0], [t32a - .6, 0], [t32a - .1, 1, 'eio']]); D.fade('crowd6', t32a, .3, 0);
  // 32. "And half of Intel's money comes from the chips inside those PCs." The laptop goes back; under the Intel logo,
  // a disc in two halves; the PC half shrinks.
  const t32 = T(F, 'And', 1);
  D.in('logo-intel', t32 + .3, { from: 'top', dur: .6, far: 700 });
  D.ch('halves', 'draw', [[0, 0], [t32 + .3, 0], [T(F, 'money') + .4, 1, 'eio']]);
  D.ch('halves', 'v1', [[0, 1], [T(F, 'chips') - .2, 1], [T(F, 'other') - .1, .72, 'eio'], [T(F, 'losing') - .1, .72], [T(F, 'losing') + .6, .6, 'eio']]); D.ch('halves', 'v2', [[0, 1]]);
  // 33. "The other half was having its best run in fifteen years, selling processors to the very data centres …" The
  // other half grows, with a line to the rack; the disc as a whole still ends smaller.
  D.ch('halves', 'v2', [[T(F, 'other') - .1, 1], [T(F, 'years') + .4, 1.12, 'eio'], [T(F, 'winning') - .1, 1.12], [T(F, 'winning') + .6, 1.2, 'eio']]);
  D.ch('dcline', 'draw', [[0, 0], [T(F, 'selling') - .1, 0], [T(F, 'memory', 1) + .2, 1, 'eio']]);
  D.put({ id: 'dcflow', type: 'chalk', about: 'Processors flowing to the data centres.', at: { x: BX, z: 0 }, params: { kind: 'flow', packets: 1, pts: [[178, BRD.z + 180], [236, BRD.z + 180], [236, BRD.z + 140], [RACK_X, BRD.z + 140], [RACK_X, BRD.z + 186]], step: 24, lw: 2.2, col: 'coral' } }, true); ON6.push('dcflow');
  D.ch('dcflow', 'v1', [[0, 0], [T(F, 'memory', 1) + .1, 0], [T(F, 'enough') + .4, 14, 'linear']]); D.fade('dcflow', T(F, 'enough') + .2, .4, 0);
  D.ch('halves', 'fill', [[0, 0], [T(F, 'wasn\'t') - .3, 0], [T(F, 'enough') + .3, 1, 'eio']]);
  // 34. "On October 29th, the same day that podcast came out, Intel warned …" 29 OCT; the quarter short of what was
  // expected, the gap in red; $1.5 BILLION.
  const t34 = T(R, 'On');
  ['halves', 'dcline'].forEach(id => { D.ch(id, 'erase', [[0, 0], [t34 - .3, 0], [t34 + .2, 1, 'eio']]); D.fade(id, t34 + .25, .3, 0); });
  D.in('oct29b', T(R, 'October') - .3, { from: 'left', dur: .6 });
  D.put({ id: 'pod6', type: 'clipping', about: 'That podcast, the same day.', at: { x: -470, z: 200, rot: .03 }, params: { kind: 'doc', w: 320, d: 140, title: 'Cheeky Pint · the podcast', lines: ['~', '~'], px: 12 } });
  D.in('pod6', T(R, 'same') - .3, { from: 'left', dur: .6 }); D.out('pod6', T(R, 'Intel') - .2, { to: 'left', dur: .6 });
  D.ch('forecast', 'draw', [[0, 0], [T(R, 'came') - .2, 0], [T(R, 'warned') + .2, 1, 'linear']]);
  D.ch('forecast', 'v1', [[0, 0], [T(R, 'warned'), 0], [T(R, 'billion') - .2, .88, 'eio']]); D.ch('forecast', 'v2', [[0, 0], [T(R, 'short') - .5, 0], [T(R, 'short') + .1, 1, 'eio']]);
  D.in('short', T(R, 'billion') - .6, { from: 'left', dur: .6 });
  // 35. "By the next evening, almost twenty-nine percent of the company was gone: its worst day since 1974. Dell …
  // AMD …" The share price falls off a cliff and its red line runs off the paper; −28.6%, then WORST DAY SINCE 1974;
  // Dell and AMD fall beside it.
  const t35 = T(R, 'By');
  D.out('oct29b', t35 - .4, { to: 'left', dur: .6 }); D.out('short', t35 - .3, { to: 'left', dur: .6 });
  D.ch('forecast', 'erase', [[0, 0], [t35 - .2, 0], [t35 + .3, 1, 'eio']]); D.fade('forecast', t35 + .35, .3, 0);
  D.in('share', t35 - .3, { from: 'left', dur: .7 });
  D.ch('share', 'line', [[0, 0], [t35 + .3, 0], [T(R, 'gone') + .2, 1, 'linear']]);
  D.in('fall', T(R, 'twenty-nine') - .2, { from: 'left', dur: .6 });
  D.ch('fall', 'i', [[0, 0], [T(R, 'worst') - .2, 0], [T(R, 'worst') + .6, 1, 'linear']]);
  D.in('dell', T(R, 'seventy-four') - .1, { from: 'right', dur: .7, far: 600 }); D.ch('dell', 'line', [[0, 0], [T(R, 'Dell'), 0], [T(R, 'percent', 1) + .3, 1, 'eio']]);
  D.in('amd', T(R, 'AMD') - .4, { from: 'right', dur: .6, far: 600 }); D.ch('amd', 'line', [[0, 0], [T(R, 'AMD'), 0], [T(R, 'ten') + .3, 1, 'eio']]);
  // 36. "Even the giants of the chip industry are hostage to those ten trays." The red line reaches the board and stops
  // against the first tray; the clippings, the tags and the logo leave.
  const t36 = T(R, 'Even');
  D.ch('redline', 'draw', [[0, 0], [t36 - .1, 0], [T(R, 'hostage') + .2, 1, 'eio']]);
  ['share', 'fall', 'dell', 'amd'].forEach((id, j) => D.out(id, T(R, 'hostage') + .5 + j * .05, { to: j > 1 ? 'right' : 'left', dur: .6, far: j > 1 ? 600 : 1300 }));
  D.fade('logo-intel', T(R, 'hostage') + .5, .4, 0);
  // (the whole-video check) the board centred while its two halves fill it and nothing is on the left
  ON6.push('logo-intel', 'halves', 'dcline', 'forecast');
  D.shift(ON6, t32 + .2, t32 + 1.3, -BX); D.shift(ON6, t34 - 1.0, t34 + .1, BX);
  D.done(.02);
  return C.seq('Chapter 6, the casualty (docs/ram-story-v2.md): the laptop with Intel inside, the PC market shrinking, Intel in two halves, the short quarter, the cliff, the red line to the trays.');
};

// chapter 6 leaves the red line on the board; chapter 7 re-spaces the ovens for a fourth
const OV4 = [-330, -110, 110];
const REDLINE = () => { const SC = { x: -380, z: -110, w: 470, d: 330 }, end = { x: SC.x + (SC.w * .1 + .84 * SC.w * .84 - SC.w / 2), z: SC.z + (SC.d * .24 + 1.25 * SC.d * .6 - SC.d / 2) };
  return { id: 'redline', type: 'trail', about: 'The fall, running off the paper to the trays.', at: { x: end.x, z: end.z }, params: { pts: [[0, 0], [18, 70], [70, 125], [-160 - end.x, 95 - end.z], [-138 - end.x, 52 - end.z]], col: 'red', solid: 1, lw: 4.2, y: 4.3 } }; };
const OVEN4 = (BX, solid) => ({ id: solid ? 'oven4s' : 'oven4', type: 'chalk', about: solid ? "CXMT's oven, building flat out." : 'A fourth oven, dashed: the guess.', at: { ...onB(BX, 330, OVENS3.z - BRD.z) }, params: { kind: 'oven', w: OVEN.w * OVENS3.sc, h: OVEN.h * OVENS3.sc, lw: 1.45, ...(solid ? {} : { dash: 1 }) } });

// CHAPTER 7, WHY NOBODY BUILDS MORE: the cost, the years, one company in the Netherlands, CXMT, and the scar, told as a
// flashback to Intel, 1968–1985.
TAKES['build@desk'] = () => {
  const C = chapter('build'), { T, L } = C, D = desk(C), BX = 250, b = (x, z) => onB(BX, x, z);
  const W = 'why-not-build', S = 'the-scar', N = 'the-lesson';
  const ON = lasting(D, BX, END5);
  const add = (n, shown = true) => { D.put(n, shown); ON.push(n.id); };
  for (const f of [SPEC.rack, SPEC.lineCoral, SPEC.lineCobalt, SPEC.bus2, SPEC.coins]) add({ ...f(BX), ch0: { draw: 1, fill: 1 } });
  D.put({ ...REDLINE(), ch0: { draw: 1 } }, true);
  add(OVEN4(BX, false)); add(OVEN4(BX, true));
  add({ id: 'logo-cxmt', type: 'logocard', about: 'The CXMT logo.', at: { ...b(330, -324), y: 3.8, rot: .02 }, params: { logo: 'cxmt-logo', w: 120, d: 44 } }, false);
  add({ id: 'tray11', type: 'chalk', about: 'An eleventh tray, dashed: the guess.', at: { ...b(-39, 30) }, params: { kind: 'tray', w: ROW.w, h: ROW.h, dash: 1, lw: 1.6 } });
  add({ id: 'conn', type: 'chalk', about: "CXMT's oven to the trays.", at: { x: BX, z: 0 }, params: { kind: 'path', pts: [[330, BRD.z - 128], [330, BRD.z - 22]], dash: 1, lw: 1.8 } });
  add({ id: 'cut', type: 'chalk', about: 'Cut off: a red cross.', at: { ...b(330, -75) }, params: { kind: 'cross', w: 40, h: 40, lw: 3.6, layer: 2 } });
  // on the desk: the cost and the years; the map and ASML; +466%; the list
  D.put({ id: 'cost', type: 'flaptag', about: 'What one oven costs, counted up to $20 BILLION.', at: { x: -480, z: -130, rot: -.02 }, params: { w: 400, h: 180, rows: [{ h: 64 }, { h: 54 }], readings: [['$5', 'BILLION'], ['$10', 'BILLION'], ['$15', 'BILLION'], ['$20', 'BILLION']] } });
  D.put({ id: 'opens', type: 'flaptag', about: 'The new ovens open: 2027, 2028, 2029.', at: { x: -480, z: 120, rot: .02 }, params: { w: 330, h: 120, rows: [{ h: 62 }], readings: [['2027'], ['2028'], ['2029']] } });
  D.put({ id: 'map', type: 'clipping', about: 'Europe; a dot on the Netherlands.', at: { x: -470, z: 50, rot: .02 }, params: { kind: 'map', w: 400, d: 320, title: 'Europe', dot: [.39, .3] } });
  D.put({ id: 'logo-asml', type: 'logocard', about: 'ASML.', at: { x: -490, z: -230, rot: -.03 }, params: { logo: 'asml-logo', w: 260, d: 100 } });
  D.put({ id: 'nasml', type: 'note', about: 'THE MACHINES THAT PRINT THE FINEST LAYERS.', at: { x: -700, z: 250, rot: -.02 }, params: { lines: ['THE MACHINES THAT', 'PRINT THE LAYERS'], px: 28, arrow: [[260, -20], [270, -80], [250, -130]] } }, true);
  D.put({ id: 'cxmtup', type: 'clipping', about: "CXMT's shares on their first day: up 466%.", at: { x: -470, z: -70, rot: -.025 }, params: { w: 480, d: 340, title: 'CXMT shares, first day', points: [[0, .1], [.15, .12], [.3, .11], [.45, .14], [.55, .3], [.62, .6], [.7, .82], [.82, .9], [1, .94]], years: [[0, 'open'], [1, 'close']] } });
  const dot = { x: -470 + (40 + .39 * 336 - 200), z: 50 + (77 + .3 * 192 - 160) }, ov4 = b(330, OVENS3.z - BRD.z);
  D.put({ id: 'euv', type: 'trail', about: 'From the Netherlands to the new oven.', at: { ...dot }, params: { pts: [[0, 0], [260, -150], [620, -240], [ov4.x - dot.x - 90, ov4.z - dot.z]], step: 12, y: 4.4 } }, true);
  D.put({ id: 'rose', type: 'flaptag', about: 'CXMT: up to +466% on its first day.', at: { x: -520, z: 230, rot: -.02 }, params: { w: 330, h: 120, rows: [{ h: 62 }], readings: [['+100%'], ['+200%'], ['+300%'], ['+466%']] } });
  D.put({ id: 'list', type: 'clipping', about: "The Pentagon's list, CXMT's name highlighted.", at: { x: -450, z: 40, rot: -.03 }, params: { kind: 'doc', w: 380, d: 300, title: 'Section 1260H list', lines: ['~', '~', 'CXMT', '~', '~', '~'], mark: 2, px: 15 } });
  // the flashback, on the aged desk
  D.put({ id: 'age', type: 'age', about: 'The paper, aged: 1968 to 1985.', at: { x: 0, y: 0, z: 0 }, params: { w: 2400, d: 1500 } });
  D.put({ id: 'logo-intel', type: 'logocard', about: 'Intel.', at: { x: -200, z: -60, rot: -.02 }, params: { logo: 'intel-logo', w: 220, d: 90 } });
  D.put({ id: 'year', type: 'flaptag', about: '1968, then 1985, then GET OUT OF MEMORY.', at: { x: -560, z: -255, rot: -.02 }, params: { w: 460, h: 220, rows: [{ h: 58 }, { h: 44 }, { h: 44 }], readings: [['1968', '', ''], ['1985', '', ''], ['1985', 'GET OUT OF', 'MEMORY']] } });
  D.put({ id: 'chip', type: 'chip1103', about: "Intel's 1103, in 3D.", at: { x: 130, y: 0, z: -60, sc: 12 }, params: { logo: 'intel-1968-logo', text: '1103' } });
  D.put({ id: 'note1103', type: 'note', about: 'INTEL 1103.', at: { x: -30, z: 120, rot: -.02 }, params: { lines: ['INTEL 1103'], px: 30, arrow: [[170, -14], [175, -70], [160, -112]] } }, true);
  D.put({ id: 'cabinet', type: 'clipping', about: 'A computer, 1970.', at: { x: 470, z: -40, rot: .02 }, params: { kind: 'cabinet', w: 330, d: 400, title: 'a computer, 1970' } });
  D.put({ id: 'core', type: 'core', about: 'Magnetic core memory.', at: { x: 470, y: 3, z: 58, rot: .02 }, params: { w: 96, d: 74 } });
  D.put({ id: 'chip-in', type: 'chip1103', about: 'The 1103, in the computer.', at: { x: 130, y: 30, z: -60, sc: 3.4 }, params: { logo: 'intel-1968-logo', text: '1103' } });
  D.put({ id: 'logo-nec', type: 'logocard', about: 'NEC.', at: { x: -200, z: 130, rot: .02 }, params: { logo: 'nec-logo', w: 200, d: 80 } });
  D.put({ id: 'chip-nec', type: 'chip1103', about: 'The same chip, by NEC.', at: { x: 130, y: 0, z: 130, sc: 12 }, params: { logo: 'nec-logo', text: '' } });
  const JP = [['hitachi', -230], ['toshiba', -60], ['fujitsu', 110]];
  JP.forEach(([k, z]) => { D.put({ id: `logo-${k}`, type: 'logocard', about: k, at: { x: 420, z, rot: .02 }, params: { logo: `${k}-logo`, w: 180, d: 70 } }); D.put({ id: `chip-${k}`, type: 'chip1103', about: `The same chip, by ${k}.`, at: { x: 610, y: 0, z, sc: 4 }, params: { logo: `${k}-logo`, text: '' } }); });
  D.put({ id: 'price', type: 'flaptag', about: 'The price of a memory chip, falling.', at: { x: -560, z: 265, rot: .02 }, params: { w: 300, h: 120, rows: [{ h: 62 }], readings: [['$20'], ['$10'], ['$5'], ['$2']] } });
  D.put({ id: 'profit', type: 'clipping', about: "Intel's memory profit, falling below zero.", at: { x: 420, z: 60, rot: -.02 }, params: { w: 440, d: 320, title: 'Intel memory, profit', points: [[0, .7], [.2, .78], [.4, .72], [.6, .55], [.75, .4], [.88, .26], [1, .1]], zero: .45, redFrom: 3, years: [[0, '1979'], [.5, '1982'], [1, '1985']] } });
  D.put({ id: 'grove', type: 'photo', about: 'Andy Grove.', at: { x: -260, z: -10, rot: -.03 }, params: { photo: 'grove-noyce-moore-1978-cutout', crop: [0, .02, .36, .56], w: 250, ratio: 1.335 } });
  D.put({ id: 'moore', type: 'photo', about: 'Gordon Moore.', at: { x: 260, z: -10, rot: .03 }, params: { photo: 'grove-noyce-moore-1978-cutout', crop: [.64, 0, 1, .56], w: 250, ratio: 1.385 } });
  D.put({ id: 'note-grove', type: 'note', about: 'ANDY GROVE, PRESIDENT.', at: { x: -370, z: 195, rot: -.02 }, params: { lines: ['ANDY GROVE', 'PRESIDENT'], px: 24 } }, true);
  D.put({ id: 'note-moore', type: 'note', about: 'GORDON MOORE, CHAIRMAN.', at: { x: 160, z: 195, rot: .02 }, params: { lines: ['GORDON MOORE', 'CHAIRMAN'], px: 24 } }, true);
  D.put({ id: 'boss', type: 'chalk', about: 'A new boss, in dashed pencil.', at: { x: 0, z: 20 }, params: { kind: 'person', w: 170, h: 220, dash: 1, lw: 3.4, desk: 1 } }, true);
  D.put({ id: 'what', type: 'chalk', about: 'A question mark.', at: { x: 0, z: -150 }, params: { kind: 'text', text: '?', px: 72, w: 90, h: 90, col: 'pencil', desk: 1 } }, true);
  D.put({ id: 'cpu', type: 'chip1103', about: 'A processor: the 386.', at: { x: 150, y: 0, z: 280, sc: 3.6 }, params: { kind: 'cpu', logo: 'intel-logo', text: '386' } });
  D.put({ id: 'boom', type: 'clipping', about: 'Every boom ended in a glut; at every glut a maker went.', at: { x: -60, z: -110, rot: -.015 }, params: { w: 760, d: 330, title: 'memory prices', points: [[0, .3], [.1, .72], [.18, .24], [.3, .76], [.38, .2], [.5, .8], [.58, .22], [.72, .86], [.8, .3], [.92, .62], [1, .52]], crosses: [2, 4, 6, 8], years: [[0, '1985'], [.5, '2000'], [1, '2015']] } });
  const ROWL = ['nec', 'hitachi', 'toshiba', 'fujitsu', 'qimonda', 'elpida', 'samsung', 'sk-hynix', 'micron'];
  ROWL.forEach((k, i) => D.put({ id: `lc-${k}`, type: 'logocard', about: k, at: { x: -640 + i * 160, z: 225, rot: [-.02, .02, 0, -.01, .02, -.02, .01, -.01, .02][i] }, params: { logo: `${k}-logo`, w: 140, d: 56 } }));
  D.put({ id: 'cheap', type: 'flaptag', about: '1985: too cheap.', at: { x: -560, z: -215, rot: -.02 }, params: { w: 430, h: 180, rows: [{ h: 58 }, { h: 46 }], readings: [['1985', 'TOO CHEAP']] } });
  D.put({ id: 'dear', type: 'flaptag', about: '2026: too expensive.', at: { x: -560, z: 235, rot: .02 }, params: { w: 440, h: 220, rows: [{ h: 52 }, { h: 42 }, { h: 42 }], readings: [['2026', 'TOO', 'EXPENSIVE']] } });

  // 37. "Which raises the last question on the board …" The red line fades; the ovens make room; a fourth oven and an
  // eleventh tray are drawn dashed: the guess.
  D.fade('redline', .1, .5, 0);
  [['oven1', 0], ['oven2', 1], ['oven3', 2]].forEach(([id, i]) => D.move(id, .5 + i * .1, .9, { x: b(OV4[i], 0).x }));
  LOGOS.forEach(([k], i) => D.move(`logo-${k}`, .5 + i * .1, .9, { x: b(OV4[i], 0).x }));
  D.ch('oven4', 'draw', [[0, 0], [T(W, 'why') - .2, 0], [T(W, 'ovens') + .3, 1, 'eio']]);
  // (review 1) "the last question on the board": a question mark on it; "eighty cents of every dollar": that coin again
  add({ id: 'q7', type: 'chalk', about: 'The last question.', at: { ...b(0, -95) }, params: { kind: 'text', text: '?', px: 80, w: 90, h: 100, layer: 2 } });
  D.ch('q7', 'draw', [[0, 0], [T(W, 'last') - .1, 0], [T(W, 'question') + .4, 1, 'eout']]);
  D.ch('q7', 'erase', [[0, 0], [T(W, 'why') - .3, 0], [T(W, 'why') + .2, 1, 'eio']]); D.fade('q7', T(W, 'why') + .25, .3, 0);
  add({ id: 'coin7', type: 'chalk', about: 'Eighty cents of every dollar, again.', at: { ...b(-250, -95) }, params: { kind: 'coin', w: 120, h: 120, layer: 2 } });
  D.ch('coin7', 'draw', [[0, 0], [T(W, 'keep') - .2, 0], [T(W, 'eighty') + .2, 1, 'eout']]); D.ch('coin7', 'v1', [[0, 0], [T(W, 'eighty') - .1, 0], [T(W, 'dollar') + .2, .8, 'eio']]);
  D.ch('coin7', 'erase', [[0, 0], [T(W, 'building') - .2, 0], [T(W, 'building') + .3, 1, 'eio']]); D.fade('coin7', T(W, 'building') + .35, .3, 0);
  D.ch('tray11', 'draw', [[0, 0], [T(W, 'ovens'), 0], [T(W, 'Part') + .2, 1, 'linear']]);
  // 38. "Part of the answer is physical. One oven costs around twenty billion dollars and takes years …" $20 BILLION;
  // 2027, 2028, 2029; the oven still dashed.
  D.in('cost', T(W, 'answer') - .2, { from: 'left', dur: .6 });
  D.ch('cost', 'i', [[0, 0], [T(W, 'costs') - .2, 0], [T(W, 'dollars') + .1, 3, 'linear']]);
  D.in('opens', T(W, 'between') - .5, { from: 'left', dur: .6 });
  // (review 1) "the big ones under construction": a crane at the oven still to come, scaffolding round it
  add({ id: 'crane', type: 'chalk', about: 'A tower crane over the oven being built.', at: { ...b(400, -205) }, params: { kind: 'crane', w: 130, h: 190, layer: 2 } });
  D.ch('crane', 'draw', [[0, 0], [T(W, 'takes') - .2, 0], [T(W, 'years') + .6, 1, 'eio']]);
  D.ch('crane', 'v1', [[0, 0], [T(W, 'years'), 0], [T(W, 'twenty-nine') + .5, 2.2, 'linear']]);
  D.ch('crane', 'erase', [[0, 0], [T(W, 'One', 1) + .2, 0], [T(W, 'One', 1) + .7, 1, 'eio']]); D.fade('crane', T(W, 'One', 1) + .75, .3, 0);
  D.ch('opens', 'i', [[0, 0], [T(W, 'twenty-seven') + .1, 0], [T(W, 'and', 1) + .2, 1, 'linear'], [T(W, 'twenty-nine') - .1, 1], [T(W, 'twenty-nine') + .5, 2, 'linear']]);
  // 39. "And the machines that print their finest layers come from a single company in the Netherlands." Europe, a dot
  // on the Netherlands, ASML; a dotted line from the dot to the dashed oven.
  const t39 = T(W, 'machines');
  D.out('cost', t39 - .5, { to: 'left', dur: .6 }); D.out('opens', t39 - .4, { to: 'left', dur: .6 });
  D.in('map', t39, { from: 'left', dur: .7 });
  D.ch('map', 'dot', [[0, 0], [T(W, 'Netherlands') - .2, 0], [T(W, 'Netherlands') + .3, 1, 'eout']]);
  D.in('logo-asml', T(W, 'single') - .4, { from: 'left', dur: .6 });
  D.ch('nasml', 'write', [[0, 0], [T(W, 'machines') - .1, 0], [T(W, 'layers') + .5, 1, 'linear']]); D.fade('nasml', T(W, 'One', 1) + .2, .4, 0);
  D.ch('euv', 'draw', [[0, 0], [T(W, 'Netherlands') + .2, 0], [T(W, 'One', 1) + .2, 1, 'eio']]);
  // 40. "One maker is building flat out anyway: CXMT, in China …" The dashed oven is drawn solid, under CXMT's logo;
  // +466%.
  const t40 = T(W, 'One', 1);
  D.out('map', t40 + .3, { to: 'left', dur: .6 }); D.out('logo-asml', t40 + .3, { to: 'left', dur: .6 }); D.fade('euv', t40 + .3, .5, 0);
  D.ch('oven4', 'erase', [[0, 0], [T(W, 'building', 1) - .2, 0], [T(W, 'building', 1) + .5, 1, 'eio']]); D.fade('oven4', T(W, 'building', 1) + .55, .3, 0);
  D.ch('oven4s', 'draw', [[0, 0], [T(W, 'building', 1) - .2, 0], [T(W, 'anyway') + .3, 1, 'eio']]);
  D.in('logo-cxmt', T(W, 'CXMT') - .4, { from: 'top', dur: .6, far: 500 });
  D.in('cxmtup', T(W, 'China') - .3, { from: 'left', dur: .7 });
  D.ch('cxmtup', 'line', [[0, 0], [T(W, 'shares') - .2, 0], [T(W, 'percent') + .3, 1, 'linear']]);
  D.in('rose', T(W, 'rose') - .5, { from: 'left', dur: .6 }); D.ch('rose', 'i', [[0, 0], [T(W, 'four') - .1, 0], [T(W, 'percent') + .5, 3, 'linear']]);
  // 41. "It may be the one company that could bring prices down. It is also on the Pentagon's list …" A dashed line
  // from its oven to the trays; the list, CXMT highlighted; a red cross on the line: cut off.
  D.ch('conn', 'draw', [[0, 0], [T(W, 'may') - .2, 0], [T(W, 'down', 0) + .2, 1, 'eio']]);
  add({ id: 'cheaper', type: 'chalk', about: 'Prices down, if its memory reached the trays.', at: { x: BX, z: 0 }, params: { kind: 'arrow', pts: [[395, BRD.z - 120], [395, BRD.z - 40]], lw: 2.6, col: 'chalk' } });
  D.ch('cheaper', 'draw', [[0, 0], [T(W, 'prices') - .2, 0], [T(W, 'down', 0) + .4, 1, 'eout']]);
  D.ch('cheaper', 'erase', [[0, 0], [T(W, 'cut') - .2, 0], [T(W, 'cut') + .3, 1, 'eio']]); D.fade('cheaper', T(W, 'cut') + .35, .3, 0);
  D.put({ id: 'law', type: 'flaptag', about: 'US LAWMAKERS: CUT IT OFF.', at: { x: -470, z: 290, rot: .02 }, params: { w: 420, h: 150, rows: [{ h: 46 }, { h: 46 }], readings: [['US LAWMAKERS', 'CUT IT OFF']] } });
  D.in('law', T(W, 'American') - .3, { from: 'left', dur: .6 });
  D.put({ id: 'rejected', type: 'stamp', about: 'REJECTED, on the list: China rejects the label.', at: { x: -400, z: 120, rot: -.12 }, params: { text: 'REJECTED', px: 30, y: 6 } }, true);
  D.ch('rejected', 'on', [[0, 0], [T(W, 'rejects') - .2, 0], [T(W, 'rejects') + .2, 1, 'linear']]); D.fade('rejected', T(S, 'But') - .1, .3, 0);
  D.out('rose', T(W, 'also') - .4, { to: 'left', dur: .6 }); D.out('cxmtup', T(W, 'also') - .45, { to: 'left', dur: .6 });
  D.in('list', T(W, "Pentagon's") - .5, { from: 'left', dur: .6 });
  D.ch('list', 'line', [[0, 0], [T(W, 'list') - .2, 0], [T(W, 'military') + .2, 1, 'eio']]);
  D.ch('cut', 'draw', [[0, 0], [T(W, 'cut') - .2, 0], [T(W, 'cut') + .4, 1, 'eout']]);
  // 42. "But the deeper reason the big three hold back isn't physical at all. It's a scar. And it starts at Intel." The
  // paper warms and ages; the board slides off with everything on it; the Intel logo comes back alone.
  const t42 = T(S, 'But');
  D.out('list', t42 - .1, { to: 'left', dur: .6 }); D.out('law', t42, { to: 'left', dur: .6 });
  D.fade('age', t42 + .4, 2.0, 1);
  D.shift(ON, t42 + .8, t42 + 2.4, 1300);
  D.in('logo-intel', t42 + 1.9, { from: 'left', dur: .7 });
  D.put({ id: 'scar', type: 'trail', about: 'A scar: a red line, jagged, under Intel.', at: { x: -420, z: 30 }, params: { pts: [[0, 0], [40, -14], [80, 12], [120, -10], [160, 16], [200, -8], [240, 14], [280, -6], [320, 10], [360, -4], [440, 8]], col: 'red', solid: 1, lw: 5, y: .5 } }, true);
  D.ch('scar', 'draw', [[0, 0], [T(S, 'scar') - .4, 0], [T(S, 'Intel') - .3, 1, 'eio']]);
  D.fade('scar', T(S, 'nineteen') - .3, .5, 0);
  D.cam(T(S, 'isn\'t') - .1, 3.6, { x: -180, z: -20, dist: 2150 }); D.cam(T(S, 'nineteen') - .5, 1.0, { x: 0, z: 0, dist: FR.dist });
  // 43. "Intel was founded in 1968 to make memory. Its first hit, a chip called the 1103, replaced the magnetic memory
  // inside computers." 1968; the 1103 lifts into 3D; INTEL 1103; a computer of 1970, its core memory sliding out and
  // the chip going in.
  D.in('year', T(S, 'nineteen') - .5, { from: 'left', dur: .6 });
  D.in('chip', T(S, 'memory') - .6, { from: 'right', dur: .7 });
  D.ch('chip', 'lift', [[0, 0], [T(S, 'memory') + .2, 0], [T(S, 'Its') + .4, 1, 'eio']]);
  D.sway('chip', T(S, 'memory') + .2, T(S, 'trouble') + .2, .03, 10);
  D.ch('note1103', 'write', [[0, 0], [T(S, 'chip') - .1, 0], [T(S, 'eleven-oh-three') + .9, 1, 'linear']]);
  D.in('cabinet', T(S, 'replaced') - .9, { from: 'right', dur: .7, far: 800 });
  D.fade('core', T(S, 'replaced') - .2, .2, 1);
  D.move('core', T(S, 'replaced') + .1, .9, { x: 640, z: 260, rot: .14 });
  D.fade('chip-in', T(S, 'magnetic') - .1, .2, 1);
  D.move('chip-in', T(S, 'magnetic'), 1.0, { x: 470, y: 3, z: 58 });
  // 44. "The trouble is, a memory chip from one company works just like a memory chip from another." The chip settles
  // flat; the same chip by NEC lands beside it; the two swap places.
  const t44 = T(S, 'trouble');
  ['cabinet'].forEach(id => D.out(id, t44 - .2, { to: 'right', dur: .6, far: 800 })); D.fade('core', t44 - .2, .4, 0); D.fade('chip-in', t44 - .3, .4, 0);
  D.ch('note1103', 'write', [[t44 - .3, 1], [t44 + .2, 0, 'eio']]);
  D.ch('chip', 'lift', [[t44, 1], [t44 + .8, 0, 'eio']]);
  D.in('logo-nec', T(S, 'company') - .6, { from: 'left', dur: .6 }); D.in('chip-nec', T(S, 'company') - .4, { from: 'right', dur: .6 });
  D.move('chip', T(S, 'works') - .3, 1.8, { z: 130 }); D.move('chip-nec', T(S, 'works') - .3, 1.8, { z: -60 });
  // 45. "So when Japanese makers built them cheaper, the only way left to compete was price, and by 1985 Intel's memory
  // business was bleeding money." More chips by Japanese makers; the price falls; Intel's memory profit below zero; 1985.
  JP.forEach(([k], j) => { D.in(`logo-${k}`, T(S, 'Japanese') - .4 + j * .25, { from: 'right', dur: .6, far: 800 }); D.in(`chip-${k}`, T(S, 'Japanese') - .3 + j * .25, { from: 'right', dur: .6, far: 800 }); });
  D.in('price', T(S, 'cheaper') - .5, { from: 'left', dur: .6 });
  D.ch('price', 'i', [[0, 0], [T(S, 'cheaper'), 0], [T(S, 'price') + .2, 3, 'linear']]);
  D.ch('year', 'i', [[0, 0], [T(S, 'eighty-five') - .5, 0], [T(S, 'eighty-five') + .3, 1, 'linear']]);
  JP.forEach(([k], j) => { D.out(`logo-${k}`, T(S, 'business') - .5 + j * .05, { to: 'right', dur: .55, far: 800 }); D.out(`chip-${k}`, T(S, 'business') - .5 + j * .05, { to: 'right', dur: .55, far: 800 }); });
  D.in('profit', T(S, 'business') - .1, { from: 'right', dur: .65, far: 800 });
  D.ch('profit', 'line', [[0, 0], [T(S, 'business') + .4, 0], [T(S, 'money') + .6, 1, 'linear']]);
  // 46. "So Intel's president, Andy Grove, put a question to its chairman, Gordon Moore: if the board threw us out …"
  // Grove and Moore, named; they slide apart; a new boss in dashed pencil, with a question mark.
  const t46 = T(S, 'So', 1);
  ['logo-intel', 'chip', 'logo-nec', 'chip-nec'].forEach((id, j) => D.out(id, t46 - .3 + j * .04, { to: j % 2 ? 'right' : 'left', dur: .6, far: 900 }));
  D.out('price', t46 - .2, { to: 'left', dur: .6 }); D.out('profit', t46 - .2, { to: 'right', dur: .6, far: 800 });
  D.in('grove', T(S, 'Grove') - .7, { from: 'left', dur: .7 });
  D.ch('note-grove', 'write', [[0, 0], [T(S, 'Grove') - .1, 0], [T(S, 'question') + .2, 1, 'linear']]);
  D.in('moore', T(S, 'Moore') - .7, { from: 'right', dur: .7, far: 900 });
  D.ch('note-moore', 'write', [[0, 0], [T(S, 'Moore') - .1, 0], [T(S, 'board') + .3, 1, 'linear']]);
  const tb = T(S, 'boss');
  D.move('grove', tb - .7, .8, { x: -480 }); D.move('note-grove', tb - .7, .8, { x: -590 });
  D.move('moore', tb - .7, .8, { x: 480 }); D.move('note-moore', tb - .7, .8, { x: 380 });
  D.ch('boss', 'draw', [[0, 0], [tb - .2, 0], [T(S, 'do') + .2, 1, 'eio']]);
  D.ch('what', 'draw', [[0, 0], [T(S, 'do') - .1, 0], [T(S, 'do') + .5, 1, 'eout']]);
  // 47. "Moore's answer: get out of memory. So they did it themselves." The tag: 1985 / GET OUT OF / MEMORY. The memory
  // chip slides off Intel's card and a processor takes its place.
  D.ch('year', 'i', [[T(S, 'get') - .4, 1], [T(S, 'get') + .5, 2, 'linear']]);
  D.place('logo-intel', { x: -60, z: 280, rot: .01 }, T(S, "Moore's") - .3); D.in('logo-intel', T(S, "Moore's"), { from: 'bottom', dur: .6, far: 500 });
  D.place('chip', { x: 150, y: 1, z: 280, sc: 6, rot: 0 }, T(S, "Moore's") - .3); D.in('chip', T(S, "Moore's") + .1, { from: 'bottom', dur: .6, far: 500 });
  D.out('chip', T(S, 'So', 2) - .1, { to: 'left', dur: .7 });
  D.place('cpu', { x: 150, y: 1, z: 280 }, T(S, 'So', 2) - .3); D.in('cpu', T(S, 'So', 2) + .3, { from: 'right', dur: .7, far: 900 });
  // 48. "The companies that stayed lived through the same thing again and again. Every boom ended in a glut …" A price
  // line of booms and gluts; a red cross at each glut, and makers struck through and gone; three are left.
  const t48 = T(N, 'companies');
  ['grove', 'note-grove', 'moore', 'note-moore', 'logo-intel', 'cpu'].forEach((id, j) => D.out(id, t48 - .3 + j * .04, { to: j < 2 ? 'left' : j < 4 ? 'right' : 'bottom', dur: .6, far: 900 }));
  ['boss', 'what'].forEach(id => { D.ch(id, 'erase', [[0, 0], [t48 - .3, 0], [t48 + .2, 1, 'eio']]); D.fade(id, t48 + .25, .3, 0); });
  D.in('boom', t48 + .2, { from: 'top', dur: .7, far: 700 });
  ROWL.forEach((k, i) => D.in(`lc-${k}`, t48 + .6 + i * .07, { from: 'bottom', dur: .55, far: 500 }));
  D.ch('boom', 'line', [[0, 0], [T(N, 'again', 1) - .3, 0], [T(N, 'someone') + .4, 1, 'linear']]);
  D.ch('boom', 'cross', [[0, 0], [T(N, 'boom') + .5, 0], [T(N, 'someone') + .6, 1, 'linear']]);
  const strike = [['nec', 'boom', .6], ['hitachi', 'boom', .9], ['toshiba', 'glut', .3], ['fujitsu', 'killed', .1], ['qimonda', 'killed', .4], ['elpida', 'someone', .5]];
  strike.forEach(([k, w, dt]) => { const t = T(N, w) + dt; D.ch(`lc-${k}`, 'strike', [[0, 0], [t, 0], [t + .3, 1, 'eout']]); D.out(`lc-${k}`, t + .45, { to: 'bottom', dur: .5, far: 500 }); });
  [['samsung', -160], ['sk-hynix', 0], ['micron', 160]].forEach(([k, x]) => D.move(`lc-${k}`, T(N, 'three') - .5, .8, { x }));
  // 49. "And those three all carry the same lesson: never build too much." The paper cools; the board slides back with
  // its ovens and logos; the dashed eleventh tray is rubbed out.
  const t49 = T(N, 'those');
  D.out('boom', t49 - .1, { to: 'top', dur: .6, far: 700 });
  [['samsung', 0], ['sk-hynix', 1], ['micron', 2]].forEach(([k, j]) => D.out(`lc-${k}`, t49 + j * .05, { to: 'bottom', dur: .55, far: 500 }));
  D.fade('age', t49, 1.6, 0);
  D.shift(ON, t49 + .1, t49 + 1.6, -1300);
  D.out('year', t49, { to: 'left', dur: .6 });
  D.ch('tray11', 'erase', [[0, 0], [T(N, 'never') - .1, 0], [T(N, 'much') + .3, 1, 'eio']]); D.fade('tray11', T(N, 'much') + .35, .3, 0);
  // 50. "In 1985, memory was so cheap that it drove Intel out of the business. In 2026, it was so expensive …" Intel's
  // logo with a tag on each side: 1985, TOO CHEAP; 2026, TOO EXPENSIVE.
  const t50 = T(N, 'In', 1);
  D.place('logo-intel', { x: -520, z: 10, rot: -.02 }, t50 - .4); D.in('logo-intel', t50 - .2, { from: 'left', dur: .6 });
  D.in('cheap', T(N, 'cheap') - .6, { from: 'left', dur: .6 });
  D.in('dear', T(N, 'expensive') - .6, { from: 'left', dur: .6 });
  D.move('logo-intel', T(N, 'drove') - .1, 1.5, { x: -720 }, 'ein'); D.move('logo-intel', T(N, 'In', 2) - .2, .7, { x: -520 }, 'eout');
  D.ch('logo-intel', 'strike', [[0, 0], [T(N, 'quarter') - .2, 0], [T(N, 'quarter') + .4, 1, 'eout']]);
  D.done(.02);
  return C.seq('Chapter 7, why nobody builds more (docs/ram-story-v2.md): $20 billion and years, ASML, CXMT cut off, then the flashback: the 1103, the price war, Grove and Moore, GET OUT OF MEMORY, gluts down to three; 1985 too cheap, 2026 too expensive.');
};

// CHAPTER 8, THE CLOSE: where the memory went, the laptop bidding against a data centre, and Intel, as is tradition.
TAKES['close@desk'] = () => {
  const C = chapter('close'), { T, L } = C, D = desk(C), BX = 250, b = (x, z) => onB(BX, x, z);
  const W = 'where-it-went', A = 'as-is-tradition';
  const ON = lasting(D, BX, { ...END5, at: { ...END5.at, oven1: { x: b(OV4[0], 0).x }, oven2: { x: b(OV4[1], 0).x }, oven3: { x: b(OV4[2], 0).x }, 'logo-samsung': { x: b(OV4[0], 0).x }, 'logo-hynix': { x: b(OV4[1], 0).x }, 'logo-micron': { x: b(OV4[2], 0).x } } });
  const add = (n, shown = true) => { D.put(n, shown); ON.push(n.id); };
  for (const f of [SPEC.rack, SPEC.lineCoral, SPEC.lineCobalt, SPEC.bus2, SPEC.coins]) add({ ...f(BX), ch0: { draw: 1, fill: 1 } });
  add({ ...OVEN4(BX, true), ch0: { draw: 1 } });
  add({ id: 'logo-cxmt', type: 'logocard', about: 'The CXMT logo.', at: { ...b(330, -324), y: 3.8, rot: .02 }, params: { logo: 'cxmt-logo', w: 120, d: 44 } });
  add({ id: 'conn', type: 'chalk', about: "CXMT's oven to the trays.", at: { x: BX, z: 0 }, params: { kind: 'path', pts: [[330, BRD.z - 128], [330, BRD.z - 22]], dash: 1, lw: 1.8 }, ch0: { draw: 1 } });
  add({ id: 'cut', type: 'chalk', about: 'Cut off: a red cross.', at: { ...b(330, -75) }, params: { kind: 'cross', w: 40, h: 40, lw: 3.6, layer: 2 }, ch0: { draw: 1 } });
  D.put({ id: 'logo-intel', type: 'logocard', about: 'Intel, a quarter of it struck off.', at: { x: -520, z: 10, rot: -.02 }, params: { logo: 'intel-logo', w: 220, d: 90 }, ch0: { strike: 1 } }, true);
  D.put({ id: 'cheap', type: 'flaptag', about: '1985: too cheap.', at: { x: -560, z: -215, rot: -.02 }, params: { w: 430, h: 180, rows: [{ h: 58 }, { h: 46 }], readings: [['1985', 'TOO CHEAP']] } }, true);
  D.put({ id: 'dear', type: 'flaptag', about: '2026: too expensive.', at: { x: -560, z: 235, rot: .02 }, params: { w: 440, h: 220, rows: [{ h: 52 }, { h: 42 }, { h: 42 }], readings: [['2026', 'TOO', 'EXPENSIVE']] } }, true);
  // the question from chapter 1 again, now landing on the board
  D.put({ id: 'stream8', type: 'stream', about: "Chapter 1's stream of chips, seen at last: landing in the AI rack.", at: { x: 0, z: 0 }, params: { pts: [[-990, -330], [-640, -250], [-300, -160], [40, -60], [BX + RACK_X - 70, BRD.z + 120], [BX + RACK_X, BRD.z + 186]], gap: 44, size: 24, y: 7 } }, true);
  D.put({ id: 'ask', type: 'note', about: "Chapter 1's question mark.", at: { x: -660, z: -330 }, params: { lines: ['?'], px: 84 } }, true);
  // the board running: packets along the rack's lines, few to everyone else; two trays out of the ovens to the rack
  add({ id: 'run-cobalt', type: 'chalk', about: 'Memory running to the rack.', at: { x: BX, z: 0 }, params: { kind: 'flow', packets: 1, pts: SPEC.lineCobalt(0).params.pts, step: 20, lw: 7 } });
  add({ id: 'run-coral', type: 'chalk', about: 'HBM running to the rack.', at: { x: BX, z: 0 }, params: { kind: 'flow', packets: 1, pts: SPEC.lineCoral(0).params.pts, step: 22, lw: 3 } });
  add({ id: 'run-thin', type: 'chalk', about: 'A little to everyone else.', at: { x: BX, z: 0 }, params: { kind: 'flow', packets: 1, pts: [[-351, BRD.z + 74], [-351, BRD.z + 94], [CROWD[0], BRD.z + 94], [CROWD[0], BRD.z + 200]], step: 60, lw: 1.5 } });
  [['k1', 0], ['k2', 1]].forEach(([id, i]) => add({ id, type: 'chalk', about: 'A tray, out of the ovens to the rack.', at: { ...b(OV4[i], OVENS3.z - BRD.z + 10), sc: .5 }, params: { kind: 'tray', w: ROW.w, h: ROW.h, layer: 1 } }));
  D.put(SPEC.kit({ x: -480, y: 0, z: -80, sc: 3.0, rot: -.08 }));
  D.put({ id: 'bid-kit', type: 'flaptag', about: "Your laptop's bid.", at: { x: -470, z: 205, rot: .02 }, params: { w: 330, h: 170, rows: [{ h: 40 }, { h: 64 }], readings: [['BID', '$450'], ['BID', '$490'], ['BID', '$530']] } });
  add({ id: 'bid-rack', type: 'flaptag', about: "The data centre's bid.", at: { ...b(345, 112), y: 4.4, rot: -.02 }, params: { w: 230, h: 130, rows: [{ h: 32 }, { h: 54 }], readings: [['BID', '$480'], ['BID', '$520'], ['BID', '$570']] } }, false);
  D.put({ id: 'logo-intel2', type: 'logocard', about: 'Intel.', at: { x: -150, z: 0, rot: -.02 }, params: { logo: 'intel-logo', w: 240, d: 100 } });
  D.put({ id: 'chip', type: 'chip1103', about: "Intel's 1103 comes back, as is tradition.", at: { x: 190, y: 0, z: 10, sc: 12 }, params: { logo: 'intel-1968-logo', text: '1103' } });

  // 51. "So where did all the memory go? Nowhere." The logo and tags leave; chapter 1's dotted line returns at the edge
  // and lands on the board; its question mark goes.
  ['logo-intel', 'cheap', 'dear'].forEach((id, j) => D.out(id, .1 + j * .05, { to: 'left', dur: .6 }));
  D.ch('ask', 'write', [[0, 0], [.2, 0], [.7, 1, 'linear']]);
  D.ch('stream8', 'on', [[0, 0], [.2, 0], [T(W, 'Nowhere') + .2, 1, 'linear']]);
  D.ch('stream8', 'go', [[0, 0], [L, +(L * GO * 1.3).toFixed(2), 'linear']]);
  D.fade('ask', T(W, 'Nowhere'), .4, 0);
  // 52. "The ovens are baking more than ever. The trays just stopped going where they used to." The board runs: trays
  // out of the ovens to the rack, packets streaming along the rack's lines, few to everyone else.
  const t52 = T(W, 'ovens');
  D.fade('stream8', T(W, 'used') - .2, .8, 0);
  [['k1', 0], ['k2', 1]].forEach(([id, i]) => { D.ch(id, 'draw', [[0, 0], [t52 - .2 + i * .5, 0], [t52 + .2 + i * .5, 1]]); D.ch(id, 'fill', [[0, 0], [t52 + i * .5, 0], [t52 + .6 + i * .5, 1]]); D.move(id, t52 + .5 + i * .5, 1.1, { ...b(...(i ? [270, 295] : [300, 160])), sc: .5 }); });
  for (const [id, n] of [['run-cobalt', 70], ['run-coral', 60], ['run-thin', 5]]) D.ch(id, 'v1', [[0, 0], [t52, 0], [L, n, 'linear']]);
  // 53. "And until new ovens open, your next laptop is bidding against a data centre." The kit in 3D beside the board,
  // a bid each; every time the kit's goes up, the rack's goes higher.
  const t53 = T(W, 'And');
  D.in('kit', t53 + .1, { from: 'left', dur: .7 });
  D.ch('kit', 'lift', [[0, 0], [t53 + .5, 0], [t53 + 1.3, 1, 'eio']]); D.sway('kit', t53 + .5, T(A, 'There') + .3, .02, 10);
  D.in('bid-kit', t53 + .4, { from: 'left', dur: .6 }); D.in('bid-rack', t53 + .8, { from: 'right', dur: .6, far: 600 });
  const tb = T(W, 'bidding');
  D.ch('bid-kit', 'i', [[0, 0], [tb - .2, 0], [tb + .3, 1, 'linear'], [tb + .9, 1], [tb + 1.4, 2, 'linear']]);
  D.ch('bid-rack', 'i', [[0, 0], [tb + .3, 0], [tb + .8, 1, 'linear'], [tb + 1.4, 1], [tb + 1.9, 2, 'linear']]);
  // 54. "There was one more idea on that same podcast … Intel could get back into the memory game." The kit settles and
  // goes; the board slides aside; Intel's logo; the 1103 slides back across the desk toward it.
  const t54 = T(A, 'There');
  D.ch('kit', 'lift', [[t54, 1], [t54 + .7, 0, 'eio']]); D.out('kit', t54 + .6, { to: 'left', dur: .7 });
  D.out('bid-kit', t54 + .2, { to: 'left', dur: .6 });
  D.shift(ON, t54 + .5, t54 + 2.1, 1300);
  D.in('logo-intel2', t54 + 1.5, { from: 'left', dur: .7 });
  D.in('chip', T(A, 'could', 1) - .2, { from: 'left', dur: 1.6, far: 1100, turn: .1 });
  // 55. "As is tradition." It reaches the logo and lifts into 3D, turning slowly.
  D.ch('chip', 'lift', [[0, 0], [T(A, 'As') - .1, 0], [T(A, 'tradition') + .7, 1, 'eio']]);
  D.ch('chip', 'spin', [[0, 0], [T(A, 'As'), 0], [L, .12, 'linear']]);
  D.done(.02);
  return C.seq('Chapter 8, the close (docs/ram-story-v2.md): the question lands on the board, the board running to the rack, the laptop bidding against a data centre, and the 1103 back on Intel.');
};

// (review 1) a bench for the new parts, one at a time, before the chapters use them
TAKES['lab@review1'] = () => {
  const C = chapter('price'), D = desk(C, { cam0: { x: 0, z: 0 } });
  const win = (id, t0, t1) => { D.key(id, 'at.a', 0, 0); D.key(id, 'at.a', t0, 0); D.key(id, 'at.a', t0 + .01, 1); D.key(id, 'at.a', t1, 1); D.key(id, 'at.a', t1 + .01, 0); };
  // 0–4: the motherboard, the camera low
  D.put({ id: 'mobo', type: 'mobo', about: 'The motherboard.', at: { x: 0, z: 0, sc: 2.4 } }, true); win('mobo', 0, 4);
  D.ch('mobo', 'seat', [[0, 0], [.8, 0], [2.2, 1, 'eio']]); D.ch('mobo', 'latch', [[0, 0], [2.1, 0], [2.5, 1, 'eout']]);
  D.cam(0, .01, { x: 40, z: 120, pitch: 38, yaw: -14, dist: 1100, lens: 28 });
  D.cam(4, .01, { x: 0, z: 0, pitch: 90, yaw: 0, dist: FR.dist, lens: FR.lens });
  // 4–8: the wafer flat and large, the record beside it, the magnifier
  D.put({ id: 'wafer', type: 'wafer', about: 'The wafer, flat.', at: { x: -330, z: 0, sc: 2.3 }, params: { float: 6, tilt: 0 } }, true); win('wafer', 4, 8);
  D.ch('wafer', 'lift', [[0, 1]]); D.ch('wafer', 'spin', [[4, 0], [8, .05, 'linear']]);
  D.put({ id: 'vinyl', type: 'vinyl', about: 'The record.', at: { x: 390, z: 0, sc: 2.3 } }, true); win('vinyl', 4, 6);
  D.put({ id: 'loupe', type: 'loupe', about: 'The magnifier.', at: { x: 330, z: -40 }, params: { r: 230, from: [-560, 60], label: 'ONE CHIP OF ABOUT 1,000' } }, true); win('loupe', 6, 8);
  D.ch('loupe', 'open', [[6, 0], [7, 1, 'eio']]); D.ch('loupe', 'cells', [[6.6, 0], [7.8, 1, 'linear']]);
  // 8–12: the share card
  D.put({ id: 'share', type: 'sharecard', about: 'The share card.', at: { x: 0, z: 0, rot: .01 } }, true); win('share', 8, 12);
  D.ch('share', 'fill', [[8.3, 0], [9.5, 9, 'eio']]); D.ch('share', 'a', [[9.6, 0], [10, 1]]); D.ch('share', 'b', [[10.2, 0], [10.6, 1]]); D.ch('share', 'c', [[10.8, 0], [11.2, 1]]); D.ch('share', 'rest', [[11.2, 0], [11.5, 1]]);
  // 12–20: the dark sheet and the AI scene
  D.put({ id: 'bp', type: 'blueprint', about: 'The dark sheet.', at: { x: 0, z: 0 } }, true); win('bp', 12, 30);
  D.put({ id: 'ai', type: 'aiscene', about: 'The AI scene.', at: { x: 0, z: 0 } }, true); win('ai', 12, 20);
  D.ch('ai', 'net', [[12, 0], [12.8, 1]]); D.ch('ai', 'cards', [[13, 0], [13.8, 1, 'eio']]); D.ch('ai', 'label', [[13.6, 0], [14, 1]]); D.ch('ai', 'chat', [[14, 0], [14.5, 1]]); D.ch('ai', 'gpu', [[14.3, 0], [14.8, 1]]);
  D.ch('ai', 'scan', [[14.8, 0], [16.2, 1, 'linear'], [17, 2, 'linear']]); D.ch('ai', 'instant', [[16.2, 0], [16.6, 1]]); D.ch('ai', 'wait', [[16.8, 0], [17.2, 1]]);
  D.ch('ai', 'neck', [[17.3, 0], [17.9, 1, 'eio']]); D.ch('ai', 'flow', [[17.3, 0], [20, 6, 'linear']]); D.ch('ai', 'pcb', [[18.3, 0], [19.1, 1, 'eio']]); D.ch('ai', 'miles', [[19.3, 0], [19.9, 1]]);
  // 20–30: the x-ray, the camera tilted
  D.put({ id: 'xr', type: 'xray', about: 'HBM in x-ray.', at: { x: 0, y: 6.6, z: 0 } }, true); win('xr', 20, 30);
  D.ch('xr', 'on', [[20, 0], [20.6, 1]]); D.ch('xr', 'near', [[20.8, 0], [21.6, 1, 'eio']]); D.ch('xr', 'up', [[21.8, 0], [22.6, 1, 'eio']]); D.ch('xr', 'box', [[22.8, 0], [23.2, 1]]);
  D.ch('xr', 'xr', [[23.2, 0], [23.6, 1]]); D.ch('xr', 'layers', [[0, 12], [23.2, 12], [23.6, 0, 'ein'], [25, 0], [26.4, 12, 'linear']]); D.ch('xr', 'demo', [[23.6, 0], [24, 1]]); D.ch('xr', 'thin', [[24.2, 0], [24.8, 1, 'eio']]);
  D.ch('xr', 'wires', [[26.5, 0], [27.3, 1, 'eio']]); D.ch('xr', 'hbm', [[27.4, 0], [27.8, 1]]); D.ch('xr', 'eight', [[28, 0], [28.4, 1]]); D.ch('xr', 'lap', [[28.5, 0], [29, 1]]); D.ch('xr', 'fold', [[29.1, 0], [29.6, 1]]); D.ch('xr', 'rack', [[29.6, 0], [29.99, 1]]);
  D.cam(20, .01, { x: 0, y: 40, z: 40, pitch: 48, yaw: -16, dist: 1700, lens: 24 });
  D.cam(23, .4, { x: 300, y: 50, z: 110, pitch: 40, yaw: -10, dist: 950, lens: 24 });
  D.cam(27.9, .4, { x: 0, y: 40, z: -120, pitch: 48, yaw: -12, dist: 1900, lens: 24 });
  D.cam(29.6, .3, { x: 0, y: 320, z: -40, pitch: 28, yaw: -8, dist: 2300, lens: 24 });
  // 30–33: chalk on a board: round trays, the oven with shelves, the gantry, the world, the AI customer, ink and fire
  D.put({ id: 'board', type: 'board', about: 'The board.', at: { x: 120, z: 20 }, params: { w: 960, d: 660 } }, true); win('board', 30, 33);
  const chalk = (id, at, params, ch) => { D.put({ id, type: 'chalk', about: id, at, params }, true); win(id, 30, 33); for (const [c, v] of Object.entries(ch)) D.ch(id, c, [[0, v]]); };
  chalk('ovenS', { x: -180, z: -150 }, { kind: 'oven', w: 300, h: 210, slots: 3 }, { draw: 1, hot: 1 });
  [0, 1, 2].forEach(i => chalk(`tw${i}`, { x: -266 + i * 86, z: -138 }, { kind: 'tray', w: 72, h: 72, layer: 1 }, { draw: 1, fill: i / 2 }));
  chalk('fab', { x: 300, z: -60 }, { kind: 'fab', w: 360, h: 420 }, { draw: 1, fill: .55, v1: 3.4 });
  chalk('world', { x: -200, z: 180 }, { kind: 'world', w: 420, h: 152 }, { draw: 1 });
  chalk('aib', { x: 60, z: 200 }, { kind: 'ai', w: 90, h: 120 }, { draw: 1 });
  chalk('fac', { x: -650, z: -120 }, { kind: 'factory', w: 260, h: 190, col: 'ink' }, { draw: 1, v1: 1 });
  chalk('fire', { x: -680, z: -235 }, { kind: 'flames', w: 200, h: 90 }, { draw: 1 });
  chalk('mine', { x: -650, z: 200 }, { kind: 'mine', w: 240, h: 170, col: 'pencil' }, { draw: 1, v1: 1 });
  D.cam(30, .01, { x: 0, z: 0, pitch: 90, yaw: 0, dist: FR.dist, lens: FR.lens });
  D.done();
  return C.seq('Review 1 bench: every new part once.');
};

// ── the commands ──
function look() {
  const src = readFileSync(path.join(MY, 'look/patch.src.js'), 'utf8');
  writeFileSync(path.join(MY, 'look/patch.json'), `${JSON.stringify({ code: src }, null, 1)}\n`);
  console.log(`look/patch.json from look/patch.src.js (${src.length} chars)`);
}
function write(keys) {
  for (const k of keys) if (!k.startsWith('lab@')) guardGenerated(DIR, BOARD, k, !!process.env.FORCE);
  const LOOK = { library: 'cream-studio', version: 'v1', dim: '3d', system: { id: 'studio', theme: 'ram', fonts: ['hand'] } };
  const motion = readGraph(DIR, BOARD) ?? { version: 1, look: LOOK, components: {}, sequences: {}, play: {} };
  motion.look = LOOK;
  if (!motion.lookPatch && existsSync(path.join(MY, 'look/patch.src.js'))) motion.lookPatch = { code: readFileSync(path.join(MY, 'look/patch.src.js'), 'utf8') };
  for (const [type, def] of Object.entries(TYPES)) if (existsSync(path.join(MY, 'parts', type, `${type}.js`))) {
    const was = motion.components?.[type] ?? {};
    motion.components = motion.components ?? {};
    motion.components[type] = { ...def, ...was, about: def.about, params: { ...def.params, ...was.params }, channels: { ...def.channels, ...was.channels }, code: { file: `parts/${type}/${type}.js` }, made: { by: 'hand', at: was.made?.at ?? Date.now() } };
  }
  for (const key of keys) {
    const seq = TAKES[key]();
    motion.sequences = motion.sequences ?? {};
    motion.sequences[key] = seq;
    if (!key.startsWith('lab@')) motion.play = { ...motion.play, ...Object.fromEntries((seq.span ?? [seq.scene]).map(sc => [sc, key])) };
    console.log(`${key}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s`);
  }
  writeGraph(DIR, BOARD, motion);
  for (const k of keys) if (!k.startsWith('lab@')) wroteGenerated(DIR, BOARD, k, SCRIPT);
}
async function frames(key, times) {
  const r = await fetch(`${API}/api/storyboards/${BOARD}/motion/${encodeURIComponent(key)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times, width: Number(process.env.WIDTH ?? 1280) }) });
  const j = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 900));
  mkdirSync(OUT, { recursive: true });
  if (j.warnings?.length) console.log('warnings:', JSON.stringify(j.warnings).slice(0, 900));
  for (const f of j.frames) {
    const file = path.join(OUT, `${key.replace(/[@/]/g, '_')}-${f.t.toFixed(2).padStart(6, '0')}.jpg`);
    if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
    console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
  }
}
function words(scene) {
  const d = doc(), s = d.scenes.find(x => x.id === scene), C = chapter(s.chapter), W = voiceWords()[scene];
  console.log(`${scene} (chapter ${s.chapter}, ${C.sceneAt(scene).join(' → ')} s into it, chapter ${C.L} s)`);
  console.log(W.map(w => `${(w.t - C.scenes[0].start).toFixed(2)} ${w.said}`).join(' · '));
}
export { TAKES, chapter };

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'look') look();
  else if (cmd === 'write') write(args.length ? args : Object.keys(TAKES).filter(k => !k.startsWith('lab@')));
  else if (cmd === 'frames') { const [key, ...ts] = args; await frames(key, ts.length ? ts.map(Number) : [1, 4, 8, 12, 18]); }
  else if (cmd === 'words') words(args[0]);
  else console.log('node scripts/ram2-takes.mjs look · write [take…] · frames <take> [t…] · words <scene>');
}
