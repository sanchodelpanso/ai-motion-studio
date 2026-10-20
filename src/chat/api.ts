// The chat's routes (tools/vite-chat.ts), for the page.
import type { Chat, ChatApproval, ChatChange, ChatEngine, ChatSummary, ChatTurn, PageContext } from './types.ts';

async function json<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({})) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `${res.status} ${res.statusText}`);
  return body;
}
const post = <T>(url: string, body: unknown = {}) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => json<T>(r));
const at = (scope: string, chat?: string, action?: string) => `/api/chat/${encodeURIComponent(scope)}${chat ? `/${chat}` : ''}${action ? `/${action}` : ''}`;

export interface ChatState { chat: Chat; turn: ChatTurn | null; live: { approvals: ChatApproval[]; changes: ChatChange[] } }

export const chatApi = {
  list: (scope: string) => fetch(at(scope)).then(r => json<ChatSummary[]>(r)),
  read: (scope: string, chat: string) => fetch(at(scope, chat)).then(r => json<ChatState>(r)),
  send: (scope: string, o: { chat?: string; text: string; context?: PageContext; engine?: ChatEngine; auto?: boolean; images?: { data: string; name?: string }[]; files?: { data: string; name: string }[] }) => post<{ chat: Chat; turn: ChatTurn }>(at(scope, 'send'), o),
  stop: (scope: string, chat: string) => post(at(scope, chat, 'stop')),
  engine: (scope: string, chat: string, engine: ChatEngine) => post<Chat>(at(scope, chat, 'engine'), { engine }),
  rename: (scope: string, chat: string, title: string) => post<Chat>(at(scope, chat, 'rename'), { title }),
  auto: (scope: string, chat: string, on: boolean) => post<Chat>(at(scope, chat, 'auto'), { on }),
  approve: (scope: string, chat: string, approval: string, ok: boolean) => post<Chat>(at(scope, chat, 'approve'), { approval, ok }),
  undo: (scope: string, chat: string, change: string) => post<Chat>(at(scope, chat, 'undo'), { change }),
  remove: (scope: string, chat: string) => post(at(scope, chat, 'delete')),
};
