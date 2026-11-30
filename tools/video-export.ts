// A storyboard video: the page renders and encodes the frames (H.264, Annex B) and streams them here in order;
// ffmpeg then copies that stream into an MP4 with the cut's sound, mixed in Node from the same Program the page plays
// (tools/mixdown.ts), and the voice-over's subtitles. Files go to renders/video/.
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, type WriteStream } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { VideoFile, VideoRequest } from '../src/voice/api.ts';
import { boardVoiceScript } from '../src/storyboard/narration.ts';
import { voiceTrackMatches, voiceTrackMatchesIn } from '../src/storyboard/voice-timing.ts';
import { wordsOnTimeline } from '../src/editor/program.ts';
import { subtitleCues, toSrt, type Cue } from '../src/voice/subtitles.ts';
import { LOOP_MUSIC_FADE, cuesPlayed, loopFits, loopProgram, playedCut, type ShortLoop } from '../src/storyboard/shorts-loop.ts';
import { analyseBoard } from './audio-analysis.ts';
import { currentProgram } from './cut-program.ts';
import { dubSpokenWhole } from '../src/storyboard/dub.ts';
import { MASTER_RATE, limit, mixProgram, type MixOptions, type Stereo } from './mixdown.ts';
import { RENDERS_DIR } from './paths.ts';
import { readStoryboard } from './storyboard-store.ts';
import { boardSoundDir } from './sound.ts';
import { boardVoiceDir } from './voice.ts';
import { encodeWavFloat } from './wav.ts';
import { fail } from './http.ts';

export const VIDEO_DIR = path.join(RENDERS_DIR, 'video');
const FFMPEG = () => process.env.FFMPEG_PATH || 'ffmpeg';
/** An 8-minute 4K video at the high setting is about 2 GB; anything far past that is a runaway page. */
const MAX_BYTES = 8 * 1024 ** 3;
/** A session nothing has been sent to for this long was abandoned (the page closed mid-export). */
const IDLE_MS = 10 * 60_000;

interface Session {
  id: string;
  request: VideoRequest;
  dir: string;
  video: string;
  stream: WriteStream;
  bytes: number;
  touched: number;
  boardVersion: string;
  /** The cut it was started on (cut-program.ts): its sound must not change before the video is finished. */
  programKey?: string;
  /** The Short's loop it is, as it was when it started. */
  loop?: ShortLoop;
}

const sessions = new Map<string, Session>();
/** ISO 639-2 codes for a dub's subtitle track, by its id's language part. */
const ISO639_2: Record<string, string> = { ru: 'rus', uk: 'ukr', en: 'eng', de: 'deu', fr: 'fra', es: 'spa', it: 'ita', pt: 'por', pl: 'pol', ja: 'jpn', zh: 'zho', ko: 'kor', tr: 'tur', ar: 'ara', hi: 'hin' };

async function drop(session: Session) {
  sessions.delete(session.id);
  session.stream.destroy();
  await rm(session.dir, { recursive: true, force: true });
}

export function ffmpegMissing(): Promise<string | null> {
  return new Promise(resolve => {
    const child = spawn(FFMPEG(), ['-version'], { stdio: 'ignore' });
    child.on('error', () => resolve('ffmpeg is not installed. Install it with: brew install ffmpeg (or set FFMPEG_PATH).'));
    child.on('close', code => resolve(code === 0 ? null : 'ffmpeg did not run.'));
  });
}

/**
 * The voice-over's lines as subtitles, from `from` (0) to `to`: the script as written ("1016"), not as it was spoken
 * ("one thousand sixteen"), each line timed by its words where the analysis has them, as the cut plays them.
 */
