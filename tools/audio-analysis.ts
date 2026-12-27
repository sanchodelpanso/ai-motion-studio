// What the Editor knows about every audio file of a board (docs/editor-implementation-plan.md, ED-05): its waveform
// at four levels of detail, its pauses, its words and its loudness. Worked out once per file, in the background, and
// cached beside the audio under the hash of what it was worked out from, so it is redone only when that changes.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { AnalysedWord, AudioAnalysis, BoardAnalysis, PeakLevel, Silence, SilenceKind } from '../src/editor/analysis.ts';
import { alignmentWords, type CharacterAlignment } from '../src/voice/alignment.ts';
import { rawFile } from '../src/voice/noise.ts';
import { boardSoundDir, readSoundManifest } from './sound.ts';
import { readStoryboard } from './storyboard-store.ts';
import { boardVoiceDir, readVoiceManifest } from './voice.ts';
import { decodeWav, type Pcm } from './wav.ts';

/** Raised whenever what an analysis contains changes, so every cached one is worked out again. */
export const ANALYSIS_VERSION = 1;
/** Frames the pauses are found in. */
const FRAME = 0.01;
/**
 * A pause begins where a frame is `below` dB under the clip's speech level (its 95th-percentile frame) and lasts
 * while frames stay under it by `below − hysteresis`, so breath noise does not break one pause into several.
 * Inside the speech, only pauses of `min` seconds or more count; longer than `phrase`, a pause is a phrase pause.
 */
export const SILENCE = { below: 38, hysteresis: 6, min: 0.06, phrase: 0.25 } as const;
/** A word ending like this closes a phrase: the pause after it is a phrase pause, whatever its length. */
const CLOSES_PHRASE = /[,;:.!?…—–)\]"”»]$/;
/** Samples per waveform bucket: four levels for voice clips, which are zoomed to the word, three for longer audio. */
const CLIP_LEVELS = [64, 256, 1024, 4096], LONG_LEVELS = [256, 1024, 4096];

const ms = (t: number) => Math.round(t * 1000) / 1000;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Loudness of each 10 ms frame, in dB. */
function frameLevels({ rate, samples }: Pcm): Float64Array {
  const size = Math.max(1, Math.round(rate * FRAME)), count = Math.max(1, Math.ceil(samples.length / size)), out = new Float64Array(count);
  for (let f = 0; f < count; f++) {
    const a = f * size, b = Math.min(samples.length, a + size);
    let power = 0;
    for (let i = a; i < b; i++) power += samples[i] * samples[i];
    out[f] = 10 * Math.log10(power / Math.max(1, b - a) + 1e-12);
  }
  return out;
}

/** The quiet stretches of a file, and whether each touches its start or end. */
export function findSilences(pcm: Pcm): { start: number; end: number; edge: boolean }[] {
  const levels = frameLevels(pcm), duration = pcm.samples.length / pcm.rate;
  const speech = Float64Array.from(levels).sort()[Math.floor(0.95 * (levels.length - 1))];
  // Nothing audible: the whole file is one quiet stretch.
  if (speech < -70) return duration > 0 ? [{ start: 0, end: ms(duration), edge: true }] : [];
  const enter = speech - SILENCE.below, leave = enter + SILENCE.hysteresis, runs: [number, number][] = [];
  let from = -1;
  for (let f = 0; f < levels.length; f++) {
    const quiet = levels[f] < (from >= 0 ? leave : enter);
    if (quiet && from < 0) from = f;
    else if (!quiet && from >= 0) { runs.push([from, f]); from = -1; }
  }
  if (from >= 0) runs.push([from, levels.length]);
  return runs.map(([a, b]) => ({ start: ms(a * FRAME), end: ms(Math.min(duration, b * FRAME)), edge: a === 0 || b === levels.length }))
    .filter(r => r.edge ? r.end > r.start : r.end - r.start >= SILENCE.min - 1e-9);
}

/**
 * Classes and anchors: by length, or, where the pause falls between two known words, by whether the word before it
 * closes a phrase. `near` is how far a gap between words may be from the pause: loose for an engine's character
 * timings, which are not sample-exact, and exact for estimated words, which are placed around the pauses themselves.
 */
