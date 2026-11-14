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
    about: 'The clock: a white card standing on the paper on a bent foot, leaning back, two flap tiles (number and unit) in big black condensed capitals, the real time small at its bottom right. 92 × 50 mm.',
    size: [92, 26],
    params: { times: { kind: 'list', default: [['1', 'SECOND', '0.3 ns']], about: 'its readings: [number, unit, real time] each' }, name: { kind: 'text', default: '', about: 'heads the card in small capitals (a memory\'s time tag: RAM)' } },
    channels: { i: num(0, 'which reading (an index into times); between two whole values the tiles flap over to the next') },
  },
  cpu: {
    about: 'The processor core, lid off (110 mm square): a satin charcoal substrate with gold lands and capacitors, the dark silicon die on its underfill, cobalt blocks of logic (four cores and a cache), gold bond pads round the die wired to gold fingers. A coral pulse crosses the die once per beat.',
    size: [110, 110], params: {},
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
    about: 'The road the memories stand on: a long pale slab of paper board in tiles (one per place), from the processor at the origin away along -z, a thin dashed cobalt line along its far edge.',
    size: [210, 2400],
    params: { n: num(10, 'how many places'), step: num(240, 'each place\'s length, mm'), width: num(210, 'mm'), lead: num(120, 'how far the first tile reaches toward the camera from the first place, mm') },
    channels: { slots: num(10, 'tiles shown (between whole values the next grows out)') },
  },
  byte: {
    about: 'One byte on the move: a coral cube (14 mm, rounded) with a little light of its own.',
    size: [14, 14], params: {}, channels: {},
  },
  'time-strip': {
    about: 'One moment of a processor\'s life as a strip on a white card (150 × 34 mm): a groove filled by a thin coral sliver (WORKING) then a long warm-grey stretch (WAITING), each named in print under it.',
    size: [150, 34], params: {},
    channels: { work: num(1, 'the working sliver filled, 0 → 1'), wait: num(1, 'the waiting stretch filled, 0 → 1') },
  },
  'big-number': {
    about: 'A very large number printed pale into the paper, lying flat, turned to read from the camera.',
    size: [1200, 300], params: { text: { kind: 'text', default: '' }, size: num(260, 'its capitals\' height, mm'), yaw: num(40, 'the way it reads, degrees (the camera\'s yaw)'), col: { kind: 'text', default: '', about: 'its colour (pale by default)' } },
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
    k.node({ id: 'clock', type: 'clock-card', about: 'The clock: a hard disk is a year away.', at: { x: 122, z: 6, rot: 38 * Math.PI / 180 }, params: { times: [['1', 'YEAR', '10 ms']] } });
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

  // Chapter 1 · The wait (the-clock, the-gap, the-wait: 37 s on the voice) as one shot. The road of memories runs from
  // the processor at the origin away along -z, one place every 190 mm. In the gap it holds five (core, cache, RAM, SSD,
  // hard disk, as the key frame); from the cut it is the whole ladder in order (core, cache, RAM, VRAM, HBM, an empty
  // glass place, firmware, SSD, hard disk, tape). Close on the core while its pulse slows to one a second and the clock
  // flips to 1 SECOND; a pull back up the road with the byte to RAM, the SSD and the hard disk as their times land; wide
  // with 33,000,000× in the paper; a cut back to the core (mostly waiting); a pull back over the whole road as its nine
  // shapes light one after another from the near end, the glass place left empty.
  'the-clock@ch': () => {
    const C = chapterKit('hook'), L = C.length, k = kit('the-clock', L), cue = C.cue;
    const SP = 190, Z = (i) => -i * SP, RY = 5, CUT = C.sceneAt('the-wait')[0], G0 = C.sceneAt('the-gap')[0], deg = (a) => a * Math.PI / 180;
    let n = 0;
    const mom = (c) => typeof c === 'number' ? { start: { at: +c.toFixed(3) }, moment: `at-${c.toFixed(2)}` } : c;
    /** A channel driven at a cue (a word: cue(…)) or a moment in seconds. */
    const drv = (target, channel, c, from, to, length = .6, ease = 'eio') => { const s = mom(c); k.clips.push({ id: `${target}-${channel.replace(/\W/g, '')}-d${++n}`, target, verb: 'drive', channel, from, to, start: s.start, length: +length.toFixed(3), ease, by: 'hand', moment: s.moment }); };
    /** Keys on a property from a cue, at fractions of their length. */
    const keysAt = (target, channel, c, length, keys) => { const s = mom(c); k.clips.push({ id: `${target}-${channel.replace(/\W/g, '')}-c${++n}`, target, verb: 'keys', channel, keys, start: s.start, length: +length.toFixed(3), by: 'hand', moment: s.moment }); };
    /** A property keyed through the whole shot at moments in seconds: [[t, value, ease into it?], …]. */
    const track = (target, channel, pts) => {
      if (pts[0][0] > 0) pts = [[0, pts[0][1]], ...pts];
      let last = 0;
      const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
      k.clips.push({ id: `${target}-${channel.replace(/\W/g, '')}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
    };
    const T = (scene, word, nth = 0) => cue(scene, word, nth).t;
    const tSlow = T('the-clock', 'slow'), tSec = T('the-clock', 'second'), tOn = T('the-gap', 'On'), tMemory = T('the-gap', 'memory'), tMinutes = T('the-gap', 'minutes');
    const tSSD = T('the-gap', 'SSD'), tDays = T('the-gap', 'days'), tHard = T('the-gap', 'hard'), tYear = T('the-gap', 'year'), tAnd = T('the-wait', 'And'), tBargain = T('the-wait', 'bargain');

    // ── the world ──
    const C1 = O([50, 10, -20], 20, 55, 720, 18);
    k.node({ id: 'camera', type: 'camera', about: 'One camera through the chapter.', params: { orbit: C1 } });
    k.node({ id: 'road', type: 'road', about: 'The road of memories, the processor at its near end.', params: { n: 10, step: SP, width: 210, lead: 62 } });
    k.node({ id: 'core', type: 'cpu', about: 'The processor core, lid off; its coral pulse is one step of work.', at: { y: RY } });
    k.node({ id: 'clock', type: 'clock-card', about: 'The clock: one step of the processor is one second on it. It stays for the whole video.', at: { x: 150, z: -80, rot: deg(20), sc: 1.15 }, params: { times: [['0.3', 'NS', ''], ['1', 'SECOND', 'really 0.3 ns']] } });
    // the shapes: [id, part, place in the gap (or null: not there yet), place from the cut, about]
    const SHAPES = [
      ['cache', 'cache-chip', 1, 1, 'The cache (not named yet).'], ['ram', 'ram-pair', 2, 2, 'Two RAM sticks in their slots.'],
      ['vram', 'gpu-card', null, 3, 'A graphics card: its memory is VRAM.'], ['hbm', 'hbm-package', null, 4, 'HBM towers beside a processor.'],
      ['firmware', 'bios-chip', null, 6, 'The firmware chip and its battery.'], ['ssd', 'm2-ssd', 3, 7, 'An M.2 SSD lying flat.'],
      ['disk', 'hard-disk', 4, 8, 'A hard disk, lid off, its platter turning.'], ['tape', 'tape-cart', null, 9, 'A tape cartridge.'],
    ];
    for (const [id, type, gap, all, about] of SHAPES) k.node({ id, type, about, at: { y: RY, z: Z(gap ?? all), ...(gap === null && { a: 0 }) }, ...(id === 'disk' && { params: { model: model('hard-disk') } }) });
    k.node({ id: 'glass', type: 'glass-pane', about: 'The tenth place: a pane of glass with nothing behind it.', at: { y: RY, z: Z(5), a: 0 }, params: { yaw: 40 } });
    const TAGS = [['tag-ram', 'RAM', ['6', 'MINUTES', 'really 100 ns'], 2, tMinutes], ['tag-ssd', 'SSD', ['4', 'DAYS', 'really 0.1 ms'], 3, tDays], ['tag-disk', 'HARD DISK', ['1', 'YEAR', 'really 10 ms'], 4, tYear]];
    for (const [id, name, reading, i] of TAGS) k.node({ id, type: 'clock-card', about: `${name}: its time on the clock.`, at: { x: 178, y: 0, z: Z(i) + 45, rot: deg(40), sc: 1.35, a: 0 }, params: { name, times: [reading] } });
    k.node({ id: 'byte', type: 'byte', about: 'One byte, fetched.', at: { y: RY, z: -64, a: 0 } });
    k.node({ id: 'times', type: 'big-number', about: 'The slowest is 33 million times the fastest.', at: { x: -500, y: 0, z: -550, a: 0 }, params: { text: '33,000,000×', size: 160, yaw: 40 } });
    k.node({ id: 'strip', type: 'time-strip', about: 'One moment of the core\'s life: a sliver working, a long stretch waiting.', at: { x: 40, y: 0, z: 110, rot: deg(20), a: 0 } });

    // ── the clock: a flicker that slows to one pulse a second, the card flipping to 1 SECOND ──
    const tOne = tSec - .2, rate = (t) => t < tSlow ? 12 : t < tOne ? 12 * Math.pow(1 / 12, (t - tSlow) / (tOne - tSlow)) : 1, beat = [];
    let b = 0;
    for (let t = 0; t < CUT; t += .05) { beat.push([t, +b.toFixed(4)]); b += rate(t + .025) * .05; }
    beat.push([CUT - .001, +b.toFixed(4)], [CUT, Math.floor(b)]);   // in the-wait it sits still
    track('core', 'beat', beat);
    drv('clock', 'i', cue('the-clock', 'second', 0, -.15), 0, 1, .55, 'linear');

    // ── the gap: the road out to the hard disk, the byte up it, the tags landing on their times, the number in the pause ──
    track('road', 'slots', [[CUT - .001, 5], [CUT, 10]]);
    track('byte', 'at.a', [[tOn, 0], [tOn + .35, 1, 'eout'], [CUT - .001, 1], [CUT, 0]]);
    track('byte', 'at.z', [[tOn + .45, -64], [tMemory - .05, Z(2) + 50, 'eio'], [tMinutes + .3, Z(2) + 50], [tSSD, Z(3) + 31, 'eio'], [tDays + .25, Z(3) + 31], [tHard, Z(4) + 63, 'eio']]);
    const leave = { 'tag-ram': tMinutes + .4, 'tag-ssd': tDays + .3 }, back = { 'tag-ram': tYear + 1.0, 'tag-ssd': tYear + 1.15 };
    for (const [id, , , , tc] of TAGS) {
      // a tag stands in front of the next stop's close-up: it steps aside while the camera is there, back for the wide
      track(id, 'at.a', [[tc - .05, 0], [tc + .35, 1, 'eout'], ...(leave[id] ? [[leave[id], 1], [leave[id] + .3, 0, 'eio'], [back[id], 0], [back[id] + .5, 1, 'eio']] : []), [CUT - .001, 1], [CUT, 0]]);
      track(id, 'at.y', [[tc - .05, 26], [tc + .4, 0, 'eout']]);
    }
    track('times', 'at.a', [[tYear + .6, 0], [tYear + 1.8, 1, 'eio'], [CUT - .001, 1], [CUT, 0]]);
    drv('disk', 'lid', 0, 2, 2, .01, 'linear');   // its lid off from the start
    track('disk', 'spin', [[0, 0], [L, 1.5 * L]]);

    // ── the wait: the whole ladder, every shape pale; the strip under the core; then they light from the near end ──
    for (const [id, , gap, all] of SHAPES) {
      if (gap === null) track(id, 'at.a', [[CUT - .001, 0], [CUT, 1]]);
      else { track(id, 'pale', [[CUT - .001, 0], [CUT, 1]]); if (gap !== all) track(id, 'at.z', [[CUT - .001, Z(gap)], [CUT, Z(all)]]); }
    }
    track('strip', 'at.a', [[CUT, 0], [CUT + .45, 1, 'eout'], [tAnd + .2, 1], [tAnd + .8, 0, 'eio']]);
    drv('strip', 'work', cue('the-wait', 'working'), 0, 1, .35);
    drv('strip', 'wait', cue('the-wait', 'waiting'), 0, 1, 1.6, 'eout');
    const order = ['cache', 'ram', 'vram', 'hbm', 'glass', 'firmware', 'ssd', 'disk', 'tape'], dt = (tBargain + .3 - T('the-wait', 'ten')) / (order.length - 1);
    order.forEach((id, i) => id === 'glass' ? keysAt('glass', 'at.a', cue('the-wait', 'ten', 0, i * dt), .9, [[0, 0], [1, 1, 'eio']]) : drv(id, 'pale', cue('the-wait', 'ten', 0, i * dt), 1, 0, .5));

    // ── the camera ──
    const C1b = O([50, 10, -20], 20, 55, 680, 18);
    const W1 = O([-50, 0, -400], 40, 31, 2300, 18), W1b = O([-50, 0, -400], 40, 31, 2240, 18);
    const C3 = O([55, 8, 40], 20, 42, 720, 18), C3b = O([55, 8, 40], 20, 42, 680, 18), W2 = O([10, 0, -860], 40, 30, 3400, 18), W2b = O([10, 0, -860], 40, 30, 3320, 18);
    track('camera', 'orbit', [
      [0, C1], [tSec + .4, C1b, 'eio'], [G0 + .05, C1b],
      [tOn + .9, O([20, 10, -170], 32, 36, 1050, 18), 'eio'], [tMemory + .1, O([45, 12, -370], 40, 30, 820, 18), 'eio'], [tMinutes + .4, O([50, 12, -385], 40, 30, 790, 18), 'eio'],
      [tSSD + .15, O([46, 8, -560], 40, 30, 760, 18), 'eio'], [tDays + .3, O([48, 8, -570], 40, 30, 740, 18), 'eio'],
      [tHard + .2, O([52, 10, -745], 40, 30, 820, 18), 'eio'], [tYear + .35, O([54, 10, -755], 40, 30, 800, 18), 'eio'],
      [tYear + 1.7, W1, 'eio'], [CUT - .001, W1b], [CUT, C3], [tAnd, C3b, 'eio'], [tBargain + .3, W2, 'eio'], [L, W2b, 'eio'],
    ]);
    const seq = k.seq('Chapter 1 (The wait) drawn by hand (scripts/memory-takes.mjs): one world, the road of memories, landed on the voice.');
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
  motion.lookPatch = { ...motion.lookPatch, code: readFileSync(path.join(ROOT, 'scripts/memory-kit.js'), 'utf8') };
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
