#!/usr/bin/env node
// Statistics for Finance in 3D space (2026-12-01): the paper desk as a world. A board's parts keep their drawing code
// (page pixels) and play on a stage of the 3D look `paper-desk`, where sheets, bars, lenses, coins and the rule are real
// things under a real camera (scripts/sff3d/desk3d.js).
//
//   node --import tsx scripts/sff3d.mjs look <board>            library/looks3d/paper-desk/look.js from the 2D kit + desk3d.js;
//                                                               the board's project turned to that look, its own data as the look's turn
//   node --import tsx scripts/sff3d.mjs part <board> <type…|all> a part from scripts/sff3d/parts/<type>.js + .json
//   node --import tsx scripts/sff3d.mjs take <board> <name…|all> [--desk|--collage]   a scene's takes from scripts/sff3d/takes/<name>.mjs: the paper desk (@desk) and the collage (@collage)
//   node --import tsx scripts/sff3d.mjs play <board> <desk|collage>   the whole video plays that take
//   node --import tsx scripts/sff3d.mjs frames <board> <key> t…  frames → renders/sff3d/<board>/<key>/
//   node --import tsx scripts/sff3d.mjs strip <board> <key> [step] [t0] [t1]   a contact sheet with the words said
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { voiceWords } from './sff/kit.mjs';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import { ANIMATIC_KIT } from '../src/storyboard/animatic.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const API = process.env.API ?? 'http://127.0.0.1:5845', HERE = path.join(ROOT, 'scripts/sff3d'), DIR = path.join(ROOT, 'storyboards/motion');
const LOOK = 'paper-desk';
// a board's own data after the look (episode 1: the Dow's decade, the v4 histogram)
const TAILS = { 'sff-1-is-the-stock-market-random-v4': ['scripts/sff1/dowdata.js', 'scripts/sff1/style.tail.js', 'scripts/sff3d/look.tail.js'], 'sff-2-why-50-then-50-loses-money': ['scripts/sff3d/ep2/look.tail.js'],
  // episode 3 draws with episode 2's helpers (the series' shared kit of cut paper, strips, the wooden rule, tiles) and adds its own
  'sff-3-why-diversification-works': ['scripts/sff3d/ep2/look.tail.js', 'scripts/sff3d/ep3/look.tail.js'],
  // the Buffett video plays in the same paper world, with episode 2's kit of cut paper and its own look (docs/buffett/plans)
  'why-berkshire-didnt-crash': ['scripts/sff3d/ep2/look.tail.js', 'scripts/buffett/look.tail.js'],
  // its 5-minute recut (docs/buffett2/plan.md): the same kit, and what the recut adds
  'buffett-legal-loophole': ['scripts/sff3d/ep2/look.tail.js', 'scripts/buffett/look.tail.js', 'scripts/buffett2/look.tail.js'],
  // the compression video (docs/compression/plan.md): its own look, Bench and Machine, on the same world
  'how-zip-works': ['scripts/zip/look.tail.js'] };
// a board with its own folder: its parts (and the shared ones it names) and its takes; the styles it has
const OWN = { 'sff-2-why-50-then-50-loses-money': { dir: 'scripts/sff3d/ep2', shared: ['desk'], styles: ['collage'] }, 'sff-3-why-diversification-works': { dir: 'scripts/sff3d/ep3', shared: ['desk'], styles: ['collage'] },
  'why-berkshire-didnt-crash': { dir: 'scripts/buffett', shared: [], styles: ['collage'] }, 'buffett-legal-loophole': { dir: 'scripts/buffett2', shared: [], styles: ['collage'] },
  'how-zip-works': { dir: 'scripts/zip', shared: [], styles: ['zip'] } };
