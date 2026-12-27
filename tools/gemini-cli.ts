import { observedChat } from '../src/agents/telemetry.ts';
// Runs the local Gemini CLI. As a text generator it gets an empty temporary directory, no built-in tools and no
// extensions; as an agent (cli-agent.ts) the same directory also carries the one MCP server it may use. Gemini
// reads its tool and server list from settings files, not flags, so the directory's .gemini/settings.json is
// where both are set. The workspace has to be trusted for those settings to apply, which is what
// GEMINI_CLI_TRUST_WORKSPACE does for this child only.
import { execFile, execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, open, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { GEMINI_DEFAULT_MODEL, toGeminiTurn, type GeminiStatus, type GeminiStreamEvent, type GeminiTurn } from '../src/agents/gemini.ts';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import { assertWithinLimits, logUsage } from './claude-usage.ts';
import { tracked } from './provider-health.ts';
import { getAppAuthDir, resolveCliBin } from './cli-binaries.ts';

export const geminiBin = () => resolveCliBin('agy');
export const isAgyBin = (bin = geminiBin()) => /(^|[/\\])agy(\.exe)?$/.test(bin);
const MODEL = /^[A-Za-z0-9][\w.:[\]-]{0,79}$/;
/** A runaway agent loop ends here (the CLI exits 53). */
const MAX_TURNS = 120;

let keychainReady = false;
/** macOS finds the login keychain under $HOME, and the CLI's HOME is the isolated directory, which has none: on every
 *  token refresh the CLI tries to save to the keychain and the system shows "A keychain cannot be found to store
 *  'antigravity'". So the directory gets its own passwordless keychain, unlocked once per process. It is made with
 *  HOME pointed there too, so it never joins the user's own keychain search list. The CLI falls back to its token
 *  file if any of this fails. */
function ensureKeychain(home: string) {
  if (keychainReady || process.platform !== 'darwin') return;
  keychainReady = true;
  const file = path.join(home, 'Library', 'Keychains', 'login.keychain-db');
  const run = (...args: string[]) => execFileSync('/usr/bin/security', args, { env: { ...process.env, HOME: home }, stdio: 'ignore', timeout: 5_000 });
  try {
    if (!existsSync(file)) {
      mkdirSync(path.dirname(file), { recursive: true });
      run('create-keychain', '-p', '', file);
      // No timeout and no lock on sleep: nothing is there to type the (empty) password.
      run('set-keychain-settings', file);
    }
    run('unlock-keychain', '-p', '', file);
  } catch { /* the CLI keeps its token in a file instead */ }
}

/** `home` is the CLI's HOME: the auth directory itself, or a locked agent run's own home (agyRunHome). */
export function geminiEnv(extra: Record<string, string> = {}, home = getAppAuthDir('gemini')) {
  const geminiDir = getAppAuthDir('gemini');
  ensureKeychain(geminiDir);
  const env: Record<string, string | undefined> = {
    ...process.env,
    HOME: home,
    GEMINI_CLI_HOME: home,
    AGY_CONFIG_DIR: path.join(home, '.gemini'),
    GEMINI_CLI_TRUST_WORKSPACE: 'true',
    GEMINI_CLI_NO_RELAUNCH: 'true',
    ...extra,
  };
  if (process.platform === 'win32') {
    env.USERPROFILE = home;
    env.APPDATA = home;
    env.LOCALAPPDATA = home;
  }
  // An enclosing Gemini session's own markers must not leak into the child.
  for (const key of Object.keys(env)) if (/^GEMINI_(CLI_(IDE|ACTIVE|AGENT)|SESSION)/.test(key)) delete env[key];
  return env as NodeJS.ProcessEnv;
}

const CONVERSATION = /^[0-9a-f-]{36}$/i;
const POLL_MS = 500;

/**
 * Antigravity's stream carries only a count of thinking tokens; the reasoning itself (a summary per step) is written
 * to the conversation's transcript, PLANNER_RESPONSE lines with a `thinking` field. This follows that file from the
 * conversation id the stream starts with. `stop` reads what is left, so the last step's thinking is not lost.
 */
const transcriptOf = (conversation: string, home = getAppAuthDir('gemini')) =>
  path.join(home, '.gemini', 'antigravity-cli', 'brain', conversation, '.system_generated', 'logs', 'transcript_full.jsonl');

/**
 * The model's last answer, from the transcript. A reply cut off at the output limit is retried by the CLI itself, and
 * when the retry answers in full the run still ends without SUCCESS; the stream then also holds the cut-off text. The
 * last PLANNER_RESPONSE is the answer to keep, and only if no error came after it.
 */
export async function lastGeminiAnswer(conversation: string | undefined): Promise<string> {
  if (!conversation || !CONVERSATION.test(conversation)) return '';
  const text = await readFile(transcriptOf(conversation), 'utf8').catch(() => '');
  let answer = '';
  for (const line of text.split('\n')) {
    try {
      const step = JSON.parse(line) as { type?: string; content?: string };
      if (step.type === 'PLANNER_RESPONSE') answer = step.content?.trim() ?? '';
      else if (step.type === 'ERROR_MESSAGE') answer = '';
    } catch { /* a line is only parsed whole */ }
  }
  return answer;
}

export function followGeminiThinking(conversation: string, onThinking: (text: string) => void, home?: string) {
  if (!CONVERSATION.test(conversation)) return { stop: async () => {} };
  const file = transcriptOf(conversation, home);
  let offset = 0, partial = '', reading: Promise<void> = Promise.resolve();
  const read = () => reading = reading.then(async () => {
    const handle = await open(file, 'r').catch(() => null);
    if (!handle) return;
    try {
      const { size } = await handle.stat();
      if (size <= offset) return;
      const chunk = Buffer.alloc(size - offset);
      await handle.read(chunk, 0, chunk.length, offset);
      offset = size;
      const lines = (partial + chunk.toString('utf8')).split('\n');
      partial = lines.pop() ?? '';
      for (const line of lines) {
        try {
          const step = JSON.parse(line) as { type?: string; thinking?: string };
          if (step.type === 'PLANNER_RESPONSE' && step.thinking?.trim()) onThinking(`${step.thinking.trim()}\n\n`);
        } catch { /* a line is only parsed whole */ }
      }
    } finally { await handle.close(); }
  }).catch(() => undefined);
  const timer = setInterval(read, POLL_MS);
  return { stop: async () => { clearInterval(timer); await read(); } };
}

/** What an agy run's result says went wrong ("Individual quota reached. … Resets in 24m7s."). */
export const agyError = (r: { error?: string | { message?: string } }) => (typeof r.error === 'string' ? r.error : r.error?.message) || '';

export interface McpEntry { command: string; args: string[]; env?: Record<string, string>; includeTools?: string[] }

/** Write the workspace settings: no built-in tools, no memory files, the given MCP servers trusted. */
export async function writeGeminiWorkspace(dir: string, servers: Record<string, McpEntry> = {}) {
  await mkdir(path.join(dir, '.gemini', 'antigravity-cli'), { recursive: true });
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
  const json = JSON.stringify(settings);
  await writeFile(path.join(dir, '.gemini', 'settings.json'), json);
  await writeFile(path.join(dir, '.gemini', 'antigravity-cli', 'settings.json'), json);
  if (Object.keys(servers).length > 0) {
    await writeFile(path.join(dir, '.mcp.json'), JSON.stringify({
      mcpServers: Object.fromEntries(Object.entries(servers).map(([name, s]) => [name, { command: s.command, args: s.args, env: s.env }])),
    }));
  }
}

/** The custom agent a locked Antigravity run answers as (`--agent`). */
export const AGY_LOCKED_AGENT = 'studio-locked';

/**
 * Antigravity (agy) ignores the settings files above: it has no tool list, and takes MCP servers only from
 * $HOME/.gemini/config/mcp_config.json. A locked run gets two things instead, both checked by hand on agy 1.5.19:
 * - a custom agent in the run directory with `excludeDefaultComponents: true` and no tools, so none of its own
 *   shell, file, browser or web tools exist for it, even with permissions skipped. What is left is call_mcp_tool,
 *   list_resources and read_resource (MCP only) and manage_task (tasks it cannot start);
 * - a HOME of its own (`<dir>/.home`), holding the run's servers alone. The sign-in follows: the keychain (macOS) or
 *   the token file is linked in from the auth directory. The run's conversation and transcript land there too.
 * The agent's prompt loses the MCP tool listing with the defaults, so the caller names the tools and their schemas.
 * Returns the run's HOME.
 */
export async function agyLockedRun(dir: string, servers: Record<string, McpEntry>): Promise<string> {
  const auth = getAppAuthDir('gemini'), home = path.join(dir, '.home');
  await mkdir(path.join(home, '.gemini', 'config'), { recursive: true });
  await mkdir(path.join(home, '.gemini', 'antigravity-cli'), { recursive: true });
  await writeFile(path.join(home, '.gemini', 'config', 'mcp_config.json'), JSON.stringify({
    mcpServers: Object.fromEntries(Object.entries(servers).map(([name, s]) => [name, { command: s.command, args: s.args, ...(s.env && { env: s.env }) }])),
  }));
  const keychains = path.join(auth, 'Library', 'Keychains');
  if (process.platform === 'darwin' && existsSync(keychains)) {
    await mkdir(path.join(home, 'Library'), { recursive: true });
    await symlink(keychains, path.join(home, 'Library', 'Keychains'));
  }
  const token = path.join(auth, '.gemini', 'antigravity-cli', 'antigravity-oauth-token');
  if (existsSync(token)) {
    const to = path.join(home, '.gemini', 'antigravity-cli', 'antigravity-oauth-token');
    if (process.platform === 'win32') await copyFile(token, to); else await symlink(token, to);
  }
  await mkdir(path.join(dir, '.agents', 'agents'), { recursive: true });
  await writeFile(path.join(dir, '.agents', 'agents', `${AGY_LOCKED_AGENT}.md`),
    `---\nname: ${AGY_LOCKED_AGENT}\ndescription: Works through the MCP tools it is given and nothing else.\nexcludeDefaultComponents: true\ntools: []\n---\nYou work only through the MCP tools the prompt names, called with call_mcp_tool.\n`);
  return home;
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
    return { available: false, error: missing ? `"${geminiBin()}" was not found. Install Antigravity CLI with "curl -fsSL https://antigravity.google/cli/install.sh | bash", or set GEMINI_BIN to its path.` : ((e as { stderr?: string }).stderr || (e as Error).message).trim() };
  }
}