export async function scriptCues(board: string, cut: Awaited<ReturnType<typeof currentProgram>>, from: number, to: number): Promise<Cue[]> {
  let written = new Map<string, string>();
  try { written = new Map(boardVoiceScript(cut.play).clips.map(c => [c.id, c.text])); } catch { /* the spoken text will do */ }
  // The audio analysis (word timings) is of the board's own voice-over: a dub's lines are spread over their clips.
  const analysis = cut.dub ? null : await analyseBoard(board).catch(() => null), spoken = new Map(cut.voice?.clips.map(c => [c.id, c.text]));
  return subtitleCues(cut.program.clips.map(c => {
    const text = written.get(c.clip) ?? spoken.get(c.clip) ?? '', words = analysis?.clips[c.clip]?.words;
    return { start: c.start, seconds: c.length, text, words: words && text.split(/\s+/).filter(Boolean).length === words.length ? wordsOnTimeline(cut.program, c.clip, words) : null };
  }), from, to);
}

/**
 * Whether the cut's voice-over is whole: the board's track matches it, or every sentence of its dub is spoken. A video
 * cut from stretches of the board (a Short) needs only the sentences in them.
 */
const voiced = (cut: Awaited<ReturnType<typeof currentProgram>>, segments?: VideoRequest['segments']) => cut.dub ? dubSpokenWhole(cut.play, cut.dub, cut.voice)
  : segments?.length ? voiceTrackMatchesIn(cut.doc, cut.voice, segments) : voiceTrackMatches(cut.doc, cut.voice, { settings: false });

/** The narration as the cut speaks it, on the video's own times (a dub's, with `dub`); null while the voice-over is not current. */
export async function voicedCues(board: string, dub?: string): Promise<Cue[] | null> {
  const cut = await currentProgram(board, undefined, dub).catch(() => null);
  return cut && cut.program.clips.length && voiced(cut) ? scriptCues(board, cut, 0, cut.play.duration) : null;
}

/** How long a video runs: its stretches end to end, or from–to. */
const lengthOf = (r: VideoRequest) => r.segments?.length ? r.segments.reduce((n, g) => n + g.to - g.from, 0) : r.to - r.from;

/**
 * The cut's sound for a video made of stretches of it: each stretch mixed with a little of what plays past its ends,
 * laid end to end, crossfading (equal power) where they meet: over its `fade`, or 20 ms at a cut so none clicks.
 */
async function mixSegments(program: Awaited<ReturnType<typeof currentProgram>>['program'], dirs: { voice: string; sound: string }, segments: NonNullable<VideoRequest['segments']>, opts: Omit<MixOptions, 'from' | 'to'>): Promise<Stereo> {
  const R = MASTER_RATE, total = Math.round(segments.reduce((n, g) => n + g.to - g.from, 0) * R);
  const left = new Float32Array(total), right = new Float32Array(total);
  const fades = segments.map((g, i) => i ? Math.max(0.02, g.fade ?? 0) : 0);
  let at = 0;
  for (const [i, g] of segments.entries()) {
    const after = i + 1 < segments.length ? fades[i + 1] / 2 : 0, from = Math.max(0, g.from - fades[i] / 2);
    const part = await mixProgram(program, dirs, { ...opts, from, to: g.to + after });
    const start = Math.round(at * R) - Math.round((g.from - from) * R), fin = Math.round(fades[i] * R), fout = Math.round(after * 2 * R);
    for (let k = 0; k < part.left.length; k++) {
      const o = start + k;
      if (o < 0 || o >= total) continue;
      const tail = part.left.length - k;
      const w = (fin && k < fin ? Math.sin(k / fin * Math.PI / 2) : 1) * (fout && tail <= fout ? Math.sin(tail / fout * Math.PI / 2) : 1);
      left[o] += part.left[k] * w; right[o] += part.right[k] * w;
    }
    at += g.to - g.from;
  }
  return { rate: R, left, right };
}

/**
 * A looped Short's sound: its program mixed by stretches, the music apart, which comes round to what plays just before
 * the start under its last moments, so neither the voice nor the music breaks when it replays.
 */
