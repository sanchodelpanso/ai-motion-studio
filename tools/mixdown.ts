// The Node mixdown (docs/editor-implementation-plan.md, ED-09): the Program mixed sample by sample, with the same
// envelopes (src/editor/envelope.ts) that the page's player schedules, so the file carries what was heard while editing.
// The export mixes every bus at 48 kHz stereo; the voice-over track a board keeps beside its clips is the voice alone.
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { duckGain, fadeAt, voiceSpans, type FadeShape } from '../src/editor/envelope.ts';
import { fromDb, type Program } from '../src/editor/program.ts';
import { decodeWav, type Pcm } from './wav.ts';

/**
 * The voice of the cut as one mono track: every voice piece at its level and with its fades, at the voice and master
 * levels, the music and effects left out. At the rate of its clips (the highest, when engines were mixed).
 */
export async function mixVoice(program: Program, dir: string): Promise<Pcm> {
  const files = new Map<string, Pcm>();
  for (const v of program.voice) if (!files.has(v.file)) files.set(v.file, decodeWav(await readFile(path.join(dir, v.file))));
  const rate = Math.max(0, ...[...files.values()].map(p => p.rate)) || 24000;
  const end = Math.max(program.duration, ...program.voice.map(v => v.start + v.srcOut - v.srcIn));
  const out = new Float32Array(Math.ceil(end * rate));
  const bus = fromDb(program.buses.voice) * fromDb(program.buses.master);
  for (const v of program.voice) {
    const pcm = files.get(v.file)!, level = fromDb(v.gain) * bus, stop = v.start + v.srcOut - v.srcIn;
    const from = Math.max(0, Math.ceil(v.start * rate - 1e-6)), to = Math.min(out.length, Math.ceil(stop * rate - 1e-6));
    for (let i = from; i < to; i++) {
      const t = i / rate, x = (v.srcIn + t - v.start) * pcm.rate, k = Math.floor(x), f = x - k;
      const a = pcm.samples[k] ?? 0, b = pcm.samples[k + 1] ?? a;
      out[i] += (a + (b - a) * f) * level * fadeAt(t, v.start, stop, v.fadeIn, v.fadeOut, 'linear');
    }
  }
  return { rate, samples: out };
}

/** A command's output; it fails with what it said on stderr. */
function run(command: string, args: string[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const out: Buffer[] = [];
    let err = '';
    child.stdout.on('data', (b: Buffer) => out.push(b));
    child.stderr.setEncoding('utf8').on('data', (d: string) => { err = (err + d).slice(-500); });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(err.trim() || `${command} exit ${code}`)));
  });
}

/** The export's master format (ED-09). */
export const MASTER_RATE = 48000;
/** The loudest a sample of the mix may be: −1 dBFS. */
const CEILING = 10 ** (-1 / 20);
export interface Stereo { rate: number; left: Float32Array; right: Float32Array }

let resampler: Promise<string> | undefined;
/** The SoX resampler, or ffmpeg's own with a long filter where it is built without it (the desktop app's static one). */
const resamplerOf = () => resampler ??= run(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-buildconf'])
  .then(b => b.toString().includes('libsoxr') ? 'resampler=soxr' : 'resampler=swr:filter_size=64:cutoff=0.97', () => 'resampler=soxr');

/**
 * A source at the master rate in stereo (a mono one in both channels, as the page's player hears it), resampled once
 * with ffmpeg's SoX resampler; a WAV is read here when ffmpeg cannot be run.
 */
export async function decodeMaster(file: string): Promise<Stereo> {
  try {
    // A mono source goes to both channels at its full level, as Web Audio plays it (ffmpeg's own upmix is 3 dB down).
    const mono = (await run(process.env.FFPROBE_PATH || 'ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels', '-of', 'csv=p=0', file])).toString().trim() === '1';
    const bytes = await run(process.env.FFMPEG_PATH || 'ffmpeg', ['-v', 'error', '-i', file, '-af', `aresample=${MASTER_RATE}:${await resamplerOf()}${mono ? ',pan=stereo|c0=c0|c1=c0' : ''}`, '-ac', '2', '-f', 'f32le', 'pipe:1']);
    const frames = bytes.length >> 3, left = new Float32Array(frames), right = new Float32Array(frames);
    for (let i = 0; i < frames; i++) { left[i] = bytes.readFloatLE(i * 8); right[i] = bytes.readFloatLE(i * 8 + 4); }
    return { rate: MASTER_RATE, left, right };
  } catch (e) {
    if (!file.toLowerCase().endsWith('.wav')) throw e;
    const pcm = decodeWav(await readFile(file)), ratio = pcm.rate / MASTER_RATE, n = Math.floor(pcm.samples.length / ratio), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * ratio, k = Math.floor(x), f = x - k; out[i] = pcm.samples[k] * (1 - f) + (pcm.samples[k + 1] ?? pcm.samples[k]) * f; }
    return { rate: MASTER_RATE, left: out, right: out };
  }
}

export interface MixOptions {
  /** The stretch of the timeline mixed, in seconds. */
  from?: number;
  to?: number;
  /** Which buses are heard; every one unless turned off. */
  on?: Partial<Record<'voice' | 'music' | 'effects', boolean>>;
  /** A factor on the voice for this export alone (the export's own voice-over volume). */
  voiceLevel?: number;
}

/**
 * The whole cut mixed at 48 kHz stereo: every piece at its level with its fades, the music lowered under the voice,
 * each bus and the master at their levels, and a limiter that keeps every sample under −1 dBFS.
 */
