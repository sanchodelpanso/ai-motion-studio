// The sketch as stills, placed by the chat, and the versions of them kept.
import { existsSync } from 'node:fs';
import type { SceneStills } from '../../src/storyboard/types.ts';
import { pickStill, removeStillsVersion, renameStillsVersion, saveStillsVersion, setSceneStills, stillFile, useStillsVersion } from '../stills-store.ts';
import { serveFile } from '../serve-file.ts';
import { readBody, reply, type Routes } from '../http.ts';

/**
 *   GET   /api/storyboards/<name>/stills/file/<file>.jpg: one of its pictures
 *   POST  …/stills/pick {scene, k, file}: show another of a beat's variations
 *   POST  …/stills/versions/save {name?}: save the stills shown now as a version, with copies of their pictures
 *   POST  …/stills/versions/use {version}: show a version's stills again (those shown before are saved first unless saved)
 *   POST  …/stills/versions/rename {version, name} · …/stills/versions/remove {version}: rename or delete a version
 *   POST  …/stills/place  {scene, stills: SceneStills | null}: show pictures already in the board's stills folder as a scene's
 *                         stills (null: none), with the code they were drawn from (code: its file there); answers
 *                         {doc, was}, what the scene had, to put back
 */
export const stillsRoutes: Routes = async (req, res, url) => {
  const stills = /^\/api\/storyboards\/([^/]+)\/stills(?:\/(pick|place|versions\/save|versions\/use|versions\/rename|versions\/remove|file\/([^/]+)))?$/.exec(url);
  if (stills) {
    const name = decodeURIComponent(stills[1]), what = stills[2] ?? '';
    if (stills[3] && (req.method === 'GET' || req.method === 'HEAD')) {
      const full = await stillFile(name, decodeURIComponent(stills[3]));
      if (!existsSync(full)) return reply(res, 404, { error: 'No such still.' });
      // Stills an image model drew before are PNGs; the chat's are JPEGs, or the asset it showed.
      await serveFile(req, res, full, /\.jpe?g$/.test(full) ? 'image/jpeg' : full.endsWith('.webp') ? 'image/webp' : 'image/png');
      return true;
    }
    if (!what) return reply(res, 404, { error: 'No image model draws stills: the chat draws them, with set_stills.' });
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse(await readBody(req)) as Record<string, unknown>;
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
    return reply(res, 404, { error: 'No such stills route.' });
  }
  return false;
};
