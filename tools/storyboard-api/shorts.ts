// Vertical Shorts cut from the board, picked from its YouTube retention (tools/shorts.ts).
import type { ShotEngine } from '../../src/storyboard/api.ts';
import { MAX_NOTE, MAX_PASSES, MAX_SHORTS, mergeCurves, parseRetentionCsv, shortDuration, type ShortSegment, type ShortsSetup } from '../../src/storyboard/shorts.ts';
import { readBody, reply, type Routes } from '../http.ts';
import { serveFile } from '../serve-file.ts';
import { addComment, cancelShorts, changeComment, deleteShort, editShort, readShorts, shortFile, shortsStatus, startReframe, startReview, startSuggest, updateShorts } from '../shorts.ts';
import { linkShort, linkVideo, refreshYoutube } from '../shorts-youtube.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { normalizePieces } from '../../src/storyboard/upload.ts';
import { ENGINES } from './common.ts';

const MAX_CSV = 2_000_000;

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
 *   PUT    …/shorts/setup {offset?, length?, pieces?, video?, views?, files?: [{name, text}]}: how the upload was cut from
 *          the board, as pieces played in order ([{from, to}] board seconds, or {extra: seconds, label?} for footage only
 *          on YouTube; null goes back to offset/length), the video on YouTube (a link or id, read at once; null unlinks),
 *          and YouTube Studio's retention CSVs (they replace the curves kept)
 *   POST   …/shorts/youtube {short?}: the linked videos' numbers read again from YouTube (the long video's retention
 *          replaces the curves), or one Short's; {…state, errors}
 *   POST   …/shorts/suggest {engine, model, effort?, count?, note?, passes?}: pick and frame up to 5 Shorts, each then
 *          given up to 3 review passes (202, a run)
 *   POST   …/shorts/review {id, engine, model, effort?, passes, note?}: review passes on one Short: the reviewer watches it,
 *          the editor recuts it (its stretches, their transitions) and moves its camera, by the notes and open comments (202)
 *   POST   …/shorts/reframe {id, engine, model, effort?, note?}: a new camera for one Short by its open comments (202)
 *   GET    …/shorts/status, POST …/shorts/cancel
 *   PATCH  …/shorts/<id> {title?, segments?: [{from, to, fade?}], youtube?: link or id (its upload, read at once) | null}; DELETE …/shorts/<id>
 *   POST   …/shorts/<id>/comments {at, text}; PATCH …/shorts/<id>/comments/<comment> {done?, text?}; DELETE the same
 *   GET    …/shorts/file/<id>/sheet-<n>.jpg: a sheet of frames the model framed it from
 */