/** `agent`: the custom agent an agy run answers as (AGY_LOCKED_AGENT for a locked run). */
export function geminiArgs(model: string, bin = geminiBin(), prompt?: string, agent?: string) {
  // Argon never existed in the Antigravity CLI (`agy models`): a chat saved with it runs on the Neon of the same level
  model = model.replace(/^gemini-4-argon-/, 'gemini-4-neon-');
  if (model !== GEMINI_DEFAULT_MODEL && !MODEL.test(model)) throw new Error(`Invalid Gemini model "${model}".`);
  const isAgy = isAgyBin(bin);
  if (isAgy) {
    return [
      '-p', prompt ?? 'Respond to the input above.', '--output-format', 'stream-json', '--dangerously-skip-permissions',
      ...(agent ? ['--agent', agent] : []),
      ...(model === GEMINI_DEFAULT_MODEL ? [] : ['--model', model]),
    ];
  }
  return [
    '-p', 'Respond to the input above.', '-o', 'stream-json', '--approval-mode', 'yolo', '--skip-trust',
    ...(model === GEMINI_DEFAULT_MODEL ? [] : ['--model', model]),
  ];
}

/** One line of `gemini -o stream-json` or `agy --output-format stream-json`, the parts used here. */
export interface GeminiLine {
  // agy format fields
  event?: string;
  conversation_id?: string;
  step_update?: {
    step_type?: string; state?: string; text_delta?: string; duration_seconds?: number;
    tool_name?: string; tool_id?: string; tool_info?: { name?: string; parameters?: Record<string, unknown>; output?: string };
    usage?: { input_tokens?: number; output_tokens?: number; thinking_tokens?: number; cache_read_tokens?: number; total_tokens?: number };
  };
  result?: {
    status?: string; response?: string; duration_seconds?: number;
    usage?: { input_tokens?: number; output_tokens?: number; thinking_tokens?: number; cache_read_tokens?: number; total_tokens?: number };
    /** agy writes it as text; older builds as an object. */
    error?: string | { message?: string };
  };
  // legacy gemini-cli format fields
  type?: string; role?: string; content?: string; delta?: boolean; status?: string;
  tool_name?: string; tool_id?: string; parameters?: Record<string, unknown>; output?: string; error?: { type?: string; message?: string };
  stats?: { total_tokens?: number; input_tokens?: number; output_tokens?: number; cached?: number; input?: number; duration_ms?: number; tool_calls?: number };
  message?: string; severity?: string;
}

