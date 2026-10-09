// Local models run directly on the GPU with MLX (mlx-vlm's OpenAI-compatible server), without Ollama. They are listed
// beside Ollama's as "mlx:<hugging face repo>" and OllamaClient hands their chats here, so every job that takes an
// Ollama model takes one of these too. The server loads a model on its first request; tools/mlx-server.ts starts it.
import type { ChatRequest, ChatResult, OllamaModel, ToolCall } from './ollama.ts';

export const MLX_PREFIX = 'mlx:';
export const isMlxModel = (model: string) => model.startsWith(MLX_PREFIX);

/** In the browser through the dev server's /mlx proxy; in Node straight to the server. */
export function mlxBase(ollamaBase: string) {
  if (ollamaBase.startsWith('/')) return '/mlx';
  return (typeof process !== 'undefined' && process.env.MLX_URL) || 'http://127.0.0.1:8090';
}

/**
 * Offered whenever the server is up, best first (the first is the default pick): the server's discovery skips the
 * Qwen3-VL repo, whose shard index lists shards it does not ship, and names like Qwen3.8 say nothing of vision.
 */
export const MLX_MODELS = ['lmstudio-community/Qwen3.8-27B-MLX-8bit', 'mlx-community/Qwen3-VL-30B-A3B-Instruct-8bit'];

/** Models the server can load: vision-language models, every one able to see pictures and call tools. */
export async function mlxModels(base: string): Promise<OllamaModel[]> {
  const res = await fetch(`${base}/v1/models`, { signal: AbortSignal.timeout(1500) });
  if (!res.ok) return [];
  const { data } = await res.json() as { data?: { id: string }[] };
  const ids = new Set([...MLX_MODELS, ...(data ?? []).map(m => m.id).filter(id => /vl|vision/i.test(id))]);
  return [...ids].map(id => ({ id })).map(m => ({
    name: `${MLX_PREFIX}${m.id}`, size: 0, family: 'mlx', capabilities: ['completion', 'vision', 'tools'],
  }));
}

type OpenAIContent = string | ({ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } })[];

export async function mlxChat(base: string, req: ChatRequest): Promise<ChatResult> {
  const started = performance.now();
  const messages = req.messages.map(m => {
    const content: OpenAIContent = m.images?.length
      ? [...m.images.map(b64 => ({ type: 'image_url' as const, image_url: { url: `data:image/png;base64,${b64}` } })), { type: 'text' as const, text: m.content }]
      : m.content;
    if (m.role === 'tool') return { role: 'tool', content, ...(m.tool_name && { name: m.tool_name }) };
    if (m.tool_calls?.length) return { role: m.role, content, tool_calls: m.tool_calls.map((c, i) => ({ id: `call_${i}`, type: 'function', function: { name: c.function.name, arguments: JSON.stringify(c.function.arguments) } })) };
    return { role: m.role, content };
  });
  const stream = !req.tools?.length;
  let res: Response;
  try {
    res = await fetch(`${base}/v1/chat/completions`, {
      method: 'POST',
      signal: req.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: req.model.slice(MLX_PREFIX.length),
        messages,
        stream,
        ...(stream && { stream_options: { include_usage: true } }),
        ...(req.format && { response_format: { type: 'json_schema', json_schema: { name: 'reply', schema: req.format, strict: true } } }),
        ...(req.tools?.length && { tools: req.tools }),
        temperature: req.temperature ?? 0.4,
        max_tokens: req.numPredict ?? 8000,
      }),
    });
  } catch (e) {
    if (req.signal?.aborted) throw e;
    throw new Error(`The MLX server is not running at ${base}: the API process starts it (tools/mlx-server.ts), or run "npm run mlx".`);
  }
  if (!res.ok || !res.body) throw new Error(`MLX chat failed: ${res.status} ${await res.text().catch(() => '')}`.trim());

  let content = '', toolCalls: ToolCall[] | undefined, outputTokens = 0, firstToken = 0;
  const callsOf = (calls?: { function?: { name?: string; arguments?: unknown } }[]) => {
    for (const c of calls ?? []) {
      if (!c.function?.name) continue;
      const args = c.function.arguments;
      (toolCalls ??= []).push({ name: c.function.name, arguments: (typeof args === 'string' ? JSON.parse(args || '{}') : args ?? {}) as Record<string, unknown> });
    }
  };
  if (!stream) {
    const reply = await res.json();
    const message = reply.choices?.[0]?.message ?? {};
    content = message.content ?? '';
    callsOf(message.tool_calls);
    outputTokens = reply.usage?.completion_tokens ?? 0;
  } else {
    const reader = res.body.getReader(), decoder = new TextDecoder();
    let buffer = '';
    for (let reading = true; reading;) {
      const { done, value } = await reader.read();
      reading = !done;
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') continue;
        const chunk = JSON.parse(data);
        if (chunk.error) throw new Error(`MLX: ${chunk.error.message ?? chunk.error}`);
        const delta: string = chunk.choices?.[0]?.delta?.content ?? '';
        if (delta) {
          if (!content) { req.onStatus?.('writing'); firstToken = performance.now(); }
          content += delta;
          req.onToken?.(delta, content);
        }
        if (chunk.usage?.completion_tokens) outputTokens = chunk.usage.completion_tokens;
      }
    }
  }
  const total = (performance.now() - started) / 1000;
  return {
    content,
    ...(toolCalls && { toolCalls }),
    evalCount: outputTokens,
    evalSeconds: firstToken ? (performance.now() - firstToken) / 1000 : total,
    loadSeconds: 0,
    totalSeconds: total,
  };
}
