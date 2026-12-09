#!/usr/bin/env node
// Roman Space Telescope explainer (board roman-telescope; look library/looks3d/deep-space-hud, from the creator's
// keyframes scenes/refs/roman-ref-01…08; plans docs/roman-telescope/plans/). Every scene is its own take
// (scripts/roman/sc<nn>.mjs) with its HUD as the take's overlay, played on its scene.
//
//   node --import tsx scripts/roman.mjs init                      the board's motion project (once) and its rules
//   node --import tsx scripts/roman.mjs parts [type…] [--force]   part.json for each part in TYPES
//   node --import tsx scripts/roman.mjs write <nn…>               stage scenes by number (01, 05) and play them
//   node --import tsx scripts/roman.mjs frames <take|nn> [t…]     draw moments → renders/roman/<take>/
//   node --import tsx scripts/roman.mjs strip <take|nn> [step] [t0] [t1]   a contact sheet: a frame every step s, each
//                                                                 with its time and the words said
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { readGraph, writeGraph, writeProject, safeName } from '../tools/motion/project-files.ts';
import { TYPES } from './roman/types.mjs';
import { BOARD, take, finish, voiceWords } from './roman/stage.mjs';

// the scenes, in the video's order
export const SCENES = ['nine-hours', 'the-spy-mirror', 'one-chip', 'eighteen-chips', 'infrared', 'cold', 'mosaic', 'the-link', 'why-wide', 'callback'];
const nn = (k) => String(k).padStart(2, '0'), keyOf = (n) => `${SCENES[n - 1]}@hud`;

const API = process.env.API ?? 'http://127.0.0.1:5845', ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'storyboards/motion'), MY = path.join(DIR, BOARD), OUT = path.join(ROOT, 'renders/roman');
const LATEST = path.join(ROOT, 'blender/models/roman/latest.json');
const models = () => (existsSync(LATEST) ? JSON.parse(readFileSync(LATEST, 'utf8')) : {});
const post = async (url, body) => { const r = await fetch(`${API}${url}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${url}: ${r.status} ${JSON.stringify(j).slice(0, 600)}`); return j; };

function init() {
  if (!existsSync(path.join(MY, 'project.json'))) {
    writeProject(MY, { version: 1, look: { library: 'deep-space-hud', version: 'v1', dim: '3d' }, components: {}, sequences: {}, play: {} });
    console.log('project written');
  }
  const rules = path.join(MY, 'look/rules.json');
  if (!existsSync(rules)) { mkdirSync(path.dirname(rules), { recursive: true }); writeFileSync(rules, `${JSON.stringify(RULES, null, 1)}\n`); console.log('rules written'); }
}
// the creator's keyframes (2026-12-08) and the staging plans' world (2026-12-09), as the rules a chat, a fixer and a
// reviewer work from
const RULES = {
  about: 'The Roman Space Telescope explainer: rendered hardware and NASA\'s real pictures in a deep navy void, read through a thin cyan HUD. The creator\'s keyframes are the target (scenes/refs/roman-ref-01…08.jpg); the plans are docs/roman-telescope/plans/.',
  colour: [
    'The ground is deep navy #060C17, lifting to #0E1B2E behind the subject and falling to near-black at the edges. No stars in the void: stars come only from NASA\'s pictures.',
    'Where hardware stands, a faint cyan floor grid (#1F4766, minors #163550) fades in and out with distance.',
    'Cyan #42C8F5 is Roman and the HUD. Amber #FFB347 is Hubble. Pale grey #8FA3B8 is the earlier telescopes. Heat orange #FF6A3D and ice #7FD4FF only for temperature (scene 06). Light\'s own colours (#7A5CFF → #2FA8FF → #C8321E) only on the light wave in scene 05. Nothing else is red.',
    'Metals are grey-teal (#3C5454 … #6C9CB4) with pale-cyan highlights; warm colour comes only from the pictures and from gold or copper parts.',
  ],
  material: [
    'Hardware is the Blender models (blender/models/roman/latest.json) at real size, repainted by material name (the look\'s SKIN): mirrors silver, detectors deep blue under an iridescent film, copper, gold leads, white for Roman\'s shell.',
    'NASA\'s pictures are planes that show their own colours: as the subject a picture fills the frame and drifts no more than 3% in 10 s; as an inset it sits in a thin cyan frame with corner brackets.',
  ],
  type: [
    'The HUD is drawn flat over the picture, in frame px of 1600 × 900; nothing within 96 px of an edge.',
    'A name tag is a frosted dark-glass box (#091626 at 74%) with a 1.5 px outline and corner brackets; the name in white heavy semi-condensed caps (Archivo 700, 34 px), a value line in small caps (24 px); a 1.6 px leader to a dot on the thing named. Tags never cross their subject.',
    'The counter (one big figure) is right-aligned to x 1500 between y 225 and 375, Archivo 800 at 104 px (72 px past 9 characters), with a small-caps label above saying what it counts; it rolls up and lands on its word.',
    'The goal note: a small title HOW with two glass slots 340 × 80 centred at x 400 and 760, y 160, each with a tick box.',
    'Words on screen are names, numbers and terms only; no sentence of the narration appears as a caption; nothing under 20 px.',
  ],
  staging: [
    'Each scene is one take; takes join by a continuous picture, a dissolve or a dive into a point of the last frame; no hard cuts inside a take.',
    'One big event at a time; the subject central and the largest thing in frame; two-shots of the two mirrors take 50% of the width, centred (760, 540), clear of the counter.',
    'The footprint (scenes 04, 07, 09) is one shape: a flat rounded rectangle, 2 : 1, 18 faint cells, a 2 px cyan outline, no fill wherever amber sits on it.',
    'No people, no hands: machines move by themselves.',
  ],
};

