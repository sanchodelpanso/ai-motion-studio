// Moves a board's motion graph from storyboards/motion/<board>.json into its folder as files (format 2,
// tools/motion/project-files.ts, docs/chat-agent-plan.md).
//
//   node scripts/migrate-project.ts <board…>           move, checked: the graph read back from the files must equal
//                                                      the old one, and one frame of every played take must draw the
//                                                      the same before and after (through the running API at :5845;
//                                                      a frame drawn twice differs a little, ~49 dB, so the same is
//                                                      PSNR ≥ 40 dB)
//   node scripts/migrate-project.ts <board…> --dry     write the files to renders/migrations/<board>/dry/ only
//
// The old file is kept as renders/migrations/<board>.v1.json (outside git); storyboards/motion/<board>.json goes.
// Older boards are never moved: only the boards named.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { isProject, readProject, writeProject } from '../tools/motion/project-files.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MOTION = path.join(ROOT, 'storyboards', 'motion'), OUT = path.join(ROOT, 'renders', 'migrations');
const API = 'http://127.0.0.1:5845';
const args = process.argv.slice(2), dry = args.includes('--dry'), boards = args.filter(a => !a.startsWith('--'));
if (!boards.length) { console.log('node scripts/migrate-project.ts <board…> [--dry]'); process.exit(1); }

type Doc = { sequences: Record<string, { length?: number }>; play?: Record<string, string> };

/** One frame of every take that plays, at 60% of its length: base64 JPEG by take. */
async function frames(board: string, doc: Doc): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const key of [...new Set(Object.values(doc.play ?? {}))]) {
    const seq = doc.sequences[key];
    if (!seq) continue;
    const t = Math.round((seq.length ?? 4) * 0.6 * 100) / 100;
    const r = await fetch(`${API}/api/storyboards/${board}/motion/${encodeURIComponent(key)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times: [t], width: 640 }) });
    if (!r.ok) throw new Error(`${key}: frames ${r.status} ${(await r.text()).slice(0, 300)}`);
    const f = ((await r.json()) as { frames: { jpeg: string; error?: string }[] }).frames[0];
    if (f.error) throw new Error(`${key}: ${f.error}`);
    out[key] = f.jpeg;
  }
  return out;
}

for (const board of boards) {
  const file = path.join(MOTION, `${board}.json`), dir = path.join(MOTION, board);
  if (isProject(dir)) { console.log(`${board}: kept as files already`); continue; }
  if (!existsSync(file)) { console.log(`${board}: no ${path.relative(ROOT, file)}`); continue; }
  const text = readFileSync(file, 'utf8'), doc = JSON.parse(text) as Doc & Record<string, unknown>;
  if (dry) {
    const at = path.join(OUT, board, 'dry');
    rmSync(at, { recursive: true, force: true });
    const w = writeProject(at, doc);
    console.log(`${board}: ${w.wrote.length} files in ${path.relative(ROOT, at)}`);
    continue;
  }
  const before = await frames(board, doc);
  mkdirSync(OUT, { recursive: true });
  copyFileSync(file, path.join(OUT, `${board}.v1.json`));
  const w = writeProject(dir, doc);
  const back = readProject(dir);
  if (JSON.stringify(back) !== JSON.stringify(doc)) {
    rmSync(path.join(dir, 'project.json'));
    throw new Error(`${board}: the graph read back from the files differs from the old one; project.json taken away, the old file stays`);
  }
  rmSync(file);
  const after = await frames(board, doc), at = path.join(OUT, board), scores: Record<string, number> = {};
  mkdirSync(at, { recursive: true });
  for (const k of Object.keys(before)) {
    const pic = (side: string, jpeg: string) => { const f = path.join(at, `${k}.${side}.jpg`); writeFileSync(f, Buffer.from(jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64')); return f; };
    const a = pic('before', before[k]), b = pic('after', after[k]);
    const out = spawnSync('ffmpeg', ['-hide_banner', '-i', a, '-i', b, '-lavfi', 'psnr', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
    const m = /average:(inf|[\d.]+)/.exec(out);
    scores[k] = m ? (m[1] === 'inf' ? Infinity : Number(m[1])) : 0;
  }
  const differ = Object.keys(scores).filter(k => scores[k] < 40);
  console.log(`${board}: ${w.wrote.length} files; ${Object.keys(before).length} played takes drawn before and after, ${differ.length ? `${differ.length} differ: ${differ.map(k => `${k} ${scores[k].toFixed(1)} dB`).join(', ')}` : `all the same (lowest ${Math.min(...Object.values(scores)).toFixed(1)} dB)`}; pictures in ${path.relative(ROOT, at)}`);
}
