// The sketch as stills, drawn by a local image model, and the versions of them kept.
import { existsSync } from 'node:fs';
import type { ShotEngine } from '../../src/storyboard/api.ts';
import type { SceneStills } from '../../src/storyboard/types.ts';
import { shownVersion, stillsCount } from '../../src/storyboard/stills-versions.ts';
import { cancelStillsJob, pickStill, removeStillsVersion, renameStillsVersion, saveGuide, saveStillsVersion, setSceneStills, startStillsJob, stillFile, stillsJobStatus, useStillsVersion } from '../stills-job.ts';
import { serveFile } from '../serve-file.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { readBinaryBody, readBody, reply, type Routes } from '../http.ts';
import { ENGINES } from './common.ts';

/**
 *   POST  /api/storyboards/<name>/stills     StillsRequest: draw the sketch as stills in its look with a local image model
 *   GET   /api/storyboards/<name>/stills/status, POST …/stills/cancel, GET …/stills/file/<file>.png
 *   POST  …/stills/versions/save {name?}: save the stills shown now as a version, with copies of their pictures
 *   POST  …/stills/versions/use {version}: show a version's stills again (those shown before are saved first unless saved)
 *   POST  …/stills/versions/rename {version, name} · …/stills/versions/remove {version}: rename or delete a version
 *   POST  …/stills/place  {scene, stills: SceneStills | null}: show pictures already in the board's stills folder as a scene's
 *                         stills (null: none), with the code they were drawn from (code: its file there); answers
 *                         {doc, was}, what the scene had, to put back
 */
export const stillsRoutes: Routes = async (req, res, url, query) => {
  const stills = /^\/api\/storyboards\/([^/]+)\/stills(?:\/(status|cancel|guide|pick|place|versions\/save|versions\/use|versions\/rename|versions\/remove|file\/([^/]+)))?$/.exec(url);
  if (stills) {
    const name = decodeURIComponent(stills[1]), what = stills[2] ?? '';
    if (stills[3] && (req.method === 'GET' || req.method === 'HEAD')) {
      const full = await stillFile(name, decodeURIComponent(stills[3]));
      if (!existsSync(full)) return reply(res, 404, { error: 'No such still.' });
      // An image model's stills are PNGs; the chat's are JPEGs, or the asset it showed.
      await serveFile(req, res, full, /\.jpe?g$/.test(full) ? 'image/jpeg' : full.endsWith('.webp') ? 'image/webp' : 'image/png');
      return true;
    }
    if (what === 'status' && req.method === 'GET') return reply(res, 200, stillsJobStatus(name));
    if (what === 'guide' && req.method === 'POST') {
      const file = new URLSearchParams(query ?? '').get('name') ?? '';
      await saveGuide(name, file, await readBinaryBody(req, 8 * 1024 * 1024));
      return reply(res, 200, { ok: true });
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    if (what === 'cancel') return reply(res, 200, { ok: cancelStillsJob(name) });
    const body = JSON.parse(await readBody(req)) as Record<string, unknown>, doc = await readStoryboard(name), scenes = body.scenes ?? [];
    if (what.startsWith('versions/')) {
      const id = typeof body.version === 'string' ? body.version : '';
      if (what === 'versions/save') return reply(res, 200, await saveStillsVersion(name, typeof body.name === 'string' ? body.name : undefined));
      if (!id) return reply(res, 400, { error: 'Say which version.' });
      if (what === 'versions/use') return reply(res, 200, await useStillsVersion(name, id));
      if (what === 'versions/rename') return reply(res, 200, await renameStillsVersion(name, id, typeof body.name === 'string' ? body.name : ''));
      return reply(res, 200, await removeStillsVersion(name, id));
    }
    if (what === 'place') {
      const st = body.stills as SceneStills | null | undefined;
      const ok = st === null || (!!st && typeof st.hash === 'string' && typeof st.at === 'number' && typeof st.model === 'string' && Array.isArray(st.frames) && st.frames.length > 0
        && st.frames.every(f => typeof f?.t === 'number' && typeof f.file === 'string' && typeof f.prompt === 'string') && (st.code === undefined || typeof st.code === 'string'));
      if (typeof body.scene !== 'string' || !ok) return reply(res, 400, { error: 'A place is {scene, stills: {frames: [{t, file, prompt}], hash, at, model, code?} | null}.' });
      return reply(res, 200, await setSceneStills(name, body.scene, st ?? null));
    }
    if (what === 'pick') {
      if (typeof body.scene !== 'string' || !Number.isInteger(body.k) || typeof body.file !== 'string') return reply(res, 400, { error: 'A pick is {scene, k, file}.' });
      return reply(res, 200, await pickStill(name, body.scene, body.k as number, body.file));
    }
    if (typeof body.model !== 'string') return reply(res, 400, { error: 'Choose an image model.' });
    const w = body.writer as { engine?: unknown; model?: unknown; effort?: unknown } | undefined, f = body.frame as { k?: unknown; brief?: unknown } | undefined;
    if (w !== undefined && (!ENGINES.includes(w?.engine as ShotEngine) || typeof w.model !== 'string' || !w.model)) return reply(res, 400, { error: 'The brief writer is {engine, model, effort?}.' });
    if (f !== undefined && (!Number.isInteger(f?.k) || typeof f.brief !== 'string' || f.brief.length > 4000)) return reply(res, 400, { error: 'One beat again is {k, brief}.' });
    if (body.direction !== undefined && (typeof body.direction !== 'string' || body.direction.length > 4000)) return reply(res, 400, { error: 'Say what to explore in at most 4000 characters.' });
    if (!Array.isArray(scenes) || !scenes.every(id => typeof id === 'string' && doc.scenes.some(s => s.id === id))) return reply(res, 400, { error: 'scenes must be scene ids of this storyboard.' });
    // A run over the sequence replaces the stills shown now: they are saved as a version first, unless they are one.
    if (!(scenes as string[]).length && !f && doc.stills && stillsCount(doc.stills).frames && !shownVersion(doc.stills, doc.stillsVersions)) {
      await saveStillsVersion(name, `Before the run of ${new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`);
    }
    return reply(res, 202, startStillsJob({
      doc: await readStoryboard(name), model: body.model as never, ...(scenes.length && { scenes: scenes as string[] }), ...(body.stale === true && { stale: true }), ...(body.match === false && { match: false }),
      ...(w && { writer: { engine: w.engine as ShotEngine, model: w.model as string, ...(typeof w.effort === 'string' && w.effort && { effort: w.effort }) } }),
      ...(typeof body.variants === 'number' && { variants: body.variants }), ...(typeof body.direction === 'string' && body.direction.trim() && { direction: body.direction }),
      ...(f && { frame: { k: f.k as number, brief: f.brief as string } })
    }));
  }
  return false;
};