export function classifySilences(runs: { start: number; end: number; edge: boolean }[], words?: { text: string; start: number; end: number }[], near = 0.3): Silence[] {
  const counts: Partial<Record<SilenceKind, number>> = {};
  return runs.map(r => {
    let kind: SilenceKind = r.edge ? 'edge' : r.end - r.start > SILENCE.phrase ? 'phrase' : 'word';
    if (!r.edge && words && words.length > 1) {
      const centre = (r.start + r.end) / 2;
      let best = -1, distance = Infinity;
      for (let k = 0; k < words.length - 1; k++) {
        const d = Math.abs(centre - (words[k].end + words[k + 1].start) / 2);
        if (d < distance) { distance = d; best = k; }
      }
      if (best >= 0 && distance <= near) kind = CLOSES_PHRASE.test(words[best].text) ? 'phrase' : 'word';
    }
    counts[kind] = (counts[kind] ?? 0) + 1;
    return { anchor: `${kind}:${counts[kind]}@${((r.start + r.end) / 2).toFixed(2)}`, kind, start: r.start, end: r.end };
  });
}

/**
 * Words spread over the speech by their length, for an engine that gives no timings (ED-05). Pauses are matched to
 * the word boundaries nearest them (a phrase pause prefers a boundary after punctuation), so each run of words lands
 * between the pauses it was spoken between; within a run, words share the time by their number of letters.
 */
export function estimateWords(text: string, silences: Silence[], duration: number): AnalysedWord[] {
  const tokens = text.split(/\s+/).filter(Boolean);
  const head = silences.find(s => s.kind === 'edge' && s.start === 0), tail = silences.find(s => s.kind === 'edge' && s.start > 0);
  const speechStart = head?.end ?? 0, speechEnd = tail?.start ?? duration;
  if (!tokens.length || speechEnd <= speechStart) return [];
  const inner = silences.filter(s => s.kind !== 'edge' && s.start >= speechStart && s.end <= speechEnd);
  const weights = tokens.map(t => (t.replace(/[^\p{L}\p{N}]/gu, '').length || 1) + 1), total = sum(weights);
  const islands: [number, number][] = [];
  let at = speechStart;
  for (const s of inner) { islands.push([at, s.start]); at = s.end; }
  islands.push([at, speechEnd]);
  const speech = sum(islands.map(([a, b]) => b - a)), perWord = speech / tokens.length;
  // Where each pause and each word boundary falls on the speech alone, pauses taken out.
  let run = 0;
  const pauseAt = inner.map((_, j) => (run += islands[j][1] - islands[j][0]));
  let acc = 0;
  const boundaryAt = tokens.slice(0, -1).map((_, k) => (acc += weights[k]) / total * speech);

  // Each pause to at most one boundary, in order, or to none at a cost: the cheapest such matching.
  const n = inner.length, m = boundaryAt.length, UNMATCHED = 1.5;
  const cost = (j: number, k: number) => Math.abs(boundaryAt[k] - pauseAt[j]) / perWord - (inner[j].kind === 'phrase' && CLOSES_PHRASE.test(tokens[k]) ? 0.75 : 0);
  const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity));
  const step = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1)); // 1 skip a boundary, 2 match, 3 leave a pause
  best[0][0] = 0;
  for (let j = 0; j <= n; j++) for (let k = 0; k <= m; k++) {
    const d = best[j][k];
    if (d === Infinity) continue;
    if (k < m && d < best[j][k + 1]) { best[j][k + 1] = d; step[j][k + 1] = 1; }
    if (j < n && k < m && d + cost(j, k) < best[j + 1][k + 1]) { best[j + 1][k + 1] = d + cost(j, k); step[j + 1][k + 1] = 2; }
    if (j < n && d + UNMATCHED < best[j + 1][k]) { best[j + 1][k] = d + UNMATCHED; step[j + 1][k] = 3; }
  }
  const matched: [number, number][] = [];
  for (let j = n, k = m; j > 0 || k > 0;) {
    const s = step[j][k];
    if (s === 1) k--;
    else if (s === 2) { matched.unshift([j - 1, k - 1]); j--; k--; } else j--;
  }

  const words: AnalysedWord[] = [];
  /** Words over [a, b], the pauses inside it (left unmatched) skipped. */
  const place = (first: number, last: number, a: number, b: number) => {
    const spans: [number, number][] = [];
    let from = a;
    for (const s of inner) if (s.start >= a && s.end <= b) { spans.push([from, s.start]); from = s.end; }
    spans.push([from, b]);
    const length = sum(spans.map(([x, y]) => y - x)), share = sum(weights.slice(first, last + 1));
    // A point on the speech as a time in the file: a start skips a pause it lands on, an end stops before it.
    const timeAt = (u: number, isStart: boolean) => {
      for (const [x, y] of spans) {
        if (u < y - x || (!isStart && u <= y - x)) return x + u;
        u -= y - x;
      }
      return b;
    };
    let w = 0;
    for (let i = first; i <= last; i++) {
      const start = timeAt(w / share * length, true);
      w += weights[i];
      words.push({ text: tokens[i], start: ms(start), end: ms(Math.max(start, timeAt(w / share * length, false))), source: 'estimated' });
    }
  };
  let first = 0, from = speechStart;
  for (const [j, k] of matched) { place(first, k, from, inner[j].start); first = k + 1; from = inner[j].end; }
  place(first, tokens.length - 1, from, speechEnd);
  return words;
}

