#!/usr/bin/env node
// Every Type of Computer Memory Explained: takes written by hand in the Cream Studio look (library/looks3d/cream-studio).
// The board's parts are code in its store (storyboards/motion/<board>/parts/<type>/<type>.js); their descriptions are
// here, and the board's own kit (scripts/memory-kit.js) is written as its look patch, so every part shares it.
// A chapter is a shot with no cuts in the store's sense (a span of its scenes): its clips land on the voice's words.
//
//   node scripts/memory-takes.mjs write [take…]          write the takes into the motion graph and play them
//   node scripts/memory-takes.mjs frames <take> [t…]      draw a take at moments (seconds into it) → renders/memory/frames
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const BOARD = 'every-type-of-computer-memory-explained';
const API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'renders/memory/frames');
const LOOK = { library: 'cream-studio', version: 'v1', dim: '3d' };

const num = (d, about) => ({ kind: 'number', default: d, about });
export const TYPES = {
  'hard-disk': {
    about: 'A 3.5-inch hard disk (147 × 101.6 mm, 17.5 high) with its lid able to lift off and lie beside it: cast charcoal case, mirror platter with its written band, clamp and six screws, an arm with a slider at its tip, the coral voice coil between steel magnets, the parking ramp, flex cable, connector and air filter. Its moving parts are named (lid, platter, arm) for the Blender round trip; params.model swaps in the polished GLB.',
    size: [147, 102],
    params: { model: { kind: 'text', default: '', about: 'a GLB of the drive polished in Blender ("/scenes/models/<name>.glb"); empty: the code-built drive' } },
    channels: {
      spin: num(0, 'the platter\'s turn, in whole turns (drive it on: about 1–2 turns a second reads as spinning)'),
      arm: num(1, '0 parked on the ramp at the platter\'s edge, 1 the head over the written band'),
      lid: num(0, '0 on the drive, 1 lifted off and lying on the paper beside it (toward -z), 2 gone'),
      pale: num(0, '1 an unlit pale model, 0 in its colours'),
    },
  },
  'clock-card': {
    about: 'The clock (the reference cards): one white sheet, 110 × 62 mm, bent back at the bottom into its own foot and leaning back a little; two flap tiles raised on its face (number, unit), each split across its middle with a hinge clip at each side, the reading in big dark extra-condensed capitals; the real time small at the bottom right (a name, when given, small at the bottom left).',
    size: [110, 30],
    params: { times: { kind: 'list', default: [['1', 'SECOND', '0.3 ns']], about: 'its readings: [number, unit, real time] each' }, name: { kind: 'text', default: '', about: 'heads the card in small capitals (a memory\'s time tag: RAM)' } },
    channels: { i: num(0, 'which reading (an index into times); between two whole values the tiles flap over to the next') },
  },
  cpu: {
    about: 'The processor (the reference picture, 120 mm square): a satin charcoal tray notched at its sides holding a cobalt circuit board with fine traces; gold contact fingers in groups along each edge, each wired in by a gold trace; four raised cobalt cores on dark pads round a small black chip; small black parts and passives. A glowing coral pulse crosses the cores once per beat.',
    size: [120, 120], params: {},
    channels: { beat: num(0, 'pulses so far: the fraction is where this one is (it crosses in the first 42% of a beat, then is gone); drive it fast for a flicker, one a second to tick'), pale: num(0, '1 an unlit pale model, 0 in its colours') },
  },
  'cache-chip': {
    about: 'The cache as a shape on the road: a chip package (100 mm) with three dies of static memory stacked in steps (L3, L2, L1), cobalt arrays of identical cells on dark silicon, gold pads round each step.',
    size: [100, 100], params: {}, channels: { pale: num(0, '1 an unlit pale model, 0 in its colours') },
  },
  'ram-pair': {
    about: 'Two DDR5 RAM sticks (cobalt boards, eight black chips a side) standing in black slots with white latches on a piece of charcoal motherboard (160 × 76 mm).',
    size: [160, 76], params: {}, channels: { pale: num(0, '1 an unlit pale model, 0 in its colours') },
  },
  'gpu-card': {
    about: 'A bare graphics card (a model, 176 × 96 mm): charcoal board, the processor in the middle with eight black memory chips round it (VRAM), power stages, gold contacts and a brushed steel bracket with ports.',
    size: [176, 96], params: {}, channels: { pale: num(0, '1 an unlit pale model, 0 in its colours') },
  },
  'hbm-package': {
    about: 'High-bandwidth memory (a model of one package, 120 × 96 mm): charcoal substrate, silver interposer, the processor die and four towers of eight thin cobalt memory dies beside it.',
    size: [120, 96], params: {}, channels: { pale: num(0, '1 an unlit pale model, 0 in its colours') },
  },
  'glass-pane': {
    about: 'An empty place: a pane of clear glass (130 × 96 mm, polished edges) standing in a slim brushed aluminium foot, nothing behind it.',
    size: [144, 16], params: { yaw: num(40, 'the way it faces, degrees') }, channels: {},
  },
  'bios-chip': {
    about: 'Firmware as a shape on the road: a piece of charcoal motherboard (104 × 80 mm) with its eight-legged firmware chip (four times real size) under a white BIOS sticker, and the coin battery in its holder.',
    size: [104, 80], params: {}, channels: { pale: num(0, '1 an unlit pale model, 0 in its colours') },
  },
  'm2-ssd': {
    about: 'An M.2 SSD lying flat (80 × 22 mm drawn 1.5×): cobalt board, controller and cache chip by the gold contacts, two flash packages, tiny parts, the screw notch.',
    size: [120, 33], params: {}, channels: { pale: num(0, '1 an unlit pale model, 0 in its colours') },
  },
  'tape-cart': {
    about: 'A tape cartridge lying flat (102 × 105 × 21.5 mm, the LTO shape): charcoal shell of two halves, a corner cut for the leader-pin door, a cobalt write-protect tab, a grip and a white barcode label on its front edge.',
    size: [102, 105], params: {}, channels: { pale: num(0, '1 an unlit pale model, 0 in its colours') },
  },
  road: {
    about: 'The road the memories stand on (the creator\'s road picture): one long white board, 6 mm thick, from the processor at the origin away along -z, a technical drawing printed faint on it (long lines, a jogging line, a dashed line, each place\'s tick, number and dimension); laid as one tile per place with no seam. It lifts into the memory ladder: each tile a step, the near end highest.',
    size: [240, 2400],
    params: { n: num(10, 'how many places'), step: num(240, 'each place\'s length, mm'), width: num(240, 'mm'), lead: num(120, 'how far the first tile reaches toward the camera from the first place, mm'), riser: num(52, 'one step\'s height on the ladder, mm (the first place stands n - 1 of them high)') },
    channels: { slots: num(10, 'tiles shown (between whole values the next grows out)'), rise: num(0, '0 the flat road, 1 the ladder (the steps go up one after another from the near end; liftOf in its code is a place\'s height)') },
  },
  byte: {
    about: 'One byte on the move: a coral cube (14 mm, rounded) like coloured resin, light through it and a glow of its own that blooms a little.',
    size: [14, 14], params: {}, channels: {},
  },
  'time-strip': {
    about: 'One moment of a processor\'s life (the reference picture\'s bar): a long white bar lying on the paper (300 × 12 mm, a pill 7 high) with a coral sliver at its start; printed on the paper under it, WORK under the sliver and a long bracket with WAIT along the rest.',
    size: [300, 24], params: {},
    channels: { work: num(1, 'the coral sliver filled, 0 → 1 (WORK with it)'), wait: num(1, 'the WAIT bracket drawn out, 0 → 1') },
  },
  'big-number': {
    about: 'A very large number in thin, wide-set capitals (the reference pictures\' titles), standing upright on the paper turned to the camera, or lying printed in it.',
    size: [1200, 300], params: { text: { kind: 'text', default: '' }, size: num(260, 'its capitals\' height, mm'), yaw: num(40, 'the way it faces, degrees (the camera\'s yaw)'), col: { kind: 'text', default: '', about: 'its ink (a thin dark ink by default)' }, flat: { kind: 'boolean', default: false, about: 'lying printed in the paper instead of standing' } },
    channels: {},
  },
  label: {
    about: 'A small white label card standing in the world, a thin dark rule round it, its name in condensed capitals and an optional second line in coral or cobalt; faces the camera\'s yaw; a thin ink leader from its foot to the point it names, ending in a coral dot.',
    size: [40, 10],
    params: {
      text: { kind: 'text', default: '' }, sub: { kind: 'text', default: '', about: 'the second, smaller line' },
      col: { kind: 'text', default: '', about: "the second line's colour: '' coral, 'blue' cobalt" },
      size: { kind: 'number', default: 4.6, about: 'its capitals\' height, mm' }, yaw: { kind: 'number', default: 38, about: 'the way it faces, degrees (the camera\'s yaw)' },
      to: { kind: 'list', default: [], about: 'the point it names, [x, y, z] mm from its place' },
    },
    channels: { on: num(1, 'drawn in, 0 → 1') },
  },
};

