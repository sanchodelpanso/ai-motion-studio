import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { analyseBoard } from './audio-analysis.ts';
import { sameOrigin } from './vite-claude.ts';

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
          reply(res, 404, { error: 'Not found' });
        } catch (e) {
          const err = e as Error & { status?: number };
          reply(res, err.status ?? 500, { error: err.message });
        }
      });
    },
  };
}
