import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { CODEX_EFFORTS, type CodexEffort, type CodexTurn } from '../src/generator/codex.ts';
import { codexStatus, runCodex } from './codex-cli.ts';
import { readBody, sameOrigin } from './vite-claude.ts';

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
};

function isTurn(prompt: unknown, images: unknown): prompt is string {
  return typeof prompt === 'string' && prompt.length > 0 && Array.isArray(images) && images.every(image => image && typeof image === 'object'
    && typeof image.data === 'string' && /^image\/(png|jpeg|gif|webp)$/.test(image.mediaType));
}

/** /api/codex/status and /api/codex/chat, backed by the user's local Codex CLI login. */
export function codexApi(): Plugin {
  return {
    name: 'cs-motion-codex',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url ?? '').split('?')[0];
        if (!pathname.startsWith('/api/codex/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        if (pathname === '/api/codex/status' && req.method === 'GET') return reply(res, 200, await codexStatus());
        if (pathname !== '/api/codex/chat' || req.method !== 'POST') return reply(res, 404, { error: 'Not found' });

        let body: { model?: unknown; effort?: unknown; prompt?: unknown; images?: unknown; format?: unknown };
        try { body = JSON.parse(await readBody(req)); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
        const effort = (CODEX_EFFORTS as readonly string[]).includes(body.effort as string) ? body.effort as CodexEffort : 'medium';
        if (typeof body.model !== 'string' || !isTurn(body.prompt, body.images) || (body.format !== undefined && (!body.format || typeof body.format !== 'object' || Array.isArray(body.format)))) {
          return reply(res, 400, { error: 'Expected model, prompt, images and optional JSON schema.' });
        }

        res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
        const controller = new AbortController();
        res.on('close', () => { if (!res.writableFinished) controller.abort(); });
        try {
          await runCodex({ prompt: body.prompt, images: body.images } as CodexTurn, {
            model: body.model, effort, format: body.format as object | undefined, signal: controller.signal,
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
