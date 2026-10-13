import { existsSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';
import type { SoundProvider } from '../src/sound/api.ts';
import { during } from './activity.ts';
import { apiKey } from './api-keys.ts';
import { hold } from './busy.ts';
import { boardSoundDir, EFFECTS_MODEL, ELEVEN_EFFECTS_MODEL, ELEVEN_MUSIC_MODEL, generateEffect, generateMusic, MUSIC_MODEL, readSoundManifest, removeSound, saveSoundSettings, soundProblems, uploadSound, useMusic } from './sound.ts';
import { serveFile } from './serve-file.ts';
import { readStoryboard } from './storyboard-store.ts';
import { readBody, sameOrigin } from './vite-claude.ts';

const BOARD = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const AUDIO = /^(music\.(?:mp3|wav|m4a|aac|ogg|flac)|(?:music|effects)\/[a-z0-9_-]+\.(?:mp3|wav|m4a|aac|ogg|flac))$/i;
const TYPES: Record<string, string> = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', flac: 'audio/flac' };
const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body));
};
const bodyBytes = async (req: IncomingMessage) => {
  const chunks: Buffer[] = []; let size = 0;
  for await (const part of req as AsyncIterable<Buffer>) { size += part.length; if (size > 100 * 1024 * 1024) throw Object.assign(new Error('Audio upload is larger than 100 MB.'), { status: 413 }); chunks.push(part); }
  return Buffer.concat(chunks);
};

export function soundApi(): Plugin {
  return { name: 'cs-motion-sound', configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const [url, query = ''] = (req.url ?? '').split('?');
      if (!url.startsWith('/api/sound/')) return next();
      if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
      try {
        if (url === '/api/sound/status' && req.method === 'GET') {
          const board = new URLSearchParams(query).get('board') ?? '';
          if (!BOARD.test(board)) return reply(res, 400, { error: 'Say which storyboard.' });
          const localProblems = soundProblems(), elevenProblem = apiKey('elevenlabs') ? undefined : 'Add your ElevenLabs API key in Settings (⚙).';
          const ready = !localProblems.length || !elevenProblem;
          return reply(res, 200, {
            ready, ...(!ready && { problem: 'Set up a local or ElevenLabs generator. Uploads work without either.' }), musicModel: MUSIC_MODEL, effectsModel: EFFECTS_MODEL,
            providers: {
              local: { ready: !localProblems.length, ...(localProblems.length && { problem: localProblems.join(' ') }), musicModel: MUSIC_MODEL, effectsModel: EFFECTS_MODEL },
              elevenlabs: { ready: !elevenProblem, ...(elevenProblem && { problem: elevenProblem }), musicModel: ELEVEN_MUSIC_MODEL, effectsModel: ELEVEN_EFFECTS_MODEL },
            },
            manifest: await readSoundManifest(board),
          });
        }
        if (url === '/api/sound/upload' && req.method === 'POST') {
          const q = new URLSearchParams(query), board = q.get('board') ?? '', kind = q.get('kind');
          if (!BOARD.test(board) || (kind !== 'music' && kind !== 'effect')) return reply(res, 400, { error: 'Choose a storyboard and music or effect.' });
          const cue = q.get('cue');
          return reply(res, 200, await uploadSound(await readStoryboard(board), kind, await bodyBytes(req), String(req.headers['content-type'] ?? q.get('type') ?? ''), q.get('name') ?? 'audio', {
            ...(q.get('scene') && { scene: q.get('scene')! }), ...(cue !== null && { cue: Number(cue) }), ...(q.get('prompt') && { prompt: q.get('prompt')! }),
          }));
        }
        if (['/api/sound/music', '/api/sound/effect', '/api/sound/settings', '/api/sound/remove', '/api/sound/use'].includes(url) && req.method === 'POST') {
          const body = JSON.parse(await readBody(req)) as Record<string, unknown>, board = body.board;
          if (typeof board !== 'string' || !BOARD.test(board)) return reply(res, 400, { error: 'Say which storyboard.' });
          const doc = await readStoryboard(board);
          const provider = body.provider as SoundProvider;
          if ((url === '/api/sound/music' || url === '/api/sound/effect') && provider !== 'local' && provider !== 'elevenlabs') return reply(res, 400, { error: 'Choose local or ElevenLabs generation.' });
          if (url === '/api/sound/music') {
            if (typeof body.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > 4100) return reply(res, 400, { error: 'Describe the music in up to 4100 characters.' });
            const title = provider === 'local' ? 'Generating background music locally' : 'Generating background music with ElevenLabs';
            // A section's track is as long as it asks (ED-10); the whole video's otherwise.
            const seconds = body.seconds === undefined ? doc.duration : Number(body.seconds);
            if (!(Number.isFinite(seconds) && seconds > 0 && seconds <= 3600)) return reply(res, 400, { error: 'Say how many seconds of music to make.' });
            return reply(res, 200, await hold(during(board, title, () => generateMusic(doc, body.prompt!.toString().trim(), provider, seconds, body.section === true))));
          }
          if (url === '/api/sound/effect') {
            if (typeof body.scene !== 'string' || !Number.isInteger(body.cue) || typeof body.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > 1000) return reply(res, 400, { error: 'Choose a sound cue and describe the effect.' });
            const title = provider === 'local' ? 'Generating a sound effect locally' : 'Generating a sound effect with ElevenLabs';
            return reply(res, 200, await hold(during(board, title, () => generateEffect(doc, body.scene as string, body.cue as number, body.prompt!.toString().trim(), provider))));
          }
          if (url === '/api/sound/settings') {
            const music = Number(body.musicVolume), effects = Number(body.effectsVolume);
            if (![music, effects].every(v => Number.isFinite(v) && v >= 0 && v <= 2)) return reply(res, 400, { error: 'Sound volumes must be between 0 and 2.' });
            return reply(res, 200, await saveSoundSettings(board, music, effects));
          }
          if (url === '/api/sound/use') {
            if (typeof body.file !== 'string') return reply(res, 400, { error: 'Choose a track of the library.' });
            return reply(res, 200, await useMusic(board, body.file));
          }
          if ((body.kind !== 'music' && body.kind !== 'effect') || (body.kind === 'effect' && typeof body.id !== 'string') || (body.id !== undefined && typeof body.id !== 'string')) return reply(res, 400, { error: 'Choose music or an effect to remove.' });
          return reply(res, 200, await removeSound(board, body.kind, body.id as string | undefined));
        }
        const file = /^\/api\/sound\/([^/]+)\/(.+)$/.exec(url);
        if (file && (req.method === 'GET' || req.method === 'HEAD')) {
          const board = decodeURIComponent(file[1]), name = file[2].split('/').map(decodeURIComponent).join('/');
          if (!BOARD.test(board) || !AUDIO.test(name)) return reply(res, 400, { error: 'Not a sound file.' });
          const full = path.join(boardSoundDir(board), name);
          if (!existsSync(full)) return reply(res, 404, { error: 'No such sound file.' });
          return serveFile(req, res, full, TYPES[path.extname(name).slice(1).toLowerCase()] ?? 'application/octet-stream');
        }
        reply(res, 404, { error: 'Not found' });
      } catch (e) {
        const err = e as NodeJS.ErrnoException & { status?: number };
        reply(res, err.status ?? (err.code === 'ENOENT' ? 404 : err instanceof SyntaxError ? 400 : 500), { error: err.code === 'ENOENT' ? 'No such storyboard.' : err.message });
      }
    });
  } };
}
