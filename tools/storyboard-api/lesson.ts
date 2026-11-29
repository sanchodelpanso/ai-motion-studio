// Lesson boards (showcases/PLAN.md): a board whose scenes are an interactive lesson's steps, its stage one take spanning
// them, and lesson.json in its folder saying what the learner does. The Lesson workspace plays it through the real
// player (src/lesson), built here from the board's files each time it is asked for, so a saved change shows at once.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { LESSON_FILE, STEP_ID, lessonOf, stageModule, stepScenes, type LessonFile } from '../../src/lesson/build.ts';
import { resolveDefs, sequenceDefs } from '../../src/mg/validate.ts';
import type { MotionDoc, Sequence } from '../../src/mg/types.ts';
import { BOARD_NAME, type StoryboardDoc, type StoryScene } from '../../src/storyboard/types.ts';
import { componentsOf, motionSource, projectDir, readMotion, updateMotion, writeMotion } from '../motion/store.ts';
import { cancelLessonReview, lessonReviewStatus, lessonShots, readShotsAsk, startLessonReview } from '../lesson-review.ts';
import { cancelLessonVideo, deleteLessonVideo, lessonVideoFile, lessonVideoStatus, startLessonVideo } from '../lesson-video.ts';
import { serveFile } from '../serve-file.ts';
import { readStoryboard, storyboardPath, updateStoryboard } from '../storyboard-store.ts';
import { fail, readBody, reply, type Routes } from '../http.ts';
import { talkTurn, type TalkTurn } from '../lesson-talk.ts';
import { EXPORT_FORMATS, EXPORT_TYPES, exportFile, exportLesson, exportSettings, lastExports, talkSteps, zipExport, type ExportFormat } from '../lesson-export.ts';
import { cardSize, isViewport, VIEWPORT_MAX, VIEWPORT_MIN } from '../../src/lesson/size.ts';
import { createReadStream } from 'node:fs';

/** The 3D look a new lesson starts in (library/looks3d). */
const LESSON_LOOK = 'optical-daylight';

/** A step's scene when lesson.json adds a step: what a scene must have, said for a lesson. */
const freshScene = (chapter: string) => (id: string, title: string) => ({
  id, title, short: title, start: 0, end: 0, category: 'step', chapter,
  camera: { shot: '', angle: '', move: 'The camera\'s move into the step', transition: '' },
  narration: [{ id: 'p1', pause: 'The learner works on this step.' }], visuals: [], motion: [], onScreen: [], composition: '', thumb: 1,
}) as unknown as StoryScene;

/**
 * The board kept in line with lesson.json, which says what the steps are: its scenes (one per step, as long as the
 * camera's move into it), and the stage's take (spanning them all, as long as they are, playing each). Written only when
 * something differs, so building the lesson again changes nothing.
 */
async function followSteps(doc: StoryboardDoc, file: LessonFile): Promise<StoryboardDoc> {
  if (!file.steps.length || file.steps.some(s => !s || typeof s.id !== 'string' || !STEP_ID.test(s.id)) || new Set(file.steps.map(s => s.id)).size !== file.steps.length) return doc;
  if (stepScenes(doc.scenes, file, freshScene(doc.chapters[0]?.id ?? 'lesson'))) {
    doc = (await updateStoryboard(doc.id, d => {
      if (!d) throw fail(404, `No storyboard "${doc.id}".`);
      const synced = stepScenes(d.scenes, file, freshScene(d.chapters[0]?.id ?? 'lesson'));
      return synced ? { ...d, categories: { step: { label: 'Step', color: '#3B9AA9' }, ...d.categories }, scenes: synced.scenes, duration: synced.duration } : d;
    })).doc;
  }
  const span = file.steps.map(s => s.id), length = doc.duration;
  let changed = false;
  await updateMotion(doc.id, m => {
    const seq = m?.sequences[file.take];
    if (!m || !seq) return;
    const was = JSON.stringify([seq.scene, seq.span ?? null, seq.length, m.play ?? {}]);
    seq.scene = span[0];
    if (span.length > 1) seq.span = span; else delete seq.span;
    seq.length = length;
    const play = { ...(m.play ?? {}) };
    for (const [id, k] of Object.entries(play)) if (k === file.take && !span.includes(id)) delete play[id];
    for (const id of span) play[id] = file.take;
    m.play = play;
    changed = JSON.stringify([seq.scene, seq.span ?? null, seq.length, m.play]) !== was;
  }, m => (changed ? m : null));
  return doc;
}

