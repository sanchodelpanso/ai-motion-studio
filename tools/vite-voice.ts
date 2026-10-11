import { MAX_DELIVERY_CHARS, QWEN_VOICES, SILERO_VOICES, engineOf, validVoice, type VoiceEngine } from '../src/voice/engines.ts';
import { rewriteNarration } from './narration-rewrite.ts';
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import type { VoiceStatus } from '../src/voice/api.ts';
import { measuredVoiceRun } from './voice-timing.ts';
import { boardVoiceScript, narrationClipId, voiceSource } from '../src/storyboard/narration.ts';
import { pickClips } from '../src/voice/script.ts';
import { serveFile } from './serve-file.ts';
import { readStoryboard } from './storyboard-store.ts';
import { readBody, sameOrigin } from './vite-claude.ts';
import { DEFAULT_VOICE, boardVoiceDir, cancelVoiceJob, englishVoices, readVoiceManifest, startVoiceJob, voiceJobStatus, voiceProblems, previewVoice, voicePreviewDir } from './voice.ts';

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

const BOARD = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const AUDIO = /^[a-z0-9][a-z0-9_.-]{0,180}\.wav$/i;

/**
 * A storyboard's voice-over, spoken by Kokoro from the storyboard's scene narration or the script saved with it
 * (doc.voice.source).
 *   GET  /api/voice/status?board=<name>   whether Kokoro is installed, its voices, the running job, the board's clips
 *   POST /api/voice/generate              {board, only?: [clip ids]} speak the board's clips, or only those ([] re-times and rebuilds the track)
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
            const engines = Object.fromEntries((['kokoro', 'qwen', 'silero'] as const).map(engine => {
              const problems = voiceProblems(engine);
              const voices = engine === 'qwen' ? QWEN_VOICES.map(v => v.id) : engine === 'silero' ? SILERO_VOICES.map(v => v.id) : englishVoices();
              return [engine, { ready: !problems.length, problems, voices }];
            })) as NonNullable<VoiceStatus['engines']>;
            const doc = BOARD.test(board) ? await readStoryboard(board).catch(() => null) : null;
            const selected = engines[engineOf(doc?.voice)];
            const status: VoiceStatus = {
              ...selected, engines, ...voiceJobStatus(),
              manifest: BOARD.test(board) ? await readVoiceManifest(boardVoiceDir(board)) : null,
            };
            return reply(res, 200, status);
          }
          if (url === '/api/voice/preview/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelVoiceJob(true) });
          if (url === '/api/voice/preview' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { engine?: VoiceEngine; voice?: string; speed?: number; instructions?: string };
            const engine = body.engine ?? 'kokoro';
            if (!['kokoro', 'qwen', 'silero'].includes(engine) || typeof body.voice !== 'string' || !validVoice(engine, body.voice)
              || typeof body.speed !== 'number' || !Number.isFinite(body.speed) || body.speed < 0.5 || body.speed > 2
              || (body.instructions !== undefined && (typeof body.instructions !== 'string' || body.instructions.length > MAX_DELIVERY_CHARS))) return reply(res, 400, { error: 'Choose a valid engine, voice, pace from 0.5 to 2, and delivery instructions up to 1000 characters.' });
            const problems = voiceProblems(engine);
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message} ${p.fix ?? ''}`).join(' ') });
            return reply(res, 200, await previewVoice({ engine, voice: body.voice, speed: body.speed, instructions: body.instructions }));
          }
          const previewFile = /^\/api\/voice\/preview\/([a-f0-9]{32})\.wav$/.exec(url);
          if (previewFile && (req.method === 'GET' || req.method === 'HEAD')) {
            const full = path.join(voicePreviewDir(previewFile[1]), 'preview.wav');
            if (!existsSync(full)) return reply(res, 404, { error: 'Generate this voice preview first.' });
            return await serveFile(req, res, full, 'audio/wav');
          }
          if (url === '/api/voice/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelVoiceJob() });
          if (url === '/api/voice/rewrite' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; scene?: string; prompt?: string };
            if (typeof body.board !== 'string' || !BOARD.test(body.board) || typeof body.scene !== 'string'
              || typeof body.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > 2000) return reply(res, 400, { error: 'Choose a section and describe the change in up to 2000 characters.' });
            return reply(res, 200, await rewriteNarration(await readStoryboard(body.board), body.scene, body.prompt.trim()));
          }
          if (url === '/api/voice/generate' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; only?: string[]; scene?: string };
            if (typeof body.board !== 'string' || !BOARD.test(body.board)) return reply(res, 400, { error: 'Say which storyboard.' });
            const doc = await readStoryboard(body.board);
            const problems = voiceProblems(engineOf(doc.voice));
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message}${p.fix ? ` Run: ${p.fix}` : ''}`).join(' ') });
            let script;
            try { script = boardVoiceScript(doc); } catch (e) { return reply(res, 422, { error: (e as Error).message }); }
            if (body.scene !== undefined) {
              const section = doc.scenes.find(s => s.id === body.scene);
              if (!section || voiceSource(doc) !== 'narration') return reply(res, 400, { error: 'Choose a narration section.' });
              body.only = section.narration.filter(n => 'say' in n).map(n => narrationClipId(section.id, n.id));
            }
            let clips;
            try { clips = Array.isArray(body.only) ? pickClips(script.clips, body.only.map(String)) : undefined; }
            catch (e) { return reply(res, 400, { error: (e as Error).message }); }
            // An empty list speaks nothing new: it lays the scenes out again from the audio there is and rebuilds the track.
            if (clips && !clips.length && (voiceSource(doc) !== 'narration' || body.scene !== undefined)) return reply(res, 400, { error: 'No clips to speak.' });
            const { voice, speed, fit, numbers, engine, instructions } = doc.voice ?? { voice: DEFAULT_VOICE, speed: 1, fit: undefined, numbers: true, engine: undefined, instructions: undefined };
            return reply(res, 202, startVoiceJob(doc.id, { script, clips, voice, speed, fit, numbers, engine, instructions, ...(voiceSource(doc) === 'narration' && { timing: measuredVoiceRun(doc) }) }));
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
