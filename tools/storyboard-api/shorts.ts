// Vertical Shorts cut from the board, picked from its YouTube retention (tools/shorts.ts).
import type { ShotEngine } from '../../src/storyboard/api.ts';
import { MAX_NOTE, MAX_PASSES, MAX_SHORTS, shortDuration, type ShortSegment, type ShortsSetup } from '../../src/storyboard/shorts.ts';
import { readBody, reply, type Routes } from '../http.ts';
import { serveFile } from '../serve-file.ts';
import { addComment, cancelShorts, changeComment, deleteShort, editShort, readShorts, shortFile, shortsStatus, startLoop, startReframe, startReview, startSuggest, updateShorts } from '../shorts.ts';
import { linkShort, linkVideo, refreshYoutube } from '../shorts-youtube.ts';
import { cancelUpload, cleanPublish, startUpload, uploadStatus, writePublish, PRIVACIES } from '../shorts-publish.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { normalizePieces } from '../../src/storyboard/upload.ts';
import { ENGINES } from './common.ts';

const MAX_BODY = 200_000;

/** The fields a body may carry; anything else is refused, so a misspelt one is not silently ignored. */
function unknown(body: Record<string, unknown>, allowed: string[]): string | null {
  const extra = Object.keys(body).filter(k => !allowed.includes(k));
  return extra.length ? `Unknown field${extra.length > 1 ? 's' : ''}: ${extra.join(', ')}. Allowed: ${allowed.join(', ')}.` : null;
}

function engineErrors(body: Record<string, unknown>): string | null {
  if (!ENGINES.includes(body.engine as ShotEngine)) return 'Choose an engine: ollama, claude, codex or gemini.';
  if (typeof body.model !== 'string' || !body.model.trim()) return 'Choose a model.';
  if (body.effort !== undefined && typeof body.effort !== 'string') return 'effort is a word, like "high".';
  if (body.note !== undefined && (typeof body.note !== 'string' || body.note.length > MAX_NOTE)) return `note is text, at most ${MAX_NOTE} characters.`;
  return null;
}

/**
 *   GET    /api/storyboards/<name>/shorts            {setup, shorts, status}: the retention and the Shorts picked so far
 *          (their stretches, camera keys, comments and review passes); ?view=summary for a line a Short (its stretches,
 *          length, open comments, passes and the last verdict); ?short=<id> for one Short whole
 *   PUT    …/shorts/setup {offset?, length?, pieces?, video?}: how the upload was cut from the board, as pieces played
 *          in order ([{from, to}] board seconds, or {extra: seconds, label?} for footage only on YouTube; null goes back
 *          to offset/length), and the video on YouTube (a link or id, read at once with its retention; null unlinks)
 *   POST   …/shorts/youtube {short?}: the linked videos' numbers read again from YouTube (the long video's retention
 *          replaces the curves), or one Short's; {…state, errors}
 *   POST   …/shorts/suggest {engine, model, effort?, count?, note?, passes?, loop?}: pick and frame up to 5 Shorts, each
 *          then given up to 3 review passes, and with loop: true voiced as a loop (202, a run)
 *   POST   …/shorts/review {id, engine, model, effort?, passes, note?}: review passes on one Short: the reviewer watches it,
 *          the editor recuts it (its stretches, their transitions) and moves its camera, by the notes and open comments (202)
 *   POST   …/shorts/reframe {id, engine, model, effort?, note?}: a new camera for one Short by its open comments (202)
 *   POST   …/shorts/loop {id, engine, model, effort?, note?}: one Short voiced as a loop: its picture stays, its last
 *          line is written and spoken to run into its first (202, a run); PATCH {loop: {on, blend}} switches it
 *   GET    …/shorts/status, POST …/shorts/cancel
 *   PATCH  …/shorts/<id> {title?, segments?: [{from, to, fade?}], youtube?: link or id (its upload, read at once) | null, loop?: {on?, blend? seconds}, publish?: the upload draft}; DELETE …/shorts/<id>
 *   POST   …/shorts/<id>/publish/write {engine, model, effort?}: the model's titles, description, tags and hashtags for its upload
 *   POST   …/shorts/<id>/upload {file, title, description, tags, privacy}: send an export of it to YouTube as a new video (202, a job)
 *   GET    …/shorts/upload {job, last}: the upload going (its steps: upload, process, link) and how the last ended; POST …/shorts/upload/cancel
 *   POST   …/shorts/<id>/comments {at, text}; PATCH …/shorts/<id>/comments/<comment> {done?, text?}; DELETE the same
 *   GET    …/shorts/file/<id>/sheet-<n>.jpg: a sheet of frames the model framed it from
 */
