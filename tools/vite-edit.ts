import path from 'node:path';
import type { Plugin } from 'vite';
import { analyseBoard } from './audio-analysis.ts';
import { commitCut, takeOf, touchesVoice } from './edit-commit.ts';
import { serveFile } from './serve-file.ts';
import { readBody, reply, sameOrigin } from './http.ts';
import { boardVoiceDir, readVoiceManifest } from './voice.ts';
import { clipTakes, starTake, takeFiles } from './voice-eleven.ts';
import { applyEditOps, type EditOp } from '../src/editor/ops.ts';
import { ENGINE_IDS, type EngineId } from '../src/agents/engines.ts';
import { proposeEdits } from './edit-assist.ts';
import { readEditHistory, recordEdit } from './edit-history.ts';
import type { StoryEdit } from '../src/storyboard/types.ts';
import { existsSync } from 'node:fs';
import { readStoryboard } from './storyboard-store.ts';
import { readSoundManifest } from './sound.ts';

const BOARD = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const CLIP = /^[a-z0-9][a-z0-9_-]{0,150}$/i;

/** An ElevenLabs clip of the board's voice-over, whose takes are kept. */
async function elevenClip(board: string, id: string) {
  const clip = (await readVoiceManifest(boardVoiceDir(board)))?.clips.find(c => c.id === id);
  if (!clip) throw Object.assign(new Error('That sentence has not been spoken yet.'), { status: 404 });
  return clip;
}

/**
 * The Editor's server side (docs/editor-implementation-plan.md).
 *   GET /api/edit/analysis/<board>           every audio file of the board analysed: waveform, pauses, words,
 *                                            loudness. Files not analysed yet are started in the background and
 *                                            counted as pending; the page asks again until none are.
 *   GET /api/edit/layer/<board>              the Editor's layer as saved, small: music cues whole (fades, crossfade, srcIn,
 *                                            gain, loop, duck), track levels, ducking, sound effect edits, markers, and
 *                                            each music file's length in seconds; ?part=clips|scenes adds the voice
 *                                            clip or scene edits, ?id=<cue> keeps one music cue. Read it before EditOp.
 *   POST /api/edit/ops/<board>               {ops: EditOp[]} edits to the cut (src/editor/ops.ts): music cues (MusicCue), fades,
 *                                            crossfades, levels, ducking, pauses, scene lengths, effects, markers,
 *                                            committed with the layout and voice track they make
 *                                            (tools/edit-commit.ts); returns {doc, voice}, the board and its voice-over
 *                                            as saved. "music" replaces a cue whole; "musicSet" changes some fields.
 *   GET /api/edit/takes/<board>/<clip>       the takes of an ElevenLabs sentence kept in the cache.
 *   GET /api/edit/takes/<board>/<clip>/<n>   one of them, to listen to.
 *   POST /api/edit/takes/<board>/<clip>      {take, starred} keeps a take for good, or lets it go.
 *   GET /api/edit/history/<board>            the steps saved from the Editor, newest first (tools/edit-history.ts).
 *   POST /api/edit/propose/<board>           {ask, engine, model?, effort?} the Editor page's own assistant: starts a
 *                                            model run that proposes edits for the ask (tools/edit-assist.ts),
 *                                            checked; nothing is saved. Not for reading the cut: GET …/layer.
 */
