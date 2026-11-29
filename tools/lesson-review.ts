// The visual review of a lesson board (src/storyboard/lesson-review.ts says what it is): one run a board, a step at a
// time. Each step is opened in the API's own browser on lesson-check.html, photographed plain and in the Overlap view
// in each state worth seeing, and the reviewer's faults are written as the board's comments under the name "Visual
// review", each with the lesson line a comment made in the Lesson workspace carries (step, knobs' stops, spot), so
// the workspace shows, opens and hands them on like any reviewer's. A step reviewed again drops what this review left
// open on it before; what the creator resolved or answered stays.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Page } from 'playwright';
import type { ChatMessage } from '../src/agents/ollama.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { LESSON_FILE, lessonNoteLine, type LessonFile } from '../src/lesson/build.ts';
import { cardSize } from '../src/lesson/size.ts';
import type { LessonCheck } from '../src/storyboard/lesson-check-page.ts';
import { LESSON_REVIEWER, lessonReviewPrompt, readLessonReview, type LessonReviewJob, type LessonReviewRun, type LessonReviewStatus, type LessonStepReview } from '../src/storyboard/lesson-review.ts';
import { during } from './activity.ts';
import { hold } from './busy.ts';
import { engineClient } from './engine-client.ts';
import { fail } from './http.ts';
import { studioPage } from './motion/page.ts';
import { projectDir } from './motion/store.ts';
import { RENDERS_DIR } from './paths.ts';
import { changeFindings } from './plan-review.ts';
import { readStoryboard, storyboardPath } from './storyboard-store.ts';

const jobs = new Map<string, { job: LessonReviewJob; abort: AbortController }>();
const lasts = new Map<string, LessonReviewJob>();
const ENGINES: ShotEngine[] = ['claude', 'codex', 'gemini', 'ollama'];
const ENGINE_NAME: Record<ShotEngine, string> = { claude: 'Claude', codex: 'Codex', gemini: 'Gemini', ollama: 'Ollama' };

function file(board: string) { storyboardPath(board); return path.join(RENDERS_DIR, 'review', board, 'lesson-reviews.json'); }
/** The latest review of each step. */
export async function readLessonReviews(board: string): Promise<LessonStepReview[]> {
  try { return JSON.parse(await readFile(file(board), 'utf8')); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; }
}
export async function lessonReviewStatus(board: string): Promise<LessonReviewStatus> {
  return { job: jobs.get(board)?.job ?? null, last: lasts.get(board) ?? null, reviews: await readLessonReviews(board) };
}
export function cancelLessonReview(board: string) { jobs.get(board)?.abort.abort(); return { ok: true }; }

type Shot = { knobs: Record<string, string>; plain: string; marked: string; text: string; zoom?: { plain: string; marked: string } };

/** A part of the card, in percent of its width and height from the top left. */
export interface ShotArea { x: number; y: number; w: number; h: number }
/** The long side a close-up is enlarged to, and the most it is enlarged. */
const ZOOM_SIDE = 1200, ZOOM_MAX = 4;

/** That part of the page photographed and enlarged (drawn larger on a canvas of the page itself, no image library). */
async function closeUp(page: Page, area: ShotArea): Promise<string> {
  const v = page.viewportSize()!, clip = { x: v.width * area.x / 100, y: v.height * area.y / 100, width: v.width * area.w / 100, height: v.height * area.h / 100 };
  const k = Math.max(1, Math.min(ZOOM_MAX, ZOOM_SIDE / Math.max(clip.width, clip.height)));
  const jpeg = (await page.screenshot({ type: 'jpeg', quality: 92, clip })).toString('base64');
  return page.evaluate(async ([b64, k]) => {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * (k as number)); c.height = Math.round(img.height * (k as number));
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, [jpeg, k] as const);
}

