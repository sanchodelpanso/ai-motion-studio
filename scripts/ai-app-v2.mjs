#!/usr/bin/env node
// I Scaled an AI App From 1 to 1,000,000 Users, v2: the isometric porcelain redraw (board
// i-scaled-an-ai-app-to-a-million-users-v2, look library/looks3d/porcelain-iso, refs docs/ai-app-million-users-v2/refs).
//
//   node --import tsx scripts/ai-app-v2.mjs parts [type…] [--force]   part.json for each object in TYPES (new ones only,
//                                                                     unless --force: then the named ones, or all, again)
//   node --import tsx scripts/ai-app-v2.mjs sheet                     the review take objects@sheet: every object laid
//                                                                     out as the creator's sheets, one sheet a second
//   node --import tsx scripts/ai-app-v2.mjs solo <type> [params] [ortho] [channels]   one object close up, isometric
//                                                                     (a scratch take solo@test, removed after; ROT=rad turns it)
//   node --import tsx scripts/ai-app-v2.mjs frames <take> [t…]        draw moments → renders/ai-app-v2/<take>/
//
// part.json is written once and then belongs to the board (the app's Objects tab edits it); the code is the part's .js.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import { TYPES } from './ai-app-v2/types.mjs';
import { sheet } from './ai-app-v2/sheet.mjs';

export const BOARD = 'i-scaled-an-ai-app-to-a-million-users-v2';
const API = process.env.API ?? 'http://127.0.0.1:5845', ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'storyboards/motion'), MY = path.join(DIR, BOARD), OUT = path.join(ROOT, 'renders/ai-app-v2');
const post = async (url, body) => { const r = await fetch(`${API}${url}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${url}: ${r.status} ${JSON.stringify(j).slice(0, 400)}`); return j; };

function parts(names, force) {
  const want = names.length ? names : Object.keys(TYPES);
  for (const type of want) {
    const def = TYPES[type]; if (!def) throw new Error(`no type ${type}`);
    const dir = path.join(MY, 'parts', type), file = path.join(dir, 'part.json');
    if (!existsSync(path.join(dir, `${type}.js`))) { console.log(`${type}: no code yet (parts/${type}/${type}.js), skipped`); continue; }
    if (existsSync(file) && !force) { console.log(`${type}: kept`); continue; }
    mkdirSync(dir, { recursive: true });
    const was = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
    const out = { $name: type, about: def.about, size: def.size ?? [200, 200], params: def.params ?? {}, channels: def.channels ?? {}, ...(def.poses && { poses: def.poses }), code: { file: `parts/${type}/${type}.js` }, made: was?.made ?? { by: 'hand', at: Date.now() } };
    writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
    console.log(`${type}: part.json written`);
  }
  // the board lists its parts in TYPES' order (the Objects tab's order)
  const pj = path.join(MY, 'project.json'), proj = JSON.parse(readFileSync(pj, 'utf8'));
  proj.components.order = Object.keys(TYPES).filter(t => existsSync(path.join(MY, 'parts', t, 'part.json')));
  writeFileSync(pj, `${JSON.stringify(proj, null, 1)}\n`);
}
function writeTake(key, seq, play) {
  const motion = readGraph(DIR, BOARD); if (!motion) throw new Error(`no motion graph for ${BOARD}`);
  motion.sequences = motion.sequences ?? {}; motion.sequences[key] = seq;
  if (play) motion.play = { ...motion.play, ...Object.fromEntries((seq.span ?? [seq.scene]).map(s => [s, key])) };
  writeGraph(DIR, BOARD, motion);
  console.log(`${key}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s`);
}
function dropTake(key) {
  const motion = readGraph(DIR, BOARD); if (!motion?.sequences?.[key]) return;
  delete motion.sequences[key]; writeGraph(DIR, BOARD, motion);
}
async function frames(key, times) {
  const out = path.join(OUT, key.replace(/[@/]/g, '_')); mkdirSync(out, { recursive: true });
  for (let i = 0; i < times.length; i += 12) {
    const j = await post(`/api/storyboards/${BOARD}/motion/${encodeURIComponent(key)}/frames`, JSON.stringify({ times: times.slice(i, i + 12), width: Number(process.env.WIDTH ?? 1600) }));
    if (j.warnings?.length) console.log('warnings:', JSON.stringify(j.warnings).slice(0, 1500));
    for (const f of j.frames) {
      const file = path.join(out, `${f.t.toFixed(2).padStart(6, '0')}.jpg`);
      if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
      console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
    }
  }
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'parts') parts(args.filter(a => !a.startsWith('--')), args.includes('--force'));
else if (cmd === 'sheet') { const s = sheet(TYPES); writeTake('objects@sheet', s, false); }
else if (cmd === 'solo') {
  // one object alone, close, isometric: node --import tsx scripts/ai-app-v2.mjs solo <type> [params json] [ortho mm] [channels json]
  const [type, pj, oz, cj] = args, def = TYPES[type]; if (!def) throw new Error(`no type ${type}`);
  const params = pj ? JSON.parse(pj) : {}, o = Number(oz) || Math.max(...(def.size ?? [200, 200])) * 1.6, chans = cj ? JSON.parse(cj) : {};
  const clips = [{ id: 'camera-orbit', target: 'camera', verb: 'keys', channel: 'orbit', keys: [[0, [0, o * .18, 0, 45, 35.264, 4000, 20, o]], [1, [0, o * .18, 0, 45, 35.264, 4000, 20, o]]], start: { at: 0 }, length: 1, by: 'hand', moment: 'at-0' }];
  for (const [c, v] of Object.entries(chans)) clips.push({ id: `it-${c}`, target: 'it', verb: 'keys', channel: c, keys: [[0, v], [1, v]], start: { at: 0 }, length: 1, by: 'hand', moment: 'at-0' });
  writeTake('solo@test', { scene: 'roadmap-wall', length: 1, dim: '3d', transition: { kind: 'cut', length: 0 }, instances: [{ id: 'camera', type: 'camera', about: 'close, isometric', params: { orbit: clips[0].keys[0][1] }, at: { x: 0, y: 0, z: 0, a: 1 } }, { id: 'it', type, about: type, params, at: { x: 0, y: 0, z: 0, a: 1, rot: Number(process.env.ROT ?? 0), rx: 0, rz: 0, sc: 1 } }], clips }, false);
  await frames('solo@test', [.5]);
  dropTake('solo@test');
}
else if (cmd === 'frames') await frames(args[0], args.slice(1).map(Number));
else console.log('node --import tsx scripts/ai-app-v2.mjs parts [type…] [--force] · sheet · frames <take> [t…]');
