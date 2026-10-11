import { observedChat } from '../src/agents/telemetry.ts';
// Runs the local Codex CLI as a structured text generator. Every request gets an empty temporary
// directory, a read-only sandbox and no user/project config, rules, skills, MCP servers or session.
import { execFile, spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  CODEX_DEFAULT_MODEL, CODEX_EFFORTS, codexOutputSchema, toCodexTurn,
  type CodexEffort, type CodexModel, type CodexStatus, type CodexStreamEvent, type CodexTurn,
} from '../src/agents/codex.ts';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import { tracked } from './provider-health.ts';
import { getAppAuthDir, resolveCliBin } from './cli-binaries.ts';

export const codexBin = () => resolveCliBin('codex');
const MODEL = /^[A-Za-z0-9][\w.:[\]-]{0,79}$/;
const SESSION_VARS = [
  'CODEX_CI', 'CODEX_INTERNAL_ORIGINATOR_OVERRIDE', 'CODEX_PERMISSION_PROFILE', 'CODEX_SANDBOX',
  'CODEX_SANDBOX_NETWORK_DISABLED', 'CODEX_SESSION_ID', 'CODEX_THREAD_ID', 'CODEX_VERSION',
];

function childEnv() {
  const env = { ...process.env };
  for (const key of SESSION_VARS) delete env[key];
  env.CODEX_HOME = getAppAuthDir('codex');
  return env;
}

function exec(bin: string, args: string[]) {
  return new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    execFile(bin, args, { timeout: 15_000, env: childEnv(), maxBuffer: 16 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) reject(Object.assign(error, { stdout, stderr }));
      else resolve({ stdout, stderr });
    });
  });
}

const cliMessage = (...parts: (string | undefined)[]) => parts.join('\n').split('\n')
  .map(line => line.trim()).filter(line => line && !line.startsWith('WARNING:')).join('\n');

/**
 * The models this sign-in can use, as the CLI lists them for its own picker. A ChatGPT account can use
 * fewer than an API key, so a fixed list offers models that then fail. Empty when the CLI cannot say.
 */
async function catalog(): Promise<CodexModel[]> {
  try {
    const { stdout } = await exec(codexBin(), ['debug', 'models']);
    const { models } = JSON.parse(stdout) as { models?: { slug?: unknown; display_name?: unknown; description?: unknown; visibility?: unknown }[] };
    return (models ?? [])
      .filter(m => typeof m.slug === 'string' && MODEL.test(m.slug) && m.visibility !== 'hide')
      .map(m => ({ id: m.slug as string, label: typeof m.display_name === 'string' ? m.display_name : m.slug as string, note: typeof m.description === 'string' ? m.description : '' }));
  } catch { return []; }
}

export async function codexStatus(): Promise<CodexStatus> {
  try {
    const versionResult = await exec(codexBin(), ['--version']);
    const version = versionResult.stdout.trim().match(/(?:codex-cli\s+)?([^\s]+)$/)?.[1] ?? versionResult.stdout.trim();
    try {
      const login = await exec(codexBin(), ['login', 'status']);
      const models = await catalog();
      return { available: true, version, login: cliMessage(login.stdout, login.stderr), ...(models.length && { models }) };
    } catch (e) {
      const message = cliMessage((e as { stdout?: string }).stdout, (e as { stderr?: string }).stderr, (e as Error).message);
      return { available: false, version, error: message || 'Codex CLI is not signed in. Run `codex login`.' };
    }
  } catch (e) {
    const missing = (e as NodeJS.ErrnoException).code === 'ENOENT';
    const detail = cliMessage((e as { stdout?: string }).stdout, (e as { stderr?: string }).stderr, (e as Error).message);
    return { available: false, error: missing ? `"${codexBin()}" was not found. Install Codex CLI, or set CODEX_BIN to its path.` : detail };
  }
}

export function codexArgs(options: { model: string; effort: CodexEffort; schemaPath?: string; imagePaths?: string[] }) {
  if (options.model !== CODEX_DEFAULT_MODEL && !MODEL.test(options.model)) throw new Error(`Invalid Codex model "${options.model}".`);
  if (!CODEX_EFFORTS.includes(options.effort)) throw new Error(`Invalid effort "${options.effort}".`);
  return [
    'exec', '--json', '--ephemeral', '--skip-git-repo-check', '--ignore-user-config', '--ignore-rules',
    '--sandbox', 'read-only', '--color', 'never', '-c', `model_reasoning_effort="${options.effort}"`,
    ...(options.model === CODEX_DEFAULT_MODEL ? [] : ['--model', options.model]),
    ...(options.schemaPath ? ['--output-schema', options.schemaPath] : []),
    ...(options.imagePaths ?? []).flatMap(file => ['--image', file]),
    '-',
  ];
}

type Done = Extract<CodexStreamEvent, { type: 'done' }>;

