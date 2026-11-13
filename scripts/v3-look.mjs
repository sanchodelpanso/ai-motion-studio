#!/usr/bin/env node
// Every Programming Language Explained v3 (15-minute rewrite): the board's turn of the Teardown look, as data in the repo.
// Field manual (creator, 2026-11-13: their 10 s animation and the "anatomy of a phone" page for palette, details and
// style; the second picture for the plain server and the boxed tags): cream paper, every part inked with one dark line,
// a muted green board with gold traces, a slate case, orange for the like, teal for the network.
// The code is scripts/v3-look-turn.js (helpers the board owns over the look); palette and tune are here.
//
//   node scripts/v3-look.mjs apply     keep it as the board's turn of the look (the turn it had is kept to go back to)
import { readFileSync } from 'node:fs';
import path from 'node:path';

const BOARD = 'every-programming-language-explained-v3';
const API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

export const PALETTE = {
  // the desk (creator, 2026-11-13: the video's palette and the anatomy page's): warm cream paper, dark ink
  paperHi: '#f7f2e2', paper: '#efe8d4', paperEdge: '#e4dbc3', shadow: '#4a4334', grid: '#e1d9c4', grid5: '#d4cab1',
  ink: '#26282c', inkSoft: '#5c5f66', inkFaint: '#a39d8e', chalk: '#26282c', chalkSoft: '#5c5f66', edge: '#25272a', crease: '#ffffff', xline: '#2c2e33',
  // tags and cards: a cream card, a thin dark rule, dark type
  card: '#fbf8ef', cardSide: '#ddd5c2', cardInk: '#26282c', disc: '#26282c',
  fill: '#f7f2e4', fillShade: '#e3dbc6', fillLine: '#26282c',
  // meaning: orange the like and now (the video's coral), teal the network (the packet, the server answering)
  signal: '#ff6a3d', signalHot: '#ffa27f', signalSoft: '#ffd6c4', hero: '#ff6a3d', heroSide: '#d94f28',
  net: '#2fd3b0', netHot: '#a6f3e0',
  wrong: '#d9473b', wrongSoft: '#f3c9c2', right: '#3a9a63', rightSoft: '#cfe8d6', blue: '#4f7fae', blueSoft: '#d3e0ee',
  // hardware: a slate-teal board with fine traces and gold pads (the creator's board picture, 2026-11-13), slate case, charcoal chips
  board: '#3e5250', boardSide: '#2b3a39', boardRim: '#4d6461', trace: '#5f7c78', mask: '#3a4d4b', via: '#a3b8b3', pad: '#cfae68',
  alu: '#cfd2d4', aluSide: '#a3a8ab', aluDark: '#7c8287', glass: '#dfe5e6', bezel: '#17191b',
  case: '#69757b', caseSide: '#535e64',
  siliconSide: '#3f4550', coreSide: '#7f8894', memorySide: '#9a9fa6', batterySide: '#33363c', partSide: '#141518',
  silicon: '#5e6674', siliconTop: '#8c95a3', core: '#c6ccd4', cache: '#7d8796', memory: '#2f3238', memoryInk: '#e6e7e9',
  // the server stack (image 2's plain charcoal units)
  server: '#454d51', serverSide: '#383f43', serverFace: '#3d4549', serverMesh: '#23292c',
};
export const TUNE = {
  // flat illustration: an even soft light, one dark ink line round every part, matte faces, a close soft shadow
  edge: 1, inkWidth: 1.35, inkDark: 0, edgeDark: 0, edgeDarkJump: 0, edgeLight: 0,
  shadow: .2, shadowSoft: 8, ao: .3, aoRadius: 6,
  sun: 1.35, sky: 1.85, back: .3, skyColor: '#fbf7ee', groundColor: '#d8cfba', sunColor: '#fffaf0', backColor: '#eef2ff', env: .3,
  roughness: .82, metalness: .05, glow: 1.3, vignette: 0, fogNear: 6000, fogFar: 14000, grain: 0, mottle: 0, speck: 0, hatch: 0, wobble: 0,
  // the backdrop: which one (0 royal glow, 1 paper ridges, 2 grain split, 3 halftone, 4 aurora grain, 5 HUD, 6 fluted
  // glass, 7 cream paper; the knobs panel lists them by name), and how much film grain the grained ones carry
  backdrop: 7, backdropGrain: .35, backdropNames: 'Royal glow|Paper ridges|Grain split|Halftone|Aurora grain|HUD crosshairs|Fluted glass|Cream paper',
  // the paper-cut ridges (backdrop 1): their middle, the view direction they face (yaw), a layer's depth, how wavy their
  // edges are, how many layers span light to deep; the relief's strength and grain size (mm)
  poolX: 110, poolZ: 0, ridgeYaw: 35, ridgeBand: 640, ridgeWave: 640, ridgeLayers: 6, relief: 3.2, grainSize: 11,
  // the grade at the frame's end
  sat: 1, con: 1,
};

if (process.argv[2] === 'apply') {
  const code = ['scripts/v3-look-turn.js', 'scripts/v3-look-page.js'].map(f => readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  const r = await fetch(`${API}/api/storyboards/${BOARD}/motion/look/apply`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ look: { palette: PALETTE, tune: TUNE, code }, name: 'Field manual: cream paper, inked parts, teal network' }) });
  const t = await r.text();
  console.log(r.status, t.slice(0, 600));
} else console.log('node scripts/v3-look.mjs apply');
