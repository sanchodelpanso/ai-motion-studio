import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { PROVIDER_IDS, openLogin, providerStatuses } from './providers.ts';
import { readBody, sameOrigin } from './vite-claude.ts';

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
};
const IDS = PROVIDER_IDS;

/** /api/providers/status and /api/providers/login: the picker's sign-in and allowance state for each CLI. */
export function providersApi(): Plugin {
  return {
    name: 'cs-motion-providers',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [pathname, query = ''] = (req.url ?? '').split('?');
        if (!pathname.startsWith('/api/providers/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        if (pathname === '/api/providers/status' && req.method === 'GET') return reply(res, 200, await providerStatuses(query.includes('fresh=1')));
        if (pathname === '/api/providers/login' && req.method === 'POST') {
          let body: { id?: unknown };
          try { body = JSON.parse(await readBody(req)); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
          const id = IDS.find(i => i === body.id);
          if (!id) return reply(res, 400, { error: `Choose one of ${IDS.join(', ')}.` });
          return reply(res, 200, await openLogin(id));
        }
        return reply(res, 404, { error: 'Not found' });
      });
    },
  };
}
