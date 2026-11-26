#!/usr/bin/env node
// I Scaled an AI App From 1 to 1,000,000 Users: the takes, staged by hand (docs/ai-app-million-users-plan.md).
//
//   node --import tsx scripts/ai-app-takes.mjs logos                   fetch the tools' real logos onto the board (once)
//   node --import tsx scripts/ai-app-takes.mjs look                    look/patch.json from look/patch.src.js
//   node --import tsx scripts/ai-app-takes.mjs write <take…>           write take(s) and play them on their scenes
//   node --import tsx scripts/ai-app-takes.mjs frames <take> [t…]      draw it at moments → renders/ai-app/<take>
//
// Takes: open@desk (scripts/ai-app/open.mjs + you-dont.mjs: scenes 1–2, roadmap-wall and you-dont).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import { BOARD, TYPES, TOOLS, LOGO, take, finish } from './ai-app/kit.mjs';

const API = process.env.API ?? 'http://127.0.0.1:5845', ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'storyboards/motion'), MY = path.join(DIR, BOARD), OUT = path.join(ROOT, 'renders/ai-app');
const LOOK = { library: 'cream-studio', version: 'v1', dim: '3d', system: { id: 'studio', theme: 'berlin', fonts: ['pen', 'inter', 'hand', 'marker'] } };
const TAKES = { 'open@desk': ['open', ['roadmap-wall', 'you-dont', 'vibelens']], 'launch@desk': ['launch', ['friday-night', 'the-brain', 'long-memory', 'the-bucket', 'stop-here']], 'style@test': ['style-test', ['friday-night']],
  // (2026-11-26) scenes 9–47, a take a chapter, each starting on the last frame of the one before (scripts/ai-app/stage.mjs carryFrom)
  'pirates@desk': ['pirates', ['two-nightmares', 'who-are-you', 'the-wristband', 'allowed', 'rate-limit']],
  'queue@desk': ['queue', ['frozen-screen', 'the-jam', 'accept-vs-do', 'coffee-shop', 'the-ticket', 'workers']],
  'cache@desk': ['cache', ['same-question', 'redis', 'cdn', 'sticky-note']],
  'vector@desk': ['vector', ['zero-results', 'meaning-map', 'nearest', 'beside-postgres']],
  'scale@desk': ['scale', ['freezes-again', 'one-box', 'four-copies', 'front-door', 'the-line']], 'docker@desk': ['docker', ['my-machine', 'containers', 'one-image']], 'k8s@desk': ['k8s', ['three-am', 'cant-leave-on', 'port-captain', 'reality-check']], 'cicd@desk': ['cicd', ['the-typo', 'assembly-line', 'canary']], 'observe@desk': ['observe', ['all-green', 'three-pillars', 'the-trace']], 'close@desk': ['close', ['whole-picture', 'back-to-one']] };
