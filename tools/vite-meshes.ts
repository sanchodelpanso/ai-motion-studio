import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { TRELLIS_QUALITIES, type TrellisQuality } from '../src/generator/trellis.ts';
import { deleteMesh, imageType, listMeshes, saveMesh } from './mesh-store.ts';
import { cancelTrellisJob, startTrellisJob, trellisStatus } from './trellis.ts';
import { readBody, sameOrigin } from './vite-claude.ts';

const MAX_GLB = 200_000_000;

function readBinary(req: IncomingMessage, limit: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => { size += chunk.length; if (size > limit) { reject(Object.assign(new Error('File too large'), { status: 413 })); req.destroy(); } else chunks.push(chunk); });
    req.on('end', () => { const b = Buffer.concat(chunks); resolve(new Uint8Array(b.buffer, b.byteOffset, b.byteLength)); });
    req.on('error', reject);
  });
}

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

/**
 * /api/meshes: the mesh library in scenes/models/ and TRELLIS.2 builds.
 *   GET    /api/meshes            list GLBs with their size and source
 *   GET    /api/meshes/status     is TRELLIS.2 ready, what is missing, the running build
 *   POST   /api/meshes/generate   {image (base64), label, quality, seed?} starts a build
 *   POST   /api/meshes/cancel     stops the running build
 *   POST   /api/meshes/import     GLB body (X-File-Name header) adds a file to the library
 *   DELETE /api/meshes/<name>     removes a file and its picture
 */
export function meshesApi(): Plugin {
  return {
    name: 'cs-motion-meshes',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (url !== '/api/meshes' && !url.startsWith('/api/meshes/')) return next();
        // Builds use minutes of GPU time and write files, so only this server's own pages may ask.
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          if (url === '/api/meshes' && req.method === 'GET') return reply(res, 200, await listMeshes());
          if (url === '/api/meshes/status' && req.method === 'GET') return reply(res, 200, trellisStatus());
          if (url === '/api/meshes/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelTrellisJob() });
          if (url === '/api/meshes/generate' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { image?: unknown; label?: unknown; quality?: unknown; seed?: unknown };
            if (typeof body.image !== 'string' || !body.image) return reply(res, 400, { error: 'Attach a picture of the object.' });
            const image = Buffer.from(body.image.replace(/^data:[^,]*,/, ''), 'base64');
            const bytes = new Uint8Array(image.buffer, image.byteOffset, image.byteLength);
            if (!imageType(bytes)) return reply(res, 400, { error: 'Use a PNG, JPEG or WebP picture.' });
            const quality = TRELLIS_QUALITIES.some(q => q.id === body.quality) ? body.quality as TrellisQuality : 'standard';
            const status = trellisStatus();
            if (!status.ready) return reply(res, 412, { error: status.problems.map(p => p.message).join(' ') });
            const label = typeof body.label === 'string' && body.label.trim() ? body.label.trim().slice(0, 80) : 'model';
            const seed = typeof body.seed === 'number' && Number.isFinite(body.seed) ? body.seed : undefined;
            return reply(res, 202, startTrellisJob({ image: bytes, label, quality, seed }));
          }
          if (url === '/api/meshes/import' && req.method === 'POST') {
            const name = decodeURIComponent(String(req.headers['x-file-name'] ?? 'model.glb'));
            const label = name.replace(/\.glb$/i, '').replace(/[-_]+/g, ' ').trim() || 'model';
            return reply(res, 200, await saveMesh({ glb: await readBinary(req, MAX_GLB), label, source: 'import' }));
          }
          const one = /^\/api\/meshes\/([^/]+)$/.exec(url);
          if (one && req.method === 'DELETE') {
            await deleteMesh(decodeURIComponent(one[1]));
            return reply(res, 200, { ok: true });
          }
          reply(res, 404, { error: 'Not found' });
        } catch (e) {
          const err = e as Error & { status?: number };
          reply(res, err.status ?? (err instanceof SyntaxError || /GLB|glTF/.test(err.message) ? 400 : 500), { error: err.message });
        }
      });
    },
  };
}
