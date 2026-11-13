// The setup page's routes (tools/setup.ts): what this computer has, an install started or stopped, the first-run
// offer put away.
//
//   GET  /api/setup/status            { items, firstRun, platform }
//   POST /api/setup/install {id}      starts that item's installer; its progress comes with the status
//   POST /api/setup/cancel  {id}
//   POST /api/setup/seen              the first-run offer is not made again for this version
import type { Plugin } from 'vite';
import { readBody, reply, sameOrigin } from './http.ts';
import { cancelSetup, installSetup, markSetupSeen, setupStatus, type SetupId } from './setup.ts';

const IDS = new Set<SetupId>(['ffmpeg', 'renderer', 'claude', 'git', 'kokoro', 'stable-audio']);

export function setupApi(): Plugin {
  return { name: 'cs-motion-setup', configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const url = (req.url ?? '').split('?')[0];
      if (!url.startsWith('/api/setup/')) return next();
      if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
      try {
        if (url === '/api/setup/status' && req.method === 'GET') return reply(res, 200, await setupStatus());
        if (url === '/api/setup/seen' && req.method === 'POST') { await markSetupSeen(); return reply(res, 200, { ok: true }); }
        if ((url === '/api/setup/install' || url === '/api/setup/cancel') && req.method === 'POST') {
          const { id } = JSON.parse(await readBody(req) || '{}') as { id?: SetupId };
          if (!id || !IDS.has(id)) return reply(res, 400, { error: 'Say what to install.' });
          if (url === '/api/setup/install') installSetup(id); else cancelSetup(id);
          return reply(res, 200, await setupStatus());
        }
        return reply(res, 404, { error: 'Not found' });
      } catch (e) {
        return reply(res, (e as { status?: number }).status ?? 500, { error: (e as Error).message });
      }
    });
  } };
}