/** A step in each of its states: as the learner sees it, and in the Overlap view, with what that measured; with an area, a close-up of it in both. */
async function shoot(page: Page, step: string, states: Record<string, string>[], area?: ShotArea): Promise<Shot[]> {
  const out: Shot[] = [];
  for (const knobs of states) {
    const where = await page.evaluate(([s, k]) => window.__lessonCheck!.open(s as string, k as Record<string, string>), [step, knobs] as const);
    const plain = (await page.screenshot({ type: 'jpeg', quality: 84 })).toString('base64');
    const zoomPlain = area && await closeUp(page, area);
    const m = await page.evaluate(() => window.__lessonCheck!.marks(true));
    const marked = (await page.screenshot({ type: 'jpeg', quality: 84 })).toString('base64');
    const zoomMarked = area && await closeUp(page, area);
    await page.evaluate(() => { window.__lessonCheck!.marks(false); });
    out.push({ knobs: where.knobs, plain, marked, text: m?.text ?? '', ...(zoomPlain && zoomMarked && { zoom: { plain: zoomPlain, marked: zoomMarked } }) });
  }
  return out;
}

/** The lesson alone on a page of the API's browser, at its card's size, loaded. */
async function openLesson(board: string, size: [number, number]): Promise<Page> {
  const page = await studioPage(`/lesson-check.html?board=${encodeURIComponent(board)}`, { width: size[0], height: size[1] });
  try {
    await page.waitForFunction(() => window.__lessonCheck?.ready === true || !!window.__lessonCheck?.error, null, { timeout: 120_000 });
    const error = await page.evaluate(() => window.__lessonCheck?.error);
    if (error) throw new Error(`The lesson does not play: ${error}`);
    return page;
  } catch (e) { await page.close().catch(() => {}); throw e; }
}

/**
 * Steps of a lesson photographed with no review: {steps?: [ids], marked?: true}. For an agent that wants to see a
 * step, or what the Overlap view marks on it.
 */
/** What a shots request asks beyond its steps, checked: the states to photograph and the close-up's area. */
export function readShotsAsk(body: { states?: unknown; area?: unknown }): { states?: Record<string, Record<string, string>[]> | Record<string, string>[]; area?: ShotArea } {
  const state = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.entries(v).length <= 12 && Object.entries(v).every(([k, x]) => k.length <= 60 && typeof x === 'string' && x.length <= 120);
  const list = (v: unknown) => Array.isArray(v) && v.length >= 1 && v.length <= 12 && v.every(state);
  const { states, area } = body;
  if (states !== undefined && !(list(states) || (!!states && typeof states === 'object' && !Array.isArray(states) && Object.keys(states).length <= 60 && Object.values(states).every(list))))
    throw fail(400, 'states is {step: [{knob: stop}, …]}, or one list [{knob: stop}, …] for every step: up to 12 states, each knob by its name and stop.');
  const a = area as ShotArea | undefined, pc = (n: unknown) => typeof n === 'number' && n >= 0 && n <= 100;
  if (a !== undefined && !(a && pc(a.x) && pc(a.y) && pc(a.w) && pc(a.h) && a.w >= 2 && a.h >= 2 && a.x + a.w <= 100.01 && a.y + a.h <= 100.01))
    throw fail(400, 'area is {x, y, w, h} in percent of the card from its top left (w and h at least 2), inside it.');
  return { ...(states !== undefined && { states: states as Record<string, Record<string, string>[]> | Record<string, string>[] }), ...(a && { area: a }) };
}

/**
 * Steps photographed, each in its own states (as it opens, then each knob it gives at its far stop), or in the states
 * asked: {step: [{knob: stop}]} for some steps, or one list for every step; each state from the step as it opens, the
 * knobs it does not name left so. With an area, a close-up of it too.
 */
