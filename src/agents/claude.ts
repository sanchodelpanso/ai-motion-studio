// Claude through the local Claude Code CLI. The browser cannot start processes, so the dev server
// runs `claude -p` (tools/claude-cli.ts) and streams simplified events back.
import type { ChatClient, ChatMessage, ChatRequest, ChatResult } from './ollama.ts';

export const CLAUDE_MODELS: readonly { id: string; label: string; note: string; minVersion?: string }[] = [
  { id: 'sonnet', label: 'Sonnet', note: 'fast, strong' },
  { id: 'opus', label: 'Opus', note: 'most careful' },
  // The CLI refuses a model it is too old to know, so the picker says so before a run fails on it.
  { id: 'claude-opus-5-5', label: 'Opus 5.5', note: 'pinned version', minVersion: '2.1.280' },
  { id: 'claude-fable-5-2', label: 'Fable 5.2', note: 'most capable', minVersion: '2.1.319' },
  // the alias is whichever Fable the installed Claude Code takes it for (2.1.319: Fable 5.1, not 5.2)
  { id: 'fable', label: 'Fable (Claude Code\'s pick)', note: 'version set by the CLI' },
  { id: 'haiku', label: 'Haiku', note: 'fastest' },
];

/** Whether Claude Code `version` ("2.1.267") is at least `min`. Unknown versions are given the benefit of the doubt. */
export function cliAtLeast(version: string | undefined, min: string | undefined): boolean {
  if (!min || !version) return true;
  const parts = (v: string) => (v.match(/\d+(?:\.\d+)*/)?.[0] ?? '').split('.').map(Number);
  const a = parts(version), b = parts(min);
  if (!a.length || a.some(Number.isNaN)) return true;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return true;
}
export const CLAUDE_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
export type ClaudeEffort = typeof CLAUDE_EFFORTS[number];

export type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; source: { type: 'base64'; media_type: string; data: string } };

/** One request for `claude -p`: a system prompt and a single user turn. */
export interface ClaudeTurn { system: string; content: ContentBlock[] }

/** Events the dev server streams to the browser, one JSON object per line. */
/**
 * The subscription's own meters, as the Claude CLI reports them before a request: how much of the 5-hour session
 * window and of the 7-day window is used (0–1), and when each resets (epoch seconds).
 */
export interface ClaudeLimits { session: number; week: number; sessionResets: number; weekResets: number; status: string }

export type ClaudeStreamEvent =
  | { type: 'text'; text: string }
  | { type: 'thinking' }
  | { type: 'done'; content: string; outputTokens: number; inputTokens?: number; cachedTokens?: number; apiSeconds: number; totalSeconds: number; cost: number; limits?: ClaudeLimits }
  | { type: 'error'; message: string };

/** Guess an image's media type from its first bytes (the CLI needs it; data URLs are not always kept). */
export function imageMediaType(base64: string) {
  if (base64.startsWith('/9j/')) return 'image/jpeg';
  if (base64.startsWith('iVBOR')) return 'image/png';
  if (base64.startsWith('R0lGOD')) return 'image/gif';
  if (base64.startsWith('UklGR')) return 'image/webp';
  return 'image/png';
}

/**
 * The CLI takes one user turn, so a repair conversation (request, reply, problems) is folded into
 * one message that quotes the previous reply. `json`: the reply is a JSON object, as every generator asks; a caller
 * whose prompts ask for code or prose (and say so themselves) says false, so the system prompt does not contradict them.
 */
export function toClaudeTurn(messages: ChatMessage[], json = true): ClaudeTurn {
  const system = messages.filter(m => m.role === 'system').map(m => m.content).join('\n\n');
  const turns = messages.filter(m => m.role !== 'system');
  const images = turns.flatMap(m => m.images ?? []);
  const [first, ...rest] = turns;
  const parts = [first?.content ?? ''];
  for (const m of rest) {
    parts.push(m.role === 'assistant' ? `Your previous reply was:\n${m.content}` : m.content);
  }
  return {
    system: json ? `${system}\n\nReply with the JSON object only: no explanation before or after it.` : system,
    content: [
      ...images.map(data => ({ type: 'image' as const, source: { type: 'base64' as const, media_type: imageMediaType(data), data } })),
      { type: 'text', text: parts.join('\n\n') },
    ],
  };
}

export interface ClaudeStatus { available: boolean; version?: string; error?: string }

export class ClaudeCliClient implements ChatClient {
  constructor(private options: { effort?: ClaudeEffort; base?: string } = {}) {}

  async status(): Promise<ClaudeStatus> {
    const res = await fetch(`${this.options.base ?? ''}/api/claude/status`);
    if (!res.ok) return { available: false, error: `Status check failed (${res.status})` };
    return res.json();
  }

  async chat(req: ChatRequest): Promise<ChatResult> {
    const res = await fetch(`${this.options.base ?? ''}/api/claude/chat`, {
      method: 'POST',
      signal: req.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: req.model, effort: this.options.effort ?? 'medium', ...toClaudeTurn(req.messages) }),
    });
    if (!res.ok || !res.body) throw new Error(`Claude CLI request failed: ${res.status} ${await res.text().catch(() => '')}`.trim());
    return readClaudeStream(res.body, req);
  }
}

/** Consume the dev server's NDJSON event stream. Shared with tests. */
export async function readClaudeStream(body: ReadableStream<Uint8Array>, req: Pick<ChatRequest, 'onToken' | 'onStatus'>): Promise<ChatResult> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '', text = '', thinking = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      const event = JSON.parse(line) as ClaudeStreamEvent;
      if (event.type === 'thinking' && !thinking) { thinking = true; req.onStatus?.('thinking'); }
      if (event.type === 'text') {
        if (!text) req.onStatus?.('writing');
        text += event.text;
        req.onToken?.(event.text, text);
      }
      if (event.type === 'error') throw new Error(event.message);
      if (event.type === 'done') {
        return { content: event.content || text, evalCount: event.outputTokens, evalSeconds: event.apiSeconds, loadSeconds: 0, totalSeconds: event.totalSeconds, cost: event.cost };
      }
    }
  }
  throw new Error('The Claude CLI stopped without a result.');
}
