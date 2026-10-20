// Testing the art direction as Blender stills, and writing other art directions to try.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { VARIANT_COUNTS, MAX_ASK_CHARS, MAX_VARIANT_REFS } from '../../src/storyboard/look-variants.ts';
import { LOOK_PRESETS, MAX_SEQUENCE_FRAME_CHARS, type LookTestRequest, type VariantsJobRequest, type ShotEngine } from '../../src/storyboard/api.ts';
import { LOOK_ID, MAX_LOOK_MOMENTS, durationOf, mergeStoryboard, sameMoments, type LookRender, type LookVariant } from '../../src/storyboard/types.ts';
import { exportKit, lookFile, lookStillsDir, removeLookTest } from '../look-test.ts';
import { serveFile } from '../serve-file.ts';
import { cancelVariantsJob, startVariantsJob, variantsJobStatus } from '../look-variants-job.ts';
import { runningShotJob, startLookBatch, startLookJob, type LookJobInput } from '../shot-job.ts';
import { readStoryboard, updateStoryboard } from '../storyboard-store.ts';
import { readBody, reply, type Routes } from '../http.ts';
import { ENGINES, PICTURE, picture } from './common.ts';

/** An uploaded reference picture, as /api/assets/reference names it. */
const REF_PATH = /^refs\/[a-z0-9_-]+\.(png|jpe?g|webp)$/;

/**
 *   POST  /api/looks/test                LookTestRequest: test the art direction as stills (followed like a build)
 *   GET   /api/looks/<board>/<test>/<NNNN>.jpg   a look test's still
 *   POST  /api/looks/delete              {board, test}: remove a look test and its files
 *   POST  /api/looks/apply               {board, test}: make a test's look the one every run reads, with its kit
 *   POST  /api/looks/variants/start      VariantsJobRequest: write art directions to try
 *   GET   /api/looks/variants/status     the art directions being written, and the last result
 *   POST  /api/looks/variants/cancel
 *   POST  /api/looks/variants/delete     {board, variant}: forget a written art direction
 */