async function mixLoop(program: Parameters<typeof mixProgram>[0], dirs: { voice: string; sound: string }, loop: ShortLoop, segments: NonNullable<VideoRequest['segments']>, opts: Omit<MixOptions, 'from' | 'to'>): Promise<Stereo> {
  const cut = loopProgram(program, loop), mix = await mixSegments(cut, dirs, segments, { ...opts, on: { ...opts.on, music: false } });
  if (!opts.on?.music) return mix;
  const on = { voice: false, effects: false, music: true }, music = await mixSegments(cut, dirs, segments, { on });
  const start = segments[0].from, lead = Math.min(LOOP_MUSIC_FADE, start), n = music.left.length, before = lead > 0.02 ? await mixProgram(cut, dirs, { on, from: start - lead, to: start }) : null;
  if (before) for (let k = 0, m = before.left.length; k < m; k++) {
    const i = n - m + k, u = (k + 1) / m * Math.PI / 2;
    music.left[i] = music.left[i] * Math.cos(u) + before.left[k] * Math.sin(u);
    music.right[i] = music.right[i] * Math.cos(u) + before.right[k] * Math.sin(u);
  }
  for (let i = 0; i < n; i++) { mix.left[i] += music.left[i]; mix.right[i] += music.right[i]; }
  limit(mix.left, mix.right, mix.rate);
  return mix;
}

/** The loop an export asks for, still the one on the Short and for the cut and narration as they are. */
async function loopAsked(r: VideoRequest, cut: Awaited<ReturnType<typeof currentProgram>>): Promise<ShortLoop | undefined> {
  if (!r.loop) return undefined;
  const { readShorts } = await import('./shorts.ts'), { loopVoiced } = await import('./shorts-loop.ts');
  const plan = (await readShorts(r.board)).shorts.find(p => p.id === r.loop);
  const played = plan && playedCut(plan);
  if (!plan || !played?.loop || JSON.stringify(played.segments.map(g => [g.from, g.to])) !== JSON.stringify(r.segments?.map(g => [g.from, g.to])) || !loopFits(plan, cut.program) || !loopVoiced(r.board, played.loop))
    throw fail(409, 'The Short or its narration changed since its loop was voiced: voice the loop again, or export it without it.');
  return played.loop;
}

/** The subtitles of a video made of stretches: each stretch's own, moved to where it plays. */
async function segmentCues(board: string, cut: Awaited<ReturnType<typeof currentProgram>>, segments: NonNullable<VideoRequest['segments']>): Promise<Cue[]> {
  const cues: Cue[] = [];
  let at = 0;
  for (const g of segments) {
    for (const c of await scriptCues(board, cut, g.from, g.to)) cues.push({ ...c, start: +(c.start + at).toFixed(3), end: +(c.end + at).toFixed(3) });
    at += g.to - g.from;
  }
  return cues;
}

