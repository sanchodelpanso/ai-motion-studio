// Exact word times for clips a local voice spoke (Kokoro, XTTS, the mic): each clip force-aligned to the text it
// speaks by tools/voice/align.py (wav2vec2, in the XTTS environment, which has torch and torchaudio), and kept as
// clip-<id>.align.json beside it, the file ElevenLabs' own alignment is kept in, so the analysis reads exact words for
// these clips too (docs/vo-sync-plan.md, VS-03). A clip that cannot be aligned keeps its estimated words.
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spokenLetters, wordsToAlignment } from '../src/voice/alignment.ts';
import { ROOT } from './paths.ts';
import { pythonJob } from './voice-python.ts';
import { alignFile, boardVoiceDir, readVoiceManifest } from './voice.ts';
import { enginePython } from './voice-voicestudio.ts';

const RUNNER = path.join(ROOT, 'tools', 'voice', 'align.py');

/**
 * Aligns a board's clips (those in `only`, else all of them) that no engine aligned itself and that have no alignment
 * yet (every one with `force`). Returns the clips aligned, those left as they were, and those that could not be.
 */
export async function alignClips(board: string, { only, force = false, python = enginePython(), signal }: { only?: string[]; force?: boolean; python?: string; signal?: AbortSignal } = {}) {
  const dir = boardVoiceDir(board), manifest = await readVoiceManifest(dir);
  if (!manifest) throw new Error(`"${board}" has no voice yet.`);
  const clips = manifest.clips.filter(c => (!only || only.includes(c.id)) && c.engine !== 'elevenlabs' && existsSync(path.join(dir, c.file)));
  const todo = clips.filter(c => force || !existsSync(path.join(dir, alignFile(c.id))));
  const aligned: string[] = [], failed: { id: string; why: string }[] = [];
  if (todo.length) {
    const byId = new Map(todo.map(c => [c.id, c]));
    const writes: Promise<void>[] = [];
    await pythonJob<{ id: string; words?: ([number, number] | null)[]; error?: string }>(python, RUNNER, {
      items: todo.map(c => ({ id: c.id, wav: path.join(dir, c.file), words: c.text.split(/\s+/).filter(Boolean).map(spokenLetters) })),
    }, {
      signal, setup: 'npm run voice:setup:xtts',
      onEvent: e => {
        const clip = byId.get(e.id);
        if (!clip) return;
        if (!e.words) { failed.push({ id: e.id, why: e.error ?? 'no words came back' }); return; }
        const alignment = wordsToAlignment(clip.text, e.words);
        writes.push(writeFile(path.join(dir, alignFile(clip.id)), JSON.stringify(alignment)).then(() => { aligned.push(clip.id); }));
      },
    });
    await Promise.all(writes);
  }
  return { aligned, kept: clips.filter(c => !todo.includes(c)).map(c => c.id), failed };
}

/**
 * The words of these lines found in one recording that reads them all (a scene read in one take): each line's words
 * as [start, end] seconds, null for one not found; undefined when the recording cannot be aligned at all.
 */
export async function alignLines(wav: string, lines: string[], { python = enginePython(), signal }: { python?: string; signal?: AbortSignal } = {}): Promise<([number, number] | null)[][] | undefined> {
  const words = lines.map(l => l.split(/\s+/).filter(Boolean).map(spokenLetters));
  let times: ([number, number] | null)[] | undefined;
  await pythonJob<{ id: string; words?: ([number, number] | null)[] }>(python, RUNNER, { items: [{ id: 'take', wav, words: words.flat() }] }, {
    signal, setup: 'npm run voice:setup:xtts', onEvent: e => { if (e.words) times = e.words; },
  });
  if (times?.length !== words.flat().length) return undefined;
  let at = 0;
  return words.map(w => times!.slice(at, at += w.length));
}
