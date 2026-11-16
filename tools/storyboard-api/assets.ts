// Assets: real-world pictures proposed from the script, found among free sources and kept with the project.
import type { ShotEngine } from '../../src/storyboard/api.ts';
import { ASSET_ID } from '../../src/storyboard/types.ts';
import { during } from '../activity.ts';
import { MAX_ASK_CHARS as MAX_ASSET_ASK, MAX_ASSET_BYTES, type AssetChange } from '../../src/storyboard/assets.ts';
import { assetJobStatus, cancelAssetJob, changeAssets, copyAssets, pickCandidate, proposeAssets, startAssetFind, startAssetGenerate, startAssetVector, uploadAssetFile, useEarlierFile } from '../asset-job.ts';
import type { AssetGenerateRequest } from '../../src/storyboard/assets.ts';
import { readSlice, sliceAssetPlanes } from '../asset-planes.ts';
import { readBinaryBody, readBody, reply, type Routes } from '../http.ts';
import { ENGINES } from './common.ts';

/**
 *   POST  /api/storyboards/<name>/assets/propose  {engine, model, effort?, ask?}: propose the real-world pictures the script needs
 *   POST  …/assets/change  AssetChange {add?, change?, remove?}: add, accept, reject, edit or remove assets
 *   POST  …/assets/copy    {from, assets: [{id, scenes?}]}: copy assets of another storyboard, files and credits, onto these scenes
 *   POST  …/assets/find    AssetFindRequest {assets?, engine, model, effort?, vision, web?}: find pictures for accepted assets (202)
 *   POST  …/assets/vector  {asset, engine, model, effort?}: redraw an asset's picture as an SVG (202)
 *   POST  …/assets/planes  {asset, planes?: 2|3 (3), picks?: [{on: [[x, y]], off?, plane?: front|middle}]}: slice a
 *         photo into flat planes (depth model + macOS subjects, or SAM picks, points as fractions) that pic() slides
 *         apart as it moves across the frame; planes: 0 removes them. Answers {planes, how, subjects, sheet}
 *   POST  …/assets/generate  {asset, kind: paper|map|blueprint|photo|object|texture, prompt, size?: [w, h], n?: 1–6 (3),
 *         seed?, cut?}: pictures generated on this Mac (Qwen-Image 2.1 Turbo) for a generic prop, never a real person, logo
 *         or product (those are found); each seed a candidate (cut out of its plain ground for paper, map, blueprint,
 *         object), sorted into the Generated folder; the first kept when the asset has no file. Pick another with
 *         …/assets/pick {asset, candidate: "gen-<seed>"}. (202, a job: follow it with …/assets/status)
 *   GET   …/assets/status, POST …/assets/cancel: the find, redraw or generation running, and how the last one ended
 *   POST  …/assets/pick {asset, candidate} · …/assets/use {asset, src}: keep a search result, or an earlier file, instead
 *   POST  …/assets/file?asset=<id>&how=upload|transparent  (a PNG, JPEG, WebP or SVG body): a picture of the creator's
 *         own; &clip=<frames>,<cols>,<fps> makes it a clip, the body a sheet of its frames in order, cols across
 */
