import { existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite';
import type { VideoRequest } from '../src/voice/api.ts';
import { serveFile } from './serve-file.ts';
import { appendVideo, cancelVideo, finishVideo, listVideos, startVideo, VIDEO_DIR } from './video-export.ts';
import { listSheets, removeSheets, revealSheets, saveSheetFile, sheetPath, startSheets } from './frame-sheets.ts';
import { readBinaryBody, readBody, reply, sameOrigin } from './http.ts';

const BOARD = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const FILE = /^[a-z0-9][a-z0-9_.-]{0,120}\.(mp4|srt)$/;

/**
 * Exporting a storyboard as a video. The page encodes the frames; this side stores them and muxes the MP4.
 *   POST /api/video/start               VideoRequest → {id}
 *   POST /api/video/<id>/chunk          encoded H.264 (Annex B), appended in the order sent
 *   POST /api/video/<id>/finish         mux with the voice-over and subtitles → VideoFile
 *   POST /api/video/<id>/cancel
 *   GET  /api/video/files?board=<name>  exported videos, newest first
 *   GET  /api/video/file/<name>         an exported .mp4 or .srt from renders/video/
 *   DELETE /api/video/file/<name>.mp4   delete an exported video, and its .srt
 * Key-frame sheets for a visual review (tools/frame-sheets.ts): the page draws them, this side keeps them.
 *   POST /api/video/sheets/start                {board, label, dub?} → {folder, cues} (cues null without a current voice-over)
 *   GET  /api/video/sheets?board=<name>         its exports, newest first
 *   PUT  /api/video/sheets/<folder>/<file>      a sheet (.jpg) or the narration (.txt), written whole
 *   GET  /api/video/sheets/<folder>/<file>
 *   POST /api/video/sheets/<folder>/reveal      open the folder in the Finder
 *   DELETE /api/video/sheets/<folder>
 */
export function videoApi(): Plugin {
  return {
    name: 'cs-motion-video',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [url, query] = (req.url ?? '').split('?');
        if (!url.startsWith('/api/video/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          if (url === '/api/video/sheets/start' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown; label?: unknown; dub?: unknown };
            if (typeof body.board !== 'string' || !BOARD.test(body.board)) return reply(res, 400, { error: 'Say which storyboard.' });
            return reply(res, 200, await startSheets(body.board, typeof body.label === 'string' ? body.label : body.board, typeof body.dub === 'string' ? body.dub : undefined));
          }
          if (url === '/api/video/sheets' && req.method === 'GET') {
            const board = new URLSearchParams(query ?? '').get('board') ?? '';
            return reply(res, 200, BOARD.test(board) ? await listSheets(board) : []);
          }
          const sheets = /^\/api\/video\/sheets\/([^/]+)(?:\/([^/]+))?$/.exec(url);
          if (sheets) {
            const folder = decodeURIComponent(sheets[1]), file = sheets[2] && decodeURIComponent(sheets[2]);
            if (!file && req.method === 'DELETE') { await removeSheets(folder); return reply(res, 200, { ok: true }); }
            if (file === 'reveal' && req.method === 'POST') { revealSheets(folder); return reply(res, 200, { ok: true }); }
            if (file && req.method === 'PUT') return reply(res, 200, await saveSheetFile(folder, file, await readBinaryBody(req, 30_000_000)));
            if (file && (req.method === 'GET' || req.method === 'HEAD')) {
              const full = sheetPath(folder, file);
              if (!existsSync(full)) return reply(res, 404, { error: 'No such sheet.' });
              return await serveFile(req, res, full, file.endsWith('.jpg') ? 'image/jpeg' : 'text/plain; charset=utf-8');
            }
            return reply(res, 404, { error: 'Not found' });
          }
          if (url === '/api/video/start' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as Partial<VideoRequest>;
            if (typeof body.board !== 'string' || !BOARD.test(body.board)) return reply(res, 400, { error: 'Say which storyboard.' });
            const request: VideoRequest = {
              board: body.board, width: Number(body.width), height: Number(body.height), fps: Number(body.fps),
              from: Number(body.from), to: Number(body.to), subtitles: body.subtitles === true,
              label: typeof body.label === 'string' ? body.label.slice(0, 80) : body.board,
              ...(typeof body.volume === 'number' && { volume: body.volume }),
              music: body.music === true, effects: body.effects === true, ...(body.review === true && { review: true }),
              ...(Array.isArray(body.segments) && { segments: body.segments.slice(0, 12).map(g => ({ from: Number(g?.from), to: Number(g?.to), ...(Number(g?.fade) > 0 && { fade: Math.min(1.5, Number(g.fade)) }) })) }),
            };
            if (typeof body.loop === 'string' && request.segments) request.loop = body.loop;
            if (request.segments?.some(g => !(g.from >= 0) || !(g.to > g.from))) return reply(res, 400, { error: 'Each segment runs from a second of the storyboard to a later one.' });
            return reply(res, 200, await startVideo(request));
          }
          if (url === '/api/video/files' && req.method === 'GET') {
            const board = new URLSearchParams(query ?? '').get('board') ?? '';
            return reply(res, 200, BOARD.test(board) ? await listVideos(board) : []);
          }
          const file = /^\/api\/video\/file\/([^/]+)$/.exec(url);
          if (file && req.method === 'DELETE') {
            const name = decodeURIComponent(file[1]);
            if (!FILE.test(name) || !name.endsWith('.mp4')) return reply(res, 400, { error: 'Not an exported video.' });
            await Promise.all([name, name.replace(/\.mp4$/, '.srt')].map(f => rm(path.join(VIDEO_DIR, f), { force: true })));
            return reply(res, 200, { ok: true });
          }
          if (file && (req.method === 'GET' || req.method === 'HEAD')) {
            const name = decodeURIComponent(file[1]);
            if (!FILE.test(name)) return reply(res, 400, { error: 'Not an exported file.' });
            const full = path.join(VIDEO_DIR, name);
            if (!existsSync(full)) return reply(res, 404, { error: 'No such video.' });
            return await serveFile(req, res, full, name.endsWith('.mp4') ? 'video/mp4' : 'application/x-subrip');
          }
          const action = /^\/api\/video\/([a-z0-9]+)\/(chunk|finish|cancel)$/.exec(url);
          if (action && req.method === 'POST') {
            const [, id, verb] = action;
            if (verb === 'chunk') return reply(res, 200, await appendVideo(id, req));
            if (verb === 'finish') return reply(res, 200, await finishVideo(id));
            return reply(res, 200, await cancelVideo(id));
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
