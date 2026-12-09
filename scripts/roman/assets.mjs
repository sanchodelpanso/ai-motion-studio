#!/usr/bin/env node
// The Roman explainer's pictures as the board's assets (NASA's first images, Hubble's Mystic Mountain pair, the Moon and
// Earth maps), so the 3D look can draw them (globalThis.__ASSETS). Read, add, write back through the API: the board keeps
// its voice timing (never re-run scripts/roman/board.mjs). Run once; it replaces only the entries it owns.
//   node scripts/roman/assets.mjs
import { statSync } from 'node:fs';
import path from 'node:path';

const API = process.env.API ?? 'http://127.0.0.1:5845', BOARD = 'roman-telescope';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const NASA = 'NASA, STScI, Caltech/IPAC';
const PICS = [
  ['carina', 'Carina Nebula (Roman)', 5000, 3109, `Roman's first-images mosaic of the Carina Nebula Complex (2026-12-07). Credit: ${NASA}.`],
  ['milky-way-core', 'Milky Way core (Roman)', 3000, 3317, `Roman's mosaic of the Milky Way's core: 28 fields, about 300 million stars. Credit: ${NASA}.`],
  ['lmc', 'Large Magellanic Cloud (Roman)', 4000, 2388, `Roman's Large Magellanic Cloud core (about 28 h, 8 filters, 2.5 TB). Credit: ${NASA}.`],
  ['abell-3128', 'Abell 3128 (Roman)', 6000, 4064, `Roman's galaxy cluster Abell 3128: a field of far galaxies. Credit: ${NASA}.`],
  ['mystic-visible', 'Mystic Mountain, visible (Hubble)', 1412, 1845, 'Hubble WFC3, visible light: a dust pillar in Carina (left half of heic1007b). Credit: NASA, ESA, M. Livio and the Hubble 20th Anniversary Team (STScI); CC BY 4.0.'],
  ['mystic-infrared', 'Mystic Mountain, infrared (Hubble)', 1412, 1845, 'Hubble WFC3, infrared: the same pillar (right half of heic1007b). Credit: NASA, ESA, M. Livio and the Hubble 20th Anniversary Team (STScI); CC BY 4.0.'],
  ['moon', 'Moon colour map', 2048, 1024, "The Moon's colour map, equirectangular (LRO). Credit: NASA's Scientific Visualization Studio, CGI Moon Kit."],
  ['earth', 'Earth, Blue Marble (December)', 5400, 2700, 'Blue Marble Next Generation, December 2004, with ocean depths; equirectangular, u = 0 at 180° W. Credit: NASA Earth Observatory (Reto Stöckli).'],
];

const get = await fetch(`${API}/api/storyboards/${BOARD}`); if (!get.ok) throw new Error(`GET ${get.status}`);
const doc = await get.json(), board = doc.storyboard ?? doc;
const now = Date.now(), mine = new Set(PICS.map(p => p[0]));
const assets = (board.assets ?? []).filter(a => !mine.has(a.id));
for (const [id, name, width, height, description] of PICS) {
  const src = `scenes/assets/${BOARD}/${id}.jpg`, bytes = statSync(path.join(ROOT, src)).size;
  assets.push({ id, name, kind: 'photo', description, scenes: [], format: 'jpg', query: name, status: 'accepted', by: 'model', at: now,
    file: { src, mime: 'image/jpeg', width, height, bytes, how: 'download', at: now } });
}
board.assets = assets;
const put = await fetch(`${API}/api/storyboards/${BOARD}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(board) });
console.log('PUT', put.status, (await put.text()).slice(0, 200));
console.log('duration', board.duration, 'voice', board.voice ? 'kept' : 'MISSING', 'assets', assets.length);
