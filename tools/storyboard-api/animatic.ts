// The 2D animatic: drawn, some of its scenes again, or restyled, and put back as it was before the last run.
import { MAX_ANIMATIC_FRAMES, MAX_SEQUENCE_FRAME_CHARS, type AnimaticRequest, type ShotEngine } from '../../src/storyboard/api.ts';
import { animaticJobStatus, cancelAnimaticJob, restoreAnimatic, startAnimaticJob } from '../animatic-job.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { readBody, reply, type Routes } from '../http.ts';
import { ENGINES, PICTURE } from './common.ts';

/**
 *   POST  /api/animatics/start           AnimaticRequest: draw a storyboard's 2D animatic, some of its scenes again, or redo its look
 *   GET   /api/animatics/<board>/status  the animatic being drawn, and the last result
 *   POST  /api/animatics/cancel          {board}
 *   POST  /api/animatics/restore         {board}: swap in the animatic as it was before the last run
 */
export const animaticRoutes: Routes = async (req, res, url, query) => {
  const animaticStatus = /^\/api\/animatics\/([^/]+)\/status$/.exec(url);
  if (animaticStatus && req.method === 'GET') return reply(res, 200, animaticJobStatus(decodeURIComponent(animaticStatus[1])));
  if (url === '/api/animatics/cancel' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as { board?: unknown };
    return reply(res, 200, { ok: typeof body.board === 'string' && cancelAnimaticJob(body.board) });
  }
  if (url === '/api/animatics/restore' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as { board?: unknown };
    if (typeof body.board !== 'string') return reply(res, 400, { error: 'Say which storyboard.' });
    return reply(res, 200, (await restoreAnimatic(body.board)).doc);
  }
  if (url === '/api/animatics/start' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as Partial<AnimaticRequest>;
    if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
    if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
    if (typeof body.board !== 'string') return reply(res, 400, { error: 'Say which storyboard.' });
    const doc = await readStoryboard(body.board), scenes = body.scenes ?? [];
    if (!Array.isArray(scenes) || !scenes.every(id => typeof id === 'string' && doc.scenes.some(s => s.id === id))) return reply(res, 400, { error: 'scenes must be scene ids of this storyboard.' });
    if (body.direction !== undefined && (typeof body.direction !== 'string' || body.direction.length > 4000)) return reply(res, 400, { error: 'Say what to change in at most 4000 characters.' });
    if (body.restyle !== undefined && body.restyle !== 'style' && body.restyle !== 'scenes') return reply(res, 400, { error: 'restyle must be "style" or "scenes".' });
    const blocking = body.blocking ?? {};
    if (!blocking || typeof blocking !== 'object' || Array.isArray(blocking) || !Object.entries(blocking).every(([id, b]) => doc.scenes.some(s => s.id === id)
      && !!b && Array.isArray(b.at) && b.at.length <= MAX_ANIMATIC_FRAMES && b.at.every(t => typeof t === 'number' && t >= 0)
      && Array.isArray(b.frames) && b.frames.length === b.at.length && b.frames.every(f => typeof f === 'string' && PICTURE.test(f) && f.length <= MAX_SEQUENCE_FRAME_CHARS))) {
      return reply(res, 400, { error: `blocking must map scene ids to at most ${MAX_ANIMATIC_FRAMES} frames each ({at: seconds, frames: PNG or JPEG data URLs}).` });
    }
    return reply(res, 202, startAnimaticJob({
      doc, engine: body.engine as ShotEngine, model: body.model,
      ...(typeof body.effort === 'string' && { effort: body.effort }),
      ...(body.direction?.trim() && { direction: body.direction }),
      ...(scenes.length && { scenes }),
      ...(body.restyle && { restyle: body.restyle }),
      ...(body.restyle && Object.keys(blocking).length && { blocking }),
    }));
  }
  return false;
};
