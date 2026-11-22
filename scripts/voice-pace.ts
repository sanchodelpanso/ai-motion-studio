// A board's narration spoken slower (or faster) after the fact, without speaking it again: each clip is stretched in
// time with its pitch kept (tools/audio-stretch.ts), the layout is worked out again on the new lengths, and the
// speeds are written where the app keeps them (the board's voice speed, a sentence's own speed), so the Voice panel
// does not call the lines stale and a sentence spoken again later comes out at the same pace.
//
// For VoiceStudio's VoxCPM2, which ignores the speed it is asked for (a line comes out at its own pace, ±10% from one
// take to the next). The clips as they were spoken are kept in <voice folder>/original-pace/ and every run starts from
// them, so running it again with other numbers never stretches a stretch.
//
//   npx tsx scripts/voice-pace.ts plan  <board> [--speed 0.93] [--cap 3.4] [--max 1.3]
//   npx tsx scripts/voice-pace.ts apply <board> [--speed 0.93] [--cap 3.4] [--max 1.3]   (speed 1, cap 0: as spoken)
//
// --speed  the whole narration's speed (0.93: 7% slower than spoken)
// --cap    no sentence faster than this many words a second after that; a faster one is slowed more
// --max    the most any sentence is stretched (1.3: 30% longer)
// The API is at $API (default http://127.0.0.1:5845).
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { stretchPcm } from '../tools/audio-stretch.ts';
import { decodeWav, encodeWav } from '../tools/wav.ts';
import { ROOT } from '../tools/paths.ts';
import type { VoiceManifest, SpokenClip } from '../src/voice/api.ts';

const API = process.env.API ?? 'http://127.0.0.1:5845';
const args = process.argv.slice(2);
const flag = (f: string) => { const i = args.indexOf(f); return i >= 0 ? Number(args[i + 1]) : undefined; };
const [step, board] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const SPEED = flag('--speed') ?? 0.93, CAP = flag('--cap') ?? 3.4, MAX = flag('--max') ?? 1.3;
const dir = path.join(ROOT, 'renders', 'voice', board ?? ''), originals = path.join(dir, 'original-pace');