/** Min/max of every bucket of samples, at each level. */
export function peakLevels(samples: Float32Array, buckets: number[]): PeakLevel[] {
  // Rounded away from zero both ways, so the waveform's two halves match (Math.round alone would favour +).
  const q = (v: number) => Math.sign(v) * Math.min(127, Math.round(Math.abs(v) * 127));
  return buckets.map(bucket => {
    const n = Math.ceil(samples.length / bucket), out = new Int8Array(n * 2);
    for (let b = 0; b < n; b++) {
      let lo = 0, hi = 0;
      for (let i = b * bucket, end = Math.min(samples.length, i + bucket); i < end; i++) { const v = samples[i]; if (v < lo) lo = v; else if (v > hi) hi = v; }
      out[b * 2] = q(lo); out[b * 2 + 1] = q(hi);
    }
    return { bucket, data: Buffer.from(out.buffer, out.byteOffset, out.byteLength).toString('base64') };
  });
}

/**
 * Integrated loudness by ITU-R BS.1770-4: K-weighted, in 400 ms blocks every 100 ms, gated at −70 LUFS and then
 * 10 LU under the ungated level. The filter is worked out for the file's own rate (libebur128's derivation of the
 * standard's 48 kHz coefficients). A file shorter than one block is measured as one block.
 */
export function loudness({ rate, samples }: Pcm): { lufs: number | null; peak: number } {
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  const shelf = (() => {
    const f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196, K = Math.tan(Math.PI * f0 / rate);
    const Vh = 10 ** (G / 20), Vb = Vh ** 0.4996667741545416, a0 = 1 + K / Q + K * K;
    return { b: [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], a: [2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0] };
  })();
  const highPass = (() => {
    const f0 = 38.13547087602444, Q = 0.5003270373238773, K = Math.tan(Math.PI * f0 / rate), a0 = 1 + K / Q + K * K;
    return { b: [1, -2, 1], a: [2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0] };
  })();
  // The two K-weighting stages, one after the other, in place.
  const weighted = Float64Array.from(samples);
  for (const { b, a } of [shelf, highPass]) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < weighted.length; i++) {
      const x = weighted[i], y = b[0] * x + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      weighted[i] = y;
    }
  }
  const squares = new Float64Array(samples.length + 1);
  for (let i = 0; i < samples.length; i++) squares[i + 1] = squares[i] + weighted[i] * weighted[i];
  const block = Math.round(0.4 * rate), hop = Math.round(0.1 * rate), powers: number[] = [];
  if (samples.length && samples.length < block) powers.push(squares[samples.length] / samples.length);
  for (let at = 0; at + block <= samples.length; at += hop) powers.push((squares[at + block] - squares[at]) / block);
  const level = (p: number) => -0.691 + 10 * Math.log10(p);
  const audible = powers.filter(p => p > 0 && level(p) > -70);
  const db = (v: number) => Math.round(v * 100) / 100;
  if (!audible.length) return { lufs: null, peak: peak > 0 ? db(20 * Math.log10(peak)) : -120 };
  const gate = level(sum(audible) / audible.length) - 10, gated = audible.filter(p => level(p) > gate);
  return { lufs: db(level(sum(gated) / gated.length)), peak: db(20 * Math.log10(peak)) };
}