export async function mixProgram(program: Program, dirs: { voice: string; sound: string }, opts: MixOptions = {}): Promise<Stereo> {
  const from = opts.from ?? 0, to = opts.to ?? program.duration, R = MASTER_RATE, n = Math.max(0, Math.round((to - from) * R));
  const left = new Float32Array(n), right = new Float32Array(n);
  const on = { voice: true, music: true, effects: true, ...opts.on };
  const master = fromDb(program.buses.master);
  const sources = new Map<string, Promise<Stereo>>();
  const source = (file: string) => { let s = sources.get(file); if (!s) { s = decodeMaster(file); sources.set(file, s); } return s; };
  // The ducking, worked out once a millisecond and read between.
  const spans = voiceSpans(program), duckEvery = R / 1000, duck = new Float32Array(Math.ceil(n / duckEvery) + 2);
  for (let k = 0; k < duck.length; k++) duck[k] = duckGain(spans, program.duck, from + k / 1000);
  const ducked = (i: number) => { const x = i / duckEvery, k = Math.floor(x), f = x - k; return duck[k] + ((duck[k + 1] ?? duck[k]) - duck[k]) * f; };

  type Piece = { file: string; start: number; end: number; srcIn: number; loop: boolean; level: number; fadeIn: number; fadeOut: number; shape: FadeShape; duck: boolean };
  const pieces: Piece[] = [
    ...(on.voice ? program.voice.map(v => ({ file: path.join(dirs.voice, v.file), start: v.start, end: v.start + v.srcOut - v.srcIn, srcIn: v.srcIn, loop: false,
      level: fromDb(v.gain) * fromDb(program.buses.voice) * (opts.voiceLevel ?? 1), fadeIn: v.fadeIn, fadeOut: v.fadeOut, shape: 'linear' as const, duck: false })) : []),
    ...(on.music ? program.music.map(m => ({ file: path.join(dirs.sound, m.file), start: m.start, end: m.end, srcIn: m.srcIn, loop: m.loop,
      level: fromDb(m.gain) * fromDb(program.buses.music), fadeIn: m.fadeIn, fadeOut: m.fadeOut, shape: 'power' as const, duck: m.duck })) : []),
    ...(on.effects ? program.effects.map(e => ({ file: path.join(dirs.sound, e.file), start: e.start, end: e.srcOut === undefined ? Infinity : e.start + e.srcOut - e.srcIn, srcIn: e.srcIn, loop: false,
      level: fromDb(e.gain) * fromDb(program.buses.effects), fadeIn: 0, fadeOut: 0, shape: 'linear' as const, duck: false })) : []),
  ];
  for (const p of pieces) {
    if (p.end <= from || p.start >= to || p.level === 0) continue;
    const s = await source(p.file), length = s.left.length / R;
    if (!s.left.length) continue;
    const end = Math.min(p.end, p.loop ? p.end : p.start + length - p.srcIn), fadeEnd = Number.isFinite(p.end) ? p.end : end;
    const a = Math.max(0, Math.ceil((Math.max(p.start, from) - from) * R - 1e-6)), b = Math.min(n, Math.ceil((Math.min(end, to) - from) * R - 1e-6));
    for (let i = a; i < b; i++) {
      const t = from + i / R;
      // A mix that starts part-way in can put t a rounding error outside the piece: a sample read off either end of
      // the source is NaN, and one NaN fails the whole AAC encode.
      let x = Math.max(0, (p.srcIn + t - p.start) * R);
      if (p.loop) x %= s.left.length;
      const k = Math.min(Math.floor(x), s.left.length - 1), f = x - k, k1 = k + 1 < s.left.length ? k + 1 : p.loop ? 0 : k;
      const g = p.level * master * fadeAt(t, p.start, fadeEnd, p.fadeIn, p.fadeOut, p.shape) * (p.duck ? ducked(i) : 1);
      left[i] += (s.left[k] + (s.left[k1] - s.left[k]) * f) * g;
      right[i] += (s.right[k] + (s.right[k1] - s.right[k]) * f) * g;
    }
  }
  limit(left, right, R);
  return { rate: R, left, right };
}

/**
 * A look-ahead limiter: wherever a sample would pass the ceiling, the gain has eased down over the 5 ms before it
 * arrives, and comes back up over 100 ms. A mix that never passes the ceiling is left untouched.
 */
export function limit(left: Float32Array, right: Float32Array, rate: number, ceiling = CEILING) {
  const n = left.length, ahead = Math.round(rate * 0.005), release = 1 - Math.exp(-1 / (rate * 0.1));
  let loud = false;
  for (let i = 0; i < n && !loud; i++) loud = Math.abs(left[i]) > ceiling || Math.abs(right[i]) > ceiling;
  if (!loud) return;
  // The gain each sample needs; the lowest of it over the next 5 ms (a running minimum); that averaged over the 5 ms
  // before, so it eases down and is low enough at every peak; then let back up no faster than the release.
  const need = new Float32Array(n);
  for (let i = 0; i < n; i++) { const peak = Math.max(Math.abs(left[i]), Math.abs(right[i])); need[i] = peak > ceiling ? ceiling / peak : 1; }
  const lowest = new Float32Array(n), queue: number[] = [];
  for (let i = n - 1; i >= 0; i--) {
    while (queue.length && need[queue[queue.length - 1]] >= need[i]) queue.pop();
    queue.push(i);
    while (queue[0] > i + ahead) queue.shift();
    lowest[i] = need[queue[0]];
  }
  let sum = 0, g = 1;
  for (let i = 0; i < n; i++) {
    sum += lowest[i];
    if (i > ahead) sum -= lowest[i - ahead - 1];
    const eased = sum / Math.min(i + 1, ahead + 1);
    g = Math.min(eased, g + (1 - g) * release);
    left[i] *= g; right[i] *= g;
  }
}
