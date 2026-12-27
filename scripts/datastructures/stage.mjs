// The data-structures board's world: the pencil 3D look with the pencil system's every-x theme, its parts, its takes.
//   node --import tsx scripts/datastructures/stage.mjs look            the board's motion graph on the pencil look + system
//   node --import tsx scripts/datastructures/stage.mjs part <type…>    a part from scripts/datastructures/parts/<type>.js + .json
//                                                                (the simulation, parts/_lib.js, put in front of it)
//   node --import tsx scripts/datastructures/stage.mjs take <name…>    a take from scripts/datastructures/takes/<name>.mjs, played
// Frames and strips: node --import tsx scripts/sff3d.mjs frames|strip every-data-structure <key> …
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { readGraph, writeGraph } from '../../tools/motion/project-files.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), HERE = path.join(ROOT, 'scripts/datastructures');
const API = process.env.API ?? 'http://127.0.0.1:5845', DIR = path.join(ROOT, 'storyboards/motion'), BOARD = process.env.DSBOARD ?? 'every-data-structure';
const LOOK = { library: 'pencil', version: 'v1', dim: '3d', system: { id: 'pencil', theme: 'every-x' } };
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
// live: ds.js's drawing core (everything before its build) goes in front of it
// live: ds.js's drawing core (everything before its build) goes in front of it, and machines.js (the kinds of scenes 4–14) between its kinds and its build
const partCode = (type) => { const lib = readFileSync(path.join(HERE, 'parts/_lib.js'), 'utf8'), own = readFileSync(path.join(HERE, 'parts', `${type}.js`), 'utf8'); if (type !== 'live') return `${lib}\n${own}`;
  const [kinds, rest] = own.split('\nfunction build('); return `${lib}\n${readFileSync(path.join(HERE, 'parts/ds.js'), 'utf8').split('\nfunction build(')[0]}\n${kinds}\n${readFileSync(path.join(HERE, 'parts/machines.js'), 'utf8')}\nfunction build(${rest}`; };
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

async function still(scene) {
  const { build } = await import(`${path.join(HERE, 'stills.mjs')}?${Date.now()}`), { key, graph } = build(scene);
  const motion = readGraph(DIR, BOARD);
  if (!motion.sequences?.[key]) await call('POST', `${M}/take`, { key, graph });
  else { motion.sequences[key] = graph; writeGraph(DIR, BOARD, motion); }
  await call('POST', `${M}/play`, { scene: graph.scene, key });
  const chk = await call('POST', `${M}/check`, { names: [key] }).catch(e => ({ lines: [String(e.message)] }));
  const probs = (chk.lines ?? []).filter(l => !/^ok\b/i.test(l));
  console.log(`${key}: ${graph.instances.length} nodes${probs.length ? '\n  ' + probs.join('\n  ').slice(0, 900) : ''}`);
}
const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'look') await look();
else if (cmd === 'part') for (const t of args) await part(t);
else if (cmd === 'take') for (const t of args) await take(t);
else if (cmd === 'dry') for (const t of args) { // DRY=1: the take on estimated word times, under <scene>@dry, not played; prints when each state is reached
  const m = await import(`${path.join(HERE, 'takes', `${t}.mjs`)}?${Date.now()}`), { key, graph } = m.build(), k2 = key.replace('@ds', '@dry'); graph.made.notes = 'dry run: ' + graph.made.notes;
  { const doc = JSON.parse(readFileSync(path.join(HERE, '../../storyboards', BOARD + '.json'), 'utf8')), sc = doc.scenes.find(x => x.id === graph.scene), f = (sc.end - sc.start - 0.05) / graph.length;
    for (const c of graph.clips) { if (c.start?.at != null) c.start.at = +(c.start.at * f).toFixed(3); if (typeof c.length === 'number') c.length = +(c.length * f).toFixed(3); }
    graph.length = +(sc.end - sc.start).toFixed(3); delete graph.focus; }
  const motion = readGraph(DIR, BOARD);
  if (!motion.sequences?.[k2]) await call('POST', `${M}/take`, { key: k2, graph }); else { motion.sequences[k2] = graph; writeGraph(DIR, BOARD, motion); }
  const cb = graph.clips.find(c => c.target === 'ds' && c.channel === 'b'), ks = cb?.keys ?? [];
  console.log(k2, ks.filter(q => Number.isInteger(q[1]) && q.length === 3).map(q => +((cb.start.at ?? 0) + q[0] * cb.length + 0.15).toFixed(2)).join(' '));
}
else if (cmd === 'still') { const { STILLS } = await import(path.join(HERE, 'stills.mjs')); for (const t of args.length ? args : Object.keys(STILLS)) await still(t); }
else console.log('look · part <type…> · take <name…> · still [scene…]');