export const shortsRoutes: Routes = async (req, res, url, query) => {
  const m = /^\/api\/storyboards\/([^/]+)\/shorts(?:\/(setup|suggest|review|reframe|loop|status|cancel|youtube|upload\/cancel|upload|file\/([a-z0-9]+)\/([^/]+)|([a-z0-9]{4,24})(?:\/comments(?:\/([a-z0-9]{4,24}))?|\/(publish\/write|upload))?))?$/.exec(url);
  if (!m) return false;
  const board = decodeURIComponent(m[1]), short = m[5], comment = m[6], comments = !!short && url.includes('/comments'), sub = m[7];
  const action = short ? undefined : m[2];
  const params = new URLSearchParams(query ?? ''), asked = [...params.keys()];
  const reading = !action && !short && req.method === 'GET';
  if (asked.some(k => !reading || (k !== 'view' && k !== 'short')) || (params.has('view') && params.get('view') !== 'summary'))
    return reply(res, 400, { error: `Only GET …/shorts takes a query: ?view=summary or ?short=<id> (got ${asked.join(', ')}).` });
  const body = async () => {
    const b = JSON.parse(await readBody(req, MAX_BODY) || '{}') as unknown;
    if (!b || typeof b !== 'object' || Array.isArray(b)) throw Object.assign(new Error('Send a JSON object.'), { status: 400 });
    return b as Record<string, unknown>;
  };

  if (reading) {
    await readStoryboard(board);
    const state = await readShorts(board), status = shortsStatus(board);
    if (params.has('short')) {
      const one = state.shorts.find(p => p.id === params.get('short'));
      return one ? reply(res, 200, { short: one, status }) : reply(res, 404, { error: `No Short "${params.get('short')}". Shorts: ${state.shorts.map(p => `${p.id} (${p.title})`).join(', ') || 'none'}.` });
    }
    if (params.get('view') === 'summary') {
      const { curves: _, stats, ...setup } = state.setup;
      const numbers = (st: typeof stats) => st && { live: st.live, ...(st.totals && { totals: st.totals }), ...(st.through && { through: st.through }) };
      return reply(res, 200, { setup: { ...setup, ...(stats && { stats: numbers(stats) }), curves: state.setup.curves.map(c => c.name) }, status, shorts: state.shorts.map(p => ({
        id: p.id, title: p.title, hook: p.hook, ...(p.loop && { loop: p.loop.on ? 'on' : 'off' }), seconds: Math.round(shortDuration(p.segments) * 10) / 10, segments: p.segments,
        openComments: (p.comments ?? []).filter(c => !c.done).length, passes: p.passes?.length ?? 0, verdict: p.passes?.at(-1)?.verdict ?? '',
        ...(p.youtube && { youtube: { id: p.youtube.video.id, seconds: p.youtube.video.seconds, ...numbers(p.youtube.stats) } }),
      })) });
    }
    return reply(res, 200, { ...state, status });
  }
  if (action === 'status' && req.method === 'GET') return reply(res, 200, shortsStatus(board));
  if (m[3] && (req.method === 'GET' || req.method === 'HEAD')) {
    const file = shortFile(board, m[3], decodeURIComponent(m[4]));
    if (!file) return reply(res, 404, { error: 'No such sheet.' });
    await serveFile(req, res, file, 'image/jpeg');
    return true;
  }
  if (action === 'cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelShorts(board) });
  if (action === 'upload' && req.method === 'GET') return reply(res, 200, uploadStatus(board));
  if (action === 'upload/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelUpload(board) });
  if (sub === 'publish/write' && req.method === 'POST') {
    const b = await body(), wrong = unknown(b, ['engine', 'model', 'effort']) ?? engineErrors(b);
    if (wrong) return reply(res, 400, { error: wrong });
    return reply(res, 200, await writePublish(board, short, { engine: b.engine as string, model: b.model as string, ...(typeof b.effort === 'string' && { effort: b.effort }) }));
  }
  if (sub === 'upload' && req.method === 'POST') {
    const b = await body(), wrong = unknown(b, ['file', 'title', 'description', 'tags', 'privacy']);
    if (wrong || typeof b.file !== 'string' || typeof b.title !== 'string' || typeof b.description !== 'string' || !Array.isArray(b.tags) || b.tags.some(t => typeof t !== 'string') || !PRIVACIES.includes(b.privacy as never))
      return reply(res, 400, { error: wrong ?? 'An upload is {file (one of the Short\'s exports), title, description, tags: [..], privacy: private | unlisted | public}.' });
    return reply(res, 202, await startUpload(board, short, { file: b.file, title: b.title, description: b.description, tags: b.tags as string[], privacy: b.privacy as never }));
  }
  if (action === 'youtube' && req.method === 'POST') {
    const b = await body(), wrong = unknown(b, ['short']);
    if (wrong || (b.short !== undefined && typeof b.short !== 'string')) return reply(res, 400, { error: wrong ?? 'short is a Short\'s id.' });
    await readStoryboard(board);
    return reply(res, 200, await refreshYoutube(board, b.short as string | undefined));
  }

  if (comments) {
    if (!comment && req.method === 'POST') {
      const b = await body(), wrong = unknown(b, ['at', 'text']);
      if (wrong || typeof b.at !== 'number' || !(b.at >= 0) || typeof b.text !== 'string' || !b.text.trim()) return reply(res, 400, { error: wrong ?? 'A comment is {at: seconds into the Short, text}.' });
      return reply(res, 200, await addComment(board, short, b.at, b.text));
    }
    if (comment && req.method === 'PATCH') {
      const b = await body(), wrong = unknown(b, ['done', 'text']);
      if (wrong || (b.done !== undefined && typeof b.done !== 'boolean') || (b.text !== undefined && typeof b.text !== 'string')) return reply(res, 400, { error: wrong ?? 'done is true or false; text is the comment.' });
      return reply(res, 200, await changeComment(board, short, comment, b as { done?: boolean; text?: string }));
    }
    if (comment && req.method === 'DELETE') return reply(res, 200, await changeComment(board, short, comment, null));
    return reply(res, 405, { error: 'Comments: POST to add, PATCH or DELETE one.' });
  }
  if (short && req.method === 'DELETE') return reply(res, 200, await deleteShort(board, short));
  if (short && req.method === 'PATCH') {
    const b = await body(), wrong = unknown(b, ['title', 'segments', 'youtube', 'publish', 'loop']);
    const loop = b.loop as { on?: unknown; blend?: unknown } | undefined;
    if (loop !== undefined && (!loop || typeof loop !== 'object' || Object.keys(loop).some(k => k !== 'on' && k !== 'blend') || (loop.on !== undefined && typeof loop.on !== 'boolean') || (loop.blend !== undefined && !Number.isFinite(loop.blend))))
      return reply(res, 400, { error: 'loop is {on?: true | false, blend?: seconds}.' });
    const segments = b.segments as ShortSegment[] | undefined;
    if (!wrong && b.youtube !== undefined) {
      if (b.youtube !== null && typeof b.youtube !== 'string') return reply(res, 400, { error: 'youtube is the Short\'s link or id on YouTube, or null to unlink it.' });
      if (b.title === undefined && segments === undefined && loop === undefined) return reply(res, 200, await linkShort(board, short, b.youtube as string | null));
      await linkShort(board, short, b.youtube as string | null);
    }
    if (wrong || (b.title !== undefined && typeof b.title !== 'string') || (segments !== undefined && (!Array.isArray(segments) || segments.some(g => typeof g?.from !== 'number' || typeof g.to !== 'number' || (g.fade !== undefined && typeof g.fade !== 'number')))))
      return reply(res, 400, { error: wrong ?? 'title is text; segments is a list of {from, to, fade?} in board seconds.' });
    return reply(res, 200, await editShort(board, short, { ...(typeof b.title === 'string' && { title: b.title }), ...(segments && { segments: segments.map(g => ({ from: g.from, to: g.to, ...(g.fade && { fade: g.fade }) })) }), ...(loop && { loop: loop as { on?: boolean; blend?: number } }), ...(b.publish !== undefined && { publish: cleanPublish(b.publish) }) }));
  }

  if (action === 'setup' && req.method === 'PUT') {
    await readStoryboard(board);
    const b = await body(), wrong = unknown(b, ['offset', 'length', 'pieces', 'video']);
    if (wrong) return reply(res, 400, { error: wrong });
    const patch: Partial<ShortsSetup> = {};
    if (b.pieces !== undefined && b.pieces !== null) {
      try { patch.pieces = normalizePieces(b.pieces, (await readStoryboard(board)).duration); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
    } else if (b.pieces === null) patch.pieces = undefined;
    if (b.video !== undefined) {
      if (b.video !== null && typeof b.video !== 'string') return reply(res, 400, { error: 'video is the link or id of the video on YouTube, or null to unlink it.' });
      await linkVideo(board, b.video as string | null);
    }
    if (b.offset !== undefined) {
      if (typeof b.offset !== 'number' || !(b.offset >= 0) || b.offset > 36_000) return reply(res, 400, { error: 'offset is the second of the board the upload starts at.' });
      patch.offset = Math.round(b.offset * 1000) / 1000;
    }
    if (b.length !== undefined) {
      if (b.length !== null && (typeof b.length !== 'number' || !(b.length > 0))) return reply(res, 400, { error: 'length is a positive number, or null to leave it out.' });
      patch.length = b.length === null ? undefined : b.length as number;
    }
    const state = await updateShorts(board, s => {
      const setup = { ...s.setup, ...patch, updated: Date.now() };
      for (const key of ['length', 'pieces'] as const) if (key in patch && patch[key] === undefined) delete setup[key];
      return { ...s, setup };
    });
    return reply(res, 200, state);
  }

  if ((action === 'suggest' || action === 'reframe' || action === 'review' || action === 'loop') && req.method === 'POST') {
    const b = await body();
    const wrong = unknown(b, action === 'suggest' ? ['engine', 'model', 'effort', 'count', 'note', 'passes', 'loop'] : action === 'review' ? ['id', 'engine', 'model', 'effort', 'note', 'passes'] : ['id', 'engine', 'model', 'effort', 'note']) ?? engineErrors(b);
    if (wrong) return reply(res, 400, { error: wrong });
    const passes = b.passes ?? (action === 'review' ? 1 : 0);
    if (!Number.isInteger(passes) || (passes as number) < (action === 'review' ? 1 : 0) || (passes as number) > MAX_PASSES) return reply(res, 400, { error: `passes is ${action === 'review' ? 1 : 0} to ${MAX_PASSES}.` });
    const run = { engine: b.engine as ShotEngine, model: b.model as string, ...(typeof b.effort === 'string' && { effort: b.effort }), ...(typeof b.note === 'string' && { note: b.note }) };
    if (action !== 'suggest') {
      if (typeof b.id !== 'string') return reply(res, 400, { error: 'Say which Short: {id}.' });
      if (action === 'loop') return reply(res, 202, await startLoop(board, { ...run, id: b.id }));
      return reply(res, 202, action === 'review' ? await startReview(board, { ...run, id: b.id, passes: passes as number }) : await startReframe(board, { ...run, id: b.id }));
    }
    if (b.loop !== undefined && typeof b.loop !== 'boolean') return reply(res, 400, { error: 'loop is true or false.' });
    if (b.count !== undefined && (!Number.isInteger(b.count) || (b.count as number) < 1 || (b.count as number) > MAX_SHORTS)) return reply(res, 400, { error: `count is 1 to ${MAX_SHORTS}.` });
    return reply(res, 202, await startSuggest(board, { ...run, passes: passes as number, ...(typeof b.count === 'number' && { count: b.count }), ...(b.loop === true && { loop: true }) }));
  }
  return reply(res, 405, { error: 'Not a Shorts route: see tools/storyboard-api/shorts.ts.' });
};
