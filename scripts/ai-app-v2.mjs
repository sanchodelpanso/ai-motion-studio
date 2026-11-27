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
//   node --import tsx scripts/ai-app-v2.mjs write <take…>             stage the scene flows' takes (scripts/ai-app-v2/<chapter>.mjs,
//                                                                     plan docs/ai-app-million-users-v2/plan.md) and play them
//   node --import tsx scripts/ai-app-v2.mjs strip <take> [step] [t0] [t1]   a contact sheet of a take: a frame every step s
//                                                                     (1.5), each labelled with its time and the words said
//   node --import tsx scripts/ai-app-v2.mjs check <take…> [--scene id]   the composition measures (tools/motion/compose.ts,
//                                                                     docs/staging-checks): hidden things, the subject off
//                                                                     the middle, names and arrows off what they name and
//                                                                     join, sentences with nothing shown; pictures of the
//                                                                     worst in renders/ai-app-v2/compose/; exit 1 on a hard
//                                                                     finding. write runs it after each take (--soft: go on)
//
// part.json is written once and then belongs to the board (the app's Objects tab edits it); the code is the part's .js.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import { TYPES } from './ai-app-v2/types.mjs';
import { sheet } from './ai-app-v2/sheet.mjs';
import { take, finish, voiceWords } from './ai-app-v2/stage.mjs';
import { execFileSync } from 'node:child_process';

// the scene-flow takes: one a chapter, each starting where the camera of the one before it ended (an empty stretch of
// paper on the way to its first picture)
export const TAKES = {
  'open@paper': ['open', ['roadmap-wall', 'you-dont', 'vibelens']],
  'launch@paper': ['launch', ['friday-night', 'the-brain', 'long-memory', 'the-bucket', 'stop-here']],
  'pirates@paper': ['pirates', ['two-nightmares', 'who-are-you', 'the-wristband', 'allowed', 'rate-limit']],
  'queue@paper': ['queue', ['frozen-screen', 'the-jam', 'accept-vs-do', 'coffee-shop', 'the-ticket', 'workers']],
  'cache@paper': ['cache', ['same-question', 'redis', 'cdn', 'sticky-note']],
  'vector@paper': ['vector', ['zero-results', 'meaning-map', 'nearest', 'beside-postgres']],
  'scale@paper': ['scale', ['freezes-again', 'one-box', 'four-copies', 'front-door', 'the-line']],
  'docker@paper': ['docker', ['my-machine', 'containers', 'one-image']],
  'k8s@paper': ['k8s', ['three-am', 'cant-leave-on', 'port-captain', 'reality-check']],
  'cicd@paper': ['cicd', ['the-typo', 'assembly-line', 'canary']],
  'observe@paper': ['observe', ['all-green', 'three-pillars', 'the-trace']],
  'close@paper': ['close', ['whole-picture', 'back-to-one']],
};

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
  // (saved again through the board's own formatter, so the file keeps its compact form)
  writeGraph(DIR, BOARD, readGraph(DIR, BOARD));
}
/** The composition measures of a take, through the API (it draws the frames): the report printed, its worst pictured. */
async function check(key, o = {}) {
  // (the API restarts when any session saves a file it watches: wait for it and ask again, three times)
  const ask = () => fetch(`${API}/api/storyboards/${BOARD}/motion/${encodeURIComponent(key)}/compose`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pictures: 'failing', most: o.most ?? 60, ...(o.scene && { scenes: [o.scene] }) }), signal: AbortSignal.timeout(20 * 60_000) });
  const t0 = Date.now();
  let r;
  for (let k = 0; ; k++) {
    try { r = await ask(); break; }
    catch (e) { if (k >= 3) throw e; console.log(`${key}: the API went away (${e.cause?.code ?? e.message}); waiting for it…`); for (let i = 0; i < 30; i++) { await new Promise(ok => setTimeout(ok, 2000)); if (await fetch(`${API}/api/storyboards`).then(x => x.ok, () => false)) break; } }
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${key}: the measures failed (${r.status}): ${JSON.stringify(j).slice(0, 400)}`);
  console.log(j.text);
  const dir = path.join(OUT, 'compose'); mkdirSync(dir, { recursive: true });
  for (const p of j.pictures ?? []) { const f = path.join(dir, `${key.replace(/[@/]/g, '_')}-${p.scene}-${p.t}.jpg`); writeFileSync(f, Buffer.from(p.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64')); console.log(`picture: ${f} (${p.about})`); }
  console.log(`${key}: ${j.stats.hard} hard, ${j.stats.soft} soft, ${j.stats.allowed} allowed (${j.stats.frames} frames, ${Math.round((Date.now() - t0) / 1000)} s)`);
  return j.stats;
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
else if (cmd === 'write') {
  // each take written, then measured: a hard finding stops the chain (write … && strip …) unless --soft
  const soft = args.includes('--soft'), noCheck = args.includes('--no-check');
  let hard = 0;
  for (const key of args.filter(a => !a.startsWith('--'))) {
    if (!TAKES[key]) throw new Error(`no take ${key}: ${Object.keys(TAKES).join(', ')}`);
    const [file, scenes] = TAKES[key], X = take({ ROOT, scenes }), m = await import(`./ai-app-v2/${file}.mjs?${Date.now()}`), notes = m.build(X), seq = finish(X, notes);
    writeTake(key, seq, true);
    if (!noCheck) hard += (await check(key)).hard;
  }
  if (hard && !soft) { console.log(`${hard} hard finding${hard === 1 ? '' : 's'} left: fix them, or allow the meant ones (X.allow(key, why)) with the reason.`); process.exitCode = 1; }
}
else if (cmd === 'check') {
  const sc = args.indexOf('--scene'), scene = sc >= 0 ? args[sc + 1] : undefined;
  let hard = 0;
  for (const key of args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--scene')) hard += (await check(key, { scene })).hard;
  if (hard) process.exitCode = 1;
}
else if (cmd === 'strip') {
  // a contact sheet: frames every step seconds of the take, each with its time and the words said around it
  const key = args[0], step = Number(args[1] ?? 1.5), motion = readGraph(DIR, BOARD), seq = motion?.sequences?.[key]; if (!seq) throw new Error(`no take ${key}`);
  const t0 = Number(args[2] ?? 0), t1 = Number(args[3] ?? seq.length), times = []; for (let t = t0 + .25; t < t1; t += step) times.push(+t.toFixed(2));
  const out = path.join(OUT, key.replace(/[@/]/g, '_')); mkdirSync(out, { recursive: true }); for (const f of (await import('node:fs')).readdirSync(out, { withFileTypes: true }).filter(d => d.isFile() && d.name.endsWith('.jpg'))) (await import('node:fs')).unlinkSync(path.join(out, f.name));
  await frames(key, times);
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8')), scenes = doc.scenes.filter(s => seq.span.includes(s.id)), V = voiceWords(ROOT, scenes), words = Object.values(V).flat();
  const cap = times.map(t => words.filter(w => w.t >= t - .9 && w.t <= t + .3).map(w => w.said).join(' '));
  const sheetFile = path.join(OUT, `${key.replace(/[@/]/g, '_')}-strip-${t0}-${t1}.jpg`);
  execFileSync(path.join(process.env.HOME, '.local/vtracer/.venv/bin/python'), [path.join(ROOT, 'scripts/ai-app-v2/strip.py'), out, sheetFile, JSON.stringify(times.map((t, i) => [t, cap[i]]))], { stdio: 'inherit' });
  console.log(sheetFile);
}
else console.log('node --import tsx scripts/ai-app-v2.mjs parts [type…] [--force] · sheet · frames <take> [t…]');