export const assetRoutes: Routes = async (req, res, url, query) => {
  const assets = /^\/api\/storyboards\/([^/]+)\/assets(?:\/(status|propose|change|copy|find|cancel|pick|use|file|vector|planes|generate))?$/.exec(url);
  if (assets) {
    const name = decodeURIComponent(assets[1]), what = assets[2];
    if (what === 'status' && req.method === 'GET') return reply(res, 200, assetJobStatus(name));
    if (req.method !== 'POST' || !what) return reply(res, 405, { error: 'Use POST.' });
    if (what === 'cancel') return reply(res, 200, { ok: cancelAssetJob(name) });
    if (what === 'file') {
      const params = new URLSearchParams(query ?? ''), asset = params.get('asset') ?? '', how = params.get('how') ?? 'upload';
      if (!ASSET_ID.test(asset)) return reply(res, 400, { error: 'Say which asset.' });
      if (how !== 'upload' && how !== 'transparent') return reply(res, 400, { error: 'how is upload or transparent.' });
      // A clip's sheet of frames: clip=<frames>,<cols>,<fps>.
      const [frames, cols, fps] = (params.get('clip') ?? '').split(',').map(Number), clip = params.has('clip') ? { frames, cols, fps } : undefined;
      if (clip && !(Number.isInteger(frames) && Number.isInteger(cols) && frames >= 1 && cols >= 1 && cols <= frames && fps > 0 && fps <= 120)) return reply(res, 400, { error: 'clip is <frames>,<cols>,<fps>.' });
      return reply(res, 200, await uploadAssetFile(name, asset, await readBinaryBody(req, MAX_ASSET_BYTES), how, clip));
    }
    const body = JSON.parse((await readBody(req)) || '{}') as Record<string, unknown>;
    if (what === 'change') return reply(res, 200, await changeAssets(name, body as AssetChange));
    if (what === 'planes') { const { doc: _doc, ...done } = await during(name, 'Slicing a photo into planes', () => sliceAssetPlanes(name, readSlice(body))); return reply(res, 200, done); }
    if (what === 'generate') {
      if (typeof body.asset !== 'string') return reply(res, 400, { error: 'Say which asset.' });
      if (body.size !== undefined && !(Array.isArray(body.size) && body.size.length === 2 && body.size.every(v => typeof v === 'number' && v >= 256 && v <= 1536))) return reply(res, 400, { error: 'size is [width, height], 256–1536 px each.' });
      for (const k of ['n', 'seed'] as const) if (body[k] !== undefined && !Number.isInteger(body[k])) return reply(res, 400, { error: `${k} is a whole number.` });
      if (body.cut !== undefined && typeof body.cut !== 'boolean') return reply(res, 400, { error: 'cut is true or false.' });
      return reply(res, 202, await startAssetGenerate(name, body as unknown as AssetGenerateRequest));
    }
    if (what === 'copy') {
      if (typeof body.from !== 'string' || !Array.isArray(body.assets) || !body.assets.every(a => a && typeof (a as { id?: unknown }).id === 'string' && ((a as { scenes?: unknown }).scenes === undefined || (Array.isArray((a as { scenes?: unknown }).scenes) && ((a as { scenes: unknown[] }).scenes).every(x => typeof x === 'string'))))) return reply(res, 400, { error: 'A copy is {from, assets: [{id, scenes?}]}.' });
      return reply(res, 200, await copyAssets(name, body.from, body.assets as { id: string; scenes?: string[] }[]));
    }
    if (typeof body.asset !== 'string' && (what === 'pick' || what === 'use' || what === 'vector')) return reply(res, 400, { error: 'Say which asset.' });
    if (what === 'pick') {
      if (typeof body.candidate !== 'string') return reply(res, 400, { error: 'Say which picture.' });
      return reply(res, 200, await pickCandidate(name, body.asset as string, body.candidate));
    }
    if (what === 'use') {
      if (typeof body.src !== 'string') return reply(res, 400, { error: 'Say which file.' });
      return reply(res, 200, await useEarlierFile(name, body.asset as string, body.src));
    }
    if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
    if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
    const engine = { engine: body.engine as ShotEngine, model: body.model, ...(typeof body.effort === 'string' && { effort: body.effort }) };
    if (what === 'propose') {
      if (body.ask !== undefined && (typeof body.ask !== 'string' || body.ask.length > MAX_ASSET_ASK)) return reply(res, 400, { error: `Say what to look for in at most ${MAX_ASSET_ASK} characters.` });
      return reply(res, 200, await during(name, 'Proposing assets', () => proposeAssets(name, { ...engine, ...(typeof body.ask === 'string' && { ask: body.ask }) })));
    }
    if (what === 'find') {
      if (body.assets !== undefined && !(Array.isArray(body.assets) && body.assets.every(a => typeof a === 'string'))) return reply(res, 400, { error: 'assets is a list of asset ids.' });
      return reply(res, 202, await startAssetFind(name, { ...engine, vision: body.vision === true, web: body.web === true, ...(Array.isArray(body.assets) && { assets: body.assets as string[] }) }));
    }
    if (what === 'vector') return reply(res, 202, await startAssetVector(name, { ...engine, asset: body.asset as string }));
  }
  return false;
};
