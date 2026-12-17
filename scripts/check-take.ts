// One command for checking a take from the shell, with the same measures the in-app chat's look_at and the review loop use
// (mcp/chat-server.ts look_at, tools/chat/review-loop.ts). No browser needed: everything is drawn by the API's render page.
//   node --import tsx scripts/check-take.ts <board> <take-key> [--every 1.5] [--from s] [--to s] [--width 1280] [--skip a,b]
// Writes renders/checks/<board>/<take_key>/: report.md, strip-N.jpg (contact sheets, a frame every --every s with the
// time and the words said under it), overlap-<t>.jpg (the Overlap view) and jumps.jpg. Times are on the take's clock.
// The report: parts drawn with their last good code (a syntax error), overlaps / things over a board's edge / pressed to
// the frame's edge / words onto things / words too small for a phone (watch.ts craftOf), lines through words and words
// cut by the edge (crossings), what the Overlap view marks, the composition measures (compose.ts), jumps (a pop within one
// frame), dropped or repeated frames (12 frames at 1/30 s must all differ), and, on 3D takes, the take watched with its
// voice (said-and-shown, holds, still stretches, the cut in). Measures are a floor, not the verdict: look at the strips.
import { createHash } from 'node:crypto';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { readStoryboard } from '../tools/storyboard-store.ts';
import { readMotion, componentsOf } from '../tools/motion/store.ts';
import { clockOf, craftOf, watchOf, watchTake, watchText, type CraftFrame, type Sig } from '../tools/motion/watch.ts';
import { durationOf, frameOf } from '../src/storyboard/types.ts';

