import path from 'node:path';
import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { BLOCKING_AT, MAX_BLOCKING_CHARS, type ShotEngine, type ShotRequest } from '../src/storyboard/api.ts';
import { carryProduction, checkStoryboard, mergeStoryboard, type StoryboardPatch } from '../src/storyboard/types.ts';
import { readBody, sameOrigin } from './vite-claude.ts';
import { startShotJob, cancelShotJob, shotJobStatus } from './shot-job.ts';
import { STORYBOARDS_DIR, listStoryboards, readStoryboard, updateStoryboard } from './storyboard-store.ts';

const ENGINES: ShotEngine[] = ['ollama', 'claude', 'codex'];

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

const png = (dataUrl: string) => Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');

/**
 * Storyboards and the 3D shots built from their scenes.
 *   GET   /api/storyboards               every storyboard in storyboards/
 *   GET   /api/storyboards/<name>        one storyboard
 *   PUT   /api/storyboards/<name>        import a (newer cut of a) storyboard; production state carries over
 *   PATCH /api/storyboards/<name>        {look?, shots?: {<scene id>: {...}}} change the look or a shot
 *   GET   /api/shots/status?since=N      the running shot build and its events after N, and the last result
 *   POST  /api/shots/build               ShotRequest: build or revise one scene's shot
 *   POST  /api/shots/cancel              stop the running build
 * Open pages hear `cs-motion:storyboard-changed` whenever a storyboard file changes.
 */
export function storyboardApi(): Plugin {
  return {
    name: 'cs-motion-storyboards',
    configureServer(server) {
      const changed = (name: string) => server.ws.send('cs-motion:storyboard-changed', { name });
      const watched = (file: string) => { if (path.dirname(file) === STORYBOARDS_DIR && file.endsWith('.json')) changed(path.basename(file, '.json')); };
      server.watcher.add(STORYBOARDS_DIR);
      server.watcher.on('change', watched);
      server.watcher.on('add', watched);

      server.middlewares.use(async (req, res, next) => {
        const [url, query] = (req.url ?? '').split('?');
        if (!url.startsWith('/api/storyboards') && !url.startsWith('/api/shots/')) return next();
        // A build runs a language model and writes files, and a storyboard is the brief it follows: only this
        // server's own pages may ask for either.
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          if (url === '/api/storyboards' && req.method === 'GET') return reply(res, 200, await listStoryboards());
          const board = /^\/api\/storyboards\/([^/]+)$/.exec(url);
          if (board) {
            const name = decodeURIComponent(board[1]);
            if (req.method === 'GET') return reply(res, 200, await readStoryboard(name));
            if (req.method === 'PUT') {
              const { doc, errors } = checkStoryboard(JSON.parse(await readBody(req)));
              if (!doc) return reply(res, 422, { error: errors.join(' ') });
              const saved = await updateStoryboard(name, previous => carryProduction(doc, previous));
              return reply(res, 200, saved.doc);
            }
            if (req.method === 'PATCH') {
              const patch = JSON.parse(await readBody(req)) as StoryboardPatch;
              const saved = await updateStoryboard(name, doc => {
                if (!doc) throw Object.assign(new Error(`No storyboard "${name}".`), { status: 404 });
                const unknown = Object.keys(patch.shots ?? {}).filter(id => !doc.scenes.some(s => s.id === id));
                if (unknown.length) throw Object.assign(new Error(`No scene ${unknown.map(id => `"${id}"`).join(', ')} in "${name}".`), { status: 400 });
                return mergeStoryboard(doc, { ...(patch.look && { look: patch.look }), ...(patch.shots && { shots: patch.shots }) });
              });
              return reply(res, 200, saved.doc);
            }
          }
          if (url === '/api/shots/status' && req.method === 'GET') {
            const since = Number(new URLSearchParams(query ?? '').get('since') ?? 0);
            return reply(res, 200, shotJobStatus(Number.isFinite(since) ? since : 0));
          }
          if (url === '/api/shots/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelShotJob() });
          if (url === '/api/shots/build' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as Partial<ShotRequest>;
            if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude or codex.' });
            if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
            if (typeof body.board !== 'string' || typeof body.scene !== 'string') return reply(res, 400, { error: 'Say which storyboard scene to build.' });
            const doc = await readStoryboard(body.board);
            const index = doc.scenes.findIndex(s => s.id === body.scene);
            if (index < 0) return reply(res, 404, { error: `No scene "${body.scene}" in "${body.board}".` });
            const blocking = body.blocking ?? [];
            if (!Array.isArray(blocking) || blocking.length > BLOCKING_AT.length || !blocking.every(b => typeof b === 'string' && b.startsWith('data:image/png;base64,') && b.length <= MAX_BLOCKING_CHARS)) {
              return reply(res, 400, { error: `Send at most ${BLOCKING_AT.length} blocking frames, as PNG data URLs.` });
            }
            const studioUrl = server.resolvedUrls?.local[0]?.replace(/\/$/, '');
            const stopped = typeof body.continues === 'number' ? doc.scenes[index].shot?.runs?.find(r => r.at === body.continues) : undefined;
            if (body.continues !== undefined && !stopped) return reply(res, 404, { error: 'That run is not in this shot\'s history.' });
            return reply(res, 202, startShotJob({
              doc, index, engine: body.engine as ShotEngine, model: body.model,
              ...(typeof body.effort === 'string' && { effort: body.effort }),
              direction: typeof body.direction === 'string' ? body.direction.slice(0, 4000) : '',
              fresh: body.fresh === true,
              ...(stopped && { continues: stopped.at, continuing: { direction: stopped.direction, error: stopped.error ?? '', steps: stopped.steps ?? [] } }),
              blocking: blocking.map((b, i) => ({ at: BLOCKING_AT[i], image: png(b) })),
              ...(typeof body.vision === 'boolean' && { vision: body.vision }),
              ...(typeof body.numCtx === 'number' && { numCtx: body.numCtx }),
              ...(studioUrl && { studioUrl }),
              onRecorded: changed,
            }));
          }
          reply(res, 404, { error: 'Not found' });
        } catch (e) {
          const err = e as NodeJS.ErrnoException & { status?: number };
          reply(res, err.status ?? (err.code === 'ENOENT' ? 404 : err instanceof SyntaxError ? 400 : 500), { error: err.code === 'ENOENT' ? 'No such storyboard.' : err.message });
        }
      });
    },
  };
}
