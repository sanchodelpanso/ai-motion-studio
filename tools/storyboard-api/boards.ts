// Storyboards themselves: the list, one storyboard, importing a newer cut of one, changing it, and deleting it with
// everything made for it.
import { visualReviewStatus } from '../animatic-review.ts';
import { animaticJobStatus } from '../animatic-job.ts';
import { removeStoryboard } from '../storyboard-delete.ts';
import { webglBusyUnder } from '../webgl-job.ts';
import { voiceJobStatus } from '../voice.ts';
import { MAX_BOARD_TITLE, MAX_NOTE_CHARS, NOTE_ID, checkStoryboard, fpsProblem, frameProblem, isPause, mergeStoryboard, themeProblem, type StoryboardDoc, type StoryboardPatch } from '../../src/storyboard/types.ts';
import { narrationClipId } from '../../src/storyboard/narration.ts';
import { assetJobStatus } from '../asset-job.ts';
import { look2DJobStatus } from '../look2d-job.ts';
import { importCut } from '../plan-review.ts';
import { upgradeStoryboard } from '../../src/storyboard/upgrade.ts';
import { takeRenderStatus } from '../blender-shot-render.ts';
import { variantsJobStatus } from '../look-variants-job.ts';
import { runningShotJob } from '../shot-job.ts';
import { listStoryboards, readStoryboard, updateStoryboard } from '../storyboard-store.ts';
import { createSeries, deleteSeries, leaveSeries, listSeries, patchSeries, type SeriesPatch } from '../series-store.ts';
import { previewOf, thumbnailPreview } from '../../src/storyboard/board-preview.ts';
import { motionPreview } from '../motion/store.ts';
import { fail, readBody, reply, type Routes } from '../http.ts';

/** A note change the page sends: new notes inside the video with something to say, changes to notes that exist. */
function checkNotes(notes: NonNullable<StoryboardPatch['notes']>, doc: StoryboardDoc) {
  const ids = new Set((doc.sequence?.notes ?? []).map(n => n.id));
  for (const a of notes.add ?? []) {
    if (!a || typeof a.id !== 'string' || !NOTE_ID.test(a.id)) throw fail(400, 'A new note needs an id of 4 to 24 lowercase letters and digits.');
    if (typeof a.start !== 'number' || typeof a.end !== 'number' || !(a.start >= 0 && a.end > a.start && a.end <= doc.duration + 0.5)) throw fail(400, `A note's range must lie inside the video (0–${doc.duration} s), its end after its start.`);
    if (typeof a.text !== 'string' || !a.text.trim() || a.text.length > MAX_NOTE_CHARS) throw fail(400, `Say what to change, in at most ${MAX_NOTE_CHARS} characters.`);
    if (a.image !== undefined && typeof a.image !== 'string') throw fail(400, 'A note image must be a string path or URL.');
    if (a.images !== undefined && !(Array.isArray(a.images) && a.images.length <= 12 && a.images.every(i => typeof i === 'string'))) throw fail(400, 'A note\'s images are a list of at most 12 string paths or URLs.');
    if (typeof a.at !== 'number') throw fail(400, 'A new note needs the time it was written.');
    if (a.by !== undefined && (typeof a.by !== 'string' || !a.by.trim() || a.by.length > 40)) throw fail(400, 'Who wrote a note is a name of at most 40 characters.');
  }
  const unknown = [...Object.keys(notes.change ?? {}), ...(notes.remove ?? [])].filter(id => !ids.has(id));
  if (unknown.length) throw Object.assign(new Error(`No note ${unknown.map(id => `"${id}"`).join(', ')} in "${doc.id}".`), { status: 404 });
  for (const c of Object.values(notes.change ?? {})) {
    if (c.text !== undefined && (typeof c.text !== 'string' || !c.text.trim() || c.text.length > MAX_NOTE_CHARS)) throw fail(400, `A note says what to change, in at most ${MAX_NOTE_CHARS} characters.`);
    if (c.image !== undefined && c.image !== null && typeof c.image !== 'string') throw fail(400, 'A note image must be a string path or URL.');
    if (c.images !== undefined && c.images !== null && !(Array.isArray(c.images) && c.images.length <= 12 && c.images.every(i => typeof i === 'string'))) throw fail(400, 'A note\'s images are a list of at most 12 string paths or URLs.');
    if (c.declined !== undefined && c.declined !== null && !(typeof c.declined?.at === 'number' && typeof c.declined.reason === 'string' && c.declined.reason.trim() && c.declined.reason.length <= MAX_NOTE_CHARS)) throw fail(400, `A declined note says why, in at most ${MAX_NOTE_CHARS} characters.`);
    if (c.reply !== undefined && !(typeof c.reply?.by === 'string' && c.reply.by.length <= 40 && typeof c.reply.at === 'number' && typeof c.reply.text === 'string' && c.reply.text.trim() && c.reply.text.length <= MAX_NOTE_CHARS
      && (c.reply.verdict === undefined || c.reply.verdict === 'accepted' || c.reply.verdict === 'reopened'))) throw fail(400, `A reply on a note is {by, at, text of at most ${MAX_NOTE_CHARS} characters, verdict?: "accepted" | "reopened"}.`);
  }
}

