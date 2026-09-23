// Minimal Ollama client. In the browser it goes through the dev server's /ollama proxy;
// Node scripts pass the Ollama URL directly.

export interface OllamaModel {
  name: string;
  size: number;
  parameterSize?: string;
  family?: string;
  capabilities: string[];
}

export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  /** Base64 images, for vision models. */
  images?: string[];
  /** On an assistant turn: the calls it asked for. */
  tool_calls?: { function: { name: string; arguments: Record<string, unknown> } }[];
  /** On a tool turn: which tool produced this result. */
  tool_name?: string;
}

/** A tool the model may call, in Ollama's (OpenAI-shaped) form. */
export interface ToolSpec {
  type: 'function';
  function: { name: string; description?: string; parameters: object };
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  /** A JSON Schema: Ollama constrains decoding so the reply always matches it. */
  format?: object;
  /** Tools the model may call. Streaming is turned off while tools are in play, so calls arrive whole. */
  tools?: ToolSpec[];
  temperature?: number;
  numCtx?: number;
  numPredict?: number;
  think?: boolean;
  signal?: AbortSignal;
  onToken?(delta: string, text: string): void;
  /** Reasoning as it streams, for models that think before answering. */
  onThinking?(delta: string, text: string): void;
  /** Phase changes for engines that reason before answering. */
  onStatus?(status: 'thinking' | 'writing'): void;
}

export interface ChatResult {
  content: string;
  /** Reasoning the model streamed before its answer, when it reported any. */
  thinking?: string;
  /** Tools the model asked to call this turn. */
  toolCalls?: ToolCall[];
  evalCount: number;
  evalSeconds: number;
  loadSeconds: number;
  totalSeconds: number;
  /** Reported by the Claude CLI, in USD. */
  cost?: number;
}

export interface ChatClient {
  chat(request: ChatRequest): Promise<ChatResult>;
}

export class OllamaClient implements ChatClient {
  constructor(private base = '/ollama') {}

  private async json<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.base}${path}`, init);
    if (!res.ok) throw new Error(`Ollama ${path} failed: ${res.status} ${await res.text().catch(() => '')}`.trim());
    return res.json() as Promise<T>;
  }

  version() {
    return this.json<{ version: string }>('/api/version').then(v => v.version);
  }

  /** Installed models with their capabilities (vision, thinking…). Embedding models are left out. */
  async models(): Promise<OllamaModel[]> {
    const { models } = await this.json<{ models: { name: string; size: number; details?: { parameter_size?: string; family?: string } }[] }>('/api/tags');
    const out = await Promise.all(models.map(async m => {
      const info = await this.json<{ capabilities?: string[] }>('/api/show', { method: 'POST', body: JSON.stringify({ model: m.name }) }).catch(() => ({ capabilities: [] as string[] }));
      return { name: m.name, size: m.size, parameterSize: m.details?.parameter_size, family: m.details?.family, capabilities: info.capabilities ?? [] };
    }));
    return out.filter(m => !m.capabilities.includes('embedding') && m.capabilities.includes('completion'));
  }

  async chat(req: ChatRequest): Promise<ChatResult> {
    const started = performance.now();
    const res = await fetch(`${this.base}/api/chat`, {
      method: 'POST',
      signal: req.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: req.model,
        messages: req.messages,
        // Tool calls arrive in fragments when streaming; a tool turn is short, so take it in one piece.
        stream: !req.tools?.length,
        ...(req.format && { format: req.format }),
        ...(req.tools?.length && { tools: req.tools }),
        ...(req.think !== undefined && { think: req.think }),
        options: { temperature: req.temperature ?? 0.4, num_ctx: req.numCtx ?? 32768, num_predict: req.numPredict ?? 8000 },
      }),
    });
    if (!res.ok || !res.body) throw new Error(`Ollama chat failed: ${res.status} ${await res.text().catch(() => '')}`.trim());
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '', content = '', thinking = '';
    let toolCalls: ToolCall[] | undefined;
    let final: Record<string, number> = {};
    // A streamed reply is one JSON object per line; a tool turn is a single object with no trailing newline.
    const lines = () => {
      const out: string[] = [];
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) { out.push(buffer.slice(0, nl)); buffer = buffer.slice(nl + 1); }
      return out;
    };
    for (let reading = true; reading;) {
      const { done, value } = await reader.read();
      reading = !done;
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const pending = lines();
      if (done && buffer.trim()) { pending.push(buffer); buffer = ''; }
      for (const raw of pending) {
        const line = raw.trim();
        if (!line) continue;
        const chunk = JSON.parse(line);
        if (chunk.error) throw new Error(`Ollama: ${chunk.error}`);
        // Thinking models stream their reasoning in a separate field. Reporting it keeps the caller
        // informed instead of silent, sometimes for minutes, while nothing lands in `content`.
        const reasoning: string = chunk.message?.thinking ?? '';
        if (reasoning) {
          if (!thinking) req.onStatus?.('thinking');
          thinking += reasoning;
          req.onThinking?.(reasoning, thinking);
        }
        const delta: string = chunk.message?.content ?? '';
        if (delta) {
          if (!content) req.onStatus?.('writing');
          content += delta;
          req.onToken?.(delta, content);
        }
        const calls = chunk.message?.tool_calls as { function?: { name?: string; arguments?: unknown } }[] | undefined;
        for (const call of calls ?? []) {
          if (!call.function?.name) continue;
          const args = call.function.arguments;
          (toolCalls ??= []).push({ name: call.function.name, arguments: (typeof args === 'string' ? JSON.parse(args || '{}') : args ?? {}) as Record<string, unknown> });
        }
        if (chunk.done) final = chunk;
      }
    }
    return {
      // Some models keep their thinking block open through a constrained reply (qwen3-vl does, even
      // when `think: false` is asked for), so the whole answer arrives as reasoning and `content`
      // stays empty. The reply is right there; use it rather than failing the attempt.
      content: content || thinking,
      ...(thinking && { thinking }),
      ...(toolCalls && { toolCalls }),
      evalCount: final.eval_count ?? 0,
      evalSeconds: (final.eval_duration ?? 0) / 1e9,
      loadSeconds: (final.load_duration ?? 0) / 1e9,
      totalSeconds: (performance.now() - started) / 1000,
    };
  }
}

/** Prefer a coder or instruct model; they follow the JSON schema best. */
export function pickDefaultModel(models: OllamaModel[]) {
  const score = (m: OllamaModel) => (/coder/i.test(m.name) ? 4 : 0) + (/instruct/i.test(m.name) ? 2 : 0) + (m.capabilities.includes('thinking') ? -1 : 0) + Math.min(3, m.size / 6e9);
  return [...models].sort((a, b) => score(b) - score(a))[0]?.name ?? '';
}
