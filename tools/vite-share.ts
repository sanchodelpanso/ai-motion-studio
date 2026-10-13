// The share API, answered by the API process (where every storyboard write happens). The owner makes, lists and
// revokes a storyboard's invite links and says where the studio is reached from outside; a guest's review page reads
// its storyboard and audio, and comments on the narration and visuals of its scenes. The dev server's gate has let the
// request through already (tools/share-gate.ts); who it is for is worked out again here from the same cookies.
//   GET  /api/share/invites?board=<b>   owner: the board's invites (with how many comments each brought), the address
//                                       links are made with, and the owner's key
//   POST /api/share/invites {board, label?}   owner: a new invite · /api/share/revoke {id} · /api/share/base {base}
//   GET  /api/share/me[?board=]          who the review page is for (a guest's board, or the board the owner previews)
//   GET  /api/share/view[?board=]        ShareView: the storyboard with its comments, its voice-over and sound
//   POST /api/share/comment              ShareComment: a comment on a scene's narration or visuals, with its writer's name
//   POST /api/share/reply                ShareReply: a reply to a comment
import { existsSync } from 'node:fs';
import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { GUEST_SECTIONS, MAX_GUEST_NAME, MAX_INVITE_LABEL, commentsOf, type InviteView, type ShareComment, type ShareReply, type ShareView } from '../src/storyboard/share.ts';
import { BOARD_NAME, MAX_NOTE_CHARS, type StoryboardDoc } from '../src/storyboard/types.ts';
import { changeFindings } from './plan-review.ts';
import { accessOf, type Access } from './share-gate.ts';
import { changeShares, ensureShares, newToken } from './share-store.ts';
import { readSoundManifest } from './sound.ts';
import { readStoryboard, storyboardPath } from './storyboard-store.ts';
import { readBody, sameOrigin } from './vite-claude.ts';
import { boardVoiceDir, readVoiceManifest } from './voice.ts';

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const text = (v: unknown, max: number) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** The storyboard a request is about: a guest's invite decides it; the owner names it. */
function boardOf(access: Access, named: unknown): string {
  if (access.role === 'guest') return access.invite.board;
  if (typeof named !== 'string' || !BOARD_NAME.test(named)) throw fail(400, 'Say which storyboard.');
  return named;
}

/** What a review page shows: the storyboard with only its comments among the review's findings, and its audio. */
export async function shareView(board: string, doc?: StoryboardDoc): Promise<ShareView> {
  const d = doc ?? await readStoryboard(board);
  const shown: StoryboardDoc = d.review ? { ...d, review: { ...d.review, findings: commentsOf(d) } } : d;
  const [voice, sound] = await Promise.all([readVoiceManifest(boardVoiceDir(board)).catch(() => null), readSoundManifest(board).catch(() => null)]);
  return { doc: shown, voice, sound };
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

          const guest = () => ({ by: nameOf(body.name), ...(access.role === 'guest' && { invite: access.invite.id }) });
          if (url === '/api/share/comment' && post) {
            const c = body as Partial<ShareComment>, board = boardOf(access, c.board), doc = await readStoryboard(board);
            const scene = doc.scenes.find(s => s.id === c.scene);
            if (!scene) throw fail(404, 'That scene is no longer in the storyboard. Reload the page.');
            if (!GUEST_SECTIONS.includes(c.section as never)) throw fail(400, 'Comment on the narration or on what viewers see.');
            const length = c.section === 'narration' ? scene.narration.length : scene.visuals.length;
            if (c.item !== undefined && !(Number.isInteger(c.item) && c.item >= 0 && c.item < length)) throw fail(400, 'That part of the scene is gone. Reload the page.');
            const words = typeof c.text === 'string' ? c.text.trim() : '';
            if (!words || words.length > MAX_NOTE_CHARS) throw fail(400, `Write the comment in at most ${MAX_NOTE_CHARS} characters.`);
            const quote = text(c.quote, MAX_NOTE_CHARS);
            const saved = await changeFindings(board, { add: { kind: 'note', text: words, scenes: [scene.id], anchor: { section: c.section!, ...(c.item !== undefined && { item: c.item }), ...(quote && { quote }) } }, guest: guest() });
            return reply(res, 200, await shareView(board, saved));
          }
          if (url === '/api/share/reply' && post) {
            const r = body as Partial<ShareReply>, board = boardOf(access, r.board), doc = await readStoryboard(board);
            // Only the comments a guest can see can be answered.
            if (!commentsOf(doc).some(f => f.id === r.id)) throw fail(404, 'That comment is gone. Reload the page.');
            const words = typeof r.text === 'string' ? r.text.trim() : '';
            if (!words || words.length > MAX_NOTE_CHARS) throw fail(400, `Write the reply in at most ${MAX_NOTE_CHARS} characters.`);
            const saved = await changeFindings(board, { reply: { id: r.id!, text: words }, guest: guest() });
            return reply(res, 200, await shareView(board, saved));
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
