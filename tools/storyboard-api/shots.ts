// Building a scene as a shot in Blender, or the whole video as one Blender sequence: one run at a time.
import { BLOCKING_AT, MAX_BLOCKING_CHARS, MAX_KEY_FRAMES, MAX_SEQUENCE_FRAMES, MAX_SEQUENCE_FRAME_CHARS, type SequenceRequest, type ShotEngine, type ShotRequest } from '../../src/storyboard/api.ts';
import { openNotes, scenesIn } from '../../src/storyboard/types.ts';
import { takeRenderStatus } from '../blender-shot-render.ts';
import { startSequenceJob, startShotJob, cancelShotJob, shotJobStatus } from '../shot-job.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { readBody, reply, type Routes } from '../http.ts';
import { ENGINES, PICTURE, picture } from './common.ts';

const png = (dataUrl: string) => Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');

/**
 *   GET   /api/shots/status?since=N      the running shot build and its events after N, and the last result
 *   POST  /api/shots/build               ShotRequest: build or revise one scene's shot in Blender
 *   POST  /api/shots/sequence            SequenceRequest: build or revise the whole video as one Blender sequence
 *   POST  /api/shots/cancel              stop the running build
 */
export const shotRoutes: Routes = async (req, res, url, query) => {
  if (url === '/api/shots/status' && req.method === 'GET') {
    const since = Number(new URLSearchParams(query ?? '').get('since') ?? 0);
    return reply(res, 200, shotJobStatus(Number.isFinite(since) ? since : 0));
  }
  if (url === '/api/shots/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelShotJob() });

  if (url === '/api/shots/sequence' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as Partial<SequenceRequest>;
    if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
    if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
    if (typeof body.board !== 'string') return reply(res, 400, { error: 'Say which storyboard to build.' });
    const doc = await readStoryboard(body.board), ids = new Set(doc.scenes.map(s => s.id));
    // A render of the sequence opens the file again for every shot: changing it halfway would mix two versions.
    const render = takeRenderStatus().job;
    if (render?.sequence && render.board === doc.id) return reply(res, 409, { error: 'The whole video is rendering. Wait for it or cancel it first.' });
    const shots = body.shots ?? [];
    if (!Array.isArray(shots) || !shots.every(id => typeof id === 'string' && ids.has(id))) return reply(res, 400, { error: 'shots must be scene ids of this storyboard.' });
    const blocking = body.blocking ?? {};
    if (!blocking || typeof blocking !== 'object' || Array.isArray(blocking)) return reply(res, 400, { error: 'blocking must map scene ids to their animatic frames.' });
    for (const [id, b] of Object.entries(blocking)) {
      if (!ids.has(id)) return reply(res, 400, { error: `No scene "${id}" in "${doc.id}".` });
      if (!b || !Array.isArray(b.at) || b.at.length > MAX_SEQUENCE_FRAMES || !b.at.every(f => typeof f === 'number' && f >= 0 && f <= 1)
        || !Array.isArray(b.frames) || b.frames.length > b.at.length || !b.frames.every(f => typeof f === 'string' && PICTURE.test(f) && f.length <= MAX_SEQUENCE_FRAME_CHARS)) {
        return reply(res, 400, { error: `Send at most ${MAX_SEQUENCE_FRAMES} animatic frames per scene, as PNG or JPEG data URLs, each with its fraction of the scene.` });
      }
    }
    if (body.restyle !== undefined && !['surface', 'form', 'motion'].includes(body.restyle)) return reply(res, 400, { error: 'restyle is surface, form or motion.' });
    const stopped = typeof body.continues === 'number' ? doc.sequence?.runs?.find(r => r.at === body.continues) : undefined;
    if (body.continues !== undefined && !stopped) return reply(res, 404, { error: 'That run is not in the sequence\'s history.' });
    // The notes to address: the ones asked for, or the stopped run's that are still open.
    const asked = stopped ? stopped.notes ?? [] : body.notes ?? [];
    if (!Array.isArray(asked) || !asked.every(id => typeof id === 'string')) return reply(res, 400, { error: 'notes must be note ids.' });
    const notes = openNotes(doc).filter(n => asked.includes(n.id));
    if (!stopped && notes.length < asked.length) return reply(res, 409, { error: 'Some of those notes are gone or already addressed. Reload the page and try again.' });
    // A run given notes works on their shots too, unless it works on every shot.
    const picked = stopped ? stopped.shots ?? [] : shots;
    const focus = picked.length ? doc.scenes.flatMap((s, i) => picked.includes(s.id) || notes.some(n => scenesIn(doc, n.start, n.end).includes(i)) ? [s.id] : []) : [];
    return reply(res, 202, startSequenceJob({
      doc, engine: body.engine as ShotEngine, model: body.model,
      ...(typeof body.effort === 'string' && { effort: body.effort }),
      direction: typeof body.direction === 'string' ? body.direction.slice(0, 4000) : '',
      fresh: body.fresh === true,
      // A run that continues works on what the stopped one was asked to.
      focus, notes,
      ...(stopped && { continues: stopped.at, continuing: { direction: stopped.direction, error: stopped.error ?? '', steps: stopped.steps ?? [] } }),
      blocking: Object.fromEntries(Object.entries(blocking).map(([id, b]) => [id, b.frames.map((f, i) => ({ at: b.at[i], image: picture(f) }))])),
      ...(typeof body.vision === 'boolean' && { vision: body.vision }),
      ...(typeof body.numCtx === 'number' && { numCtx: body.numCtx }),
      ...(body.restyle && { restyle: body.restyle }),
    }));
  }
  if (url === '/api/shots/build' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as Partial<ShotRequest>;
    if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
    if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
    if (typeof body.board !== 'string' || typeof body.scene !== 'string') return reply(res, 400, { error: 'Say which storyboard scene to build.' });
    const doc = await readStoryboard(body.board);
    const index = doc.scenes.findIndex(s => s.id === body.scene);
    if (index < 0) return reply(res, 404, { error: `No scene "${body.scene}" in "${body.board}".` });
    const blocking = body.blocking ?? [];
    const at = body.blockingAt ?? BLOCKING_AT;
    if (!Array.isArray(at) || at.length > MAX_KEY_FRAMES || !at.every(f => typeof f === 'number' && f >= 0 && f <= 1)) {
      return reply(res, 400, { error: `blockingAt must be at most ${MAX_KEY_FRAMES} fractions of the scene.` });
    }
    if (!Array.isArray(blocking) || blocking.length > at.length || !blocking.every(b => typeof b === 'string' && b.startsWith('data:image/png;base64,') && b.length <= MAX_BLOCKING_CHARS)) {
      return reply(res, 400, { error: `Send at most ${at.length} blocking frames, as PNG data URLs.` });
    }
    const stopped = typeof body.continues === 'number' ? doc.scenes[index].shot?.runs?.find(r => r.at === body.continues) : undefined;
    if (body.continues !== undefined && !stopped) return reply(res, 404, { error: 'That run is not in this shot\'s history.' });
    return reply(res, 202, startShotJob({
      doc, index, engine: body.engine as ShotEngine, model: body.model,
      ...(typeof body.effort === 'string' && { effort: body.effort }),
      direction: typeof body.direction === 'string' ? body.direction.slice(0, 4000) : '',
      fresh: body.fresh === true,
      ...(stopped && { continues: stopped.at, continuing: { direction: stopped.direction, error: stopped.error ?? '', steps: stopped.steps ?? [] } }),
      blocking: blocking.map((b, i) => ({ at: at[i], image: png(b) })),
      ...(typeof body.vision === 'boolean' && { vision: body.vision }),
      ...(typeof body.numCtx === 'number' && { numCtx: body.numCtx }),
    }));
  }
  return false;
};
