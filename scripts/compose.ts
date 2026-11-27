#!/usr/bin/env node
// The composition measures from the command line (docs/staging-checks/1-measures.md, A8): one take, several, or every
// take the video plays, through the API (its render page draws the frames, so the API must be up).
//
//   node --import tsx scripts/compose.ts <board> [take…] [--scene id] [--json] [--pictures dir] [--fixture file.json]
//                                        [--save name] [--against name] [--graph-still] [--most n]
//
// No take: every take in the board's play list, in the video's order, and the twin check across takes that follow
// each other (the camera leaving one phone for the next take's phone). --fixture lays rel and focus over takes that
// have none ({"<take>": {rel: {"<node>": {…}}, focus: […]}}). --save keeps the findings under
// renders/compose/<board>/<name>.json; --against prints what is new, what is gone and what stayed against one kept so.
// Ends with a table (take, scenes, hard, soft, allowed) and exits 1 while a hard finding is left.
import http from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const API = new URL(process.env.API ?? 'http://127.0.0.1:5845');
const args = process.argv.slice(2), flag = (k: string) => args.includes(k), opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const valued = new Set(['--scene', '--pictures', '--fixture', '--save', '--against', '--most']);
const plain = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1] ?? ''));
const [board, ...takesAsked] = plain;
if (!board) { console.log('node --import tsx scripts/compose.ts <board> [take…] [--scene id] [--json] [--pictures dir] [--fixture file.json] [--save name] [--against name] [--graph-still] [--most n]'); process.exit(2); }

/** A POST that waits as long as the measures take (fetch gives up after five minutes without a reply). */
function post(url: string, body: unknown): Promise<{ status: number; json: unknown }> {
  return new Promise((ok, no) => {
    const data = Buffer.from(JSON.stringify(body));
    const req = http.request({ hostname: API.hostname, port: API.port, path: url, method: 'POST', headers: { 'content-type': 'application/json', 'content-length': data.length } }, res => {
      const parts: Buffer[] = []; res.on('data', c => parts.push(c)); res.on('end', () => { const text = Buffer.concat(parts).toString('utf8'); try { ok({ status: res.statusCode ?? 0, json: JSON.parse(text) }); } catch { ok({ status: res.statusCode ?? 0, json: { error: text.slice(0, 400) } }); } });
    });
    req.on('error', no); req.end(data);
  });
}

interface Finding { key: string; kind: string; level: 'hard' | 'soft'; scene: string; at: number[]; line: string; allowed?: string }
interface Edge { t: number; cam: number[]; nodes: { id: string; type: string; weight: number }[] }
interface Report { key: string; findings: Finding[]; text: string; pictures: { scene: string; t: number; jpeg: string; about: string }[]; stats: { frames: number; ms: number; hard: number; soft: number; allowed: number }; edges?: { first?: Edge; last?: Edge; end: number } }

