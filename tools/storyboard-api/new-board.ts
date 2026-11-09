// Planning a new storyboard: the run that writes it from a brief, the approaches it can be shown in, the example
// briefs, and a presentation attached to plan from.
import type { BoardJobRequest, ShotEngine } from '../../src/storyboard/api.ts';
import { BOARD_MINUTES } from '../../src/storyboard/generate.ts';
import { boardJobStatus, cancelBoardJob, startBoardJob } from '../storyboard-job.ts';
import { MAX_LOOK_PICKS, MAX_PLAN_REFS, briefErrors, frameProblem, type LookPick } from '../../src/storyboard/types.ts';
import { listBriefs } from '../learning.ts';
import { BASE_APPROACHES, listApproaches, readApproach, saveApproach, writeApproachDraft, type Approach, type ApproachDraftRequest } from '../approaches.ts';
import { listLooks3d } from '../motion/looks3d.ts';
import { listLibraryLooks } from '../look-library-store.ts';
import { listStoryboards } from '../storyboard-store.ts';
import { parsePptx } from '../pptx.ts';
import { draftSources, scaleDraftSource } from '../board-sources.ts';
import { readBinaryBody, readBody, reply, type Routes } from '../http.ts';
import { ENGINES } from './common.ts';

/**
 *   POST  /api/storyboards-new/start     BoardJobRequest: plan a new storyboard from a brief
 *   GET   /api/storyboards-new/status    the storyboard being written, and the last result
 *   POST  /api/storyboards-new/cancel
 *   GET   /api/storyboards-new/briefs    the example briefs the form can start from
 *   GET   /api/storyboards-new/approaches       the approaches a video can be shown in (library/approaches), and the
 *                                               3D world looks it can be made in
 *   GET   /api/storyboards-new/approaches/<id>  one approach whole · PUT {name, description, medium, body}: saved
 *   POST  /api/storyboards-new/approaches/draft ApproachDraftRequest {name, description, references?, medium?,
 *                                               engine?, model?, effort?}: a model's draft to edit, not saved
 */
