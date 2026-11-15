// The chat's routes (tools/vite-chat.ts), for the page.
import type { Chat, ChatApproval, ChatChange, ChatEngine, ChatScheduled, ChatSummary, ChatTurn, LoopScope, PageContext, Specialist } from './types.ts';
import { apiFetch, serverError } from '../api-fetch.ts';

async function json<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({})) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? serverError(res));
  return body;
}
const post = <T>(url: string, body: unknown = {}) => apiFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => json<T>(r));
const at = (scope: string, chat?: string, action?: string) => `/api/chat/${encodeURIComponent(scope)}${chat ? `/${chat}` : ''}${action ? `/${action}` : ''}`;

export interface ChatState { chat: Chat; turn: ChatTurn | null; live: { approvals: ChatApproval[]; changes: ChatChange[] }; scheduled?: ChatScheduled[] }

type Message = { text: string; context?: PageContext; engine?: ChatEngine; auto?: boolean; images?: { data: string; name?: string }[]; files?: { data: string; name: string }[] };

export const chatApi = {
  list: (scope: string) => apiFetch(at(scope)).then(r => json<ChatSummary[]>(r)),
  read: (scope: string, chat: string) => apiFetch(at(scope, chat)).then(r => json<ChatState>(r)),
  send: (scope: string, o: Message & { chat?: string }) => post<{ chat: Chat; turn: ChatTurn }>(at(scope, 'send'), o),
  /** A message to go later: at a time (ms), or once Claude's usage limit resets. */
  schedule: (scope: string, o: Message & { chat?: string; at?: number; reset?: boolean }) => post<{ chat: Chat; scheduled: ChatScheduled[] }>(at(scope, 'schedule'), o),
  unschedule: (scope: string, chat: string, scheduled: string) => post<{ scheduled: ChatScheduled[] }>(at(scope, chat, 'unschedule'), { scheduled }),
  reschedule: (scope: string, chat: string, scheduled: string, when: number) => post<{ scheduled: ChatScheduled[] }>(at(scope, chat, 'reschedule'), { scheduled, at: when }),
  /**
   * A scene, a chapter or the whole video reviewed and improved by two agents in turn, in a chat of its own
   * (tools/chat/review-loop.ts), against the creator's aim and pictures (data: URLs) when given; take: one version of
   * its scenes, changed alone, rather than the takes that play.
   */
  reviewLoop: (scope: string, o: { scope: LoopScope; chapter?: string; scene?: string; brief?: string; images?: { data: string; name?: string }[]; rounds?: number; engine: ChatEngine; reviewer?: ChatEngine; take?: string; specialists?: Specialist[] }) =>
    post<{ chat: Chat }>(at(scope, 'review-loop'), o),
  stop: (scope: string, chat: string) => post(at(scope, chat, 'stop')),
  engine: (scope: string, chat: string, engine: ChatEngine) => post<Chat>(at(scope, chat, 'engine'), { engine }),
  rename: (scope: string, chat: string, title: string) => post<Chat>(at(scope, chat, 'rename'), { title }),
  auto: (scope: string, chat: string, on: boolean) => post<Chat>(at(scope, chat, 'auto'), { on }),
  approve: (scope: string, chat: string, approval: string, ok: boolean) => post<Chat>(at(scope, chat, 'approve'), { approval, ok }),
  undo: (scope: string, chat: string, change: string) => post<Chat>(at(scope, chat, 'undo'), { change }),
  remove: (scope: string, chat: string) => post(at(scope, chat, 'delete')),
};
