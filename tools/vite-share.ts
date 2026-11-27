// The share API, answered by the API process (where every storyboard write happens). The owner makes, lists and
// revokes a storyboard's invite links and says where the studio is reached from outside; a guest's review page reads
// its storyboard and audio, and comments on the narration and visuals of its scenes. The dev server's gate has let the
// request through already (tools/share-gate.ts); who it is for is worked out again here from the same cookies.
//   GET  /api/share/invites?board=<b>   owner: the board's invites (with how many comments each brought), the address
//                                       links are made with, and the owner's key
//   POST /api/share/invites {board, label?}   owner: a new invite · /api/share/revoke {id} · /api/share/base {base}
//   GET  /api/share/me[?board=]          who the review page is for (a guest's board, or the board the owner previews)
//   GET  /api/share/view[?board=]        ShareView: the storyboard with its comments, its voice-over and sound
//   GET  /api/share/comments?have=<hash>[&board=]   ShareComments: the comments alone (none when `have` is still their
//                                        hash), and the stamp of the rest
//   POST /api/share/comment              ShareComment: a comment on a scene, a part of its picture, its narration or
//                                        visuals, with its writer's name; answered with ShareWritten (only what it made)
//   POST /api/share/reply                ShareReply: a reply to a comment; answered with ShareWritten
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import type { Plugin } from 'vite';
import { GUEST_SECTIONS, MAX_GUEST_NAME, MAX_INVITE_LABEL, commentsOf, type InviteView, type ShareComment, type ShareComments, type ShareReply, type ShareView, type ShareWritten } from '../src/storyboard/share.ts';
import { BOARD_NAME, MAX_NOTE_CHARS, durationOf, frameAreaWords, isFrameArea, isPause, type Finding, type StoryboardDoc } from '../src/storyboard/types.ts';
import { subtitleCues, type Cue } from '../src/voice/subtitles.ts';
import { lessonNoteState } from '../src/lesson/build.ts';
import { currentProgram } from './cut-program.ts';
import { changeFindings } from './plan-review.ts';
import { accessOf, type Access } from './share-gate.ts';
import { changeShares, ensureShares, newToken } from './share-store.ts';
import { readSoundManifest } from './sound.ts';
import { readStoryboard, storyboardPath } from './storyboard-store.ts';
import { fail, readBody, reply, sameOrigin } from './http.ts';
import { boardVoiceDir, readVoiceManifest } from './voice.ts';
import { scriptCues } from './video-export.ts';

const text = (v: unknown, max: number) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** The storyboard a request is about: a guest's invite decides it; the owner names it. */
function boardOf(access: Access, named: unknown): string {
  if (access.role === 'guest') return access.invite.board;
  if (typeof named !== 'string' || !BOARD_NAME.test(named)) throw fail(400, 'Say which storyboard.');
  return named;
}

/** Everything a review page shows but the comments: a new one means the page fetches the storyboard again. */
// Keys sorted: a storyboard read back and one just saved hold the same things in different orders.
const sorted = (_: string, v: unknown) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => x < y ? -1 : 1)) : v;
const hash = (value: unknown) => createHash('sha1').update(JSON.stringify(value, sorted)).digest('base64url').slice(0, 16);
const stampOf = (doc: StoryboardDoc) => hash({ ...doc, review: undefined });
const hashOf = (comments: Finding[]) => hash(comments);

/**
 * The narration as subtitles, as an exported video burns them in: the script as written, each line timed by its words
 * where the voice-over has been analysed; with no voice-over yet, each scene's script shared over its time.
 */
async function subtitlesOf(board: string, doc: StoryboardDoc): Promise<Cue[]> {
  const cut = await currentProgram(board, doc).catch(() => null);
  if (cut?.program.clips.length) return scriptCues(board, cut, 0, Infinity).catch(() => []);
  return subtitleCues(doc.scenes.map(s => ({ start: s.start, seconds: durationOf(s), text: s.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' ') })));
}

