import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { validateScene, type SceneDoc } from '../src/engine/index.ts';
import { inspectGeneratedScene } from './generator-review.ts';
import { readBody, sameOrigin } from './vite-claude.ts';

function reply(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

/** Inspect a generated draft without saving it. */
export function generatorReviewApi(): Plugin {
  return {
    name: 'cs-motion-generator-review',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? '').split('?')[0];
        if (path !== '/api/generator/review') return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
        try {
          const body = JSON.parse(await readBody(req)) as { scene?: SceneDoc; vision?: boolean; views?: boolean };
          if (!body.scene || typeof body.scene !== 'object') return reply(res, 400, { error: 'Expected a scene.' });
          const validation = validateScene(body.scene);
          if (!validation.ok) return reply(res, 422, { error: 'The draft scene is invalid.', validation });
          return reply(res, 200, await inspectGeneratedScene(body.scene, { vision: body.vision === true, views: body.views === true }));
        } catch (e) {
          return reply(res, 500, { error: (e as Error).message });
        }
      });
    },
  };
}
