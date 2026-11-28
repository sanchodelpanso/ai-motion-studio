// Claude Code and Codex driving an MCP server. This is the opposite mode from claude-cli.ts and
// codex-cli.ts, which run the same binaries deliberately toolless as plain text generators: here the CLI
// holds its own agentic loop and we only supply the server, the instructions and a tool allow-list.
//
// Isolation is kept where it still can be: no user or project config, no skills, no saved session, no
// built-in file or shell tools, and --strict-mcp-config so the only server reachable is the one below.
import { observeModel } from '../src/agents/telemetry.ts';
import { monitorText } from './dev-monitor.ts';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { CLAUDE_EFFORTS, type ClaudeEffort } from '../src/agents/claude.ts';
import { CODEX_DEFAULT_MODEL, CODEX_EFFORTS, type CodexEffort } from '../src/agents/codex.ts';
import { childEnv, claudeCommand, limitsOf, RESEARCH_TOOLS, THINKING_SHOWN, usageAccount, type RateLimitInfo } from './claude-cli.ts';
import { noteMeters } from './claude-meters.ts';
import { tracked } from './provider-health.ts';
import { assertWithinLimits, logUsage } from './claude-usage.ts';
import { codexBin } from './codex-cli.ts';
import { GEMINI_DEFAULT_MODEL } from '../src/agents/gemini.ts';
import { AGY_LOCKED_AGENT, agyError, agyLockedRun, followGeminiThinking, geminiArgs, geminiBin, geminiEnv, isAgyBin, writeGeminiWorkspace, type GeminiLine } from './gemini-cli.ts';
import type { AgentProgress } from '../src/agents/agent-events.ts';
import type { AgentEvent } from './mcp-agent.ts';
import { SessionTrace, type TraceTarget } from './agent-trace.ts';
import { ROOT, runtimeEnv } from './paths.ts';

const MODEL = /^[A-Za-z0-9][\w.:[\]-]{0,79}$/;
/** Optional per-run spending cap handed to the Claude CLI when explicitly set. Unset means no limit. */
const maxBudget = () => {
  const b = process.env.CLAUDE_MAX_BUDGET_USD?.trim();
  return b && b !== '0' && b.toLowerCase() !== 'none' && b.toLowerCase() !== 'unlimited' ? b : undefined;
};

/**
 * One of this project's TypeScript MCP servers, as a CLI is told to start it: this Node (or the desktop app's
 * Electron, run as Node) running tsx, rather than node_modules/.bin/tsx, which needs a node on PATH and is a .cmd on
 * Windows. The CLI starts it with an environment of its own, so what finds the data and the Node goes with it.
 */
