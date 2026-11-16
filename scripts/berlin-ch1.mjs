#!/usr/bin/env node
// The Blind Photographer of Berlin, chapter 1 "The box" (scenes listing … unlike-textbooks, 0–111.5 s) as one shot on a
// graph-paper desk, matched to the creator's Vox references (2026-11-16: near-white graph paper, aged photos and paper
// cut from their ground, pale yellow sticky notes in black marker, red marker only where something is ringed, struck or
// pointed at) and to the chapter's Gemini stills (scene01 folder: the auction, 0 results, the box, the magnifier, the
// autobiography). Every paper prop is generated on this Mac (tools/imagegen.ts); photos are the board's real 1945
// pictures; the Google logo is the real one; every word on paper is typed or written in code.
//
//   node scripts/berlin-ch1.mjs gen [asset…]       generate the props through the API (each kept as an asset)
//   node scripts/berlin-ch1.mjs write              write the take (box@collage, span: the chapter) and play it
//   node scripts/berlin-ch1.mjs frames [t…]        draw it at moments (seconds into the chapter) → renders/berlin/ch1
//   node scripts/berlin-ch1.mjs sfx                move the scenes' sound cues onto their words
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';

const BOARD = 'the-blind-photographer-of-berlin', CHAPTER = 'box', KEY = 'box@collage';
const API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'storyboards/motion'), MY = path.join(DIR, BOARD), OUT = path.join(ROOT, 'renders/berlin/ch1');
const LOOK3D = { library: 'cream-studio', version: 'v1', dim: '3d', system: { id: 'studio', theme: 'berlin', fonts: ['marker', 'hand', 'plexcyr'] } };