export async function startVideo(request: VideoRequest): Promise<{ id: string; cues?: Cue[] }> {
  for (const s of sessions.values()) if (Date.now() - s.touched > IDLE_MS) await drop(s);
  if (sessions.size) throw fail(409, 'A video is already being exported. Wait for it or cancel it.');
  const { width, height, fps, from, to } = request;
  if (![width, height].every(v => Number.isInteger(v) && v >= 64 && v <= 4096 && v % 2 === 0)) throw fail(400, 'Width and height must be even numbers of pixels, 64 to 4096.');
  if (!Number.isInteger(fps) || fps < 12 || fps > 60) throw fail(400, 'Frames per second must be 12 to 60.');
  if (request.audioKbps !== undefined && !(Number.isInteger(request.audioKbps) && request.audioKbps >= 32 && request.audioKbps <= 320)) throw fail(400, 'The sound bitrate must be 32 to 320 kbit/s.');
  const doc = await readStoryboard(request.board);
  if (request.dub !== undefined && (typeof request.dub !== 'string' || !doc.dubs?.some(d => d.id === request.dub))) throw fail(404, `No dub "${request.dub}" on this storyboard.`);
  // A dub plays longer where its sentences do: its range is on its own timing.
  const length = request.dub ? (await currentProgram(request.board, doc, request.dub)).play.duration : doc.duration;
  if (!(from >= 0 && to > from && to <= length + 0.001)) throw fail(400, `The range must lie within the storyboard's ${length} s.`);
  // Sound and subtitles come from the cut as it plays now; it must not change while the frames are made.
  let programKey: string | undefined, loop: ShortLoop | undefined;
  if (request.volume !== undefined && !(request.volume >= 0 && request.volume <= 2)) throw fail(400, 'The voice-over volume must be 0 to 2.');
  if (request.volume !== undefined || request.subtitles || request.music || request.effects) {
    const cut = await currentProgram(request.board, doc, request.dub);
    if (request.volume !== undefined) loop = await loopAsked(request, cut);
    if ((request.volume !== undefined || request.subtitles) && !voiced(cut, request.segments))
      throw fail(400, cut.dub ? `Speak every sentence of the ${cut.dub.language} dub before exporting with its voice-over.` : 'Generate the current narration before exporting with voice-over.');
    if (request.music && !cut.program.music.length) throw fail(400, 'Add background music in the Sound workspace before exporting with it.');
    if (request.effects && !cut.program.effects.some(e => e.start >= from && e.start < to)) throw fail(400, 'Generate or upload sound effects in this export range before exporting with them.');
    programKey = cut.key;
  }
  // A review copy burns the narration into the picture: timed as the voice-over speaks it, when it is current.
  let cues: Cue[] | undefined;
  if (request.review) {
    const cut = await currentProgram(request.board, doc, request.dub).catch(() => null);
    if (cut && cut.program.clips.length && voiced(cut)) cues = await scriptCues(request.board, cut, from, to);
  }
  const missing = await ffmpegMissing();
  if (missing) throw fail(503, missing);
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-video-'));
  const video = path.join(dir, 'video.h264');
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  sessions.set(id, { id, request, dir, video, stream: createWriteStream(video), bytes: 0, touched: Date.now(), boardVersion: JSON.stringify(doc), programKey, ...(loop && { loop }) });
  return { id, ...(cues && { cues }) };
}

function session(id: string) {
  const s = sessions.get(id);
  if (!s) throw fail(404, 'That export is not running any more: the dev server restarted, or it was cancelled.');
  s.touched = Date.now();
  return s;
}

/** Append the request body to the session's stream. */
export async function appendVideo(id: string, req: IncomingMessage) {
  const s = session(id);
  for await (const chunk of req as AsyncIterable<Buffer>) {
    s.bytes += chunk.length;
    if (s.bytes > MAX_BYTES) { await drop(s); throw fail(413, 'The video is too large.'); }
    if (!s.stream.write(chunk)) await new Promise(resolve => s.stream.once('drain', resolve));
  }
  return { bytes: s.bytes };
}

export async function cancelVideo(id: string) {
  const s = sessions.get(id);
  if (s) await drop(s);
  return { ok: !!s };
}

const stamp = () => new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

