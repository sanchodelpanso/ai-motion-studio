import { cloneSummary } from './voice-clone.ts';
import { CLONED_VOICE, MAX_DELIVERY_CHARS, modelOf, QWEN_VOICES, SILERO_VOICES, VOICE_ENGINES, XTTS_VOICES, engineOf, validVoice, type VoiceEngine } from '../src/voice/engines.ts';
import { isElevenSettings } from '../src/storyboard/types.ts';
import { elevenQuota, elevenVoices } from './voice-eleven.ts';
import { performRecording, studioCatalog, studioVoiceIds } from './voice-voicestudio.ts';
import { rewriteNarration } from './narration-rewrite.ts';
import { translateNarration } from './narration-translate.ts';
import { dubScript, dubbedBoard, dubToSpeak } from '../src/storyboard/dub.ts';
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import type { VoiceStatus } from '../src/voice/api.ts';
import { measuredVoiceRun } from './voice-timing.ts';
import { afterVoiceRun } from './edit-commit.ts';
import { boardVoiceScript, narrationClipId, voiceSource } from '../src/storyboard/narration.ts';
import { pickClips, speakable } from '../src/voice/script.ts';
import { directionOf } from '../src/voice/emotion.ts';
import { serveFile } from './serve-file.ts';
import { buildEmotionLibrary, emotionLibrary, makeEmotionPreview, stopEmotionLibrary } from './voice-emotion.ts';
import { readStoryboard } from './storyboard-store.ts';
import { readBinaryBody, readBody, reply, sameOrigin } from './http.ts';
import { CLIP_ID, addSceneTake, addTake, editTake, readRecordings, takePath } from './voice-record.ts';
import { alignLines } from './voice-align.ts';
import { noiseOf, startCleaning, startRestoring } from './voice-clean.ts';
import type { NoiseVerdict } from '../src/voice/noise.ts';
import { takeInUse, type RecordedLine, type TakeEdit } from '../src/voice/recording.ts';
import { conversionKey, convertTakes, convertedPath } from './voice-convert.ts';
import { decodeWav, encodeWav } from './wav.ts';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { DEFAULT_VOICE, boardVoiceDir, convertProblems, dubVoiceDir, cancelVoiceJob, englishVoices, readVoiceManifest, startVoiceJob, voiceJobStatus, voiceProblems, previewVoice, voicePreviewDir, voiceReference, xttsPython } from './voice.ts';

const BOARD = /^[a-z0-9][a-z0-9_-]{0,47}$/;
// A dub's clips are in its own folder (dubs/<id>/) inside the board's; a cleaned clip's audio as it came is in raw/ beside it.
const AUDIO = /^(?:dubs\/[a-z0-9-]{2,12}\/|shorts\/[a-z0-9]{4,24}\/)?(?:raw\/)?[a-z0-9][a-z0-9_.-]{0,180}\.wav$/i;

const DUB = /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/;
/** The noisiest first. */
const VERDICTS: string[] = ['noisy', 'slight', 'clean'] satisfies NoiseVerdict[];