/** Run one isolated Codex turn and convert Codex JSONL events to the generator's event protocol. */
export async function runCodex(turn: CodexTurn, opts: {
  model: string; effort: CodexEffort; format?: object; signal?: AbortSignal; onEvent?(e: CodexStreamEvent): void; onThinking?(delta: string): void;
}): Promise<Done> {
  const workdir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-codex-'));
  const schemaPath = opts.format ? path.join(workdir, 'output.schema.json') : undefined;
  if (schemaPath) await writeFile(schemaPath, JSON.stringify(codexOutputSchema(opts.format!)));
  const imagePaths: string[] = [];
  for (const [i, image] of turn.images.entries()) {
    const ext = image.mediaType === 'image/jpeg' ? 'jpg' : image.mediaType.split('/')[1] || 'png';
    const file = path.join(workdir, `reference-${i + 1}.${ext}`);
    await writeFile(file, Buffer.from(image.data, 'base64'));
    imagePaths.push(file);
  }
  const args = codexArgs({ model: opts.model, effort: opts.effort, schemaPath, imagePaths });
  const started = performance.now();

  try {
    return await tracked('codex', new Promise<Done>((resolve, reject) => {
      const child = spawn(codexBin(), args, { cwd: workdir, env: childEnv(), stdio: ['pipe', 'pipe', 'pipe'] });
      let buffer = '', stderr = '', content = '', outputTokens = 0, settled = false, thinking = false;
      const finish = (fn: () => void) => { if (!settled) { settled = true; fn(); } };
      const emitThinking = () => { if (!thinking) { thinking = true; opts.onEvent?.({ type: 'thinking' }); } };
      const done = (): Done => ({ type: 'done', content, outputTokens, totalSeconds: (performance.now() - started) / 1000 });
      const onAbort = () => { child.kill('SIGTERM'); finish(() => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }))); };
      if (opts.signal?.aborted) return onAbort();
      opts.signal?.addEventListener('abort', onAbort, { once: true });

      const handle = (line: string) => {
        let e: { type?: string; message?: string; error?: { message?: string }; item?: { type?: string; text?: string }; usage?: { output_tokens?: number } };
        try { e = JSON.parse(line); } catch { return; }
        if (e.type === 'item.completed' && e.item?.type === 'reasoning' && e.item.text) opts.onThinking?.(`${e.item.text}\n`);
        if (e.type === 'turn.started' || (e.type === 'item.completed' && e.item?.type === 'reasoning')) emitThinking();
        if (e.type === 'item.completed' && ['agent_message', 'assistant_message'].includes(e.item?.type ?? '') && e.item?.text) {
          content = e.item.text;
          opts.onEvent?.({ type: 'text', text: e.item.text });
        }
        if (e.type === 'error' || e.type === 'turn.failed') {
          finish(() => reject(new Error(`Codex CLI: ${e.message || e.error?.message || 'generation failed'}`)));
        }
        if (e.type === 'turn.completed') {
          outputTokens = e.usage?.output_tokens ?? 0;
          const result = done();
          opts.onEvent?.(result);
          finish(() => resolve(result));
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
        ? new Error(`"${codexBin()}" was not found. Install Codex CLI, or set CODEX_BIN to its path.`) : err)));
      child.on('close', code => {
        if (buffer.trim()) handle(buffer.trim());
        opts.signal?.removeEventListener('abort', onAbort);
        if (!settled && code === 0 && content) { const result = done(); opts.onEvent?.(result); finish(() => resolve(result)); }
        else finish(() => reject(new Error(`Codex CLI exited (${code}) without a result. ${stderr.trim().split('\n').slice(-3).join(' ')}`.trim())));
      });
      child.stdin.on('error', () => { /* close reports an early exit */ });
      child.stdin.end(turn.prompt);
    }));
  } finally {
    await rm(workdir, { recursive: true, force: true });
  }
}

/** ChatClient for Node scripts; the browser uses CodexCliClient through the Vite server. */
export class NodeCodexClient implements ChatClient {
  /** `json` false: the replies asked for are code or prose, so Codex is not told to answer in JSON. */
  constructor(private effort: CodexEffort = 'medium', private json = true) {}

  chat(req: ChatRequest): Promise<ChatResult> {
    return observedChat('codex', req, request => this.chatUnobserved(request));
  }

  private async chatUnobserved(req: ChatRequest): Promise<ChatResult> {
    let text = '', thinking = '';
    const done = await runCodex(toCodexTurn(req.messages, this.json), {
      model: req.model, effort: this.effort, format: req.format, signal: req.signal,
      onThinking: delta => { thinking += delta; req.onThinking?.(delta, thinking); },
      onEvent: e => {
        if (e.type === 'thinking') req.onStatus?.('thinking');
        if (e.type === 'text') { if (!text) req.onStatus?.('writing'); text += e.text; req.onToken?.(e.text, text); }
      },
    });
    return { content: done.content || text, evalCount: done.outputTokens, evalSeconds: done.totalSeconds, loadSeconds: 0, totalSeconds: done.totalSeconds };
  }
}
