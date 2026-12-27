// A voice-over's noise checked and taken out, clip by clip (tools/voice-noise.ts does the listening and the cleaning).
// A cleaned clip plays in place of the one that was spoken, which is kept as it came in raw/ beside it, so it can be
// heard against the cleaned one and put back. Nothing else changes: no length, no word time, no place in the cut.
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { noiseVerdict, RAW_FOLDER, rawFile, type BoardNoise, type ClipNoise, type NoiseReport, type NoiseVerdict } from '../src/voice/noise.ts';
import type { SpokenClip, VoiceJob } from '../src/voice/api.ts';
import { remixVoice } from './edit-commit.ts';
import { fail } from './http.ts';
import { boardVoiceDir, dubVoiceDir, readVoiceManifest, startVoiceWork } from './voice.ts';
import { cleanNoise, measureNoise, NOISE_VERSION } from './voice-noise.ts';
import { decodeWav, encodeWav } from './wav.ts';

const dirOf = (board: string, dub?: string) => dub ? dubVoiceDir(board, dub) : boardVoiceDir(board);
const breathe = () => new Promise<void>(resolve => setImmediate(resolve));
const RANK: Record<NoiseVerdict, number> = { clean: 0, slight: 1, noisy: 2 };
/** Pauses kept of each clip: the ones worth looking at. */
const KEPT_PAUSES = 6;

// ---- how noisy ----

interface Kept { version: number; clips: Record<string, { key: string; report: NoiseReport }> }
const keptFile = (dir: string) => path.join(dir, 'noise.json');
const readKept = async (dir: string): Promise<Kept['clips']> => { const kept: Kept | null = await readFile(keptFile(dir), 'utf8').then(JSON.parse, () => null); return kept?.version === NOISE_VERSION ? kept.clips : {}; };
const writeKept = (dir: string, clips: Kept['clips']) => put(keptFile(dir), Buffer.from(JSON.stringify({ version: NOISE_VERSION, clips } satisfies Kept)));
/** What a clip's report is kept under: its audio as it is now. */
const keyOf = async (wav: string) => { const at = await stat(wav); return `${at.size}-${Math.round(at.mtimeMs)}`; };
const kept = (report: NoiseReport): NoiseReport => ({ ...report, pauses: report.pauses.slice(0, KEPT_PAUSES) });
/** Writes a file so that a reader never finds half of one. */
async function put(file: string, bytes: Buffer) { await writeFile(`${file}.tmp`, bytes); await rename(`${file}.tmp`, file); }

const listening = new Map<string, Promise<BoardNoise>>();
/** Every clip's report, from noise.json beside the clips for those whose audio has not changed since. Asked twice at once, worked out once. */
export function noiseOf(board: string, dub?: string): Promise<BoardNoise> {
  const key = `${board}/${dub ?? ''}`, going = listening.get(key) ?? listen(board, dub).finally(() => listening.delete(key));
  listening.set(key, going);
  return going;
}

async function listen(board: string, dub?: string): Promise<BoardNoise> {
  const dir = dirOf(board, dub), manifest = await readVoiceManifest(dir), known = await readKept(dir), next: Kept['clips'] = {};
  let changed = false;
  for (const c of manifest?.clips ?? []) {
    const wav = path.join(dir, c.file), key = await keyOf(wav);
    if (known[c.id]?.key === key) { next[c.id] = known[c.id]; continue; }
    next[c.id] = { key, report: kept(measureNoise(decodeWav(await readFile(wav)))) };
    changed = true;
    await breathe();
  }
  if (changed) await writeKept(dir, next);
  const clips = (manifest?.clips ?? []).map((c): ClipNoise => {
    const { level, kind, pauses } = next[c.id].report;
    return { id: c.id, verdict: noiseVerdict(level), level, ...(kind && { kind }), pauses, ...(c.cleaned && { cleaned: c.cleaned }) };
  }).sort((a, b) => (b.level ?? -200) - (a.level ?? -200));
  const count = (v: NoiseVerdict) => clips.filter(c => c.verdict === v).length;
  return { board, ...(dub && { dub }), summary: { noisy: count('noisy'), slight: count('slight'), clean: count('clean'), cleaned: clips.filter(c => c.cleaned).length, total: clips.length }, clips };
}

// ---- taking it out, and putting it back ----

/** The clips a request means: those it names, or every one at least as noisy as `verdict` (noisy when it says neither). */
async function chosen(board: string, dub: string | undefined, which: { clips?: string[]; verdict?: NoiseVerdict }): Promise<SpokenClip[]> {
  const manifest = await readVoiceManifest(dirOf(board, dub));
  if (!manifest?.clips.length) throw fail(404, 'There is no voice-over yet.');
  if (which.clips) {
    const missing = which.clips.filter(id => !manifest.clips.some(c => c.id === id));
    if (missing.length) throw fail(400, `No such clip: ${missing.slice(0, 5).join(', ')}.`);
    return manifest.clips.filter(c => which.clips!.includes(c.id));
  }
  const at = new Map((await noiseOf(board, dub)).clips.map(c => [c.id, RANK[c.verdict]]));
  return manifest.clips.filter(c => (at.get(c.id) ?? 0) >= Math.max(1, RANK[which.verdict ?? 'noisy']));
}