// open@desk and launch@desk were changed in the app after these scripts wrote them (the status note's SERVED row, review
// comments 40–42): writing them again from here would undo that
const FROZEN = ['open@desk', 'launch@desk'];
const post = async (url, body, type = 'application/json') => { const r = await fetch(`${API}${url}`, { method: 'POST', headers: { 'content-type': type }, body }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${url}: ${r.status} ${JSON.stringify(j).slice(0, 300)}`); return j; };

async function logos() {
  const doc = () => JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
  for (const t of TOOLS) {
    const id = LOGO(t), have = doc().assets?.find(a => a.id === id);
    if (have?.file) { console.log(`${id}: kept`); continue; }
    if (t.src.startsWith('copy:')) { const [, from, aid] = t.src.split(':'); await post(`/api/storyboards/${BOARD}/assets/copy`, JSON.stringify({ from, assets: [{ id: aid, scenes: ['roadmap-wall'] }] })); console.log(`${id}: copied from ${from}`); continue; }
    const url = t.src.startsWith('url:') ? t.src.slice(4) : `https://cdn.jsdelivr.net/npm/simple-icons@14.0.0/icons/${t.src}.svg`;
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } }); if (!r.ok) throw new Error(`${t.name}: ${r.status} ${url}`);
    let svg = await r.text();
    // a Simple Icons mark is one path in no colour: give it the brand's
    if (t.hex) svg = svg.replace('<svg ', `<svg fill="#${t.hex}" `);
    if (!have) {
      const after = await post(`/api/storyboards/${BOARD}/assets/change`, JSON.stringify({ add: { name: `logo ${t.key}`, kind: 'logo', format: 'svg', description: `${t.name}'s logo (${url})`, query: `${t.name} logo`, scenes: ['roadmap-wall'] } }));
      const made = after.assets.at(-1).id; if (made !== id) throw new Error(`${t.name}: kept as ${made}, not ${id}`);
    }
    await post(`/api/storyboards/${BOARD}/assets/file?asset=${id}&how=upload`, svg, 'image/svg+xml');
    console.log(`${id}: ${url}`);
  }
}
function look() {
  const src = readFileSync(path.join(MY, 'look/patch.src.js'), 'utf8');
  writeFileSync(path.join(MY, 'look/patch.json'), `${JSON.stringify({ code: src }, null, 1)}\n`);
  console.log(`look/patch.json from look/patch.src.js (${src.length} chars)`);
}
async function write(keys) {
  const motion = readGraph(DIR, BOARD) ?? { version: 1, look: LOOK, components: {}, sequences: {}, play: {} };
  motion.look = LOOK;
  motion.lookPatch = { code: readFileSync(path.join(MY, 'look/patch.src.js'), 'utf8') };
  motion.components = motion.components ?? {};
  // (2026-11-19) 'tag' is the engine's own type: the outage tag part is 'outage'
  if (motion.components.tag?.made?.by === 'hand') delete motion.components.tag;
  for (const [type, def] of Object.entries(TYPES)) if (existsSync(path.join(MY, 'parts', type, `${type}.js`))) {
    const was = motion.components[type] ?? {};
    // a part the board already has keeps what the app has since added to it; new params and channels are added
    motion.components[type] = was.code ? { ...was, params: { ...def.params, ...was.params }, channels: { ...def.channels, ...was.channels } } : { ...def, code: { file: `parts/${type}/${type}.js` }, made: { by: 'hand', at: Date.now() } };
  }
  for (const key of keys) {
    if (!TAKES[key]) throw new Error(`no take ${key}: ${Object.keys(TAKES).join(', ')}`);
    if (FROZEN.includes(key) && !process.env.FORCE) throw new Error(`${key} was edited in the app after its script: not rewritten (FORCE=1 to do it anyway)`);
    const [file, scenes] = TAKES[key], X = take({ ROOT, scenes }), m = await import(`./ai-app/${file}.mjs`), notes = m.build(X), seq = finish(X, notes);
    motion.sequences = motion.sequences ?? {}; motion.sequences[key] = seq;
    // a style test is drawn for comparison only, never played
    if (!key.startsWith('style@')) motion.play = { ...motion.play, ...Object.fromEntries(seq.span.map(s => [s, key])) };
    console.log(`${key}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s · plays ${seq.span.join(', ')}`);
  }
  writeGraph(DIR, BOARD, motion);
  look();
}
async function frames(key, times) {
  const out = path.join(OUT, key.replace(/[@/]/g, '_')); mkdirSync(out, { recursive: true });
  for (let i = 0; i < times.length; i += 12) {
    const j = await post(`/api/storyboards/${BOARD}/motion/${encodeURIComponent(key)}/frames`, JSON.stringify({ times: times.slice(i, i + 12), width: Number(process.env.WIDTH ?? 1600) }));
    if (j.warnings?.length) console.log('warnings:', JSON.stringify(j.warnings).slice(0, 900));
    for (const f of j.frames) {
      const file = path.join(out, `${f.t.toFixed(2).padStart(6, '0')}.jpg`);
      if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
      console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
    }
  }
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'logos') await logos();
else if (cmd === 'look') look();
else if (cmd === 'write') { if (!args.length) throw new Error('name the take(s) to write'); await write(args); }
else if (cmd === 'frames') await frames(args[0], args.slice(1).map(Number));
else console.log('node --import tsx scripts/ai-app-takes.mjs logos · look · write [take…] · frames <take> [t…]');
