#!/usr/bin/env node
// The Blind Photographer of Berlin: 3D takes written by hand in the Archive Desk look (library/looks3d/archive-desk),
// the desk at night under one lamp. The board stays 2D (its look draws the scenes not made here); its 3D scenes are drawn
// in look3d. The 3D types are code beside the motion graph (storyboards/motion/<board>/<type>.js); their descriptions
// are here. Clips land on the voice's words (part, word counted on spaces from 0).
//
//   node scripts/berlin-takes.mjs write [take…]        write the takes into the motion graph and play them
//   node scripts/berlin-takes.mjs frames <take> [t…]    draw a take at moments (seconds into it) → renders/berlin/frames
//   node scripts/berlin-takes.mjs back                  play the 2D take of scene 1 again (listing@v1)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BOARD = 'the-blind-photographer-of-berlin';
const API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'renders/berlin/frames');
const LOOK3D = { library: 'archive-desk', version: 'v1', dim: '3d' };
const PIC = f => `/scenes/assets/${BOARD}/${f}`;
const PHOTOS = {
  street: PIC('ruined-berlin-street-with-trams-may-1945-mwf1z03c.jpg'), surrender: PIC('surrender-announced-to-berliners-may-194-mwf1z2i0.jpg'),
  reichstag: PIC('reichstag-portico-may-1945-mwf1yz06.jpg'), banner: PIC('victory-banner-sent-to-moscow-20-may-194-mwf1z1d9.jpg'), berzarin: PIC('col-gen-n-e-berzarin-first-soviet-comman-mwf1z3oq.jpg'),
};

const num = (d, about) => ({ kind: 'number', default: d, about });
const list = (d, about) => ({ kind: 'list', default: d, about });
const text = (d, about) => ({ kind: 'text', default: d, about });
export const TYPES = {
  'desk-lamp-3d': {
    about: 'The desk lamp above the frame: one warm spot with a soft edge on the desk, a faint beam in the dark air, dust turning in it. It clicks on with a stutter.',
    size: [400, 400],
    params: { from: list([60, 1100, -380], 'the bulb, [x, y, z] mm'), to: list([0, 0, 0], 'where it points'), cone: num(42, 'degrees across'), power: num(3.2, 'how bright on the desk') },
    channels: { on: num(1, '0 off, 1 on (driven up, it stutters as it catches)'), dust: num(1, 'how much dust shows in the beam') },
  },
  'browser-3d': {
    about: 'A 2016 browser window printed on a card, taped to the desk: a Moscow online auction in Russian, its feed of lots, one of them wartime negatives (≈ 500 шт., 120 000 ₽).',
    size: [300, 198],
    params: { w: num(300, 'width, mm'), lot: text('', 'the negatives lot\'s thumbnail: a board picture, drawn as a negative') },
    channels: { scroll: num(0, 'the feed, in rows (4.45 puts the negatives lot in the middle)'), pick: num(0, 'the negatives lot lit, the rest dimmed'), mark: num(0, 'its count ringed in red pencil, drawn on') },
  },
  'print-3d': {
    about: 'An old print lying on the desk: a black-and-white photograph on a white border, or a wartime postcard seen from its back.',
    size: [110, 80],
    params: { kind: text('photo', 'photo or postcard'), photo: text('', 'a board picture'), w: num(110, 'width, mm'), ratio: num(0, 'depth over width (0: the kind\'s own)'), away: list([260, 40], 'where out slides it, [dx, dz] mm') },
    channels: { in: num(1, 'dropped onto the desk'), cross: num(0, 'struck out in red pencil'), out: num(0, 'slid off the desk') },
  },
  'tag-3d': {
    about: 'A kraft luggage tag with an eyelet and string, a name handwritten in ink and a small typed line.',
    size: [92, 42],
    params: { text: text('', 'the handwritten name'), sub: text('', 'the typed line under it'), w: num(92, 'width, mm') },
    channels: { in: num(1, 'set down on the desk') },
  },
  'film-3d': {
    about: 'A strip of 35 mm black-and-white negative: sprocket holes, frames of the board\'s photos turned negative, Soviet edge print. Slides out from under a card; lights amber as if held to a lamp.',
    size: [200, 35],
    params: { frames: num(5, 'how many frames'), photos: list([], 'board pictures for its frames'), slide: num(100, 'how far out slides it, mm') },
    channels: { in: num(1, 'shown'), out: num(1, '0 hidden under the card, 1 out'), glow: num(0, 'lit from below, amber') },
  },
  'clip-3d': { about: 'A steel paper clip lying on the desk.', size: [32, 10], params: { len: num(32, 'length, mm') }, channels: {} },
};