const partFile = (board, type, ext) => { const f = OWN[board] && path.join(ROOT, OWN[board].dir, 'parts', `${type}.${ext}`); return f && existsSync(f) ? f : path.join(HERE, 'parts', `${type}.${ext}`); };
const takesDir = (board) => OWN[board] ? path.join(ROOT, OWN[board].dir, 'takes') : path.join(HERE, 'takes');
// the 2D helpers the world takes over (each keeps its drawing as <name>2d, for a sheet's own print)
const TAKEN = { glowLine: 'glowLine2d', sheet: 'sheet2d', slabBars: 'slabBars2d', lens: 'lens2d', brassRuler: 'brassRuler2d', peel: 'peel2d', deskLight: 'deskLight2d', ball3: 'ball3_2d', coin3: 'coin3_2d', sphere3: 'sphere3_2d', ball: 'ball2d' };

const call = async (method, url, body) => {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(`${API}${url}`, { method, headers: { 'content-type': 'application/json', origin: API }, ...(body !== undefined && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(10 * 60_000) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(`${url}: ${r.status} ${JSON.stringify(j).slice(0, 1800)}`), { status: r.status });
      return j;
    } catch (e) { if (e.status || k >= 3) throw e; console.log(`the API went away (${e.cause?.code ?? e.message}); waiting…`); await new Promise(ok => setTimeout(ok, 4000)); }
  }
};
const M = (board) => `/api/storyboards/${board}/motion`;