/**
 * A storyboard's voice-over, spoken by Kokoro from the storyboard's scene narration or the script saved with it
 * (doc.voice.source).
 *   GET  /api/voice/status?board=<name>   whether Kokoro is installed, its voices, the running job, the board's clips
 *   POST /api/voice/generate              {board, only?: [clip ids]} speak the board's clips, or only those ([] re-times and rebuilds the track)
 *                                         a narration board's clip id is the scene id, two underscores, the part id: "never-hand-back__p2001", not the part id alone
 *   POST /api/voice/cancel                stop the running job
 *   GET  /api/voice/<board>/<file>.wav    a clip or the whole track, from renders/voice/<board>/ (a dub's: dubs/<id>/<file>.wav, a Short's loop: shorts/<id>/<file>.wav)
 *   POST /api/voice/dub/generate          {board, dub, scene? | only?: [clip ids]} speak a dub's sentences still to speak
 *   POST /api/voice/dub/translate         {board, dub, scenes: [ids], language?} those scenes' narration in the dub's language
 *   GET  /api/voice/noise?board=<name>    how noisy each clip is in its pauses, under its own speech in dB: {summary: {noisy, slight, clean, cleaned, total}, clips:
 *                                         [{id, verdict "noisy" | "slight" | "clean", level, kind "hiss" | "tone", pauses, cleaned?}]}, the noisiest first; &verdict=noisy
 *                                         for those as noisy or noisier, &limit=20 for the first ones, &dub=<id> for a dub's
 *   POST /api/voice/noise/clean           {board, clips?: [clip ids] | verdict?: "noisy" (default) | "slight", dub?} take the noise out of those clips (or of every clip that
 *                                         noisy or noisier) as a job: same length, same word times, the audio as it came kept in raw/
 *   POST /api/voice/noise/restore         {board, clips?, dub?} put cleaned clips back as they came (all of them when none are named)
 *   GET  /api/voice/eleven/voices         the ElevenLabs account's voices
 *   GET  /api/voice/eleven/quota          ElevenLabs characters used and allowed this period
 *   GET  /api/voice/voicestudio/voices    the VoiceStudio app's saved voice profiles and speech engines
 * An ElevenLabs run spends characters, so /generate takes the most it may spend ({budget}) and, for a retake,
 * the clips to speak as a new take ({newTake}).
 *
 * The narrator's own recordings (the `mic` engine, tools/voice-record.ts); /generate then places the take in use of
 * each line recorded for its words, and the lines not recorded keep the audio they have:
 *   GET  /api/voice/record/takes?board=<name>                 every line's takes
 *   POST /api/voice/record/take?board=<name>&clip=<id>        a 16-bit mono WAV body, its words in X-Line-Text: a new take
 *   POST /api/voice/record/scene?board=<name>&scene=<id>     a section read in one take (WAV body), its line ids in X-Lines and the narrator's
 *                                                             marks in X-Marks (JSON): cut into the lines, a new take of each
 *   POST /api/voice/record/edit                               {board, clip, take, use?, trim?, discarded?, text?}
 *   GET  /api/voice/record/<board>/<clip>/<take>.wav          a take as recorded
 *   POST /api/voice/record/convert                            {board, clip, take, budget?} that take heard in the voice of doc.voice.convert
 *   GET  /api/voice/record/<board>/<clip>/<take>.<key>.wav    a take heard in another voice
 * With doc.voice.convert, /generate places every take heard in that voice (speech to speech, tools/voice-convert.ts);
 * ElevenLabs bills that by the minute, so the run says how many credits it may spend.
 */
