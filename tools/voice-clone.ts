// The narrator's voice as a voice engine's: XTTS-v2 speaks in the `you` voice (CLONED_VOICE) by taking the voice from
// the takes recorded in the recording studio, on any board. They are written out as placed (cut to their trim,
// filtered and levelled), in a folder named after which takes they are, where tools/voice/xtts.py keeps the voice it
// takes from them; more takes, or a trim changed, make another.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { MIN_CLONE_SECONDS } from '../src/voice/engines.ts';
import { placeRecording, type RecordedLine, type RecordedTake } from '../src/voice/recording.ts';
import { RENDERS_DIR } from './paths.ts';
import { readRecordings, takePath } from './voice-record.ts';
import { decodeWav, encodeWav } from './wav.ts';

/** XTTS hears at most 10 s of each file and 12 s of them all for the delivery; more files steady the voice, up to these. */
const MAX_FILES = 12, MAX_SECONDS = 120;

interface Sample { voiceDir: string; clip: string; take: RecordedTake }
export interface CloneSample { files: string[]; dir: string; seconds: number; takes: number }

const kept = (t: RecordedTake) => t.trim[1] - t.trim[0];
/** A line's take in use, or its newest kept: whichever words it read, it is the narrator's voice. */
const best = (line: RecordedLine) => line.takes.find(t => t.take === line.use && !t.discarded) ?? line.takes.filter(t => !t.discarded).at(-1);

/** The takes to take the voice from: one a line, the board's own first (the folder `prefer` is in), the longest first. */
async function pick(prefer?: string): Promise<Sample[]> {
  // Every board's voice-over folder (boardVoiceDir in tools/voice.ts, which imports this).
  const root = path.join(RENDERS_DIR, 'voice');
  const boards = (await readdir(root, { withFileTypes: true }).catch(() => [])).filter(d => d.isDirectory()).map(d => path.join(root, d.name));
  const all = (await Promise.all(boards.map(async voiceDir => Object.entries((await readRecordings(voiceDir)).lines).flatMap(([clip, line]) => {
    const take = best(line);
    return take && existsSync(takePath(voiceDir, clip, take.take)) ? [{ voiceDir, clip, take }] : [];
  })))).flat();
  const own = (s: Sample) => !!prefer && (prefer === s.voiceDir || prefer.startsWith(s.voiceDir + path.sep));
  all.sort((a, b) => Number(own(b)) - Number(own(a)) || kept(b.take) - kept(a.take));
  const out: Sample[] = [];
  let seconds = 0;
  for (const s of all) {
    if (out.length >= MAX_FILES || seconds >= MAX_SECONDS) break;
    out.push(s); seconds += kept(s.take);
  }
  return out;
}

/** How much of the narrator's voice there is to take: for the Voice tab to say, without writing anything. */
export async function cloneSummary(prefer?: string): Promise<{ seconds: number; takes: number }> {
  const samples = await pick(prefer);
  return { seconds: +samples.reduce((n, s) => n + kept(s.take), 0).toFixed(1), takes: samples.length };
}

/** The takes XTTS takes the voice from, written out as placed; an error saying what to record when there are too few. */
export async function cloneReference(prefer?: string): Promise<CloneSample> {
  const samples = await pick(prefer), seconds = samples.reduce((n, s) => n + kept(s.take), 0);
  if (seconds < MIN_CLONE_SECONDS) throw new Error(`Your voice is taken from the takes you record in the recording studio: ${seconds.toFixed(1)} s so far, and it needs at least ${MIN_CLONE_SECONDS} s. Record a few lines first.`);
  const key = createHash('sha256').update(JSON.stringify([1, samples.map(s => [path.relative(RENDERS_DIR, s.voiceDir), s.clip, s.take.take, s.take.edited])])).digest('hex').slice(0, 24);
  const dir = path.join(RENDERS_DIR, 'voice-clones', key);
  await mkdir(dir, { recursive: true });
  const files = await Promise.all(samples.map(async (s, i) => {
    const file = path.join(dir, `take-${i}.wav`);
    if (existsSync(file)) return file;
    const pcm = decodeWav(await readFile(takePath(s.voiceDir, s.clip, s.take.take)));
    await writeFile(`${file}.tmp`, encodeWav({ rate: pcm.rate, samples: placeRecording(pcm.samples, pcm.rate, s.take.trim).samples }));
    await rename(`${file}.tmp`, file);
    return file;
  }));
  return { files, dir, seconds, takes: samples.length };
}
