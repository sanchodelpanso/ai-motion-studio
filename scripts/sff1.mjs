#!/usr/bin/env node
// Statistics for Finance, episode 1 (board sff-1-is-the-stock-market-random): the look, the parts and one 2D take a
// scene, staged by hand on the voice (plan docs/statistics-for-finance/ep1-plan.md, staging plans in docs/statistics-for-finance/ep1/plans/).
//
//   node --import tsx scripts/sff1.mjs look                 the video's own 2D look from scripts/sff1/style.*.js + the Dow data
//   node --import tsx scripts/sff1.mjs part <type…>         a part from scripts/sff1/parts/<type>.js + .json (new, or its code and description changed)
//   node --import tsx scripts/sff1.mjs take <nn…>           the scene's take from scripts/sff1/takes/<nn>-<scene>.mjs, written and played
//   node --import tsx scripts/sff1.mjs frames <key> t…      frames → renders/sff1/<key>/
//   node --import tsx scripts/sff1.mjs strip <key> [step]   a contact sheet: a frame every step s (1.3) with the words said
//   node --import tsx scripts/sff1.mjs check <key>          the take's problems as the workspace sees them (lint, words, timing)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { BOARD, ROOT, voiceWords } from './sff1/kit.mjs';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';

const API = process.env.API ?? 'http://127.0.0.1:5845', HERE = path.join(ROOT, 'scripts/sff1'), OUT = path.join(ROOT, 'renders/sff1');
const call = async (method, url, body) => {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(`${API}${url}`, { method, headers: { 'content-type': 'application/json', origin: API }, ...(body !== undefined && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(10 * 60_000) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(`${url}: ${r.status} ${JSON.stringify(j).slice(0, 1500)}`), { status: r.status });
      return j;
    } catch (e) { if (e.status || k >= 3) throw e; console.log(`the API went away (${e.cause?.code ?? e.message}); waiting…`); await new Promise(ok => setTimeout(ok, 4000)); }
  }
};
const B = `/api/storyboards/${BOARD}/motion`;

