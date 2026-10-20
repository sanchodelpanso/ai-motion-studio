// The agent loop for local models. It connects a tool-calling model in Ollama (GLM-4.7-Flash, Qwen3-Coder…) to
// one MCP server (Blender's, the chat's), so it can build, look and fix the way Claude Code does.
import type { Client } from '@modelcontextprotocol/client';
import type { AgentEvent } from '../src/agents/agent-events.ts';
import { OllamaClient, type ChatClient, type ChatMessage, type ToolSpec } from '../src/agents/ollama.ts';

export type { AgentEvent } from '../src/agents/agent-events.ts';

export interface AgentOptions {
  model: string;
  prompt: string;
  /** Show the server's pictures to the model. Only for models that can see images. */
  vision?: boolean;
  maxSteps?: number;
  numCtx?: number;
  temperature?: number;
  client?: ChatClient;
  signal?: AbortSignal;
  onEvent?(e: AgentEvent): void;
  /** What the model is told it is and how to work. */
  system: string;
  /** The tools: anything speaking MCP over stdio works (see tools/blender-agent.ts). */
  connect(): { client: Client; connected: Promise<unknown> };
  /** Every finished tool call, so a caller can pick the result it cares about out of the run. */
  onCall?(call: { name: string; arguments: Record<string, unknown>; ok: boolean; text: string }): void;
}

export interface AgentResult {
  text: string;
  reason: 'answered' | 'out-of-steps' | 'stopped';
  steps: number;
  calls: { name: string; ok: boolean }[];
}

/**
 * Every refused attempt (a long script, a file written out whole) leaves a full copy in the history. After a few
 * tries that crowds out the guide, and the model starts repeating the mistake it can no longer read the rules for.
 * Superseded attempts are dead weight: keep the newest calls whole and elide the older, bulky ones.
 */
const BULKY = 1200;
const isBulky = (m: ChatMessage) => (m.tool_calls ?? []).some(c => JSON.stringify(c.function.arguments).length > BULKY);

export function pruneHistory(messages: ChatMessage[], keepFull = 2): ChatMessage[] {
  // Only bulky attempts are worth eliding, and a cheap call in between must not push one out of the window.
  const bulky = messages.flatMap((m, i) => m.role === 'assistant' && isBulky(m) ? [i] : []);
  const keep = new Set(bulky.slice(-keepFull));
  return messages.map((m, i) => {
    if (!m.tool_calls?.length || keep.has(i) || !isBulky(m)) return m;
    return {
      ...m,
      tool_calls: m.tool_calls.map(c => JSON.stringify(c.function.arguments).length <= BULKY ? c
        : { function: { name: c.function.name, arguments: { note: 'left out: superseded by a later attempt' } } }),
    };
  });
}

/**
 * A local server drops the odd connection (loading a 20 GB model, evicting another one), and losing a
 * whole run to that would be silly. Only connection failures are retried, never a refusal.
 */
async function chatWithRetry(chat: ChatClient, request: Parameters<ChatClient['chat']>[0], o: AgentOptions) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await chat.chat(request);
    } catch (e) {
      const error = e as Error;
      const fatal = attempt >= 3 || o.signal?.aborted || error.name === 'AbortError' || /\b(4\d\d)\b/.test(error.message);
      if (fatal) throw error;
      o.onEvent?.({ type: 'retry', attempt, message: error.message });
      await new Promise(resolve => setTimeout(resolve, attempt * 2000));
    }
  }
}

/** Tool output is fed back as text; a reference alone can run to ~25k characters, so leave it room but cap it. */
const MAX_RESULT = 30_000;
const trim = (s: string) => s.length > MAX_RESULT ? `${s.slice(0, MAX_RESULT)}\n…(cut)` : s;

interface McpContent { type: string; text?: string; data?: string; mimeType?: string }

/**
 * One tool-calling model, one MCP server, until it answers without asking for a tool. The Blender builder and the
 * chat are the same loop with different instructions and a different server.
 */
export async function runToolAgent(o: AgentOptions): Promise<AgentResult> {
  const maxSteps = Math.max(1, o.maxSteps ?? 14);
  const chat = o.client ?? new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
  const { client: mcp, connected } = o.connect();
  await connected;
  try {
    const { tools } = await mcp.listTools();
    const specs: ToolSpec[] = tools.map(t => ({ type: 'function', function: { name: t.name, description: t.description ?? '', parameters: t.inputSchema as object } }));
    const messages: ChatMessage[] = [{ role: 'system', content: o.system }, { role: 'user', content: o.prompt }];
    const calls: AgentResult['calls'] = [];
    let last = '';

    for (let step = 1; step <= maxSteps; step++) {
      if (o.signal?.aborted) break;
      o.onEvent?.({ type: 'step', step, of: maxSteps });
      const reply = await chatWithRetry(chat, {
        // A copy: the request must not alias a history that keeps growing under it.
        model: o.model, messages: pruneHistory(messages), tools: specs, temperature: o.temperature ?? 0.3,
        numCtx: o.numCtx ?? 32_768, think: false, signal: o.signal,
      }, o);
      const asked = reply.toolCalls ?? [];
      if (reply.content.trim()) { last = reply.content.trim(); o.onEvent?.({ type: 'text', text: last }); }
      messages.push({
        role: 'assistant', content: reply.content,
        ...(asked.length && { tool_calls: asked.map(c => ({ function: { name: c.name, arguments: c.arguments } })) }),
      });
      if (!asked.length) {
        o.onEvent?.({ type: 'done', reason: 'answered', text: last });
        return { text: last, reason: 'answered', steps: step, calls };
      }

      for (const call of asked) {
        o.onEvent?.({ type: 'tool', name: call.name, arguments: call.arguments });
        let content: McpContent[] = [], ok = true;
        try {
          const result = await mcp.callTool({ name: call.name, arguments: call.arguments }) as { content: McpContent[]; isError?: boolean };
          content = result.content ?? [];
          ok = !result.isError;
        } catch (e) {
          content = [{ type: 'text', text: `That call failed: ${(e as Error).message}` }];
          ok = false;
        }
        const text = content.filter(c => c.type === 'text').map(c => c.text ?? '').join('\n');
        const images = content.filter(c => c.type === 'image' && c.data);
        calls.push({ name: call.name, ok });
        o.onCall?.({ name: call.name, arguments: call.arguments, ok, text });
        const [headline, ...rest] = text.split('\n');
        o.onEvent?.({ type: 'result', name: call.name, ok, summary: headline?.slice(0, 160) ?? '', detail: rest.join('\n').slice(0, 700), images: images.length });
        messages.push({ role: 'tool', tool_name: call.name, content: trim(text) || (ok ? 'Done.' : 'That call failed.') });
        // Images only help a model that can see them; otherwise say they exist and move on.
        if (images.length) {
          const references = call.name.endsWith('_references');
          messages.push(o.vision
            ? { role: 'user', content: references ? 'These are the reference pictures, in the order of the captions above.' : 'This is what you just rendered. Check it: overlapping or off-frame objects, unreadable text, captions covering something, wrong order.', images: images.map(i => i.data!) }
            : { role: 'user', content: `${images.length} image(s) were rendered and saved. You cannot see images, so judge your work from what the tools said instead.` });
        }
      }
    }
    o.onEvent?.({ type: 'done', reason: o.signal?.aborted ? 'stopped' : 'out-of-steps', text: last });
    return { text: last, reason: o.signal?.aborted ? 'stopped' : 'out-of-steps', steps: maxSteps, calls };
  } finally {
    await mcp.close().catch(() => undefined);
  }
}
