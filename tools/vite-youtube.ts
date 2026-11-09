import type { Plugin } from 'vite';
import { readBody, reply, sameOrigin } from './http.ts';
import { CALLBACK_PATH, authUrl, connection, disconnect, finishAuth, forgetClient, listUploads, saveClient } from './youtube-api.ts';

const page = (title: string, text: string) => `<!doctype html><meta charset="utf-8"><title>${title}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;background:#111;color:#eee;display:grid;place-items:center;min-height:90vh;margin:0}main{max-width:460px;padding:24px}h1{font-size:18px}</style>
<main><h1>${title}</h1><p>${text}</p></main>`;
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/**
 * The YouTube sign-in (tools/youtube-api.ts):
 *   GET    /api/youtube/status            {client: {set, id?}, connected, channel?, redirect}
 *   PUT    /api/youtube/client {json} | {clientId, clientSecret}: the OAuth client (type "Desktop app"); DELETE forgets it and the sign-in
 *   POST   /api/youtube/connect           {url}: Google's consent page, to open in the browser
 *   GET    /api/youtube/callback          where Google sends the sign-in back (a page to close)
 *   POST   /api/youtube/disconnect        ends the sign-in and revokes it at Google
 *   GET    /api/youtube/videos            {videos}: the channel's latest 50 uploads (id, title, publishedAt, seconds, thumbnail, privacy)
 * A board's video, its edits and its numbers are the Shorts routes' (…/shorts/setup, …/shorts/youtube).
 */
export function youtubeApi(): Plugin {
  return {
    name: 'cs-motion-youtube',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [pathname, query = ''] = (req.url ?? '').split('?');
        if (!pathname.startsWith('/api/youtube/')) return next();
        try {
          // Google's redirect comes from its own site: the state and the PKCE verifier kept here are what make it ours.
          if (pathname === CALLBACK_PATH && req.method === 'GET') {
            const q = new URLSearchParams(query), code = q.get('code'), state = q.get('state');
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            if (q.get('error') || !code || !state) { res.statusCode = 400; return void res.end(page('YouTube is not connected', esc(q.get('error') === 'access_denied' ? 'The access was not allowed. Press Connect in the studio to try again.' : `Google said: ${q.get('error') ?? 'no code'}.`))); }
            try {
              const c = await finishAuth(code, state);
              return void res.end(page('YouTube connected', `The studio now reads ${esc(c.channel?.title ?? 'the channel')}'s numbers. You can close this tab.`));
            } catch (e) { res.statusCode = 400; return void res.end(page('YouTube is not connected', esc((e as Error).message))); }
          }
          if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
          if (query && pathname !== CALLBACK_PATH) return reply(res, 400, { error: 'The YouTube routes take no query.' });
          if (pathname === '/api/youtube/status' && req.method === 'GET') return reply(res, 200, connection());
          if (pathname === '/api/youtube/client' && req.method === 'PUT') return reply(res, 200, saveClient(JSON.parse(await readBody(req) || '{}')));
          if (pathname === '/api/youtube/client' && req.method === 'DELETE') return reply(res, 200, forgetClient());
          if (pathname === '/api/youtube/connect' && req.method === 'POST') return reply(res, 200, { url: authUrl() });
          if (pathname === '/api/youtube/disconnect' && req.method === 'POST') return reply(res, 200, await disconnect());
          if (pathname === '/api/youtube/videos' && req.method === 'GET') return reply(res, 200, { videos: await listUploads() });
          return reply(res, 404, { error: 'Not a YouTube route: see tools/vite-youtube.ts.' });
        } catch (e) {
          const err = e as Error & { status?: number };
          return reply(res, err.status ?? (e instanceof SyntaxError ? 400 : 500), { error: err.message });
        }
      });
    },
  };
}
