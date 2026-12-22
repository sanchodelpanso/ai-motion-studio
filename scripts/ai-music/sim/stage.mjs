// The AI-music Sim-look test board (ai-music-explained-sim, a copy of ai-music-explained): the Sim Sheet 3D look
// (library/looks3d/sim-sheet), its parts, its takes.
//   node --import tsx scripts/ai-music/sim/stage.mjs look        the board's motion graph on the Sim Sheet look
//   node --import tsx scripts/ai-music/sim/stage.mjs part <type…>    a part from scripts/ai-music/sim/parts/<type>.js + .json
//
//   node --import tsx scripts/ai-music/sim/stage.mjs take <name…>    a take from scripts/ai-music/sim/takes/<name>.mjs, played
// Frames and strips: node --import tsx scripts/sff3d.mjs frames|strip ai-music-explained-sim <key> …
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { readGraph, writeGraph } from '../../../tools/motion/project-files.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..'), HERE = path.join(ROOT, 'scripts/ai-music/sim');
const API = process.env.API ?? 'http://127.0.0.1:5845', DIR = path.join(ROOT, 'storyboards/motion'), BOARD = 'ai-music-explained-sim';
const LOOK = { library: 'sim-sheet', version: 'v1', dim: '3d' };
const M = `/api/storyboards/${BOARD}/motion`;
const call = async (method, url, body) => {
  const r = await fetch(API + url, { method, headers: { 'content-type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(10 * 60_000) });
  const t = await r.text(); if (!r.ok) throw Object.assign(new Error(`${url}: ${r.status} ${t.slice(0, 1500)}`), { status: r.status }); return JSON.parse(t || '{}');
};

async function look() {
  if (!readGraph(DIR, BOARD)) console.log('made a motion graph:', JSON.stringify(await call('POST', `${M}/look`, { look: { library: LOOK.library, version: LOOK.version, dim: '3d' } })).slice(0, 200));
  const motion = readGraph(DIR, BOARD); motion.look = LOOK; writeGraph(DIR, BOARD, motion);
  console.log(`${BOARD}: look ${JSON.stringify(readGraph(DIR, BOARD).look)}`);
}
const partCode = (type) => readFileSync(path.join(HERE, 'parts', `${type}.js`), 'utf8');
async function part(type) {
  const code = partCode(type), def = JSON.parse(readFileSync(path.join(HERE, 'parts', `${type}.json`), 'utf8'));
  const motion = await call('GET', M);
  if (motion.defs?.[type]) {
    const r = await call('POST', `${M}/code`, { type, code }).catch(e => { if (/Nothing changed/.test(e.message)) return { warnings: ['code unchanged'] }; throw e; });
    const pj = path.join(DIR, BOARD, 'parts', type, 'part.json'), cur = JSON.parse(readFileSync(pj, 'utf8'));
    writeFileSync(pj, `${JSON.stringify({ ...cur, about: def.about, size: def.size, params: def.params ?? {}, channels: def.channels }, null, 1)}\n`);
    console.log(`${type}: code changed${r.warnings?.length ? ' · ' + r.warnings.join('; ') : ''}`);
  } else {
    const r = await call('POST', `${M}/type/new`, { type, about: def.about, code, size: def.size, params: def.params ?? {}, channels: def.channels });
    console.log(`${type}: new${r.warnings?.length ? ' · ' + r.warnings.join('; ') : ''}`);
  }
}
async function take(name) {
  const m = await import(`${path.join(HERE, 'takes', `${name}.mjs`)}?${Date.now()}`), { key, graph } = m.build();
  const motion = readGraph(DIR, BOARD);
  if (!motion.sequences?.[key]) await call('POST', `${M}/take`, { key, graph });
  else { motion.sequences[key] = graph; writeGraph(DIR, BOARD, motion); }
  await call('POST', `${M}/play`, { scene: graph.scene, key });
  const chk = await call('POST', `${M}/check`, { names: [key] }).catch(e => ({ lines: [String(e.message)] }));
  const probs = (chk.lines ?? []).filter(l => !/^ok\b/i.test(l));
  console.log(`${key}: ${graph.instances.length} nodes · ${graph.clips.length} clips · ${graph.length} s${probs.length ? '\n  ' + probs.join('\n  ') : ''}`);
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'look') await look();
else if (cmd === 'part') for (const t of args) await part(t);
else if (cmd === 'take') for (const t of args) await take(t);
else console.log('look · part <type…> · take <name…>');
