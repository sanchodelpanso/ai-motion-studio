// Step 2 of docs/chat-agent-plan.md, on a board already kept as files (scripts/migrate-project.ts): each part's code
// into its folder (parts/<type>/), a take's own code and its overlay beside its take (takes/<key>/), and a shot's clips
// into one file per scene (takes/<key>/clips/01-<scene>.jsonl …, through the store, which places them on the voice).
//
//   node --import tsx scripts/migrate-split.ts <board> [--takes k1,k2]
//
// Checked as the first step was: one frame of every played take (and the takes named) drawn before and after through
// the running API at :5845, the same when PSNR ≥ 40 dB. Every reference to a moved file is rewritten (parts, takes,
// stills), and the code's history (_history/) follows it.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, rmdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { codeFile, codePath, keptAsFiles, overlayFile, readMotion, updateMotion } from '../tools/motion/store.ts';
import { DATA_ROOT } from '../tools/paths.ts';

const args = process.argv.slice(2), board = args.find(a => !a.startsWith('--'));
const extra = (args[args.indexOf('--takes') + 1] ?? '').split(',').filter(k => args.includes('--takes') && k);
if (!board) { console.log('node --import tsx scripts/migrate-split.ts <board> [--takes k1,k2]'); process.exit(1); }
if (!keptAsFiles(board)) throw new Error(`${board} is not kept as files yet: node scripts/migrate-project.ts ${board} first.`);
const OUT = path.join(DATA_ROOT, 'renders', 'migrations', board, 'split');
type Obj = Record<string, unknown>;

async function frames(keys: string[], lengths: Record<string, number>): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const key of keys) {
    const t = Math.round((lengths[key] ?? 4) * 0.6 * 100) / 100;
    const r = await fetch(`http://127.0.0.1:5845/api/storyboards/${board}/motion/${encodeURIComponent(key)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times: [t], width: 640 }) });
    if (!r.ok) throw new Error(`${key}: frames ${r.status} ${(await r.text()).slice(0, 300)}`);
    const f = ((await r.json()) as { frames: { jpeg: string; error?: string }[] }).frames[0];
    if (f.error) throw new Error(`${key}: ${f.error}`);
    out[key] = f.jpeg;
  }
  return out;
}

const before0 = (await readMotion(board))!;
const keys = [...new Set([...Object.values(before0.play ?? {}), ...extra])].filter(k => before0.sequences[k]);
const lengths = Object.fromEntries(keys.map(k => [k, before0.sequences[k].length ?? 4]));
const before = await frames(keys, lengths);

// the moves: old file → new, for code kept where the store no longer makes it
const moves = new Map<string, string>();
await updateMotion(board, m => {
  if (!m) throw new Error('no graph');
  for (const [type, d] of Object.entries(m.components)) if (d.code && !d.code.file.startsWith('parts/')) moves.set(d.code.file, codeFile(type));
  for (const [key, s] of Object.entries(m.sequences)) {
    for (const [type, d] of Object.entries(s.components ?? {})) if (d.code && !d.code.file.startsWith('takes/')) moves.set(d.code.file, codeFile(type, key));
    if (s.overlay && !s.overlay.file.startsWith('takes/')) moves.set(s.overlay.file, overlayFile(key));
  }
  for (const [from, to] of moves) {
    if (!existsSync(codePath(board, from))) { moves.delete(from); continue; }
    mkdirSync(path.dirname(codePath(board, to)), { recursive: true });
    renameSync(codePath(board, from), codePath(board, to));
  }
  // every reference to a moved file, wherever it is (a still keeps the take it was drawn from, own code and all)
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) { v.forEach(walk); return; }
    if (!v || typeof v !== 'object') return;
    const o = v as Obj;
    if (typeof o.file === 'string' && moves.has(o.file)) o.file = moves.get(o.file);
    for (const x of Object.values(o)) walk(x);
  };
  walk(m);
}, m => m);

// the code's history follows it, under its new name
const history = codePath(board, '_history'), hist = existsSync(history) ? readdirSync(history) : [];
let renamed = 0;
for (const [from, to] of moves) {
  const a = `${from.replace(/[/@]/g, '_')}.`, b = `${to.replace(/[/@]/g, '_')}.`;
  for (const f of hist) if (f.startsWith(a) && /^\d+\.js$/.test(f.slice(a.length))) { renameSync(path.join(history, f), path.join(history, b + f.slice(a.length))); renamed++; }
}
// take folders the code moved out of, left empty
for (const from of moves.keys()) { const d = path.dirname(codePath(board, from)); if (d !== codePath(board, '.') && existsSync(d) && !readdirSync(d).length) rmdirSync(d); }

// written again through the store: a shot's clips go into their scenes' files
await updateMotion(board, () => undefined, m => m);

const after = await frames(keys, lengths), scores: Record<string, number> = {};
mkdirSync(OUT, { recursive: true });
for (const k of keys) {
  const pic = (side: string, jpeg: string) => { const f = path.join(OUT, `${k}.${side}.jpg`); writeFileSync(f, Buffer.from(jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64')); return f; };
  const out = spawnSync('ffmpeg', ['-hide_banner', '-i', pic('before', before[k]), '-i', pic('after', after[k]), '-lavfi', 'psnr', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const m = /average:(inf|[\d.]+)/.exec(out);
  scores[k] = m ? (m[1] === 'inf' ? Infinity : Number(m[1])) : 0;
}
const differ = keys.filter(k => scores[k] < 40);
console.log(`${board}: ${moves.size} code files moved, ${renamed} history files renamed; ${keys.length} takes drawn before and after, ${differ.length ? `${differ.length} differ: ${differ.map(k => `${k} ${scores[k].toFixed(1)} dB`).join(', ')}` : `all the same (lowest ${Math.min(...Object.values(scores)).toFixed(1)} dB)`}; pictures in ${path.relative(DATA_ROOT, OUT)}`);
