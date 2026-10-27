// Objects lifted out of a canvas look's scenes into the look library (tools/objects-job.ts), and copied back in.
import type { ShotEngine } from '../../src/storyboard/api.ts';
import { MAX_NOTE_CHARS } from '../../src/storyboard/types.ts';
import { during } from '../activity.ts';
import { storyboardPath } from '../storyboard-store.ts';
import type { CandidatePatch, ObjectsRequest, ReviseRequest } from '../../src/storyboard/canvas-objects.ts';
import { cancelObjectsJob, clearReview, keepObject, mergeCandidates, removeThings, startHelpersJob, objectsJobStatus, patchReview, putBackObject, readObjects, readReview, reviseObject, startAnalyzeJob, startExtractJob, syncObjects } from '../objects-job.ts';
import { readScan, runScan, saveTrace, traceCode } from '../objects/scan.ts';
import { changeMarks, checkMarks, readMarks } from '../objects/marks.ts';
import { startSuggestJob } from '../objects/suggest.ts';
import type { FnTrace } from '../../src/storyboard/object-scan.ts';
import { readBody, reply, type Routes } from '../http.ts';
import { ENGINES } from './common.ts';

export const objectRoutes: Routes = async (req, res, url, query) => {
  const objs = /^\/api\/storyboards\/([^/]+)\/objects\/(scan|scan-code|scan-trace|marks|suggest|analyze|extract|review|status|cancel|library|sync|revise|keep|put-back|things-remove|things-write)$/.exec(url);
  if (objs) {
    const name = decodeURIComponent(objs[1]), what = objs[2];
    storyboardPath(name);
    if (what === 'status' && req.method === 'GET') return reply(res, 200, objectsJobStatus(name));
    if (what === 'library' && req.method === 'GET') {
      const look = new URLSearchParams(query ?? '').get('look') ?? '';
      return reply(res, 200, await readObjects(look));
    }
    // The scan: the look's code parsed for what it draws, no model (tools/objects/scan.ts).
    if (what === 'scan' && req.method === 'GET') return reply(res, 200, { scan: await readScan(name, new URLSearchParams(query ?? '').get('look') ?? '') });
    if (what === 'marks' && req.method === 'GET') return reply(res, 200, await readMarks(name, new URLSearchParams(query ?? '').get('look') ?? ''));
    if (what === 'scan-code' && req.method === 'GET') {
      const q = new URLSearchParams(query ?? '');
      return reply(res, 200, await traceCode(name, q.get('look') ?? '', q.get('scene') ?? ''));
    }
    if (what === 'review' && req.method === 'GET') return reply(res, 200, { review: await readReview(name, new URLSearchParams(query ?? '').get('look') ?? '') });
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    if (what === 'cancel') return reply(res, 200, { ok: cancelObjectsJob(name) });
    const body = JSON.parse((await readBody(req)) || '{}') as Partial<ObjectsRequest> & { names?: unknown; candidates?: unknown; clear?: unknown };
    if (what === 'scan') return reply(res, 200, { scan: await runScan(name, typeof body.look === 'string' ? body.look : undefined) });
    if ((what === 'marks' || what === 'suggest') && typeof body.look !== 'string') return reply(res, 400, { error: 'Say which look.' });
    // The creator's marks, sent whole: checked, and kept as they are.
    if (what === 'marks' && typeof body.look === 'string') {
      const { marks, error } = checkMarks((body as { marks?: unknown }).marks);
      if (!marks) return reply(res, 400, { error });
      return reply(res, 200, await changeMarks(name, body.look, () => marks));
    }
    if (what === 'suggest' && typeof body.look === 'string') {
      if (!ENGINES.includes(body.engine as ShotEngine) || typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose an engine and a model.' });
      return reply(res, 200, await startSuggestJob(name, { look: body.look, engine: body.engine as ShotEngine, model: body.model, ...(typeof body.effort === 'string' && { effort: body.effort }) }));
    }
    if (what === 'scan-trace') {
      const t = body as { scene?: unknown; at?: unknown; style?: unknown; fns?: unknown; error?: unknown };
      if (typeof body.look !== 'string' || typeof t.scene !== 'string' || typeof t.at !== 'number' || typeof t.style !== 'string' || !t.fns || typeof t.fns !== 'object') return reply(res, 400, { error: 'A trace is {look, scene, at, style, fns}.' });
      await saveTrace(name, body.look, t.scene, { at: t.at, style: t.style, fns: t.fns as Record<string, FnTrace>, ...(typeof t.error === 'string' && { error: t.error.slice(0, 500) }) });
      return reply(res, 200, { ok: true });
    }
    if (typeof body.look !== 'string') return reply(res, 400, { error: 'Say which look.' });
    // The look's things: a helper deleted, or written from its depiction.
    const things = (body as { things?: unknown }).things;
    if (what === 'things-remove' || what === 'things-write') {
      if (!Array.isArray(things) || !things.length || !things.every(x => typeof x === 'string')) return reply(res, 400, { error: 'things is a list of entity ids.' });
      if (what === 'things-remove') return reply(res, 200, await removeThings(name, body.look, things as string[]));
      if (!ENGINES.includes(body.engine as ShotEngine) || typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose an engine and a model.' });
      const st = (body as { state?: { name?: unknown; means?: unknown } }).state;
      if (st !== undefined && !(st && typeof st.name === 'string' && typeof st.means === 'string')) return reply(res, 400, { error: 'state is {name, means}.' });
      return reply(res, 200, await startHelpersJob(name, { look: body.look, things: things as string[], again: (body as { again?: unknown }).again === true, ...(st && { state: { name: st.name as string, means: st.means as string } }), engine: body.engine as ShotEngine, model: body.model, ...(typeof body.effort === 'string' && { effort: body.effort }) }));
    }
    // The creator's review of the candidates, and the page's measure of where each draws.
    if (what === 'review') {
      if (body.clear === true) { await clearReview(name, body.look); return reply(res, 200, { review: null }); }
      const merge = (body as { merge?: { into?: unknown; from?: unknown } }).merge;
      if (merge) {
        if (typeof merge.into !== 'string' || !Array.isArray(merge.from) || !merge.from.every(x => typeof x === 'string')) return reply(res, 400, { error: 'merge is {into, from: [candidate ids]}.' });
        return reply(res, 200, { review: await mergeCandidates(name, body.look, merge.into, merge.from as string[]) });
      }
      if (!Array.isArray(body.candidates) || body.candidates.length > 200 || !body.candidates.every(c => c && typeof c === 'object' && typeof (c as CandidatePatch).id === 'string')) return reply(res, 400, { error: 'candidates is a list of changes, each with an id.' });
      return reply(res, 200, { review: await patchReview(name, body.look, body.candidates as CandidatePatch[]) });
    }
    if (what === 'sync') return reply(res, 200, await syncObjects(name, body.look, Array.isArray(body.names) ? body.names.map(String) : undefined));
    const o = body as Partial<ReviseRequest> & { code?: unknown };
    if (what === 'keep' || what === 'put-back' || what === 'revise') {
      if (typeof o.name !== 'string' || !o.name) return reply(res, 400, { error: 'Say which object.' });
      if (what === 'put-back') return reply(res, 200, await putBackObject(name, body.look, o.name));
      if (what === 'keep') {
        if (typeof o.code !== 'string') return reply(res, 400, { error: 'Send the code to keep.' });
        return reply(res, 200, await keepObject(name, body.look, { name: o.name, code: o.code, note: typeof o.note === 'string' ? o.note.slice(0, MAX_NOTE_CHARS) : '' }));
      }
      if (typeof o.note !== 'string' || !o.note.trim() || o.note.length > MAX_NOTE_CHARS) return reply(res, 400, { error: `Say what to change, in at most ${MAX_NOTE_CHARS} characters.` });
      if (!ENGINES.includes(o.engine as ShotEngine) || typeof o.model !== 'string' || !o.model) return reply(res, 400, { error: 'Choose an engine and a model.' });
      const picture = typeof o.picture === 'string' && o.picture.length <= 4_000_000 ? o.picture : undefined;
      return reply(res, 200, await during(name, `Revising the object ${o.name}`, () => reviseObject(name, { look: body.look!, name: o.name!, note: o.note!, engine: o.engine as ShotEngine, model: o.model!, ...(typeof o.effort === 'string' && { effort: o.effort }), ...(picture && { picture }) })));
    }
    if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
    if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
    const effort = typeof body.effort === 'string' ? { effort: body.effort } : {};
    if (what === 'extract') return reply(res, 200, await startExtractJob(name, { look: body.look, engine: body.engine as ShotEngine, model: body.model, ...effort }));
    if (!Array.isArray(body.scenes) || !body.scenes.every(x => typeof x === 'string')) return reply(res, 400, { error: 'scenes is a list of scene ids.' });
    return reply(res, 200, await startAnalyzeJob(name, { look: body.look, scenes: body.scenes, engine: body.engine as ShotEngine, model: body.model, ...effort, ...(body.from === 'style' && { from: 'style' as const }) }));
  }
  return false;
};
