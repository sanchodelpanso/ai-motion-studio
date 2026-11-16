#!/usr/bin/env node
// Archive Dossier lab (2026-11-16): the pilot of generated props (tools/imagegen.ts, POST …/assets/generate). One scene
// on the creator's reference frame: a graph-paper desk, an aged military file card with a clipped portrait, maps and a
// blueprint at the edges, the words typed on the card in code, marker circles and arrows drawn in code, a rubber stamp.
// Every paper, map, blueprint and the generic photos are generated on this Mac and cut out of their ground; nothing on
// them is readable until the code types it.
//
//   node scripts/dossier-lab.mjs board                 make the lab storyboard (once)
//   node scripts/dossier-lab.mjs gen [asset…]          generate its pictures through the API (n each), first kept
//   node scripts/dossier-lab.mjs write                 write the motion project and its take
//   node scripts/dossier-lab.mjs frames [t…]           draw the take at moments → renders/dossier-lab/frames
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { buildScenes, importBoard } from './hand-board.mjs';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';

const BOARD = 'archive-dossier-lab';
const API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'storyboards/motion'), MY = path.join(DIR, BOARD), OUT = path.join(ROOT, 'renders/dossier-lab/frames');
const LOOK = { library: 'cream-studio', version: 'v1', dim: '3d', system: { id: 'studio', theme: 'ram' } };
const KEY = 'dossier@lab';

// ── the storyboard ──
async function board() {
  const CHAPTERS = [['file', 'The file', '#B23A2E']];
  const { scenes, words, duration } = buildScenes([{
    id: 'dossier', title: 'The military file', short: 'Dossier', chapter: 'file',
    camera: ['The desk from above: the file card in the middle, maps and a blueprint at the edges', 'Almost straight down', 'A slow push toward the card', 'Opens the video'],
    say: ['Valery Faminsky. Born on the fifteenth of May, 1914, in Moscow.', 'His military file has one more line: aviation plant.'],
    see: [
      [0, 'An old military file card lies on a graph-paper desk with a clipped portrait; maps and a blueprint at the edges. The name types itself on and is underlined in red.'],
      [0, 'The year is circled in red and written large beside the card with an arrow.', 'fifteenth'],
      [0, 'Moscow is ringed in yellow, an arrow from the word written beside it.', 'Moscow'],
      [1, 'The stamp ARCHIVE DOSSIER lands on the card.', 'aviation'],
    ],
    composition: 'The card a little left of centre, the portrait on its right half, maps cut by the frame edges, marks around the card.',
    purpose: 'The lab for generated props: paper, maps, a blueprint and photos generated on this Mac, the words and marks in code.',
    link: 'The plant.', keep: ['Every word on paper is typed in code', 'Marks are drawn in code'],
  }], { wpm: 174 });
  const doc = {
    version: 1, id: BOARD, plan: 'graph', approach: 'full-3d', title: 'Archive Dossier lab',
    kicker: 'A lab: generated paper, maps and photos, words and marks in code',
    lede: 'The pilot of props generated on this Mac: an old file card on a graph-paper desk, its words typed in code, its marks drawn in code.',
    source: 'Made by hand on 2026-11-16 from the creator\'s two reference frames (the military file, the aviation plant).',
    duration, legend: [], categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
    chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })), scenes, entities: [],
    brief: { topic: 'A lab for generated props in an archive look', objective: 'See whether generated paper, maps and photos with words and marks in code hold up as a scene.', minutes: 1, language: 'English', notes: ['A lab: not a video.'], facts: [] },
    voice: { engine: 'kokoro', source: 'narration', script: '', voice: 'af_heart', speed: 1 },
  };
  await importBoard(doc, CHAPTERS, words);
}

