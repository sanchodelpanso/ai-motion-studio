import { existsSync, realpathSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import type { BlenderShotStatus } from '../src/storyboard/api.ts';
import { TAKE_ID, VERSION_ID, shotName, takeKey, type StoryboardDoc, type TakeQuality } from '../src/storyboard/types.ts';
import { openSequenceInBlender, openShotInBlender } from './blender-shot-agent.ts';
import { cancelTakeRender, startSequenceRender, startTakeRender, takeRenderStatus } from './blender-shot-render.ts';
import { builtFromSource, deleteVersion, ensureVersion, restoreVersion, saveVersion, sequenceFile, shotFile, shotFileInfo, shotVersions, takeFolder, type BlenderProject } from './blender-shot-store.ts';
import { blenderStatus, liveOpenFile, liveRevert, liveSave, type BlenderStatus } from './blender.ts';
import { serveFile } from './serve-file.ts';
import { runningShotJob } from './shot-job.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { readBody, sameOrigin } from './vite-claude.ts';

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

const QUALITIES: TakeQuality[] = ['draft', 'final'];
const TAKE_FILE = /^(preview\.mp4|\d{4}\.(jpg|png))$/;
const TYPES: Record<string, string> = { mp4: 'video/mp4', jpg: 'image/jpeg', png: 'image/png' };
const real = (p: string) => { try { return realpathSync(p); } catch { return p; } };

/** Checking the install runs Blender; once a minute is plenty. */
let installed: { at: number; status: Promise<BlenderStatus> } | null = null;
const install = () => {
  if (!installed || Date.now() - installed.at > 60_000) installed = { at: Date.now(), status: blenderStatus() };
  return installed.status;
};

const fileOf = (project: BlenderProject) => typeof project === 'string' ? shotFile(project) : sequenceFile(project.sequence);

/** Whether the user's open Blender has this project's file, and whether it holds changes it has not saved. */
async function liveShot(project: BlenderProject) {
  const live = await liveOpenFile();
  return live?.file && real(live.file) === real(fileOf(project)) ? live : null;
}

/** Nothing may swap the file under a run building the shot or a render reading it. */
function refuseIfBusy(doc: StoryboardDoc, index: number) {
  const scene = doc.scenes[index], run = runningShotJob(), render = takeRenderStatus().job;
  if (run && run.board === doc.id && run.scene === scene.id) throw Object.assign(new Error('A run is building this shot. Wait for it or stop it first.'), { status: 409 });
  if (render && !render.sequence && render.board === doc.id && render.scene === scene.id) throw Object.assign(new Error('This shot is rendering. Wait for it or cancel it first.'), { status: 409 });
}

/** Nor under a run building the whole video, or a render of it. */
function refuseIfSequenceBusy(board: string) {
  const run = runningShotJob(), render = takeRenderStatus().job;
  if (run?.sequence && run.board === board) throw Object.assign(new Error('A run is building the whole video. Wait for it or stop it first.'), { status: 409 });
  if (render?.sequence && render.board === board) throw Object.assign(new Error('The whole video is rendering. Wait for it or cancel it first.'), { status: 409 });
}

/** The project's .blend, its versions, and whether an open Blender has it, as the page shows them. */
async function projectStatus(project: BlenderProject): Promise<BlenderShotStatus> {
  const [info, live, blender, history] = await Promise.all([shotFileInfo(project), liveOpenFile(), install(), shotVersions(project)]);
  return {
    file: fileOf(project), ...info, ...history,
    live: !live ? 'none' : live.file && real(live.file) === real(fileOf(project)) ? 'open' : 'other',
    blender: { ready: blender.ready, ...(blender.version && { version: blender.version }), problems: blender.problems.map(p => ({ message: p.message, ...(p.fix && { fix: p.fix }) })) },
  };
}

async function boardOf(body: { board?: unknown }) {
  if (typeof body.board !== 'string') throw Object.assign(new Error('Say which storyboard.'), { status: 400 });
  return readStoryboard(body.board);
}

/** Change a shot's record in its storyboard. */
const updateShot = (doc: StoryboardDoc, index: number, change: (shot: NonNullable<StoryboardDoc['scenes'][number]['shot']>) => NonNullable<StoryboardDoc['scenes'][number]['shot']>) =>
  updateStoryboard(doc.id, board => {
    if (!board) throw Object.assign(new Error(`The storyboard "${doc.id}" is gone.`), { status: 404 });
    const id = doc.scenes[index].id;
    return { ...board, scenes: board.scenes.map(s => s.id === id ? { ...s, shot: change(s.shot ?? {}) } : s) };
  });

async function sceneOf(body: { board?: unknown; scene?: unknown }) {
  if (typeof body.board !== 'string' || typeof body.scene !== 'string') throw Object.assign(new Error('Say which storyboard scene.'), { status: 400 });
  const doc = await readStoryboard(body.board);
  const index = doc.scenes.findIndex(s => s.id === body.scene);
  if (index < 0) throw Object.assign(new Error(`No scene "${body.scene}" in "${body.board}".`), { status: 404 });
  return { doc, index };
}

/**
 * Storyboard shots built in Blender: their project files, and rendering them to frames.
 *   GET  /api/blender-shots/<shot>/status          BlenderShotStatus: the .blend, and whether an open Blender has it
 *   POST /api/blender-shots/open                   {board, scene}: open the shot in Blender's window (creating it first)
 *   GET  /api/blender-shots/<shot>/<quality>/<f>   a rendered take's preview.mp4 or a numbered frame
 *   POST /api/blender-renders/start                {board, scene, quality}: render the shot → TakeJob
 *   GET  /api/blender-sequences/<board>/status     the whole-video sequence's .blend, as a shot's status
 *   POST /api/blender-sequences/open               {board}: open the sequence in Blender's window (creating it first)
 *   POST /api/blender-sequences/version|restore|version-delete   {board, label? | version}: its versions
 *   POST /api/blender-renders/sequence             {board, quality, scenes?}: render the sequence shot by shot → TakeJob
 *   GET  /api/blender-renders/status               the running render and the last result
 *   POST /api/blender-renders/cancel
 * The storyboard file records each finished take, which tells open pages through `cs-motion:storyboard-changed`.
 */
export function blenderShotsApi(): Plugin {
  return {
    name: 'cs-motion-blender-shots',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith('/api/blender-shots/') && !url.startsWith('/api/blender-sequences/') && !url.startsWith('/api/blender-renders/')) return next();
        // These start Blender and write files: only this server's own pages may ask.
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          const file = /^\/api\/blender-shots\/([^/]+)\/(draft|final|takes\/[^/]+)\/([^/]+)$/.exec(url);
          if (file && (req.method === 'GET' || req.method === 'HEAD')) {
            const [, shot, where, name] = file;
            if (!TAKE_FILE.test(name)) return reply(res, 400, { error: 'Not a take file.' });
            const take = where.startsWith('takes/') ? { id: where.slice(6), quality: 'draft' as const } : { quality: where as TakeQuality };
            const full = path.join(takeFolder(decodeURIComponent(shot), take), name);
            if (!existsSync(full)) return reply(res, 404, { error: 'No such take file.' });
            return await serveFile(req, res, full, TYPES[name.split('.').pop()!]);
          }
          const status = /^\/api\/blender-shots\/([^/]+)\/status$/.exec(url);
          if (status && req.method === 'GET') return reply(res, 200, await projectStatus(decodeURIComponent(status[1])));
          const sequence = /^\/api\/blender-sequences\/([^/]+)\/status$/.exec(url);
          if (sequence && req.method === 'GET') {
            const board = decodeURIComponent(sequence[1]);
            return reply(res, 200, { ...await projectStatus({ sequence: board }), source: await builtFromSource(board) });
          }
          if (url === '/api/blender-sequences/open' && req.method === 'POST') return reply(res, 200, await openSequenceInBlender(await boardOf(JSON.parse(await readBody(req)))));
          if (url === '/api/blender-sequences/version' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown; label?: unknown };
            const project = { sequence: (await boardOf(body)).id };
            if ((await liveShot(project))?.dirty) await liveSave();
            const version = await saveVersion(project, { label: typeof body.label === 'string' && body.label.trim() ? body.label.slice(0, 200) : 'Saved by hand', kind: 'manual' });
            if (!version) return reply(res, 404, { error: 'The whole video has no Blender file yet.' });
            return reply(res, 200, version);
          }
          if ((url === '/api/blender-sequences/restore' || url === '/api/blender-sequences/version-delete') && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown; version?: unknown };
            if (typeof body.version !== 'string' || !VERSION_ID.test(body.version)) return reply(res, 400, { error: 'Say which version.' });
            const doc = await boardOf(body), project = { sequence: doc.id };
            if (url.endsWith('version-delete')) { await deleteVersion(project, body.version); return reply(res, 200, { ok: true }); }
            refuseIfSequenceBusy(doc.id);
            const live = await liveShot(project);
            if (live?.dirty) await liveSave();
            await ensureVersion(project, `Before restoring ${body.version}`);
            const version = await restoreVersion(project, body.version);
            const reloaded = live ? await liveRevert() : false;
            return reply(res, 200, { version, ...(live && { reloaded }) });
          }
          if (url === '/api/blender-shots/open' && req.method === 'POST') {
            const { doc, index } = await sceneOf(JSON.parse(await readBody(req)));
            return reply(res, 200, await openShotInBlender(doc, index));
          }
          if (url === '/api/blender-shots/version' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown; scene?: unknown; label?: unknown };
            const { doc, index } = await sceneOf(body), name = shotName(doc, index);
            if ((await liveShot(name))?.dirty) await liveSave();
            const version = await saveVersion(name, { label: typeof body.label === 'string' && body.label.trim() ? body.label.slice(0, 200) : 'Saved by hand', kind: 'manual' });
            if (!version) return reply(res, 404, { error: 'This shot has no Blender file yet.' });
            return reply(res, 200, version);
          }
          if ((url === '/api/blender-shots/restore' || url === '/api/blender-shots/version-delete') && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown; scene?: unknown; version?: unknown };
            if (typeof body.version !== 'string' || !VERSION_ID.test(body.version)) return reply(res, 400, { error: 'Say which version.' });
            const { doc, index } = await sceneOf(body), name = shotName(doc, index);
            if (url.endsWith('version-delete')) { await deleteVersion(name, body.version); return reply(res, 200, { ok: true }); }
            refuseIfBusy(doc, index);
            // What is there now is kept first (saved from an open Blender), so a restore can itself be undone.
            const live = await liveShot(name);
            if (live?.dirty) await liveSave();
            await ensureVersion(name, `Before restoring ${body.version}`);
            const version = await restoreVersion(name, body.version);
            const reloaded = live ? await liveRevert() : false;
            return reply(res, 200, { version, ...(live && { reloaded }) });
          }
          if ((url === '/api/blender-shots/take' || url === '/api/blender-shots/take-delete') && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown; scene?: unknown; take?: unknown };
            if (typeof body.take !== 'string' || !(TAKE_ID.test(body.take))) return reply(res, 400, { error: 'Say which take.' });
            const { doc, index } = await sceneOf(body), name = shotName(doc, index), key = body.take;
            const take = doc.scenes[index].shot?.blender?.takes?.find(t => takeKey(t) === key);
            if (!take) return reply(res, 404, { error: 'That take is not in this shot.' });
            if (url.endsWith('take-delete')) {
              const render = takeRenderStatus().job;
              if (render && render.name === name) return reply(res, 409, { error: 'This shot is rendering. Wait for it first.' });
              await rm(takeFolder(name, take), { recursive: true, force: true });
            }
            const saved = await updateShot(doc, index, shot => {
              const blender = shot.blender ?? {};
              if (!url.endsWith('take-delete')) return { ...shot, blender: { ...blender, take: key }, use: 'blender' };
              const takes = (blender.takes ?? []).filter(t => takeKey(t) !== key);
              return { ...shot, blender: { ...(takes.length && { takes }), ...(blender.take && blender.take !== key && { take: blender.take }) } };
            });
            return reply(res, 200, saved.doc);
          }
          if (url === '/api/blender-renders/status' && req.method === 'GET') return reply(res, 200, takeRenderStatus());
          if (url === '/api/blender-renders/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelTakeRender() });
          if (url === '/api/blender-renders/sequence' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown; quality?: unknown; scenes?: unknown };
            if (!QUALITIES.includes(body.quality as TakeQuality)) return reply(res, 400, { error: 'Choose a quality: draft or final.' });
            const doc = await boardOf(body), scenes = body.scenes ?? [];
            if (!Array.isArray(scenes) || !scenes.every(id => typeof id === 'string' && doc.scenes.some(s => s.id === id))) return reply(res, 400, { error: 'scenes must be scene ids of this storyboard.' });
            const run = runningShotJob();
            if (run?.sequence && run.board === doc.id) return reply(res, 409, { error: 'A run is building the whole video. Render it when the run has finished.' });
            return reply(res, 202, await startSequenceRender({ doc, quality: body.quality as TakeQuality, scenes: scenes as string[] }));
          }
          if (url === '/api/blender-renders/start' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown; scene?: unknown; quality?: unknown };
            if (!QUALITIES.includes(body.quality as TakeQuality)) return reply(res, 400, { error: 'Choose a quality: draft or final.' });
            const { doc, index } = await sceneOf(body);
            return reply(res, 202, await startTakeRender({ doc, index, quality: body.quality as TakeQuality }));
          }
          reply(res, 404, { error: 'Not found' });
        } catch (e) {
          const err = e as NodeJS.ErrnoException & { status?: number };
          reply(res, err.status ?? (err instanceof SyntaxError ? 400 : 500), { error: err.message });
        }
      });
    },
  };
}