// ── helpers a take is written with ──
function kit(scene, length) {
  const instances = [], clips = [];
  let n = 0;
  const id = (t, c) => `${t}-${c}-${++n}`;
  return {
    instances, clips, length,
    node: (o) => { instances.push({ ch: {}, ...o, at: { x: 0, y: 0, z: 0, ...o.at } }); },
    drive: (target, channel, t, from, to, length = .6, ease = 'eio') => clips.push({ id: id(target, channel), target, verb: 'drive', channel, from, to, start: { at: +t.toFixed(3) }, length: +length.toFixed(3), ease, by: 'hand', moment: `at-${t.toFixed(2)}` }),
    keys: (target, channel, t, length, keys) => clips.push({ id: id(target, channel), target, verb: 'keys', channel, keys, start: { at: +t.toFixed(3) }, length: +length.toFixed(3), by: 'hand', moment: `at-${t.toFixed(2)}` }),
    seq: (notes) => ({ scene, length, dim: '3d', transition: { kind: 'cut', length: 0 }, instances, clips, made: { by: 'hand', at: Date.now(), notes } }),
  };
}
const O = (t, yaw, pitch, dist, lens = 24) => [...t, yaw, pitch, dist, lens];
/** The model polished in Blender for a type, when there is one (blender/models/<name>/latest.json; MODELS=0 draws the code-built one). */
const model = (name) => { const f = path.join(ROOT, 'blender/models', name, 'latest.json'); return process.env.MODELS !== '0' && existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).glb : ''; };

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
/** A chapter as one shot: its scenes, the words, and cues on them. cue(scene, word, nth?, plus?) → {start (a word ref), t}. */
function chapterKit(chapter) {
  const d = doc(), scenes = d.scenes.filter(s => s.chapter === chapter), W = voiceWords(), t0 = scenes[0].start;
  const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9%×]+/g, '');
  const cue = (scene, text, nth = 0, plus = 0) => {
    const list = W[scene], want = norm(text); let seen = 0;
    const w = list.find(x => norm(x.said) === want && seen++ === nth);
    if (!w) throw new Error(`"${text}" is not spoken in ${scene}: ${list.map(x => x.said).join(' ')}`);
    const t = w.t - t0 + plus;
    return { start: { part: w.part, scene, word: w.word, said: w.said, lead: -plus, by: 'hand', at: +t.toFixed(3) }, t, moment: `${scene}/${w.part}/${w.word}` };
  };
  const sceneAt = (id) => { const s = d.scenes.find(x => x.id === id); return [s.start - t0, s.end - t0]; };
  return { scenes, t0, length: +(scenes.at(-1).end - t0).toFixed(3), cue, sceneAt };
}