export const shortsRoutes: Routes = async (req, res, url, query) => {
  const m = /^\/api\/storyboards\/([^/]+)\/shorts(?:\/(setup|suggest|review|reframe|status|cancel|youtube|file\/([a-z0-9]+)\/([^/]+)|([a-z0-9]{4,24})(?:\/comments(?:\/([a-z0-9]{4,24}))?)?))?$/.exec(url);
  if (!m) return false;
  const board = decodeURIComponent(m[1]), action = m[2], short = m[5], comment = m[6], comments = !!short && url.includes('/comments');
  const params = new URLSearchParams(query ?? ''), asked = [...params.keys()];
  const reading = !action && !short && req.method === 'GET';
  if (asked.some(k => !reading || (k !== 'view' && k !== 'short')) || (params.has('view') && params.get('view') !== 'summary'))
    return reply(res, 400, { error: `Only GET …/shorts takes a query: ?view=summary or ?short=<id> (got ${asked.join(', ')}).` });
  const body = async () => {
    const b = JSON.parse(await readBody(req, MAX_CSV * 2) || '{}') as unknown;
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
        id: p.id, title: p.title, hook: p.hook, seconds: Math.round(shortDuration(p.segments) * 10) / 10, segments: p.segments,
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
    const b = await body(), wrong = unknown(b, ['title', 'segments', 'youtube']);
    const segments = b.segments as ShortSegment[] | undefined;
    if (!wrong && b.youtube !== undefined) {
      if (b.youtube !== null && typeof b.youtube !== 'string') return reply(res, 400, { error: 'youtube is the Short\'s link or id on YouTube, or null to unlink it.' });
      if (b.title === undefined && segments === undefined) return reply(res, 200, await linkShort(board, short, b.youtube as string | null));
      await linkShort(board, short, b.youtube as string | null);
    }
    if (wrong || (b.title !== undefined && typeof b.title !== 'string') || (segments !== undefined && (!Array.isArray(segments) || segments.some(g => typeof g?.from !== 'number' || typeof g.to !== 'number' || (g.fade !== undefined && typeof g.fade !== 'number')))))
      return reply(res, 400, { error: wrong ?? 'title is text; segments is a list of {from, to, fade?} in board seconds.' });
    return reply(res, 200, await editShort(board, short, { ...(typeof b.title === 'string' && { title: b.title }), ...(segments && { segments: segments.map(g => ({ from: g.from, to: g.to, ...(g.fade && { fade: g.fade }) })) }) }));
  }

  if (action === 'setup' && req.method === 'PUT') {
    await readStoryboard(board);
    const b = await body(), wrong = unknown(b, ['offset', 'length', 'pieces', 'video', 'views', 'files']);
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
    for (const key of ['length', 'views'] as const) {
      const v = b[key];
      if (v === undefined) continue;
      if (v !== null && (typeof v !== 'number' || !(v > 0))) return reply(res, 400, { error: `${key} is a positive number, or null to leave it out.` });
      patch[key] = v === null ? undefined : key === 'views' ? Math.round(v as number) : v as number;
    }
    if (b.files !== undefined) {
      const files = b.files as { name?: unknown; text?: unknown }[];
      if (!Array.isArray(files) || !files.length || files.length > 12 || files.some(x => typeof x?.name !== 'string' || typeof x.text !== 'string')) return reply(res, 400, { error: 'files is a list of {name, text}: YouTube Studio\'s retention CSVs.' });
      if (files.reduce((n, x) => n + (x.text as string).length, 0) > MAX_CSV) return reply(res, 400, { error: 'Those files are too big for retention exports.' });
      try {
        patch.curves = mergeCurves(files.flatMap(x => parseRetentionCsv(x.text as string, x.name as string)));
        patch.files = files.map(x => (x.name as string).replace(/^.*[\\/]/, '').slice(0, 120));
        patch.curvesFrom = 'csv';
      } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
    }
    const state = await updateShorts(board, s => {
      const setup = { ...s.setup, ...patch, updated: Date.now() };
      for (const key of ['length', 'views', 'pieces'] as const) if (key in patch && patch[key] === undefined) delete setup[key];
      return { ...s, setup };
    });
    return reply(res, 200, state);
  }

  if ((action === 'suggest' || action === 'reframe' || action === 'review') && req.method === 'POST') {
    const b = await body();
    const wrong = unknown(b, action === 'suggest' ? ['engine', 'model', 'effort', 'count', 'note', 'passes'] : action === 'review' ? ['id', 'engine', 'model', 'effort', 'note', 'passes'] : ['id', 'engine', 'model', 'effort', 'note']) ?? engineErrors(b);
    if (wrong) return reply(res, 400, { error: wrong });
    const passes = b.passes ?? (action === 'review' ? 1 : 0);
    if (!Number.isInteger(passes) || (passes as number) < (action === 'review' ? 1 : 0) || (passes as number) > MAX_PASSES) return reply(res, 400, { error: `passes is ${action === 'review' ? 1 : 0} to ${MAX_PASSES}.` });
    const run = { engine: b.engine as ShotEngine, model: b.model as string, ...(typeof b.effort === 'string' && { effort: b.effort }), ...(typeof b.note === 'string' && { note: b.note }) };
    if (action !== 'suggest') {
      if (typeof b.id !== 'string') return reply(res, 400, { error: 'Say which Short: {id}.' });
      return reply(res, 202, action === 'review' ? await startReview(board, { ...run, id: b.id, passes: passes as number }) : await startReframe(board, { ...run, id: b.id }));
    }
    if (b.count !== undefined && (!Number.isInteger(b.count) || (b.count as number) < 1 || (b.count as number) > MAX_SHORTS)) return reply(res, 400, { error: `count is 1 to ${MAX_SHORTS}.` });
    return reply(res, 202, await startSuggest(board, { ...run, passes: passes as number, ...(typeof b.count === 'number' && { count: b.count }) }));
  }
  return reply(res, 405, { error: 'Not a Shorts route: see tools/storyboard-api/shorts.ts.' });
};
