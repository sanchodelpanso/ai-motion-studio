import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { geminiStatus, runGemini } from './gemini-cli.ts';
import { readBody, sameOrigin } from './vite-claude.ts';
import type { GeminiTurn } from '../src/agents/gemini.ts';

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
};

/** /api/gemini/status and /api/gemini/chat, backed by the user's local Gemini CLI sign-in. */
export function geminiApi(): Plugin {
  return {
    name: 'cs-motion-gemini',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url ?? '').split('?')[0];
        if (!pathname.startsWith('/api/gemini/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        if (pathname === '/api/gemini/status' && req.method === 'GET') return reply(res, 200, await geminiStatus());
        if (pathname !== '/api/gemini/chat' || req.method !== 'POST') return reply(res, 404, { error: 'Not found' });

        let body: { model?: unknown; prompt?: unknown; images?: unknown };
        try { body = JSON.parse(await readBody(req)); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
        const images = body.images;
        if (typeof body.model !== 'string' || typeof body.prompt !== 'string' || !body.prompt || !Array.isArray(images)
          || !images.every(i => i && typeof i === 'object' && typeof i.data === 'string' && /^image\/(png|jpeg|gif|webp)$/.test(i.mediaType))) {
          return reply(res, 400, { error: 'Expected model, prompt and images.' });
        }
        res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
        const controller = new AbortController();
        res.on('close', () => { if (!res.writableFinished) controller.abort(); });
        try {
          await runGemini({ prompt: body.prompt, images } as GeminiTurn, {
            model: body.model, signal: controller.signal,
            onEvent: e => { if (!res.writableEnded) res.write(`${JSON.stringify(e)}\n`); },
          });
        } catch (e) {
          if (!controller.signal.aborted && !res.writableEnded) res.write(`${JSON.stringify({ type: 'error', message: (e as Error).message })}\n`);
        }
        res.end();
      });
    },
  };
}
