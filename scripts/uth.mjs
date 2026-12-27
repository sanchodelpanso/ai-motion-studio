#!/usr/bin/env node
// Under the Hood, episode 1: The Entire Backend, Explained by One Taxi Ride (board uth-1-backend, look
// library/looks3d/ceramic-drafting, refs docs/under-the-hood/ep1/refs, plan docs/under-the-hood/ep1/plan.md).
// Every scene is its own take on a clean sheet (scripts/uth/sc<nn>.mjs), played on its scene.
//
//   node --import tsx scripts/uth.mjs init                      the board's motion project (once) and its rules
//   node --import tsx scripts/uth.mjs parts [type…] [--force]   part.json for each object in TYPES
//   node --import tsx scripts/uth.mjs write <nn…>               stage scenes by number (01, 05, 17) and play them
//   node --import tsx scripts/uth.mjs frames <take> [t…]        draw moments → renders/uth/<take>/
//   node --import tsx scripts/uth.mjs strip <take> [step] [t0] [t1]   a contact sheet: a frame every step s, each with
//                                                               its time and the words said
//   node --import tsx scripts/uth.mjs solo <type> [params json] [span mm] [channels json] [rig]   one object alone
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { readGraph, writeGraph, writeProject } from '../tools/motion/project-files.ts';
import { TYPES } from './uth/types.mjs';
import { BOARD, take, finish, voiceWords, view } from './uth/stage.mjs';

// the scenes, in the video's order: number → [scene id, the take's key]
export const SCENES = ['two-taps', 'flexcoin', 'the-question', 'the-request', 'one-door', 'who-are-you', 'the-code', 'seventeen-thousand', 'three-seconds', 'quarters',
  'everyone-reads', 'four-errands', 'the-line', 'double-tap', 'both-free', 'smaller-gap', 'one-row', 'who-tapped-first', 'pull-back', 'final-answer'];
const nn = (k) => String(k).padStart(2, '0'), keyOf = (n) => `sc${nn(n)}@sheet`;

const API = process.env.API ?? 'http://127.0.0.1:5845', ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'storyboards/motion'), MY = path.join(DIR, BOARD), OUT = path.join(ROOT, 'renders/uth');
const LATEST = path.join(ROOT, 'blender/models/uth/latest.json');
const models = () => (existsSync(LATEST) ? JSON.parse(readFileSync(LATEST, 'utf8')) : {});
const post = async (url, body) => { const r = await fetch(`${API}${url}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${url}: ${r.status} ${JSON.stringify(j).slice(0, 600)}`); return j; };