/** What is writing into the board's files, if anything: they may not be deleted or replaced under it. */
export async function boardBusy(name: string): Promise<string | undefined> {
  return [
    runningShotJob()?.board === name && 'A run is working on one of its shots',
    takeRenderStatus().job?.board === name && 'Its shots are rendering',
    voiceJobStatus().job?.board === name && 'Its voice-over is being spoken',
    variantsJobStatus().job?.board === name && 'Art directions are being written for it',
    animaticJobStatus(name).job && 'Its 2D animatic is being drawn',
    look2DJobStatus(name).job && 'It is being drawn in a look',
    (await visualReviewStatus(name)).job && 'Its 2D animatics are being reviewed',
    webglBusyUnder({ board: name }) && 'It is being rerendered with WebGL',
    assetJobStatus(name).job && 'Pictures are being found for its assets',
  ].find((b): b is string => typeof b === 'string');
}

/**
 *   GET   /api/storyboards               every storyboard in storyboards/
 *   GET   /api/storyboards/<name>        one storyboard
 *   PUT   /api/storyboards/<name>        import a (newer cut of a) storyboard; production state carries over
 *   PATCH /api/storyboards/<name>        {look?, voice?, shots?: {<scene id>: {...}}, narration?: {<scene id>: [...]}}
 *                                        change the look, the voice-over, a shot or a scene's narration;
 *                                        {themes: {<chapter id>: {brief, colours: [{hex, means}]} | null}} sets or
 *                                        removes a chapter's theme, which every run drawing its scenes is given
 *   DELETE /api/storyboards/<name>       delete it and everything made for it (not while anything runs on it)
 *   GET    /api/storyboards-series        every series (tools/series-store.ts): {id, title, boards: [names in order], plan?}
 *   POST   /api/storyboards-series        {title, boards?, plan?} a new series; boards named leave any other series
 *   PATCH  /api/storyboards-series/<id>   {title?, boards?, plan?} boards replaces the list and its order
 *   DELETE /api/storyboards-series/<id>   the series goes, its storyboards stay
 */
