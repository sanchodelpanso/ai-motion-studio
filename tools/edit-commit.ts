// Saves the Editor's edits (docs/editor-implementation-plan.md, ED-03, ED-15 #4): the edit layer, the scenes laid out
// again from it, and the voice-over placed and mixed to match. Everything that reads the storyboard's times or the
// voice track (Blender frames, notes, chapters, thumbnails, the export) follows the cut without knowing about it.
import { existsSync } from 'node:fs';
import { copyFile, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { innerSilences } from '../src/editor/analysis.ts';
import { layoutCut } from '../src/editor/layout.ts';
import { applyEditOps, type EditOp } from '../src/editor/ops.ts';
import { resolveProgram } from '../src/editor/program.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import type { SpokenClip, VoiceManifest } from '../src/voice/api.ts';
import { DEFAULT_ELEVEN, VOICE_MODELS } from '../src/voice/engines.ts';
import { analysedBoard } from './audio-analysis.ts';
import { mixVoice } from './mixdown.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { boardVoiceDir, readVoiceManifest, voiceJobStatus } from './voice.ts';
import { takeFiles, type TakeOf } from './voice-eleven.ts';
import { resyncBoard } from './voice-sync.ts';
import { decodeWav, encodeWav, mixClips } from './wav.ts';
import { fail } from './http.ts';

/** Whether edits can move or change the voice: anything but the music, the effects and their levels. */
export const touchesVoice = (ops: EditOp[]) => ops.some(o => ['clip', 'gap', 'scene', 'sceneGap', 'set'].includes(o.op) || (o.op === 'bus' && (o.bus === 'voice' || o.bus === 'master')));

/** A clip's takes, as the cache keeps them. */
export const takeOf = (c: SpokenClip): TakeOf => ({ id: c.id, text: c.text, speed: c.speed, voice: c.voice, model: c.model ?? VOICE_MODELS.elevenlabs, settings: { ...DEFAULT_ELEVEN, ...c.eleven } });

/** One commit at a time for each board: each one starts from what the one before it wrote. */
const queues = new Map<string, Promise<unknown>>();

/**
 * Applies `change` to the board and commits the cut it makes. With `voice: false` only the board is saved (music,
 * effects and their levels need nothing else). Returns the board and its voice-over as saved.
 */
export function commitCut(board: string, change: (doc: StoryboardDoc) => StoryboardDoc, { voice = true, voiceRun = false } = {}): Promise<{ doc: StoryboardDoc; voice: VoiceManifest | null }> {
  const run = (queues.get(board) ?? Promise.resolve()).catch(() => undefined).then(() => commit(board, change, voice, voiceRun));
  queues.set(board, run);
  run.finally(() => { if (queues.get(board) === run) queues.delete(board); }).catch(() => undefined);
  // Voice-synced scenes follow the cut once it is saved (src/storyboard/sync.ts); not waited for, so the Editor saves at
  // once. A voice run waits for them in afterVoiceRun.
  if (!voiceRun) run.then(() => resyncBoard(board)).catch(e => console.error(`[sync] ${board}: ${(e as Error).message}`));
  return run;
}

async function commit(board: string, change: (doc: StoryboardDoc) => StoryboardDoc, withVoice: boolean, voiceRun: boolean) {
  const dir = boardVoiceDir(board);
  if (!withVoice) return { doc: (await updateStoryboard(board, doc => { if (!doc) throw fail(404, `No storyboard "${board}".`); return change(doc); })).doc, voice: await readVoiceManifest(dir) };
  // While the voice is spoken its files and layout are the job's (unless this is the job, finishing).
  if (!voiceRun && voiceJobStatus().job?.board === board) throw fail(409, 'The voice-over is being spoken. Edit the cut once it is done.');
  const next = change(await readStoryboard(board));
  let voice = await readVoiceManifest(dir);
  // Whether a clip's file changed (a take picked): then its version moves on, and the page fetches it again.
  let changed = false;
  if (voice) {
    const taken = await useTakes(dir, next, voice);
    changed = taken !== voice;
    voice = await withSilences(board, taken);
  }
  // The board as it is when saved (a drawing may have finished meanwhile), with the edits and the layout on it.
  const saved = (await updateStoryboard(board, doc => { if (!doc) throw fail(404, `No storyboard "${board}".`); return layoutCut(change(doc), voice).doc; })).doc;
  if (!voice) return { doc: saved, voice };
  const placed = layoutCut(saved, voice).voice!, track = voice.track ?? `${board}.wav`;
  const program = resolveProgram(saved, { voice: { ...placed, track } });
  let manifest: VoiceManifest = changed ? { ...placed, built: Date.now() } : placed;
  if (program.voice.length) {
    const pcm = await mixVoice(program, dir);
    await writeFile(path.join(dir, `${track}.tmp`), encodeWav(pcm));
    await rename(path.join(dir, `${track}.tmp`), path.join(dir, track));
    manifest = { ...manifest, track, mixed: Date.now() };
  }
  await writeFile(path.join(dir, 'manifest.json.tmp'), `${JSON.stringify(manifest, null, 2)}\n`);
  await rename(path.join(dir, 'manifest.json.tmp'), path.join(dir, 'manifest.json'));
  return { doc: saved, voice: await readVoiceManifest(dir) };
}

/**
 * The voice-over's clips changed in place, as long as before (noise taken out): `change` says what the manifest keeps of
 * it, and the track is mixed again as it was mixed last, by the cut or by the voice run. The board is not written.
 * In the cut's queue, so an edit saved meanwhile and this do not write over each other.
 */
export function remixVoice(board: string, dir: string, change: (voice: VoiceManifest) => VoiceManifest): Promise<VoiceManifest> {
  const run = (queues.get(board) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const before = await readVoiceManifest(dir);
    if (!before) throw fail(404, 'There is no voice-over to change.');
    const own = dir === boardVoiceDir(board);
    const voice = change(before), track = voice.track;
    if (track) {
      const program = own && voice.mixed ? resolveProgram(await readStoryboard(board), { voice: { ...voice, track } }) : null;
      const mixed = async () => {
        const was = decodeWav(await readFile(path.join(dir, track)));
        return mixClips(await Promise.all(voice.clips.map(async c => ({ pcm: decodeWav(await readFile(path.join(dir, path.basename(c.file)))), start: c.start }))), was.samples.length / was.rate);
      };
      const pcm = program?.voice.length ? await mixVoice(program, dir) : await mixed();
      await writeFile(path.join(dir, `${track}.tmp`), encodeWav(pcm));
      await rename(path.join(dir, `${track}.tmp`), path.join(dir, track));
    }
    const now = Date.now(), manifest: VoiceManifest = { ...voice, built: now, ...(voice.mixed && { mixed: now }) };
    await writeFile(path.join(dir, 'manifest.json.tmp'), `${JSON.stringify(manifest, null, 2)}\n`);
    await rename(path.join(dir, 'manifest.json.tmp'), path.join(dir, 'manifest.json'));
    return manifest;
  });
  queues.set(board, run);
  run.finally(() => { if (queues.get(board) === run) queues.delete(board); }).catch(() => undefined);
  return run;
}

