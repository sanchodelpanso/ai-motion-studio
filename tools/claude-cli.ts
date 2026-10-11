import { observedChat } from '../src/agents/telemetry.ts';
import { assertWithinLimits, logUsage } from './claude-usage.ts';
import { tracked } from './provider-health.ts';
// Runs the local Claude Code CLI (`claude -p`) as a plain text generator: no tools, no MCP servers,
// no skills, no saved session, in an empty working directory so no project instructions are loaded.
import { execFile, spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { CLAUDE_EFFORTS, toClaudeTurn, type ClaudeEffort, type ClaudeLimits, type ClaudeStatus, type ClaudeStreamEvent, type ClaudeTurn } from '../src/agents/claude.ts';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import { getAppAuthDir, isDockerPreferred, resolveCliBin } from './cli-binaries.ts';

export const claudeBin = () => resolveCliBin('claude');
const WORKDIR = path.join(os.tmpdir(), 'cs-motion-claude');
const MODEL = /^[A-Za-z0-9][\w.:[\]-]{0,79}$/;
/** Per-call spending cap passed to the CLI (override with CLAUDE_MAX_BUDGET_USD). */
const maxBudget = () => process.env.CLAUDE_MAX_BUDGET_USD || '2';

export const DOCKER_IMAGE = () => process.env.CLAUDE_DOCKER_IMAGE || 'cs-motion-claude';
export const DOCKER_VOLUME = () => process.env.CLAUDE_DOCKER_VOLUME || 'cs-motion-claude-auth';

/**
 * `docker`: run the CLI with the app-isolated credentials (or in Docker container if CLAUDE_FORCE_DOCKER=1).
 * When running natively, it sets CLAUDE_CONFIG_DIR to the app's isolated profile directory, keeping it separate
 * from the host's global CLI account without requiring Docker.
 */
export function claudeCommand(docker = false): { bin: string; prefix: string[] } {
  if (!docker || !isDockerPreferred()) return { bin: claudeBin(), prefix: [] };
  const image = DOCKER_IMAGE(), volume = DOCKER_VOLUME();
  const env = ['CLAUDE_CODE_MAX_OUTPUT_TOKENS'].filter(k => process.env[k]).flatMap(k => ['-e', k]);
  return { bin: process.env.CLAUDE_DOCKER_BIN || 'docker', prefix: ['run', '--rm', '-i', '--init', '--add-host', 'host.docker.internal:host-gateway', '-v', `${volume}:/home/node/.claude`, ...env, image] };
}

/** Which login a request used, for the usage log. */
export const usageAccount = (docker: boolean) => docker ? (isDockerPreferred() ? DOCKER_VOLUME() : 'app-profile') : 'host';

// Variables that describe an enclosing Claude Code session. When the dev server is started from inside
// Claude Code they would confuse the child; auth and config variables are kept.
const SESSION_VARS = [
  'CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_SESSION_ID', 'CLAUDE_CODE_CHILD_SESSION', 'CLAUDE_CODE_SESSION_ATTENDED',
  'CLAUDE_CODE_MESSAGING_SOCKET', 'CLAUDE_CODE_MESSAGING_TOKEN', 'CLAUDE_CODE_EXECPATH', 'CLAUDE_PID', 'CLAUDE_EFFORT',
  'CLAUDE_AGENT_SDK_VERSION', 'CLAUDE_CODE_ENABLE_SDK_FILE_CHECKPOINTING', 'CLAUDE_CODE_ENABLE_TASKS',
];

export function childEnv(docker = false) {
  const env = { ...process.env };
  for (const key of SESSION_VARS) delete env[key];
  if (!docker || !isDockerPreferred()) {
    env.CLAUDE_CONFIG_DIR = getAppAuthDir('claude');
  }
  return env;
}

export function claudeStatus(docker = false): Promise<ClaudeStatus> {
  return new Promise(resolve => {
    const { bin, prefix } = claudeCommand(docker);
    execFile(bin, [...prefix, '--version'], { timeout: 15_000, env: childEnv(docker) }, (error, stdout, stderr) => {
      if (error) {
        const missing = (error as NodeJS.ErrnoException).code === 'ENOENT';
        resolve({ available: false, error: missing ? `"${claudeBin()}" was not found. Install Claude Code, or set CLAUDE_BIN to its path.` : (stderr || error.message).trim() });
      } else resolve({ available: true, version: stdout.trim().split(/\s+/)[0] });
    });
  });
}

export function claudeArgs(turn: ClaudeTurn, model: string, effort: ClaudeEffort) {
  if (!MODEL.test(model)) throw new Error(`Invalid Claude model "${model}".`);
  if (!CLAUDE_EFFORTS.includes(effort)) throw new Error(`Invalid effort "${effort}".`);
  return [
    '-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
    '--model', model, '--effort', effort, '--system-prompt', turn.system,
    '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--max-budget-usd', maxBudget(),
  ];
}

type Done = Extract<ClaudeStreamEvent, { type: 'done' }>;

interface RateLimitInfo { status?: string; unifiedWindows?: Record<string, { utilization?: number; resetsAt?: number }> }
const limitsOf = (r: RateLimitInfo): ClaudeLimits => ({
  session: r.unifiedWindows?.five_hour?.utilization ?? 0, week: r.unifiedWindows?.seven_day?.utilization ?? 0,
  sessionResets: r.unifiedWindows?.five_hour?.resetsAt ?? 0, weekResets: r.unifiedWindows?.seven_day?.resetsAt ?? 0, status: r.status ?? '',
});

/**
 * The subscription's meters now, without spending a request's worth: a one-word request on the smallest model,
 * stopped as soon as the CLI reports the meters (they come before any answer).
 */
export async function probeLimits(docker = false): Promise<ClaudeLimits | null> {
  await mkdir(WORKDIR, { recursive: true });
  return new Promise(resolve => {
    const { bin, prefix } = claudeCommand(docker);
    const child = spawn(bin, [...prefix, '-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--model', 'claude-haiku-4-5-20251001', '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence'], { cwd: WORKDIR, env: childEnv(docker), stdio: ['pipe', 'pipe', 'ignore'] });
    let buffer = '', done = false;
    const end = (v: ClaudeLimits | null) => { if (done) return; done = true; child.kill('SIGTERM'); resolve(v); };
    const timer = setTimeout(() => end(null), 60_000);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      buffer += chunk;
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl); buffer = buffer.slice(nl + 1);
        try { const e = JSON.parse(line); if (e.type === 'rate_limit_event' && e.rate_limit_info) { clearTimeout(timer); end(limitsOf(e.rate_limit_info)); } } catch { /* not a whole event */ }
      }
    });
    child.on('error', () => end(null)); child.on('close', () => { clearTimeout(timer); end(null); });
    child.stdin.end(`${JSON.stringify({ type: 'user', message: { role: 'user', content: 'ok' } })}\n`);
  });
}

