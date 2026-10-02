import { existsSync } from 'node:fs';
import path from 'node:path';
import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import type { VoiceStatus } from '../src/voice/api.ts';
import { boardVoiceScript } from '../src/storyboard/narration.ts';
import { pickClips } from '../src/voice/script.ts';
import { serveFile } from './serve-file.ts';
import { readStoryboard } from './storyboard-store.ts';
import { readBody, sameOrigin } from './vite-claude.ts';
import { DEFAULT_VOICE, boardVoiceDir, cancelVoiceJob, englishVoices, readVoiceManifest, startVoiceJob, voiceJobStatus, voiceProblems } from './voice.ts';

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

const BOARD = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const AUDIO = /^[a-z0-9][a-z0-9_.-]{0,80}\.wav$/i;

/**
 * A storyboard's voice-over, spoken by Kokoro from the storyboard's scene narration or the script saved with it
 * (doc.voice.source).
 *   GET  /api/voice/status?board=<name>   whether Kokoro is installed, its voices, the running job, the board's clips
 *   POST /api/voice/generate              {board, only?: [clip ids]} speak the board's clips, or only those
 *   POST /api/voice/cancel                stop the running job
 *   GET  /api/voice/<board>/<file>.wav    a clip or the whole track, from renders/voice/<board>/
 */
export function voiceApi(): Plugin {
  return {
    name: 'cs-motion-voice',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [url, query] = (req.url ?? '').split('?');
        if (!url.startsWith('/api/voice/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          if (url === '/api/voice/status' && req.method === 'GET') {
            const board = new URLSearchParams(query ?? '').get('board') ?? '';
            const problems = voiceProblems();
            const status: VoiceStatus = {
              ready: !problems.length, problems, voices: englishVoices(), ...voiceJobStatus(),
              manifest: BOARD.test(board) ? await readVoiceManifest(boardVoiceDir(board)) : null,
            };
            return reply(res, 200, status);
          }
          if (url === '/api/voice/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelVoiceJob() });
          if (url === '/api/voice/generate' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; only?: string[] };
            if (typeof body.board !== 'string' || !BOARD.test(body.board)) return reply(res, 400, { error: 'Say which storyboard.' });
            const problems = voiceProblems();
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message}${p.fix ? ` Run: ${p.fix}` : ''}`).join(' ') });
            const doc = await readStoryboard(body.board);
            let script;
            try { script = boardVoiceScript(doc); } catch (e) { return reply(res, 422, { error: (e as Error).message }); }
            let clips;
            try { clips = Array.isArray(body.only) ? pickClips(script.clips, body.only.map(String)) : undefined; }
            catch (e) { return reply(res, 400, { error: (e as Error).message }); }
            if (clips && !clips.length) return reply(res, 400, { error: 'No clips to speak.' });
            const { voice, speed, fit, numbers } = doc.voice ?? { voice: DEFAULT_VOICE, speed: 1, fit: undefined, numbers: true };
            return reply(res, 202, startVoiceJob(doc.id, { script, clips, voice, speed, fit, numbers }));
          }
          const file = /^\/api\/voice\/([^/]+)\/([^/]+)$/.exec(url);
          if (file && (req.method === 'GET' || req.method === 'HEAD')) {
            const board = decodeURIComponent(file[1]), name = decodeURIComponent(file[2]);
            if (!BOARD.test(board) || !AUDIO.test(name)) return reply(res, 400, { error: 'Not a voice-over file.' });
            const full = path.join(boardVoiceDir(board), name);
            if (!existsSync(full)) return reply(res, 404, { error: 'Not spoken yet.' });
            return await serveFile(req, res, full, 'audio/wav');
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