/**
 * Each ElevenLabs clip playing the take its edit picks, copied in from the cache; with no pick, the take its voice run
 * spoke (so undoing a pick puts the audio back too). The same manifest when none moves.
 */
async function useTakes(dir: string, doc: StoryboardDoc, voice: VoiceManifest): Promise<VoiceManifest> {
  let moved = false;
  const clips = await Promise.all(voice.clips.map(async (c): Promise<SpokenClip> => {
    const picked = doc.edit?.clips?.[c.id]?.take, want = picked ?? c.spoken ?? c.take ?? 0;
    if (want === (c.take ?? 0) || c.engine !== 'elevenlabs') return c;
    const from = takeFiles(path.join(dir, 'cache'), takeOf(c), want);
    if (!existsSync(from.wav)) {
      // The spoken take has left the cache: the one playing stays rather than the edit failing.
      if (picked === undefined) return c;
      throw fail(404, `Take ${want + 1} of this sentence is no longer kept. Pick another.`);
    }
    const wav = path.join(dir, c.file), align = path.join(dir, c.file.replace(/\.wav$/, '.align.json'));
    await copyFile(from.wav, wav);
    if (existsSync(from.align)) await copyFile(from.align, align); else await rm(align, { force: true });
    const pcm = decodeWav(await readFile(wav));
    moved = true;
    const { silences: _, cleaned: __, ...rest } = c;
    // A manifest from before `spoken` was kept: the take playing before the first pick is the spoken one.
    return { ...rest, take: want, spoken: c.spoken ?? c.take ?? 0, seconds: +(pcm.samples.length / pcm.rate).toFixed(3), aligned: existsSync(from.align) };
  }));
  return moved ? { ...voice, clips } : voice;
}

/** Every clip with the pauses inside its audio, from the analysis (worked out now for audio not analysed yet). */
export async function withSilences(board: string, voice: VoiceManifest): Promise<VoiceManifest> {
  if (voice.clips.every(c => c.silences)) return voice;
  const analysis = await analysedBoard(board);
  return { ...voice, clips: voice.clips.map(c => { const a = analysis.clips[c.id]; return c.silences || !a ? c : { ...c, silences: innerSilences(a) }; }) };
}

/**
 * After the voice is spoken again: the edits are laid out on the new audio (its pauses are found again, ED-12), and a
 * sentence spoken as a new take plays that take rather than the one picked before.
 */
export async function afterVoiceRun(board: string, newTake: string[] = []) {
  const doc = await readStoryboard(board).catch(() => null);
  if (doc?.edit) {
    const picked = newTake.filter(id => doc.edit?.clips?.[id]?.take !== undefined);
    await commitCut(board, d => picked.length ? { ...d, edit: applyEditOps(d.edit, picked.map(clip => ({ op: 'clip', clip, set: { take: null } }))) } : d, { voiceRun: true });
  }
  // Voice-synced scenes are solved again on the new voice before the run counts as done.
  await resyncBoard(board).catch(e => console.error(`[sync] ${board}: ${(e as Error).message}`));
}