function parts(names, force) {
  const want = names.length ? names : Object.keys(TYPES);
  for (const type of want) {
    const def = TYPES[type]; if (!def) throw new Error(`no type ${type}`);
    const dir = path.join(MY, 'parts', type), file = path.join(dir, 'part.json');
    if (!existsSync(path.join(dir, `${type}.js`))) { console.log(`${type}: no code yet (parts/${type}/${type}.js), skipped`); continue; }
    if (existsSync(file) && !force) continue;
    const was = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
    const out = { $name: type, about: def.about, size: def.size ?? [200, 200], params: def.params ?? {}, channels: def.channels ?? {}, code: { file: `parts/${type}/${type}.js` }, made: was?.made ?? { by: 'hand', at: Date.now() } };
    writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
    console.log(`${type}: part.json written`);
  }
  const pj = path.join(MY, 'project.json'), proj = JSON.parse(readFileSync(pj, 'utf8'));
  proj.components.order = Object.keys(TYPES).filter(t => existsSync(path.join(MY, 'parts', t, 'part.json')));
  writeFileSync(pj, `${JSON.stringify(proj, null, 1)}\n`);
  writeGraph(DIR, BOARD, readGraph(DIR, BOARD));
}
function writeTake(key, seq, overlay, play) {
  const motion = readGraph(DIR, BOARD); if (!motion) throw new Error(`no motion graph for ${BOARD}`);
  if (overlay) {
    const file = `takes/${safeName(key)}/overlay.js`, at = path.join(MY, file);
    mkdirSync(path.dirname(at), { recursive: true }); writeFileSync(at, overlay); seq.overlay = { file };
  }
  motion.sequences = motion.sequences ?? {}; motion.sequences[key] = seq;
  if (play) motion.play = { ...motion.play, ...Object.fromEntries((seq.span ?? [seq.scene]).map(s => [s, key])) };
  writeGraph(DIR, BOARD, motion);
  console.log(`${key}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s`);
}
async function frames(key, times, dir) {
  const out = dir ?? path.join(OUT, key.replace(/[@/]/g, '_')); mkdirSync(out, { recursive: true });
  const files = [];
  for (let i = 0; i < times.length; i += 12) {
    const j = await post(`/api/storyboards/${BOARD}/motion/${encodeURIComponent(key)}/frames`, JSON.stringify({ times: times.slice(i, i + 12), width: Number(process.env.WIDTH ?? 1600) }));
    if (j.warnings?.length) console.log('warnings:', JSON.stringify(j.warnings).slice(0, 1500));
    for (const f of j.frames) {
      const file = path.join(out, `${f.t.toFixed(2).padStart(6, '0')}.jpg`);
      if (f.jpeg) { writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64')); files.push(file); }
      console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
    }
  }
  return files;
}
const keyArg = (a) => (/^\d+$/.test(a) ? keyOf(Number(a)) : a);

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'init') init();
else if (cmd === 'parts') parts(args.filter(a => !a.startsWith('--')), args.includes('--force'));
else if (cmd === 'frames') await frames(keyArg(args[0]), args.slice(1).map(Number));
else if (cmd === 'write') {
  for (const a of args.filter(a => !a.startsWith('--'))) {
    const n = Number(a), id = SCENES[n - 1]; if (!id) throw new Error(`no scene ${a}`);
    const X = take({ ROOT, scenes: [id], models: models() }), m = await import(`./roman/sc${nn(n)}.mjs?${Date.now()}`), notes = m.build(X), { seq, overlay } = finish(X, notes, m.options ?? {});
    writeTake(keyOf(n), seq, overlay, true);
  }
}
else if (cmd === 'strip') {
  // a contact sheet of a take: a frame every `step` seconds, each with its time and the words said round it
  const [a, stepArg, t0Arg, t1Arg] = args, key = keyArg(a), step = Number(stepArg) || 1.5;
  const seq = readGraph(DIR, BOARD).sequences[key]; if (!seq) throw new Error(`no take ${key}`);
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8')), scenes = (seq.span ?? [seq.scene]).map(id => doc.scenes.find(s => s.id === id));
  const V = voiceWords(ROOT, scenes), words = Object.values(V).flat().sort((p, q) => p.t - q.t);
  const t0 = Number(t0Arg) || 0, t1 = Math.min(Number(t1Arg) || seq.length, seq.length), times = []; for (let t = t0; t < t1 - .02; t += step) times.push(+t.toFixed(2));
  const dir = path.join(OUT, 'strip', key.replace(/[@/]/g, '_')); mkdirSync(dir, { recursive: true });
  const saved = process.env.WIDTH; process.env.WIDTH = process.env.WIDTH ?? '960';
  const files = await frames(key, times, dir); process.env.WIDTH = saved ?? '';
  const labels = times.map(t => `${t.toFixed(1)}s  ${words.filter(w => w.t >= t - .15 && w.t < t + step - .15).map(w => w.said).join(' ').slice(0, 70)}`);
  const sheet = path.join(OUT, 'strip', `${key.replace(/[@/]/g, '_')}-${t0.toFixed(0)}-${t1.toFixed(0)}.jpg`);
  execFileSync(path.join(process.env.HOME, '.local/imagegen/.venv/bin/python'), [path.join(ROOT, 'scripts/uth/sheet.py'), sheet, String(process.env.COLS ?? 3), JSON.stringify(files), JSON.stringify(labels)], { stdio: 'inherit' });
  console.log(sheet);
}
else console.log('init · parts [type…] [--force] · write <nn…> · frames <take|nn> [t…] · strip <take|nn> [step] [t0] [t1]');