/** What a review page shows: the storyboard with only its comments among the review's findings, its audio and subtitles. */
export async function shareView(board: string, doc?: StoryboardDoc): Promise<ShareView> {
  const d = doc ?? await readStoryboard(board);
  const shown: StoryboardDoc = d.review ? { ...d, review: { ...d.review, findings: commentsOf(d) } } : d;
  const [voice, sound, subtitles] = await Promise.all([readVoiceManifest(boardVoiceDir(board)).catch(() => null), readSoundManifest(board).catch(() => null), subtitlesOf(board, d)]);
  return { doc: shown, voice, sound, subtitles, stamp: stampOf(d), hash: hashOf(commentsOf(d)) };
}
/** The comments alone, when someone has written: none when the page has them already (`have` is their hash). */
function shareComments(doc: StoryboardDoc, have: string | null): ShareComments {
  const comments = commentsOf(doc), now = hashOf(comments);
  return { ...(now !== have && { comments }), hash: now, stamp: stampOf(doc) };
}
/**
 * What a write sends back: what it made, and the comments' hash before it as well as after, so a page that had the
 * comments just before takes the new hash, and one that missed someone else's meanwhile fetches them on its next look.
 */
function written(doc: StoryboardDoc, made: Pick<ShareWritten, 'comment' | 'reply'>, before: Finding[]): ShareWritten {
  return { ...made, before: hashOf(before), hash: hashOf(commentsOf(doc)), stamp: stampOf(doc) };
}

/** The name a comment is written under: who the guest said they are. */
function nameOf(v: unknown) {
  const name = text(v, MAX_GUEST_NAME);
  if (!name) throw fail(400, 'Say your name: it is shown with your comment.');
  return name;
}

