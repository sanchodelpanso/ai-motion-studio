// Codex through the local Codex CLI. The browser sends one generation turn to the Vite server,
// which runs `codex exec` in an isolated temporary directory and relays simplified events.
import type { ChatClient, ChatMessage, ChatRequest, ChatResult } from './ollama.ts';
import { imageMediaType } from './claude.ts';

export const CODEX_DEFAULT_MODEL = 'default';
export interface CodexModel { id: string; label: string; note: string }
/**
 * What the picker offers when the CLI cannot say which models this sign-in may use. Which models work
 * depends on the sign-in (a ChatGPT account has fewer than an API key), so the status check reads the
 * CLI's own catalog instead, and this is only the fallback.
 */
export const CODEX_MODELS: readonly CodexModel[] = [
  { id: CODEX_DEFAULT_MODEL, label: 'Codex default', note: 'current CLI default' },
  { id: 'gpt-6-astra', label: 'GPT-6 Astra', note: 'most capable' },
];
/** The picker's models: the CLI default first, then the ones this sign-in can use, or the fallback list. */
export const codexModelsOf = (status?: { models?: CodexModel[] } | null): readonly CodexModel[] =>
  status?.models?.length ? [CODEX_MODELS[0], ...status.models] : CODEX_MODELS;
export const CODEX_EFFORTS = ['low', 'medium', 'high', 'xhigh'] as const;
export type CodexEffort = typeof CODEX_EFFORTS[number];

export interface CodexTurn {
  prompt: string;
  images: { mediaType: string; data: string }[];
}

/** Flatten a repair conversation into the single prompt accepted by `codex exec`. */
/** `json`: the reply is a JSON object, as every generator asks; a caller that asks for code or prose says false. */
export function toCodexTurn(messages: ChatMessage[], json = true): CodexTurn {
  const system = messages.filter(m => m.role === 'system').map(m => m.content).join('\n\n');
  const turns = messages.filter(m => m.role !== 'system');
  const images = turns.flatMap(m => (m.images ?? []).map(data => ({ mediaType: imageMediaType(data), data })));
  const conversation = turns.map(m => `${m.role.toUpperCase()}:\n${m.content}`).join('\n\n');
  return {
    prompt: `<system>\n${system}\n</system>\n\n${conversation}${json ? '\n\nReturn the requested JSON object only, with no markdown fence or explanation.' : ''}`,
    images,
  };
}

export interface CodexStatus {
  available: boolean;
  version?: string;
  login?: string;
  error?: string;
  /** The models this sign-in can use, from the CLI's catalog (`codex debug models`); missing on older CLIs. */
  models?: CodexModel[];
}

type JsonSchema = Record<string, unknown>;

/**
 * Codex structured output follows the Responses API's strict schema rules: object fields all appear
 * in `required`, optional values are nullable, and extra properties are forbidden. The generator's
 * normalizer already drops null values, so this changes only the decoding contract.
 */
export function codexOutputSchema(schema: object): JsonSchema {
  const visit = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(visit);
    if (!value || typeof value !== 'object') return value;
    const source = value as JsonSchema;
    const out: JsonSchema = Object.fromEntries(Object.entries(source).map(([key, child]) => [key, visit(child)]));
    if (source.type === 'object' || source.properties && typeof source.properties === 'object') {
      const properties = source.properties as Record<string, object> | undefined;
      if (properties) {
        const required = new Set(Array.isArray(source.required) ? source.required as string[] : []);
        out.properties = Object.fromEntries(Object.entries(properties).map(([key, child]) => {
          const converted = visit(child) as JsonSchema;
          return [key, required.has(key) ? converted : { anyOf: [converted, { type: 'null' }] }];
        }));
        out.required = Object.keys(properties);
      }
      out.additionalProperties = false;
    }
    return out;
  };
  return visit(schema) as JsonSchema;
}

export type CodexStreamEvent =
  | { type: 'thinking' }
  | { type: 'text'; text: string }
  | { type: 'done'; content: string; outputTokens: number; totalSeconds: number }
  | { type: 'error'; message: string };

export class CodexCliClient implements ChatClient {
  constructor(private options: { effort?: CodexEffort; base?: string } = {}) {}

  async status(): Promise<CodexStatus> {
    const res = await fetch(`${this.options.base ?? ''}/api/codex/status`);
    if (!res.ok) return { available: false, error: `Status check failed (${res.status})` };
    return res.json();
  }

  async chat(req: ChatRequest): Promise<ChatResult> {
    const res = await fetch(`${this.options.base ?? ''}/api/codex/chat`, {
      method: 'POST', signal: req.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: req.model, effort: this.options.effort ?? 'medium', format: req.format, ...toCodexTurn(req.messages) }),
    });
    if (!res.ok || !res.body) throw new Error(`Codex CLI request failed: ${res.status} ${await res.text().catch(() => '')}`.trim());
    return readCodexStream(res.body, req);
  }
}

/** Consume the Vite endpoint's NDJSON stream. */
export async function readCodexStream(body: ReadableStream<Uint8Array>, req: Pick<ChatRequest, 'onToken' | 'onStatus'>): Promise<ChatResult> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '', text = '', thinking = false;
  for (;;) {
    const { done, value } = await reader.read();
    buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf('\n')) >= 0 || (done && buffer.trim())) {
      const end = nl >= 0 ? nl : buffer.length;
      const line = buffer.slice(0, end).trim();
      buffer = nl >= 0 ? buffer.slice(nl + 1) : '';
      if (!line) continue;
      const event = JSON.parse(line) as CodexStreamEvent;
      if (event.type === 'thinking' && !thinking) { thinking = true; req.onStatus?.('thinking'); }
      if (event.type === 'text') {
        if (!text) req.onStatus?.('writing');
        text += event.text;
        req.onToken?.(event.text, text);
      }
      if (event.type === 'error') throw new Error(event.message);
      if (event.type === 'done') return {
        content: event.content || text, evalCount: event.outputTokens, evalSeconds: event.totalSeconds,
        loadSeconds: 0, totalSeconds: event.totalSeconds,
      };
    }
    if (done) break;
  }
  throw new Error('The Codex CLI stopped without a result.');
}