export function editApi(): Plugin {
  return {
    name: 'cs-motion-edit',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [url] = (req.url ?? '').split('?');
        if (!url.startsWith('/api/edit/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          const analysis = /^\/api\/edit\/analysis\/([^/]+)$/.exec(url);
          if (analysis && req.method === 'GET') {
            const board = decodeURIComponent(analysis[1]);
            if (!BOARD.test(board)) return reply(res, 400, { error: 'Say which storyboard.' });
            return reply(res, 200, await analyseBoard(board));
          }
          const edit = /^\/api\/edit\/ops\/([^/]+)$/.exec(url);
          if (edit && req.method === 'POST') {
            const board = decodeURIComponent(edit[1]);
            if (!BOARD.test(board)) return reply(res, 400, { error: 'Say which storyboard.' });
            const body = JSON.parse(await readBody(req)) as { ops?: unknown };
            if (!Array.isArray(body.ops) || !body.ops.length || body.ops.length > 500) return reply(res, 400, { error: 'Send the edits as {ops: [...]}, at most 500 at a time.' });
            const ops = body.ops as EditOp[];
            // The layer the step was made on, as the commit last saw it, for the history.
            let before: StoryEdit | undefined;
            const saved = await commitCut(board, doc => {
              let edit;
              before = doc.edit;
              try { edit = applyEditOps(doc.edit, ops); } catch (e) { throw Object.assign(e as Error, { status: 400 }); }
              const { edit: _, ...rest } = doc;
              return edit ? { ...rest, edit } : rest;
            }, { voice: touchesVoice(ops) });
            if (JSON.stringify(before ?? null) !== JSON.stringify(saved.doc.edit ?? null)) {
              await recordEdit(board, ops, before, saved.doc.edit).catch(e => console.error(`[edit] history of ${board}: ${(e as Error).message}`));
            }
            return reply(res, 200, saved);
          }
          const layer = /^\/api\/edit\/layer\/([^/]+)$/.exec(url);
          if (layer && req.method === 'GET') {
            const board = decodeURIComponent(layer[1]);
            if (!BOARD.test(board)) return reply(res, 400, { error: 'Say which storyboard.' });
            const q = new URL(req.url ?? '', 'http://x').searchParams, part = q.get('part'), id = q.get('id');
            const [doc, analysis, sound] = await Promise.all([readStoryboard(board), analyseBoard(board).catch(() => null), readSoundManifest(board).catch(() => null)]);
            const e = doc.edit, cues = (e?.music ?? []).filter(c => !id || c.id === id);
            if (id && !cues.length) return reply(res, 404, { error: `No music cue "${id}". Its cues: ${(e?.music ?? []).map(c => c.id).join(', ') || 'none'}.` });
            const seconds = (file: string) => { const a = analysis?.music[file]; return a ? Math.round(a.duration * 1000) / 1000 : undefined; };
            const files = [...new Set([...(e?.music ?? []).map(c => c.asset), ...(sound?.library ?? []).map(t => t.file)])].map(file => ({ file, seconds: seconds(file) ?? null, about: sound?.library?.find(t => t.file === file)?.prompt?.slice(0, 120) }));
            return reply(res, 200, {
              music: cues, ...(!id && { buses: e?.buses ?? {}, duck: e?.duck ?? null, effects: e?.effects ?? {}, markers: e?.markers ?? [], files }),
              ...(part === 'clips' && { clips: e?.clips ?? {} }), ...(part === 'scenes' && { scenes: e?.scenes ?? {} }),
              ...(!e && { note: 'No Editor edits yet: the board\'s one music track loops under the whole video.' }),
            });
          }
          const history = /^\/api\/edit\/history\/([^/]+)$/.exec(url);
          if (history && req.method === 'GET') {
            const board = decodeURIComponent(history[1]);
            if (!BOARD.test(board)) return reply(res, 400, { error: 'Say which storyboard.' });
            return reply(res, 200, { steps: (await readEditHistory(board)).reverse() });
          }
          const propose = /^\/api\/edit\/propose\/([^/]+)$/.exec(url);
          if (propose && req.method === 'POST') {
            const board = decodeURIComponent(propose[1]);
            if (!BOARD.test(board)) return reply(res, 400, { error: 'Say which storyboard.' });
            const body = JSON.parse(await readBody(req)) as { ask?: unknown; engine?: unknown; model?: unknown; effort?: unknown };
            if (typeof body.ask !== 'string' || !body.ask.trim() || body.ask.length > 2000) return reply(res, 400, { error: 'Say what the cut needs, in up to 2000 characters.' });
            if (!ENGINE_IDS.includes(body.engine as EngineId) || (body.model !== undefined && typeof body.model !== 'string') || (body.effort !== undefined && typeof body.effort !== 'string')) return reply(res, 400, { error: 'Choose the engine to ask.' });
            return reply(res, 200, await proposeEdits(board, body.ask.trim(), { engine: body.engine as EngineId, ...(body.model && { model: body.model as string }), ...(body.effort && { effort: body.effort as string }) }));
          }
          const takes = /^\/api\/edit\/takes\/([^/]+)\/([^/]+)(?:\/(\d{1,3}))?$/.exec(url);
          if (takes) {
            const board = decodeURIComponent(takes[1]), id = decodeURIComponent(takes[2]);
            if (!BOARD.test(board) || !CLIP.test(id)) return reply(res, 400, { error: 'Say which sentence.' });
            const clip = await elevenClip(board, id), cache = path.join(boardVoiceDir(board), 'cache');
            if (clip.engine !== 'elevenlabs') return reply(res, req.method === 'GET' && !takes[3] ? 200 : 400, req.method === 'GET' && !takes[3] ? { takes: [], current: 0 } : { error: 'Only ElevenLabs sentences keep takes.' });
            if (req.method === 'GET' && takes[3]) {
              const file = takeFiles(cache, takeOf(clip), Number(takes[3])).wav;
              if (!existsSync(file)) return reply(res, 404, { error: 'That take is no longer kept.' });
              return await serveFile(req, res, file, 'audio/wav');
            }
            if (req.method === 'GET') return reply(res, 200, { takes: await clipTakes(cache, takeOf(clip)), current: clip.take ?? 0 });
            if (req.method === 'POST' && !takes[3]) {
              const body = JSON.parse(await readBody(req)) as { take?: unknown; starred?: unknown };
              if (!Number.isInteger(body.take) || (body.take as number) < 0 || typeof body.starred !== 'boolean') return reply(res, 400, { error: 'Send {take, starred}.' });
              if (!existsSync(takeFiles(cache, takeOf(clip), body.take as number).wav)) return reply(res, 404, { error: 'That take is no longer kept.' });
              await starTake(cache, takeOf(clip), body.take as number, body.starred);
              return reply(res, 200, { takes: await clipTakes(cache, takeOf(clip)), current: clip.take ?? 0 });
            }
          }
          reply(res, 404, { error: 'Not found' });
        } catch (e) {
          const err = e as Error & { status?: number };
          reply(res, err.status ?? (err instanceof SyntaxError ? 400 : 500), { error: err.message });
        }
      });
    },
  };
}