function lookCode() {
  const kit = readdirSync(path.join(ROOT, 'scripts/sff/kit2d')).filter(f => f.endsWith('.js')).sort().map(f => path.join(ROOT, 'scripts/sff/kit2d', f));
  let flat = [path.join(ROOT, 'scripts/sff1/style.head.js'), ...kit].map(f => readFileSync(f, 'utf8')).join('\n');
  for (const [name, to] of Object.entries(TAKEN)) {
    const re = new RegExp(`function ${name}\\(`, 'g'); if (!re.test(flat)) throw new Error(`the 2D kit has no function ${name}`);
    flat = flat.replace(re, `function ${to}(`);
  }
  return `/* RECIPE — Paper Desk (3D), Statistics for Finance. GENERATED by scripts/sff3d.mjs look: edit scripts/sff3d/desk3d.js\n   and the 2D kit (scripts/sff1/style.head.js, scripts/sff/kit2d), never this file. */\n${ANIMATIC_KIT}\n${flat}\n${readFileSync(path.join(HERE, 'desk3d.js'), 'utf8')}`;
}
async function look(board) {
  const dir = path.join(ROOT, 'library/looks3d', LOOK); mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'look.js'), lookCode());
  writeFileSync(path.join(dir, 'look.json'), `${JSON.stringify({ id: LOOK, name: 'Paper Desk (3D)', notes: 'Statistics for Finance: a paper desk in window light as a 3D world. 1 unit = 1 px of the 1600 × 900 page (x right, z down the page, y up). A part keeps its page drawing, draw(c, p, ch, x), and plays it on a stage: build(p, x) { return pdStage(draw); } update(o, p, ch, x) { pdPlay(o, p, ch, x); }. Ink is printed on the desk; sheet() lays a real sheet with its shadow, slabBars() stands bars of card, lens() a glass disc that magnifies, coin3() / ball3() / sphere3() / brassRuler() the props, peel() rolls the dark sheet away; c = pdAbove(c) for ink that lies over things. Sun and shade lie in the world (part light). Generated by scripts/sff3d.mjs from scripts/sff3d/desk3d.js and the series\' 2D kit.', examples: [] }, null, 1)}\n`);
  let motion = readGraph(DIR, board);
  if (!motion) { console.log('made a motion graph:', JSON.stringify(await call('POST', `${M(board)}/look`, { look: { library: LOOK, version: 'v1', dim: '3d' } })).slice(0, 200)); motion = readGraph(DIR, board); }
  const was = JSON.stringify(motion.look);
  motion.look = { library: LOOK, version: 'v1', dim: '3d' };
  motion.lookPatch = { code: (TAILS[board] ?? []).map(f => readFileSync(path.join(ROOT, f), 'utf8')).join('\n') };
  // the 2D takes and the 2D-only parts cannot play in a world: they stay in git (commit 41a6811c)
  for (const key of Object.keys(motion.sequences ?? {})) if (key.endsWith('@sff')) delete motion.sequences[key];
  for (const t of Object.keys(motion.components ?? {})) if (!existsSync(partFile(board, t, 'js'))) delete motion.components[t];
  for (const [scene, key] of Object.entries(motion.play ?? {})) if (!motion.sequences?.[key]) delete motion.play[scene];
  writeGraph(DIR, board, motion);
  console.log(`${board}: look ${was} → ${JSON.stringify(motion.look)} · look.js ${readFileSync(path.join(dir, 'look.js'), 'utf8').length} chars`);
}
const STAGE = `\n// the part plays its drawing on a stage of the desk's world (scripts/sff3d/desk3d.js)\nif (typeof build !== 'function') { var build = function (p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }; var update = function (o, p, ch, x) { pdPlay(o, p, ch, x); }; }\n`;
function partCode(board, type) {
  const code = readFileSync(partFile(board, type, 'js'), 'utf8');
  return /\nfunction build\(/.test(code) ? code : `${code}\nfunction build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }\nfunction update(o, p, ch, x) { pdPlay(o, p, ch, x); }\n`;
}
async function part(board, type) {
  const code = partCode(board, type), def = JSON.parse(readFileSync(partFile(board, type, 'json'), 'utf8'));
  const motion = await call('GET', M(board));
  if (motion.defs?.[type]) {
    await call('POST', `${M(board)}/type`, { type, about: def.about, channels: def.channels });
    const r = await call('POST', `${M(board)}/code`, { type, code }).catch(e => { if (/Nothing changed/.test(e.message)) return { warnings: ['code unchanged'] }; throw e; });
    const pj = path.join(DIR, board, 'parts', type, 'part.json'), cur = JSON.parse(readFileSync(pj, 'utf8'));
    writeFileSync(pj, `${JSON.stringify({ ...cur, about: def.about, size: def.size, params: def.params ?? {}, channels: def.channels }, null, 1)}\n`);
    console.log(`${type}: code changed${r.warnings?.length ? ' · ' + r.warnings.join('; ') : ''}`);
  } else {
    const r = await call('POST', `${M(board)}/type/new`, { type, about: def.about, code, size: def.size, params: def.params ?? {}, channels: def.channels });
    console.log(`${type}: new${r.warnings?.length ? ' · ' + r.warnings.join('; ') : ''}`);
  }
}
const allParts = (board) => OWN[board] ? [...OWN[board].shared, ...readdirSync(path.join(ROOT, OWN[board].dir, 'parts')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5))] : readdirSync(path.join(HERE, 'parts')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
async function take(board, name, style = '') {
  const m = await import(`${path.join(takesDir(board), `${name}.mjs`)}?${Date.now()}`), { key, graph } = m.build(style);
  const motion = readGraph(DIR, board);
  if (!motion.sequences?.[key]) await call('POST', `${M(board)}/take`, { key, graph });
  else { motion.sequences[key] = graph; writeGraph(DIR, board, motion); }
  // (a new take leaves what plays as it is: `play` turns the whole video to one or the other)
  const chk = await call('POST', `${M(board)}/check`, { names: [key] }).catch(e => ({ lines: [String(e.message)] }));
  const probs = (chk.lines ?? []).filter(l => !/^ok\b/i.test(l));
  console.log(`${key}: ${graph.instances.length} nodes · ${graph.clips.length} clips · ${graph.length} s${probs.length ? '\n  ' + probs.join('\n  ') : ''}`);
}
const outDir = (board, key) => path.join(ROOT, 'renders/sff3d', board, key.replace(/[@/]/g, '_'));
async function frames(board, key, times, tag = '') {
  const out = outDir(board, key); mkdirSync(out, { recursive: true });
  for (let i = 0; i < times.length; i += 8) {
    const j = await call('POST', `${M(board)}/${encodeURIComponent(key)}/frames`, { times: times.slice(i, i + 8), width: Number(process.env.WIDTH ?? 1600) });
    if (j.warnings?.length) console.log('warnings:', JSON.stringify(j.warnings).slice(0, 1500));
    for (const f of j.frames) {
      if (f.jpeg) writeFileSync(path.join(out, `${tag}${f.t.toFixed(2).padStart(6, '0')}.jpg`), Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
      if (f.error) console.log(`${f.t.toFixed(2)} ERROR ${f.error}`);
    }
  }
  return out;
}
async function strip(board, key, step = 1.3, t0, t1) {
  const motion = await call('GET', M(board)), sc = motion.scenes.find(s => s.key === key); if (!sc) throw new Error(`no take ${key}`);
  const L = sc.seq.length, a = t0 ?? 0, b = t1 ?? L, times = []; for (let t = a + .2; t < b; t += step) times.push(+t.toFixed(2));
  const out = outDir(board, key) + '-strip'; mkdirSync(out, { recursive: true });
  for (const f of readdirSync(out).filter(n => n.endsWith('.jpg'))) unlinkSync(path.join(out, f));
  const got = await frames(board, key, times);
  for (const t of times) { const n = `${t.toFixed(2).padStart(6, '0')}.jpg`; if (existsSync(path.join(got, n))) writeFileSync(path.join(out, n), readFileSync(path.join(got, n))); }
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${board}.json`), 'utf8')), scene = doc.scenes.find(s => s.id === sc.scene);
  let words = []; try { words = voiceWords(board, scene); } catch (e) {}
  const cap = times.map(t => words.filter(w => w.t >= t - 1.2 && w.t <= t + .2).map(w => w.said).join(' '));
  const sheetFile = `${outDir(board, key)}-strip${t0 !== undefined ? `-${Math.round(t0)}` : ''}.jpg`;
  execFileSync(path.join(process.env.HOME, '.local/vtracer/.venv/bin/python'), [path.join(ROOT, 'scripts/ai-app-v2/strip.py'), out, sheetFile, JSON.stringify(times.map((t, i) => [t, cap[i]]))], { stdio: 'inherit' });
  console.log(sheetFile);
}

const [cmd, board, ...args] = process.argv.slice(2);
if (!board || !existsSync(path.join(ROOT, 'storyboards', `${board}.json`))) console.log('look|part|take|frames|strip <board> …  (no such board: ' + board + ')');
else if (cmd === 'look') await look(board);
else if (cmd === 'part') for (const t of (args[0] === 'all' ? allParts(board) : args)) await part(board, t);
else if (cmd === 'take') { const styles = args.includes('--collage') ? ['collage'] : args.includes('--desk') ? [''] : OWN[board]?.styles ?? ['', 'collage']; const names = args.filter(a => !a.startsWith('--')); for (const n of names[0] === 'all' ? readdirSync(takesDir(board)).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)) : names) for (const st of styles) await take(board, n, st); }
else if (cmd === 'play') { const motion = await call('GET', M(board)); for (const s of motion.scenes ?? []) if (s.key?.endsWith(`@${args[0]}`)) await call('POST', `${M(board)}/play`, { scene: s.scene ?? s.key.split('@')[0], key: s.key }); console.log(`${board}: every scene plays its @${args[0]} take`); }
else if (cmd === 'frames') console.log(await frames(board, args[0], args.slice(1).map(Number)));
else if (cmd === 'strip') await strip(board, args[0], args[1] ? Number(args[1]) : 1.3, args[2] ? Number(args[2]) : undefined, args[3] ? Number(args[3]) : undefined);
else console.log('look · part · take · frames · strip');
