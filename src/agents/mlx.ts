// Local models run directly on the GPU with MLX (mlx-vlm's OpenAI-compatible server), without Ollama. They are listed
// beside Ollama's as "mlx:<hugging face repo>" and OllamaClient hands their chats here, so every job that takes an
// Ollama model takes one of these too. The server loads a model on its first request; tools/mlx-server.ts starts it
// while local models are on (tools/local-models.ts).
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

/** Most a reply reasons for before it answers, in tokens: at ~16 tok/s on a dense 27B, about six minutes. */
const THINKING_BUDGET = 6000;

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
  // Think before answering, as Claude does at its default effort: a free-form reply only, since a JSON schema
  // constrains decoding from the first token and a tool turn is one of many. Instruct-only models ignore it.
  const thinking = req.think ?? (!req.format && !req.tools?.length);
  // Qwen3.8's template otherwise silently selects xhigh, even for a tiny creative request.
  // Native effort changes its reasoning instructions, without forcing an early end to thinking.
  const reasoningEffort = thinking && /(?:^|\/)Qwen3\.8-/i.test(req.model.slice(MLX_PREFIX.length))
    ? req.reasoningEffort ?? 'medium' : undefined;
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
        enable_thinking: thinking,
        ...(reasoningEffort && { reasoning_effort: reasoningEffort }),
        ...(thinking && { thinking_budget: THINKING_BUDGET }),
        // The reasoning is generated too: the answer keeps its own budget on top of it.
        max_tokens: (req.numPredict ?? 8000) + (thinking ? THINKING_BUDGET : 0),
      }),
    });
  } catch (e) {
    if (req.signal?.aborted) throw e;
    throw new Error(`The MLX server is not running at ${base}: turn on Local models in Settings (or choose Ollama in an engine picker), or run "npm run mlx".`);
  }
  if (!res.ok || !res.body) throw new Error(`MLX chat failed: ${res.status} ${await res.text().catch(() => '')}`.trim());

  let content = '', reasoning = '', toolCalls: ToolCall[] | undefined, outputTokens = 0, firstToken = 0;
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
    reasoning = message.reasoning_content ?? message.reasoning ?? '';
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
        const step = chunk.choices?.[0]?.delta ?? {};
        const thought: string = step.reasoning_content ?? step.reasoning ?? '';
        if (thought) {
          if (!reasoning) req.onStatus?.('thinking');
          reasoning += thought;
          req.onThinking?.(thought, reasoning);
        }
        const delta: string = step.content ?? '';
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
    ...(reasoning && { thinking: reasoning }),
    ...(toolCalls && { toolCalls }),
    evalCount: outputTokens,
    evalSeconds: firstToken ? (performance.now() - firstToken) / 1000 : total,
    loadSeconds: 0,
    totalSeconds: total,
  };
}
