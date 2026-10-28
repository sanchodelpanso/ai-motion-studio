// Speech to speech for the narrator's recordings (ConvertTo, src/voice/recording.ts): a take as it is placed, spoken
// again in another voice with the narrator's reading kept. ElevenLabs changes the voice in the cloud; for a local
// engine, OpenVoice v2 (tools/voice/convert.py, in the XTTS-v2 environment) takes the voice from a sample that engine
// speaks (voiceReference in tools/voice.ts). Each take heard in a voice is kept beside the take, so it is converted,
// and paid for, once.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DEFAULT_ELEVEN } from '../src/voice/engines.ts';
import { convertKey, convertedFileName, placeRecording, stsCredits, type ConvertTo, type RecordedTake } from '../src/voice/recording.ts';
import { changeVoice } from './voice-eleven.ts';
import { recordingsDir, takePath } from './voice-record.ts';
import { pythonJob } from './voice-python.ts';
import { decodeWav, encodeWav } from './wav.ts';
import { fail } from './http.ts';
import { ROOT } from './paths.ts';

export const OPENVOICE = 'voice_conversion_models/multilingual/multi-dataset/openvoice_v2';
const RUNNER = path.join(ROOT, 'tools', 'voice', 'convert.py');

/** A take in a voice, as it is now: a new trim or new words make it another conversion. */
export const conversionKey = (to: ConvertTo, take: RecordedTake) =>
  createHash('sha256').update(JSON.stringify([1, convertKey(to), take.take, take.edited, take.trim])).digest('hex').slice(0, 16);
export const convertedPath = (voiceDir: string, clip: string, take: number, key: string) => path.join(recordingsDir(voiceDir), clip, convertedFileName(take, key));

export interface TakeToConvert { clip: string; take: RecordedTake }
export interface ConvertOptions {
  /** A local voice: samples of it to take the voice from (voiceReference). */
  reference(): Promise<string[]>;
  /** The XTTS-v2 environment's Python, where OpenVoice runs. */
  python: string;
  /** More of the narrator's takes, so their own voice is heard over more than one line. */
  narrator?: TakeToConvert[];
  /** ElevenLabs: the most credits the takes may cost. */
  budget?: number;
  signal?: AbortSignal;
  onTake?(clip: string, cached: boolean): void;
}

/** What converting these takes would cost in ElevenLabs credits: nothing for those converted already, or a local voice. */
export function conversionCost(voiceDir: string, to: ConvertTo, items: TakeToConvert[]) {
  if (to.engine !== 'elevenlabs') return 0;
  return items.filter(it => !existsSync(convertedPath(voiceDir, it.clip, it.take.take, conversionKey(to, it.take))))
    .reduce((n, it) => n + stsCredits(it.take.trim[1] - it.take.trim[0]), 0);
}

/** One conversion at a time: each loads a model, or spends credits. */
let lock: Promise<unknown> = Promise.resolve();

/** Each take heard in the voice as it is placed (cut, filtered and levelled), converted where it is not yet: clip id → file. */
export function convertTakes(voiceDir: string, to: ConvertTo, items: TakeToConvert[], opts: ConvertOptions): Promise<Map<string, string>> {
  const run = lock.catch(() => undefined).then(() => convert(voiceDir, to, items, opts));
  lock = run;
  return run;
}

async function convert(voiceDir: string, to: ConvertTo, items: TakeToConvert[], opts: ConvertOptions): Promise<Map<string, string>> {
  const out = new Map<string, string>(), todo: (TakeToConvert & { file: string })[] = [];
  for (const it of items) {
    const file = convertedPath(voiceDir, it.clip, it.take.take, conversionKey(to, it.take));
    if (existsSync(file)) { out.set(it.clip, file); opts.onTake?.(it.clip, true); } else todo.push({ ...it, file });
  }
  if (!todo.length) return out;
  const cost = conversionCost(voiceDir, to, todo);
  if (opts.budget !== undefined && cost > opts.budget) throw fail(402, `Changing the voice of these takes needs ${cost} ElevenLabs credits; it was allowed ${opts.budget}. Confirm the larger run to go ahead.`);
  const staging = await mkdtemp(path.join(os.tmpdir(), 'voice-convert-'));
  try {
    const placed = async (it: TakeToConvert, name: string) => {
      const pcm = decodeWav(await readFile(takePath(voiceDir, it.clip, it.take.take))), file = path.join(staging, name);
      await writeFile(file, encodeWav({ rate: pcm.rate, samples: placeRecording(pcm.samples, pcm.rate, it.take.trim).samples }));
      return file;
    };
    const sources = await Promise.all(todo.map((it, i) => placed(it, `source-${i}.wav`)));
    // Brought to the spoken clips' level again: a new voice speaks louder or softer than the take did.
    const keep = async (it: TakeToConvert & { file: string }, pcm: { rate: number; samples: Float32Array }) => {
      const levelled = placeRecording(pcm.samples, pcm.rate, [0, pcm.samples.length / pcm.rate]).samples;
      await writeFile(`${it.file}.tmp`, encodeWav({ rate: pcm.rate, samples: levelled }));
      await rename(`${it.file}.tmp`, it.file);
      out.set(it.clip, it.file); opts.onTake?.(it.clip, false);
    };
    if (to.engine === 'elevenlabs') {
      for (const [i, it] of todo.entries()) {
        if (opts.signal?.aborted) throw new Error('Stopped.');
        await keep(it, await changeVoice(to.voice!, { ...DEFAULT_ELEVEN, ...to.eleven }, await readFile(sources[i]), opts.signal));
      }
      return out;
    }
    const target = await opts.reference();
    const more = (opts.narrator ?? []).filter(n => !todo.some(t => t.clip === n.clip)).slice(0, Math.max(0, 12 - sources.length));
    const narrator = [...sources, ...await Promise.all(more.map((n, i) => placed(n, `narrator-${i}.wav`)))].slice(0, 12);
    const converted = todo.map((_, i) => path.join(staging, `converted-${i}.wav`));
    await pythonJob(opts.python, RUNNER, { model: OPENVOICE, target, narrator, clips: todo.map((_, i) => ({ id: String(i), source: sources[i], out: converted[i] })) },
      { signal: opts.signal, setup: 'npm run voice:setup:xtts', onEvent: () => undefined });
    for (const [i, it] of todo.entries()) await keep(it, decodeWav(await readFile(converted[i])));
    return out;
  } finally { await rm(staging, { recursive: true, force: true }); }
}