/** Run one turn and report simplified events: text as it streams, a thinking marker, then the result. */
export async function runClaude(turn: ClaudeTurn, opts: { model: string; effort: ClaudeEffort; job?: string; docker?: boolean; signal?: AbortSignal; onEvent?(e: ClaudeStreamEvent): void; onThinking?(delta: string): void }): Promise<Done> {
  const args = claudeArgs(turn, opts.model, opts.effort);
  const job = opts.job ?? process.env.CLAUDE_JOB ?? '';
  assertWithinLimits(job);
  const { bin, prefix } = claudeCommand(opts.docker);
  await mkdir(WORKDIR, { recursive: true });
  const started = performance.now();
  return tracked(opts.docker ? 'claude-docker' : 'claude', new Promise<Done>((resolve, reject) => {
    const child = spawn(bin, [...prefix, ...args], { cwd: WORKDIR, env: childEnv(opts.docker), stdio: ['pipe', 'pipe', 'pipe'] });
    let buffer = '', stderr = '', settled = false, thinking = false, limits: ClaudeLimits | undefined;
    const finish = (fn: () => void) => { if (!settled) { settled = true; fn(); } };
    const onAbort = () => { child.kill('SIGTERM'); finish(() => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }))); };
    if (opts.signal?.aborted) return onAbort();
    opts.signal?.addEventListener('abort', onAbort, { once: true });

    const handle = (line: string) => {
      let e: { type?: string; subtype?: string; event?: { type?: string; delta?: { type?: string; text?: string; thinking?: string } }; is_error?: boolean; result?: string; usage?: { output_tokens?: number; input_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number }; duration_api_ms?: number; total_cost_usd?: number; rate_limit_info?: RateLimitInfo };
      try { e = JSON.parse(line); } catch { return; }
      if (e.type === 'rate_limit_event' && e.rate_limit_info) limits = limitsOf(e.rate_limit_info);
      if (e.type === 'stream_event' && e.event?.type === 'content_block_delta') {
        const delta = e.event.delta;
        if (delta?.type === 'text_delta' && delta.text) opts.onEvent?.({ type: 'text', text: delta.text });
        if (delta?.type === 'thinking_delta') {
          if (!thinking) { thinking = true; opts.onEvent?.({ type: 'thinking' }); }
          if (delta.thinking) opts.onThinking?.(delta.thinking);
        }
      }
      if (e.type === 'result') {
        logUsage({
          ts: Date.now(), account: usageAccount(!!opts.docker),
          model: opts.model, effort: opts.effort, job, input: e.usage?.input_tokens ?? 0, output: e.usage?.output_tokens ?? 0,
          cacheWrite: e.usage?.cache_creation_input_tokens ?? 0, cacheRead: e.usage?.cache_read_input_tokens ?? 0,
          cost: e.total_cost_usd ?? 0, seconds: (e.duration_api_ms ?? 0) / 1000, ok: !e.is_error && e.subtype === 'success',
        });
        if (e.is_error || e.subtype !== 'success') {
          finish(() => reject(new Error(`Claude CLI: ${e.result || e.subtype || 'error'}`)));
          return;
        }
        const done: Done = {
          type: 'done', content: e.result ?? '', outputTokens: e.usage?.output_tokens ?? 0,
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
      ? new Error(`"${bin}" was not found. Install ${prefix.length ? 'Docker' : 'Claude Code, or set CLAUDE_BIN to its path'}.`) : err)));
    child.on('close', code => {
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
  constructor(private effort: ClaudeEffort = 'medium', private docker = false) {}

  chat(req: ChatRequest): Promise<ChatResult> {
    return observedChat('claude', req, request => this.chatUnobserved(request));
  }

  private async chatUnobserved(req: ChatRequest): Promise<ChatResult> {
    let text = '', thinking = '';
    const done = await runClaude(toClaudeTurn(req.messages), {
      model: req.model, effort: this.effort, docker: this.docker, signal: req.signal,
      onThinking: delta => { thinking += delta; req.onThinking?.(delta, thinking); },
      onEvent: e => {
        if (e.type === 'thinking') req.onStatus?.('thinking');
        if (e.type === 'text') { if (!text) req.onStatus?.('writing'); text += e.text; req.onToken?.(e.text, text); }
      },
    });
    return { content: done.content || text, evalCount: done.outputTokens, evalSeconds: done.apiSeconds, loadSeconds: 0, totalSeconds: done.totalSeconds, cost: done.cost, inputTokens: done.inputTokens, cachedTokens: done.cachedTokens, ...(done.limits && { limits: done.limits }) };
  }
}