const call = async (route: string, body?: unknown, method = body === undefined ? 'GET' : 'POST') => {
  const r = await fetch(`${API}${route}`, { method, headers: { 'content-type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${route}: ${r.status} ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : null;
};
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
const ms = (n: number) => Math.round(n * 1000) / 1000;

interface Row { clip: SpokenClip; scene: string; part: string; wps: number; stretch: number; partSpeed?: number; speed: number }

/**
 * Every clip's speed from how it was spoken: the whole narration's, and more for a sentence still faster than the cap.
 * With a speed of 1 and a cap of 0 every sentence comes back as it was spoken.
 */
function plan(original: VoiceManifest): Row[] {
  return original.clips.map(clip => {
    const [scene, part] = [clip.id.slice(0, clip.id.lastIndexOf('__')), clip.id.slice(clip.id.lastIndexOf('__') + 2)];
    const wps = words(clip.text) / clip.seconds, base = 1 / SPEED;
    let stretch = base;
    if (CAP > 0) stretch = Math.max(base, wps / CAP);
    stretch = Math.min(MAX, stretch);
    // A sentence only gets a speed of its own when it needs 5% more than the board's: the sentence's speed multiplies the
    // board's, and the pair is what the clip is stretched by (and what the manifest says it was spoken at).
    const partSpeed = stretch > base * 1.05 ? Math.round(100 / (SPEED * stretch)) / 100 : undefined;
    const speed = SPEED * (partSpeed ?? 1);
    return { clip, scene, part, wps, stretch: 1 / speed, ...(partSpeed !== undefined && { partSpeed }), speed };
  });
}

function summary(rows: Row[], total: number) {
  const W = rows.reduce((n, r) => n + words(r.clip.text), 0), was = rows.reduce((n, r) => n + r.clip.seconds, 0), now = rows.reduce((n, r) => n + r.clip.seconds * r.stretch, 0);
  console.log(`${rows.length} sentences, ${W} words. Spoken as they are: ${(was / 60).toFixed(2)} min of speech, ${Math.round(W / was * 60)} wpm in the speech.`);
  console.log(`Stretched: ${(now / 60).toFixed(2)} min of speech, ${Math.round(W / now * 60)} wpm; the video, as it was spoken ${(total / 60).toFixed(2)} min, becomes about ${((total + now - was) / 60).toFixed(2)} min (+${(now - was).toFixed(0)} s), ${Math.round(W / (total + now - was) * 60)} wpm overall (the end and any hold not counted).`);
  const slowed = rows.filter(r => r.partSpeed !== undefined);
  console.log(`\n${slowed.length} sentences slowed more than the rest (they ran faster than ${CAP} words a second once slowed):`);
  for (const r of slowed) console.log(`  ${r.clip.id.padEnd(40)} ${r.wps.toFixed(2)} → ${(r.wps / r.stretch).toFixed(2)} w/s   x${r.stretch.toFixed(2)}  speed ${r.speed.toFixed(3)} (sentence ${r.partSpeed})  "${r.clip.text.slice(0, 56)}"`);
}

/** The video's length before the narration was stretched: the board kept with the originals, else the board as it is. */
async function lengthAsSpoken(doc: { duration: number }): Promise<number> {
  const file = path.join(originals, 'board.json');
  return existsSync(file) ? (JSON.parse(await readFile(file, 'utf8')) as { duration: number }).duration : doc.duration;
}

async function readOriginal(doc: unknown): Promise<VoiceManifest> {
  const file = path.join(originals, 'manifest.json');
  if (existsSync(file)) return JSON.parse(await readFile(file, 'utf8'));
  // first run: keep the clips, their word times, the manifest and the board (its layout) as they were
  await mkdir(originals, { recursive: true });
  await writeFile(path.join(originals, 'board.json'), `${JSON.stringify(doc)}\n`);
  const manifest = JSON.parse(await readFile(path.join(dir, 'manifest.json'), 'utf8')) as VoiceManifest;
  for (const c of manifest.clips) {
    await copyFile(path.join(dir, c.file), path.join(originals, c.file));
    const align = c.file.replace(/\.wav$/, '.align.json');
    if (existsSync(path.join(dir, align))) await copyFile(path.join(dir, align), path.join(originals, align));
  }
  await copyFile(path.join(dir, 'manifest.json'), file);
  return manifest;
}

async function apply() {
  const status = await call('/api/voice/status');
  if (status.job) throw new Error(`A voice job is running for "${status.job.board}". Wait for it.`);
  const doc = await call(`/api/storyboards/${board}`), original = await readOriginal(doc);
  // A sentence spoken since the originals were kept (new, or spoken again) is not theirs to stretch: it keeps its audio and
  // its own speed, and is said so at the end when that is not the pace asked for.
  const current = JSON.parse(await readFile(path.join(dir, 'manifest.json'), 'utf8')) as VoiceManifest;
  const since = new Set(current.clips.filter(c => original.clips.find(o => o.id === c.id)?.text !== c.text).map(c => c.id));
  const kept = current.clips.filter(c => since.has(c.id));
  const rows = plan(original).filter(r => !since.has(r.clip.id) && current.clips.some(c => c.id === r.clip.id));
  summary(rows, await lengthAsSpoken(doc));

  // 1. the speeds, where the app keeps them
  await call(`/api/storyboards/${board}`, { voice: { ...doc.voice, speed: SPEED } }, 'PATCH');
  const speeds = new Map(rows.filter(r => r.partSpeed !== undefined).map(r => [r.clip.id, r.partSpeed!]));
  let revision = doc.review?.revision ?? 0;
  for (const scene of doc.scenes as { id: string; narration: ({ id: string; say?: string; speed?: number } & Record<string, unknown>)[] }[]) {
    const next = scene.narration.map(n => {
      if (n.say === undefined || since.has(`${scene.id}__${n.id}`)) return n;
      const { speed: _, ...rest } = n, want = speeds.get(`${scene.id}__${n.id}`);
      return want !== undefined ? { ...rest, speed: want } : rest;
    });
    if (JSON.stringify(next) === JSON.stringify(scene.narration)) continue;
    const slowed = next.filter(n => n.speed !== undefined).length;
    const answer = await call(`/api/storyboards/${board}/edit`, { revision, scene: scene.id, edit: { narration: next }, note: slowed ? `Narration pace: ${slowed} fast sentence${slowed === 1 ? '' : 's'} spoken slower than the rest (words a second held to ${CAP}).` : 'Narration pace: no sentence needs a speed of its own.' });
    revision = answer.doc.review.revision;
  }

  // 2. the audio: every clip from its original, stretched
  const clips: SpokenClip[] = [];
  for (const r of rows) {
    const pcm = decodeWav(await readFile(path.join(originals, r.clip.file))), asSpoken = Math.abs(r.speed - 1) < 0.004;
    const out = asSpoken ? pcm : await stretchPcm(pcm, r.speed);
    const file = path.join(dir, r.clip.file), seconds = ms(out.samples.length / out.rate), ratio = out.samples.length / out.rate / (pcm.samples.length / pcm.rate);
    // at speed 1 the file is the one that was spoken, byte for byte; otherwise the stretched clip
    if (asSpoken) await copyFile(path.join(originals, r.clip.file), `${file}.tmp`); else await writeFile(`${file}.tmp`, encodeWav(out));
    await rename(`${file}.tmp`, file);
    // word times move with the audio (an even stretch), so no clip needs aligning again
    const align = r.clip.file.replace(/\.wav$/, '.align.json');
    if (existsSync(path.join(originals, align))) {
      const a = JSON.parse(await readFile(path.join(originals, align), 'utf8')) as { starts: number[]; ends: number[] };
      const scaled = { ...a, starts: a.starts.map(t => +(t * ratio).toFixed(4)), ends: a.ends.map(t => +(t * ratio).toFixed(4)) };
      await writeFile(path.join(dir, `${align}.tmp`), JSON.stringify(scaled)); await rename(path.join(dir, `${align}.tmp`), path.join(dir, align));
    }
    const { silences: _, ...rest } = r.clip;
    clips.push({ ...rest, seconds, speed: r.speed });
  }
  await writeFile(path.join(dir, 'manifest.json.tmp'), `${JSON.stringify({ ...original, clips: [...clips, ...kept] }, null, 2)}\n`);
  await rename(path.join(dir, 'manifest.json.tmp'), path.join(dir, 'manifest.json'));

  // 3. the layout and the track, worked out on the new lengths by the app's own voice job (speaks nothing)
  const job = await call('/api/voice/generate', { board, only: [] });
  process.stdout.write('\nLaying the cut out on the new voice');
  for (;;) {
    await new Promise(r => setTimeout(r, 2000));
    const s = await call('/api/voice/status');
    process.stdout.write('.');
    if (!s.job && s.last?.id === job.id) { if (s.last.error) throw new Error(`\nThe voice job failed: ${s.last.error}`); break; }
    if (!s.job && s.last?.id !== job.id && s.last?.finished > job.started) break;
  }
  const after = await call(`/api/storyboards/${board}`);
  const off = kept.filter(c => { const part = (after.scenes as { id: string; narration: { id: string; speed?: number }[] }[]).find(x => x.id === c.id.slice(0, c.id.lastIndexOf('__')))?.narration.find(n => n.id === c.id.slice(c.id.lastIndexOf('__') + 2)); return Math.abs(c.speed - SPEED * (part?.speed ?? 1)) > 0.001; });
  if (off.length) console.log(`\nSpoken since the originals, left as they are, and not at the pace the board now says: ${off.map(c => c.id).join(', ')}. Speak them again (POST /api/voice/generate {only}).`);
  console.log(`\nDone: the video is ${(after.duration / 60).toFixed(2)} min (${after.duration.toFixed(1)} s), was ${(doc.duration / 60).toFixed(2)} min.`);
}

(async () => {
  if (!board || !['plan', 'apply'].includes(step)) { console.log('npx tsx scripts/voice-pace.ts plan|apply <board> [--speed 0.93] [--cap 3.4] [--max 1.3]'); return; }
  if (step === 'plan') {
    const original = existsSync(path.join(originals, 'manifest.json')) ? JSON.parse(await readFile(path.join(originals, 'manifest.json'), 'utf8')) : JSON.parse(await readFile(path.join(dir, 'manifest.json'), 'utf8'));
    return summary(plan(original), await lengthAsSpoken(await call(`/api/storyboards/${board}`)));
  }
  await apply();
})().catch(e => { console.error(`✗ ${(e as Error).message}`); process.exit(1); });