async function look() {
  const code = [readFileSync(path.join(HERE, 'style.head.js'), 'utf8'), readFileSync(path.join(HERE, 'dowdata.js'), 'utf8'), readFileSync(path.join(HERE, 'style.tail.js'), 'utf8')].join('\n');
  const now = await call('GET', `${B}/look`);
  if (!now.look) console.log('made a motion graph:', JSON.stringify(await call('POST', `${B}/look`, { look: { library: 'look-of-four-months-how-china-s-ai-bubbl', version: 'v1' } })).slice(0, 200));
  console.log(JSON.stringify(await call('POST', `${B}/look/own`, { code, name: 'Sunlit Alabaster', notes: 'Statistics for Finance: sunlit alabaster ground, obsidian crash mode, cobalt / warm stone / crimson roles, hairline slips, editorial serif, tabular mono (series-plan.md, Art direction). Written by hand in scripts/sff1/style.*.js.' })));
}
async function part(type) {
  const code = readFileSync(path.join(HERE, 'parts', `${type}.js`), 'utf8'), def = JSON.parse(readFileSync(path.join(HERE, 'parts', `${type}.json`), 'utf8'));
  const motion = await call('GET', `${B}`);
  if (motion.defs?.[type]) {
    await call('POST', `${B}/type`, { type, about: def.about, channels: def.channels });
    const r = await call('POST', `${B}/code`, { type, code }).catch(e => { if (/Nothing changed/.test(e.message)) return { warnings: ['code unchanged'] }; throw e; });
    // size and params live in part.json: kept in step with the definition here
    const pj = path.join(ROOT, 'storyboards/motion', BOARD, 'parts', type, 'part.json'), cur = JSON.parse(readFileSync(pj, 'utf8'));
    writeFileSync(pj, `${JSON.stringify({ ...cur, about: def.about, size: def.size, params: def.params ?? {}, channels: def.channels }, null, 1)}\n`);
    console.log(`${type}: code changed${r.warnings?.length ? ' · ' + r.warnings.join('; ') : ''}`);
  } else {
    const r = await call('POST', `${B}/type/new`, { type, about: def.about, code, size: def.size, params: def.params ?? {}, channels: def.channels });
    console.log(`${type}: new${r.warnings?.length ? ' · ' + r.warnings.join('; ') : ''}`);
  }
}
async function writeTake(nn) {
  const file = readdirSync(path.join(HERE, 'takes')).find(f => f.startsWith(`${nn}-`) && f.endsWith('.mjs')); if (!file) throw new Error(`no take ${nn}`);
  const m = await import(`./sff1/takes/${file}?${Date.now()}`), { key, graph } = m.build();
  const DIR = path.join(ROOT, 'storyboards/motion'), motion = readGraph(DIR, BOARD);
  if (!motion.sequences?.[key]) await call('POST', `${B}/take`, { key, graph });
  else { motion.sequences[key] = graph; writeGraph(DIR, BOARD, motion); }
  await call('POST', `${B}/play`, { scene: graph.scene, key });
  const chk = await call('POST', `${B}/check`, { names: [key] }).catch(e => ({ lines: [String(e.message)] }));
  const probs = (chk.lines ?? []).filter(l => !/^ok\b/i.test(l)).map(l => ({ level: '', where: '', message: l }));
  console.log(`${key}: ${graph.instances.length} nodes · ${graph.clips.length} clips · ${graph.length} s · plays ${graph.scene}${probs.length ? '\n  ' + probs.map(p => `${p.level} ${p.where}: ${p.message}`).join('\n  ') : ''}`);
  return key;
}
async function frames(key, times, sub) {
  const out = path.join(OUT, sub ?? key.replace(/[@/]/g, '_')); mkdirSync(out, { recursive: true });
  for (let i = 0; i < times.length; i += 12) {
    const j = await call('POST', `${B}/${encodeURIComponent(key)}/frames`, { times: times.slice(i, i + 12), width: Number(process.env.WIDTH ?? 1600) });
    if (j.warnings?.length) console.log('warnings:', JSON.stringify(j.warnings).slice(0, 1500));
    for (const f of j.frames) {
      const file = path.join(out, `${f.t.toFixed(2).padStart(6, '0')}.jpg`);
      if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
      if (f.error) console.log(`${f.t.toFixed(2)} ERROR ${f.error}`);
    }
  }
  return out;
}
async function strip(key, step = 1.3, t0, t1) {
  const motion = await call('GET', `${B}`), sc = motion.scenes.find(s => s.key === key); if (!sc) throw new Error(`no take ${key}`);
  const L = sc.seq.length, a = t0 ?? 0, b = t1 ?? L, times = []; for (let t = a + .2; t < b; t += step) times.push(+t.toFixed(2));
  const out = path.join(OUT, key.replace(/[@/]/g, '_')); mkdirSync(out, { recursive: true });
  for (const f of readdirSync(out).filter(n => n.endsWith('.jpg'))) unlinkSync(path.join(out, f));
  await frames(key, times);
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8')), scene = doc.scenes.find(s => s.id === sc.scene), words = voiceWords(scene);
  const cap = times.map(t => words.filter(w => w.t >= t - 1.2 && w.t <= t + .2).map(w => w.said).join(' '));
  const sheetFile = path.join(OUT, `${key.replace(/[@/]/g, '_')}-strip.jpg`);
  execFileSync(path.join(process.env.HOME, '.local/vtracer/.venv/bin/python'), [path.join(ROOT, 'scripts/ai-app-v2/strip.py'), out, sheetFile, JSON.stringify(times.map((t, i) => [t, cap[i]]))], { stdio: 'inherit' });
  console.log(sheetFile);
}
async function check(key) {
  const motion = await call('GET', `${B}`), sc = motion.scenes.find(s => s.key === key); if (!sc) throw new Error(`no take ${key}`);
  console.log(`${key}: ${sc.problems.length} problems`); for (const p of sc.problems) console.log(`  ${p.level} ${p.where}: ${p.message}`);
  if (sc.dropped?.length) console.log('  dropped:', JSON.stringify(sc.dropped));
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'look') await look();
else if (cmd === 'part') for (const t of args) await part(t);
else if (cmd === 'take') for (const n of args) await writeTake(n);
else if (cmd === 'frames') console.log(await frames(args[0], args.slice(1).map(Number)));
else if (cmd === 'strip') await strip(args[0], args[1] ? Number(args[1]) : 1.3, args[2] ? Number(args[2]) : undefined, args[3] ? Number(args[3]) : undefined);
else if (cmd === 'check') await check(args[0]);
else console.log('look · part <type…> · take <nn…> · frames <key> t… · strip <key> [step] · check <key>');
