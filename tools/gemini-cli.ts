import { observedChat } from '../src/agents/telemetry.ts';
// Runs the local Gemini CLI. As a text generator it gets an empty temporary directory, no built-in tools and no
// extensions; as an agent (cli-agent.ts) the same directory also carries the one MCP server it may use. Gemini
// reads its tool and server list from settings files, not flags, so the directory's .gemini/settings.json is
// where both are set. The workspace has to be trusted for those settings to apply, which is what
// GEMINI_CLI_TRUST_WORKSPACE does for this child only.
import { execFile, spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { GEMINI_DEFAULT_MODEL, toGeminiTurn, type GeminiStatus, type GeminiStreamEvent, type GeminiTurn } from '../src/agents/gemini.ts';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import { assertWithinLimits, logUsage } from './claude-usage.ts';
import { tracked } from './provider-health.ts';

export const geminiBin = () => process.env.GEMINI_BIN || 'gemini';
const MODEL = /^[A-Za-z0-9][\w.:[\]-]{0,79}$/;
/** A runaway agent loop ends here (the CLI exits 53). */
const MAX_TURNS = 120;

export function geminiEnv(extra: Record<string, string> = {}) {
  const env: Record<string, string | undefined> = { ...process.env, GEMINI_CLI_TRUST_WORKSPACE: 'true', GEMINI_CLI_NO_RELAUNCH: 'true', ...extra };
  // An enclosing Gemini session's own markers must not leak into the child.
  for (const key of Object.keys(env)) if (/^GEMINI_(CLI_(IDE|ACTIVE|AGENT)|SESSION)/.test(key)) delete env[key];
  return env as NodeJS.ProcessEnv;
}

export interface McpEntry { command: string; args: string[]; env?: Record<string, string>; includeTools?: string[] }

/** Write the workspace settings: no built-in tools, no memory files, the given MCP servers trusted. */
export async function writeGeminiWorkspace(dir: string, servers: Record<string, McpEntry> = {}) {
  await mkdir(path.join(dir, '.gemini'), { recursive: true });
  const settings = {
    // An empty core list leaves the model without file, shell or web tools; MCP tools are separate.
    tools: { core: [] },
    // Hides GEMINI.md (user and project): the instructions are the prompt.
    context: { fileName: 'NO-CONTEXT-FILE.md' },
    model: { maxSessionTurns: MAX_TURNS },
    general: { disableAutoUpdate: true, enableAutoUpdate: false },
    privacy: { usageStatisticsEnabled: false },
    telemetry: { enabled: false },
    mcpServers: Object.fromEntries(Object.entries(servers).map(([name, s]) => [name, { ...s, trust: true }])),
  };
  await writeFile(path.join(dir, '.gemini', 'settings.json'), JSON.stringify(settings));
}

function exec(args: string[]) {
  return new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    execFile(geminiBin(), args, { timeout: 20_000, env: geminiEnv() }, (error, stdout, stderr) => {
      if (error) reject(Object.assign(error, { stdout, stderr })); else resolve({ stdout, stderr });
    });
  });
}

/** The CLI keeps its sign-in in ~/.gemini; an API key or Vertex variable also counts. */
export async function geminiStatus(): Promise<GeminiStatus> {
  try {
    const version = (await exec(['--version'])).stdout.trim().split(/\s+/).pop() ?? '';
    return { available: true, version };
  } catch (e) {
    const missing = (e as NodeJS.ErrnoException).code === 'ENOENT';
    return { available: false, error: missing ? `"${geminiBin()}" was not found. Install it with "npm i -g @google/gemini-cli", or set GEMINI_BIN to its path.` : ((e as { stderr?: string }).stderr || (e as Error).message).trim() };
  }
}

export function geminiArgs(model: string) {
  if (model !== GEMINI_DEFAULT_MODEL && !MODEL.test(model)) throw new Error(`Invalid Gemini model "${model}".`);
  return [
    '-p', 'Respond to the input above.', '-o', 'stream-json', '--approval-mode', 'yolo', '--skip-trust',
    ...(model === GEMINI_DEFAULT_MODEL ? [] : ['--model', model]),
  ];
}

/** One line of `gemini -o stream-json`, the parts used here. */
export interface GeminiLine {
  type?: string; role?: string; content?: string; delta?: boolean; status?: string;
  tool_name?: string; tool_id?: string; parameters?: Record<string, unknown>; output?: string; error?: { type?: string; message?: string };
  stats?: { total_tokens?: number; input_tokens?: number; output_tokens?: number; cached?: number; input?: number; duration_ms?: number; tool_calls?: number };
  message?: string; severity?: string;
}

