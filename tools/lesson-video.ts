// A lesson board recorded as a video of its whole flow: the lesson opened alone in the API's own browser
// (lesson-record.html, src/storyboard/lesson-record-page.ts), played through by its autopilot (src/lesson/autoplay.ts)
// from a fresh start to its last step, as a learner would: each step's lines heard, its task done by a hand that moves
// and presses the real controls, then Continue. The page runs on a clock of the recording's own, moved a frame at a
// time; each frame is photographed at the video's size and piped to ffmpeg, the hand's place and press given to the
// page as real mouse input between frames. At the end the lines said and the sounds made are made into one track on
// the same clock and laid under the picture. One recording a board at a time; the videos stay in
// renders/lesson-video/<board>/, newest first, until deleted.
import { spawn, type ChildProcess } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { CDPSession, Page } from 'playwright';
import { LESSON_FILE, type LessonFile } from '../src/lesson/build.ts';
import { cardSize } from '../src/lesson/size.ts';
import type { RecordFrame } from '../src/storyboard/lesson-record-page.ts';
import { during } from './activity.ts';
import { hold } from './busy.ts';
import { fail } from './http.ts';
import { studioPage } from './motion/page.ts';
import { projectDir } from './motion/store.ts';
import { RENDERS_DIR } from './paths.ts';
import { readStoryboard, storyboardPath } from './storyboard-store.ts';

const FFMPEG = () => process.env.FFMPEG_PATH || 'ffmpeg';
/** The video's width (its height follows the card's shape). */
export const VIDEO_WIDTHS = [1280, 1920, 2560] as const;
export const VIDEO_FPS = [30, 60] as const;
/** A recording that runs this long (the lesson's own time) is ended there: an autopilot caught in a loop. */
const MOST_SECONDS = 30 * 60;

export interface LessonVideoSettings { fps: (typeof VIDEO_FPS)[number]; width: (typeof VIDEO_WIDTHS)[number]; /** A step to start from, as if the ones before were done. */ from?: string }
export interface LessonVideo {
  name: string; at: number; bytes: number; seconds: number; fps: number; size: [number, number];
  title: string; from?: string; steps: number; reached: number; notes: string[];
}
export interface LessonVideoJob {
  started: number; phase: string; settings: LessonVideoSettings; size: [number, number];
  /** Frames drawn, the lesson's time they reach (s), the step on screen (its place among all steps, its title), how many there are. */
  frames: number; seconds: number; step: number; title: string; steps: number;
  /** Frames drawn a second of wall time, lately. */
  speed: number; notes: string[];
}
export interface LessonVideoStatus { job: LessonVideoJob | null; last: { ok: boolean; error?: string; video?: string; finished: number } | null; videos: LessonVideo[] }

const jobs = new Map<string, { job: LessonVideoJob; abort: AbortController }>();
const lasts = new Map<string, LessonVideoStatus['last']>();

const dirOf = (board: string) => { storyboardPath(board); return path.join(RENDERS_DIR, 'lesson-video', board); };
const NAME = /^[\w-]+\.mp4$/;
/** A video of the board's by its file name, or null. */
export function lessonVideoFile(board: string, name: string): string | null {
  return NAME.test(name) ? path.join(dirOf(board), name) : null;
}
export async function lessonVideos(board: string): Promise<LessonVideo[]> {
  const dir = dirOf(board), names = await readdir(dir).catch(() => [] as string[]);
  const out: LessonVideo[] = [];
  for (const n of names.filter(n => n.endsWith('.json'))) {
    try {
      const meta = JSON.parse(await readFile(path.join(dir, n), 'utf8')) as LessonVideo;
      const s = await stat(path.join(dir, meta.name));
      out.push({ ...meta, bytes: s.size });
    } catch { /* a video half written, or its file gone */ }
  }
  return out.sort((a, b) => b.at - a.at);
}
export async function deleteLessonVideo(board: string, name: string) {
  const file = lessonVideoFile(board, name);
  if (!file) throw fail(400, 'No such video.');
  await rm(file, { force: true });
  await rm(file.replace(/\.mp4$/, '.json'), { force: true });
  return { ok: true };
}
export async function lessonVideoStatus(board: string): Promise<LessonVideoStatus> {
  return { job: jobs.get(board)?.job ?? null, last: lasts.get(board) ?? null, videos: await lessonVideos(board) };
}
export function cancelLessonVideo(board: string) { jobs.get(board)?.abort.abort(); return { ok: true }; }

