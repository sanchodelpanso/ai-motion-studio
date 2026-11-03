import { observedChat } from '../src/agents/telemetry.ts';
import { assertWithinLimits, logUsage } from './claude-usage.ts';
import { tracked } from './provider-health.ts';
import { noteMeters } from './claude-meters.ts';
// Runs the local Claude Code CLI (`claude -p`) as a plain text generator: no tools (only web search and reading a
// page, for a run asked to research), no MCP servers, no skills, no saved session, in an empty working directory so
// no project instructions are loaded.
import { execFile, spawn } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { CLAUDE_EFFORTS, toClaudeTurn, type ClaudeEffort, type ClaudeLimits, type ClaudeStatus, type ClaudeStreamEvent, type ClaudeTurn } from '../src/agents/claude.ts';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import { getAppAuthDir, resolveCliBin } from './cli-binaries.ts';

export const claudeBin = () => resolveCliBin('claude');
const WORKDIR = path.join(os.tmpdir(), 'cs-motion-claude');
/** A system prompt longer than this is handed to the CLI in a file rather than as an argument. */
const LONG_SYSTEM = 60_000;
const MODEL = /^[A-Za-z0-9][\w.:[\]-]{0,79}$/;
/** Optional per-call spending cap passed to the CLI (only if explicitly set in CLAUDE_MAX_BUDGET_USD; unset means no limit). */
export const maxBudget = () => {
  const b = process.env.CLAUDE_MAX_BUDGET_USD?.trim();
  return b && b !== '0' && b.toLowerCase() !== 'none' && b.toLowerCase() !== 'unlimited' ? b : undefined;
};

export function claudeCommand(): { bin: string; prefix: string[] } {
  return { bin: claudeBin(), prefix: [] };
}

/** Which login a request used, for the usage log. */
export const usageAccount = () => 'app-profile';

// Variables that describe an enclosing Claude Code session. When the dev server is started from inside
// Claude Code they would confuse the child; auth and config variables are kept.
const SESSION_VARS = [
  'CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_SESSION_ID', 'CLAUDE_CODE_CHILD_SESSION', 'CLAUDE_CODE_SESSION_ATTENDED',
  'CLAUDE_CODE_MESSAGING_SOCKET', 'CLAUDE_CODE_MESSAGING_TOKEN', 'CLAUDE_CODE_EXECPATH', 'CLAUDE_PID', 'CLAUDE_EFFORT',
  'CLAUDE_AGENT_SDK_VERSION', 'CLAUDE_CODE_ENABLE_SDK_FILE_CHECKPOINTING', 'CLAUDE_CODE_ENABLE_TASKS',
];

export function childEnv() {
  const env = { ...process.env };
  for (const key of SESSION_VARS) delete env[key];
  env.CLAUDE_CONFIG_DIR = getAppAuthDir('claude');
  // A scene's code can outgrow the CLI's default output limit per message; the CLI caps this at the model's own limit.
  env.CLAUDE_CODE_MAX_OUTPUT_TOKENS ||= '128000';
  return env;
}

/**
 * The last reply, joined back up where the CLI cut a message at its output limit and carried it on in the next
 * (its result is that last message alone); a fence the carried-on message opens again inside an open one is dropped.
 * Undefined when the last reply was never cut.
 */
