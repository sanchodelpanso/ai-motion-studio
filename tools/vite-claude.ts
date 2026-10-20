import type { Plugin } from 'vite';
import { CLAUDE_EFFORTS, type ClaudeEffort, type ContentBlock } from '../src/agents/claude.ts';
import { claudeStatus, runClaude } from './claude-cli.ts';
import { readBody, reply, sameOrigin } from './http.ts';

function isContent(v: unknown): v is ContentBlock[] {
  return Array.isArray(v) && v.length > 0 && v.every(b => b && typeof b === 'object' && (
    (b.type === 'text' && typeof b.text === 'string')
    || (b.type === 'image' && b.source?.type === 'base64' && typeof b.source.data === 'string' && /^image\/(png|jpeg|gif|webp)$/.test(b.source.media_type))
  ));
}

/** /api/claude/status and /api/claude/chat: the generator's Claude engine, backed by the local Claude Code CLI. */
export function claudeApi(): Plugin {
  return {
    name: 'cs-motion-claude',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? '').split('?')[0];
        if (!path.startsWith('/api/claude/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        if (path === '/api/claude/status' && req.method === 'GET') return reply(res, 200, await claudeStatus());
        if (path !== '/api/claude/chat' || req.method !== 'POST') return reply(res, 404, { error: 'Not found' });

        let body: { model?: unknown; effort?: unknown; system?: unknown; content?: unknown };
        try { body = JSON.parse(await readBody(req)); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
        const effort = (CLAUDE_EFFORTS as readonly string[]).includes(body.effort as string) ? body.effort as ClaudeEffort : 'medium';
        if (typeof body.model !== 'string' || typeof body.system !== 'string' || !isContent(body.content)) return reply(res, 400, { error: 'Expected model, system and content.' });

        res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
        const controller = new AbortController();
        res.on('close', () => { if (!res.writableFinished) controller.abort(); });
        try {
          await runClaude({ system: body.system, content: body.content }, {
            model: body.model, effort, signal: controller.signal,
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