export const newBoardRoutes: Routes = async (req, res, url, query) => {
  if (url === '/api/storyboards-new/status' && req.method === 'GET') return reply(res, 200, boardJobStatus());
  if (url === '/api/storyboards-new/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelBoardJob() });
  if (url === '/api/storyboards-new/start' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as Partial<BoardJobRequest>;
    // A brief says what the video is about itself; a bare prompt has to be a sentence or two.
    const brief = body.brief, wrong = brief === undefined ? [] : briefErrors(brief);
    if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
    const prompt = brief?.topic ?? body.prompt;
    if (typeof prompt !== 'string' || prompt.trim().length < 8) return reply(res, 400, { error: 'Say what the video is about, in a sentence or two.' });
    if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
    if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
    const minutes = Number(brief?.minutes ?? body.minutes);
    if (!(BOARD_MINUTES as readonly number[]).includes(minutes)) return reply(res, 400, { error: `Length must be one of ${BOARD_MINUTES.join(', ')} minutes.` });
    // How it is shown: an approach of the library, and the 3D world its 3D scenes are made in.
    const approach = await readApproach(typeof body.approach === 'string' && body.approach ? body.approach : undefined).catch(() => null);
    if (!approach) return reply(res, 400, { error: 'The approach picked is no longer in the library. Pick it again.' });
    if (!(BASE_APPROACHES as readonly string[]).includes(approach.id)) return reply(res, 400, { error: 'A new video is 2D, 2D and 3D, or 3D: pick one of those. Its style is the look you pick.' });
    const worlds = await listLooks3d(), world = typeof body.world === 'string' && body.world ? body.world : undefined;
    if (world && !worlds.some(w => w.id === world)) return reply(res, 400, { error: 'The 3D world picked is no longer in the library. Pick it again.' });
    if (approach.medium !== '2d' && !world) return reply(res, 400, { error: `"${approach.name}" makes 3D worlds: pick the 3D look they are made in.` });
    // The frame it is made in (16:9 unless another is picked)
    const frame = body.frame === undefined || body.frame === null ? undefined : body.frame as [number, number], badFrame = frame && frameProblem(frame);
    if (badFrame) return reply(res, 400, { error: badFrame });
    if (brief?.buildsOn?.length) {
      const boards = new Set((await listStoryboards()).map(b => b.name));
      if (!brief.buildsOn.every(id => boards.has(id))) return reply(res, 400, { error: 'Some of the earlier videos it builds on are gone. Pick them again.' });
    }
    // Reference pictures: uploaded ones (refs/…), each with an optional note of what it shows.
    const refs = body.refs ?? [];
    if (!Array.isArray(refs) || refs.length > MAX_PLAN_REFS || !refs.every(r => r && typeof r.src === 'string' && /^refs\/[\w.-]+\.(?:png|jpe?g|webp)$/i.test(r.src) && (r.note === undefined || typeof r.note === 'string')))
      return reply(res, 400, { error: `Attach at most ${MAX_PLAN_REFS} reference pictures (PNG, JPEG or WebP).` });
    const planRefs = refs.map(r => ({ src: r.src, ...(r.note?.trim() && { note: r.note.trim().slice(0, 300) }) }));
    // The look to try it in first: one library look that still exists, kept with its name.
    const asked = body.looks ?? [];
    if (!Array.isArray(asked) || asked.length > MAX_LOOK_PICKS || !asked.every(l => l && typeof l.look === 'string' && typeof l.version === 'string')
      || new Set(asked.map(l => l.look)).size !== asked.length) return reply(res, 400, { error: 'Pick one look from the library. To use more than one, mix them into a new look in the Looks library.' });
    const library = asked.length ? await listLibraryLooks() : [];
    const lookPicks: LookPick[] = asked.flatMap(l => { const found = library.find(x => x.id === l.look); return found ? [{ look: found.id, version: l.version, name: found.name }] : []; });
    if (lookPicks.length < asked.length) return reply(res, 400, { error: 'The look picked is no longer in the library. Pick it again.' });
    return reply(res, 202, startBoardJob({
      prompt: prompt.slice(0, 8000), minutes, engine: body.engine as ShotEngine, model: body.model,
      ...(brief && { brief: { ...brief, minutes } }),
      ...(body.presentation && { presentation: body.presentation }),
      ...(lookPicks.length && { lookPicks }),
      ...(planRefs.length && { refs: planRefs }),
      approach: approach.id, ...(world && approach.medium !== '2d' && { world }), ...(frame && { frame }),
      ...(typeof body.look === 'string' && body.look.trim() && { look: body.look.slice(0, 4000) }),
      ...((body.target === 'canvas' || body.target === 'blender') && { target: body.target }),
      ...(typeof body.effort === 'string' && { effort: body.effort }),
    }));
  }
  if (url === '/api/storyboards-new/briefs' && req.method === 'GET') return reply(res, 200, await listBriefs());
  if (url === '/api/storyboards-new/approaches' && req.method === 'GET') return reply(res, 200, { approaches: await listApproaches(), worlds: await listLooks3d() });
  if (url === '/api/storyboards-new/approaches/draft' && req.method === 'POST') return reply(res, 200, await writeApproachDraft(JSON.parse(await readBody(req)) as ApproachDraftRequest));
  const ap = /^\/api\/storyboards-new\/approaches\/([a-z0-9-]+)$/.exec(url);
  if (ap && req.method === 'GET') return reply(res, 200, await readApproach(ap[1]));
  if (ap && req.method === 'PUT') return reply(res, 200, await saveApproach({ ...(JSON.parse(await readBody(req)) as Partial<Approach>), id: ap[1] }));
  if (url.startsWith('/api/storyboards-new/presentation/picture') && req.method === 'POST') {
    // The page's scaled copy of a picture of the deck just attached, in place of the original.
    const src = new URL(req.url ?? '', 'http://127.0.0.1').searchParams.get('src') ?? '';
    return reply(res, 200, { path: await scaleDraftSource(src, await readBinaryBody(req, 20_000_000)) });
  }
  if (url === '/api/storyboards-new/presentation' && req.method === 'POST') {
    try {
      const contentType = req.headers['content-type'] ?? '';
      let buffer: Buffer;
      let filename = 'presentation.pptx';

      if (contentType.includes('application/json')) {
        const body = JSON.parse(await readBody(req, 350_000_000)) as { filename?: string; data?: string };
        if (!body.data || typeof body.data !== 'string') return reply(res, 400, { error: 'Send presentation file data as base64 or upload as binary stream.' });
        const raw = body.data.replace(/^data:[^;]+;base64,/, '');
        buffer = Buffer.from(raw, 'base64');
        if (body.filename) filename = body.filename;
      } else {
        // Direct binary upload: fast, streamable, zero base64 memory overhead
        const urlParams = new URL(req.url ?? '', 'http://127.0.0.1').searchParams;
        filename = decodeURIComponent((req.headers['x-filename'] as string) || urlParams.get('filename') || 'presentation.pptx');
        buffer = await readBinaryBody(req, 350_000_000);
      }

      if (!buffer.length) return reply(res, 400, { error: 'Empty presentation file.' });
      const presentation = await parsePptx(buffer, filename, await draftSources(buffer));
      return reply(res, 200, { ok: true, presentation });
    } catch (err) {
      return reply(res, 400, { error: (err as Error).message });
    }
  }
  return false;
};