export const lookTestRoutes: Routes = async (req, res, url, query) => {
  const still = /^\/api\/looks\/([^/]+)\/([^/]+)\/(\d{4}\.jpg)$/.exec(url);
  if (still && (req.method === 'GET' || req.method === 'HEAD')) {
    const full = path.join(lookStillsDir(decodeURIComponent(still[1]), still[2]), still[3]);
    if (!existsSync(full)) return reply(res, 404, { error: 'No such still.' });
    await serveFile(req, res, full, 'image/jpeg');
    return true;
  }
  if (url === '/api/looks/delete' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as { board?: unknown; test?: unknown };
    if (typeof body.board !== 'string' || typeof body.test !== 'string' || !LOOK_ID.test(body.test)) return reply(res, 400, { error: 'Say which look test.' });
    const job = runningShotJob();
    if (job?.look && job.name === body.test) return reply(res, 409, { error: 'That look test is still running. Stop it first.' });
    const test = body.test;
    const saved = await updateStoryboard(body.board, doc => {
      if (!doc) throw Object.assign(new Error(`No storyboard "${body.board}".`), { status: 404 });
      return { ...doc, lookTests: (doc.lookTests ?? []).filter(t => t.id !== test) };
    });
    await removeLookTest(body.board, test);
    return reply(res, 200, saved.doc);
  }
  if (url === '/api/looks/variants/status' && req.method === 'GET') return reply(res, 200, variantsJobStatus());
  if (url === '/api/looks/variants/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelVariantsJob() });
  if (url === '/api/looks/variants/start' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as Partial<VariantsJobRequest>;
    if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
    if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
    if (typeof body.board !== 'string') return reply(res, 400, { error: 'Say which storyboard.' });
    const read = body.read === true;
    if (!read && !(VARIANT_COUNTS as readonly number[]).includes(body.count as number)) return reply(res, 400, { error: `Ask for ${VARIANT_COUNTS.join(', ')} art directions.` });
    if (body.ask !== undefined && (typeof body.ask !== 'string' || body.ask.length > MAX_ASK_CHARS)) return reply(res, 400, { error: `Say what to explore in at most ${MAX_ASK_CHARS} characters.` });
    const given = body.refs ?? [];
    if (!Array.isArray(given) || given.length > MAX_VARIANT_REFS || !given.every(r => typeof r === 'string' && REF_PATH.test(r))) {
      return reply(res, 400, { error: `Give at most ${MAX_VARIANT_REFS} pictures, each an uploaded reference (refs/…).` });
    }
    return reply(res, 202, startVariantsJob({
      doc: await readStoryboard(body.board), engine: body.engine as ShotEngine, model: body.model, count: read ? 1 : body.count as number, ...(read && { read }),
      ...(body.ask?.trim() && { ask: body.ask.trim() }), ...(given.length && { refs: given }), ...(typeof body.effort === 'string' && { effort: body.effort }),
    }));
  }
  if (url === '/api/looks/variants/delete' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as { board?: unknown; variant?: unknown };
    if (typeof body.board !== 'string' || typeof body.variant !== 'string') return reply(res, 400, { error: 'Say which art direction.' });
    const variant = body.variant;
    const saved = await updateStoryboard(body.board, doc => {
      if (!doc) throw Object.assign(new Error(`No storyboard "${body.board}".`), { status: 404 });
      return { ...doc, lookVariants: (doc.lookVariants ?? []).filter(v => v.id !== variant) };
    });
    return reply(res, 200, saved.doc);
  }
  if (url === '/api/looks/test' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as Partial<LookTestRequest>;
    if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
    if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
    if (typeof body.board !== 'string') return reply(res, 400, { error: 'Say which storyboard.' });
    const doc = await readStoryboard(body.board);
    if (typeof body.notes !== 'string' || body.notes.length > 8000) return reply(res, 400, { error: 'The art direction is text of at most 8000 characters.' });
    const moments = body.moments;
    if (!Array.isArray(moments) || !moments.length || moments.length > MAX_LOOK_MOMENTS || !moments.every(m => {
      const scene = m && typeof m.scene === 'string' ? doc.scenes.find(s => s.id === m.scene) : undefined;
      return scene && typeof m.t === 'number' && m.t >= 0 && m.t <= durationOf(scene);
    })) return reply(res, 400, { error: `Pick 1 to ${MAX_LOOK_MOMENTS} moments, each a scene of this storyboard and seconds into it.` });
    if (typeof body.render !== 'string' || !Object.hasOwn(LOOK_PRESETS, body.render)) return reply(res, 400, { error: 'Render the stills with eevee or cycles.' });
    const frames = body.frames ?? [];
    if (!Array.isArray(frames) || frames.length > moments.length || !frames.every(f => typeof f === 'string' && PICTURE.test(f) && f.length <= MAX_SEQUENCE_FRAME_CHARS)) {
      return reply(res, 400, { error: 'Send at most one animatic frame per moment, as PNG or JPEG data URLs.' });
    }
    // Restyling needs the earlier test's file, made for the very same moments.
    const from = body.from !== undefined ? doc.lookTests?.find(t => t.id === body.from) : undefined;
    if (body.from !== undefined && (!from || !existsSync(lookFile(doc.id, from.id)))) return reply(res, 404, { error: 'That look test is gone, or has no file to restyle.' });
    if (from && !sameMoments(from.moments, moments)) return reply(res, 400, { error: 'Only a test of the same moments can be restyled. Build the stills again instead.' });
    // Generated art directions are tested by their own text, as saved; several run one after another.
    const asked = body.variants ?? [];
    if (!Array.isArray(asked) || asked.length > MAX_LOOK_MOMENTS || !asked.every(id => typeof id === 'string')) return reply(res, 400, { error: `variants must be at most ${MAX_LOOK_MOMENTS} art direction ids.` });
    const variants = asked.map(id => doc.lookVariants?.find(v => v.id === id));
    if (variants.some(v => !v)) return reply(res, 404, { error: 'Some of those art directions are gone. Reload the page.' });
    const base: Omit<LookJobInput, 'id' | 'notes'> = {
      doc, engine: body.engine as ShotEngine, model: body.model, moments: moments.map(m => ({ scene: m.scene, t: Math.round(m.t * 100) / 100 })),
      render: body.render as LookRender, frames: frames.map(picture), ...(from && { from }), ...(body.review === false && { review: false }),
      ...(typeof body.effort === 'string' && { effort: body.effort }),
      ...(typeof body.vision === 'boolean' && { vision: body.vision }),
      ...(typeof body.numCtx === 'number' && { numCtx: body.numCtx }),
    };
    const newId = (k: number) => `${Date.now().toString(36)}${k}${Math.random().toString(36).slice(2, 6)}`;
    // A variant written from pictures of its own is tested with them beside the look references.
    const own = (v?: LookVariant) => v?.refs?.length ? { refs: v.refs } : {};
    // A variant is tested with its own parts; the field with the look's, as long as it has them.
    const spec = (v?: LookVariant) => v ? v.spec && { spec: v.spec } : doc.look?.spec && { spec: doc.look.spec };
    if (variants.length > 1) return reply(res, 202, startLookBatch(variants.map((v, k) => ({ ...base, id: newId(k), notes: v!.notes, variant: v!.id, ...own(v), ...spec(v) }))));
    return reply(res, 202, startLookJob({ ...base, id: newId(0), notes: variants[0]?.notes ?? body.notes, ...(variants[0] && { variant: variants[0].id }), ...own(variants[0]), ...spec(variants[0]) }));
  }
  if (url === '/api/looks/apply' && req.method === 'POST') {
    const body = JSON.parse(await readBody(req)) as { board?: unknown; test?: unknown };
    if (typeof body.board !== 'string' || typeof body.test !== 'string' || !LOOK_ID.test(body.test)) return reply(res, 400, { error: 'Say which look test.' });
    const doc = await readStoryboard(body.board), test = doc.lookTests?.find(t => t.id === body.test);
    if (!test) return reply(res, 404, { error: 'That look test is gone. Reload the page.' });
    const job = runningShotJob();
    if (job?.look && job.name === test.id) return reply(res, 409, { error: 'That look test is still running.' });
    // A test from before kits were written gets one now, from its file.
    const kit = test.kit ?? (test.stills && existsSync(lookFile(doc.id, test.id)) ? await exportKit(doc.id, test.id) : undefined);
    const id = test.id;
    const saved = await updateStoryboard(body.board, board => {
      if (!board) throw Object.assign(new Error(`No storyboard "${body.board}".`), { status: 404 });
      return {
        ...mergeStoryboard(board, { look: { notes: test.notes, spec: test.spec ?? board.look?.spec ?? null, kit: kit ? { test: id, at: Date.now() } : null } }),
        lookTests: (board.lookTests ?? []).map(t => t.id === id && kit && !t.kit ? { ...t, kit } : t),
      };
    });
    return reply(res, 200, saved.doc);
  }
  return false;
};
