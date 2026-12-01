#!/usr/bin/env node
// Statistics for Finance, the series' toolkit (docs/statistics-for-finance/toolkit.md): the one look, the shared parts and
// the baked 3D props, put on any board of the series. The board comes first; `sff-kit` is the toolkit's own review board.
//
//   node --import tsx scripts/sff.mjs look <board>                 the series look: scripts/sff1/style.head.js + scripts/sff/kit2d/*.js (+ the board's own data, see TAILS)
//   node --import tsx scripts/sff.mjs sprites <board> [id…]        the baked props (renders/sff-kit/sprites/out) as the board's assets, folder "3D kit"
//   node --import tsx scripts/sff.mjs part <board> <type…>         a shared part from scripts/sff/parts/<type>.js + .json (`all` for every one)
//   node --import tsx scripts/sff.mjs take <board> <name>          a take from scripts/sff/takes/<name>.mjs, written and played
//   node --import tsx scripts/sff.mjs frames <board> <key> t…      frames → renders/sff-kit/<board>/<key>/
//   node --import tsx scripts/sff.mjs setup <board>                look + sprites + every shared part, in that order
//
// The 3D side is made in Blender first (see the toolkit doc): bake.py → scripts/sff/sprites.py → `sprites`.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { voiceWords } from './sff/kit.mjs';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const API = process.env.API ?? 'http://127.0.0.1:5845', HERE = path.join(ROOT, 'scripts/sff'), SPRITES = path.join(ROOT, 'renders/sff-kit/sprites/out');
// A board's own data after the shared look (episode 1: the Dow's decade).
const TAILS = { 'sff-1-is-the-stock-market-random': ['scripts/sff1/dowdata.js', 'scripts/sff1/style.tail.js'], 'sff-1-is-the-stock-market-random-v4': ['scripts/sff1/dowdata.js', 'scripts/sff1/style.tail.js', 'scripts/sff1v4/look.tail.js'] };
// A board's own parts and takes (looked up before the shared ones): <dir>/parts/<type>.js + .json, <dir>/takes/<name>.mjs.
const OWN = { 'sff-1-is-the-stock-market-random-v4': 'scripts/sff1v4' };
// A board whose look has its own name and notes (the series' look is Sunlit Alabaster).
const NAMES = { 'sff-1-is-the-stock-market-random-v4': { name: 'Paper Desk', notes: 'Statistics for Finance, episode 1 redone after the creator\'s seven reference sheets (2026-12-01): a paper desk in window light. Warm cream stock, soft diagonal bands of sun and shade over everything, sheets and slips with real shadows, heavy ink, plain capitals and a heavy serif, notes in a marker hand, marker loops, watercolour washes, standing stone bars, obsidian with lit lines only for the crash, and the series\' 3D props baked from Blender. Written by hand: scripts/sff1/style.head.js, scripts/sff/kit2d (90-desk.js is the desk), scripts/sff1v4/look.tail.js. Rules: look/rules.json.' } };
const own = (board, sub, file) => { const f = OWN[board] && path.join(ROOT, OWN[board], sub, file); return f && existsSync(f) ? f : path.join(HERE, sub, file); };
const call = async (method, url, body, raw) => {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(`${API}${url}`, { method, headers: { 'content-type': raw ? 'application/octet-stream' : 'application/json', origin: API }, ...(body !== undefined && { body: raw ? body : JSON.stringify(body) }), signal: AbortSignal.timeout(10 * 60_000) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(`${url}: ${r.status} ${JSON.stringify(j).slice(0, 1500)}`), { status: r.status });
      return j;
    } catch (e) { if (e.status || k >= 3) throw e; console.log(`the API went away (${e.cause?.code ?? e.message}); waiting…`); await new Promise(ok => setTimeout(ok, 4000)); }
  }
};
const M = (board) => `/api/storyboards/${board}/motion`;