const [board, key, ...rest] = process.argv.slice(2);
if (!board || !key) { console.error('node --import tsx scripts/check-take.ts <board> <take-key> [--every 1.5] [--from s] [--to s] [--width 1280] [--skip a,b]'); process.exit(1); }
const opt = (n: string) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : undefined; };
const API = process.env.API ?? 'http://127.0.0.1:5845', BASE = `${API}/api/storyboards/${encodeURIComponent(board)}/motion/${encodeURIComponent(key)}`;
const post = async <T>(route: string, body: unknown): Promise<T> => {
  const r = await fetch(`${BASE}/${route}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(600_000) });
  if (!r.ok) throw new Error(`${route}: ${r.status} ${await r.text()}`);
  return r.json() as Promise<T>;
};
type Frame = CraftFrame & { jpeg: string; error?: string; crossings?: string[]; viewText?: string };
const jpeg = (d: string) => Buffer.from(d.replace(/^data:image\/\w+;base64,/, ''), 'base64');
const r2 = (t: number) => Math.round(t * 100) / 100;

const doc = await readStoryboard(board), motion = await readMotion(board), seq = motion?.sequences[key];
if (!seq) throw new Error(`No take "${key}" on ${board}. Takes: ${Object.keys(motion?.sequences ?? {}).join(', ')}`);
const is3d = seq.dim === '3d', length = seq.length ?? durationOf(doc.scenes.find(s => s.id === seq.scene)!);
const from = Number(opt('from') ?? 0), to = Math.min(length - 0.02, Number(opt('to') ?? length)), every = Number(opt('every') ?? 1.5), width = Number(opt('width') ?? 1280);
const OUT = path.join('renders/checks', board, key.replace(/[@/]/g, '_')); await rm(OUT, { recursive: true, force: true }); await mkdir(OUT, { recursive: true });
const times: number[] = []; for (let t = from; t <= to + 1e-6; t += every) times.push(r2(t));
const report: string[] = [`# ${board} · ${key} · ${from}–${r2(to)} s of ${r2(length)} s (${is3d ? '3D' : '2D'})`, ''];
const section = (title: string, lines: string[]) => report.push(`## ${title}`, '', ...(lines.length ? lines : ['none']), '');

// the words said, on the take's clock (for the strip labels)
const scene = doc.scenes.find(s => s.id === seq.scene)!, sceneStart = scene.start ?? 0;
const words = (await watchTake(doc, motion!, key)).words.filter(w => w.scene === seq.scene).map(w => ({ s: w.text, t: w.start }));  // already on the take's clock

// 1. frames with their nodes and words, in batches of 12
const frames: Frame[] = [], warnings = new Set<string>();
for (let i = 0; i < times.length; i += 12) {
  const got = await post<{ frames: Frame[]; warnings?: string[] }>('frames', { times: times.slice(i, i + 12), width, rects: true, ...(is3d && { words: true, crossings: true }) });
  frames.push(...got.frames); got.warnings?.forEach(w => warnings.add(w));
}
section('Parts drawn with their last good code (fix these first)', [...warnings]);
section('Frames that failed to draw', frames.filter(f => f.error).map(f => `${f.t} s: ${f.error}`));

// 2. contact sheets: 2 columns, the time and the words said within ±every/2 under each frame
const dir = path.join(OUT, 'frames'); await mkdir(dir, { recursive: true });
const ok = frames.filter(f => f.jpeg && !f.error);
for (const f of ok) {
  const said = words.filter(w => Math.abs(w.t - f.t) <= every / 2).map(w => w.s).join(' ').replace(/['":\\%]/g, '').slice(0, 90);
  const file = path.join(dir, `${f.t.toFixed(2).padStart(6, '0')}.jpg`); await writeFile(file, jpeg(f.jpeg));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', `scale=800:-2,pad=iw:ih+44:0:0:#111111,drawtext=text='${f.t.toFixed(1)} s   ${said}':x=10:y=h-32:fontsize=20:fontcolor=white`, file + '.l.jpg']);
}
const per = 8;
for (let s = 0; s * per < ok.length; s++) {
  const part = ok.slice(s * per, s * per + per), args = part.flatMap(f => ['-i', path.join(dir, `${f.t.toFixed(2).padStart(6, '0')}.jpg.l.jpg`)]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...args, '-filter_complex', `concat=n=${part.length}:v=1,tile=2x${Math.ceil(part.length / 2)}`, '-frames:v', '1', path.join(OUT, `strip-${s + 1}.jpg`)]);
}

// 3. craft and words, measured (3D: nodes and words; 2D: nodes only)
if (is3d) {
  const defs = (await componentsOf(board, motion!)).defs as Record<string, { channels?: Record<string, unknown> }>;
  const drawn = new Set(Object.entries(defs).filter(([, d]) => 'write' in (d.channels ?? {}) || 'draw' in (d.channels ?? {})).map(([k]) => k));
  const skip = (opt('skip') ?? '').split(',').filter(Boolean);
  section('Craft: overlaps, over an edge, pressed to the frame edge, words onto things, words too small (watch.ts craftOf)', craftOf(ok, frameOf(doc), drawn, false, { skip }));
  section('Words: lines through them, words over words, cut by the edge (crossings)', ok.filter(f => f.crossings?.length).map(f => `${f.t} s: ${f.crossings!.join('; ')}`));
}

// 4. the Overlap view at up to 6 moments through the stretch
const ov = Array.from({ length: Math.min(6, times.length) }, (_, i) => times[Math.round(i * (times.length - 1) / Math.max(1, Math.min(6, times.length) - 1))]);
const views = (await post<{ frames: Frame[] }>('frames', { times: [...new Set(ov)], width: 960, view: 'overlap' })).frames;
for (const f of views) if (f.jpeg) await writeFile(path.join(OUT, `overlap-${f.t.toFixed(1)}.jpg`), jpeg(f.jpeg));
section('Overlap view (pink = hidden by another thing, orange = past the frame edge)', views.map(f => `${f.t} s: ${(f.viewText ?? f.error ?? '').replace(/\n/g, ' ')}`));

// 5. composition (3D) and jumps
if (is3d) {
  const co = await post<{ text?: string; findings?: unknown[] }>('compose', { from, to, pictures: 'none', most: 60 }).catch(e => ({ text: `compose failed: ${e.message}` }));
  section('Composition (compose.ts)', [co.text ?? JSON.stringify(co.findings ?? [])]);
}
const ju = await post<{ text: string; sheet: string | null }>('jumps', {}).catch(e => ({ text: `jumps failed: ${e.message}`, sheet: null }));
if (ju.sheet) await writeFile(path.join(OUT, 'jumps.jpg'), jpeg(ju.sheet));
section('Jumps: part of the frame changing within one frame (a pop, a snap)', [ju.text]);

// 6. dropped or repeated frames: 12 frames 1/30 s apart at up to 5 places must all differ
const spots = Array.from({ length: Math.min(5, times.length) }, (_, i) => r2(from + (to - from - 0.4) * i / Math.max(1, Math.min(5, times.length) - 1)));
const dupes: string[] = [];
for (const t0 of spots) {
  const got = (await post<{ frames: Frame[] }>('frames', { times: Array.from({ length: 12 }, (_, i) => r2(t0 + i / 30)), width: 480 })).frames;
  const n = new Set(got.map(f => createHash('md5').update(f.jpeg ?? '').digest('hex'))).size;
  dupes.push(`${t0} s: ${n} of 12 frames differ${n < 12 ? '  <- repeated frames (a held clock or a dropped frame)' : ''}`);
}
section('Frame by frame (1/30 s)', dupes);

// 7. watched with the voice (3D takes): said and shown, holds, still stretches, the cut in
if (is3d) {
  const sigsOf = async (k: string, ts: number[]): Promise<Sig[]> => {
    const out: Sig[] = [];
    for (let i = 0; i < ts.length; i += 48) out.push(...(await fetch(`${API}/api/storyboards/${encodeURIComponent(board)}/motion/${encodeURIComponent(k)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times: ts.slice(i, i + 48), width: 320, sig: true }) }).then(r => r.json() as Promise<{ frames: { t: number; sig?: number[] }[] }>)).frames.flatMap(f => (f.sig ? [{ t: f.t, sig: f.sig }] : [])));
    return out;
  };
  const scenes = (seq.span ?? [seq.scene]).map(id => doc.scenes.find(s => s.id === id)!).filter(Boolean);
  const ws = await watchOf(doc, motion!, scenes, () => key, sigsOf);
  section(`Watched with the voice (times in the video; the scene starts at ${clockOf(sceneStart)})`, [watchText(doc, ws, scenes, ['sync', 'endings', 'stills', 'cuts'])]);
}

await writeFile(path.join(OUT, 'report.md'), report.join('\n'));
console.log(report.join('\n'));
console.log(`\n${OUT}/: report.md, ${Math.ceil(ok.length / per)} strip(s), ${views.length} overlap view(s)${ju.sheet ? ', jumps.jpg' : ''}`);