export interface GeminiRun { text: string; input: number; cached: number; output: number; seconds: number }

/** Run one turn (text in, text out) with no tools; usage goes to the shared log. */
export async function runGemini(turn: GeminiTurn, opts: {
  model: string; job?: string; signal?: AbortSignal; onEvent?(e: GeminiStreamEvent): void;
}): Promise<Extract<GeminiStreamEvent, { type: 'done' }>> {
  const job = opts.job ?? process.env.CLAUDE_JOB ?? '';
  assertWithinLimits(job, 'gemini');
  const args = geminiArgs(opts.model);
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-gemini-'));
  await writeGeminiWorkspace(dir);
  const refs: string[] = [];
  for (const [i, image] of turn.images.entries()) {
    const ext = image.mediaType === 'image/jpeg' ? 'jpg' : image.mediaType.split('/')[1] || 'png';
    const name = `reference-${i + 1}.${ext}`;
    await writeFile(path.join(dir, name), Buffer.from(image.data, 'base64'));
    refs.push(`@${name}`);
  }
  const prompt = refs.length ? `${turn.prompt}\n\nReference pictures: ${refs.join(' ')}` : turn.prompt;
  const started = performance.now();
  try {
    return await tracked('gemini', new Promise<Extract<GeminiStreamEvent, { type: 'done' }>>((resolve, reject) => {
      const child = spawn(geminiBin(), args, { cwd: dir, env: geminiEnv(), stdio: ['pipe', 'pipe', 'pipe'] });
      let buffer = '', stderr = '', content = '', settled = false, thinking = false;
      const finish = (fn: () => void) => { if (!settled) { settled = true; fn(); } };
      const onAbort = () => { child.kill('SIGTERM'); finish(() => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }))); };
      if (opts.signal?.aborted) return onAbort();
      opts.signal?.addEventListener('abort', onAbort, { once: true });
      const handle = (line: string) => {
        let e: GeminiLine;
        try { e = JSON.parse(line); } catch { return; }
        if (e.type === 'init' && !thinking) { thinking = true; opts.onEvent?.({ type: 'thinking' }); }
        if (e.type === 'message' && e.role === 'assistant' && e.content) {
          content += e.content;
          opts.onEvent?.({ type: 'text', text: e.content });
        }
        if (e.type === 'result') {
          const s = e.stats ?? {}, seconds = (performance.now() - started) / 1000;
          logUsage({
            ts: Date.now(), account: 'gemini', engine: 'gemini', model: opts.model, effort: '', job,
            input: s.input ?? 0, output: s.output_tokens ?? 0, cacheWrite: 0, cacheRead: s.cached ?? 0, cost: 0, seconds, ok: e.status === 'success',
          });
          if (e.status !== 'success') return finish(() => reject(new Error(`Gemini CLI: ${e.error?.message || 'generation failed'}`)));
          const done = { type: 'done' as const, content, outputTokens: s.output_tokens ?? 0, totalSeconds: seconds };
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
        ? new Error(`"${geminiBin()}" was not found. Install it with "npm i -g @google/gemini-cli", or set GEMINI_BIN to its path.`) : err)));
      child.on('close', code => {
        if (buffer.trim()) handle(buffer.trim());
        opts.signal?.removeEventListener('abort', onAbort);
        finish(() => reject(new Error(`Gemini CLI exited (${code}) without a result. ${stderr.trim().split('\n').slice(-3).join(' ')}`.trim())));
      });
      child.stdin.on('error', () => { /* close reports an early exit */ });
      child.stdin.end(prompt);
    }));
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

/** ChatClient for Node scripts; the browser uses GeminiCliClient through the dev server. */
export class NodeGeminiClient implements ChatClient {
  /** `json` false: the replies asked for are code or prose, so Gemini is not told to answer in JSON. */
  constructor(private json = true) {}

  chat(req: ChatRequest): Promise<ChatResult> {
    return observedChat('gemini', req, request => this.chatUnobserved(request));
  }

  private async chatUnobserved(req: ChatRequest): Promise<ChatResult> {
    let text = '';
    const done = await runGemini(toGeminiTurn(req.messages, this.json), {
      model: req.model, signal: req.signal,
      onEvent: e => {
        if (e.type === 'thinking') req.onStatus?.('thinking');
        if (e.type === 'text') { if (!text) req.onStatus?.('writing'); text += e.text; req.onToken?.(e.text, text); }
      },
    });
    return { content: done.content || text, evalCount: done.outputTokens, evalSeconds: done.totalSeconds, loadSeconds: 0, totalSeconds: done.totalSeconds };
  }
}