export function lookCode(board) {
  const kit = readdirSync(path.join(HERE, 'kit2d')).filter(f => f.endsWith('.js')).sort().map(f => path.join(HERE, 'kit2d', f));
  // a board's own turn of the look (look/patch.json, made in the app: episode 1's monochrome opening) rides along, since the
  // look is only kept if every part of the board still draws on it
  const patch = path.join(ROOT, 'storyboards/motion', board, 'look/patch.json'), turn = existsSync(patch) ? (JSON.parse(readFileSync(patch, 'utf8')).code ?? '') : '';
  return [path.join(ROOT, 'scripts/sff1/style.head.js'), ...kit, ...(TAILS[board] ?? []).map(f => path.join(ROOT, f))].map(f => readFileSync(f, 'utf8')).join('\n') + (turn ? `\n${turn}` : '');
}
async function look(board) {
  const now = await call('GET', `${M(board)}/look`);
  if (!now.look) console.log('made a motion graph:', JSON.stringify(await call('POST', `${M(board)}/look`, { look: { library: 'look-of-four-months-how-china-s-ai-bubbl', version: 'v1' } })).slice(0, 160));
  const own = NAMES[board];
  const r = await call('POST', `${M(board)}/look/own`, own ? { code: lookCode(board), ...own } : { code: lookCode(board), name: 'Sunlit Alabaster', notes: 'Statistics for Finance, the series look: sunlit alabaster stock, obsidian when the model breaks, cobalt / warm stone / crimson roles, heavy cards, editorial serif, tabular mono, and the series\' 3D props baked from Blender (docs/statistics-for-finance/toolkit.md). Written by hand in scripts/sff1/style.head.js and scripts/sff/kit2d.' });
  console.log(`${board}: look`, JSON.stringify(r).slice(0, 300));
}
async function sprites(board, only) {
  const table = JSON.parse(readFileSync(path.join(SPRITES, 'sprites.json'), 'utf8'));
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${board}.json`), 'utf8'));
  const have = new Set((doc.assets ?? []).map(a => a.id));
  if (!(doc.assetFolders ?? []).includes('3D kit')) await call('POST', `/api/storyboards/${board}/assets/change`, { folders: { add: ['3D kit'] } });
  let n = 0;
  for (const [sid, e] of Object.entries(table)) {
    if (only.length && !only.includes(sid)) continue;
    const files = [[`sff-${sid}`, e.clip, `${e.about}. Baked from blender/models (the series' 3D kit), ${e.view} view, lit from the upper left.`]];
    if (e.shadow === sid) files.push([`sff-${sid}-shadow`, e.shadowClip, `The soft warm shade that ${sid} lays on the page (drawn under it by the look's prop()).`]);
    for (const [id, clip, about] of files) {
      if (!have.has(id)) {
        const d = await call('POST', `/api/storyboards/${board}/assets/change`, { add: { name: id.replace(/-/g, ' '), kind: 'illustration', description: about, query: id, format: 'png', folder: '3D kit' } });
        if (!(d.assets ?? d.doc?.assets ?? []).some(a => a.id === id)) throw new Error(`the asset came out under another id than ${id}`);
        have.add(id);
      }
      await call('POST', `/api/storyboards/${board}/assets/file?asset=${id}&how=upload${clip ? `&clip=${clip[0]},${clip[1]},${clip[0]}` : ''}`, readFileSync(path.join(SPRITES, `${id}.png`)), true);
      n++;
    }
  }
  console.log(`${board}: ${n} sprite files`);
}
// A picture as the board's asset `id` (a generated photo or print texture, a Blender still): asset <board> <id> <file> [about]
async function asset(board, id, file, about = '') {
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${board}.json`), 'utf8'));
  if (!(doc.assetFolders ?? []).includes('Pictures')) await call('POST', `/api/storyboards/${board}/assets/change`, { folders: { add: ['Pictures'] } });
  if (!(doc.assets ?? []).some(a => a.id === id)) {
    const d = await call('POST', `/api/storyboards/${board}/assets/change`, { add: { name: id.replace(/-/g, ' '), kind: 'illustration', description: about || id, query: id, format: path.extname(file).slice(1) || 'png', folder: 'Pictures' } });
    if (!(d.assets ?? d.doc?.assets ?? []).some(a => a.id === id)) throw new Error(`the asset came out under another id than ${id}`);
  }
  await call('POST', `/api/storyboards/${board}/assets/file?asset=${id}&how=upload`, readFileSync(path.resolve(file)), true);
  console.log(`${board}: asset ${id}`);
}
async function part(board, type) {
  const code = readFileSync(own(board, 'parts', `${type}.js`), 'utf8'), def = JSON.parse(readFileSync(own(board, 'parts', `${type}.json`), 'utf8'));
  const motion = await call('GET', M(board));
  if (motion.defs?.[type]) {
    await call('POST', `${M(board)}/type`, { type, about: def.about, channels: def.channels });
    const r = await call('POST', `${M(board)}/code`, { type, code }).catch(e => { if (/Nothing changed/.test(e.message)) return { warnings: ['code unchanged'] }; throw e; });
    const pj = path.join(ROOT, 'storyboards/motion', board, 'parts', type, 'part.json'), cur = JSON.parse(readFileSync(pj, 'utf8'));
    writeFileSync(pj, `${JSON.stringify({ ...cur, about: def.about, size: def.size, params: def.params ?? {}, channels: def.channels }, null, 1)}\n`);
    console.log(`${type}: code changed${r.warnings?.length ? ' · ' + r.warnings.join('; ') : ''}`);
  } else {
    const r = await call('POST', `${M(board)}/type/new`, { type, about: def.about, code, size: def.size, params: def.params ?? {}, channels: def.channels });
    console.log(`${type}: new${r.warnings?.length ? ' · ' + r.warnings.join('; ') : ''}`);
  }
}
const allParts = () => readdirSync(path.join(HERE, 'parts')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
const ownParts = (board) => OWN[board] ? readdirSync(path.join(ROOT, OWN[board], 'parts')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)) : [];
async function take(board, name) {
  const m = await import(`${own(board, 'takes', `${name}.mjs`)}?${Date.now()}`), { key, graph } = m.build();
  const DIR = path.join(ROOT, 'storyboards/motion'), motion = readGraph(DIR, board);
  if (!motion.sequences?.[key]) await call('POST', `${M(board)}/take`, { key, graph });
  else { motion.sequences[key] = graph; writeGraph(DIR, board, motion); }
  await call('POST', `${M(board)}/play`, { scene: graph.scene, key });
  const chk = await call('POST', `${M(board)}/check`, { names: [key] }).catch(e => ({ lines: [String(e.message)] }));
  const probs = (chk.lines ?? []).filter(l => !/^ok\b/i.test(l));
  console.log(`${key}: ${graph.instances.length} nodes · ${graph.clips.length} clips · ${graph.length} s${probs.length ? '\n  ' + probs.join('\n  ') : ''}`);
}
async function frames(board, key, times) {
  const out = path.join(ROOT, 'renders/sff-kit', board, key.replace(/[@/]/g, '_')); mkdirSync(out, { recursive: true });
  for (let i = 0; i < times.length; i += 12) {
    const j = await call('POST', `${M(board)}/${encodeURIComponent(key)}/frames`, { times: times.slice(i, i + 12), width: Number(process.env.WIDTH ?? 1600) });
    if (j.warnings?.length) console.log('warnings:', JSON.stringify(j.warnings).slice(0, 1500));
    for (const f of j.frames) {
      if (f.jpeg) writeFileSync(path.join(out, `${f.t.toFixed(2).padStart(6, '0')}.jpg`), Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
      if (f.error) console.log(`${f.t.toFixed(2)} ERROR ${f.error}`);
    }
  }
  console.log(out);
  return out;
}
// A contact sheet: a frame every `step` s with the words said (the take's frame folder is emptied first).
async function strip(board, key, step = 1.3, t0, t1) {
  const motion = await call('GET', M(board)), sc = motion.scenes.find(s => s.key === key); if (!sc) throw new Error(`no take ${key}`);
  const L = sc.seq.length, a = t0 ?? 0, b = t1 ?? L, times = []; for (let t = a + .2; t < b; t += step) times.push(+t.toFixed(2));
  const out = path.join(ROOT, 'renders/sff-kit', board, key.replace(/[@/]/g, '_')); mkdirSync(out, { recursive: true });
  for (const f of readdirSync(out).filter(n => n.endsWith('.jpg'))) unlinkSync(path.join(out, f));
  await frames(board, key, times);
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${board}.json`), 'utf8')), scene = doc.scenes.find(s => s.id === sc.scene);
  let words = []; try { words = voiceWords(board, scene); } catch (e) {}
  const cap = times.map(t => words.filter(w => w.t >= t - 1.2 && w.t <= t + .2).map(w => w.said).join(' '));
  const sheetFile = path.join(ROOT, 'renders/sff-kit', board, `${key.replace(/[@/]/g, '_')}-strip.jpg`);
  execFileSync(path.join(process.env.HOME, '.local/vtracer/.venv/bin/python'), [path.join(ROOT, 'scripts/ai-app-v2/strip.py'), out, sheetFile, JSON.stringify(times.map((t, i) => [t, cap[i]]))], { stdio: 'inherit' });
  console.log(sheetFile);
}
async function check(board, key) {
  const motion = await call('GET', M(board)), sc = motion.scenes.find(s => s.key === key); if (!sc) throw new Error(`no take ${key}`);
  console.log(`${key}: ${sc.problems.length} problems`); for (const p of sc.problems) console.log(`  ${p.level} ${p.where}: ${p.message}`);
}

const [cmd, board, ...args] = process.argv.slice(2);
if (!board || !existsSync(path.join(ROOT, 'storyboards', `${board}.json`))) console.log('look|sprites|part|take|frames|setup <board> …  (no such board: ' + board + ')');
else if (cmd === 'look') await look(board);
else if (cmd === 'sprites') await sprites(board, args);
else if (cmd === 'part') for (const t of (args[0] === 'all' ? allParts() : args[0] === 'own' ? ownParts(board) : args)) await part(board, t);
else if (cmd === 'take') for (const n of args) await take(board, n);
else if (cmd === 'frames') await frames(board, args[0], args.slice(1).map(Number));
else if (cmd === 'asset') await asset(board, args[0], args[1], args.slice(2).join(' '));
else if (cmd === 'strip') await strip(board, args[0], args[1] ? Number(args[1]) : 1.3, args[2] ? Number(args[2]) : undefined, args[3] ? Number(args[3]) : undefined);
else if (cmd === 'check') await check(board, args[0]);
else if (cmd === 'setup') { await look(board); await sprites(board, []); for (const t of allParts()) await part(board, t); }
else console.log('look · sprites · part · take · frames · setup');