export const tsServer = (file: string, env: Record<string, string> = {}): Pick<McpServerSpec, 'command' | 'args' | 'env'> => {
  const vars = { ...runtimeEnv(), ...env };
  return { command: process.execPath, args: [path.join(ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs'), file], ...(Object.keys(vars).length && { env: vars }) };
};

/** An MCP server to hand the CLI, addressed absolutely so it can run from an empty directory. */
export interface McpServerSpec { name: string; command: string; args: string[]; tools: string[]; env?: Record<string, string> }

/** This project's own server: a headless Blender it starts and owns. */
export const BLENDER_MCP: McpServerSpec = {
  name: 'blender',
  ...tsServer(path.join(ROOT, 'mcp', 'blender-server.ts')),
  tools: ['blender_reference', 'blender_references', 'blender_reset', 'blender_open', 'blender_script', 'blender_help', 'blender_scene', 'blender_render', 'blender_export', 'skill_read'],
};

/**
 * The same server, pointed at a Blender the user has open through Blender Lab's own MCP add-on. That
 * add-on runs Python, which is all the bridge needs, so the model gets exactly the tools above — no
 * third-party server, and one guide covering both.
 */
export const LIVE_BLENDER_MCP: McpServerSpec = {
  ...BLENDER_MCP,
  env: { ...BLENDER_MCP.env, CS_MOTION_BLENDER_TRANSPORT: 'live' },
};

/**
 * Ask a server what it can do, before handing it to a CLI that needs the names up front. This doubles as
 * the pre-flight check: a server that cannot be started, or that hangs talking to whatever it drives,
 * fails here with something to act on instead of silently leaving the model with no tools at all.
 */
export async function discoverTools(server: McpServerSpec, timeout = 30_000): Promise<string[]> {
  return (await discoverToolSchemas(server, timeout)).map(t => t.name);
}

export interface ToolSchema { name: string; description?: string; inputSchema?: unknown }

/** The same, with each tool's description and input schema, for a CLI that does not show them to its model. */
export async function discoverToolSchemas(server: McpServerSpec, timeout = 30_000): Promise<ToolSchema[]> {
  const { Client } = await import('@modelcontextprotocol/client');
  const { StdioClientTransport } = await import('@modelcontextprotocol/client/stdio');
  const client = new Client({ name: 'cs-motion-preflight', version: '0.1.0' });
  const transport = new StdioClientTransport({
    command: server.command, args: server.args, cwd: ROOT, stderr: 'ignore',
    env: { ...process.env, ...server.env } as Record<string, string>,
  });
  const expire = new Promise<never>((_, reject) => setTimeout(
    () => reject(new Error(`"${[server.command, ...server.args].join(' ')}" did not answer within ${Math.round(timeout / 1000)} s.`)), timeout).unref?.());
  try {
    await Promise.race([client.connect(transport), expire]);
    const { tools } = await Promise.race([client.listTools(), expire]);
    return tools.map(t => ({ name: t.name, ...(t.description && { description: t.description }), inputSchema: t.inputSchema }));
  } finally {
    await client.close().catch(() => undefined);
  }
}

const mcpConfig = (server: McpServerSpec) => ({ mcpServers: { [server.name]: { command: server.command, args: server.args, ...(server.env && { env: server.env }) } } });

export interface CliAgentOptions {
  system: string;
  prompt: string;
  model: string;
  effort: string;
  server: McpServerSpec;
  /** The most this run may spend, in US dollars (Claude only). Default MAX_BUDGET_USD. */
  budget?: number;
  signal?: AbortSignal;
  onEvent?(e: AgentEvent): void;
  /** Live progress within a turn, a few times a second. Claude only: it streams the partial messages. */
  onProgress?(p: AgentProgress): void;
  /** Where this session's trace goes (a job's run folder); left out, it gets a run folder of its own. */
  trace?: TraceTarget;
  /** It may also search the web and read pages, approved ahead (Claude only). */
  research?: boolean;
  /**
   * A folder of files the run works on with Claude Code's own file tools (Read, Edit, Write, Grep, Glob), as its working
   * directory: it may write inside it and nowhere else (the chat's storyboard workspace, tools/chat/workspace.ts).
   */
  workspace?: string;
  /**
   * A shell too (Bash), sandboxed: it writes in the working directory alone, reads nothing under denyRead (the app's
   * own code), reaches only this computer's API, and finds the commands in path first (the chat's `studio`). Claude only.
   */
  shell?: { denyRead: string[]; path: string[]; env?: Record<string, string> };
  /** Pictures that come with the prompt, ahead of its words, so it sees them without a tool call (Claude only). */
  images?: { data: string; mime: string }[];
}

/** Tokens a session used: input not read from the cache, read from it, written to it (Claude), and output. */
export interface AgentUsage { input: number; cached: number; cacheWrite?: number; output: number }

export interface CliAgentResult {
  text: string;
  reason: 'answered' | 'stopped';
  calls: { name: string; ok: boolean }[];
  cost?: number;
  usage?: AgentUsage;
  seconds: number;
}

/** "312k input (290k cached), 9.4k output": a session's tokens for the run log. */
export const usageLine = (u: AgentUsage) => {
  const k = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k` : String(n);
  return `${k(u.input + u.cached + (u.cacheWrite ?? 0))} input (${k(u.cached)} cached), ${k(u.output)} output`;
};

/** One partial-message event of `claude -p --include-partial-messages`, the parts of it that report progress. */
interface StreamEvent { type?: string; content_block?: { type?: string; name?: string }; delta?: { type?: string; text?: string; thinking?: string; partial_json?: string } }
const PHASE: Record<string, AgentProgress['phase']> = { thinking: 'thinking', redacted_thinking: 'thinking', tool_use: 'writing', text: 'answering' };

/** Drop the `mcp__<server>__` prefix the CLIs put on a tool, so the event log reads like the Ollama one. */
const bare = (name: string) => name.replace(/^mcp__[^_]+(?:_[^_]+)*?__/, '').replace(/^blender__/, '');

interface Spawned {
  args: string[];
  stdin: string;
  handle(line: string): void;
}

/** Shared child-process plumbing: line-split stdout, forward aborts, fail with the CLI's last words; every line traced. */
async function drive(bin: string, cwd: string, o: CliAgentOptions, started: number, env: NodeJS.ProcessEnv | undefined, build: (finish: (fn: () => void) => void, resolve: (r: CliAgentResult) => void, reject: (e: Error) => void) => Spawned) {
  const engineOf = (b: string) => { const n = path.basename(b); return n.startsWith('codex') ? 'codex' : n.startsWith('gemini') || isAgyBin(b) ? 'gemini' : 'claude'; };
  const live = observeModel(engineOf(bin), o.model, { system: o.system, prompt: o.prompt, session: o.trace?.name });
  let streamedOutput = false;
  let follower: ReturnType<typeof followGeminiThinking> | undefined;
  let stderr = '', trace: SessionTrace | null = null, opened: Promise<void> = Promise.resolve();
  const run = new Promise<CliAgentResult>((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => { if (!settled) { settled = true; fn(); } };
    const plan = build(finish, resolve, reject);
    const engine = engineOf(bin);
    // The system prompt is in the trace's prompt file: the arguments keep only its size.
    const args = plan.args.map(a => a.startsWith(o.system) && a.length > 200 ? `<system prompt, ${a.length} chars>` : a);
    opened = SessionTrace.open(o.trace, { system: o.system, prompt: o.prompt, meta: { engine, model: o.model, effort: o.effort, bin, args } }).then(t => { trace = t; });
    const child = spawn(bin, plan.args, { cwd, ...(env && { env }), stdio: ['pipe', 'pipe', 'pipe'] });
    let buffer = '';
    // Partial-message deltas (a few per token) are progress, not the run: the trace keeps the rest.
    const take = (line: string) => {
      if (!(line.startsWith('{"type":"stream_event"') && line.includes('"content_block_delta"'))) void opened.then(() => trace?.line(line));
      if (live) {
        try {
          const event = JSON.parse(line);
          // Whole events only: the partial ones (a few per token) add up to the message that follows them.
          if (event.type !== 'stream_event') live.event?.(event);
          const delta = event.event?.delta;
          const block = event.event?.content_block;
          if (block?.type === 'thinking' || event.type === 'turn.started') live.phase('thinking');
          if (block?.type === 'tool_use') live.phase(`tool: ${block.name ?? 'call'}`);
          if (event.item?.type === 'mcp_tool_call') live.phase(`tool: ${event.item.tool ?? 'call'}`);
          if (delta?.thinking) { live.phase('thinking'); live.append('thinking', delta.thinking); }
          if (delta?.text) { streamedOutput = true; live.phase('answering'); live.append('output', delta.text); }
          if (delta?.partial_json) live.append('logs', delta.partial_json);
          // Antigravity writes its thinking to the conversation's transcript, not the stream.
          if (event.event === 'init' && event.conversation_id && !follower) follower = followGeminiThinking(event.conversation_id, text => { live.phase('thinking'); live.append('thinking', text); }, env?.HOME);
          if (event.item?.type === 'reasoning' && event.item.text) { live.phase('thinking'); live.append('thinking', `${event.item.text}\n`); }
          if (event.item && ['agent_message', 'assistant_message'].includes(event.item.type) && event.type === 'item.completed') { streamedOutput = true; live.phase('answering'); live.append('output', `${event.item.text ?? ''}\n`); }
          if (!delta) live.append('logs', `\n[${new Date().toISOString()}]\n${monitorText(event)}\n`);
        } catch { live.append('logs', `${line.slice(0, 2000)}\n`); }
      }
      plan.handle(line);
    };
    const onAbort = () => { child.kill('SIGTERM'); finish(() => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }))); };
    if (o.signal?.aborted) return onAbort();
    o.signal?.addEventListener('abort', onAbort, { once: true });
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      buffer += chunk;
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) { const line = buffer.slice(0, nl).trim(); buffer = buffer.slice(nl + 1); if (line) take(line); }
    });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => { stderr = (stderr + chunk).slice(-4000); live?.append('logs', chunk); });
    child.on('error', err => finish(() => reject((err as NodeJS.ErrnoException).code === 'ENOENT'
      ? new Error(`"${bin}" was not found.`) : err)));
    child.on('close', code => {
      if (buffer.trim()) take(buffer.trim());
      o.signal?.removeEventListener('abort', onAbort);
      finish(() => reject(new Error(`${path.basename(bin)} exited (${code}) without a result. ${stderr.trim().split('\n').slice(-3).join(' ')}`.trim())));
    });
    child.stdin.on('error', () => { /* an early exit is reported on close */ });
    child.stdin.end(plan.stdin);
  });
  return run.then(
    async r => { await follower?.stop(); if (!streamedOutput) live?.append('output', r.text); live?.finish(r); await opened; await trace?.close({ ok: true, ...(r.cost !== undefined && { cost: r.cost }), ...(r.usage && { usage: r.usage }), calls: r.calls.length }); return r; },
    async (e: Error) => { await follower?.stop(); live?.finish(undefined, e); await opened; await trace?.close({ ok: false, error: e.message, stderr: stderr.slice(-1500) }); throw e; },
  );
}

/**
 * The prompts name tools by their own names (source_write); Claude Code calls them mcp__<server>__source_write,
 * and a model that takes the prompt's word for it gets "No such tool" and sends the whole call again.
 */
const toolNames = (server: McpServerSpec) =>
  `\n\nTOOL NAMES\nThis prompt calls the tools by their short names (${server.tools.slice(0, 3).join(', ')}, …). Their full names are mcp__${server.name}__ and the short name (mcp__${server.name}__${server.tools[0]}): always call them by the full name.`;

/** Claude Code, with one MCP server and nothing else. */
export async function runClaudeAgent(o: CliAgentOptions): Promise<CliAgentResult> {
  if (!MODEL.test(o.model)) throw new Error(`Invalid Claude model "${o.model}".`);
  const effort = (CLAUDE_EFFORTS as readonly string[]).includes(o.effort) ? o.effort as ClaudeEffort : 'medium';
  const job = process.env.CLAUDE_JOB ?? '';
  assertWithinLimits(job);
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-agent-'));
  const config = path.join(dir, 'mcp.json');
  await writeFile(config, JSON.stringify(mcpConfig(o.server)));
  const { bin, prefix } = claudeCommand();
  const allowed = o.server.tools.map(t => `mcp__${o.server.name}__${t}`);
  const started = performance.now();
  const calls: CliAgentResult['calls'] = [];
  const pending = new Map<string, string>();
  // Partial messages, folded into one report per content block and passed on at most a few times a second.
  let block: AgentProgress | null = null, reported = 0;
  const progress = (ev: StreamEvent) => {
    if (ev.type === 'content_block_start' && ev.content_block?.type) {
      const phase = PHASE[ev.content_block.type];
      block = phase ? { phase, ...(ev.content_block.name && { tool: bare(ev.content_block.name) }), chars: 0 } : null;
      if (block) { reported = performance.now(); o.onProgress?.({ ...block }); }
    } else if (ev.type === 'content_block_delta' && block) {
      block.chars += (ev.delta?.partial_json ?? ev.delta?.thinking ?? ev.delta?.text ?? '').length;
      if (performance.now() - reported > 400) { reported = performance.now(); o.onProgress?.({ ...block }); }
    }
  };
  let text = '';

  try {
    const budget = o.budget != null ? String(o.budget) : maxBudget();
    // with pictures the prompt goes as one stream-json user message: the pictures first, then its words
    const pictures = o.images?.length ? o.images : null;
    const stdin = pictures
      ? `${JSON.stringify({ type: 'user', message: { role: 'user', content: [...pictures.map(p => ({ type: 'image', source: { type: 'base64', media_type: p.mime, data: p.data } })), { type: 'text', text: o.prompt }] } })}\n`
      : o.prompt;
    // the run's own file tools, on its workspace alone: Edit(./**) covers every tool that writes, inside the working directory
    const files = o.workspace ? ['Read', 'Edit', 'Write', 'Glob', 'Grep'] : [], fileRules = o.workspace ? ['Read(./**)', 'Edit(./**)', 'Glob', 'Grep'] : [];
    const shell = o.shell && o.workspace ? o.shell : null;
    const builtins = [...(o.research ? RESEARCH_TOOLS.split(',') : []), ...files, ...(shell ? ['Bash'] : [])].join(',');
    // the shell's sandbox: writes in the working directory alone, the app's code unread, the local API the only host
    // and after each file edit, what depends on that file (copies, takes carrying from it) comes back to the run as context
    // (studio deps hook: silent when nothing does), so a change to an original reaches its copies in the same answer
    const depsHook = { PostToolUse: [{ matcher: 'Edit|Write|MultiEdit', hooks: [{ type: 'command', command: 'studio deps hook', timeout: 10 }] }] };
    const sandbox = shell ? ['--settings', JSON.stringify({ sandbox: { enabled: true, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false, filesystem: { denyRead: shell.denyRead }, network: { allowLocalBinding: true, allowedDomains: ['127.0.0.1', 'localhost'] } }, hooks: depsHook })] : [];
    const env = childEnv();
    if (shell) { env.PATH = [...shell.path, env.PATH ?? ''].join(path.delimiter); Object.assign(env, shell.env ?? {}); }
    return await drive(bin, o.workspace ?? dir, o, started, env, (finish, resolve, reject) => ({
      args: [
        ...prefix, '-p', ...(pictures ? ['--input-format', 'stream-json'] : []), '--output-format', 'stream-json', '--verbose',
        '--model', o.model, '--effort', effort,
        '--system-prompt', `${o.system}${toolNames(o.server)}`,
        '--mcp-config', config, '--strict-mcp-config',
        '--tools', builtins, '--allowedTools', ...allowed, ...(o.research ? RESEARCH_TOOLS.split(',') : []), ...fileRules, ...(shell ? ['Bash'] : []),
        ...sandbox,
        // No user, project or local settings: the user's CLAUDE.md, hooks and plugins stay out of the run.
        '--setting-sources', 'local',
        '--disable-slash-commands', '--no-session-persistence',
        ...(budget ? ['--max-budget-usd', budget] : []),
        '--include-partial-messages', ...THINKING_SHOWN,
      ],
      stdin,
      handle(line) {
        let e: {
          type?: string; subtype?: string; is_error?: boolean; result?: string; total_cost_usd?: number;
          usage?: { input_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number; output_tokens?: number };
          event?: StreamEvent; rate_limit_info?: RateLimitInfo;
          message?: { content?: { type?: string; text?: string; name?: string; id?: string; input?: Record<string, unknown>; tool_use_id?: string; is_error?: boolean; content?: unknown }[] };
        };
        try { e = JSON.parse(line); } catch { return; }
        if (e.type === 'rate_limit_event' && e.rate_limit_info) return noteMeters(limitsOf(e.rate_limit_info));
        if (e.type === 'stream_event' && e.event) return progress(e.event);
        for (const block of e.message?.content ?? []) {
          if (block.type === 'text' && block.text?.trim()) { text = block.text.trim(); o.onEvent?.({ type: 'text', text }); }
          if (block.type === 'tool_use' && block.name) {
            const name = bare(block.name);
            pending.set(block.id ?? '', name);
            o.onEvent?.({ type: 'tool', name, arguments: block.input ?? {}, ...(block.id && { id: block.id }) });
          }
          if (block.type === 'tool_result') {
            const name = pending.get(block.tool_use_id ?? '') ?? 'tool';
            pending.delete(block.tool_use_id ?? '');
            const parts = Array.isArray(block.content) ? block.content as { type?: string; text?: string }[] : [];
            const body = typeof block.content === 'string'
              ? block.content
              : parts.filter(c => c.type === 'text').map(c => c.text ?? '').join('\n');
            const images = parts.filter(c => c.type === 'image').length;
            const [headline, ...rest] = body.split('\n');
            calls.push({ name, ok: !block.is_error });
            o.onEvent?.({ type: 'result', name, ok: !block.is_error, summary: headline?.slice(0, 160) ?? '', detail: rest.join('\n').slice(0, 700), images, ...(block.tool_use_id && { id: block.tool_use_id }) });
          }
        }
        if (e.type === 'result') {
          if (e.is_error || e.subtype !== 'success') {
            const detail = e.result || (e.subtype === 'error_max_budget_usd' ? 'budget limit exceeded (error_max_budget_usd)' : e.subtype) || 'error';
            // What it spent before it stopped goes with the error: a run cut off at its budget still spent it.
            const u = e.usage, usage = u && { input: u.input_tokens ?? 0, cached: u.cache_read_input_tokens ?? 0, cacheWrite: u.cache_creation_input_tokens ?? 0, output: u.output_tokens ?? 0 };
            return finish(() => reject(Object.assign(new Error(`Claude CLI: ${detail}`), { ...(e.total_cost_usd !== undefined && { cost: e.total_cost_usd }), ...(usage && { usage }) })));
          }
          const answer = (e.result ?? text).trim();
          o.onEvent?.({ type: 'done', reason: 'answered', text: answer });
          const u = e.usage;
          const usage = u && { input: u.input_tokens ?? 0, cached: u.cache_read_input_tokens ?? 0, cacheWrite: u.cache_creation_input_tokens ?? 0, output: u.output_tokens ?? 0 };
          logUsage({
            ts: Date.now(), account: usageAccount(), model: o.model, effort, job, input: usage?.input ?? 0, output: usage?.output ?? 0,
            cacheWrite: usage?.cacheWrite ?? 0, cacheRead: usage?.cached ?? 0, cost: e.total_cost_usd ?? 0, seconds: (performance.now() - started) / 1000, ok: true,
          });
          finish(() => resolve({ text: answer, reason: 'answered', calls, cost: e.total_cost_usd, ...(usage && { usage }), seconds: (performance.now() - started) / 1000 }));
        }
      },
    }));
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

/** Codex, with the same server. It has no system-prompt flag, so the instructions lead the prompt. */
export async function runCodexAgent(o: CliAgentOptions): Promise<CliAgentResult> {
  if (o.model !== CODEX_DEFAULT_MODEL && !MODEL.test(o.model)) throw new Error(`Invalid Codex model "${o.model}".`);
  const effort = (CODEX_EFFORTS as readonly string[]).includes(o.effort) ? o.effort as CodexEffort : 'medium';
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-agent-'));
  const started = performance.now();
  const calls: CliAgentResult['calls'] = [];
  let text = '';

  try {
    return await drive(codexBin(), dir, o, started, undefined, (finish, resolve, reject) => ({
      args: [
        'exec', '--json', '--ephemeral', '--skip-git-repo-check', '--ignore-user-config', '--ignore-rules',
        '--sandbox', 'read-only', '--color', 'never',
        '-c', `model_reasoning_effort="${effort}"`,
        '-c', 'approval_policy="never"',
        '-c', `mcp_servers.${o.server.name}.command=${JSON.stringify(o.server.command)}`,
        '-c', `mcp_servers.${o.server.name}.args=${JSON.stringify(o.server.args)}`,
        ...Object.entries(o.server.env ?? {}).flatMap(([k, v]) => ['-c', `mcp_servers.${o.server.name}.env.${k}=${JSON.stringify(v)}`]),
        // The run is non-interactive (approval_policy never), so a tool that needs approval is refused, and Codex
        // counts any tool that changes something as needing it: blender_script, source_write, source_edit. This
        // server's tools are the whole job, so they are approved up front; Codex's own shell stays read-only.
        '-c', `mcp_servers.${o.server.name}.default_tools_approval_mode="approve"`,
        // --ignore-user-config leaves Codex's own features on: each adds tools to every turn's context, and the
        // shell let a run read the user's skills. The server's tools are the whole job.
        ...CODEX_FEATURES_OFF.flatMap(f => ['-c', `features.${f}=false`]),
        ...(o.model === CODEX_DEFAULT_MODEL ? [] : ['--model', o.model]),
        '-',
      ],
      stdin: `${o.system}\n\n---\n\n${o.prompt}`,
      handle(line) {
        let e: {
          type?: string; message?: string; error?: { message?: string };
          usage?: { input_tokens?: number; cached_input_tokens?: number; output_tokens?: number };
          item?: { type?: string; text?: string; tool?: string; server?: string; arguments?: unknown; status?: string; error?: unknown;
                   command?: string; aggregated_output?: string; exit_code?: number | null;
                   result?: { content?: { type?: string; text?: string }[] } | string | null };
        };
        try { e = JSON.parse(line); } catch { return; }
        const item = e.item;
        if (item?.type === 'mcp_tool_call' && item.tool) {
          const name = bare(item.tool);
          if (e.type === 'item.started') {
            const args = typeof item.arguments === 'string' ? safeJson(item.arguments) : (item.arguments as Record<string, unknown>) ?? {};
            o.onEvent?.({ type: 'tool', name, arguments: args });
          } else if (e.type === 'item.completed') {
            const ok = item.status !== 'failed' && !item.error;
            const parts = typeof item.result === 'string' ? [] : item.result?.content ?? [];
            const body = typeof item.result === 'string' ? item.result : parts.filter(c => c.type === 'text').map(c => c.text ?? '').join('\n');
            // A result over Codex's size limit reaches the model as its JSON, pictures as base64 text it cannot see.
            const lost = body.startsWith('{"content":[') ? (body.match(/"type":"image"/g) ?? []).length : 0;
            const [headline, ...rest] = lost ? [`${lost} picture${lost === 1 ? '' : 's'} came back as text, too large for Codex to show: ${body.slice(0, 120)}`] : body.split('\n');
            calls.push({ name, ok });
            o.onEvent?.({ type: 'result', name, ok, summary: headline?.slice(0, 160) ?? '', detail: rest.join('\n').slice(0, 700), images: parts.filter(c => c.type === 'image').length });
          }
        }
        // Codex's own shell, should a run reach it: in the log like any other call.
        if (item?.type === 'command_execution' && item.command) {
          if (e.type === 'item.started') o.onEvent?.({ type: 'tool', name: 'shell', arguments: { command: item.command } });
          else if (e.type === 'item.completed') {
            const ok = item.exit_code === 0;
            calls.push({ name: 'shell', ok });
            o.onEvent?.({ type: 'result', name: 'shell', ok, summary: `exit ${item.exit_code ?? '?'}: ${item.command.slice(0, 120)}`, detail: (item.aggregated_output ?? '').slice(0, 700), images: 0 });
          }
        }
        if (e.type === 'item.completed' && ['agent_message', 'assistant_message'].includes(item?.type ?? '') && item?.text) {
          text = item.text.trim();
          o.onEvent?.({ type: 'text', text });
        }
        if (e.type === 'error' || e.type === 'turn.failed') {
          finish(() => reject(new Error(`Codex CLI: ${e.message || e.error?.message || 'the run failed'}`)));
        }
        if (e.type === 'turn.completed') {
          const u = e.usage, cached = u?.cached_input_tokens ?? 0;
          const usage = u && { input: Math.max(0, (u.input_tokens ?? 0) - cached), cached, output: u.output_tokens ?? 0 };
          o.onEvent?.({ type: 'done', reason: 'answered', text });
          finish(() => resolve({ text, reason: 'answered', calls, ...(usage && { usage }), seconds: (performance.now() - started) / 1000 }));
        }
      },
    }));
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}


/**
 * Gemini CLI, with the same server. Its server list lives in the run directory's .gemini/settings.json, it has no
 * system-prompt flag worth using (the override replaces its built-in tool guidance), and it names tools
 * mcp_<server>_<tool>, so the instructions lead the prompt and say so.
 */
export async function runGeminiAgent(o: CliAgentOptions): Promise<CliAgentResult> {
  const model = o.model || GEMINI_DEFAULT_MODEL;
  const job = process.env.CLAUDE_JOB ?? '';
  assertWithinLimits(job, 'gemini');
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-agent-'));
  const entry = { command: o.server.command, args: o.server.args, ...(o.server.env && { env: o.server.env }), includeTools: o.server.tools };
  const started = performance.now();
  const calls: CliAgentResult['calls'] = [];
  const pending = new Map<string, string>();
  const prefix = `mcp_${o.server.name}_`;
  const short = (name: string) => name.startsWith(prefix) ? name.slice(prefix.length) : name;
  let text = '', turn = '', chars = 0, reported = 0;

  try {
    const isAgy = isAgyBin();
    // Antigravity is held to the server's tools by a locked agent (agyLockedRun), which reaches them through
    // call_mcp_tool and is not shown their schemas: the prompt carries them. The server is asked for them first,
    // which also fails early, with a reason, when it cannot start.
    let note: string, home: string | undefined;
    if (isAgy) {
      const allowed = new Set(o.server.tools);
      const schemas = (await discoverToolSchemas(o.server)).filter(t => allowed.has(t.name));
      if (!schemas.length) throw new Error(`The "${o.server.name}" tool server offered none of the tools this run needs.`);
      home = await agyLockedRun(dir, { [o.server.name]: entry });
      note = `\n\nTOOLS\nYour only tools are those of the MCP server "${o.server.name}". Call each one with call_mcp_tool: ServerName "${o.server.name}", ToolName its name as listed here, Arguments an object matching its input schema. You have no shell, file or web tools.\n\n${schemas.map(t => `- ${t.name}: ${t.description ?? ''}\n  input schema: ${JSON.stringify(t.inputSchema ?? {})}`).join('\n')}`;
    } else {
      await writeGeminiWorkspace(dir, { [o.server.name]: entry });
      note = `\n\nTOOL NAMES\nThis prompt calls the tools by their short names (${o.server.tools.slice(0, 3).join(', ')}, …). Their full names are ${prefix} and the short name (${prefix}${o.server.tools[0]}): always call them by the full name.`;
    }
    const fullPrompt = `${o.system}${note}\n\n---\n\n${o.prompt}`;
    // A call through call_mcp_tool is reported as the tool it names, with that tool's own arguments.
    const named = (su: NonNullable<GeminiLine['step_update']>) => {
      const p = su.tool_info?.parameters ?? {};
      const via = (su.tool_name ?? su.tool_info?.name) === 'call_mcp_tool' && typeof p.ToolName === 'string';
      return via
        ? { name: p.ToolName as string, args: (p.Arguments && typeof p.Arguments === 'object' ? p.Arguments : {}) as Record<string, unknown> }
        : { name: short(su.tool_name ?? su.tool_info?.name ?? ''), args: p };
    };
    return await drive(geminiBin(), dir, o, started, geminiEnv({}, home), (finish, resolve, reject) => ({
      args: [...geminiArgs(model, undefined, isAgy ? fullPrompt : undefined, isAgy ? AGY_LOCKED_AGENT : undefined), ...(isAgy ? [] : ['--allowed-mcp-server-names', o.server.name])],
      stdin: isAgy ? '' : fullPrompt,
      handle(line) {
        let e: GeminiLine;
        try { e = JSON.parse(line); } catch { return; }

        // Antigravity CLI ('agy') format
        if (e.event === 'step_update') {
          const su = e.step_update ?? {};
          if (su.step_type === 'agent_response' && su.text_delta) {
            turn += su.text_delta; chars += su.text_delta.length;
            if (performance.now() - reported > 400) { reported = performance.now(); o.onProgress?.({ phase: 'answering', chars }); }
          }
          if (su.step_type === 'tool' && su.state === 'ACTIVE') {
            if (turn.trim()) { text = turn.trim(); o.onEvent?.({ type: 'text', text }); }
            turn = ''; chars = 0;
            const { name, args } = named(su);
            pending.set(su.tool_id ?? String(su.tool_name), name);
            o.onProgress?.({ phase: 'writing', tool: name, chars: 0 });
            o.onEvent?.({ type: 'tool', name, arguments: args, ...(su.tool_id && { id: su.tool_id }) });
          }
          if (su.step_type === 'tool' && su.state === 'DONE') {
            const name = pending.get(su.tool_id ?? String(su.tool_name)) ?? 'tool';
            pending.delete(su.tool_id ?? String(su.tool_name));
            const ok = true;
            const output = su.tool_info?.output ?? '';
            const [headline, ...rest] = output.split('\n');
            calls.push({ name, ok });
            o.onEvent?.({ type: 'result', name, ok, summary: headline?.slice(0, 160) ?? '', detail: rest.join('\n').slice(0, 700), images: 0, ...(su.tool_id && { id: su.tool_id }) });
          }
        }
        if (e.event === 'result') {
          const r = e.result ?? {};
          const u = r.usage ?? {};
          const seconds = r.duration_seconds ?? ((performance.now() - started) / 1000);
          const ok = r.status === 'SUCCESS';
          logUsage({
            ts: Date.now(), account: 'gemini', engine: 'gemini', model, effort: '', job,
            input: u.input_tokens ?? 0, output: u.output_tokens ?? 0, cacheWrite: 0, cacheRead: u.cache_read_tokens ?? 0, cost: 0, seconds, ok,
          });
          if (!ok) return finish(() => reject(new Error(`Antigravity CLI: ${agyError(r) || 'the run failed'}`)));
          const answer = (turn.trim() || text || r.response || '').trim();
          o.onEvent?.({ type: 'done', reason: 'answered', text: answer });
          const usage = { input: u.input_tokens ?? 0, cached: u.cache_read_tokens ?? 0, output: u.output_tokens ?? 0 };
          finish(() => resolve({ text: answer, reason: 'answered', calls, usage, seconds }));
          return;
        }

        // Legacy Gemini CLI / test fixture format
        if (e.type === 'message' && e.role === 'assistant' && e.content) {
          turn += e.content; chars += e.content.length;
          if (performance.now() - reported > 400) { reported = performance.now(); o.onProgress?.({ phase: 'answering', chars }); }
        }
        if (e.type === 'tool_use' && e.tool_name) {
          if (turn.trim()) { text = turn.trim(); o.onEvent?.({ type: 'text', text }); }
          turn = ''; chars = 0;
          const name = short(e.tool_name);
          pending.set(e.tool_id ?? '', name);
          o.onProgress?.({ phase: 'writing', tool: name, chars: 0 });
          o.onEvent?.({ type: 'tool', name, arguments: e.parameters ?? {}, ...(e.tool_id && { id: e.tool_id }) });
        }
        if (e.type === 'tool_result') {
          const name = pending.get(e.tool_id ?? '') ?? 'tool';
          pending.delete(e.tool_id ?? '');
          const ok = e.status !== 'error';
          const [headline, ...rest] = (ok ? e.output ?? '' : e.error?.message ?? e.output ?? '').split('\n');
          calls.push({ name, ok });
          // The stream carries each result's text only; a picture goes to the model but is not reported here.
          o.onEvent?.({ type: 'result', name, ok, summary: headline?.slice(0, 160) ?? '', detail: rest.join('\n').slice(0, 700), images: 0, ...(e.tool_id && { id: e.tool_id }) });
        }
        if (e.type === 'result') {
          const s = e.stats ?? {}, seconds = (performance.now() - started) / 1000;
          logUsage({
            ts: Date.now(), account: 'gemini', engine: 'gemini', model, effort: '', job,
            input: s.input ?? 0, output: s.output_tokens ?? 0, cacheWrite: 0, cacheRead: s.cached ?? 0, cost: 0, seconds, ok: e.status === 'success',
          });
          if (e.status !== 'success') return finish(() => reject(new Error(`Gemini CLI: ${e.error?.message || 'the run failed'}`)));
          const answer = (turn.trim() || text).trim();
          o.onEvent?.({ type: 'done', reason: 'answered', text: answer });
          const usage = { input: s.input ?? 0, cached: s.cached ?? 0, output: s.output_tokens ?? 0 };
          finish(() => resolve({ text: answer, reason: 'answered', calls, usage, seconds }));
        }
      },
    }));
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

/** The agent runner for an engine id. */
export function agentRunner(engine: string): (o: CliAgentOptions) => Promise<CliAgentResult> {
  if (engine === 'claude') return o => tracked('claude', runClaudeAgent(o));
  if (engine === 'gemini') return o => tracked('gemini', runGeminiAgent(o));
  return o => tracked('codex', runCodexAgent(o));
}

/** Codex features a Blender run has no use for, turned off for it (`codex features list` names them). */
const CODEX_FEATURES_OFF = ['shell_tool', 'unified_exec', 'shell_snapshot', 'code_mode_host', 'view_image', 'browser_use', 'computer_use', 'image_generation',
  'multi_agent', 'apps', 'plugins', 'skill_search', 'tool_suggest', 'goals', 'hooks', 'in_app_browser'];

function safeJson(s: string): Record<string, unknown> {
  try { return JSON.parse(s) as Record<string, unknown>; } catch { return {}; }
}