export async function lessonShots(board: string, steps?: string[], ask: { states?: Record<string, Record<string, string>[]> | Record<string, string>[]; area?: ShotArea } = {}): Promise<{ step: string; title: string; shots: Shot[] }[]> {
  const doc = await readStoryboard(board);
  if (doc.kind !== 'lesson') throw fail(404, `“${doc.title}” is not a lesson.`);
  const lesson = JSON.parse(await readFile(path.join(projectDir(board), LESSON_FILE), 'utf8')) as LessonFile;
  // a knob or stop the lesson does not have would be passed over by the page without a word: said here instead
  const asked = ask.states === undefined ? [] : Array.isArray(ask.states) ? ask.states : Object.values(ask.states).flat();
  for (const st of asked) for (const [k, v] of Object.entries(st)) {
    const knob = lesson.knobs?.[k];
    if (!knob) throw fail(400, `No knob "${k}". The knobs: ${Object.keys(lesson.knobs ?? {}).join(', ') || 'none'}.`);
    if (!knob.stops.includes(v)) throw fail(400, `The knob "${k}" has no stop "${v}". Its stops: ${knob.stops.join(', ')}.`);
  }
  const chosen = steps ?? (ask.states && !Array.isArray(ask.states) ? Object.keys(ask.states) : undefined);
  const page = await openLesson(board, cardSize(lesson));
  try {
    const all = await page.evaluate(() => window.__lessonCheck!.steps()) as ReturnType<LessonCheck['steps']>;
    const unknown = [...new Set([...(chosen ?? []), ...(ask.states && !Array.isArray(ask.states) ? Object.keys(ask.states) : [])])].filter(id => !all.some(s => s.id === id));
    if (unknown.length) throw fail(400, `No step ${unknown.join(', ')}. The steps: ${all.map(s => s.id).join(', ')}.`);
    const statesOf = (s: (typeof all)[number]) => ask.states === undefined ? s.states : Array.isArray(ask.states) ? ask.states : ask.states[s.id] ?? s.states;
    const out = [];
    for (const s of all.filter(s => (chosen ? chosen.includes(s.id) : !s.hidden))) out.push({ step: s.id, title: s.title, shots: await shoot(page, s.id, statesOf(s), ask.area) });
    return out;
  } finally { await page.close().catch(() => {}); }
}