export async function finishVideo(id: string): Promise<VideoFile> {
  const s = session(id);
  const { request: r } = s;
  try {
    await new Promise<void>((resolve, reject) => s.stream.end((e?: Error | null) => e ? reject(e) : resolve()));
    if (!s.bytes) throw fail(400, 'No frames arrived.');
    const duration = lengthOf(r);
    const name = `${slug(r.label) || r.board}-${stamp()}`;
    await mkdir(VIDEO_DIR, { recursive: true });
    const out = path.join(VIDEO_DIR, `${name}.mp4`);

    // WebCodecs writes no timing into the stream, so the rate is imposed on it (-framerate would be ignored).
    const inputs = ['-r', String(r.fps), '-f', 'h264', '-i', s.video];
    const maps = ['-map', '0:v:0'];
    const codecs = ['-c:v', 'copy'];
    let srt: string | undefined;
    let inputIndex = 1;
    if (s.programKey) {
      const cut = await currentProgram(r.board, undefined, r.dub);
      if (cut.key !== s.programKey || JSON.stringify(cut.doc) !== s.boardVersion) throw fail(409, 'The cut changed during export. Start the export again.');
      // One mix of the whole cut, every bus asked for at its level, which ffmpeg only encodes.
      if (r.volume !== undefined || r.music || r.effects) {
        const dirs = { voice: boardVoiceDir(r.board), sound: boardSoundDir(r.board) }, on = { voice: r.volume !== undefined, music: !!r.music, effects: !!r.effects };
        const mix = s.loop && r.segments ? await mixLoop(cut.program, dirs, s.loop, r.segments, { on, voiceLevel: r.volume ?? 1 }) : r.segments?.length ? await mixSegments(cut.program, dirs, r.segments, { on, voiceLevel: r.volume ?? 1 })
          : await mixProgram(cut.program, dirs, { from: r.from, to: r.to, on, voiceLevel: r.volume ?? 1 });
        const file = path.join(s.dir, 'mix.wav');
        await writeFile(file, encodeWavFloat(mix));
        inputs.push('-i', file);
        maps.push('-map', `${inputIndex}:a:0`);
        codecs.push('-c:a', 'aac', '-b:a', `${r.audioKbps ?? 192}k`);
        inputIndex++;
      }
      if (r.subtitles && cut.program.clips.length) {
        const cues = s.loop && r.segments ? cuesPlayed(await scriptCues(r.board, cut, 0, cut.play.duration), { segments: r.segments, loop: s.loop }) : r.segments?.length ? await segmentCues(r.board, cut, r.segments) : await scriptCues(r.board, cut, r.from, r.to);
        if (cues.length) {
          srt = `${name}.srt`;
          await writeFile(path.join(VIDEO_DIR, srt), toSrt(cues));
          inputs.push('-i', path.join(VIDEO_DIR, srt));
          maps.push('-map', `${inputIndex}:s:0`);
          inputIndex++;
          codecs.push('-c:s', 'mov_text', '-metadata:s:s:0', `language=${cut.dub ? ISO639_2[cut.dub.id.slice(0, 2)] ?? 'und' : 'eng'}`);
        }
      }
    }
    await ffmpeg(['-y', '-hide_banner', '-loglevel', 'error', ...inputs, ...maps, ...codecs, '-t', duration.toFixed(3), '-movflags', '+faststart', out]);
    const info = await stat(out);
    return { name: `${name}.mp4`, url: `/api/video/file/${encodeURIComponent(`${name}.mp4`)}`, bytes: info.size, created: info.mtimeMs, ...(srt && { subtitles: `/api/video/file/${encodeURIComponent(srt)}` }) };
  } finally {
    await drop(s);
  }
}

function ffmpeg(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(FFMPEG(), args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    child.stderr.setEncoding('utf8').on('data', (d: string) => { err = (err + d).slice(-2000); });
    child.on('error', e => reject(e));
    child.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg failed (exit ${code}): ${err.trim().split('\n').slice(-3).join(' · ')}`)));
  });
}

/** Exported videos of a storyboard, newest first. */
export async function listVideos(board: string): Promise<VideoFile[]> {
  const files = await readdir(VIDEO_DIR).catch(() => [] as string[]);
  const videos = await Promise.all(files.filter(f => f.endsWith('.mp4') && f.startsWith(board)).map(async f => {
    const info = await stat(path.join(VIDEO_DIR, f));
    const srt = f.replace(/\.mp4$/, '.srt');
    return { name: f, url: `/api/video/file/${encodeURIComponent(f)}`, bytes: info.size, created: info.mtimeMs, ...(existsSync(path.join(VIDEO_DIR, srt)) && { subtitles: `/api/video/file/${encodeURIComponent(srt)}` }) };
  }));
  return videos.sort((a, b) => b.created - a.created);
}
