// Who is asking, and what they may reach. The studio belongs to the person at this computer: a request that came
// from elsewhere (through a tunnel such as Cloudflare's, which marks what it forwards, or from another machine) gets
// in only with the owner's key or an invite. An invite reaches the review page and the code it runs, its storyboard's
// pictures and sound, and the share API; nothing that runs a model, renders, exports or changes the storyboard.
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { INVITE_COOKIE, OWNER_COOKIE, inviteOf, isOwnerKey, type Invite } from './share-store.ts';

/** Headers a proxy or tunnel adds to what it forwards: Cloudflare's, and the standard ones. */
const FORWARDED = ['cf-connecting-ip', 'cf-ray', 'x-forwarded-for', 'x-forwarded-host', 'forwarded', 'x-real-ip'];
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const loopback = (address?: string) => !address || address === '::1' || address.startsWith('127.') || address.startsWith('::ffff:127.');

/** Whether a request came from somewhere other than this computer's own browser. */
export function isRemote(req: Pick<IncomingMessage, 'headers'> & { socket?: { remoteAddress?: string } }): boolean {
  if (FORWARDED.some(h => req.headers[h] !== undefined)) return true;
  if (!loopback(req.socket?.remoteAddress)) return true;
  const host = (req.headers.host ?? '').toLowerCase().replace(/:\d+$/, '');
  return !!host && !LOCAL_HOSTS.has(host);
}

export function cookies(req: Pick<IncomingMessage, 'headers'>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0) out[part.slice(0, at).trim()] = part.slice(at + 1).trim();
  }
  return out;
}

export type Access = { role: 'owner' } | { role: 'guest'; invite: Invite } | { role: 'stranger' };

/** The owner: at this computer, or with the owner's key. A guest: with an invite not revoked. Anyone else: a stranger. */
export function accessOf(req: Pick<IncomingMessage, 'headers'> & { socket?: { remoteAddress?: string } }): Access {
  if (!isRemote(req)) return { role: 'owner' };
  const jar = cookies(req);
  if (isOwnerKey(jar[OWNER_COOKIE])) return { role: 'owner' };
  const invite = inviteOf(jar[INVITE_COOKIE]);
  return invite ? { role: 'guest', invite } : { role: 'stranger' };
}

/**
 * What a guest of storyboard `board` may ask for: the review page, the page code it runs (the source and packages,
 * Vite's client, and the dependency cache under `cacheDir`), the board's voice-over, sound and asset pictures, the
 * share API, and for a lesson board its lesson, stage and live conversation. Nothing else, whatever the method.
 */
export function guestMay(method: string, url: string, board: string, cacheDir = ''): boolean {
  let pathname: string;
  try { pathname = decodeURIComponent(new URL(url, 'http://studio').pathname); } catch { return false; }
  if (/\.\.|\\|\0/.test(pathname)) return false;
  if (pathname.startsWith('/api/share/')) return method === 'GET' || method === 'POST';
  // a lesson board's lesson as its player reads it, and its live conversation's lines (Claude at low effort, limited
  // per board in the API: a reviewer tries the lesson as a learner would)
  const lesson = /^\/api\/storyboards\/([^/]+)\/lesson(\/stage\.js|\/talk)?$/.exec(pathname);
  if (lesson && lesson[1] === board) return lesson[2] === '/talk' ? method === 'POST' : method === 'GET' || method === 'HEAD';
  if (method !== 'GET' && method !== 'HEAD') return false;
  if (pathname === '/review.html' || pathname === '/favicon.svg') return true;
  if (/^\/(?:src|node_modules)\//.test(pathname) || /^\/@(?:vite\/|react-refresh$|id\/)/.test(pathname)) return true;
  if (pathname.startsWith('/@fs/')) {
    const file = pathname.slice('/@fs'.length);
    return file.includes('/node_modules/') || (!!cacheDir && file.startsWith(cacheDir.replace(/\\/g, '/').replace(/^(?!\/)/, '/')));
  }
  const [, top, sub, of, ...rest] = pathname.split('/');
  // /api/voice/<board>/<file> and /api/sound/<board>/<file…>: the board's own audio files.
  if (top === 'api' && (sub === 'voice' || sub === 'sound')) return of === board && rest.length > 0 && rest.every(Boolean);
  // /scenes/assets/<board>/<file>: the board's logos and photos.
  if (top === 'scenes' && sub === 'assets') return of === board && rest.length > 0;
  return false;
}

const page = (title: string, text: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#111316;color:#E6E8EB;font:16px/1.5 system-ui,sans-serif}main{max-width:440px;padding:24px}h1{font-size:22px;margin:0 0 8px}p{color:#C4C9CF;margin:0}</style></head>
<body><main><h1>${title}</h1><p>${text}</p></main></body></html>`;

function refuse(req: IncomingMessage, res: ServerResponse, title: string, text: string, status = 403) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store');
  if ((req.headers.accept ?? '').includes('text/html')) { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(page(title, text)); }
  else { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ error: `${title}. ${text}` })); }
}

/** A cookie for the rest of a visit through the tunnel: kept a year, sent only to this studio, never read by its pages. */
function setCookie(req: IncomingMessage, res: ServerResponse, name: string, value: string) {
  const secure = req.headers['x-forwarded-proto'] === 'https' || req.headers['cf-visitor']?.includes('https');
  res.setHeader('Set-Cookie', `${name}=${value}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`);
}

function redirect(res: ServerResponse, to: string) {
  res.statusCode = 302;
  res.setHeader('Location', to);
  res.setHeader('Cache-Control', 'no-store');
  res.end();
}

/**
 * The gate in front of everything the dev server answers (it goes first, before the API and the files). This
 * computer's own requests pass as they always have.
 */
export function shareGate(): Plugin {
  return {
    name: 'cs-motion-share-gate',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? '/';
        // An invite link or the owner's link sets its cookie and opens the page it is for.
        const invite = /^\/invite\/([A-Za-z0-9_-]{20,64})\/?(?:\?.*)?$/.exec(url);
        if (invite) {
          if (!inviteOf(invite[1])) return refuse(req, res, 'This invite has ended', 'The link was revoked or never existed. Ask whoever shared it for a new one.', 404);
          setCookie(req, res, INVITE_COOKIE, invite[1]);
          return redirect(res, '/review.html');
        }
        const owner = /^\/owner\/([A-Za-z0-9_-]{20,64})\/?(?:\?.*)?$/.exec(url);
        if (owner) {
          if (!isOwnerKey(owner[1])) return refuse(req, res, 'Not this studio\'s key', 'The link is wrong or out of date: open Share in the studio on its own computer for the current one.', 404);
          setCookie(req, res, OWNER_COOKIE, owner[1]);
          return redirect(res, '/storyboard.html');
        }
        const access = accessOf(req);
        if (access.role === 'owner') return next();
        if (access.role === 'stranger') return refuse(req, res, 'This studio is private', 'Open it with the invite link you were sent.');
        if (guestMay(req.method ?? 'GET', url, access.invite.board, server.config.cacheDir)) return next();
        // The pages a guest might type go to the one page a guest has.
        if (req.method === 'GET' && /^\/(?:|index\.html|storyboard\.html)(?:\?.*)?$/.test(url)) return redirect(res, '/review.html');
        refuse(req, res, 'Not part of this invite', 'An invite opens one storyboard to watch and comment on.');
      });
    },
  };
}