/** Everything about one file of audio. With text, it is a voice clip and gets words: exact from an alignment, else estimated. */
export function analysePcm(pcm: Pcm, { text, alignment, levels = text === undefined ? LONG_LEVELS : CLIP_LEVELS }: { text?: string; alignment?: CharacterAlignment | null; levels?: number[] } = {}): AudioAnalysis {
  const duration = pcm.samples.length / pcm.rate, runs = findSilences(pcm);
  const exact = alignment ? alignmentWords(alignment).map(w => ({ ...w, start: ms(Math.min(duration, w.start)), end: ms(Math.min(duration, w.end)), source: alignment.source ?? 'elevenlabs' })) : undefined;
  let silences = classifySilences(runs, exact), words: AnalysedWord[] | undefined = exact;
  if (text !== undefined && !exact) {
    words = estimateWords(text, silences, duration);
    // A pause the estimate put between two words is classed as an exact one is: by the word before it.
    silences = classifySilences(runs, words, 0.001);
  }
  return {
    version: ANALYSIS_VERSION, rate: pcm.rate, duration: ms(duration), peaks: peakLevels(pcm.samples, levels), silences,
    ...(text !== undefined && { words }),
    loudness: loudness(pcm),
  };
}

// ---- files, the cache and a board's analysis ----

/** 16-bit WAV is read directly; anything else (MP3, M4A, float WAV…) is decoded by ffmpeg to 44.1 kHz mono. */
async function decodeFile(file: string): Promise<Pcm> {
  if (/\.wav$/i.test(file)) { try { return decodeWav(await readFile(file)); } catch { /* not 16-bit PCM: ffmpeg reads it */ } }
  const rate = 44100;
  const bytes = await new Promise<Buffer>((resolve, reject) => {
    const child = spawn(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(rate), 'pipe:1']);
    const out: Buffer[] = [];
    let error = '';
    child.stdout.on('data', (b: Buffer) => out.push(b));
    child.stderr.setEncoding('utf8').on('data', (t: string) => { error = (error + t).slice(-500); });
    child.on('error', () => reject(new Error('Reading this audio needs ffmpeg. Install it with brew install ffmpeg (or set FFMPEG_PATH).')));
    child.on('close', code => code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`ffmpeg could not read ${path.basename(file)}${error ? `: ${error.trim()}` : '.'}`)));
  });
  const aligned = new Uint8Array(bytes.byteLength);
  aligned.set(bytes);
  return { rate, samples: new Float32Array(aligned.buffer, 0, aligned.byteLength >> 2) };
}

interface Item {
  group: 'clips' | 'music' | 'effects';
  /** Clip id, or the file in the board's sound folder. */
  key: string;
  file: string;
  /** A voice clip's character timings (ElevenLabs), when there are any. */
  align?: string;
  /** A voice clip's spoken text. */
  text?: string;
  /** A cleaned clip's audio as it came (tools/voice-noise.ts): its pauses are found in that, so cleaning moves no pause a cut is made at. */
  raw?: string;
  cacheDir: string;
  cacheName: string;
}

const hashes = new Map<string, string>();
/** What the analysis is worked out from: the audio, its timings and its text. Read again only when the files change. */
async function itemHash(item: Item): Promise<string> {
  const audio = await stat(item.file), timings = item.align && existsSync(item.align) ? await stat(item.align) : null;
  const known = JSON.stringify([item.file, audio.size, audio.mtimeMs, timings?.size, timings?.mtimeMs, item.text, !!item.raw]);
  const hit = hashes.get(known);
  if (hit) return hit;
  const h = createHash('sha256').update(JSON.stringify([ANALYSIS_VERSION, item.group, item.text ?? null, ...(item.raw ? ['raw'] : [])])).update(await readFile(item.file));
  if (timings) h.update(await readFile(item.align!));
  const hash = h.digest('hex').slice(0, 16);
  hashes.set(known, hash);
  if (hashes.size > 4000) hashes.delete(hashes.keys().next().value!);
  return hash;
}

const cachePath = (item: Item, hash: string) => path.join(item.cacheDir, `${item.cacheName}.${hash}.json`);
const memory = new Map<string, AudioAnalysis>();
const remember = (file: string, analysis: AudioAnalysis) => {
  memory.set(file, analysis);
  if (memory.size > 4000) memory.delete(memory.keys().next().value!);
  return analysis;
};

async function cachedAnalysis(item: Item, hash: string): Promise<AudioAnalysis | null> {
  const file = cachePath(item, hash), hit = memory.get(file);
  if (hit) return hit;
  if (!existsSync(file)) return null;
  const analysis = JSON.parse(await readFile(file, 'utf8')) as AudioAnalysis;
  return analysis.version === ANALYSIS_VERSION ? remember(file, analysis) : null;
}

