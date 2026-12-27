import { readGraph, writeGraph } from '/Users/osalivonenko/Desktop/ai-motion-studio/tools/motion/project-files.ts';
const API = 'http://127.0.0.1:5845', B = 'how-zip-works', DIR = '/Users/osalivonenko/Desktop/ai-motion-studio/storyboards/motion';
const call = async (m, p, body) => { const r = await fetch(API + p, { method: m, headers: { 'content-type': 'application/json', origin: API }, ...(body && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 900)}`); return JSON.parse(t); };
const cam = (x, z, d) => [x, 0, z, 0, 90, d, 24], FULL = 2117.1;
export const T = {
  'one-line': { part: 'm03', L: 4.992, about: 'The line as one row of eighteen large tiles; 18 bytes; to_be twice.', K: {
    'camera.orbit': [[0, cam(0, 0, FULL)], [4.992, cam(0, 0, 2060), 'linear']],
    tiles: [[0, 0], [0.3, 0], [1.3, 18, 'linear']], count: [[0, 0], [1.5, 0], [2.4, 1, 'linear']],
    space: [[0, 0], [1.5, 0], [1.85, 1, 'eout'], [4.6, 1], [4.95, 2, 'linear']],
    hl1: [[0, 0], [2.9, 0], [3.3, 1, 'linear']], hl2: [[0, 0], [3.95, 0], [4.35, 1, 'linear']], jump: [[0, 0], [2.9, 0], [3.3, 1, 'eout'], [4.5, 1], [4.95, 0, 'eio']],
  }, focus: [[0, 2.8, 'one line, 18 bytes'], [2.8, 4.992, 'to_be is in there twice']] },
  'the-note': { part: 'm04', L: 13.582, about: 'The second to_be becomes a note: back 13, copy 5; 18 bytes are 15.', K: {
    'camera.orbit': [[0, cam(0, 0, 2060)], [13.582, cam(0, 6, 2010), 'linear']],
    tidy: [[0, 0], [0.1, 0], [1.0, 1, 'linear']], out: [[0, 0], [1.7, 0], [3.0, 1, 'linear']], note: [[0, 0], [3.1, 0], [3.8, 1, 'linear']],
    call: [[0, 0], [3.75, 0], [4.55, 1, 'linear']], back: [[0, 0], [4.65, 0], [5.6, 1, 'eio']], copy: [[0, 0], [5.9, 0], [6.6, 1, 'linear']],
    cost: [[0, 0], [8.8, 0], [9.5, 1, 'linear']], sum: [[0, 0], [11.3, 0], [12.7, 1, 'linear']],
  }, focus: [[0, 1.5, "don't store it twice"], [1.5, 3.1, 'the second to_be comes out'], [3.1, 8.2, 'a note: back 13, copy 5'], [8.2, 11.2, 'the note costs 2 bytes'], [11.2, 13.582, '18 bytes are now 15']] },
  'short-codes': { part: 'm08', L: 13.008, about: 'The codes as a paper tree: e near the top (3 bits), z far down (10 bits); average 8 → 4.5 bits.', K: {
    'camera.orbit': [[0, cam(0, 0, FULL)], [13.008, cam(0, 4, 2050), 'linear']],
    grow: [[0, 0], [0.15, 0], [2.7, 6.2, 'linear']], pathE: [[0, 0], [3.2, 0], [4.1, 1, 'linear']], pathZ: [[0, 0], [5.0, 0], [6.0, 1, 'linear']], avg: [[0, 0], [9.4, 0], [11.9, 1, 'linear']],
  }, focus: [[0, 2.8, 'codes by how common a letter is'], [2.8, 4.9, 'the most common: three bits'], [4.9, 7.8, 'rare ones: ten'], [7.8, 13.008, 'average 8 → 4.5 bits']] },
};
const P = (a, b, v = 1, e = 'linear') => [[0, 0], [a, 0], [b, v, e]];
Object.assign(T, {
  'the-file': { part: 'm01', L: 9.684, about: 'The envelope, 42 KB; files pour out, 4.5 PB; one phone, then a wall of them: 17,000.', K: {
    'camera.orbit': [[0, cam(0, 0, 1900)], [2.6, cam(0, 0, 1820), 'linear'], [3.6, cam(0, 0, FULL), 'eout'], [9.684, cam(0, 0, 2070), 'linear']],
    open: P(2.5, 3.1, 1, 'eio'), pour: P(3.0, 5.7), grow: P(3.5, 5.6), clear: P(5.95, 6.7), phone: P(6.5, 7.0, 1, 'eout'), wall: P(7.5, 8.7), tag: P(8.6, 9.0, 1, 'eout'),
  }, focus: [[0, 2.4, 'the file: 42 KB'], [2.4, 6.4, 'unzip: 4.5 PB'], [6.4, 9.684, '17,000 phones']] },
  'reading-it-back': { part: 'm05', L: 9.93, about: 'The reader follows the note back thirteen and copies five; every byte back: lossless.', K: {
    'camera.orbit': [[0, cam(0, 6, 2010)], [9.93, cam(0, 0, 2060), 'linear']],
    tidy: P(0.05, 0.8), walk: [[0, 0], [0.8, 0], [1.75, 13, 'linear']], hit: P(1.7, 2.05, 1, 'eout'), jump: P(2.3, 3.2, 1, 'eio'), copy: [[0, 0], [3.4, 0], [4.9, 5, 'linear']],
    ticks: [[0, 0], [5.2, 0], [7.4, 18, 'linear']], stamp: P(8.5, 8.9),
  }, focus: [[0, 2.2, 'the reader reaches the note'], [2.2, 5.0, 'back thirteen, copy five'], [5.0, 8.2, 'every byte back'], [8.2, 9.93, 'lossless']] },
  'hamlet': { part: 'm06', L: 21.138, about: 'Hamlet as a roll of tape: repeats arc back along it; three callouts; the roll shrinks, 190 KB → 100 KB.', K: {
    'camera.orbit': [[0, cam(0, 0, 2060)], [21.138, cam(0, 0, 1990), 'linear']],
    away: P(0.3, 1.5), roll: P(2.4, 3.1, 1, 'eout'), pull: P(2.9, 4.9, 1, 'eout'), name: P(4.3, 4.9, 1, 'eout'), arcs: [[0, 0], [8.8, 0], [10.6, 1, 'linear'], [10.75, 1], [11.25, 0, 'eio']], c1: P(11.0, 11.4, 1, 'eout'), c2: P(11.7, 12.1, 1, 'eout'), c3: P(12.9, 13.3, 1, 'eout'), shrink: P(17.6, 20.4, 1, 'eio'),
  }, focus: [[0, 2.6, 'one line saves 3 bytes'], [2.6, 8.0, 'Hamlet: 190 KB'], [8.0, 16.0, 'repeats everywhere'], [16.0, 21.138, '190 KB → 100 KB']] },
  'letter-counts': { part: 'm07', L: 14.804, about: 'e and z both cost eight bits; e turns up about 180 times as often.', K: {
    'camera.orbit': [[0, cam(0, 0, FULL)], [14.804, cam(0, 0, 2050), 'linear']],
    tab: P(0.15, 0.9, 1, 'eout'), tiles: P(1.0, 1.6, 1, 'eout'), bitsE: P(3.4, 4.5), bitsZ: P(5.7, 6.8), pile: P(8.2, 10.0, 1, 'eio'), times: P(9.4, 11.0), same: P(11.9, 13.0),
  }, focus: [[0, 2.1, 'trick 2: single letters'], [2.1, 7.1, 'eight bits each'], [7.1, 11.6, 'e ≈ 180 × z'], [11.6, 14.804, 'same price?']] },
});
Object.assign(T, {
  'where-it-ends': { part: 'm09', L: 25.099, about: 'Two ways to cut a strip; the key for to_be; a strip cut into letters as it is read.', K: {
    'camera.orbit': [[0, cam(0, 0, FULL)], [25.099, cam(0, 0, 2070), 'linear']],
    strip0: P(0.3, 1.8), forkA: P(4.3, 5.1), forkB: P(5.1, 5.9), ask: P(5.9, 6.4), broke: P(7.0, 7.7), key: P(7.5, 8.5), ringE: P(10.9, 11.3, 1, 'eout'),
    fpos: [[0, 0], [12.0, 0], [12.35, 1, 'linear'], [12.6, 1], [12.95, 2, 'linear'], [13.1, 2], [13.45, 3, 'linear'], [13.6, 3], [13.95, 4, 'linear']], strip: P(14.9, 15.9),
    read: [[0, 0], [15.7, 0], [17.9, 3, 'linear'], [18.8, 6, 'linear'], [19.5, 8, 'linear'], [20.4, 12, 'linear'], [21.2, 15, 'linear'], [21.7, 16, 'linear']], gather: P(21.9, 22.8),
  }, focus: [[0, 4.2, 'codes with no gaps'], [4.2, 7.0, 'x = 01 or y = 010?'], [7.0, 14.9, 'no code starts with another'], [14.9, 25.099, 'a bit at a time: t o _ b e']] },
  'deflate': { part: 'm10', L: 18.251, about: 'Hamlet through two machines, left to right: DEFLATE, 1993; 190 → 100 → 70 KB; 2.7× against 100 billion×.', K: {
    'camera.orbit': [[0, cam(0, 0, FULL)], [18.251, cam(0, 0, 2080), 'linear']],
    mach: P(0.2, 1.9), flow: [[0, 0], [1.2, 0], [18.251, 400, 'linear']], arcs: [[0, 0], [1.7, 0], [2.3, 1, 'eout'], [3.3, 1], [3.8, 0, 'eio']],
    on1: [[0, 0], [1.66, 0], [2.2, 1, 'eout'], [2.93, 1], [3.41, 0, 'eio']], on2: [[0, 0], [4.06, 0], [4.62, 1, 'eout'], [5.1, 1], [5.74, 0, 'eio']],
    tag: P(6.34, 6.94), year: P(9.12, 9.67), c1: P(10.86, 11.4, 1, 'eout'), c2: P(12.14, 12.69, 1, 'eout'), c3: P(13.06, 13.56, 1, 'eout'), r1: P(14.2, 14.9, 1, 'eout'), r2: P(16.1, 16.9),
  }, focus: [[0, 1.6, 'the machine'], [1.6, 4.0, 'repeats become notes'], [4.0, 6.3, 'short codes'], [6.3, 10.8, 'DEFLATE · 1993'], [10.8, 14.1, '190 KB in, 70 out'], [14.1, 18.251, '2.7× against 100 billion×']] },
  'zip-the-zip': { part: 'm11', L: 21.692, tr: 0.4, about: 'The 70 KB slip loops back in: 0 repeats, equal bars, 70.1 KB; inside it is noise, Hamlet was striped.', K: {
    'camera.orbit': [[0, cam(0, 0, 2080)], [21.692, cam(0, 0, FULL), 'linear']],
    clear: P(0.1, 0.9), loop: P(0.5, 2.9, 1, 'linear'), pass: P(4.6, 7.0, 1, 'linear'), bigger: P(7.2, 8.0), none: P(11.4, 11.9, 1, 'eout'), bars: P(12.6, 13.8), machOut: P(15.0, 15.9), noise: P(15.9, 16.9), ham: P(17.3, 18.1), box: P(18.2, 19.0),
  }, focus: [[0, 3.0, 'zip the zip'], [3.0, 8.2, 'it gets bigger: 70.1 KB'], [8.2, 15.5, 'no repeats; all patterns equal'], [15.5, 21.692, 'noise']] },
});
Object.assign(T, {
  'zeros': { part: 'm13', L: 28.703, about: 'Zeros as tape from a roll; one note, ← 1 copy 258; millions of the same note; each a 2-bit code; 4.3 GB → 4.2 MB.', K: {
    'camera.orbit': [[0, cam(0, 0, FULL)], [28.703, cam(0, 0, 2080), 'linear']],
    rise: P(0.3, 1.6), size: P(3.5, 4.0, 1, 'eout'), one: P(8.1, 8.6, 1, 'eout'), note: P(9.5, 10.2, 1, 'eout'), back: P(10.5, 11.3), span: P(11.8, 12.8), max: P(14.2, 14.8), many: P(16.3, 18.0), code: P(20.4, 22.0), result: P(25.2, 26.0, 1, 'eout'),
  }, focus: [[0, 5.2, 'nothing but zeros: 4.3 GB'], [5.2, 13.5, 'one zero, then: back 1, copy 258'], [13.5, 20.0, 'millions of the same note'], [20.0, 25.0, 'a code of two bits'], [25.0, 28.703, '4.3 GB → 4.2 MB']] },
  'layers': { part: 'm14', L: 39.259, about: 'The card of 10s zips again to 4 KB; sixteen copies, five layers; inside ×16, outside a little; 4.5 PB inside 42 KB.', K: {
    'camera.orbit': [[0, cam(0, 0, 2080)], [39.259, cam(0, 0, FULL), 'linear']],
    card: P(0.2, 1.4), pick: P(4.3, 4.9, 1, 'eout'), arcs: P(5.7, 7.0), feed: P(9.0, 11.6), small: P(12.3, 13.0), clear: P(13.5, 14.2), copies: P(14.5, 15.6),
    layer: [[0, 0], [15.9, 0], [16.5, 1, 'linear'], [17.6, 1], [18.3, 2, 'linear'], [18.8, 2], [19.3, 3, 'linear'], [19.4, 3], [19.9, 4, 'linear'], [20.0, 4], [20.5, 5, 'linear']],
    mult: P(24.3, 25.8), outside: P(27.0, 27.6), each: P(31.9, 32.6), total: P(34.1, 34.8), inside: P(35.6, 36.4),
  }, focus: [[0, 7.4, 'one tiny code, repeated'], [7.4, 14.0, 'it zips again: 4 KB'], [14.0, 23.5, 'sixteen copies, five layers'], [23.5, 29.1, '×16 inside, a little outside'], [29.1, 39.259, '4.5 PB inside 42 KB']] },
  'the-scanner': { part: 'm15', L: 20.397, tr: 0.4, about: 'The early scanner opens every layer and runs out of memory; today’s counts three and blocks it.', K: {
    'camera.orbit': [[0, cam(0, 0, FULL)], [20.397, cam(0, 0, 2080), 'linear']],
    env: P(0.1, 0.8, 1, 'eout'), split: P(3.2, 4.1), scan: P(3.6, 5.0), unpack: [[0, 0], [8.3, 0], [11.0, 5, 'linear']], mem: P(8.3, 12.4), crash: P(12.4, 13.0), count: [[0, 0], [16.4, 0], [17.5, 3, 'linear']], stop: P(17.6, 18.4),
  }, focus: [[0, 3.2, 'a small file'], [3.2, 6.4, 'whatever opens it'], [6.4, 15.4, 'early scanners: out of memory'], [15.4, 20.397, "today's count and stop"]] },
  'prediction': { part: 'm17', L: 23.677, tr: 0.5, about: 'Both tricks were predictions; Wikipedia pressed, the Hutter Prize; zeros into the envelope: 4.5 PB in 42 KB.', K: {
    'camera.orbit': [[0, cam(0, 0, FULL)], [23.677, cam(0, 0, 2070), 'linear']],
    tabs: P(0.2, 1.2), p1: P(2.4, 3.0, 1, 'eout'), p2: P(3.7, 4.3, 1, 'eout'), tabsOut: P(6.9, 7.6), wiki: P(7.2, 8.0), press: P(9.7, 11.3), prize: P(12.2, 12.8), wikiOut: P(13.4, 14.1), zeros: P(14.1, 15.4), fold: P(16.6, 18.0), seal: P(18.0, 18.8), ghost: P(18.8, 20.2), size: P(20.4, 21.0, 1, 'eout'),
  }, focus: [[0, 7.5, 'every trick was a prediction'], [7.5, 13.8, 'the prize for compressing Wikipedia'], [13.8, 23.677, 'zeros: 4.5 PB in 42 KB']] },
});
{ const src = readGraph(DIR, B).sequences['counting@zip'], K = {}; for (const c of src.clips) { if (c.target !== 'it' || c.channel === 'noiseOff' || c.channel === 'out') continue; K[c.channel] = c.keys.map(([f, v, e]) => e ? [+(f * src.length).toFixed(3), v, e] : [+(f * src.length).toFixed(3), v]); }
  T['counting'] = { part: 'm12', L: src.length, about: 'Eight 3-bit files, seven shorter places: two must share; then one 0, a row of them: zip bomb.', K: { 'camera.orbit': [[0, cam(0, 0, FULL)], [src.length, cam(0, 0, 2080), 'linear']], out: P(0.6, 2.6), ...K }, focus: src.focus.map(f => [f.at[0], f.at[1], f.why]) }; }
{ const src = readGraph(DIR, B).sequences['the-promise@zip'], K = {}; for (const c of src.clips) { if (c.target === 'ground' || c.channel === 'hero') continue; K[c.target === 'it' ? c.channel : c.target + '.' + c.channel] = c.keys.map(([f, v, e]) => e ? [+(f * src.length).toFixed(3), v, e] : [+(f * src.length).toFixed(3), v]); }
  T['the-promise'] = { part: 'm02', L: src.length, about: 'The dive, then the case file: the folder, its gauge and ratio, two tabs.', K, focus: src.focus.map(f => [f.at[0], f.at[1], f.why]) }; }
T['one-line'].tr = .5; for (const k of ['the-promise', 'hamlet', 'letter-counts', 'short-codes', 'where-it-ends', 'deflate', 'zip-the-zip', 'counting', 'layers']) T[k].tr = .4;
if (process.argv[1].endsWith('mat-takes.mjs')) {
  const only = process.argv.slice(2);
  for (const [scene, { part, L, K, focus, about, tr }] of Object.entries(T)) {
    if (only.length && !only.includes(scene)) continue;
    const key = `${scene}@mat`, src = readGraph(DIR, B).sequences[`${scene}@zip`], tmpl = src.clips.find(c => c.verb === 'keys' && c.target === 'it');
    const all = { 'ground.dark': [[0, 1]], 'ground.mat': [[0, 1]], ...K };
    const clips = Object.entries(all).map(([name, keys], n) => { const [target, channel] = name.includes('.') ? name.split('.') : ['it', name]; return { ...tmpl, id: `${target}-${channel}-m${n + 1}`, target, channel, keys: keys.map(([t, v, e]) => e ? [+(t / L).toFixed(6), v, e] : [+(t / L).toFixed(6), v]), length: L }; });
    const graph = { ...src, length: L, transition: tr ? { kind: 'dissolve', length: tr } : { kind: 'cut', length: 0 }, instances: src.instances.map(i => i.id === 'it' ? { ...i, type: part, about } : i), clips, focus: focus.map(([a, b, why]) => ({ at: [a, b], ids: ['it'], why })) };
    delete graph.$name; delete graph.made;
    const motion = readGraph(DIR, B);
    if (!motion.sequences[key]) { await call('POST', `/api/storyboards/${B}/motion/take`, { key, graph }); console.log(key, 'new'); }
    else { motion.sequences[key] = { ...motion.sequences[key], ...graph }; writeGraph(DIR, B, motion); console.log(key, 'updated'); }
  }
}
