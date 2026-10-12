import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { analyseBoard } from './audio-analysis.ts';
import { updateStoryboard } from './storyboard-store.ts';
import { readBody, sameOrigin } from './vite-claude.ts';
import { applyEditOps, type EditOp } from '../src/editor/ops.ts';

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};
const BOARD = /^[a-z0-9][a-z0-9_-]{0,47}$/;

/**
 * The Editor's server side (docs/editor-implementation-plan.md).
 *   GET /api/edit/analysis/<board>   every audio file of the board analysed: waveform, pauses, words, loudness.
 *                                    Files not analysed yet are started in the background and counted as pending;
 *                                    the page asks again until none are.
 *   POST /api/edit/ops/<board>       {ops: [...]} edits to the cut (src/editor/ops.ts); returns the board as saved.
 */
export function editApi(): Plugin {
  return {
    name: 'cs-motion-edit',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [url] = (req.url ?? '').split('?');
        if (!url.startsWith('/api/edit/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          const analysis = /^\/api\/edit\/analysis\/([^/]+)$/.exec(url);
          if (analysis && req.method === 'GET') {
            const board = decodeURIComponent(analysis[1]);
            if (!BOARD.test(board)) return reply(res, 400, { error: 'Say which storyboard.' });
            return reply(res, 200, await analyseBoard(board));
          }
          const edit = /^\/api\/edit\/ops\/([^/]+)$/.exec(url);
          if (edit && req.method === 'POST') {
            const board = decodeURIComponent(edit[1]);
            if (!BOARD.test(board)) return reply(res, 400, { error: 'Say which storyboard.' });
            const body = JSON.parse(await readBody(req)) as { ops?: unknown };
            if (!Array.isArray(body.ops) || !body.ops.length || body.ops.length > 500) return reply(res, 400, { error: 'Send the edits as {ops: [...]}, at most 500 at a time.' });
            const saved = await updateStoryboard(board, doc => {
              if (!doc) throw Object.assign(new Error(`No storyboard "${board}".`), { status: 404 });
              let edit;
              try { edit = applyEditOps(doc.edit, body.ops as EditOp[]); } catch (e) { throw Object.assign(e as Error, { status: 400 }); }
              const { edit: _, ...rest } = doc;
              return edit ? { ...rest, edit } : rest;
            });
            return reply(res, 200, saved.doc);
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