/** A lesson board's lesson, built: what the player reads, what is wrong, and the stage's code. */
export async function buildLesson(doc: StoryboardDoc) {
  if (doc.kind !== 'lesson') throw fail(404, `“${doc.title}” is not a lesson.`);
  const text = await readFile(path.join(projectDir(doc.id), LESSON_FILE), 'utf8').catch(() => { throw fail(404, `“${doc.title}” has no ${LESSON_FILE} in its folder.`); });
  let file: LessonFile;
  try { file = JSON.parse(text) as LessonFile; } catch (e) { throw fail(422, `${LESSON_FILE} is not JSON: ${(e as Error).message}`); }
  if (!file || typeof file.take !== 'string' || !Array.isArray(file.steps)) throw fail(422, `${LESSON_FILE} needs a take (the stage's key) and a list of steps.`);
  doc = await followSteps(doc, file);
  const motion = await readMotion(doc.id);
  const seq: Sequence | null = motion?.sequences[file.take] ?? null;
  const defs = motion && seq ? resolveDefs(sequenceDefs((await componentsOf(doc.id, motion)).defs, seq)) : {};
  let source = '';
  const problems: string[] = [];
  if (seq) {
    try {
      const made = await motionSource(doc, file.take);
      source = made.source;
      if (made.missing.length) problems.push(`The take places ${made.missing.join(', ')} with no code yet: they draw as nothing.`);
    } catch (e) { problems.push(`The stage's code: ${(e as Error).message}`); }
  }
  const v = createHash('sha1').update(source).digest('hex').slice(0, 12);
  const built = lessonOf({
    id: doc.id, title: doc.title, file, seq, defs,
    scenes: doc.scenes.map(s => ({ id: s.id, title: s.title, start: s.start, end: s.end })),
    module: `/api/storyboards/${encodeURIComponent(doc.id)}/lesson/stage.js?v=${v}`,
    root: `/scenes/assets/${doc.id}/`,
  });
  return { lesson: source ? built.lesson : null, problems: [...problems, ...built.problems], source };
}

