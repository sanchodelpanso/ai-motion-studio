// Minimal Ollama client. In the browser it goes through the dev server's /ollama proxy;
// Node scripts pass the Ollama URL directly.

export interface OllamaModel {
  name: string;
  size: number;
  parameterSize?: string;
  family?: string;
  capabilities: string[];
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  /** Base64 images, for vision models. */
  images?: string[];
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  /** A JSON Schema: Ollama constrains decoding so the reply always matches it. */
  format?: object;
  temperature?: number;
  numCtx?: number;
  numPredict?: number;
  think?: boolean;
  signal?: AbortSignal;
  onToken?(delta: string, text: string): void;
  /** Phase changes for engines that reason before answering. */
  onStatus?(status: 'thinking' | 'writing'): void;
}

export interface ChatResult {
  content: string;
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
        stream: true,
        ...(req.format && { format: req.format }),
        ...(req.think !== undefined && { think: req.think }),
        options: { temperature: req.temperature ?? 0.4, num_ctx: req.numCtx ?? 16384, num_predict: req.numPredict ?? 8000 },
      }),
    });
    if (!res.ok || !res.body) throw new Error(`Ollama chat failed: ${res.status} ${await res.text().catch(() => '')}`.trim());
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '', content = '';
    let final: Record<string, number> = {};
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        const chunk = JSON.parse(line);
        if (chunk.error) throw new Error(`Ollama: ${chunk.error}`);
        const delta: string = chunk.message?.content ?? '';
        if (delta) { content += delta; req.onToken?.(delta, content); }
        if (chunk.done) final = chunk;
      }
    }
    return {
      content,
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
