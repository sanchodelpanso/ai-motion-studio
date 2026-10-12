import { voiceTrackMatches } from '../src/storyboard/voice-timing.ts';
// A storyboard video: the page renders and encodes the frames (H.264, Annex B) and streams them here in order;
// ffmpeg then copies that stream into an MP4 with the voice-over and its subtitles. Files go to renders/video/.
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, type WriteStream } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { trackVersion, type VideoFile, type VideoRequest } from '../src/voice/api.ts';
import { boardVoiceScript } from '../src/storyboard/narration.ts';
import { subtitleCues, toSrt } from '../src/voice/subtitles.ts';
import { RENDERS_DIR } from './scene-store.ts';
import { readStoryboard } from './storyboard-store.ts';
import { boardVoiceDir, readVoiceManifest } from './voice.ts';
import { currentSoundFiles, readSoundManifest } from './sound.ts';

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
  voiceBuilt?: number;
  soundBuilt?: number;
}

const sessions = new Map<string, Session>();
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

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

export async function startVideo(request: VideoRequest): Promise<{ id: string }> {
  for (const s of sessions.values()) if (Date.now() - s.touched > IDLE_MS) await drop(s);
  if (sessions.size) throw fail(409, 'A video is already being exported. Wait for it or cancel it.');
  const { width, height, fps, from, to } = request;
  if (![width, height].every(v => Number.isInteger(v) && v >= 64 && v <= 4096 && v % 2 === 0)) throw fail(400, 'Width and height must be even numbers of pixels, 64 to 4096.');
  if (!Number.isInteger(fps) || fps < 12 || fps > 60) throw fail(400, 'Frames per second must be 12 to 60.');
  const doc = await readStoryboard(request.board);
  if (!(from >= 0 && to > from && to <= doc.duration + 0.001)) throw fail(400, `The range must lie within the storyboard's ${doc.duration} s.`);
  let voiceBuilt: number | undefined;
  if (request.volume !== undefined || request.subtitles) {
    if (request.volume !== undefined && !(request.volume >= 0 && request.volume <= 2)) throw fail(400, 'The voice-over volume must be 0 to 2.');
    const manifest = await readVoiceManifest(boardVoiceDir(request.board));
    if (!voiceTrackMatches(doc, manifest, { settings: false })) throw fail(400, 'Generate the current narration before exporting with voice-over.');
    voiceBuilt = manifest ? trackVersion(manifest) : undefined;
  }
  let soundBuilt: number | undefined;
  if (request.music || request.effects) {
    const manifest = await readSoundManifest(request.board), sounds = currentSoundFiles(doc, manifest);
    if (request.music && !sounds.music) throw fail(400, 'Add background music in the Sound workspace before exporting with it.');
    if (request.effects && !sounds.effects.some(effect => effect.at >= from && effect.at < to)) throw fail(400, 'Generate or upload sound effects in this export range before exporting with them.');
    soundBuilt = manifest?.built;
  }
  const missing = await ffmpegMissing();
  if (missing) throw fail(503, missing);
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-video-'));
  const video = path.join(dir, 'video.h264');
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  sessions.set(id, { id, request, dir, video, stream: createWriteStream(video), bytes: 0, touched: Date.now(), boardVersion: JSON.stringify(doc), voiceBuilt, soundBuilt });
  return { id };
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
    const duration = r.to - r.from;
    const name = `${slug(r.label) || r.board}-${stamp()}`;
    await mkdir(VIDEO_DIR, { recursive: true });
    const out = path.join(VIDEO_DIR, `${name}.mp4`);

    // WebCodecs writes no timing into the stream, so the rate is imposed on it (-framerate would be ignored).
    const inputs = ['-r', String(r.fps), '-f', 'h264', '-i', s.video];
    const maps = ['-map', '0:v:0'];
    const codecs = ['-c:v', 'copy'];
    const filters: string[] = [], audio: string[] = [];
    let inputIndex = 1;
    const voiceDir = boardVoiceDir(r.board);
    const manifest = await readVoiceManifest(voiceDir);
    const currentDoc = await readStoryboard(r.board);
    if ((r.volume !== undefined || r.subtitles) && (!voiceTrackMatches(currentDoc, manifest, { settings: false }) || (manifest ? trackVersion(manifest) : undefined) !== s.voiceBuilt || JSON.stringify(currentDoc) !== s.boardVersion)) throw fail(409, 'The voice-over no longer matches this edit. Regenerate it before exporting.');
    if (r.volume !== undefined && manifest?.track) {
      inputs.push('-ss', r.from.toFixed(3), '-t', duration.toFixed(3), '-i', path.join(voiceDir, manifest.track));
      filters.push(`[${inputIndex}:a]volume=${r.volume}[voice]`); audio.push('[voice]'); inputIndex++;
    }
    const soundManifest = await readSoundManifest(r.board), sounds = currentSoundFiles(currentDoc, soundManifest);
    if ((r.music || r.effects) && (soundManifest?.built !== s.soundBuilt || JSON.stringify(currentDoc) !== s.boardVersion)) throw fail(409, 'The soundtrack changed during export. Start the export again.');
    if (r.music && sounds.music && soundManifest) {
      inputs.push('-stream_loop', '-1', '-ss', r.from.toFixed(3), '-t', duration.toFixed(3), '-i', sounds.music.path);
      filters.push(`[${inputIndex}:a]volume=${soundManifest.musicVolume}[music]`); audio.push('[music]'); inputIndex++;
    }
    if (r.effects && soundManifest) {
      for (const effect of sounds.effects.filter(e => e.at >= r.from && e.at < r.to)) {
        inputs.push('-i', effect.path);
        const delay = Math.round((effect.at - r.from) * 1000), label = `fx${inputIndex}`;
        filters.push(`[${inputIndex}:a]volume=${soundManifest.effectsVolume},adelay=${delay}:all=1[${label}]`); audio.push(`[${label}]`); inputIndex++;
      }
    }
    if (audio.length) {
      filters.push(`${audio.join('')}amix=inputs=${audio.length}:duration=longest:dropout_transition=0,atrim=0:${duration.toFixed(3)}[sound]`);
      maps.push('-map', '[sound]');
      codecs.push('-c:a', 'aac', '-b:a', '192k');
    }
    let srt: string | undefined;
    if (r.subtitles && manifest?.clips.length) {
      // The subtitles show the script as written ("1016"), not as it was spoken ("one thousand sixteen").
      const doc = await readStoryboard(r.board);
      let written = new Map<string, string>();
      try { written = new Map(boardVoiceScript(doc).clips.map(c => [c.id, c.text])); } catch { /* the spoken text will do */ }
      const cues = subtitleCues(manifest.clips.map(c => ({ start: c.start, seconds: c.seconds, text: written.get(c.id) ?? c.text })), r.from, r.to);
      if (cues.length) {
        srt = `${name}.srt`;
        await writeFile(path.join(VIDEO_DIR, srt), toSrt(cues));
        inputs.push('-i', path.join(VIDEO_DIR, srt));
        maps.push('-map', `${inputIndex}:s:0`);
        inputIndex++;
        codecs.push('-c:s', 'mov_text', '-metadata:s:s:0', 'language=eng');
      }
    }
    await ffmpeg(['-y', '-hide_banner', '-loglevel', 'error', ...inputs, ...(filters.length ? ['-filter_complex', filters.join(';')] : []), ...maps, ...codecs, '-t', duration.toFixed(3), '-movflags', '+faststart', out]);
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