const lessonPath = (board: string) => path.join(projectDir(board), LESSON_FILE);
/** A board's lesson.json as it is, and how it is indented (written back the same way). */
async function readLessonFile(board: string): Promise<{ file: LessonFile; indent: number }> {
  const text = await readFile(lessonPath(board), 'utf8').catch(() => { throw fail(404, `“${board}” has no ${LESSON_FILE}.`); });
  let file: LessonFile;
  try { file = JSON.parse(text) as LessonFile; } catch (e) { throw fail(422, `${LESSON_FILE} is not JSON: ${(e as Error).message}`); }
  return { file, indent: /^\{\n( +)"/.exec(text)?.[1].length ?? 1 };
}
/** lesson.json changed by `change`, the rest of it as it was. */
async function changeLessonFile(board: string, change: (f: LessonFile) => void): Promise<LessonFile> {
  const { file, indent } = await readLessonFile(board);
  change(file);
  await writeFile(lessonPath(board), `${JSON.stringify(file, null, indent)}\n`);
  return file;
}

/** Live conversations' calls, by board, in the last ten minutes: a showcase page left open is not a meter left running. */
const talkCalls = new Map<string, number[]>();
/**
 * A line of a live conversation answered (tools/lesson-talk.ts): the character and the task are the step's in
 * lesson.json, the page sends the conversation only ({step, history: [{who: you|them, text}], input}).
 */
async function talkReply(board: string, raw: string) {
  const body = JSON.parse(raw || '{}') as { step?: unknown; history?: unknown; input?: unknown };
  const { file } = await readLessonFile(board);
  const step = file.steps.find(s => s.id === body.step), talk = step?.talk;
  if (!step || !talk) throw fail(400, `Step "${String(body.step)}" has no live conversation.`);
  const input = typeof body.input === 'string' ? body.input.trim() : '';
  if (!input) throw fail(400, 'Say something first.');
  if (input.length > 240) throw fail(400, 'That is a long line: keep it under 240 characters.');
  const history = (Array.isArray(body.history) ? body.history : []).slice(-24).flatMap(h => {
    const x = h as { who?: unknown; text?: unknown };
    return (x.who === 'you' || x.who === 'them') && typeof x.text === 'string' ? [{ who: x.who, text: x.text.slice(0, 400) } as TalkTurn] : [];
  });
  if (history.filter(h => h.who === 'you').length + 1 > (talk.maxTurns ?? 10)) throw fail(429, 'This conversation is over: start the step again to talk once more.');
  const now = Date.now(), recent = (talkCalls.get(board) ?? []).filter(x => now - x < 600_000);
  if (recent.length >= 60) throw fail(429, 'Too many lines in a short time: wait a minute.');
  talkCalls.set(board, [...recent, now]);
  // the opening as words: a recorded line's own when it names one
  const opening = file.audio?.[talk.opening]?.text ?? talk.opening;
  return talkTurn({ ...talk, opening }, history, input, `lesson-talk:${board}/${step.id}`);
}

/** A board name from a title: its words in lowercase with dashes, not taken by another board. */
function freeName(title: string): string {
  const base = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'lesson';
  let name = base, n = 2;
  while (existsSync(storyboardPath(name)) || existsSync(projectDir(name))) name = `${base}-${n++}`;
  return name;
}

/** A new lesson board: one step on an empty stage in the lesson look, a card to say what the lesson is. */
export async function newLesson(title: string): Promise<string> {
  const id = freeName(title), step = 'welcome', take = `${step}@lesson`;
  const doc = {
    version: 1, id, title, kind: 'lesson', kicker: 'Interactive lesson', duration: 1.2,
    legend: [], categories: { step: { label: 'Step', color: '#3B9AA9' } },
    chapters: [{ id: 'lesson', name: 'Lesson', title }],
    scenes: [{
      id: step, title: 'Welcome', short: 'Welcome', start: 0, end: 1.2, category: 'step', chapter: 'lesson',
      camera: { shot: 'Wide', angle: 'Three-quarter, from above', move: 'Eases in to the stage', transition: 'Opens on the stage' },
      narration: [{ id: 'p1', pause: 'The learner reads the first card.' }],
      visuals: [], motion: [], onScreen: [], composition: '', thumb: 1,
    }],
  } as unknown as StoryboardDoc;
  await updateStoryboard(id, () => doc);
  const motion: MotionDoc = {
    version: 1, look: { library: LESSON_LOOK, version: 'v1', dim: '3d' }, components: {},
    sequences: {
      [take]: {
        scene: step, length: 1.2, dim: '3d', clips: [],
        instances: [{ id: 'camera', type: 'camera', about: 'One camera through the lesson: each step\'s scene is its move into the step, which rests at the scene\'s end.', at: { x: 0, y: 0, z: 0 }, params: { orbit: [0, 30, 0, -30, 22, 520, 28] } }],
      } as unknown as Sequence,
    },
    play: { [step]: take },
  };
  await writeMotion(id, motion);
  const lesson: LessonFile = {
    take, knobs: {}, pins: {},
    steps: [{ id: step, layout: 'split', card: { title: 'What this lesson is', body: 'Say here what the learner will **do** and find out. Then add steps: each is a scene of the board and an entry here.' }, end: true }],
  };
  await writeFile(path.join(projectDir(id), LESSON_FILE), `${JSON.stringify(lesson, null, 1)}\n`);
  return id;
}

/**
 *   GET   /api/storyboards/<board>/lesson            the lesson as <lesson-player> reads it, built from the board's files,
 *                                                    with problems: [...]; 422 {error, problems} when it cannot play
 *   GET   /api/storyboards/<board>/lesson/stage.js   its stage (the take's look and parts) as a module; ?v= only for caches
 *   GET   /api/storyboards/<board>/lesson/check      {problems} alone: small, for the chat
 *   POST  /api/storyboards-new/lesson                {title}: a new lesson board from the template; answers {id}
 */
export const lessonRoutes: Routes = async (req, res, url, query) => {
  // POST /api/storyboards/<board>/lesson/talk  {step, history: [{who: you|them, text}], input}: the character's answer
  // (tools/lesson-talk.ts); the character and the task are the step's in lesson.json, the page sends the conversation only
  const t = /^\/api\/storyboards\/([^/]+)\/lesson\/talk$/.exec(url);
  if (t) {
    if (req.method !== 'POST') return false;
    const board = decodeURIComponent(t[1]);
    if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
    return reply(res, 200, await talkReply(board, await readBody(req)));
  }

  //   GET  …/lesson/review          {job, last, reviews}: the visual review at work, and each step's latest (tools/lesson-review.ts)
  //   POST …/lesson/review          {steps: [ids], engine, model, effort?}: starts it; its faults land as the board's comments
  //   POST …/lesson/review/cancel   stops it
  //   POST …/lesson/shots           {steps?: [ids], states?, area?}: steps photographed with no review, each state plain and in the Overlap
  //                                 view (base64 JPEGs), with what the view measured in words; {pictures: false} for the words alone;
  //                                 states {step: [{knob: stop}]} (or one list for every step) in place of the step's own;
  //                                 area {x, y, w, h} (percent of the card) adds an enlarged close-up of it, plain and marked
  const rv = /^\/api\/storyboards\/([^/]+)\/lesson\/(review|review\/cancel|shots)$/.exec(url);
  if (rv) {
    const board = decodeURIComponent(rv[1]);
    if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
    if (rv[2] === 'review' && req.method === 'GET') return reply(res, 200, await lessonReviewStatus(board));
    if (req.method !== 'POST') return false;
    if (rv[2] === 'review/cancel') return reply(res, 200, cancelLessonReview(board));
    const body = JSON.parse(await readBody(req) || '{}') as { steps?: unknown; pictures?: unknown; states?: unknown; area?: unknown };
    if (rv[2] === 'review') return reply(res, 200, await startLessonReview(board, body));
    if (body.steps !== undefined && !(Array.isArray(body.steps) && body.steps.length <= 60 && body.steps.every(s => typeof s === 'string'))) throw fail(400, 'steps is a list of step ids.');
    const shots = await lessonShots(board, body.steps as string[] | undefined, readShotsAsk(body));
    return reply(res, 200, { steps: shots.map(s => ({ step: s.step, title: s.title, states: s.shots.map(x => ({ knobs: x.knobs, measured: x.text, ...(body.pictures !== false && { plain: x.plain, marked: x.marked, ...(x.zoom && { zoom: x.zoom }) }) })) })) });
  }

  //   GET    …/lesson/video               {job, last, videos}: a recording at work, how the last ended, the videos kept (tools/lesson-video.ts)
  //   POST   …/lesson/video               {fps?: 30|60, width?: 1280|1920|2560, from?: step}: records the whole flow, played by its autopilot
  //   POST   …/lesson/video/cancel        stops it
  //   GET    …/lesson/video/<name>.mp4    a video (?download for a file to save); DELETE removes it
  const vd = /^\/api\/storyboards\/([^/]+)\/lesson\/video(\/cancel|\/[\w-]+\.mp4)?$/.exec(url);
  if (vd) {
    const board = decodeURIComponent(vd[1]);
    if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
    const params = [...new URLSearchParams(query ?? '').keys()], allowed = vd[2]?.endsWith('.mp4') ? ['download'] : [];
    if (params.some(k => !allowed.includes(k))) throw fail(400, `No parameter ${params.filter(k => !allowed.includes(k)).join(', ')} here.`);
    if (!vd[2]) {
      if (req.method === 'GET') return reply(res, 200, await lessonVideoStatus(board));
      if (req.method !== 'POST') return false;
      return reply(res, 200, await startLessonVideo(board, JSON.parse(await readBody(req) || '{}')));
    }
    if (vd[2] === '/cancel') { if (req.method !== 'POST') return false; return reply(res, 200, cancelLessonVideo(board)); }
    const name = vd[2].slice(1);
    if (req.method === 'DELETE') return reply(res, 200, await deleteLessonVideo(board, name));
    if (req.method !== 'GET' && req.method !== 'HEAD') return false;
    const file = lessonVideoFile(board, name);
    if (!file || !existsSync(file)) throw fail(404, 'No such video.');
    if (new URLSearchParams(query ?? '').has('download')) res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    await serveFile(req, res, file, 'video/mp4');
    return true;
  }

  // PATCH /api/storyboards/<board>/lesson/settings  {viewport: [w, h] | null}: the card's size, written to lesson.json
  const st = /^\/api\/storyboards\/([^/]+)\/lesson\/settings$/.exec(url);
  if (st) {
    if (req.method !== 'PATCH') return false;
    const board = decodeURIComponent(st[1]);
    if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
    const body = JSON.parse(await readBody(req) || '{}') as { viewport?: unknown };
    if (!('viewport' in body)) throw fail(400, 'Say what to change: viewport.');
    if (body.viewport !== null && !isViewport(body.viewport)) throw fail(400, `A viewport is [width, height] in whole px, from ${VIEWPORT_MIN.join(' × ')} to ${VIEWPORT_MAX.join(' × ')}.`);
    const file = await changeLessonFile(board, f => { if (body.viewport === null) delete f.viewport; else f.viewport = body.viewport as [number, number]; });
    return reply(res, 200, { viewport: file.viewport ?? null });
  }

  //   GET  …/lesson/export                   the export's settings, the steps that talk, the last export of each shape
  //   POST …/lesson/export {settings}        builds the export (tools/lesson-export.ts), keeps its settings in lesson.json
  //   GET  …/lesson/export.zip?format=       the last export of that shape, as a zip
  //   GET  …/lesson/export/<format>/<path>   its files, to try it here; a POST there is a live conversation's line
  const ex = /^\/api\/storyboards\/([^/]+)\/lesson\/export(\.zip|\/(site|library)(\/.*)?)?$/.exec(url);
  if (ex) {
    const board = decodeURIComponent(ex[1]);
    if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
    if (ex[1] && !ex[2]) {
      if (req.method === 'GET') {
        const { file } = await readLessonFile(board);
        return reply(res, 200, { settings: exportSettings(file.export), talk: talkSteps(file), size: cardSize(file), explore: file.mode === 'explore', last: await lastExports(board) });
      }
      if (req.method !== 'POST') return false;
      const settings = exportSettings(JSON.parse(await readBody(req) || '{}'));
      const doc = await readStoryboard(board), built = await buildLesson(doc);
      if (!built.lesson) throw fail(422, built.problems[0] ?? 'The lesson cannot play, so it cannot be exported.');
      const file = await changeLessonFile(board, f => { f.export = settings as unknown as Record<string, unknown>; });
      return reply(res, 200, await exportLesson({ doc, file, lesson: built.lesson, source: built.source, problems: built.problems, settings }));
    }
    if (ex[2] === '.zip') {
      if (req.method !== 'GET') return false;
      const format = new URLSearchParams(query ?? '').get('format') as ExportFormat;
      if (!EXPORT_FORMATS.includes(format)) throw fail(400, 'Say which export: format=site or format=library.');
      if (!(await lastExports(board))[format]) throw fail(404, 'Export it first.');
      res.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${board}-${format === 'site' ? 'website' : 'library'}.zip"`, 'Cache-Control': 'no-store' });
      await zipExport(board, format, res).catch(e => { res.destroy(e as Error); });
      return true;
    }
    const format = ex[3] as ExportFormat, rel = ex[4] ?? '/';
    if (req.method === 'POST') return reply(res, 200, await talkReply(board, await readBody(req)));
    if (req.method !== 'GET' && req.method !== 'HEAD') return false;
    const file = exportFile(board, format, decodeURIComponent(rel));
    if (!file) throw fail(404, 'No such file in the export: export it again.');
    res.writeHead(200, { 'Content-Type': EXPORT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') { res.end(); return true; }
    createReadStream(file).pipe(res);
    return true;
  }
  if (url === '/api/storyboards-new/lesson') {
    if (req.method !== 'POST') return false;
    const body = JSON.parse(await readBody(req) || '{}') as { title?: unknown };
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    if (!title) throw fail(400, 'A lesson needs a title.');
    return reply(res, 200, { id: await newLesson(title) });
  }
  const m = /^\/api\/storyboards\/([^/]+)\/lesson(\/stage\.js|\/check)?$/.exec(url);
  if (!m || req.method !== 'GET') return false;
  const board = decodeURIComponent(m[1]);
  if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
  const unknown = [...new URLSearchParams(query ?? '').keys()].filter(k => k !== 'v');
  if (unknown.length) throw fail(400, `No parameter ${unknown.join(', ')} here.`);
  const built = await buildLesson(await readStoryboard(board));
  if (m[2] === '/check') return reply(res, 200, { problems: built.problems });
  if (m[2] === '/stage.js') {
    if (!built.source) throw fail(422, built.problems.join(' ') || 'The stage has no code.');
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(stageModule(board, built.source));
    return true;
  }
  if (!built.lesson) return reply(res, 422, { error: built.problems[0] ?? 'The lesson cannot play.', problems: built.problems });
  return reply(res, 200, { ...built.lesson, problems: built.problems });
};