async function analyseItem(item: Item, hash: string): Promise<AudioAnalysis> {
  const pcm = await decodeFile(item.file);
  const timings = item.align && existsSync(item.align) ? JSON.parse(await readFile(item.align, 'utf8')) as CharacterAlignment : null;
  const options = { ...(item.text !== undefined && { text: item.text }), alignment: timings };
  const analysis = analysePcm(pcm, options);
  if (item.raw) { const { silences, words } = analysePcm(await decodeFile(item.raw), { ...options, levels: [] }); Object.assign(analysis, { silences, ...(words && { words }) }); }
  const file = cachePath(item, hash);
  await mkdir(item.cacheDir, { recursive: true });
  // Only the newest analysis of a file is kept.
  for (const name of await readdir(item.cacheDir)) if (name.startsWith(`${item.cacheName}.`) && name.endsWith('.json') && /^[a-f0-9]{16}$/.test(name.slice(item.cacheName.length + 1, -5))) await rm(path.join(item.cacheDir, name), { force: true });
  await writeFile(`${file}.tmp`, JSON.stringify(analysis));
  await rename(`${file}.tmp`, file);
  return remember(file, analysis);
}

/** A file named in a manifest or an edit, kept inside the board's folder whatever the name says. */
const inside = (dir: string, name: string) => { const full = path.resolve(dir, name); return full.startsWith(path.resolve(dir) + path.sep) ? full : null; };

/** The board's audio files: the voice clips spoken for it, its music, and its sound effects. */
async function boardItems(board: string): Promise<Item[]> {
  const voiceDir = boardVoiceDir(board), soundDir = boardSoundDir(board);
  const [voice, sound, doc] = await Promise.all([readVoiceManifest(voiceDir), readSoundManifest(board).catch(() => null), readStoryboard(board).catch(() => null)]);
  const items: Item[] = [];
  for (const c of voice?.clips ?? []) {
    const file = inside(voiceDir, c.file);
    const raw = c.cleaned && inside(voiceDir, rawFile(c.file));
    if (file) items.push({ group: 'clips', key: c.id, file, ...(raw && existsSync(raw) && { raw }), align: path.join(voiceDir, `clip-${c.id}.align.json`), text: c.text, cacheDir: path.join(voiceDir, 'analysis'), cacheName: c.id });
  }
  const sounds: [Item['group'], string | undefined][] = [
    ['music', sound?.music?.file], ...(doc?.edit?.music ?? []).map(m => ['music', m.asset] as [Item['group'], string]),
    ...(sound?.effects ?? []).map(e => ['effects', e.file] as [Item['group'], string]),
  ];
  for (const [group, name] of sounds) {
    const file = name && inside(soundDir, name);
    if (file && !items.some(i => i.group === group && i.key === name)) items.push({ group, key: name, file, cacheDir: path.join(soundDir, 'analysis'), cacheName: name.replace(/[\\/]/g, '__') });
  }
  return items.filter(i => existsSync(i.file));
}

const jobs = new Map<string, Promise<void>>();
const failures = new Map<string, string>();

/**
 * The board's analysis as far as it goes: every file worked out before at once, and the rest started in the
 * background (one file at a time, so the server keeps answering). Asked again, it has more, until none is pending.
 */
export async function analyseBoard(board: string): Promise<BoardAnalysis> {
  const items = await boardItems(board);
  const out: BoardAnalysis = { clips: {}, music: {}, effects: {}, pending: 0, total: items.length, errors: {} };
  const missing: { item: Item; hash: string }[] = [];
  for (const item of items) {
    try {
      const hash = await itemHash(item), found = await cachedAnalysis(item, hash);
      const failed = failures.get(cachePath(item, hash));
      if (found) out[item.group][item.key] = found;
      else if (failed) out.errors[item.key] = failed;
      else { missing.push({ item, hash }); out.pending++; }
    } catch (e) { out.errors[item.key] = (e as Error).message; }
  }
  if (missing.length && !jobs.has(board)) {
    const job = (async () => {
      for (const { item, hash } of missing) {
        try { await analyseItem(item, hash); } catch (e) { failures.set(cachePath(item, hash), (e as Error).message); }
        await new Promise(resolve => setImmediate(resolve));
      }
    })().finally(() => jobs.delete(board));
    jobs.set(board, job);
  }
  return out;
}

/** The board's analysis once every file has been worked out. */
export async function analysedBoard(board: string): Promise<BoardAnalysis> {
  for (;;) {
    const analysis = await analyseBoard(board);
    if (!analysis.pending) return analysis;
    await jobs.get(board);
  }
}