async function call(method, p, body) {
  const r = await fetch(`${API}/api/storyboards/${BOARD}${p}`, { method, headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${p}: ${j.error ?? r.status}`);
  return j;
}

// ── the props, every one generated (none is a real person, logo or product) ──
const PICTURES = {
  'printer-paper': { name: 'Printer paper', kind: 'paper', size: [1152, 832], prompt: 'A blank sheet of slightly off-white printer paper, a few soft creases, one corner slightly curled' },
  'sticky-note': { name: 'Sticky note', kind: 'paper', size: [1024, 1024], prompt: 'A single blank square sticky note of pale lemon yellow matte paper, lying perfectly flat, no curl, no shadow' },
  'kraft-tag': { name: 'Kraft tag', kind: 'object', size: [1152, 768], prompt: 'A blank brown kraft paper luggage tag with a round reinforced hole near its left end and a short loop of white cotton string through the hole, lying flat' },
  'photo-card': { name: 'Photo card', kind: 'paper', size: [1024, 832], prompt: 'A blank card of thick aged cream photographic paper, worn soft edges, faint brown spots, a few tiny creases' },
  'index-card': { name: 'Index card', kind: 'paper', size: [1152, 704], prompt: 'A blank old index card, off-white with faint pale blue ruled lines and one red line near the top, slightly worn edges' },
  'postcard-back': { name: 'Postcard back', kind: 'paper', size: [1152, 768], prompt: 'The blank back of an old 1940s postcard, aged cream card, a thin printed dividing line down the middle and an empty stamp box in the top right corner, no writing' },
  'archive-box': { name: 'Archive box', kind: 'object', size: [1024, 1024], prompt: 'An open brown cardboard archive box seen straight from above, packed tight with rows of small upright cream paper envelopes standing on their edges' },
  'negative-envelope': { name: 'Negative envelope', kind: 'paper', size: [1152, 896], prompt: 'A small blank old paper envelope for film negatives, cream acid-free paper, its flap open, slightly worn' },
  'magnifying-glass': { name: 'Magnifying glass', kind: 'object', size: [1024, 1024], prompt: 'A vintage magnifying glass with a round brass rim and a dark wooden handle, the lens perfectly clear glass' },
  'thick-glasses': { name: 'Thick glasses', kind: 'object', size: [1152, 768], prompt: 'A pair of old 1930s eyeglasses with heavy round dark frames and very thick lenses, temples folded' },
  'pen': { name: 'Pen', kind: 'object', size: [1280, 512], prompt: 'A dark navy blue ballpoint pen with a silver clip, lying flat' },
  'notebook-scrap': { name: 'Notebook scrap', kind: 'paper', size: [1024, 768], prompt: 'A torn piece of lined notebook paper with a ragged torn edge along its top, faint blue ruled lines, completely blank' },
  'typed-page': { name: 'Typed page', kind: 'paper', size: [832, 1152], prompt: 'A blank sheet of old thin typewriter paper, yellowed with age, soft creases, faint stains, completely blank' },
  'map-of-europe': { name: 'Map of Europe', kind: 'map', size: [1152, 896], prompt: 'an old printed 1940s political map of Europe, countries in soft muted pastel colours, fine borders, rivers and coastlines' },
  'textbook-page': { name: 'Textbook page', kind: 'paper', size: [832, 1152], prompt: 'A single blank page torn from an old school book, aged cream paper, a ragged torn left edge, completely blank' },
  'kraft-envelope': { name: 'Kraft envelope', kind: 'paper', size: [1024, 768], prompt: 'An old brown kraft paper document envelope, slightly creased, blank' },
};
async function gen(ids) {
  for (const id of ids.length ? ids : Object.keys(PICTURES)) {
    const P = PICTURES[id];
    let doc = await call('GET', '');
    if (!doc.assets?.some(a => a.id === id)) {
      const known = new Set((doc.assets ?? []).map(a => a.id));
      doc = await call('POST', '/assets/change', { add: { name: P.name, kind: 'illustration', format: P.kind === 'map' || P.kind === 'paper' || P.kind === 'object' ? 'png' : 'jpg', description: P.prompt, query: P.name, scenes: [] } });
      const made = doc.assets.find(a => !known.has(a.id));
      if (made.id !== id) throw new Error(`asset id ${made.id}, wanted ${id}: rename it in PICTURES`);
    }
    const t0 = Date.now(), job = await call('POST', '/assets/generate', { asset: id, kind: P.kind, prompt: P.prompt, n: P.n ?? 2, ...(P.size && { size: P.size }) });
    for (;;) {
      await new Promise(r => setTimeout(r, 3000));
      const s = await call('GET', '/assets/status');
      if (s.job?.id === job.id) continue;
      if (s.last?.id === job.id && !s.last.ok) { console.log(`${id}: FAILED ${s.last.error}`); break; }
      break;
    }
    const a = (await call('GET', '')).assets.find(x => x.id === id);
    console.log(`${id}: ${((Date.now() - t0) / 1000).toFixed(0)} s · ${(a.candidates ?? []).filter(c => c.source === 'generated').map(c => `${c.id} ${c.width}×${c.height}`).join(', ')}`);
  }
}

// the scenes' sound cues moved onto their words (berlin-ch1-take.mjs sfxPlan), each scene one edit of the plan
async function sfx() {
  const plan = (await import('./berlin-ch1-take.mjs')).sfxPlan({ ROOT, BOARD, CHAPTER });
  let doc = await call('GET', '');
  for (const [id, times] of Object.entries(plan)) {
    const s = doc.scenes.find(x => x.id === id), cues = s.sfx ?? [];
    if (cues.length !== times.length) throw new Error(`${id}: ${cues.length} cues, ${times.length} times`);
    const next = cues.map((c, i) => [+(times[i] - s.start).toFixed(2), c[1], ...(c[2] ? [c[2]] : [])]);
    if (next.some((c, i) => i && c[0] < next[i - 1][0])) throw new Error(`${id}: the times fall out of the cues' order`);
    if (next.every((c, i) => c[0] === cues[i][0])) { console.log(`${id}: already on its words`); continue; }
    doc = await call('POST', '/edit', { revision: doc.review?.revision ?? 0, scene: id, edit: { sfx: next }, note: 'Sound effects moved onto their words (they all sat at the scene\'s first second).' });
    doc = doc.doc ?? await call('GET', '');
    console.log(`${id}: ${next.map(c => `${c[0]}s ${c[1].slice(0, 28)}`).join(' · ')}`);
  }
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'gen') await gen(args);
else if (cmd === 'sfx') await sfx();
else if (cmd === 'write') (await import('./berlin-ch1-take.mjs')).write({ readGraph, writeGraph, DIR, MY, BOARD, KEY, CHAPTER, LOOK3D, ROOT });
else if (cmd === 'frames') (await import('./berlin-ch1-take.mjs')).frames({ API, BOARD, KEY, OUT, times: args.map(Number) });
else console.log('node scripts/berlin-ch1.mjs gen [asset…] · write · frames [t…] · sfx');