/** Starts taking the noise out of clips. A clip cleaned before is cleaned again from its audio as it came. */
export async function startCleaning(board: string, which: { clips?: string[]; verdict?: NoiseVerdict }, dub?: string): Promise<VoiceJob> {
  const clips = await chosen(board, dub, which), dir = dirOf(board, dub);
  if (!clips.length) throw fail(400, 'No clip has noise to take out.');
  return startVoiceWork(board, 'noise', clips.length, async ({ signal, done, phase }) => {
    const marks = new Map<string, SpokenClip['cleaned']>(), reports: Kept['clips'] = {};
    for (const c of clips) {
      if (signal.aborted) break;
      const wav = path.join(dir, c.file), raw = path.join(dir, rawFile(c.file)), was = c.cleaned && existsSync(raw);
      const pcm = decodeWav(await readFile(was ? raw : wav)), out = cleanNoise(pcm);
      if (!was) { await mkdir(path.dirname(raw), { recursive: true }); await copyFile(wav, raw); }
      await put(wav, encodeWav(out));
      const after = measureNoise(out);
      marks.set(c.id, { version: NOISE_VERSION, before: measureNoise(pcm).level, after: after.level });
      reports[c.id] = { key: await keyOf(wav), report: kept(after) };
      done(c);
      await breathe();
    }
    phase('Building the track');
    if (marks.size) await writeKept(dir, { ...await readKept(dir), ...reports });
    if (marks.size) await remixVoice(board, dir, v => ({ ...v, clips: v.clips.map(c => marks.has(c.id) ? { ...c, cleaned: marks.get(c.id) } : c) }));
  }, dub);
}

/** Starts putting cleaned clips back as they came: these, or all of them. */
export async function startRestoring(board: string, ids?: string[], dub?: string): Promise<VoiceJob> {
  const dir = dirOf(board, dub), all = await chosen(board, dub, { clips: ids ?? (await readVoiceManifest(dir))?.clips.map(c => c.id) ?? [] });
  const clips = all.filter(c => c.cleaned && existsSync(path.join(dir, rawFile(c.file))));
  if (!clips.length) throw fail(400, 'None of these clips has been cleaned.');
  return startVoiceWork(board, 'noise', clips.length, async ({ signal, done, phase }) => {
    const back = new Set<string>();
    for (const c of clips) {
      if (signal.aborted) break;
      await rename(path.join(dir, rawFile(c.file)), path.join(dir, c.file));
      back.add(c.id);
      done(c);
    }
    phase('Building the track');
    if (back.size) await remixVoice(board, dir, v => ({ ...v, clips: v.clips.map(c => { if (!back.has(c.id)) return c; const { cleaned: _, ...rest } = c; return rest; }) }));
  }, dub);
}

// ---- any folder of WAVs (a lesson's lines), from the terminal ----

export interface FolderNoise { file: string; report: NoiseReport; cleaned: boolean }
/** Every WAV of a folder (or one file), measured; `fix` takes the noise out of those as noisy as it says, keeping each as it came in raw/. */
export async function folderNoise(target: string, fix?: NoiseVerdict): Promise<FolderNoise[]> {
  const one = /\.wav$/i.test(target), dir = one ? path.dirname(target) : target;
  const names = one ? [path.basename(target)] : (await readdir(dir)).filter(n => /\.wav$/i.test(n)).sort(), out: FolderNoise[] = [], skipped: string[] = [];
  for (const name of names) {
    const file = path.join(dir, name), raw = path.join(dir, RAW_FOLDER, name);
    let pcm;
    try { pcm = decodeWav(await readFile(file)); } catch { skipped.push(name); continue; }
    const report = measureNoise(pcm);
    if (!fix || RANK[report.verdict] < Math.max(1, RANK[fix])) { out.push({ file, report, cleaned: existsSync(raw) }); continue; }
    await mkdir(path.dirname(raw), { recursive: true });
    if (!existsSync(raw)) await copyFile(file, raw);
    const cleaned = cleanNoise(pcm);
    await put(file, encodeWav(cleaned));
    // What is left of it: the report of the file as it is now.
    out.push({ file, report: measureNoise(cleaned), cleaned: true });
  }
  if (skipped.length) console.error(`  ${skipped.length} left alone, not 16-bit PCM WAV: ${skipped.slice(0, 3).join(', ')}${skipped.length > 3 ? '…' : ''}`);
  return out;
}
/** The WAVs of a folder that were cleaned, back as they came. */
export async function folderRestore(target: string): Promise<string[]> {
  const one = /\.wav$/i.test(target), dir = one ? path.dirname(target) : target, raw = path.join(dir, RAW_FOLDER), back: string[] = [];
  if (!existsSync(raw)) return back;
  for (const name of await readdir(raw)) if (/\.wav$/i.test(name) && (!one || name === path.basename(target))) { await rename(path.join(raw, name), path.join(dir, name)); back.push(name); }
  if (!(await readdir(raw)).length) await rm(raw, { recursive: true });
  return back;
}
