import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin, ViteDevServer } from 'vite';
import { serveFile } from './serve-file.ts';
import { sceneReference, validateScene } from '../src/engine/index.ts';
import { DATA_ROOT, NAME_PATTERN, ROOT, SCENES_DIR, backupScene, formatScene, listSceneHistory, listScenes, readSceneHistory, readSceneText, withSchema, writeSceneText } from './scene-store.ts';

export const APP_ID = 'cs-motion-studio';

function body(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; if (data.length > 5_000_000) reject(new Error('Body too large')); });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function binaryBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []; let size = 0;
    req.on('data', chunk => { const value = Buffer.from(chunk); size += value.length; if (size > 10_000_000) reject(new Error('File too large')); else chunks.push(value); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function send(res: ServerResponse, status: number, payload: unknown, type = 'application/json', headers: Record<string, string> = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', type);
  res.setHeader('Cache-Control', 'no-store');
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.end(typeof payload === 'string' ? payload : JSON.stringify(payload));
}

const etag = (text: string) => `"${createHash('sha1').update(text).digest('hex')}"`;

/**
 * Scene files in scenes/ are the shared source of truth: the studio edits them through
 * this API, Claude edits them through MCP or the file system, and every change is pushed
 * to open studios over Vite's websocket.
 */
export function scenesApi(): Plugin {
  return {
    name: 'cs-motion-scenes',
    configureServer(server: ViteDevServer) {
      const ownWrites = new Map<string, string>();
      const notify = (file: string, removed = false) => {
        if (path.dirname(file) !== SCENES_DIR || !file.endsWith('.json') || file.endsWith('scene.schema.json')) return;
        const name = path.basename(file, '.json');
        if (!NAME_PATTERN.test(name)) return;
        if (!removed) {
          try {
            const text = readFileSync(file, 'utf8');
            if (ownWrites.get(name) === text) return;
          } catch { return; }
        }
        server.ws.send('cs-motion:scene-changed', { name, removed });
      };
      server.watcher.add(SCENES_DIR);
      server.watcher.on('change', f => notify(f));
      server.watcher.on('add', f => notify(f));
      server.watcher.on('unlink', f => notify(f, true));

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (!url.pathname.startsWith('/api/')) return next();
        try {
          if (url.pathname === '/api/health') return send(res, 200, { app: APP_ID, root: ROOT, data: DATA_ROOT });
          if (url.pathname === '/api/reference') return send(res, 200, sceneReference(), 'text/markdown; charset=utf-8');
          if (url.pathname === '/api/assets/reference' && req.method === 'POST') {
            const original = String(req.headers['x-file-name'] ?? 'reference.png');
            const ext = path.extname(original).toLowerCase();
            if (!['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext)) return send(res, 400, { error: 'Use PNG, JPEG, WebP or GIF.' });
            const stem = path.basename(original, ext).toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'reference';
            const refs = path.join(SCENES_DIR, 'refs'); await mkdir(refs, { recursive: true });
            const file = `${stem}-${Date.now()}${ext}`;
            await writeFile(path.join(refs, file), await binaryBody(req));
            return send(res, 200, { path: `refs/${file}` });
          }
          if (url.pathname === '/api/scenes' && req.method === 'GET') return send(res, 200, await listScenes());
          const history = /^\/api\/scenes\/([^/]+)\/history$/.exec(url.pathname);
          if (history) {
            const name = decodeURIComponent(history[1]);
            if (!NAME_PATTERN.test(name)) return send(res, 400, { error: 'Invalid scene name' });
            if (req.method === 'GET') return send(res, 200, await listSceneHistory(name));
          }
          const checkpoint = /^\/api\/scenes\/([^/]+)\/checkpoint$/.exec(url.pathname);
          if (checkpoint && req.method === 'POST') {
            const name = decodeURIComponent(checkpoint[1]);
            if (!NAME_PATTERN.test(name)) return send(res, 400, { error: 'Invalid scene name' });
            const file = await backupScene(name);
            return send(res, 200, { ok: true, id: file ? path.basename(file) : null });
          }
          const version = /^\/api\/scenes\/([^/]+)\/history\/([^/]+)$/.exec(url.pathname);
          if (version && req.method === 'GET') {
            const name = decodeURIComponent(version[1]), id = decodeURIComponent(version[2]);
            if (!NAME_PATTERN.test(name)) return send(res, 400, { error: 'Invalid scene name' });
            return send(res, 200, await readSceneHistory(name, id));
          }
          const match = /^\/api\/scenes\/([^/]+)$/.exec(url.pathname);
          if (match) {
            const name = decodeURIComponent(match[1]);
            if (!NAME_PATTERN.test(name)) return send(res, 400, { error: 'Invalid scene name' });
            if (req.method === 'GET') { const text = await readSceneText(name); return send(res, 200, text, 'application/json', { ETag: etag(text) }); }
            if (req.method === 'PUT') {
              const doc = JSON.parse(await body(req));
              const validation = validateScene(doc);
              if (!validation.ok) return send(res, 422, validation);
              const text = formatScene(withSchema(doc));
              const expected = req.headers['if-match'];
              if (expected) {
                const current = await readSceneText(name).catch(() => '');
                if (current && expected !== etag(current)) return send(res, 409, { error: 'The scene changed on disk. Review the incoming version before saving again.' });
              }
              ownWrites.set(name, text);
              await writeSceneText(name, text);
              server.ws.send('cs-motion:scene-list', {});
              return send(res, 200, { ok: true, warnings: validation.warnings }, 'application/json', { ETag: etag(text) });
            }
          }
          send(res, 404, { error: 'Not found' });
        } catch (e) {
          const err = e as NodeJS.ErrnoException;
          send(res, err.code === 'ENOENT' ? 404 : 500, { error: err.message });
        }
      });
    },
  };
}

/** The folders of the work that pages load as files: /renders/library/…, /scenes/refs/… */
const DATA_PREFIXES = ['/scenes/', '/renders/', '/library/', '/blender/', '/storyboards/'];
const TYPES: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.json': 'application/json', '.glb': 'model/gltf-binary',
  '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.srt': 'application/x-subrip',
};

/**
 * With the work in a folder of its own (CS_MOTION_DATA, the desktop app), its files are served from there, as
 * the checkout's are by Vite itself when the two are one.
 */
export function dataFiles(): Plugin {
  return {
    name: 'cs-motion-data-files',
    configureServer(server: ViteDevServer) {
      if (DATA_ROOT === ROOT) return;
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        let pathname: string;
        try { pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname); } catch { return next(); }
        if (!DATA_PREFIXES.some(p => pathname.startsWith(p))) return next();
        const file = path.resolve(DATA_ROOT, `.${pathname}`);
        if (!file.startsWith(DATA_ROOT + path.sep) || !existsSync(file) || !statSync(file).isFile()) return next();
        serveFile(req, res, file, TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream').catch(next);
      });
    },
  };
}