export function shareApi(): Plugin {
  return {
    name: 'cs-motion-share',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [url, query] = (req.url ?? '').split('?');
        if (!url.startsWith('/api/share/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        const access = accessOf(req);
        if (access.role === 'stranger') return reply(res, 403, { error: 'This studio is private: open it with the invite link you were sent.' });
        const params = new URLSearchParams(query ?? ''), post = req.method === 'POST';
        try {
          const body = post ? JSON.parse((await readBody(req)) || '{}') as Record<string, unknown> : {};
          const owner = () => { if (access.role !== 'owner') throw fail(403, 'Only the studio\'s owner can manage invites.'); };

          if (url === '/api/share/invites' && !post) {
            owner();
            const board = boardOf(access, params.get('board')), shares = await ensureShares();
            const doc = await readStoryboard(board).catch(() => null), comments = doc ? commentsOf(doc) : [];
            const count = (id: string) => comments.reduce((n, f) => n + (f.invite === id ? 1 : 0) + (f.replies ?? []).filter(r => r.invite === id).length, 0);
            const invites: InviteView[] = shares.invites.filter(i => i.board === board).map(i => ({ ...i, comments: count(i.id) }));
            return reply(res, 200, { invites: invites.reverse(), ...(shares.base && { base: shares.base }), ownerKey: shares.ownerKey });
          }
          if (url === '/api/share/invites' && post) {
            owner();
            const board = boardOf(access, body.board), label = text(body.label, MAX_INVITE_LABEL);
            if (!existsSync(storyboardPath(board))) throw fail(404, `No storyboard "${board}".`);
            const invite = await changeShares(s => {
              const made = { id: newToken().slice(0, 10), token: newToken(), board, ...(label && { label }), created: Date.now() };
              return { shares: { ...s, invites: [...s.invites, made] }, result: made };
            });
            return reply(res, 200, { ...invite, comments: 0 });
          }
          if (url === '/api/share/revoke' && post) {
            owner();
            const ok = await changeShares(s => {
              const found = s.invites.some(i => i.id === body.id && !i.revoked);
              return { shares: { ...s, invites: s.invites.map(i => i.id === body.id && !i.revoked ? { ...i, revoked: Date.now() } : i) }, result: found };
            });
            if (!ok) throw fail(404, 'That invite is gone or already revoked.');
            return reply(res, 200, { ok });
          }
          if (url === '/api/share/base' && post) {
            owner();
            let base = '';
            if (typeof body.base === 'string' && body.base.trim()) {
              try { const u = new URL(body.base.trim()); if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error(); base = u.origin; }
              catch { throw fail(400, 'The address is a web address, like https://name.trycloudflare.com.'); }
            }
            const saved = await changeShares(s => { const { base: _, ...rest } = s; return { shares: base ? { ...rest, base } : rest, result: base }; });
            return reply(res, 200, saved ? { base: saved } : {});
          }

          if (url === '/api/share/me' && !post) {
            const board = boardOf(access, params.get('board'));
            const doc = await readStoryboard(board);
            if (access.role === 'guest') {
              const id = access.invite.id;
              await changeShares(s => ({ shares: { ...s, invites: s.invites.map(i => i.id === id ? { ...i, opened: (i.opened ?? 0) + 1, lastOpened: Date.now() } : i) }, result: null }));
            }
            return reply(res, 200, { role: access.role, board, title: doc.title, ...(access.role === 'guest' && access.invite.label && { label: access.invite.label }) });
          }
          if (url === '/api/share/view' && !post) return reply(res, 200, await shareView(boardOf(access, params.get('board'))));
          if (url === '/api/share/comments' && !post) return reply(res, 200, shareComments(await readStoryboard(boardOf(access, params.get('board'))), params.get('have')));

          const guest = () => ({ by: nameOf(body.name), ...(access.role === 'guest' && { invite: access.invite.id }) });
          if (url === '/api/share/comment' && post) {
            const c = body as Partial<ShareComment>, board = boardOf(access, c.board), doc = await readStoryboard(board);
            const scene = doc.scenes.find(s => s.id === c.scene);
            if (!scene) throw fail(404, 'That scene is no longer in the storyboard. Reload the page.');
            if (!GUEST_SECTIONS.includes(c.section as never)) throw fail(400, 'Comment on the scene, its picture, the narration or what viewers see.');
            const length = c.section === 'narration' ? scene.narration.length : c.section === 'visuals' ? scene.visuals.length : 0;
            if (c.item !== undefined && !(Number.isInteger(c.item) && c.item >= 0 && c.item < length)) throw fail(400, 'That part of the scene is gone. Reload the page.');
            // A part of the picture belongs to the scene as a whole, at the moment it was marked.
            const area = c.area === undefined ? undefined : isFrameArea(c.area) && c.section === 'scene' ? c.area : null;
            if (area === null) throw fail(400, 'Mark a part of the picture inside the frame.');
            const at = typeof c.at === 'number' && Number.isFinite(c.at) ? Math.round(Math.min(Math.max(0, c.at), scene.end - scene.start) * 10) / 10 : undefined;
            const words = typeof c.text === 'string' ? c.text.trim() : '';
            if (!words || words.length > MAX_NOTE_CHARS) throw fail(400, `Write the comment in at most ${MAX_NOTE_CHARS} characters.`);
            // The picture is quoted in words, so the creator's plan and its chat read where it points without the frame. On a
            // lesson the comment is on a state of it: its line (the step, the knobs' stops, the spot) is the quote, as the
            // Lesson workspace writes its own (src/lesson/build.ts), so opening it puts the lesson back there.
            const lessonLine = doc.kind === 'lesson' ? text(c.quote, 600) : '';
            if (doc.kind === 'lesson' && !(area && lessonNoteState(lessonLine, []))) throw fail(400, 'Click what the comment is about in the lesson.');
            const quote = lessonLine || (area ? `The picture at ${(at ?? 0).toFixed(1)} s into the scene, ${frameAreaWords(area)}` : text(c.quote, MAX_NOTE_CHARS));
            const anchor = { section: c.section!, ...(c.item !== undefined && { item: c.item }), ...(quote && { quote }), ...(at !== undefined && { at }), ...(area && { area }) };
            const saved = await changeFindings(board, { add: { kind: 'note', text: words, scenes: [scene.id], anchor }, guest: guest() });
            // Findings are written one at a time and a new one goes last: the comments before it are all but the last.
            const comments = commentsOf(saved);
            return reply(res, 200, written(saved, { comment: comments.at(-1)! }, comments.slice(0, -1)));
          }
          if (url === '/api/share/reply' && post) {
            const r = body as Partial<ShareReply>, board = boardOf(access, r.board), doc = await readStoryboard(board);
            // Only the comments a guest can see can be answered.
            if (!commentsOf(doc).some(f => f.id === r.id)) throw fail(404, 'That comment is gone. Reload the page.');
            const words = typeof r.text === 'string' ? r.text.trim() : '';
            if (!words || words.length > MAX_NOTE_CHARS) throw fail(400, `Write the reply in at most ${MAX_NOTE_CHARS} characters.`);
            const saved = await changeFindings(board, { reply: { id: r.id!, text: words }, guest: guest() });
            const comments = commentsOf(saved), answered = comments.find(f => f.id === r.id)!, replies = answered.replies!;
            const { replies: _, ...bare } = answered;
            const before = comments.map(f => f === answered ? replies.length > 1 ? { ...f, replies: replies.slice(0, -1) } : bare : f);
            return reply(res, 200, written(saved, { reply: { id: answered.id, reply: replies.at(-1)! } }, before));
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