// ── the takes ──
const TAKES = {
  // SC28 · A machine that remembers (19.85 s): the lid lifts off, the platter spins up, the arm leaves its ramp, the camera
  // closes on the head flying over the written band.
  'hdd-machine@draft': () => {
    const k = kit('hdd-machine', 19.85), HEAD = [-5.4, 11, 30.7], DISK = [-21, 10, 0];
    k.node({ id: 'camera', type: 'camera', about: 'One camera through the scene.', params: { orbit: O([22, 8, 0], 36, 34, 640) } });
    k.node({ id: 'disk', type: 'hard-disk', about: 'The hard disk.', params: { model: model('hard-disk') }, ch: { arm: 0 } });
    k.node({ id: 'clock', type: 'clock-card', about: 'The clock: a hard disk is a year away.', at: { x: 146, z: 24, rot: 38 * Math.PI / 180 }, params: { times: [['1', 'YEAR', '10 ms']] } });
    k.node({ id: 'l-platter', type: 'label', about: 'The platter.', at: { x: -78, y: 40, z: -52 }, params: { text: 'PLATTER', sub: '7,200 TURNS A MINUTE', col: 'blue', to: [DISK[0] - 26 + 78, 11 - 40, DISK[2] - 22 + 52] }, ch: { on: 0 } });
    k.node({ id: 'l-edge', type: 'label', about: 'The platter\'s edge.', at: { x: -92, y: 26, z: 34 }, params: { text: 'ITS EDGE', sub: '120 KM/H', to: [DISK[0] - 30 + 92, 11 - 26, DISK[2] + 36 - 34] }, ch: { on: 0 } });
    k.node({ id: 'l-head', type: 'label', about: 'The head.', at: { x: HEAD[0] + 9, y: HEAD[1] + 9, z: HEAD[2] - 12 }, params: { text: 'HEAD', sub: '5 NM ABOVE THE DISK', size: 1.6, yaw: 24, to: [-9, -8, 12] }, ch: { on: 0 } });
    // the lid lifts off on "The hard disk."
    k.drive('disk', 'lid', .25, 0, 1, 1.6);
    // the platter spins up from rest (accelerating) to a steady 1.5 turns a second, and keeps turning to the end
    const s0 = 2.4, up = 2.6, rate = 1.5, end = k.length - s0, spinKeys = [];
    for (let t = 0; t <= end + 1e-6; t += .25) { const v = t < up ? rate * t * t / (2 * up) : rate * up / 2 + rate * (t - up); spinKeys.push([+(t / end).toFixed(4), +v.toFixed(4)]); }
    k.keys('disk', 'spin', s0, end, spinKeys.map(([a, v]) => [a, v, 'linear']));
    k.drive('l-platter', 'on', 3.0, 0, 1, .7);
    // the arm leaves its ramp and swings over the band
    k.drive('disk', 'arm', 5.2, 0, 1, 1.1);
    k.drive('l-edge', 'on', 7.4, 0, 1, .7);
    // close on the head: the far labels go, the camera comes down to the tip of the arm
    k.drive('l-platter', 'on', 9.9, 1, 0, .5); k.drive('l-edge', 'on', 9.9, 1, 0, .5);
    k.keys('camera', 'orbit', 0, k.length, [
      [0, O([22, 8, 0], 36, 34, 640)], [.12, O([18, 8, 0], 38, 36, 600), 'eio'], [.5, O([4, 8, 4], 42, 33, 520), 'eio'],
      [.62, O([HEAD[0] + 4, HEAD[1], HEAD[2] - 4], 30, 24, 150, 22), 'eio'], [1, O([HEAD[0] + 4, HEAD[1], HEAD[2] - 4], 24, 20, 128, 22), 'eio'],
    ]);
    k.drive('l-head', 'on', 11.2, 0, 1, .7);
    return k.seq('SC28 drawn by hand (scripts/memory-takes.mjs) as the first slice of the WebGL → Blender → WebGL → Blender loop.');
  },

  // Chapter 1 · The wait (the-clock, the-gap, the-wait: 37 s on the voice) as one shot, staged on the creator's reference
  // pictures. The road (the road picture): a long white board from the processor away along -z, a place every 190 mm,
  // the clock cards standing on the paper at its right. The-clock: low and close on the processor, the clock card at its
  // right, the road soft behind; the pulse slows to one a second and the card flips to 1 SECOND. The-gap: the camera
  // rises over the road as the byte runs up it to RAM, the SSD and the hard disk, each card arriving with its time;
  // 33,000,000× thin in the paper beside the road in the pause. The-wait (after a cut): the processor seen from the
  // road's far end, the strip of its life (WORK a sliver, WAIT the rest); then the road lifts into the ladder (the ladder
  // picture): ten steps falling away from the processor, each with its memory and its card (the glass place empty),
  // each memory taking its colours as its step arrives, the camera pulling back until the whole ladder fits.
  'the-clock@ch': () => {
    const C = chapterKit('hook'), L = C.length, k = kit('the-clock', L), cue = C.cue;
    const SP = 190, N = 10, RISER = 56, STAGGER = .08, WIDTH = 290, TOP = 6, Z = (i) => -i * SP, deg = (a) => a * Math.PI / 180;
    const CUT = C.sceneAt('the-wait')[0];
    const eio = (x) => { const e = Math.max(0, Math.min(1, x)); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; };
    // the road's own liftOf (parts/road/road.js): how high place i stands at rise r
    const lift = (r, i) => { const s = Math.max(0, Math.min(1, r * (1 + STAGGER * (N - 1)) - STAGGER * i)); return RISER * (N - 1 - i) * eio(s); };
    let n = 0;
    const mom = (c) => typeof c === 'number' ? { start: { at: +c.toFixed(3) }, moment: `at-${c.toFixed(2)}` } : c;
    /** A channel driven at a cue (a word: cue(…)) or a moment in seconds. */
    const drv = (target, channel, c, from, to, length = .6, ease = 'eio') => { const s = mom(c); k.clips.push({ id: `${target}-${channel.replace(/\W/g, '')}-d${++n}`, target, verb: 'drive', channel, from, to, start: s.start, length: +length.toFixed(3), ease, by: 'hand', moment: s.moment }); };
    /** A property keyed through the whole shot at moments in seconds: [[t, value, ease into it?], …]; all share moment at-0. */
    const track = (target, channel, pts) => {
      if (pts[0][0] > 0) pts = [[0, pts[0][1]], ...pts];
      let last = 0;
      const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
      k.clips.push({ id: `${target}-${channel.replace(/\W/g, '')}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
    };
    const T = (scene, word, nth = 0) => cue(scene, word, nth).t;
    const tSlow = T('the-clock', 'slow'), tSec = T('the-clock', 'second'), tOn = T('the-gap', 'On'), tMemory = T('the-gap', 'memory'), tMinutes = T('the-gap', 'minutes');
    const tSSD = T('the-gap', 'SSD'), tDays = T('the-gap', 'days'), tHard = T('the-gap', 'hard'), tYear = T('the-gap', 'year');
    const tAnd = T('the-wait', 'And'), tTen = T('the-wait', 'ten'), tBargain = T('the-wait', 'bargain'), tHeres = T('the-wait', "Here's");

    // ── the world ──
    // after the cut every memory has its place on the ladder (the index), its card at the back of its step
    const ALL = ['core', 'cache', 'ram', 'vram', 'hbm', 'glass', 'firmware', 'ssd', 'disk', 'tape'], at = (id) => ALL.indexOf(id);
    // the gap: RAM, the SSD and the hard disk spread up the road (z, mm), each card on the paper at the road's right,
    // nearer the camera than the road (the camera stands on that side, the road going away to the upper right)
    const G = { ram: -270, ssd: -540, disk: -840 }, GX = 192, GDZ = 26;
    const GAP_YAW = deg(16), LAD_YAW = deg(130), DEV_X = 32, DEV_DZ = -12, CARD_X = -92, CARD_DZ = 50, DEV_SC = 1.35;
    const CG = O([78, 16, -34], 16, 20, 480, 30);
    k.node({ id: 'camera', type: 'camera', about: 'One camera through the chapter.', params: { orbit: CG } });
    k.node({ id: 'road', type: 'road', about: 'The road of memories, the processor at its near end; it lifts into the memory ladder.', params: { n: N, step: SP, width: WIDTH, lead: 110, riser: RISER } });
    k.node({ id: 'core', type: 'cpu', about: 'The processor, its coral pulse one step of work.', at: { y: TOP } });
    k.node({ id: 'clock', type: 'clock-card', about: 'The clock: one step of the processor is one second on it.', at: { x: 178, z: 22, rot: GAP_YAW, sc: 1.1 }, params: { times: [['0.3', 'NS', ''], ['1', 'SECOND', '0.3 ns']] } });
    const SHAPES = [['cache', 'cache-chip', 'The cache.'], ['ram', 'ram-pair', 'Two RAM sticks in their slots.'], ['vram', 'gpu-card', 'A graphics card: its memory is VRAM.'], ['hbm', 'hbm-package', 'HBM towers beside a processor.'],
      ['firmware', 'bios-chip', 'The firmware chip and its battery.'], ['ssd', 'm2-ssd', 'An M.2 SSD.'], ['disk', 'hard-disk', 'A hard disk, lid off, its platter turning.'], ['tape', 'tape-cart', 'A tape cartridge.']];
    const gz = (id) => G[id] ?? Z(at(id));
    for (const [id, type, about] of SHAPES) k.node({ id, type, about, at: { y: TOP, z: gz(id), ...(G[id] === undefined && { a: 0 }) }, ...(id === 'disk' && { params: { model: model('hard-disk') } }) });
    k.node({ id: 'glass', type: 'glass-pane', about: 'The sixth step: a pane of glass with nothing behind it.', at: { x: DEV_X, y: TOP, z: Z(5) + DEV_DZ, a: 0 }, params: { yaw: 135 } });
    // the cards: RAM, the SSD and the hard disk in the gap and on the ladder; the rest on the ladder only
    const TAGS = [['tag-cache', 'cache', ['3', 'SECONDS', '1 ns']], ['tag-ram', 'ram', ['6', 'MINUTES', '100 ns']], ['tag-vram', 'vram', ['6', 'MINUTES', '100 ns']], ['tag-hbm', 'hbm', ['6', 'MINUTES', '100 ns']],
      ['tag-firmware', 'firmware', ['3', 'HOURS', '3 µs']], ['tag-ssd', 'ssd', ['4', 'DAYS', '0.1 ms']], ['tag-disk', 'disk', ['1', 'YEAR', '10 ms']], ['tag-tape', 'tape', ['6,000', 'YEARS', '60 s']]];
    for (const [id, of, reading] of TAGS) k.node({ id, type: 'clock-card', about: `${of}: its time on the clock.`, at: { x: GX, y: 0, z: gz(of) + GDZ, rot: GAP_YAW, sc: 1.05, a: 0 }, params: { times: [reading] } });
    k.node({ id: 'byte', type: 'byte', about: 'One byte, fetched.', at: { x: -20, y: TOP, z: -40, a: 0 } });
    k.node({ id: 'times', type: 'big-number', about: 'The slowest is 33 million times the fastest.', at: { x: -230, y: 0, z: -900, a: 0 }, params: { text: '33 000 000×', size: 66, yaw: 12, col: 'rgba(52,48,42,.78)' } });
    k.node({ id: 'strip', type: 'time-strip', about: 'One moment of the processor\'s life: a sliver working, a long stretch waiting.', at: { x: 216, y: 0, z: -112, rot: LAD_YAW, sc: .78, a: 0 } });

    // ── the clock: a flicker that slows to one pulse a second, the card flipping to 1 SECOND ──
    const tOne = tSec - .2, rate = (t) => t < tSlow ? 12 : t < tOne ? 12 * Math.pow(1 / 12, (t - tSlow) / (tOne - tSlow)) : 1, beat = [];
    let b = 0;
    for (let t = 0; t < CUT; t += .05) { beat.push([t, +b.toFixed(4)]); b += rate(t + .025) * .05; }
    beat.push([CUT - .001, +b.toFixed(4)], [CUT, Math.floor(b)]);   // in the-wait it sits still
    track('core', 'beat', beat);
    drv('clock', 'i', cue('the-clock', 'second', 0, -.15), 0, 1, .55, 'linear');

    // ── the gap: the byte up the road, each card arriving with its time as it gets there, the number in the pause ──
    track('byte', 'at.a', [[tOn, 0], [tOn + .35, 1, 'eout'], [CUT - .001, 1], [CUT, 0]]);
    track('byte', 'at.z', [[tOn + .45, -40], [tMemory - .05, G.ram + 62, 'eio'], [tMinutes + .3, G.ram + 62], [tSSD, G.ssd + 40, 'eio'], [tDays + .25, G.ssd + 40], [tHard, G.disk + 70, 'eio']]);
    const ARRIVE = { ram: tMinutes, ssd: tDays, disk: tYear };   // when each gap card arrives (its time spoken)
    track('times', 'at.a', [[tYear + .6, 0], [tYear + 1.8, 1, 'eio'], [CUT - .001, 1], [CUT, 0]]);
    drv('disk', 'lid', 0, 2, 2, .01, 'linear');   // its lid off from the start
    track('disk', 'spin', [[0, 0], [L, 1.5 * L]]);

    // ── the wait: everything at its ladder place (a cut), the strip; the road lifting into the ladder ──
    const R0 = tAnd + .35, R1 = tBargain + .3;                       // the rise, linear in time (each step eases itself)
    const stepDone = (i) => R0 + (R1 - R0) * (1 + STAGGER * i) / (1 + STAGGER * (N - 1));   // when place i's step has arrived
    track('road', 'rise', [[R0, 0], [R1, 1]]);
    // what stands on place i rides its step: its height keyed through the rise
    const ride = (i, base = TOP) => { const pts = [[R0, base]]; for (let s = 1; s <= 24; s++) { const t = R0 + (R1 - R0) * s / 24; pts.push([t, +(base + lift(s / 24, i)).toFixed(2)]); } return pts; };
    const moveAtCut = (id, ch, from, to) => track(id, ch, [[CUT - .001, from], [CUT, to]]);
    track('core', 'at.y', ride(0)); moveAtCut('core', 'at.x', 0, 20); moveAtCut('core', 'at.sc', 1, 1.15);
    for (const [id] of SHAPES) {
      const i = at(id), inGap = G[id] !== undefined;
      moveAtCut(id, 'at.x', 0, DEV_X); moveAtCut(id, 'at.z', gz(id), Z(i) + DEV_DZ); moveAtCut(id, 'at.sc', 1, DEV_SC);
      if (!inGap) track(id, 'at.a', [[CUT - .001, 0], [CUT, 1]]);
      track(id, 'pale', [[CUT - .001, 0], [CUT, 1], [stepDone(i) - .25, 1], [stepDone(i) + .35, 0, 'eio']]);
      track(id, 'at.y', ride(i));
    }
    track('glass', 'at.a', [[stepDone(5) - .3, 0], [stepDone(5) + .5, 1, 'eio']]);
    track('glass', 'at.y', ride(5));
    // the cards to the back of their steps, turned to the ladder's camera; each arrives with its step
    for (const [id, of] of [['clock', 'core'], ...TAGS.map(([id, of]) => [id, of])]) {
      const i = at(of), tc = ARRIVE[of], clock = id === 'clock';
      const gx = clock ? 178 : GX, gzz = clock ? 22 : gz(of) + GDZ;
      moveAtCut(id, 'at.x', gx, CARD_X); moveAtCut(id, 'at.z', gzz, Z(i) + CARD_DZ); moveAtCut(id, 'at.rot', GAP_YAW, LAD_YAW); moveAtCut(id, 'at.sc', clock ? 1.1 : 1.05, 1.3);
      // on the paper in the gap (a gap card rising into place as its time is spoken), on its step from the cut
      const up = ride(i);
      track(id, 'at.y', tc !== undefined ? [[tc - .1, -14], [tc + .45, 0, 'eout'], [CUT - .001, 0], [CUT, TOP], ...up] : [[CUT - .001, 0], [CUT, TOP], ...up]);
      const onStep = [[stepDone(i) - .2, 0], [stepDone(i) + .3, 1, 'eout']];
      if (!clock) track(id, 'at.a', tc !== undefined ? [[tc - .1, 0], [tc + .3, 1, 'eout'], [CUT - .001, 1], [CUT, 0], ...onStep] : onStep);
    }
    track('strip', 'at.a', [[CUT, 0], [CUT + .45, 1, 'eout'], [tAnd, 1], [tAnd + .6, 0, 'eio']]);
    drv('strip', 'work', cue('the-wait', 'working'), 0, 1, .35);
    drv('strip', 'wait', cue('the-wait', 'waiting'), 0, 1, 1.6, 'eout');

    // ── the camera ──
    const CGb = O([74, 14, -30], 15, 19, 440, 30);
    const W1 = O([78, 10, -210], 12, 21, 770, 32), W1b = O([80, 10, -240], 11, 20, 745, 32);
    const C3 = O([150, 0, -140], 130, 30, 820, 24), C3b = O([90, 60, -70], 129, 31, 840, 24);
    const W2 = O([-50, 245, -900], 128, 35, 3050, 25), W2b = O([-50, 245, -900], 130, 34, 2950, 25);
    track('camera', 'orbit', [
      [0, CG], [tSec + .4, CGb, 'eio'], [tOn, CGb],
      [tMinutes + .2, W1, 'eio'], [tYear + 1.8, W1b, 'eio'], [CUT - .001, W1b],
      [CUT, C3], [R0, C3b, 'eio'], [tHeres, W2, 'eio'], [L, W2b, 'eio'],
    ]);
    const seq = k.seq('Chapter 1 (The wait) drawn by hand (scripts/memory-takes.mjs) on the creator\'s road and ladder pictures: one world, landed on the voice.');
    return { ...seq, span: C.scenes.map(s => s.id) };
  },
};

// ── writing and drawing ──
const call = async (route, body) => {
  const r = await fetch(`${API}/api/storyboards/${BOARD}${route}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${route}: ${r.status} ${text.slice(0, 600)}`);
  return JSON.parse(text);
};

function write(keys) {
  const motion = readGraph(path.join(ROOT, 'storyboards/motion'), BOARD) ?? { version: 1, look: LOOK, components: {}, sequences: {}, play: {} };
  motion.look = LOOK;
  // the board's own kit, run after the look's code so every part sees it
  // (its type as outlines first: scripts/memory/glyphs.json, Archivo baked at fixed instances)
  const glyphs = readFileSync(path.join(ROOT, 'scripts/memory/glyphs.json'), 'utf8').trim();
  motion.lookPatch = { ...motion.lookPatch, code: `const GLYPHS = ${glyphs};\n${readFileSync(path.join(ROOT, 'scripts/memory-kit.js'), 'utf8')}` };
  for (const [type, def] of Object.entries(TYPES)) motion.components[type] = { ...def, code: { file: `parts/${type}/${type}.js` }, made: { by: 'hand', at: motion.components[type]?.made?.at ?? Date.now() } };
  for (const key of keys) {
    const seq = TAKES[key]();
    motion.sequences[key] = seq;
    motion.play = { ...motion.play, ...Object.fromEntries((seq.span ?? [seq.scene]).map(sc => [sc, key])) };
    console.log(`${key}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s`);
  }
  writeGraph(path.join(ROOT, 'storyboards/motion'), BOARD, motion);
}

async function frames(key, times) {
  const r = await call(`/motion/${encodeURIComponent(key)}/frames`, { times, width: 1600 });
  mkdirSync(OUT, { recursive: true });
  for (const f of r.frames) {
    const file = path.join(OUT, `${key.replace(/[@/]/g, '_')}-${f.t.toFixed(1).padStart(5, '0')}.jpg`);
    if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
    console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'write') write(args.length ? args : Object.keys(TAKES));
  else if (cmd === 'frames') { const [key, ...ts] = args; await frames(key, ts.length ? ts.map(Number) : [1, 4, 8, 12, 18]); }
  else console.log('node scripts/memory-takes.mjs write [take…] · frames <take> [t…]');
}
