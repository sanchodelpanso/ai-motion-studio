// The WebGL rerender API, for the looks page and a storyboard's 2D tab:
//   GET  /api/webgl/status?source=<library/<look>/<version> | board/<board>/<look>>  the run on it and its rerenders
//   POST /api/webgl/render  WebglRequest: rerender drawings with the WebGL renderer, as a new record
//   POST /api/webgl/cancel  {source}
//   POST /api/webgl/delete  {source, id}: the creator deleting one rerender
import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { MAX_WEBGL_ASK, MAX_WEBGL_DRAWINGS, MAX_WEBGL_FRAMES, type WebglRequest } from '../src/look-renderer/renders.ts';
import { cancelWebgl, runningRender, startWebgl, webglStatus } from './webgl-job.ts';
import { deleteRender, parseSource, sourceOf } from './webgl-store.ts';
import { readBody, sameOrigin } from './vite-claude.ts';

const ENGINES = ['claude', 'claude-docker', 'codex', 'gemini', 'ollama'];
const PICTURE = /^data:image\/(png|jpeg);base64,/;
const MAX_FRAME_CHARS = 1_000_000;

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

function requestOf(b: Record<string, unknown>): WebglRequest {
  if (!ENGINES.includes(b.engine as string)) throw fail(400, 'Choose an engine: claude, codex, gemini or ollama.');
  if (typeof b.model !== 'string' || !b.model) throw fail(400, 'Choose a model.');
  const only = Array.isArray(b.only) ? b.only.filter((x): x is string => typeof x === 'string').slice(0, MAX_WEBGL_DRAWINGS) : [];
  const frames = (b.frames ?? {}) as Record<string, { at?: unknown; frames?: unknown }>;
  if (typeof frames !== 'object' || Array.isArray(frames) || Object.keys(frames).length > MAX_WEBGL_DRAWINGS) throw fail(400, 'frames must map drawings to their Canvas frames.');
  for (const f of Object.values(frames)) {
    if (!Array.isArray(f?.at) || f.at.length > MAX_WEBGL_FRAMES || !f.at.every(t => typeof t === 'number' && t >= 0)
      || !Array.isArray(f.frames) || f.frames.length !== f.at.length || !f.frames.every(x => typeof x === 'string' && PICTURE.test(x) && x.length <= MAX_FRAME_CHARS)) {
      throw fail(400, `Send at most ${MAX_WEBGL_FRAMES} frames per drawing, as PNG or JPEG data URLs, each with its second.`);
    }
  }
  return {
    source: sourceOf(b.source), engine: b.engine as string, model: b.model, ...(typeof b.effort === 'string' && { effort: b.effort }),
    ...(only.length && { only }), ...(typeof b.recipeFrom === 'string' && b.recipeFrom && { recipeFrom: b.recipeFrom }),
    ...(typeof b.ask === 'string' && b.ask.trim() && { ask: b.ask.trim().slice(0, MAX_WEBGL_ASK) }),
    frames: frames as WebglRequest['frames'],
  };
}

export function webglApi(): Plugin {
  return {
    name: 'cs-motion-webgl',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '', 'http://x');
        if (!url.pathname.startsWith('/api/webgl/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          const action = url.pathname.slice('/api/webgl/'.length);
          if (req.method === 'GET') {
            if (action === 'status') return reply(res, 200, await webglStatus(parseSource(url.searchParams.get('source'))));
            return reply(res, 404, { error: 'No such WebGL route.' });
          }
          if (req.method !== 'POST') return reply(res, 405, { error: 'POST only.' });
          const b = JSON.parse((await readBody(req)) || '{}') as Record<string, unknown>;
          if (action === 'render') return reply(res, 202, await startWebgl(requestOf(b)));
          if (action === 'cancel') return reply(res, 200, { ok: cancelWebgl(sourceOf(b.source)) });
          if (action === 'delete') {
            const s = sourceOf(b.source), id = String(b.id ?? '');
            if (runningRender(s) === id) throw fail(409, 'That rerender is running. Stop it first.');
            await deleteRender(s, id);
            return reply(res, 200, { ok: true });
          }
          return reply(res, 404, { error: 'No such WebGL route.' });
        } catch (e) {
          const err = e as Error & { status?: number };
          reply(res, err.status ?? (err instanceof SyntaxError ? 400 : 500), { error: err.message });
        }
      });
    },
  };
}