// ── helpers a take is written with ──
const W = (part, word, said, lead) => ({ part, word, said, by: 'hand', ...(lead !== undefined && { lead }) });
function kit(scene, length) {
  const instances = [], clips = [];
  let n = 0;
  const id = (t, c) => `${t}-${c}-${++n}`;
  return {
    instances, clips, length,
    node: o => { instances.push({ ch: {}, ...o, at: { x: 0, y: 0, z: 0, ...o.at } }); },
    drive: (target, channel, start, from, to, length = .6, ease = 'eio') => clips.push({ id: id(target, channel), target, verb: 'drive', channel, from, to, start, length, ease, by: 'hand' }),
    /** a move from wherever it is to `to`, on a word */
    move: (target, channel, start, to, length, ease = 'eio') => clips.push({ id: id(target, channel), target, verb: 'keys', channel, keys: [[0, null], [1, to, ease]], start, length, by: 'hand' }),
    seq: notes => ({ scene, length, dim: '3d', transition: { kind: 'cut', length: 0 }, instances, clips, made: { by: 'hand', at: Date.now(), notes } }),
  };
}
const O = (t, yaw, pitch, dist, lens = 32) => [...t, yaw, pitch, dist, lens];
const deg = d => d * Math.PI / 180;

// ── the takes ──
const TAKES = {
  // SC01 · A strange listing (21.68 s). The lamp clicks on over a dark desk: a 2016 auction page printed on a card,
  // old prints and clips at the edges. Bondar's tag is set down; the feed scrolls through Moscow lots and stops on one:
  // wartime negatives, ringed "≈ 500". A print and a postcard drop in and are struck out; a real 35 mm strip slides
  // out from under the page and lights up amber.
  'listing@desk': () => {
    const k = kit('listing', 21.68);
    const S1 = 'pzr50vt', S2 = 'p6jp77x', S3 = 'pd43q74', S4 = 'pi98owb';
    k.node({ id: 'camera', type: 'camera', about: 'Looking down on the desk from a leaning person\'s height, a little tilted; it pushes in on the lot, pulls back for the prints, comes down to the film.', params: { orbit: O([0, 0, -5], 0, 74, 980, 30) } });
    k.node({ id: 'lamp', type: 'desk-lamp-3d', about: 'The desk lamp above the frame.', params: { from: [40, 1400, -380], to: [5, 0, 10], cone: 27, power: 2.4 }, ch: { on: 0 } });
    k.node({ id: 'auction', type: 'browser-3d', about: 'The Moscow auction page, printed and taped to the desk.', at: { x: 0, z: -10, rot: deg(-2) }, params: { w: 300, lot: PHOTOS.street } });
    // what the desk already holds, at the edges of the light
    k.node({ id: 'old-berzarin', type: 'print-3d', about: 'An old portrait print at the far left.', at: { x: -285, z: -150, rot: deg(16) }, params: { photo: PHOTOS.berzarin, w: 92, ratio: 1.4 } });
    k.node({ id: 'old-banner', type: 'print-3d', about: 'An old print at the left.', at: { x: -265, z: 140, rot: deg(-11) }, params: { photo: PHOTOS.banner, w: 120 } });
    k.node({ id: 'old-reich', type: 'print-3d', about: 'An old print at the right, half in the dark.', at: { x: 300, z: 165, rot: deg(19) }, params: { photo: PHOTOS.reichstag, w: 115 } });
    k.node({ id: 'clip-a', type: 'clip-3d', about: 'A paper clip.', at: { x: -190, z: -120, rot: deg(35) } });
    k.node({ id: 'clip-b', type: 'clip-3d', about: 'A paper clip.', at: { x: 232, z: -150, rot: deg(-62) } });
    k.node({ id: 'bondar', type: 'tag-3d', about: 'Bondar\'s tag: who was scrolling.', at: { x: 215, z: -98, rot: deg(14) }, params: { text: 'Arthur Bondar', sub: 'documentary photographer · Ukraine', w: 96 }, ch: { in: 0 } });
    k.node({ id: 'film', type: 'film-3d', about: 'The original 35 mm strip, under the page until it slides out.', at: { x: 18, z: 128, rot: deg(-3) }, params: { frames: 5, photos: [PHOTOS.street, PHOTOS.surrender, PHOTOS.reichstag, PHOTOS.banner, PHOTOS.berzarin], slide: 105 }, ch: { in: 0, out: 0, glow: 0 } });
    k.node({ id: 'not-print', type: 'print-3d', about: 'A print, which the lot is not.', at: { x: -150, z: 98, rot: deg(-9) }, params: { photo: PHOTOS.surrender, w: 108, away: [-330, 70] }, ch: { in: 0 } });
    k.node({ id: 'not-card', type: 'print-3d', about: 'A postcard, which the lot is not.', at: { x: 150, z: 104, rot: deg(8) }, params: { kind: 'postcard', w: 112, away: [330, 70] }, ch: { in: 0 } });

    // the hold: dark, then the lamp clicks on and the camera starts down
    k.drive('lamp', 'on', { at: .35 }, 0, 1, .55, 'linear');
    k.move('camera', 'orbit', { at: .3 }, O([0, 0, -8], 0, 70, 760, 30), 7.5, 'eio');
    // "…named Arthur Bondar": his tag is set down
    k.drive('bondar', 'in', W(S1, 7, 'Arthur'), 0, 1, .7, 'eout');
    // "…was scrolling through an online auction in Moscow": the feed runs; "when one listing stopped him": it eases to a stop
    k.drive('auction', 'scroll', W(S1, 10, 'scrolling'), 0, 3.2, 2.6, 'ein');
    k.drive('auction', 'scroll', W(S1, 18, 'one'), 3.2, 4.45, 1.1, 'eout');
    k.drive('auction', 'pick', W(S1, 20, 'stopped'), 0, 1, .5, 'eout');
    k.move('camera', 'orbit', W(S1, 19, 'listing'), O([18, 0, -12], 0, 64, 430, 30), 1.6, 'eio');
    // "…nearly five hundred negatives…": the count ringed in red pencil, the camera closer on it
    k.drive('auction', 'mark', W(S2, 3, 'nearly'), 0, 1, 1.0, 'eio');
    k.move('camera', 'orbit', W(S2, 2, 'selling'), O([22, 0, -12], 4, 62, 330, 30), 2.2, 'eio');
    // "No prints, no postcards.": back out; a print drops, struck out; a postcard drops, struck out
    k.move('camera', 'orbit', W(S2, 9, 'Second'), O([0, 0, 40], 0, 68, 720, 30), 1.6, 'eio');
    k.drive('not-print', 'in', W(S3, 1, 'prints,', .35), 0, 1, .55, 'eout');
    k.drive('not-print', 'cross', W(S3, 1, 'prints,', -.15), 0, 1, .5, 'eio');
    k.drive('not-card', 'in', W(S3, 3, 'postcards.', .35), 0, 1, .55, 'eout');
    k.drive('not-card', 'cross', W(S3, 3, 'postcards.', -.15), 0, 1, .5, 'eio');
    // "These were the original strips of thirty-five millimeter film.": the struck prints slide off, the strip slides out
    // from under the page toward us, the camera comes down to it, and its frames light up amber on "film"
    k.drive('not-print', 'out', W(S4, 0, 'These'), 0, 1, .8, 'eio');
    k.drive('not-card', 'out', W(S4, 0, 'These'), 0, 1, .8, 'eio');
    k.drive('film', 'in', W(S4, 3, 'original'), 0, 1, .15, 'linear');
    k.drive('film', 'out', W(S4, 3, 'original'), 0, 1, 1.3, 'eio');
    k.move('camera', 'orbit', W(S4, 2, 'the'), O([20, 0, 125], 0, 60, 330, 30), 2.4, 'eio');
    k.drive('film', 'glow', W(S4, 8, 'film.'), 0, 1, .9, 'eio');
    return k.seq('SC01 directed by hand (scripts/berlin-takes.mjs) in the Archive Desk look: the lamp-lit desk, the auction page as a printed card, the lot ringed, prints struck out, the 35 mm strip.');
  },
};

// ── writing and drawing ──
const call = async (route, body) => {
  const r = await fetch(`${API}/api/storyboards/${BOARD}${route}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${route}: ${r.status} ${t.slice(0, 600)}`);
  return JSON.parse(t);
};

function write(keys) {
  const motion = readGraph(path.join(ROOT, 'storyboards/motion'), BOARD);
  motion.look3d = LOOK3D;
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
  else if (cmd === 'frames') { const [key, ...ts] = args; await frames(key, ts.length ? ts.map(Number) : [.2, 1.4, 5, 9, 11, 14, 16.8, 18.6, 21]); }
  else if (cmd === 'back') { const m = readGraph(path.join(ROOT, 'storyboards/motion'), BOARD); m.play = { ...m.play, listing: 'listing@v1' }; writeGraph(path.join(ROOT, 'storyboards/motion'), BOARD, m); console.log('listing plays listing@v1'); }
  else console.log('node scripts/berlin-takes.mjs write [take…] · frames <take> [t…] · back');
}
