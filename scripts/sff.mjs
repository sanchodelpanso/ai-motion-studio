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
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const API = process.env.API ?? 'http://127.0.0.1:5845', HERE = path.join(ROOT, 'scripts/sff'), SPRITES = path.join(ROOT, 'renders/sff-kit/sprites/out');
// A board's own data after the shared look (episode 1: the Dow's decade).
const TAILS = { 'sff-1-is-the-stock-market-random': ['scripts/sff1/dowdata.js', 'scripts/sff1/style.tail.js'] };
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
  const r = await call('POST', `${M(board)}/look/own`, { code: lookCode(board), name: 'Sunlit Alabaster', notes: 'Statistics for Finance, the series look: sunlit alabaster stock, obsidian when the model breaks, cobalt / warm stone / crimson roles, heavy cards, editorial serif, tabular mono, and the series\' 3D props baked from Blender (docs/statistics-for-finance/toolkit.md). Written by hand in scripts/sff1/style.head.js and scripts/sff/kit2d.' });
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
async function part(board, type) {
  const code = readFileSync(path.join(HERE, 'parts', `${type}.js`), 'utf8'), def = JSON.parse(readFileSync(path.join(HERE, 'parts', `${type}.json`), 'utf8'));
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
async function take(board, name) {
  const m = await import(`./sff/takes/${name}.mjs?${Date.now()}`), { key, graph } = m.build();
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
}

const [cmd, board, ...args] = process.argv.slice(2);
if (!board || !existsSync(path.join(ROOT, 'storyboards', `${board}.json`))) console.log('look|sprites|part|take|frames|setup <board> …  (no such board: ' + board + ')');
else if (cmd === 'look') await look(board);
else if (cmd === 'sprites') await sprites(board, args);
else if (cmd === 'part') for (const t of (args[0] === 'all' ? allParts() : args)) await part(board, t);
else if (cmd === 'take') for (const n of args) await take(board, n);
else if (cmd === 'frames') await frames(board, args[0], args.slice(1).map(Number));
else if (cmd === 'setup') { await look(board); await sprites(board, []); for (const t of allParts()) await part(board, t); }
else console.log('look · sprites · part · take · frames · setup');