/** A take each line plays, whatever its words now: the narrator's voice, for OpenVoice to hear. */
const narratorTakes = (lines: Record<string, RecordedLine>) => Object.entries(lines).flatMap(([clip, line]) => {
  const kept = line.takes.filter(t => !t.discarded), take = kept.find(t => t.take === line.use) ?? kept.at(-1);
  return take ? [{ clip, take }] : [];
});
export function voiceApi(): Plugin {
  return {
    name: 'cs-motion-voice',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [url, query] = (req.url ?? '').split('?');
        if (!url.startsWith('/api/voice/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          // Whether VoiceStudio is open, and its voices, as of now: voiceProblems reads them without waiting.
          if (/^\/api\/voice\/(?:status|preview|emotion-preview|emotion-library|generate|perform|perform-preview|dub\/generate)$/.test(url)) await studioCatalog();
          if (url === '/api/voice/status' && req.method === 'GET') {
            const board = new URLSearchParams(query ?? '').get('board') ?? '';
            const engines = Object.fromEntries(VOICE_ENGINES.map(engine => {
              const problems = voiceProblems(engine);
              // ElevenLabs voices come from the account, with names, from /api/voice/eleven/voices.
              const voices = engine === 'qwen' ? QWEN_VOICES.map(v => v.id) : engine === 'silero' ? SILERO_VOICES.map(v => v.id) : engine === 'xtts' ? XTTS_VOICES.map(v => v.id) : engine === 'voicestudio' ? studioVoiceIds() : engine === 'elevenlabs' ? [] : englishVoices();
              return [engine, { ready: !problems.length, problems, voices }];
            })) as NonNullable<VoiceStatus['engines']>;
            const doc = BOARD.test(board) ? await readStoryboard(board).catch(() => null) : null;
            const selected = engines[engineOf(doc?.voice)];
            const status: VoiceStatus = {
              ...selected, engines, ...voiceJobStatus(),
              manifest: BOARD.test(board) ? await readVoiceManifest(boardVoiceDir(board)) : null,
              clone: await cloneSummary(BOARD.test(board) ? boardVoiceDir(board) : undefined),
              ...(doc?.dubs?.length && { dubs: Object.fromEntries(await Promise.all(doc.dubs.map(async d => [d.id, await readVoiceManifest(dubVoiceDir(board, d.id))]))) }),
            };
            return reply(res, 200, status);
          }
          if (url === '/api/voice/eleven/voices' && req.method === 'GET') return reply(res, 200, await elevenVoices());
          if (url === '/api/voice/eleven/quota' && req.method === 'GET') return reply(res, 200, await elevenQuota());
          if (url === '/api/voice/voicestudio/voices' && req.method === 'GET') {
            const catalog = await studioCatalog(true);
            return catalog ? reply(res, 200, catalog) : reply(res, 503, { error: voiceProblems('voicestudio')[0]?.message ?? 'The VoxCPM2 voice is not installed.' });
          }
          if (url === '/api/voice/preview/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelVoiceJob(true) });
          if (url === '/api/voice/preview' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { engine?: VoiceEngine; voice?: string; speed?: number; instructions?: string; model?: string; eleven?: unknown };
            const engine = body.engine ?? 'kokoro';
            if (engine === 'elevenlabs' && ((body.model !== undefined && (typeof body.model !== 'string' || !/^[a-z0-9_]{3,60}$/.test(body.model))) || (body.eleven !== undefined && !isElevenSettings(body.eleven)))) return reply(res, 400, { error: 'Choose a valid ElevenLabs model and voice settings.' });
            if (engine === 'voicestudio' && body.model !== undefined && (typeof body.model !== 'string' || !/^[a-z0-9_.-]{2,60}$/.test(body.model))) return reply(res, 400, { error: 'Choose a valid VoiceStudio engine.' });
            if (!VOICE_ENGINES.includes(engine) || typeof body.voice !== 'string' || !validVoice(engine, body.voice)
              || typeof body.speed !== 'number' || !Number.isFinite(body.speed) || body.speed < 0.5 || body.speed > 2
              || (body.instructions !== undefined && (typeof body.instructions !== 'string' || body.instructions.length > MAX_DELIVERY_CHARS))) return reply(res, 400, { error: 'Choose a valid engine, voice, pace from 0.5 to 2, and delivery instructions up to 1000 characters.' });
            const problems = voiceProblems(engine);
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message} ${p.fix ?? ''}`).join(' ') });
            return reply(res, 200, await previewVoice({ engine, voice: body.voice, speed: body.speed, instructions: body.instructions, ...(engine === 'elevenlabs' && { model: body.model, eleven: body.eleven as never }), ...(engine === 'voicestudio' && { model: body.model }) }));
          }
          const previewFile = /^\/api\/voice\/preview\/([a-f0-9]{32})\.wav$/.exec(url);
          if (previewFile && (req.method === 'GET' || req.method === 'HEAD')) {
            const full = path.join(voicePreviewDir(previewFile[1]), 'preview.wav');
            if (!existsSync(full)) return reply(res, 404, { error: 'Generate this voice preview first.' });
            return await serveFile(req, res, full, 'audio/wav');
          }
          // How noisy the clips are, the noise taken out of them, and the audio as it came put back.
          if (url === '/api/voice/noise' && req.method === 'GET') {
            const q = new URLSearchParams(query ?? ''), board = q.get('board') ?? '', dub = q.get('dub') ?? undefined, verdict = q.get('verdict') ?? undefined, limit = q.has('limit') ? Number(q.get('limit')) : undefined;
            const unknown = [...q.keys()].filter(k => !['board', 'dub', 'verdict', 'limit'].includes(k));
            if (unknown.length) return reply(res, 400, { error: `Unknown parameter ${unknown.join(', ')}: board, dub, verdict and limit are.` });
            if (!BOARD.test(board) || (dub !== undefined && !DUB.test(dub)) || (verdict !== undefined && !VERDICTS.includes(verdict)) || (limit !== undefined && !(Number.isInteger(limit) && limit > 0))) return reply(res, 400, { error: 'Say which storyboard, and if any a dub, a verdict ("noisy" or "slight") and a limit.' });
            const noise = await noiseOf(board, dub), upTo = verdict === undefined ? 2 : VERDICTS.indexOf(verdict);
            return reply(res, 200, { ...noise, clips: noise.clips.filter(c => VERDICTS.indexOf(c.verdict) <= upTo).slice(0, limit) });
          }
          if ((url === '/api/voice/noise/clean' || url === '/api/voice/noise/restore') && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; dub?: string; clips?: unknown; verdict?: string };
            if (typeof body.board !== 'string' || !BOARD.test(body.board) || (body.dub !== undefined && (typeof body.dub !== 'string' || !DUB.test(body.dub)))) return reply(res, 400, { error: 'Say which storyboard (and which dub, if any).' });
            if (body.clips !== undefined && !(Array.isArray(body.clips) && body.clips.length && body.clips.every(id => typeof id === 'string'))) return reply(res, 400, { error: 'clips must be a list of clip ids.' });
            const clips = body.clips as string[] | undefined;
            if (url.endsWith('/restore')) return reply(res, 202, await startRestoring(body.board, clips, body.dub));
            if (body.verdict !== undefined && body.verdict !== 'noisy' && body.verdict !== 'slight') return reply(res, 400, { error: 'verdict is "noisy" or "slight".' });
            return reply(res, 202, await startCleaning(body.board, clips ? { clips } : { verdict: body.verdict as NoiseVerdict | undefined }, body.dub));
          }
          if (url === '/api/voice/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelVoiceJob() });
          if (url === '/api/voice/record/takes' && req.method === 'GET') {
            const board = new URLSearchParams(query ?? '').get('board') ?? '';
            if (!BOARD.test(board)) return reply(res, 400, { error: 'Say which storyboard.' });
            return reply(res, 200, await readRecordings(boardVoiceDir(board)));
          }
          if (url === '/api/voice/record/take' && req.method === 'POST') {
            const params = new URLSearchParams(query ?? ''), board = params.get('board') ?? '', clip = params.get('clip') ?? '';
            if (!BOARD.test(board) || !CLIP_ID.test(clip)) return reply(res, 400, { error: 'Say which storyboard and which line.' });
            let text = '';
            try { text = decodeURIComponent(String(req.headers['x-line-text'] ?? '')); } catch { /* answered below */ }
            return reply(res, 200, await addTake(boardVoiceDir(board), clip, text, await readBinaryBody(req, 60_000_000)));
          }
          if (url === '/api/voice/record/scene' && req.method === 'POST') {
            const params = new URLSearchParams(query ?? ''), board = params.get('board') ?? '', scene = params.get('scene') ?? '';
            if (!BOARD.test(board) || !CLIP_ID.test(scene)) return reply(res, 400, { error: 'Say which storyboard and which section.' });
            let ids: unknown, marks: unknown;
            try { ids = JSON.parse(decodeURIComponent(String(req.headers['x-lines'] ?? ''))); marks = JSON.parse(decodeURIComponent(String(req.headers['x-marks'] ?? '[]'))); } catch { /* answered below */ }
            if (!Array.isArray(ids) || !ids.length || ids.length > 200 || !Array.isArray(marks) || !marks.every(m => typeof m === 'number' && Number.isFinite(m))) return reply(res, 400, { error: 'Say which lines the take reads.' });
            // The lines' words as the board has them now, in the order they are read.
            let lines;
            try { lines = pickClips(boardVoiceScript(await readStoryboard(board)).clips, ids.map(String)).map(c => ({ clip: c.id, text: c.text })); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
            const wav = await readBinaryBody(req, 120_000_000);
            const align = voiceProblems('xtts').length ? undefined : (file: string, texts: string[]) => alignLines(file, texts);
            return reply(res, 200, await addSceneTake(boardVoiceDir(board), scene, lines, wav, { marks: marks as number[], align }));
          }
          if (url === '/api/voice/record/edit' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as Partial<TakeEdit> & { board?: string };
            if (typeof body.board !== 'string' || !BOARD.test(body.board) || typeof body.clip !== 'string' || !CLIP_ID.test(body.clip) || !Number.isInteger(body.take)) return reply(res, 400, { error: 'Say which storyboard, line and take.' });
            return reply(res, 200, await editTake(boardVoiceDir(body.board), { clip: body.clip, take: body.take!, trim: body.trim, use: body.use === true, discarded: typeof body.discarded === 'boolean' ? body.discarded : undefined, text: body.text }));
          }
          if (url === '/api/voice/record/convert' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; clip?: string; take?: number; budget?: number };
            if (typeof body.board !== 'string' || !BOARD.test(body.board) || typeof body.clip !== 'string' || !CLIP_ID.test(body.clip) || !Number.isInteger(body.take)) return reply(res, 400, { error: 'Say which storyboard, line and take.' });
            if (body.budget !== undefined && !(Number.isInteger(body.budget) && body.budget >= 0 && body.budget <= 1_000_000)) return reply(res, 400, { error: 'The credit budget must be a whole number from 0 to 1,000,000.' });
            const doc = await readStoryboard(body.board), to = doc.voice?.convert;
            if (!to) return reply(res, 400, { error: 'Choose a voice to hear your recordings in first.' });
            const problems = convertProblems(to);
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message}${p.fix ? ` Run: ${p.fix}` : ''}`).join(' ') });
            if (to.engine === 'elevenlabs' && body.budget === undefined) return reply(res, 400, { error: 'Say how many ElevenLabs credits changing this take may spend.' });
            const dir = boardVoiceDir(body.board), recordings = await readRecordings(dir), take = recordings.lines[body.clip]?.takes.find(t => t.take === body.take);
            if (!take) return reply(res, 404, { error: 'No such take.' });
            const key = conversionKey(to, take), cached = existsSync(convertedPath(dir, body.clip, take.take, key));
            const file = (await convertTakes(dir, to, [{ clip: body.clip, take }], { reference: () => voiceReference(to), python: xttsPython(), narrator: narratorTakes(recordings.lines), budget: body.budget })).get(body.clip)!;
            const pcm = decodeWav(await readFile(file));
            return reply(res, 200, { url: `/api/voice/record/${encodeURIComponent(body.board)}/${encodeURIComponent(body.clip)}/${take.take}.${key}.wav`, seconds: +(pcm.samples.length / pcm.rate).toFixed(3), cached });
          }
          const takeFile = /^\/api\/voice\/record\/([^/]+)\/([^/]+)\/(\d{1,4})(?:\.([a-f0-9]{16}))?\.wav$/.exec(url);
          if (takeFile && (req.method === 'GET' || req.method === 'HEAD')) {
            const board = decodeURIComponent(takeFile[1]), clip = decodeURIComponent(takeFile[2]);
            if (!BOARD.test(board) || !CLIP_ID.test(clip)) return reply(res, 400, { error: 'Not a recorded take.' });
            const full = takeFile[4] ? convertedPath(boardVoiceDir(board), clip, Number(takeFile[3]), takeFile[4]) : takePath(boardVoiceDir(board), clip, Number(takeFile[3]));
            if (!existsSync(full)) return reply(res, 404, { error: 'No such take.' });
            return await serveFile(req, res, full, 'audio/wav');
          }
          if (url === '/api/voice/rewrite' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; scene?: string; prompt?: string };
            if (typeof body.board !== 'string' || !BOARD.test(body.board) || typeof body.scene !== 'string'
              || typeof body.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > 2000) return reply(res, 400, { error: 'Choose a section and describe the change in up to 2000 characters.' });
            return reply(res, 200, await rewriteNarration(await readStoryboard(body.board), body.scene, body.prompt.trim()));
          }
          // The library of mixes of moods, each the same sample phrase in the board's VoiceStudio voice: what is made, a build of the rest, one more.
          if (url === '/api/voice/emotion-library' && req.method === 'GET') {
            const q = new URLSearchParams(query ?? ''), board = q.get('board') ?? '', words = q.get('words') ?? '';
            const seed = q.has('seed') ? Number(q.get('seed')) : undefined;
            if (!BOARD.test(board) || words.length > 1000 || (seed !== undefined && !(Number.isInteger(seed) && seed >= 0 && seed <= 2147483647))) return reply(res, 400, { error: 'Say which storyboard, words of up to 1000 characters and, if any, a take number.' });
            return reply(res, 200, await emotionLibrary(await readStoryboard(board), words || undefined, seed));
          }
          if (url === '/api/voice/emotion-library' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; action?: string };
            if (typeof body.board !== 'string' || !BOARD.test(body.board) || (body.action !== 'build' && body.action !== 'stop')) return reply(res, 400, { error: 'Say which storyboard, and build or stop.' });
            if (body.action === 'stop') return reply(res, 200, { ok: stopEmotionLibrary() });
            const problems = voiceProblems('voicestudio');
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message} ${p.fix ?? ''}`).join(' ') });
            buildEmotionLibrary(await readStoryboard(body.board));
            return reply(res, 202, { ok: true });
          }
          if (url === '/api/voice/emotion-preview' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; emotions?: unknown; words?: unknown; seed?: unknown };
            if (body.words !== undefined && (typeof body.words !== 'string' || !body.words.trim() || body.words.length > 1000)) return reply(res, 400, { error: 'The words to speak are up to 1000 characters.' });
            if (body.seed !== undefined && (body.words === undefined || typeof body.seed !== 'number' || !Number.isInteger(body.seed) || body.seed < 0 || body.seed > 2147483647)) return reply(res, 400, { error: 'A take number is a whole number, for a sentence.' });
            if (typeof body.board !== 'string' || !BOARD.test(body.board) || !Array.isArray(body.emotions) || body.emotions.length > 8 || body.emotions.some(e => typeof e !== 'string' || !/^[a-z][a-z -]{1,24}$/i.test(e))) return reply(res, 400, { error: 'Say which storyboard and up to 8 moods.' });
            const problems = voiceProblems('voicestudio');
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message} ${p.fix ?? ''}`).join(' ') });
            return reply(res, 200, await makeEmotionPreview(await readStoryboard(body.board), body.emotions as string[], body.words as string | undefined, body.seed as number | undefined));
          }
          if (url === '/api/voice/clone/line' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; text?: string };
            if (typeof body.board !== 'string' || !BOARD.test(body.board) || typeof body.text !== 'string' || !body.text.trim() || body.text.length > 1000) return reply(res, 400, { error: 'Say which storyboard, and a line of up to 1000 characters.' });
            const problems = voiceProblems('xtts');
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message} ${p.fix ?? ''}`).join(' ') });
            return reply(res, 200, await previewVoice({ engine: 'xtts', voice: CLONED_VOICE, speed: 1 }, { text: body.text, board: body.board }));
          }
          if (url === '/api/voice/generate' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; only?: string[]; scene?: string; budget?: number; newTake?: string[]; cloned?: boolean; standIn?: boolean };
            if (typeof body.board !== 'string' || !BOARD.test(body.board)) return reply(res, 400, { error: 'Say which storyboard.' });
            if (body.budget !== undefined && !(Number.isInteger(body.budget) && body.budget >= 0 && body.budget <= 1_000_000)) return reply(res, 400, { error: 'The character budget must be a whole number from 0 to 1,000,000.' });
            if (body.newTake !== undefined && !(Array.isArray(body.newTake) && body.newTake.every(id => typeof id === 'string'))) return reply(res, 400, { error: 'newTake must be a list of clip ids.' });
            const doc = await readStoryboard(body.board);
            // Recording: the lines not recorded spoken by a voice engine, the recorded ones left as they are: in the narrator's
            // cloned voice, or (standIn) in the voice the board had before the microphone (doc.voice.generated), Kokoro's when none.
            if (body.cloned || body.standIn) {
              if (engineOf(doc.voice) !== 'mic' || !Array.isArray(body.only) || !body.only.length) return reply(res, 400, { error: 'A voice stands in for lines of a board being recorded: say which.' });
              const by = body.cloned ? { engine: 'xtts' as const, voice: CLONED_VOICE, speed: 1 } : doc.voice?.generated ?? { voice: DEFAULT_VOICE, speed: 1 };
              const engine = engineOf(by);
              if (engine === 'elevenlabs' && body.budget === undefined) return reply(res, 400, { error: 'Say how many ElevenLabs characters this run may spend.' });
              const problems = voiceProblems(engine);
              if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message}${p.fix ? ` Run: ${p.fix}` : ''}`).join(' ') });
              let script, clips;
              try { script = boardVoiceScript(doc); clips = pickClips(script.clips, body.only.map(String)); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
              const recordings = await readRecordings(boardVoiceDir(doc.id));
              clips = clips.filter(c => !takeInUse(recordings.lines[c.id], c.text));
              if (!clips.length) return reply(res, 400, { error: 'Every one of these lines has a take of yours; place it instead.' });
              const { voice, speed, fit, instructions, model, eleven } = { fit: undefined, instructions: undefined, model: undefined, eleven: undefined, ...by };
              return reply(res, 202, startVoiceJob(doc.id, { script, clips, engine, voice, speed, fit, instructions, model, eleven, budget: body.budget, numbers: doc.voice?.numbers,
                ...(voiceSource(doc) === 'narration' && { timing: measuredVoiceRun(doc) }) }, undefined, undefined, () => afterVoiceRun(doc.id)));
            }
            // ElevenLabs spends the account's characters: a run must say how many it may use.
            if (engineOf(doc.voice) === 'elevenlabs' && body.budget === undefined) return reply(res, 400, { error: 'Say how many ElevenLabs characters this run may spend.' });
            const convert = engineOf(doc.voice) === 'mic' ? doc.voice?.convert : undefined;
            if (convert?.engine === 'elevenlabs' && body.budget === undefined) return reply(res, 400, { error: 'Say how many ElevenLabs credits changing the voice of the takes may spend.' });
            const problems = [...voiceProblems(engineOf(doc.voice)), ...convert ? convertProblems(convert) : []];
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message}${p.fix ? ` Run: ${p.fix}` : ''}`).join(' ') });
            let script;
            try { script = boardVoiceScript(doc); } catch (e) { return reply(res, 422, { error: (e as Error).message }); }
            if (body.scene !== undefined) {
              const section = doc.scenes.find(s => s.id === body.scene);
              if (!section || voiceSource(doc) !== 'narration') return reply(res, 400, { error: 'Choose a narration section.' });
              body.only = section.narration.filter(n => 'say' in n).map(n => narrationClipId(section.id, n.id));
            }
            let clips;
            // A clip asked for as a new take is spoken whatever else is; alone, those are all that is spoken.
            const ids = Array.isArray(body.only) ? [...body.only.map(String), ...(body.newTake ?? [])] : body.newTake?.length ? body.newTake : undefined;
            try { clips = ids ? pickClips(script.clips, ids) : undefined; }
            catch (e) { return reply(res, 400, { error: (e as Error).message }); }
            // Recordings place only the lines recorded for their words; the others keep the audio they have.
            if (engineOf(doc.voice) === 'mic' && !(clips && !clips.length)) {
              const recordings = await readRecordings(boardVoiceDir(doc.id));
              clips = (clips ?? script.clips).filter(c => takeInUse(recordings.lines[c.id], c.text));
              if (!clips.length) return reply(res, 400, { error: 'None of these lines has a take recorded for its words yet.' });
            }
            // An empty list speaks nothing new: it lays the scenes out again from the audio there is and rebuilds the track.
            if (clips && !clips.length && (voiceSource(doc) !== 'narration' || body.scene !== undefined)) return reply(res, 400, { error: 'No clips to speak.' });
            const { voice, speed, fit, numbers, engine, instructions, model, eleven } = doc.voice ?? { voice: DEFAULT_VOICE, speed: 1, fit: undefined, numbers: true, engine: undefined, instructions: undefined, model: undefined, eleven: undefined };
            return reply(res, 202, startVoiceJob(doc.id, { script, clips, voice, speed, fit, numbers, engine, instructions, model, eleven, convert, budget: body.budget, newTake: body.newTake,
              ...(voiceSource(doc) === 'narration' && { timing: measuredVoiceRun(doc) }) }, undefined, undefined, () => afterVoiceRun(doc.id, body.newTake)));
          }
          // The same, heard first: the recording's tone and stress on the voice's reading of the sentence, sent back as a WAV and kept, so using it afterwards does nothing again.
          if (url === '/api/voice/perform-preview' && req.method === 'POST') {
            const params = new URLSearchParams(query ?? ''), board = params.get('board') ?? '', clip = params.get('clip') ?? '', seed = Number(params.get('seed'));
            if (!BOARD.test(board) || !CLIP_ID.test(clip) || !Number.isInteger(seed) || seed < 0 || seed > 2147483647) return reply(res, 400, { error: 'Say which storyboard, which sentence and which take.' });
            const doc = await readStoryboard(board);
            if (engineOf(doc.voice) !== 'voicestudio' || !doc.voice?.voice || voiceSource(doc) !== 'narration') return reply(res, 400, { error: 'Performing a sentence needs a VoxCPM2 voice on this board: choose one in Voice-over.' });
            const problems = voiceProblems('voicestudio');
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message}${p.fix ? ` Run: ${p.fix}` : ''}`).join(' ') });
            let line;
            try { line = pickClips(boardVoiceScript(doc).clips, [clip])[0]; } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
            const recording = await readBinaryBody(req, 60_000_000);
            try { decodeWav(recording); } catch { return reply(res, 400, { error: 'The recording is not a WAV file.' }); }
            const pcm = await performRecording({ model: modelOf(doc.voice), voice: doc.voice.voice }, { text: speakable(line.text, { numbers: doc.voice.numbers ?? true }), speed: doc.voice.speed * (line.speed ?? 1), seed, instruct: directionOf(line.text) || undefined }, recording);
            const body = encodeWav(pcm);
            res.statusCode = 200; res.setHeader('Content-Type', 'audio/wav'); res.setHeader('Content-Length', body.length);
            return void res.end(body);
          }
          // A sentence performed: the creator's recording (a WAV body) heard in the board's voice with their delivery kept, in place of the spoken one.
          if (url === '/api/voice/perform' && req.method === 'POST') {
            const params = new URLSearchParams(query ?? ''), board = params.get('board') ?? '', clip = params.get('clip') ?? '', seed = params.has('seed') ? Number(params.get('seed')) : undefined;
            if (!BOARD.test(board) || !CLIP_ID.test(clip) || (seed !== undefined && !(Number.isInteger(seed) && seed >= 0 && seed <= 2147483647))) return reply(res, 400, { error: 'Say which storyboard and which sentence.' });
            const doc = await readStoryboard(board);
            if (engineOf(doc.voice) !== 'voicestudio' || voiceSource(doc) !== 'narration') return reply(res, 400, { error: 'Performing a sentence needs a VoxCPM2 voice on this board: choose one in Voice-over.' });
            const problems = voiceProblems('voicestudio');
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message}${p.fix ? ` Run: ${p.fix}` : ''}`).join(' ') });
            let script, clips;
            try { script = boardVoiceScript(doc); clips = pickClips(script.clips, [clip]); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
            const wav = await readBinaryBody(req, 60_000_000);
            try { decodeWav(wav); } catch { return reply(res, 400, { error: 'The recording is not a WAV file.' }); }
            const dir = path.join(boardVoiceDir(board), 'performed', clip), file = path.join(dir, `take-${Date.now()}.wav`);
            await mkdir(dir, { recursive: true });
            await writeFile(file, wav);
            const { voice, speed, fit, numbers, engine, instructions, model, eleven } = doc.voice!;
            return reply(res, 202, startVoiceJob(doc.id, { script, clips, voice, speed, fit, numbers, engine, instructions, model, eleven, performed: { [clip]: { file, ...(seed !== undefined && { seed }) } },
              timing: measuredVoiceRun(doc) }, undefined, undefined, () => afterVoiceRun(doc.id)));
          }
          if (url === '/api/voice/dub/generate' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; dub?: string; scene?: string; only?: string[]; budget?: number };
            if (typeof body.board !== 'string' || !BOARD.test(body.board) || typeof body.dub !== 'string') return reply(res, 400, { error: 'Say which storyboard and which dub.' });
            if (body.budget !== undefined && !(Number.isInteger(body.budget) && body.budget >= 0 && body.budget <= 1_000_000)) return reply(res, 400, { error: 'The character budget must be a whole number from 0 to 1,000,000.' });
            const doc = await readStoryboard(body.board), dub = doc.dubs?.find(d => d.id === body.dub);
            if (!dub) return reply(res, 404, { error: `No dub "${body.dub}" on this storyboard.` });
            if (engineOf(dub.voice) === 'mic') return reply(res, 400, { error: 'A dub is spoken by a voice engine; choose one for it.' });
            if (engineOf(dub.voice) === 'elevenlabs' && body.budget === undefined) return reply(res, 400, { error: 'Say how many ElevenLabs characters this run may spend.' });
            const problems = voiceProblems(engineOf(dub.voice));
            if (problems.length) return reply(res, 503, { error: problems.map(p => `${p.message}${p.fix ? ` Run: ${p.fix}` : ''}`).join(' ') });
            // The sentences still to speak, of the scene or the list asked for: the others keep the audio they have.
            const script = dubScript(doc, dub), out = dubVoiceDir(doc.id, dub.id);
            const due = new Set(dubToSpeak(dubbedBoard(doc, dub, await readVoiceManifest(out)), body.scene));
            const clips = script.clips.filter(c => due.has(c.id) && (!Array.isArray(body.only) || body.only.includes(c.id)));
            if (!clips.length) return reply(res, 400, { error: 'Every translated sentence there is spoken already, in the dub\'s voice.' });
            const { voice, speed, numbers, engine, instructions, model, eleven } = dub.voice;
            return reply(res, 202, startVoiceJob(doc.id, { script, clips, voice, speed, numbers, engine, instructions, model, eleven, budget: body.budget, language: dub.id.split('-')[0] }, undefined, { out, name: `${doc.id}-${dub.id}`, dub: dub.id }));
          }
          if (url === '/api/voice/dub/translate' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: string; dub?: string; scenes?: string[]; language?: string };
            if (typeof body.board !== 'string' || !BOARD.test(body.board) || typeof body.dub !== 'string' || !Array.isArray(body.scenes) || !body.scenes.length || body.scenes.length > 40
              || (body.language !== undefined && (typeof body.language !== 'string' || !body.language.trim() || body.language.length > 40))) return reply(res, 400, { error: 'Say which storyboard, dub and scenes (up to 40) to translate.' });
            const doc = await readStoryboard(body.board), dub = doc.dubs?.find(d => d.id === body.dub);
            if (!dub) return reply(res, 404, { error: `No dub "${body.dub}" on this storyboard.` });
            return reply(res, 200, await translateNarration(doc, dub, body.scenes.map(String), body.language?.trim()));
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
