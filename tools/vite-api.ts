// The dev server's side of the API process (tools/api-server.ts): the routes it answers are passed on to it, it is
// started when it is not running, and its log is printed here as if it were still part of the dev server. A dev
// server restarted (by hand, or by Vite for a changed config) finds it still running, with its runs.
import { spawn, type ChildProcess } from 'node:child_process';
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readSync, renameSync, statSync, unwatchFile, watchFile } from 'node:fs';
import http, { type IncomingMessage, type OutgoingHttpHeaders, type ServerResponse } from 'node:http';
import path from 'node:path';
import type { Logger, Plugin } from 'vite';
import { API_HEALTH, API_LOG, API_PORT, apiRoute, type ApiHealth } from './api-process.ts';
import { DATA_ROOT, ROOT } from './paths.ts';
import { STORYBOARDS_DIR } from './storyboard-store.ts';

/** Its log starts afresh past this size, the last one kept beside it. */
const MAX_LOG = 5_000_000;
/** Headers about one connection, not the request. */
const HOP = ['connection', 'keep-alive', 'proxy-connection', 'transfer-encoding', 'upgrade'];

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function health(): Promise<ApiHealth | null> {
  return new Promise(resolve => {
    const req = http.get({ host: '127.0.0.1', port: API_PORT, path: API_HEALTH, timeout: 1000 }, res => {
      let text = '';
      res.on('data', c => { text += c; });
      res.on('end', () => { try { resolve(res.statusCode === 200 ? JSON.parse(text) as ApiHealth : null); } catch { resolve(null); } });
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(null));
  });
}

/** In a process group of its own, so stopping the dev server (Ctrl-C) does not reach it or the agents it runs. */
function spawnApi(): ChildProcess {
  mkdirSync(path.dirname(API_LOG), { recursive: true });
  try { if (statSync(API_LOG).size > MAX_LOG) renameSync(API_LOG, `${API_LOG}.old`); } catch { /* no log yet */ }
  const out = openSync(API_LOG, 'a');
  // A board of a long video is hundreds of megabytes (every drawing version kept), and each read or write of it holds
  // the text and the parsed board at once, a gigabyte or two: a voice run lays the cut out and syncs its scenes while
  // the page reads the board too, which went past Node's 4 GB default (an out-of-memory crash ends every run).
  const child = spawn(process.execPath, ['--max-old-space-size=16384', '--import', 'tsx', path.join('tools', 'api-server.ts')], { cwd: ROOT, detached: true, windowsHide: true, stdio: ['ignore', out, out], env: process.env });
  closeSync(out);
  child.unref();
  return child;
}

let starting: Promise<ApiHealth> | null = null;

/** The API process, started when it is not running (and again if it dies starting, as when the last one is still letting go of the port). */
function ensureApi(): Promise<ApiHealth> {
  return starting ??= (async () => {
    try {
      const up = await health();
      if (up && up.root !== DATA_ROOT) throw new Error(`Port ${API_PORT} is answered by another checkout's API process (${up.root ?? 'an older one'}, pid ${up.pid}). Stop it, or set CS_MOTION_API_PORT.`);
      if (up) return up;
      let child = spawnApi(), tries = 1;
      for (const until = Date.now() + 30_000; Date.now() < until;) {
        await sleep(200);
        const now = await health();
        if (now) return now;
        if (child.exitCode !== null && tries < 3) { child = spawnApi(); tries++; }
      }
      throw new Error(`The API process did not start: see ${path.relative(DATA_ROOT, API_LOG)}.`);
    } finally {
      starting = null;
    }
  })();
}

function readAll(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/** Pass a request on and stream the answer back as it comes (an agent's events are written as they happen). */
function forward(req: IncomingMessage, res: ServerResponse, body: Buffer): Promise<void> {
  return new Promise((resolve, reject) => {
    const headers: OutgoingHttpHeaders = Object.fromEntries(Object.entries(req.headers).filter(([k]) => !HOP.includes(k)));
    headers['content-length'] = String(body.length);
    const up = http.request({ host: '127.0.0.1', port: API_PORT, method: req.method, path: req.url, headers }, answer => {
      res.writeHead(answer.statusCode ?? 502, Object.fromEntries(Object.entries(answer.headers).filter(([k]) => !HOP.includes(k))));
      answer.pipe(res);
      answer.on('close', () => resolve());
    });
    up.on('error', reject);
    // A page that goes away stops what it asked for: a chat answered as it is written ends with its request.
    res.on('close', () => { if (!res.writableFinished) up.destroy(); });
    up.end(body);
  });
}

/**
 * A write to a connection whose other end is gone (a page closed or a stream stopped mid-answer) must not end the dev
 * server: Node throws an unhandled EPIPE from a socket nobody listens on, which ended the studio as a chat turn was
 * stopped. Those are written down beside the API log (not to stdout, which may be the broken pipe); anything else still
 * ends the process as Node would. Once per process: Vite loads this file again each time it restarts itself.
 */
function surviveClosedConnections() {
  const g = globalThis as { __csMotionClosedConnections?: true };
  if (g.__csMotionClosedConnections) return;
  g.__csMotionClosedConnections = true;
  const file = path.join(path.dirname(API_LOG), 'dev-server-errors.log');
  process.on('uncaughtException', e => {
    const code = (e as NodeJS.ErrnoException).code;
    if (code !== 'EPIPE' && code !== 'ECONNRESET') {
      console.error(e);
      process.exit(1);
    }
    try { appendFileSync(file, `${new Date().toISOString()} ${code} on a closed connection, kept running\n${e.stack}\n\n`); } catch { /* nowhere to write it */ }
  });
}

/** Print the API process's log as it grows: whichever dev server started it, each shows what it says. */
function tailLog(logger: Logger) {
  let offset = existsSync(API_LOG) ? statSync(API_LOG).size : 0, partial = '';
  const grew = (now: { size: number }) => {
    if (now.size < offset) offset = 0;
    if (now.size === offset) return;
    const fd = openSync(API_LOG, 'r'), buf = Buffer.alloc(now.size - offset);
    try { readSync(fd, buf, 0, buf.length, offset); } finally { closeSync(fd); }
    offset = now.size;
    const lines = (partial + buf.toString('utf8')).split('\n');
    partial = lines.pop() ?? '';
    for (const line of lines) if (line.trim()) logger.info(`\x1b[2m[api]\x1b[22m ${line}`);
  };
  // Only this server's listener goes with it: Vite restarting itself starts the next one before closing this one.
  watchFile(API_LOG, { interval: 400 }, grew);
  return () => unwatchFile(API_LOG, grew);
}

/** The API routes, answered by the API process. */
export function apiProcess(): Plugin {
  return {
    name: 'cs-motion-api-process',
    configureServer(server) {
      const { logger } = server.config;
      surviveClosedConnections();
      server.httpServer?.once('close', tailLog(logger));
      ensureApi().then(
        h => logger.info(`API process ${h.pid}, up since ${new Date(h.started).toLocaleTimeString()}${h.busy ? ', busy' : ''}: runs keep going when this dev server restarts.`),
        e => logger.error((e as Error).message),
      );

      server.middlewares.use(async (req, res, next) => {
        if (!apiRoute(req.url ?? '')) return next();
        try {
          const body = await readAll(req);
          // Not running (stopped to take changed code, or never started): start it and ask again. A refused
          // connection never reached it, so asking again cannot start anything twice; nor can a read cut off as
          // it stopped.
          await forward(req, res, body).catch(async e => {
            const code = (e as NodeJS.ErrnoException).code;
            const retryable = code === 'ECONNREFUSED' || code === 'EPIPE' || code === 'ECONNRESET';
            if (res.headersSent || !retryable) throw e;
            await ensureApi();
            await forward(req, res, body);
          });
        } catch (e) {
          if (res.headersSent) return void res.end();
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: `The API process did not answer: ${(e as Error).message}` }));
        }
      });
    },
  };
}

