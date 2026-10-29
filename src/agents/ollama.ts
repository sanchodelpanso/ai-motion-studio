import { observedChat } from './telemetry.ts';
// Minimal Ollama client. In the browser it goes through the dev server's /ollama proxy;
// Node scripts pass the Ollama URL directly. MLX models (src/agents/mlx.ts) are listed and chatted through it too.
import { MLX_MODELS, isMlxModel, mlxBase, mlxChat, mlxModels } from './mlx.ts';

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
  /** The engine may search the web and read pages before it answers (Claude: WebSearch and WebFetch); others ignore it. */
  research?: boolean;
  temperature?: number;
  numCtx?: number;
  numPredict?: number;
  think?: boolean;
  /** Soft reasoning depth for MLX Qwen3.8; does not shorten the final-answer token allowance. */
  reasoningEffort?: 'low' | 'medium' | 'xhigh';
  signal?: AbortSignal;
  /** What the call is for, in the usage log (renders/claude-usage.jsonl): "motion:sequence scene@take". */
  job?: string;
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
  /** Tokens read this turn (Claude CLI): all of them, and those of them read from the cache. */
  inputTokens?: number;
  cachedTokens?: number;
  /** The subscription's meters before this request (Claude CLI). */
  limits?: import('./claude.ts').ClaudeLimits;
}

export interface ChatClient {
  chat(request: ChatRequest): Promise<ChatResult>;
}

// In the browser the dev server says first whether Ollama is up (vite.config.ts), so nothing is sent to it while it is
// off. One answer serves every engine picker on the page for a few seconds.
let probe: { at: number; answer: Promise<{ url: string; version?: string }> } | undefined;
const ollamaUp = () => {
  if (!probe || Date.now() - probe.at > 5000)
    probe = { at: Date.now(), answer: fetch('/__ollama').then(r => r.json(), () => ({ url: 'the dev server' })) };
  return probe.answer;
};

export class OllamaClient implements ChatClient {
  constructor(private base = '/ollama') {}

  /** Throws when Ollama is not running; Node scripts, which call it directly, find out from the request itself. */
  private async running() {
    if (this.base !== '/ollama') return undefined;
    const { url, version } = await ollamaUp();
    if (!version) throw new Error(`nothing answers at ${url}`);
    return version;
  }

  private async json<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.base}${path}`, init);
    if (!res.ok) throw new Error(`Ollama ${path} failed: ${res.status} ${await res.text().catch(() => '')}`.trim());
    return res.json() as Promise<T>;
  }

  async version() {
    return await this.running() ?? this.json<{ version: string }>('/api/version').then(v => v.version);
  }

  /** Installed models with their capabilities (vision, thinking…). Embedding models are left out. */
  async models(): Promise<OllamaModel[]> {
    const mlx = await mlxModels(mlxBase(this.base)).catch(() => []);
    // MLX models are offered with Ollama not running.
    const tags = await this.running().then(() => this.json<{ models: { name: string; size: number; details?: { parameter_size?: string; family?: string } }[] }>('/api/tags')).catch(e => { if (mlx.length) return null; throw e; });
    if (!tags) return mlx;
    const { models } = tags;
    
    // Inject requested cloud models
    const cloudModels = [
      { name: 'gemma4:31b-cloud', size: 31e9 },
      { name: 'gpt-oss:120b-cloud', size: 120e9 },
      { name: 'gpt-oss:20b-cloud', size: 20e9 },
      { name: 'nemotron-3-nano:30b-cloud', size: 30e9 },
      { name: 'nemotron-3-super:cloud', size: 70e9 },
      { name: 'nemotron-3-ultra:cloud', size: 140e9 }
    ];
    for (const cm of cloudModels) {
      if (!models.some(m => m.name === cm.name)) {
        models.push({ name: cm.name, size: cm.size });
      }
    }

    const out = await Promise.all(models.map(async m => {
      const info = await this.json<{ capabilities?: string[] }>('/api/show', { method: 'POST', body: JSON.stringify({ model: m.name }) }).catch(() => ({ capabilities: [] as string[] }));
      const capabilities = info.capabilities ?? [];
      const visionCloudModels = ['gemma4:31b', 'gpt-oss:120b', 'gpt-oss:20b', 'nemotron-3-nano:30b', 'nemotron-3-super', 'nemotron-3-ultra'];
      if (visionCloudModels.some(v => m.name.includes(v))) {
        if (!capabilities.includes('vision')) capabilities.push('vision');
        if (!capabilities.includes('tools')) capabilities.push('tools');
        if (!capabilities.includes('completion')) capabilities.push('completion');
      }
      return { name: m.name, size: m.size, parameterSize: m.details?.parameter_size, family: m.details?.family, capabilities };
    }));
    return [...mlx, ...out.filter(m => !m.capabilities.includes('embedding') && m.capabilities.includes('completion'))];
  }

  chat(req: ChatRequest): Promise<ChatResult> {
    return observedChat(isMlxModel(req.model) ? 'mlx' : 'ollama', req, request => this.chatUnobserved(request));
  }

  private async chatUnobserved(req: ChatRequest): Promise<ChatResult> {
    if (isMlxModel(req.model)) return mlxChat(mlxBase(this.base), req);
    const started = performance.now();
    const tryFetch = async (messages: ChatMessage[]) => fetch(`${this.base}/api/chat`, {
      method: 'POST',
      signal: req.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: req.model,
        messages,
        // Tool calls arrive in fragments when streaming; a tool turn is short, so take it in one piece.
        stream: !req.tools?.length,
        ...(req.format && { format: req.format }),
        ...(req.tools?.length && { tools: req.tools }),
        ...(req.think !== undefined && { think: req.think }),
        options: { temperature: req.temperature ?? 0.4, num_ctx: req.numCtx ?? 32768, num_predict: req.numPredict ?? 8000 },
      }),
    });

    let res = await tryFetch(req.messages);
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      if (res.status === 400 && errText.includes('multimodal')) {
        // The provider model doesn't support vision, fallback to text-only mode
        const stripped = req.messages.map(m => {
          if (!m.images) return m;
          const { images, ...rest } = m;
          return rest;
        });
        res = await tryFetch(stripped);
      } else if (res.status === 404 && errText.includes('not found')) {
        throw new Error(`Ollama model not found: ${req.model}. If this is a cloud model, ensure OLLAMA_HOST / OLLAMA_URL is set to your provider's endpoint, or run 'ollama pull ${req.model}' locally.`);
      } else {
        throw new Error(`Ollama chat failed: ${res.status} ${errText}`.trim());
      }
    }
    
    if (!res.ok || !res.body) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Ollama chat failed: ${res.status} ${errText}`.trim());
    }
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

/** Prefer an MLX model (faster, and it sees pictures), then a coder or instruct model; they follow the JSON schema best. */
export function pickDefaultModel(models: OllamaModel[]) {
  const listed = (name: string) => MLX_MODELS.indexOf(name.slice('mlx:'.length));
  const score = (m: OllamaModel) => (isMlxModel(m.name) ? 10 + (listed(m.name) < 0 ? 0 : 5 - listed(m.name)) : 0) + (/coder/i.test(m.name) ? 4 : 0) + (/instruct/i.test(m.name) ? 2 : 0) + (m.capabilities.includes('thinking') ? -1 : 0) + Math.min(3, m.size / 6e9);
  return [...models].sort((a, b) => score(b) - score(a))[0]?.name ?? '';
}
