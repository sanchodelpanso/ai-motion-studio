import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import type { BuildRequest, BuildTransport } from '../src/generator/blender.ts';
import { buildJobStatus, cancelBuildJob, startBuildJob } from './blender-job.ts';
import { readBody, sameOrigin } from './vite-claude.ts';

const ENGINES = ['ollama', 'claude', 'codex'];
const TRANSPORTS = ['headless', 'live'];

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

/**
 * /api/blender: building a model in Blender from a prompt.
 *   GET  /api/blender/status?since=N  is Blender usable, the running build and its events after N
 *   POST /api/blender/build           {prompt, engine, model, effort?} starts a build
 *   POST /api/blender/cancel          stops the running build
 */
export function blenderApi(): Plugin {
  return {
    name: 'cs-motion-blender',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [url, query] = (req.url ?? '').split('?');
        if (url !== '/api/blender' && !url.startsWith('/api/blender/')) return next();
        // A build spends minutes of CPU, runs a language model and writes files, so only this server's
        // own pages may ask for one.
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          if (url === '/api/blender/status' && req.method === 'GET') {
            const params = new URLSearchParams(query ?? '');
            const since = Number(params.get('since') ?? 0);
            const asked = params.get('transport');
            const transport = (TRANSPORTS.includes(asked ?? '') ? asked : 'headless') as BuildTransport;
            return reply(res, 200, await buildJobStatus(Number.isFinite(since) ? since : 0, transport));
          }
          if (url === '/api/blender/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelBuildJob() });
          if (url === '/api/blender/build' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as Partial<BuildRequest>;
            const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
            if (!prompt) return reply(res, 400, { error: 'Describe the model to build.' });
            if (!ENGINES.includes(body.engine as string)) return reply(res, 400, { error: 'Choose an engine: ollama, claude or codex.' });
            if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
            const transport = (TRANSPORTS.includes(body.transport ?? '') ? body.transport : 'headless') as BuildTransport;
            const status = await buildJobStatus(0, transport);
            if (!status.ready) return reply(res, 412, { error: status.problems.map(p => p.message).join(' ') });
            return reply(res, 202, startBuildJob({
              prompt: prompt.slice(0, 4000), engine: body.engine as BuildRequest['engine'], transport, model: body.model,
              ...(typeof body.effort === 'string' && { effort: body.effort }),
              ...(typeof body.vision === 'boolean' && { vision: body.vision }),
              ...(typeof body.numCtx === 'number' && { numCtx: body.numCtx }),
              ...(typeof body.maxSteps === 'number' && { maxSteps: body.maxSteps }),
            }));
          }
          reply(res, 404, { error: 'Not found' });
        } catch (e) {
          const err = e as Error & { status?: number };
          reply(res, err.status ?? (err instanceof SyntaxError ? 400 : 500), { error: err.message });
        }
      });
    },
  };
}