export function joinedReply(messages: { text: string; continues: boolean }[]): string | undefined {
  let first = messages.length - 1;
  while (first > 0 && messages[first].continues) first--;
  if (first < 0 || first === messages.length - 1) return undefined;
  return messages.slice(first + 1).reduce((whole, m) =>
    whole + ((whole.match(/```/g)?.length ?? 0) % 2 ? m.text.replace(/^\s*```[^\n]*\n/, '') : m.text), messages[first].text);
}

export function claudeStatus(): Promise<ClaudeStatus> {
  return new Promise(resolve => {
    execFile(claudeBin(), ['--version'], { timeout: 15_000, env: childEnv() }, (error, stdout, stderr) => {
      if (error) {
        const missing = (error as NodeJS.ErrnoException).code === 'ENOENT';
        resolve({ available: false, error: missing ? `"${claudeBin()}" was not found. Install Claude Code, or set CLAUDE_BIN to its path.` : (stderr || error.message).trim() });
      } else resolve({ available: true, version: stdout.trim().split(/\s+/)[0] });
    });
  });
}

/** Ask for the thinking as text (a summary of it): left out, `claude -p` streams thinking blocks with nothing in them. */
export const THINKING_SHOWN = ['--thinking-display', 'summarized'];

/** The tools a run that may research has: searching the web and reading a page, approved ahead (no one is there to ask). */
export const RESEARCH_TOOLS = 'WebSearch,WebFetch';

export function claudeArgs(turn: ClaudeTurn, model: string, effort: ClaudeEffort, research = false) {
  if (!MODEL.test(model)) throw new Error(`Invalid Claude model "${model}".`);
  if (!CLAUDE_EFFORTS.includes(effort)) throw new Error(`Invalid effort "${effort}".`);
  const budget = maxBudget();
  return [
    '-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
    // Without it a non-interactive run gets its thinking blocks empty: the Dev page shows what was thought.
    ...THINKING_SHOWN,
    '--model', model, '--effort', effort, '--system-prompt', turn.system,
    ...(research ? ['--tools', RESEARCH_TOOLS, '--allowedTools', RESEARCH_TOOLS] : ['--tools', '']), '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence',
    ...(budget ? ['--max-budget-usd', budget] : []),
  ];
}

type Done = Extract<ClaudeStreamEvent, { type: 'done' }>;

export interface RateLimitInfo { status?: string; unifiedWindows?: Record<string, { utilization?: number; resetsAt?: number }> }
export const limitsOf = (r: RateLimitInfo): ClaudeLimits => ({
  session: r.unifiedWindows?.five_hour?.utilization ?? 0, week: r.unifiedWindows?.seven_day?.utilization ?? 0,
  sessionResets: r.unifiedWindows?.five_hour?.resetsAt ?? 0, weekResets: r.unifiedWindows?.seven_day?.resetsAt ?? 0, status: r.status ?? '',
});

/**
 * The subscription's meters now, without spending a request's worth: a one-word request on the smallest model,
 * stopped as soon as the CLI reports the meters (they come before any answer).
 */
export async function probeLimits(): Promise<ClaudeLimits | null> {
  await mkdir(WORKDIR, { recursive: true });
  return new Promise(resolve => {
    const child = spawn(claudeBin(), ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--model', 'claude-haiku-4-5-20251001', '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence'], { cwd: WORKDIR, env: childEnv(), stdio: ['pipe', 'pipe', 'ignore'] });
    let buffer = '', done = false;
    const end = (v: ClaudeLimits | null) => { if (done) return; done = true; child.kill('SIGTERM'); resolve(v); };
    const timer = setTimeout(() => end(null), 60_000);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      buffer += chunk;
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl); buffer = buffer.slice(nl + 1);
        try { const e = JSON.parse(line); if (e.type === 'rate_limit_event' && e.rate_limit_info) { clearTimeout(timer); const l = limitsOf(e.rate_limit_info); noteMeters(l); end(l); } } catch { /* not a whole event */ }
      }
    });
    child.on('error', () => end(null)); child.on('close', () => { clearTimeout(timer); end(null); });
    child.stdin.end(`${JSON.stringify({ type: 'user', message: { role: 'user', content: 'ok' } })}\n`);
  });
}

