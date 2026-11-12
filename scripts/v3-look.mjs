#!/usr/bin/env node
// Every Programming Language Explained v3 (15-minute rewrite): the board's turn of the Teardown look, as data in the repo.
// Blueprint paper (creator, 2026-11-12): a saturated blue sheet with a faint pale grid, real hardware in its own colours,
// pale ink line drawings and flat filled illustrations on the blue, explanation facing the screen, labels on their faces.
// The code is scripts/v3-look-turn.js (helpers the board owns over the look); palette and tune are here.
//
//   node scripts/v3-look.mjs apply     keep it as the board's turn of the look (the turn it had is kept to go back to)
import { readFileSync } from 'node:fs';
import path from 'node:path';

const BOARD = 'every-programming-language-explained-v3';
const API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

export const PALETTE = {
  // the desk: blueprint blue, pale ink
  paperHi: '#5e90cf', paper: '#2c5ca6', paperEdge: '#0e2561', shadow: '#0b1d48', grid: '#4a6fae', grid5: '#5579b6',
  ink: '#f2f6fc', inkSoft: '#c4d4eb', inkFaint: '#8aa6cf', chalk: '#f2f6fc', chalkSoft: '#c4d4eb', edge: '#1b2b44', xline: '#f2f6fc',
  // white cards and flat filled illustrations (their type is navy)
  card: '#f4f7fb', cardSide: '#c3d0e3', cardInk: '#16345f', disc: '#0f1c30',
  fill: '#eaf0f8', fillShade: '#c7d5e9', fillLine: '#16345f',
  // meaning, bright enough on blue
  signal: '#ff6340', signalHot: '#ff9a80', signalSoft: '#ffd0c4', hero: '#ff6340', heroSide: '#d9472a',
  wrong: '#ff5a5a', wrongSoft: '#ffcac6', right: '#3fd68b', rightSoft: '#c9f2dc', blue: '#6fd0ff', blueSoft: '#cdeeff',
  // hardware (Finish B, kept): a green logic board, black chips and memory, a light phone shell
  board: '#4a7457', boardSide: '#33533e', boardRim: '#5a8667', trace: '#6e9e7b', mask: '#43694f', via: '#9fbfa8', pad: '#d8b25a',
  alu: '#d2d6db', aluSide: '#a2a7ae', aluDark: '#7c8189', glass: '#dfe7ec', bezel: '#14161a',
  siliconSide: '#3f4550', coreSide: '#7f8894', memorySide: '#9a9fa6', batterySide: '#33363c', partSide: '#141518',
  silicon: '#5e6674', siliconTop: '#8c95a3', core: '#c6ccd4', cache: '#7d8796', memory: '#2f3238', memoryInk: '#e6e7e9',
};
export const TUNE = {
  edge: 0, shadow: .36, shadowSoft: 6, ao: .45, aoRadius: 7,
  sun: 2.5, sky: .95, back: .55, skyColor: '#f6f8ff', groundColor: '#5c6370', sunColor: '#fff1df', backColor: '#cfe0ff', env: .75,
  roughness: .5, metalness: .1, glow: .9, vignette: 0, fogNear: 6000, fogFar: 14000, grain: 0, mottle: 0, speck: 0, hatch: 0, wobble: 0,
  // the paper-cut ridges: their middle, the view direction they face (yaw), a layer's depth, how wavy their edges are,
  // how many layers span light to deep; the relief's strength and grain size (mm)
  // the backdrop: which one (0 royal glow, 1 paper ridges, 2 grain split, 3 halftone, 4 aurora grain, 5 HUD, 6 fluted
  // glass; the knobs panel lists them by name), and how much film grain the grained ones carry
  backdrop: 1, backdropGrain: .5, backdropNames: 'Royal glow|Paper ridges|Grain split|Halftone|Aurora grain|HUD crosshairs|Fluted glass',
  poolX: 110, poolZ: 0, ridgeYaw: 35, ridgeBand: 640, ridgeWave: 640, ridgeLayers: 6, relief: 3.2, grainSize: 11,
  // the grade at the frame's end
  sat: 1.1, con: 1.06,
};

if (process.argv[2] === 'apply') {
  const code = ['scripts/v3-look-turn.js', 'scripts/v3-look-page.js'].map(f => readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  const r = await fetch(`${API}/api/storyboards/${BOARD}/motion/look/apply`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ look: { palette: PALETTE, tune: TUNE, code }, name: 'Blueprint: blue paper, real hardware, pale ink' }) });
  const t = await r.text();
  console.log(r.status, t.slice(0, 600));
} else console.log('node scripts/v3-look.mjs apply');