export interface GeminiRun { text: string; input: number; cached: number; output: number; seconds: number }

/** Run one turn (text in, text out) with no tools; usage goes to the shared log. */
export async function runGemini(turn: GeminiTurn, opts: {
  model: string; job?: string; signal?: AbortSignal; onEvent?(e: GeminiStreamEvent): void; onThinking?(delta: string): void;
}): Promise<Extract<GeminiStreamEvent, { type: 'done' }>> {
  const job = opts.job ?? process.env.CLAUDE_JOB ?? '';
  assertWithinLimits(job, 'gemini');
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-gemini-'));
  await writeGeminiWorkspace(dir);
  const refs: string[] = [];
  for (const [i, image] of turn.images.entries()) {
    const ext = image.mediaType === 'image/jpeg' ? 'jpg' : image.mediaType.split('/')[1] || 'png';
    const name = `reference-${i + 1}.${ext}`;
    await writeFile(path.join(dir, name), Buffer.from(image.data, 'base64'));
    refs.push(`@${name}`);
  }
  const isAgy = isAgyBin();
  const prompt = refs.length ? `${turn.prompt}\n\nReference pictures: ${refs.join(' ')}` : turn.prompt;
  const args = geminiArgs(opts.model, undefined, isAgy ? prompt : undefined);
  const started = performance.now();
  let follower: ReturnType<typeof followGeminiThinking> | undefined;
  try {
    return await tracked('gemini', new Promise<Extract<GeminiStreamEvent, { type: 'done' }>>((resolve, reject) => {
      const child = spawn(geminiBin(), args, { cwd: dir, env: geminiEnv(), stdio: ['pipe', 'pipe', 'pipe'] });
      let buffer = '', stderr = '', content = '', settled = false, thinking = false, ended = false, conversation: string | undefined;
      const finish = (fn: () => void) => { if (!settled) { settled = true; fn(); } };
      const onAbort = () => { child.kill('SIGTERM'); finish(() => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }))); };
      if (opts.signal?.aborted) return onAbort();
      opts.signal?.addEventListener('abort', onAbort, { once: true });
      const handle = (line: string) => {
        let e: GeminiLine;
        try { e = JSON.parse(line); } catch { return; }

        // Antigravity CLI ('agy') format
        if (e.event === 'init' && !thinking) { thinking = true; opts.onEvent?.({ type: 'thinking' }); }
        if (e.event === 'init' && e.conversation_id) conversation = e.conversation_id;
        if (e.event === 'init' && e.conversation_id && opts.onThinking && !follower) follower = followGeminiThinking(e.conversation_id, opts.onThinking);
        if (e.event === 'step_update') {
          const su = e.step_update;
          if (su?.step_type === 'agent_response' && su.text_delta) {
            content += su.text_delta;
            opts.onEvent?.({ type: 'text', text: su.text_delta });
          }
        }
        if (e.event === 'result') {
          const r = e.result ?? {};
          const u = r.usage ?? {};
          const seconds = r.duration_seconds ?? ((performance.now() - started) / 1000);
          const ok = r.status === 'SUCCESS';
          logUsage({
            ts: Date.now(), account: 'gemini', engine: 'gemini', model: opts.model, effort: '', job,
            input: u.input_tokens ?? 0, output: u.output_tokens ?? 0, cacheWrite: 0, cacheRead: u.cache_read_tokens ?? 0, cost: 0, seconds, ok,
          });
          if (r.response && !content) content = r.response;
          ended = true;
          // The transcript's last step lands about when the result does: read it before the run is reported done.
          void (follower?.stop() ?? Promise.resolve()).then(async () => {
            if (!ok) {
              const answer = await lastGeminiAnswer(conversation);
              if (!answer) return finish(() => reject(new Error(`Antigravity CLI: ${agyError(r) || `generation failed (${r.status ?? 'no status'})`}`)));
              content = answer;
            }
            const done = { type: 'done' as const, content, outputTokens: u.output_tokens ?? 0, totalSeconds: seconds };
            opts.onEvent?.(done);
            finish(() => resolve(done));
          });
          return;
        }

        // Legacy Gemini CLI / test fixture format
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
        ? new Error(`"${geminiBin()}" was not found. Install it with "curl -fsSL https://antigravity.google/cli/install.sh | bash", or set GEMINI_BIN to its path.`) : err)));
      child.on('close', code => {
        if (buffer.trim()) handle(buffer.trim());
        opts.signal?.removeEventListener('abort', onAbort);
        if (ended) return;
        finish(() => reject(new Error(`Gemini CLI exited (${code}) without a result. ${stderr.trim().split('\n').slice(-3).join(' ')}`.trim())));
      });
      child.stdin.on('error', () => { /* close reports an early exit */ });
      if (isAgy) child.stdin.end(); else child.stdin.end(prompt);
    }));
  } finally {
    await follower?.stop();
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
    let text = '', thinking = '';
    const done = await runGemini(toGeminiTurn(req.messages, this.json), {
      model: req.model, signal: req.signal,
      onThinking: delta => { thinking += delta; req.onThinking?.(delta, thinking); },
      onEvent: e => {
        if (e.type === 'thinking') req.onStatus?.('thinking');
        if (e.type === 'text') { if (!text) req.onStatus?.('writing'); text += e.text; req.onToken?.(e.text, text); }
      },
    });
    return { content: done.content || text, evalCount: done.outputTokens, evalSeconds: done.totalSeconds, loadSeconds: 0, totalSeconds: done.totalSeconds };
  }
}
