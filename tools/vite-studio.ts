import { existsSync, statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin, ViteDevServer } from 'vite';
import { serveFile } from './serve-file.ts';
import { DATA_ROOT, ROOT, SCENES_DIR } from './scene-store.ts';

export const APP_ID = 'cs-motion-studio';

function binaryBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []; let size = 0;
    req.on('data', chunk => { const value = Buffer.from(chunk); size += value.length; if (size > 10_000_000) reject(new Error('File too large')); else chunks.push(value); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function send(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

/**
 * The dev server's own routes, which every page and tool can count on without the API process: what it is
 * (/api/health, so a tool finds the studio of this checkout), and a reference picture uploaded into scenes/refs/.
 */
export function studioApi(): Plugin {
  return {
    name: 'cs-motion-studio',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (!url.pathname.startsWith('/api/')) return next();
        try {
          if (url.pathname === '/api/health') return send(res, 200, { app: APP_ID, root: ROOT, data: DATA_ROOT });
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
          send(res, 404, { error: 'Not found' });
        } catch (e) {
          send(res, 500, { error: (e as Error).message });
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