export function videoSettings(raw: unknown): LessonVideoSettings {
  const r = (raw ?? {}) as Record<string, unknown>;
  const fps = r.fps === undefined ? 30 : r.fps, width = r.width === undefined ? 1920 : r.width;
  if (!VIDEO_FPS.includes(fps as 30)) throw fail(400, `fps is ${VIDEO_FPS.join(' or ')}.`);
  if (!VIDEO_WIDTHS.includes(width as 1920)) throw fail(400, `width is ${VIDEO_WIDTHS.join(', ')}.`);
  if (r.from !== undefined && r.from !== null && (typeof r.from !== 'string' || !r.from)) throw fail(400, 'from is a step id.');
  const unknown = Object.keys(r).filter(k => !['fps', 'width', 'from'].includes(k));
  if (unknown.length) throw fail(400, `No setting ${unknown.join(', ')}: a recording takes fps, width and from.`);
  return { fps: fps as LessonVideoSettings['fps'], width: width as LessonVideoSettings['width'], ...(typeof r.from === 'string' && { from: r.from }) };
}

function run(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG(), args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', d => { err = (err + d).slice(-2000); });
    p.on('error', reject);
    p.on('close', code => (code === 0 ? resolve() : reject(new Error(`ffmpeg: ${err.trim().split('\n').slice(-3).join(' ')}`))));
  });
}
/** A promise given up on after `ms` (a page that stopped answering). */
const within = <T>(p: Promise<T>, ms: number, what: string) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error(`The lesson page stopped answering (${what}).`)), ms))]);