/**
 * What stays in the dev server of the storyboard API: telling open pages that a storyboard file changed, and that a
 * board's motion graph did (storyboards/motion/<board>.json, and its parts' code and takes' overlays in
 * storyboards/motion/<board>/), so a page draws what is saved without being reloaded, whoever saved it. A motion graph
 * is written in bursts (a take and its overlay, a part's code and its registration): one push once a burst has
 * settled, with the time of its last write, so a page that has fetched since need not fetch again.
 */
export function storyboardChanges(): Plugin {
  return {
    name: 'cs-motion-storyboard-changes',
    configureServer(server) {
      const MOTION_DIR = path.join(STORYBOARDS_DIR, 'motion'), BOARD = /^[a-z0-9][a-z0-9_-]{0,47}$/;
      const settling = new Map<string, { timer: NodeJS.Timeout; at: number }>();
      const motion = (name: string, file: string) => {
        const was = settling.get(name);
        let at = was?.at ?? 0;
        try { at = Math.max(at, statSync(file).mtimeMs); } catch { at = Math.max(at, Date.now()); }
        if (was) clearTimeout(was.timer);
        settling.set(name, { at, timer: setTimeout(() => { settling.delete(name); server.ws.send('cs-motion:motion-changed', { name, at }); }, 300) });
      };
      const watched = (file: string) => {
        if (path.dirname(file) === STORYBOARDS_DIR && file.endsWith('.json')) server.ws.send('cs-motion:storyboard-changed', { name: path.basename(file, '.json') });
        const rel = path.relative(MOTION_DIR, file);
        if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return;
        const [top, ...inside] = rel.split(path.sep), name = inside.length ? top : top.endsWith('.json') ? top.slice(0, -5) : '';
        // a chat's own folders in a board's folder (.studio/ read-only, .scratch/ its frames and scripts) are not the video
        if (inside.some(p => p.startsWith('.'))) return;
        if (BOARD.test(name)) motion(name, file);
      };
      server.watcher.add(STORYBOARDS_DIR);
      server.watcher.on('change', watched);
      server.watcher.on('add', watched);
    },
  };
}