function init() {
  if (!existsSync(path.join(MY, 'project.json'))) {
    writeProject(MY, { version: 1, look: { library: 'ceramic-drafting', version: 'v1', dim: '3d', system: { id: 'studio', theme: 'vibelens', fonts: ['mona'] } }, components: {}, sequences: {}, play: {} });
    console.log('project written');
  }
  const rules = path.join(MY, 'look/rules.json');
  if (!existsSync(rules)) { mkdirSync(path.dirname(rules), { recursive: true }); writeFileSync(rules, `${JSON.stringify(RULES, null, 1)}\n`); console.log('rules written'); }
}
// the creator's style spec (2026-12-03), as the rules a chat, a fixer and a reviewer work from
const RULES = {
  about: 'Under the Hood, episode 1. A studio product render on a drafting sheet; the creator\'s reference sheets are the target (docs/under-the-hood/ep1/refs).',
  colour: [
    'The sheet is warm paper #F4F2EC with a square grid (major #D6D2C8, minor #E7E4DC); never pure white.',
    'Hardware is matte off-white ceramic #ECEAE3; what stores for good (Postgres) is heavier stone #D1CDC3; machined steel #4A4E57.',
    'Type is ink #1B1E23; small telemetry is #6C727D.',
    'Teal #1E9B8A means valid, active, healthy, and rider 4821. Nothing else is teal.',
    'Crimson #D94848 means a fault, a block, contention, and bots. Nothing else is crimson.',
    'The power cut (scenes 11 and 17): the floor falls to #14171C and only what glows teal lights the scene.',
  ],
  material: [
    'What lasts is opaque and heavy (ceramic, stone-steel); what is fast or passing is frosted glass (the door, the auth gate, Redis, the queue rail).',
    'Barriers are crimson glass lit from inside (429, 403, the 3 ms gap, the UNIQUE INDEX rail).',
    'No drawn outlines on solids. Soft key from the upper left, soft grounded shadows.',
  ],
  type: [
    'No slide chrome: no headers, pills, lower thirds or wordmark. Every word lives in the world: printed on hardware, on a card, or flush on the floor.',
    'JetBrains Mono for values and code; a bold grotesque for short hardware names.',
    'Rider 7103 is always square and dark; rider 4821 is always round and teal.',
    'After scene 6, "rider: 4821" is struck out; the id lives only in the seal as "sub: 4821".',
    'Words on screen never repeat the narration: numbers, names, real code and labels only.',
  ],
  staging: [
    'One scene, one clean sheet: only what the scene explains stands on it; nothing is left over from the scene before.',
    'One big event at a time; the subject is central and the largest thing in frame.',
    'Hardware snaps (fast in, crisp settle, 0.3–0.45 s); data streams move at a constant speed.',
    'Four rigs: hero 3/4 (50 mm, 34°/40°), macro (85 mm, 22°/30°, shallow focus), top-down, low-angle (35 mm, 16°/35°).',
  ],
  sourcing: ['Complex models (cars) are generated through Higgsfield and cleaned in Blender; every other model is built in Blender through its MCP server (scripts/uth/blender-mcp.mjs); small pictures come from the local Qwen image model.'],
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
function writeTake(key, seq, play) {
  const motion = readGraph(DIR, BOARD); if (!motion) throw new Error(`no motion graph for ${BOARD}`);
  motion.sequences = motion.sequences ?? {}; motion.sequences[key] = seq;
  if (play) motion.play = { ...motion.play, ...Object.fromEntries((seq.span ?? [seq.scene]).map(s => [s, key])) };
  writeGraph(DIR, BOARD, motion);
  console.log(`${key}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s`);
}
function dropTake(key) { const motion = readGraph(DIR, BOARD); if (!motion?.sequences?.[key]) return; delete motion.sequences[key]; writeGraph(DIR, BOARD, motion); }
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

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'init') init();
else if (cmd === 'parts') parts(args.filter(a => !a.startsWith('--')), args.includes('--force'));
else if (cmd === 'solo') {
  const [type, pj, sz, cj, rig] = args, def = TYPES[type]; if (!def) throw new Error(`no type ${type}`);
  const params = pj ? JSON.parse(pj) : {}, span = Number(sz) || Math.max(...(def.size ?? [200, 200])) * 1.7, chans = cj ? JSON.parse(cj) : {};
  const M = models(); for (const [k, v] of Object.entries(params)) if (typeof v === 'string' && v.startsWith('@')) params[k] = M[v.slice(1)] ?? (() => { throw new Error(`no model ${v}`); })();
  const orbit = view(rig ?? 'hero', [0, Number(process.env.Y ?? span * .12), 0], span);
  const clips = [{ id: 'camera-orbit', target: 'camera', verb: 'keys', channel: 'orbit', keys: [[0, orbit], [1, orbit]], start: { at: 0 }, length: 1, by: 'hand', moment: 'at-0' }];
  const st = { dark: Number(process.env.DARK ?? 0), blur: Number(process.env.BLUR ?? 0) };
  for (const [c, v] of Object.entries(st)) clips.push({ id: `st-${c}`, target: 'studio', verb: 'keys', channel: c, keys: [[0, v], [1, v]], start: { at: 0 }, length: 1, by: 'hand', moment: 'at-0' });
  for (const [c, v] of Object.entries(chans)) clips.push({ id: `it-${c}`, target: 'it', verb: 'keys', channel: c, keys: [[0, v], [1, v]], start: { at: 0 }, length: 1, by: 'hand', moment: 'at-0' });
  const at = { x: 0, y: 0, z: 0, a: 1, rot: Number(process.env.ROT ?? 0), rx: 0, rz: 0, sc: 1 };
  writeTake('solo@test', { scene: SCENES[0], length: 1, dim: '3d', transition: { kind: 'cut', length: 0 }, instances: [{ id: 'camera', type: 'camera', about: 'close', params: { orbit }, at: { ...at, rot: 0 } }, { id: 'studio', type: 'studio', about: 'studio', params: {}, at: { ...at, rot: 0 } }, { id: 'it', type, about: type, params, at }], clips }, false);
  await frames('solo@test', [Number(process.env.T ?? .5)], path.join(OUT, 'solo', type));
  dropTake('solo@test');
}
else if (cmd === 'frames') await frames(args[0], args.slice(1).map(Number));
else if (cmd === 'write') {
  for (const a of args.filter(a => !a.startsWith('--'))) {
    const n = Number(a), id = SCENES[n - 1]; if (!id) throw new Error(`no scene ${a}`);
    const X = take({ ROOT, scenes: [id], models: models() }), m = await import(`./uth/sc${nn(n)}.mjs?${Date.now()}`), notes = m.build(X), seq = finish(X, notes);
    writeTake(keyOf(n), seq, true);
  }
}
else if (cmd === 'strip') {
  // a contact sheet of a take: a frame every `step` seconds, each with its time and the words said round it
  const [a, stepArg, t0Arg, t1Arg] = args, key = /^\d+$/.test(a) ? keyOf(Number(a)) : a, step = Number(stepArg) || 1.5;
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
else console.log('init · parts [type…] [--force] · write <nn…> · frames <take> [t…] · strip <take|nn> [step] [t0] [t1] · solo <type> [params] [span] [channels] [rig]');