// ── its pictures: every one generated (none is a real person, logo or product) ──
const PICTURES = {
  'file-card': { name: 'File card', kind: 'paper', n: 3, prompt: 'A blank old military file card of thick yellowed cardstock, brown water stains, foxing spots and a darker tide line along one edge, worn ragged torn edges, one corner slightly bent' },
  'under-sheet': { name: 'Under sheet', kind: 'paper', n: 2, prompt: 'A blank sheet of old thin typewriter paper, pale cream, soft creases, faint brown stains, a torn bottom edge' },
  'map-east': { name: 'Map east', kind: 'map', n: 2, size: [896, 1152], prompt: 'a 1930s topographic map fragment of a wide river valley with a rail line, roads, villages, forests and contour lines, faded sepia ink and pale green and yellow watercolour, torn uneven edges' },
  'map-west': { name: 'Map west', kind: 'map', n: 2, size: [1152, 896], prompt: 'a 1930s regional road map fragment with a large town plan, roads, a river and marsh hatching, faded brown ink and pale blue, creased in four, torn edges' },
  'blueprint': { name: 'Blueprint', kind: 'blueprint', n: 2, prompt: 'a 1930s aircraft factory drawing of a single-engine monoplane fighter, side view and top view one above the other, numbered parts, a title block in the lower right corner, black ink on aged white drafting paper' },
  'portrait': { name: 'Portrait', kind: 'photo', n: 2, size: [768, 1024], prompt: 'A head-and-shoulders identity photograph of a young man in his twenties with dark wavy hair, round wire-rimmed glasses and a dark collared work shirt, facing the camera, plain pale wall behind him, 1930s' },
  'plant-photo': { name: 'Plant photo', kind: 'photo', n: 2, prompt: 'A long 1930s aircraft factory hall: rows of half-built wooden fighter fuselages on trestles, workers in overalls, tall windows along the left, wide view' },
};
async function call(method, p, body) {
  const r = await fetch(`${API}/api/storyboards/${BOARD}${p}`, { method, headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${p}: ${j.error ?? r.status}`);
  return j;
}
async function gen(ids) {
  for (const id of ids.length ? ids : Object.keys(PICTURES)) {
    const P = PICTURES[id];
    let doc = await call('GET', '');
    if (!doc.assets?.some(a => a.id === id)) {
      const known = new Set((doc.assets ?? []).map(a => a.id));
      doc = await call('POST', '/assets/change', { add: { name: P.name, kind: P.kind === 'photo' ? 'photo' : 'illustration', format: P.kind === 'photo' ? 'jpg' : 'png', description: P.prompt, query: P.name, scenes: ['dossier'] } });
      const made = doc.assets.find(a => !known.has(a.id));
      if (made.id !== id) throw new Error(`asset id ${made.id}, wanted ${id}: rename PICTURES`);
    }
    const t0 = Date.now(), job = await call('POST', '/assets/generate', { asset: id, kind: P.kind, prompt: P.prompt, n: P.n, ...(P.size && { size: P.size }) });
    for (;;) {
      await new Promise(r => setTimeout(r, 3000));
      const s = await call('GET', '/assets/status');
      if (s.job?.id === job.id) continue;
      if (s.last?.id === job.id && !s.last.ok) throw new Error(`${id}: ${s.last.error}`);
      break;
    }
    const a = (await call('GET', '')).assets.find(x => x.id === id);
    console.log(`${id}: ${((Date.now() - t0) / 1000).toFixed(0)} s · ${a.candidates.filter(c => c.source === 'generated').map(c => `${c.id} ${c.width}×${c.height}`).join(', ')} · file ${a.file?.src}`);
  }
}

// ── the parts ──
const num = (d, about) => ({ kind: 'number', default: d, about }), list = (d, about) => ({ kind: 'list', default: d, about }), text = (d, about) => ({ kind: 'text', default: d, about });
const TYPES = {
  desk: { about: 'The desk: a wide sheet of cream graph paper, warm-grey lines every 20 mm.', size: [2400, 1600], params: { w: num(2400, 'width, mm'), d: num(1600, 'depth, mm'), cell: num(20, 'the grid, mm') }, channels: {} },
  sheet: {
    about: 'A generated sheet lying on the desk (paper, a card, a map, a blueprint, a photo print), cut out along its own torn edge, its words typed on it in code, a rubber stamp, a paper clip or a pin.',
    size: [300, 220],
    params: {
      img: text('', 'the picture asset (generated, cut out)'), w: num(300, 'width, mm'), ratio: num(.75, 'height over width (the picture\'s)'), lift: num(.6, 'mm above the desk (stacking)'),
      light: num(.86, 'how much of the light it takes back (1: as lit; under 1 keeps a pale picture from blowing out)'), border: num(0, 'a photo print\'s white border, mm (0: none)'), tone: num(0, '1: the picture as a halftone in black and warm white'),
      fields: list([], '[{at: [u, v] 0–1 of the sheet (left, baseline), text, px (capital height, mm), face: label|strong|code, col}] typed in order'),
      stamp: list([], '[text, sub, u, v, rotation°, px]: a rubber stamp'),
      clip: list([], '[u, v, rotation°]: a paper clip over its edge'), pin: list([], '[u, v]: a push pin'),
    },
    channels: { in: num(1, 'dropped onto the desk, 0 → 1'), type: num(1, 'its words typed, 0 → 1'), stamp: num(1, 'the stamp lands, 0 → 1') },
  },
  ink: { about: 'A marker stroke drawn by hand on the desk: a curve through its points with an open head, or a ring (head 0).', size: [200, 100], params: { pts: list([[0, 0], [100, 0]], '[[x, z]] mm from the node'), w: num(4, 'the stroke, mm'), col: text('', 'its colour'), head: num(1, '0: no head'), y: num(.3, 'mm above the desk') }, channels: { draw: num(1, 'drawn, 0 → 1') } },
  word: { about: 'A word written large in marker on the desk, revealed left to right, with an underline or two.', size: [160, 60], params: { text: text('', 'the word'), px: num(30, 'capital height, mm'), col: text('ink', 'its colour'), under: num(0, 'underlines: 0, 1 or 2'), face: text('strong', 'label|strong|numeral') }, channels: { draw: num(1, 'written, 0 → 1') } },
};

// ── the take ──
const RED = '#c0392b', YEL = '#e8b923', INK = '#1d1a17';
function take() {
  const L = 9, I = [], C = [];
  const node = (n) => I.push({ ch: {}, params: {}, ...n, at: { x: 0, y: 0, z: 0, ...n.at } });
  const keys = (target, channel, ks, e = 'eout') => C.push({ id: `${target}-${channel}`, target, verb: 'keys', channel, keys: ks.map(([t, v]) => [t / L, v]), start: { at: 0 }, length: L, by: 'hand', ease: e, moment: 'at-0' });
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
  const ratio = id => { const f = doc.assets?.find(a => a.id === id)?.file; return f ? +(f.height / f.width).toFixed(4) : .75; };
  node({ id: 'desk', type: 'desk', about: 'The graph-paper desk.' });
  // the edges: maps cut by the frame, the blueprint low right
  node({ id: 'map-east', type: 'sheet', about: 'A map cut by the right edge.', at: { x: 560, z: -40, rot: .1 }, params: { img: 'map-east', w: 380, ratio: ratio('map-east'), lift: .4, light: .74 } });
  node({ id: 'map-west', type: 'sheet', about: 'A map cut by the left edge, top.', at: { x: -600, z: -300, rot: -.14 }, params: { img: 'map-west', w: 420, ratio: ratio('map-west'), lift: .5 } });
  node({ id: 'blueprint', type: 'sheet', about: 'The plane blueprint, low right.', at: { x: 455, z: 290, rot: -.06 }, params: { img: 'blueprint', w: 420, ratio: ratio('blueprint'), lift: .7 } });
  node({ id: 'plant', type: 'sheet', about: 'The plant photo, low left.', at: { x: -575, z: 330, rot: .09 }, params: { img: 'plant-photo', w: 300, ratio: ratio('plant-photo'), lift: .9, border: 9 } });
  // the file: a sheet under it, the card, the portrait clipped on
  node({ id: 'under', type: 'sheet', about: 'A sheet under the card.', at: { x: -30, z: 12, rot: .035 }, params: { img: 'under-sheet', w: 470, ratio: ratio('under-sheet'), lift: 1.2 } });
  node({ id: 'card', type: 'sheet', about: 'The military file card, its words typed.', at: { x: -20, z: 0, rot: -.015 }, params: {
    img: 'file-card', w: 480, ratio: ratio('file-card'), lift: 1.8,
    fields: [
      { at: [.11, .2], text: 'MILITARY FILE', px: 15, face: 'code', col: INK },
      { at: [.11, .235], text: '________________________', px: 6, face: 'code', col: INK },
      { at: [.11, .4], text: 'Valery Faminsky', px: 12.5, face: 'code', col: INK },
      { at: [.11, .53], text: 'Born: May 15, 1914', px: 12.5, face: 'code', col: INK },
      { at: [.11, .66], text: 'Moscow, USSR', px: 12.5, face: 'code', col: INK },
    ],
    stamp: ['ARCHIVE', 'DOSSIER', .66, .8, -8, 21],
  } });
  node({ id: 'portrait', type: 'sheet', about: 'The portrait clipped to the card (a stand-in: a real person is always a real photo).', at: { x: 100, z: -40, rot: .045 }, params: { img: 'portrait', w: 150, ratio: ratio('portrait'), lift: 2.6, border: 7, tone: 1, clip: [.22, 0, 0] } });
  // the marks
  const ring = (cx, cz, rx, rz, turns = 1.08, tilt = -.08) => Array.from({ length: 26 }, (_, i) => { const a = -2.2 + i / 25 * turns * 6.283; return [+(cx + Math.cos(a) * rx * (1 + .04 * Math.sin(i))).toFixed(1), +(cz + Math.sin(a) * rz + Math.cos(a) * rx * tilt).toFixed(1)]; });
  node({ id: 'under-name', type: 'ink', about: 'The name underlined in red.', at: { x: 0, y: 0, z: 0 }, params: { pts: [[-205, -27], [-120, -25], [-35, -28]], w: 2.6, col: RED, head: 0, y: 2.4 } });
  node({ id: 'ring-year', type: 'ink', about: 'The year circled in red.', params: { pts: ring(-40, 5, 31, 12), w: 2.4, col: RED, head: 0, y: 2.4 } });
  node({ id: 'ring-city', type: 'ink', about: 'Moscow ringed in yellow.', params: { pts: ring(-146, 52, 78, 15, 1.05, .04), w: 3.2, col: YEL, head: 0, y: 2.4 } });
  node({ id: 'year', type: 'word', about: 'The year written large beside the card.', at: { x: -405, z: 20 }, params: { text: '1914', px: 34, col: INK, under: 2, face: 'strong' } });
  node({ id: 'year-arrow', type: 'ink', about: 'From the year to the line.', params: { pts: [[-348, 6], [-290, -4], [-219, 4]], w: 2.6, col: INK, y: 2.4 } });
  node({ id: 'city', type: 'word', about: 'The city written beside the card.', at: { x: -415, z: 142 }, params: { text: 'MOSCOW', px: 26, col: INK, face: 'strong' } });
  node({ id: 'city-arrow', type: 'ink', about: 'From the city to the line.', params: { pts: [[-400, 116], [-320, 90], [-222, 58]], w: 2.6, col: INK, y: 2.4 } });
  node({ id: 'ring-map', type: 'ink', about: 'A town ringed on the map.', params: { pts: ring(520, -190, 46, 30, 1.04), w: 3, col: YEL, head: 0, y: .9 } });
  node({ id: 'map-arrow', type: 'ink', about: 'From the card to the map.', params: { pts: [[255, -150], [330, -200], [450, -196]], w: 2.6, col: RED, y: 2.4 } });
  node({ id: 'camera', type: 'camera', about: 'From above, a slow push.', params: { orbit: [-10, 0, 10, 0, 74, 1650, 24] } });
  // timing (no voice in a lab: seconds)
  keys('under', 'in', [[0, 0], [.5, 1]]); keys('card', 'in', [[.15, 0], [.75, 1]]); keys('portrait', 'in', [[.5, 0], [1.1, 1]]);
  for (const [id, t] of [['map-west', 0], ['map-east', .1], ['blueprint', .25], ['plant', .35]]) keys(id, 'in', [[t, 0], [t + .6, 1]]);
  keys('card', 'type', [[1.2, 0], [4.6, 1]], 'linear');
  keys('under-name', 'draw', [[2.6, 0], [3.1, 1]]);
  keys('ring-year', 'draw', [[3.5, 0], [4, 1]]); keys('year-arrow', 'draw', [[4, 0], [4.4, 1]]); keys('year', 'draw', [[4.2, 0], [4.8, 1]]);
  keys('ring-city', 'draw', [[4.9, 0], [5.5, 1]]); keys('city', 'draw', [[5.4, 0], [6, 1]]); keys('city-arrow', 'draw', [[5.9, 0], [6.3, 1]]);
  keys('card', 'stamp', [[6.8, 0], [7.15, 1]]);
  keys('map-arrow', 'draw', [[7.4, 0], [7.8, 1]]); keys('ring-map', 'draw', [[7.8, 0], [8.3, 1]]);
  C.push({ id: 'cam', target: 'camera', verb: 'keys', channel: 'orbit', keys: [[0, [-10, 0, 10, 0, 74, 1650, 24]], [1, [10, 0, 0, 0, 78, 1450, 24]]], start: { at: 0 }, length: L, by: 'hand', ease: 'eio', moment: 'at-0' });
  return { scene: 'dossier', length: L, dim: '3d', transition: { kind: 'cut', length: 0 }, instances: I, clips: C, made: { by: 'hand', at: Date.now(), notes: 'The generated-props lab.' } };
}
function write() {
  const motion = readGraph(DIR, BOARD) ?? { version: 1, components: {}, sequences: {}, play: {} };
  motion.look = LOOK;
  motion.components = motion.components ?? {};
  for (const [type, def] of Object.entries(TYPES)) {
    if (!existsSync(path.join(MY, 'parts', type, `${type}.js`))) throw new Error(`parts/${type}/${type}.js is missing`);
    motion.components[type] = { ...def, code: { file: `parts/${type}/${type}.js` }, made: { by: 'hand', at: motion.components[type]?.made?.at ?? Date.now() } };
  }
  motion.sequences = { ...motion.sequences, [KEY]: take() };
  motion.play = { ...motion.play, dossier: KEY };
  writeGraph(DIR, BOARD, motion);
  console.log(`${KEY}: ${motion.sequences[KEY].instances.length} nodes · ${motion.sequences[KEY].clips.length} clips`);
}
async function frames(times) {
  const r = await fetch(`${API}/api/storyboards/${BOARD}/motion/${encodeURIComponent(KEY)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times, width: Number(process.env.WIDTH ?? 1600) }) });
  const j = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 900));
  mkdirSync(OUT, { recursive: true });
  if (j.warnings?.length) console.log('warnings:', JSON.stringify(j.warnings).slice(0, 900));
  for (const f of j.frames) {
    const file = path.join(OUT, `${f.t.toFixed(2).padStart(5, '0')}.jpg`);
    if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
    console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
  }
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'board') await board();
else if (cmd === 'gen') await gen(args);
else if (cmd === 'write') write();
else if (cmd === 'frames') await frames(args.length ? args.map(Number) : [1, 3, 5, 9]);
else console.log('node scripts/dossier-lab.mjs board · gen [asset…] · write · frames [t…]');