export async function startLessonReview(board: string, raw: unknown) {
  if (jobs.has(board)) throw fail(409, 'A review is already running for this lesson.');
  const input = raw as LessonReviewRun;
  if (!input || !ENGINES.includes(input.engine) || typeof input.model !== 'string' || !input.model || input.model.length > 80
    || (input.effort !== undefined && (typeof input.effort !== 'string' || input.effort.length > 20))
    || !Array.isArray(input.steps) || !input.steps.length || input.steps.length > 60 || input.steps.some(s => typeof s !== 'string')) throw fail(400, 'A lesson review is {steps: [ids], engine, model, effort?}.');
  const doc = await readStoryboard(board);
  if (doc.kind !== 'lesson') throw fail(404, `“${doc.title}” is not a lesson.`);
  const lesson = JSON.parse(await readFile(path.join(projectDir(board), LESSON_FILE), 'utf8').catch(() => { throw fail(404, `“${doc.title}” has no ${LESSON_FILE}.`); })) as LessonFile;
  const unknown = input.steps.filter(id => !lesson.steps.some(s => s.id === id));
  if (unknown.length) throw fail(400, `No step ${unknown.join(', ')} in ${LESSON_FILE}.`);
  const rules = await readFile(path.join(projectDir(board), 'look', 'rules.json'), 'utf8').then(t => t.slice(0, 3000), () => '');
  const abort = new AbortController(), size = cardSize(lesson);
  const job: LessonReviewJob = { started: Date.now(), total: input.steps.length, done: 0, phase: 'Opening the lesson', updated: Date.now(), failed: [], engine: input.engine, model: input.model };
  jobs.set(board, { job, abort });
  hold(during(board, `${ENGINE_NAME[input.engine]} reviewing the lesson`, async () => {
    const client = engineClient(input.engine, { effort: input.effort });
    const page = await openLesson(board, size);
    try {
      const all = await page.evaluate(() => window.__lessonCheck!.steps()) as ReturnType<LessonCheck['steps']>;
      for (const id of input.steps) {
        if (abort.signal.aborted) break;
        const step = all.find(s => s.id === id);
        if (!step) { job.failed.push({ step: id, error: 'The lesson as built has no such step.' }); continue; }
        job.step = id; job.phase = 'Looking at the step'; job.updated = Date.now();
        const timeout = setTimeout(() => abort.abort(), 15 * 60_000);
        try {
          const shots = await shoot(page, id, step.states);
          job.phase = 'Reviewing'; job.updated = Date.now();
          const ask = (messages: ChatMessage[]) => client.chat({ model: input.model, signal: abort.signal, messages,
            onStatus: phase => { job.phase = phase === 'thinking' ? 'Thinking' : 'Writing the review'; job.updated = Date.now(); },
            onToken: () => { job.updated = Date.now(); },
          });
          const first: ChatMessage = {
            role: 'user', images: shots.flatMap(s => [s.plain, s.marked]),
            content: lessonReviewPrompt({ title: doc.title, brand: lesson.brand, step: { index: step.index, of: all.filter(s => !s.hidden).length, title: step.title, words: step.words }, states: shots.map(s => s.knobs), measured: shots.map(s => s.text), size, ...(rules && { rules }) }),
          };
          const reply = await ask([first]);
          let read: ReturnType<typeof readLessonReview>;
          try { read = readLessonReview(extractJson(reply.content), shots.length); } catch (e) {
            job.phase = 'Fixing its reply'; job.updated = Date.now();
            const retry = await ask([first, { role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${(e as Error).message} Reply again with the whole JSON object, nothing else.` }]);
            read = readLessonReview(extractJson(retry.content), shots.length);
          }
          // what this review left open on the step before goes; its new comments take their place
          const now = await readStoryboard(board);
          for (const f of now.review?.findings ?? []) if (f.by === LESSON_REVIEWER && !f.resolved && !f.replies?.length && f.scenes?.includes(id)) await changeFindings(board, { remove: f.id });
          for (const issue of read.issues) {
            const quote = lessonNoteLine({ step: id, index: step.index, title: step.title, knobs: shots[issue.state].knobs }, { x: issue.x, y: issue.y, on: issue.on || 'the lesson' });
            await changeFindings(board, {
              add: { kind: 'note', text: `[${issue.severity}] ${issue.problem}${issue.fix ? `\nFix: ${issue.fix}` : ''}`, scenes: [id], anchor: { section: 'scene', quote, area: { x: issue.x, y: issue.y, w: 0, h: 0 } } },
              guest: { by: LESSON_REVIEWER },
            });
          }
          const review: LessonStepReview = { step: id, at: Date.now(), engine: input.engine, model: input.model, ...read, states: shots.map(s => s.knobs), measured: shots.map(s => s.text) };
          const target = file(board), tmp = `${target}.${process.pid}.tmp`;
          await mkdir(path.dirname(target), { recursive: true });
          await writeFile(tmp, JSON.stringify([review, ...(await readLessonReviews(board)).filter(r => r.step !== id)], null, 2) + '\n');
          await rename(tmp, target);
          job.done++;
        } catch (e) { job.failed.push({ step: id, error: abort.signal.aborted ? 'Review stopped or reached the 15-minute limit.' : (e as Error).message }); }
        finally { clearTimeout(timeout); }
      }
    } finally { await page.close().catch(() => {}); }
    job.phase = abort.signal.aborted ? 'Stopped' : 'Finished'; job.updated = Date.now();
  })).catch(e => { job.phase = 'Failed'; job.failed.push({ step: job.step ?? '', error: (e as Error).message }); })
    .finally(() => { lasts.set(board, job); jobs.delete(board); });
  return { started: true };
}