const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${board}.json`), 'utf8')) as { scenes: { id: string }[]; frame?: [number, number] };
const project = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', 'motion', board, 'project.json'), 'utf8')) as { play?: Record<string, string> };
const inOrder = [...new Set(doc.scenes.map(s => project.play?.[s.id]).filter((k): k is string => !!k))];
const takes = takesAsked.length ? takesAsked : inOrder;
const fixture = opt('--fixture') ? JSON.parse(readFileSync(path.resolve(opt('--fixture')!), 'utf8')) as Record<string, { rel?: unknown; focus?: unknown }> : {};
const picDir = opt('--pictures') ? path.resolve(opt('--pictures')!) : null;
if (picDir) mkdirSync(picDir, { recursive: true });
const keep = path.join(ROOT, 'renders', 'compose', board);

const reports: Report[] = [];
for (const key of takes) {
  const fx = fixture[key] ?? {};
  const body = { ...(opt('--scene') && { scenes: [opt('--scene')] }), ...(fx.rel ? { rel: fx.rel } : {}), ...(fx.focus ? { focus: fx.focus } : {}), ...(flag('--graph-still') && { still: 'graph' }), ...(opt('--most') && { most: Number(opt('--most')) }), ...(flag('--debug') && { debug: true }), pictures: picDir ? 'failing' : 'none' };
  process.stderr.write(`${key}: measuring…\n`);
  const r = await post(`/api/storyboards/${encodeURIComponent(board)}/motion/${encodeURIComponent(key)}/compose`, body);
  if (r.status !== 200) { console.log(`${key}: ${r.status} ${JSON.stringify(r.json).slice(0, 600)}`); process.exitCode = 1; continue; }
  const rep = r.json as Report;
  reports.push(rep);
  if (!flag('--json')) { console.log(rep.text); console.log(`(${rep.stats.frames} frames measured in ${Math.round(rep.stats.ms / 1000)} s)\n`); }
  if (flag('--debug')) { mkdirSync(keep, { recursive: true }); writeFileSync(path.join(keep, `${key.replace(/[@/]/g, '_')}-debug.json`), JSON.stringify((rep as unknown as { debug: unknown }).debug, null, 1)); }
  if (picDir) for (const p of rep.pictures) { const f = path.join(picDir, `${key.replace(/[@/]/g, '_')}-${p.scene}-${p.t}.jpg`); writeFileSync(f, Buffer.from(p.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64')); console.log(`picture: ${f} (${p.about})`); }
}

// a twin across takes: the camera leaving one thing for the next take's thing of the same kind
const FR = doc.frame ?? [1600, 900];
const across: Finding[] = [];
for (let i = 1; i < reports.length; i++) {
  const a = reports[i - 1], b = reports[i];
  if (inOrder.indexOf(b.key) !== inOrder.indexOf(a.key) + 1) continue;
  const la = a.edges?.last, fb = b.edges?.first; if (!la || !fb) continue;
  const gap = (a.edges!.end - la.t) + fb.t, moved = Math.hypot((la.cam[3] ?? 0) - (fb.cam[3] ?? 0), (la.cam[5] ?? 0) - (fb.cam[5] ?? 0)), ortho = Number(la.cam[7]) || 1;
  for (const n of la.nodes) {
    const m = fb.nodes.find(x => x.type === n.type);
    if (m && gap <= 6 && moved >= ortho * FR[0] / FR[1]) across.push({ key: `twin|${n.type}|${a.key}|${b.key}`, kind: 'twin', level: 'soft', scene: '', at: [], line: `${a.key} leaves ${n.id} (${n.type}) and ${b.key} opens on another ${n.type}, ${m.id}, ${Math.round(gap * 10) / 10} s later after the camera travels: keep the one and clear round it.` });
  }
}
if (across.length && !flag('--json')) { console.log('Across takes:'); for (const f of across) console.log(`soft ${f.key}  ${f.line}`); console.log(''); }

// kept, compared
const now = Object.fromEntries(reports.map(r => [r.key, r.findings.map(f => ({ key: f.key, scene: f.scene, level: f.level, kind: f.kind, line: f.line, allowed: f.allowed ?? null }))]));
if (opt('--against')) {
  const file = path.join(keep, `${opt('--against')}.json`);
  if (!existsSync(file)) console.log(`No kept run "${opt('--against')}" (${file}).`);
  else {
    const was = JSON.parse(readFileSync(file, 'utf8')).takes as typeof now;
    for (const key of Object.keys(now)) {
      const before = new Set((was[key] ?? []).map(f => `${f.scene}|${f.key}`)), after = new Set(now[key].map(f => `${f.scene}|${f.key}`));
      const fresh = now[key].filter(f => !before.has(`${f.scene}|${f.key}`)), gone = (was[key] ?? []).filter(f => !after.has(`${f.scene}|${f.key}`));
      console.log(`${key} against ${opt('--against')}: ${gone.length} gone, ${fresh.length} new, ${after.size - fresh.length} stayed`);
      for (const f of gone.filter(f => f.level === 'hard')) console.log(`  gone  ${f.key} (${f.scene})`);
      for (const f of fresh.filter(f => f.level === 'hard')) console.log(`  NEW   ${f.key} (${f.scene}): ${f.line.slice(0, 160)}`);
    }
  }
}
if (opt('--save')) { mkdirSync(keep, { recursive: true }); const file = path.join(keep, `${opt('--save')}.json`); const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).takes : {}; writeFileSync(file, `${JSON.stringify({ at: Date.now(), takes: { ...old, ...now }, across: across.map(f => f.key) }, null, 1)}\n`); console.log(`kept: ${file}`); }

if (flag('--json')) console.log(JSON.stringify({ reports: reports.map(r => ({ ...r, pictures: r.pictures.map(p => ({ ...p, jpeg: undefined })) })), across }, null, 1));
else {
  console.log(`${'take'.padEnd(18)} ${'hard'.padStart(5)} ${'soft'.padStart(5)} ${'allowed'.padStart(8)} frames`);
  for (const r of reports) console.log(`${r.key.padEnd(18)} ${String(r.stats.hard).padStart(5)} ${String(r.stats.soft).padStart(5)} ${String(r.stats.allowed).padStart(8)} ${r.stats.frames}`);
}
if (reports.some(r => r.stats.hard > 0)) process.exitCode = 1;
