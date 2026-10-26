// Sharing a storyboard to review: invite links that open one storyboard to watch and to comment on its narration and
// visuals (src/review/), the owner's own link for the whole studio through a tunnel, and the API both sides call
// (tools/vite-share.ts). Who may reach what is decided by the server's gate (tools/share-gate.ts), not by the pages.
import type { SoundManifest } from '../sound/api.ts';
import type { VoiceManifest } from '../voice/api.ts';
import type { Cue } from '../voice/subtitles.ts';
import type { Finding, FindingReply, FrameArea, StoryboardDoc } from './types.ts';
import { apiFetch, serverError } from '../api-fetch.ts';

export const MAX_GUEST_NAME = 60;
export const MAX_INVITE_LABEL = 60;
/** Where a guest's name is kept on their device: there are no accounts yet. */
export const GUEST_NAME_KEY = 'cs-motion.guest.name';
/** What guests comment on: the scene as a whole (or a part of its picture), what the viewer hears and what they see. */
export const GUEST_SECTIONS = ['scene', 'narration', 'visuals'] as const;
export type GuestSection = typeof GUEST_SECTIONS[number];

export interface InviteView {
  id: string;
  token: string;
  board: string;
  label?: string;
  created: number;
  revoked?: number;
  opened?: number;
  lastOpened?: number;
  /** Comments and replies written with it. */
  comments: number;
}
export interface ShareStatus { invites: InviteView[]; base?: string; ownerKey: string }
export interface ShareMe { role: 'owner' | 'guest'; board: string; title: string; label?: string }
/**
 * What the review page plays and shows: the storyboard (with only its comments among its findings) and its audio.
 * `stamp` changes only when something besides the comments does, and `hash` when the comments do: a page keeps up with
 * the comments alone (ShareComments, sent only when its hash is not the page's) and fetches the whole storyboard again
 * only when its stamp is new.
 */
export interface ShareView { doc: StoryboardDoc; voice: VoiceManifest | null; sound: SoundManifest | null; subtitles: Cue[]; stamp: string; hash: string }
export interface ShareComments { comments?: Finding[]; hash: string; stamp: string }
/** What a comment or reply sends back: only what it made, and the comments' hash before and after it. */
export interface ShareWritten { comment?: Finding; reply?: { id: string; reply: FindingReply }; before: string; hash: string; stamp: string }
/** `at` and `area` make a comment on the scene one on its picture: the seconds into the scene and the part marked. */
export interface ShareComment { board?: string; name: string; scene: string; section: GuestSection; item?: number; quote?: string; at?: number; area?: FrameArea; text: string }
export interface ShareReply { board?: string; name: string; id: string; text: string }

const trimSlash = (base: string) => base.replace(/\/+$/, '');
export const inviteLink = (base: string, token: string) => `${trimSlash(base)}/invite/${token}`;
export const ownerLink = (base: string, key: string) => `${trimSlash(base)}/owner/${key}`;
/** Whether an address is this computer's own: links made from it open nowhere else. */
export const isLocalAddress = (origin: string) => { try { return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname); } catch { return true; } };

/** The comments on the plan's scenes (findings anchored to a part of a scene): all a guest sees of the review. */
export const commentsOf = (doc: Pick<StoryboardDoc, 'review'>): Finding[] => (doc.review?.findings ?? []).filter(f => !!f.anchor && !!f.scenes?.length);

/** Who wrote a comment or reply, as a guest sees it: the guest's name, or the creator. */
export const authorOf = (f: { by?: string }) => f.by ?? 'Creator';

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? serverError(res));
  return res.json() as Promise<T>;
}
const send = (body: unknown) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const q = (board?: string) => board ? `?board=${encodeURIComponent(board)}` : '';

export const shareApi = {
  /** The owner's: the board's invites, the address links are made with, and the owner's key. */
  status: (board: string) => apiFetch(`/api/share/invites${q(board)}`).then(r => json<ShareStatus>(r)),
  create: (board: string, label: string) => apiFetch('/api/share/invites', send({ board, label })).then(r => json<InviteView>(r)),
  revoke: (id: string) => apiFetch('/api/share/revoke', send({ id })).then(r => json<{ ok: boolean }>(r)),
  setBase: (base: string) => apiFetch('/api/share/base', send({ base })).then(r => json<{ base?: string }>(r)),
  /** The review page's: who it is for, what it shows, and comments and replies (`board` only when the owner previews). */
  me: (board?: string) => apiFetch(`/api/share/me${q(board)}`).then(r => json<ShareMe>(r)),
  view: (board?: string) => apiFetch(`/api/share/view${q(board)}`).then(r => json<ShareView>(r)),
  /** The comments, unless `have` (the hash the page has) is still theirs. */
  comments: (board: string | undefined, have: string) => apiFetch(`/api/share/comments?${new URLSearchParams({ ...(board && { board }), have })}`).then(r => json<ShareComments>(r)),
  comment: (comment: ShareComment) => apiFetch('/api/share/comment', send(comment)).then(r => json<ShareWritten>(r)),
  reply: (reply: ShareReply) => apiFetch('/api/share/reply', send(reply)).then(r => json<ShareWritten>(r)),
};
