// Authoring agent for local models. It connects a tool-calling model in Ollama (GLM-4.7-Flash, Qwen3-Coder…)
// to this project's own MCP server, so it can write, render and fix scenes the way Claude Code does.
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import type { AgentEvent } from '../src/agents/agent-events.ts';
import { OllamaClient, type ChatClient, type ChatMessage, type ToolSpec } from '../src/agents/ollama.ts';
import { ROOT } from './scene-store.ts';

export const AGENT_SYSTEM = `You are a CS Motion author. You build short 3D animations that teach computer-science ideas, by calling tools.

HOW TO WORK
1. Call scene_reference first, once. It is the complete scene format and authoring guide: every primitive, property, verb and timing rule. Follow it exactly.
2. Plan the beats in two or three sentences: the one idea to teach, the everyday analogy, then 3-6 beats (set up, act, hold, name it).
3. Call write_scene with the finished scene. Use a lowercase-with-dashes name. It validates first and saves nothing if the scene is invalid.
4. If write_scene reports errors, fix exactly those and call write_scene again with the complete scene.
5. Then stop: answer in one or two sentences, naming the scene. Do not call any more tools.

RULES
- One tool call per turn, and never the same call twice in a row.
- write_scene replaces the file, so always send the whole scene, not a fragment.
- Keep it small and readable: 6-20 objects, 6-16 steps, captions that name what is happening.
- Use only the primitives, properties and verbs from scene_reference. Never invent names.`;

export type { AgentEvent } from '../src/agents/agent-events.ts';

export interface AgentOptions {
  model: string;
  prompt: string;
  /** Show rendered storyboards to the model. Only for models that can see images. */
  vision?: boolean;
  maxSteps?: number;
  numCtx?: number;
  temperature?: number;
  client?: ChatClient;
  signal?: AbortSignal;
  onEvent?(e: AgentEvent): void;
  /** Replaces the scene-authoring instructions, for a loop driving another MCP server. */
  system?: string;
  /** Replaces the scene tools; anything speaking MCP over stdio works (see tools/blender-agent.ts). */
  connect?(): { client: Client; connected: Promise<unknown> };
  /** Every finished tool call, so a caller can pick the result it cares about out of the run. */
  onCall?(call: { name: string; arguments: Record<string, unknown>; ok: boolean; text: string }): void;
}

export interface AgentResult {
  text: string;
  reason: 'answered' | 'out-of-steps' | 'stopped';
  steps: number;
  calls: { name: string; ok: boolean }[];
  /** Scenes the agent wrote, in order. */
  scenes: string[];
}

/**
 * Every rejected scene leaves a full copy of its JSON in the history. After a few tries that crowds out
 * the authoring guide, and the model starts repeating the mistake it can no longer read the rules for.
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
 * whole authoring run to that would be silly. Only connection failures are retried, never a refusal.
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

/** Tool output is fed back as text; the reference alone is ~25k characters, so leave it room but cap it. */
const MAX_RESULT = 30_000;
const trim = (s: string) => s.length > MAX_RESULT ? `${s.slice(0, MAX_RESULT)}\n…(cut)` : s;

/** `env` configures the server for one run, such as the reference pictures a shot build hands it. */
export function connectSceneTools(env: Record<string, string> = {}) {
  const client = new Client({ name: 'cs-motion-agent', version: '0.1.0' });
  const transport = new StdioClientTransport({
    command: process.execPath, args: ['--import', 'tsx', 'mcp/server.ts'], cwd: ROOT, stderr: 'ignore',
    // The whole environment: the SDK's default passes on only a few variables, and so would lose the data folder.
    env: { ...process.env, ...env } as Record<string, string>,
  });
  return { client, connected: client.connect(transport) };
}

interface McpContent { type: string; text?: string; data?: string; mimeType?: string }

/** The scene-authoring loop: a local model driving this project's own MCP server, as Claude Code does. */
export const runAuthoringAgent = (o: AgentOptions) => runToolAgent(o);

/**
 * One tool-calling model, one MCP server, until it answers without asking for a tool. The scene author and
 * the Blender builder are the same loop with different instructions and a different server.
 */
export async function runToolAgent(o: AgentOptions): Promise<AgentResult> {
  const maxSteps = Math.max(1, o.maxSteps ?? 14);
  const chat = o.client ?? new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
  const { client: mcp, connected } = (o.connect ?? connectSceneTools)();
  await connected;
  try {
    const { tools } = await mcp.listTools();
    const specs: ToolSpec[] = tools.map(t => ({ type: 'function', function: { name: t.name, description: t.description ?? '', parameters: t.inputSchema as object } }));
    const messages: ChatMessage[] = [{ role: 'system', content: o.system ?? AGENT_SYSTEM }, { role: 'user', content: o.prompt }];
    const calls: AgentResult['calls'] = [];
    const scenes: string[] = [];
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
        return { text: last, reason: 'answered', steps: step, calls, scenes };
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
        if (ok && call.name === 'write_scene' && typeof call.arguments.name === 'string') scenes.push(call.arguments.name);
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
            : { role: 'user', content: `${images.length} image(s) were rendered and saved. You cannot see images, so judge the scene from the timing outline and the validation instead.` });
        }
      }
    }
    o.onEvent?.({ type: 'done', reason: o.signal?.aborted ? 'stopped' : 'out-of-steps', text: last });
    return { text: last, reason: o.signal?.aborted ? 'stopped' : 'out-of-steps', steps: maxSteps, calls, scenes };
  } finally {
    await mcp.close().catch(() => undefined);
  }
}
