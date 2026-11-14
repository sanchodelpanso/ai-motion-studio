#!/usr/bin/env node
// Every Type of Computer Memory Explained: takes written by hand in the Cream Studio look (library/looks3d/cream-studio).
// The board's types are code beside its motion graph (storyboards/motion/<board>/<type>.js); their descriptions are
// here. Until the voice exists, clips are timed in seconds from the scene's start (the board's estimated beats).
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
      lid: num(0, '0 on the drive, 1 lifted off and lying on the paper beside it (toward -z)'),
    },
  },
  'clock-card': {
    about: 'The clock: a white card standing on the paper on a bent foot, leaning back, two flap tiles (number and unit) in big black condensed capitals, the real time small at its bottom right. 92 × 50 mm.',
    size: [92, 26],
    params: { times: { kind: 'list', default: [['1', 'SECOND', '0.3 ns']], about: 'its readings: [number, unit, real time] each' } },
    channels: { i: num(0, 'which reading (an index into times); between two whole values the tiles flap over to the next') },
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
  for (const [type, def] of Object.entries(TYPES)) motion.components[type] = { ...def, code: { file: `${type}.js` }, made: { by: 'hand', at: motion.components[type]?.made?.at ?? Date.now() } };
  for (const key of keys) {
    const seq = TAKES[key]();
    motion.sequences[key] = seq;
    motion.play = { ...motion.play, [seq.scene]: key };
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