export async function startLessonVideo(board: string, raw: unknown) {
  if (jobs.has(board)) throw fail(409, 'A recording of this lesson is already running.');
  const settings = videoSettings(raw);
  const doc = await readStoryboard(board);
  if (doc.kind !== 'lesson') throw fail(404, `“${doc.title}” is not a lesson.`);
  const file = JSON.parse(await readFile(path.join(projectDir(board), LESSON_FILE), 'utf8').catch(() => { throw fail(404, `“${doc.title}” has no ${LESSON_FILE}.`); })) as LessonFile;
  if (settings.from && !file.steps.some(s => s.id === settings.from)) throw fail(400, `No step “${settings.from}”. The steps: ${file.steps.map(s => s.id).join(', ')}.`);
  const card = cardSize(file), scale = settings.width / card[0];
  const size: [number, number] = [settings.width, Math.round(card[1] * scale / 2) * 2];
  const abort = new AbortController();
  const job: LessonVideoJob = { started: Date.now(), phase: 'Opening the lesson', settings, size, frames: 0, seconds: 0, step: 0, title: '', steps: file.steps.filter(s => !s.hidden).length, speed: 0, notes: [] };
  jobs.set(board, { job, abort });
  const dir = dirOf(board), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*$/, '').replace('T', '-');
  const name = `${board.slice(0, 60)}-${stamp}.mp4`, tmp = path.join(dir, `.${stamp}`);
  hold(during(board, 'Recording the lesson as a video', async (say, act) => {
    // what a recording cut off by a restart of the API left half made (one recording a board at a time: none is running)
    for (const n of await readdir(dir).catch(() => [] as string[])) if (n.startsWith('.')) await rm(path.join(dir, n), { recursive: true, force: true }).catch(() => {});
    await mkdir(tmp, { recursive: true });
    let page: Page | null = null, ff: ChildProcess | null = null;
    try {
      page = await studioPage(`/lesson-record.html?board=${encodeURIComponent(board)}${settings.from ? `&from=${encodeURIComponent(settings.from)}` : ''}`, { width: card[0], height: card[1] }, scale);
      const errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.waitForFunction(() => window.__lessonRecord?.ready === true || !!window.__lessonRecord?.error, null, { timeout: 180_000 });
      const error = await page.evaluate(() => window.__lessonRecord?.error);
      if (error) throw new Error(`The lesson does not play: ${error}`);
      const cdp: CDPSession = await page.context().newCDPSession(page);
      // the frames, as JPEGs, into an H.264 picture with no sound yet
      const picture = path.join(tmp, 'picture.mp4');
      ff = spawn(FFMPEG(), ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(settings.fps), '-c:v', 'mjpeg', '-i', 'pipe:0',
        '-vf', `scale=${size[0]}:${size[1]}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-r', String(settings.fps), picture], { stdio: ['pipe', 'ignore', 'pipe'] });
      let ffErr = '';
      ff.stderr!.on('data', d => { ffErr = (ffErr + d).slice(-2000); });
      const ffDone = new Promise<void>((resolve, reject) => { ff!.on('error', reject); ff!.on('close', code => (code === 0 ? resolve() : reject(new Error(`ffmpeg: ${ffErr.trim() || `exit ${code}`}`)))); });
      const write = (b: Buffer) => new Promise<void>((resolve, reject) => { if (ff!.stdin!.write(b)) resolve(); else { ff!.stdin!.once('drain', resolve); ff!.stdin!.once('error', reject); } });

      job.phase = 'Playing the lesson'; say('Playing the lesson through');
      await page.evaluate(() => window.__lessonRecord!.start());
      const dt = 1000 / settings.fps;
      let down = false, mouse: [number, number] | null = null, last: RecordFrame | null = null, mark = Date.now(), marked = 0;
      for (;;) {
        if (abort.signal.aborted) throw new DOMException('Stopped.', 'AbortError');
        const r: RecordFrame = await within(page.evaluate(ms => window.__lessonRecord!.frame(ms), dt), 120_000, 'a frame');
        // the hand's place and press, as real input: hovers, presses and drags reach the lesson as a learner's do
        if (!mouse || Math.abs(mouse[0] - r.x) > .01 || Math.abs(mouse[1] - r.y) > .01) { await page.mouse.move(r.x, r.y); mouse = [r.x, r.y]; }
        if (r.down !== down) { down = r.down; await (down ? page.mouse.down() : page.mouse.up()); }
        const shot = await within(cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true }), 60_000, 'a picture');
        await write(Buffer.from(shot.data, 'base64'));
        job.frames++; job.seconds = r.t; job.step = r.step; job.title = r.title;
        if (Date.now() - mark > 2000) { job.speed = Math.round((job.frames - marked) / ((Date.now() - mark) / 1000) * 10) / 10; mark = Date.now(); marked = job.frames; }
        act.progress = { done: Math.round(r.t), unit: 'seconds of the lesson recorded' };
        if (last?.title !== r.title) say(`Step ${r.step + 1}: ${r.title}`);
        last = r;
        if (r.failed) throw new Error(`The autopilot stopped on “${r.title}”: ${r.failed}`);
        if (r.done) break;
        if (r.t > MOST_SECONDS) { job.notes.push(`Stopped at ${MOST_SECONDS / 60} minutes, on “${r.title}”.`); break; }
      }
      ff.stdin!.end();
      job.phase = 'Finishing the picture';
      await ffDone;
      ff = null;
      job.notes.push(...(await page.evaluate(() => window.__lessonRecord!.notes)));
      if (errors.length) job.notes.push(`The page reported: ${errors.slice(0, 3).join(' · ')}`);

      // the sound: the lines said and the sounds made, as one track on the recording's clock, under the picture
      job.phase = 'Making the sound'; say('Making the sound track');
      const sound = await within(page.evaluate(() => window.__lessonRecord!.sound()), 300_000, 'the sound');
      const wav = path.join(tmp, 'sound.wav'), out = createWriteStream(wav);
      for (let i = 0; i < sound.chunks; i++) out.write(Buffer.from(await page.evaluate(k => window.__lessonRecord!.chunk(k), i), 'base64'));
      await new Promise<void>((resolve, reject) => { out.on('error', reject); out.end(resolve); });
      await page.close().catch(() => {}); page = null;
      job.phase = 'Writing the video';
      const video = path.join(tmp, name);
      await run(['-v', 'error', '-y', '-i', picture, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', video]);
      await rename(video, path.join(dir, name));
      const meta: LessonVideo = {
        name, at: Date.now(), bytes: 0, seconds: Math.round(job.frames / settings.fps * 10) / 10, fps: settings.fps, size, title: doc.title,
        ...(settings.from && { from: settings.from }), steps: job.steps, reached: job.step + 1, notes: job.notes,
      };
      await writeFile(path.join(dir, name.replace(/\.mp4$/, '.json')), JSON.stringify(meta, null, 2) + '\n');
      act.summary = `${Math.floor(meta.seconds / 60)}:${String(Math.round(meta.seconds % 60)).padStart(2, '0')} at ${size[0]} × ${size[1]}${job.notes.length ? `; ${job.notes.length} note${job.notes.length > 1 ? 's' : ''}` : ''}.`;
      lasts.set(board, { ok: true, video: name, finished: Date.now() });
    } finally {
      if (ff) { ff.stdin?.destroy(); ff.kill('SIGKILL'); }
      if (page) await page.close().catch(() => {});
      await rm(tmp, { recursive: true, force: true }).catch(() => {});
    }
  }, { stop: { path: `/api/storyboards/${encodeURIComponent(board)}/lesson/video/cancel` } }))
    .catch(e => { lasts.set(board, { ok: false, error: (e as Error).name === 'AbortError' ? 'Stopped.' : (e as Error).message, finished: Date.now() }); })
    .finally(() => { jobs.delete(board); });
  return { started: true, size };
}