/** Run one turn and report simplified events: text as it streams, a thinking marker, then the result. */
export async function runClaude(turn: ClaudeTurn, opts: { model: string; effort: ClaudeEffort; job?: string; signal?: AbortSignal; research?: boolean; onEvent?(e: ClaudeStreamEvent): void; onThinking?(delta: string): void }): Promise<Done> {
  let args = claudeArgs(turn, opts.model, opts.effort, opts.research);
  const job = opts.job ?? process.env.CLAUDE_JOB ?? '';
  assertWithinLimits(job);
  await mkdir(WORKDIR, { recursive: true });
  // A system prompt with a look's whole style in it is too long for one argument on Linux (or a command line on
  // Windows): it goes in a file instead.
  const systemFile = turn.system.length > LONG_SYSTEM ? path.join(WORKDIR, `system-${process.pid}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.md`) : '';
  if (systemFile) {
    await writeFile(systemFile, turn.system);
    const at = args.indexOf('--system-prompt');
    args = [...args.slice(0, at), '--system-prompt-file', systemFile, ...args.slice(at + 2)];
  }
  const started = performance.now();
  return tracked('claude', new Promise<Done>((resolve, reject) => {
    const child = spawn(claudeBin(), args, { cwd: WORKDIR, env: childEnv(), stdio: ['pipe', 'pipe', 'pipe'] });
    let buffer = '', stderr = '', settled = false, thinking = false, cut = false, limits: ClaudeLimits | undefined;
    const messages: { text: string; continues: boolean }[] = [];
    const finish = (fn: () => void) => { if (!settled) { settled = true; fn(); } };
    const onAbort = () => { child.kill('SIGTERM'); finish(() => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }))); };
    if (opts.signal?.aborted) return onAbort();
    opts.signal?.addEventListener('abort', onAbort, { once: true });

    const handle = (line: string) => {
      let e: { type?: string; subtype?: string; event?: { type?: string; delta?: { type?: string; text?: string; thinking?: string; stop_reason?: string } }; is_error?: boolean; result?: string; usage?: { output_tokens?: number; input_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number }; duration_api_ms?: number; total_cost_usd?: number; rate_limit_info?: RateLimitInfo };
      try { e = JSON.parse(line); } catch { return; }
      if (e.type === 'rate_limit_event' && e.rate_limit_info) { limits = limitsOf(e.rate_limit_info); noteMeters(limits); }
      if (e.type === 'stream_event' && e.event?.type === 'message_start') { messages.push({ text: '', continues: cut }); cut = false; }
      if (e.type === 'stream_event' && e.event?.type === 'message_delta') cut = e.event.delta?.stop_reason === 'max_tokens';
      if (e.type === 'stream_event' && e.event?.type === 'content_block_delta') {
        const delta = e.event.delta;
        if (delta?.type === 'text_delta' && delta.text) {
          if (!messages.length) messages.push({ text: '', continues: false });
          messages[messages.length - 1].text += delta.text;
          opts.onEvent?.({ type: 'text', text: delta.text });
        }
        if (delta?.type === 'thinking_delta') {
          if (!thinking) { thinking = true; opts.onEvent?.({ type: 'thinking' }); }
          if (delta.thinking) opts.onThinking?.(delta.thinking);
        }
      }
      if (e.type === 'result') {
        logUsage({
          ts: Date.now(), account: usageAccount(),
          model: opts.model, effort: opts.effort, job, input: e.usage?.input_tokens ?? 0, output: e.usage?.output_tokens ?? 0,
          cacheWrite: e.usage?.cache_creation_input_tokens ?? 0, cacheRead: e.usage?.cache_read_input_tokens ?? 0,
          cost: e.total_cost_usd ?? 0, seconds: (e.duration_api_ms ?? 0) / 1000, ok: !e.is_error && e.subtype === 'success',
        });
        if (e.is_error || e.subtype !== 'success') {
          const detail = e.result || (e.subtype === 'error_max_budget_usd' ? 'budget limit exceeded (error_max_budget_usd)' : e.subtype) || 'error';
          finish(() => reject(new Error(`Claude CLI: ${detail}`)));
          return;
        }
        const done: Done = {
          type: 'done', content: joinedReply(messages) ?? e.result ?? '', outputTokens: e.usage?.output_tokens ?? 0,
          inputTokens: (e.usage?.input_tokens ?? 0) + (e.usage?.cache_read_input_tokens ?? 0) + (e.usage?.cache_creation_input_tokens ?? 0), cachedTokens: e.usage?.cache_read_input_tokens ?? 0,
          apiSeconds: (e.duration_api_ms ?? 0) / 1000, totalSeconds: (performance.now() - started) / 1000, cost: e.total_cost_usd ?? 0, ...(limits && { limits }),
        };
        opts.onEvent?.(done);
        finish(() => resolve(done));
      }
    };
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      buffer += chunk;
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) { const line = buffer.slice(0, nl).trim(); buffer = buffer.slice(nl + 1); if (line) handle(line); }
    });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => { stderr = (stderr + chunk).slice(-4000); });
    child.on('error', err => finish(() => reject((err as NodeJS.ErrnoException).code === 'ENOENT'
      ? new Error(`"${claudeBin()}" was not found. Install Claude Code, or set CLAUDE_BIN to its path.`) : err)));
    child.on('close', code => {
      if (systemFile) void rm(systemFile, { force: true });
      if (buffer.trim()) handle(buffer.trim());
      opts.signal?.removeEventListener('abort', onAbort);
      finish(() => reject(new Error(`Claude CLI exited (${code}) without a result. ${stderr.trim().split('\n').slice(-3).join(' ')}`.trim())));
    });
    child.stdin.on('error', () => { /* the process may exit before reading its input; reported on close */ });
    child.stdin.end(`${JSON.stringify({ type: 'user', message: { role: 'user', content: turn.content } })}\n`);
  }));
}

/** ChatClient for Node scripts (storyboard and look jobs); the browser uses ClaudeCliClient through the dev server. */
export class NodeClaudeClient implements ChatClient {
  /** `json`: as toClaudeTurn's; false for jobs whose prompts ask for code (a scene, a style, edits) in their own words. */
  constructor(private effort: ClaudeEffort = 'medium', private json = true) {}

  chat(req: ChatRequest): Promise<ChatResult> {
    return observedChat('claude', req, request => this.chatUnobserved(request));
  }

  private async chatUnobserved(req: ChatRequest): Promise<ChatResult> {
    let text = '', thinking = '';
    const done = await runClaude(toClaudeTurn(req.messages, this.json), {
      model: req.model, effort: this.effort, signal: req.signal, research: req.research, job: req.job,
      onThinking: delta => { thinking += delta; req.onThinking?.(delta, thinking); },
      onEvent: e => {
        if (e.type === 'thinking') req.onStatus?.('thinking');
        if (e.type === 'text') { if (!text) req.onStatus?.('writing'); text += e.text; req.onToken?.(e.text, text); }
      },
    });
    return { content: done.content || text, evalCount: done.outputTokens, evalSeconds: done.apiSeconds, loadSeconds: 0, totalSeconds: done.totalSeconds, cost: done.cost, inputTokens: done.inputTokens, cachedTokens: done.cachedTokens, ...(done.limits && { limits: done.limits }) };
  }
}
