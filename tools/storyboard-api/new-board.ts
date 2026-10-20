// Planning a new storyboard: the run that writes it from a brief, the audience profiles and example briefs, points and
// hooks suggested for the brief, and a presentation attached to plan from.
import type { BoardJobRequest, BriefSuggestRequest, HookSuggestRequest, ShotEngine } from '../../src/storyboard/api.ts';
import { BOARD_MINUTES } from '../../src/storyboard/generate.ts';
import { boardJobStatus, cancelBoardJob, startBoardJob } from '../storyboard-job.ts';
import { MAX_LOOK_PICKS, briefErrors, type LookPick } from '../../src/storyboard/types.ts';
import { listBriefs, listProfiles, saveProfile } from '../learning.ts';
import { hookErrors, suggestBrief, suggestErrors, suggestHooks } from '../brief-suggest.ts';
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
 *   GET   /api/storyboards-new/profiles  the audience profiles; POST {name, knows, newTo, notes?} saves one
 *   GET   /api/storyboards-new/briefs    the example briefs the form can start from
 *   POST  /api/storyboards-new/suggest   BriefSuggestRequest: new points for the brief from what the video explains
 *   POST  /api/storyboards-new/hooks     HookSuggestRequest: three or four ways to open the video, each a different kind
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
    if (brief?.buildsOn?.length) {
      const boards = new Set((await listStoryboards()).map(b => b.name));
      if (!brief.buildsOn.every(id => boards.has(id))) return reply(res, 400, { error: 'Some of the earlier videos it builds on are gone. Pick them again.' });
    }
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
      ...(typeof body.look === 'string' && body.look.trim() && { look: body.look.slice(0, 4000) }),
      ...((body.target === 'canvas' || body.target === 'blender') && { target: body.target }),
      ...(typeof body.effort === 'string' && { effort: body.effort }),
    }));
  }
  if (url === '/api/storyboards-new/profiles' && req.method === 'GET') return reply(res, 200, await listProfiles());
  if (url === '/api/storyboards-new/profiles' && req.method === 'POST') return reply(res, 200, await saveProfile(JSON.parse(await readBody(req))));
  if (url === '/api/storyboards-new/briefs' && req.method === 'GET') return reply(res, 200, await listBriefs());
  if (url === '/api/storyboards-new/suggest' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as BriefSuggestRequest, wrong = suggestErrors(body);
    if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
    return reply(res, 200, await suggestBrief(body));
  }
  if (url === '/api/storyboards-new/hooks' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as HookSuggestRequest, wrong = hookErrors(body);
    if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
    return reply(res, 200, await suggestHooks(body));
  }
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