export const boardRoutes: Routes = async (req, res, url, query) => {
  if (url === '/api/storyboards' && req.method === 'GET') return reply(res, 200, await listStoryboards());
  if (url === '/api/storyboards-series') {
    if (req.method === 'GET') return reply(res, 200, await listSeries());
    if (req.method === 'POST') return reply(res, 200, await createSeries(JSON.parse(await readBody(req))));
  }
  const series = /^\/api\/storyboards-series\/([^/]+)$/.exec(url);
  if (series) {
    const id = decodeURIComponent(series[1]);
    if (req.method === 'PATCH') return reply(res, 200, await patchSeries(id, JSON.parse(await readBody(req)) as SeriesPatch));
    if (req.method === 'DELETE') { await deleteSeries(id); return reply(res, 200, { deleted: id }); }
  }
  const preview = /^\/api\/storyboards\/([^/]+)\/preview$/.exec(url);
  if (preview && req.method === 'GET') {
    const doc = await readStoryboard(decodeURIComponent(preview[1]));
    return reply(res, 200, thumbnailPreview(doc) ?? await motionPreview(doc) ?? previewOf(doc));
  }

  const board = /^\/api\/storyboards\/([^/]+)$/.exec(url);
  if (board) {
    const name = decodeURIComponent(board[1]);
    if (req.method === 'GET') return reply(res, 200, await readStoryboard(name));
    if (req.method === 'DELETE') {
      const busy = await boardBusy(name);
      if (busy) return reply(res, 409, { error: `${busy}. Stop that first, then delete it.` });
      const removed = await removeStoryboard(name);
      await leaveSeries(name);
      return reply(res, 200, { removed });
    }
    if (req.method === 'PUT') {
      const { doc, errors } = checkStoryboard(upgradeStoryboard(JSON.parse(await readBody(req))));
      if (!doc) return reply(res, 422, { error: errors.join(' ') });
      // A planned board's revision log records what the new cut changed.
      return reply(res, 200, await importCut(name, doc));
    }
    if (req.method === 'PATCH') {
      const patch = JSON.parse(await readBody(req)) as StoryboardPatch;
      const saved = await updateStoryboard(name, doc => {
        if (!doc) throw Object.assign(new Error(`No storyboard "${name}".`), { status: 404 });
        const unknown = [...Object.keys(patch.shots ?? {}), ...Object.keys(patch.narration ?? {})].filter(id => !doc.scenes.some(s => s.id === id));
        if (unknown.length) throw Object.assign(new Error(`No scene ${unknown.map(id => `"${id}"`).join(', ')} in "${name}".`), { status: 400 });
        if (patch.narration && doc.brief) throw Object.assign(new Error('A planned storyboard\'s narration is changed in Edit scene, where every change is kept in its revision log.'), { status: 409 });
        if (patch.notes) checkNotes(patch.notes, doc);
        if (patch.themes) for (const [id, t] of Object.entries(patch.themes)) {
          if (!doc.chapters.some(c => c.id === id)) throw Object.assign(new Error(`No chapter "${id}" in "${name}". Its chapters: ${doc.chapters.map(c => c.id).join(', ')}.`), { status: 400 });
          const bad = t === null ? null : themeProblem(t);
          if (bad) throw Object.assign(new Error(bad), { status: 400 });
        }
        if (patch.dubs !== undefined) {
          if (!patch.dubs || typeof patch.dubs !== 'object' || Array.isArray(patch.dubs)) throw Object.assign(new Error('dubs must be {<id>: {language?, voice?, lines?, pacing?} | null}.'), { status: 400 });
          // A translated line belongs to a sentence the board speaks.
          const clips = new Set(doc.scenes.flatMap(s => s.narration.filter(n => !isPause(n)).map(n => narrationClipId(s.id, n.id))));
          const stray = Object.values(patch.dubs).flatMap(d => Object.keys(d?.lines ?? {})).filter(id => !clips.has(id));
          if (stray.length) throw Object.assign(new Error(`No sentence ${stray.slice(0, 5).map(id => `"${id}"`).join(', ')} in "${name}".`), { status: 400 });
        }
        if (patch.frame !== undefined && patch.frame !== null) { const bad = frameProblem(patch.frame); if (bad) throw Object.assign(new Error(bad), { status: 400 }); }
        if (patch.fps !== undefined && patch.fps !== null) { const bad = fpsProblem(patch.fps); if (bad) throw Object.assign(new Error(bad), { status: 400 }); }
        if (patch.title !== undefined && (typeof patch.title !== 'string' || !patch.title.trim() || patch.title.trim().length > MAX_BOARD_TITLE))
          throw Object.assign(new Error(`A title is 1 to ${MAX_BOARD_TITLE} characters.`), { status: 400 });
        return mergeStoryboard(doc, { ...(patch.title !== undefined && { title: patch.title }), ...(patch.look && { look: patch.look }), ...(patch.voice && { voice: patch.voice }), ...(patch.shots && { shots: patch.shots }), ...(patch.narration && { narration: patch.narration }), ...(patch.notes && { notes: patch.notes }), ...(patch.themes && { themes: patch.themes }), ...(patch.dubs && { dubs: patch.dubs }), ...(patch.frame !== undefined && { frame: patch.frame }), ...(patch.fps !== undefined && { fps: patch.fps }) });
      });
      return reply(res, 200, saved.doc);
    }
  }
  return false;
};
