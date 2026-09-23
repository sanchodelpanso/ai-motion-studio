// Claude Code and Codex driving an MCP server. This is the opposite mode from claude-cli.ts and
// codex-cli.ts, which run the same binaries deliberately toolless as plain text generators: here the CLI
// holds its own agentic loop and we only supply the server, the instructions and a tool allow-list.
//
// Isolation is kept where it still can be: no user or project config, no skills, no saved session, no
// built-in file or shell tools, and --strict-mcp-config so the only server reachable is the one below.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { CLAUDE_EFFORTS, type ClaudeEffort } from '../src/generator/claude.ts';
import { CODEX_DEFAULT_MODEL, CODEX_EFFORTS, type CodexEffort } from '../src/generator/codex.ts';
import { claudeBin } from './claude-cli.ts';
import { codexBin } from './codex-cli.ts';
import type { AgentEvent } from './mcp-agent.ts';
import { ROOT } from './scene-store.ts';

const MODEL = /^[A-Za-z0-9][\w.:[\]-]{0,79}$/;
/** Per-run spending cap handed to the Claude CLI. A build is many turns, so it is higher than a generation. */
const MAX_BUDGET_USD = '5';

export const TSX_BIN = path.join(ROOT, 'node_modules', '.bin', 'tsx');

/** An MCP server to hand the CLI, addressed absolutely so it can run from an empty directory. */
export interface McpServerSpec { name: string; command: string; args: string[]; tools: string[] }

/** This project's own server: a headless Blender it starts and owns. */
export const BLENDER_MCP: McpServerSpec = {
  name: 'blender',
  command: TSX_BIN,
  args: [path.join(ROOT, 'mcp', 'blender-server.ts')],
  tools: ['blender_reference', 'blender_reset', 'blender_script', 'blender_scene', 'blender_render', 'blender_export'],
};

/**
 * The community server (github.com/ahujasid/blender-mcp), which drives a Blender the user has open, with
 * its addon connected. It sees the real viewport and brings Poly Haven and Sketchfab assets with it; in
 * exchange it needs a window open and cannot run unattended.
 */
export const LIVE_BLENDER_MCP: McpServerSpec = {
  name: 'blender',
  command: process.env.BLENDER_MCP_BIN || 'uvx',
  args: (process.env.BLENDER_MCP_ARGS || 'blender-mcp').split(' ').filter(Boolean),
  tools: [
    'get_scene_info', 'get_object_info', 'get_viewport_screenshot', 'execute_blender_code',
    'get_polyhaven_categories', 'search_polyhaven_assets', 'download_polyhaven_asset', 'set_texture',
    'get_polyhaven_status', 'get_hyper3d_status', 'get_sketchfab_status', 'search_sketchfab_models',
    'download_sketchfab_model', 'generate_hyper3d_model_via_text', 'generate_hyper3d_model_via_images',
    'poll_rodin_job_status', 'import_generated_asset',
  ],
};

const mcpConfig = (server: McpServerSpec) => ({ mcpServers: { [server.name]: { command: server.command, args: server.args } } });

export interface CliAgentOptions {
  system: string;
  prompt: string;
  model: string;
  effort: string;
  server: McpServerSpec;
  signal?: AbortSignal;
  onEvent?(e: AgentEvent): void;
}

export interface CliAgentResult {
  text: string;
  reason: 'answered' | 'stopped';
  calls: { name: string; ok: boolean }[];
  cost?: number;
  seconds: number;
}

/** Drop the `mcp__<server>__` prefix the CLIs put on a tool, so the event log reads like the Ollama one. */
const bare = (name: string) => name.replace(/^mcp__[^_]+(?:_[^_]+)*?__/, '').replace(/^blender__/, '');

interface Spawned {
  args: string[];
  stdin: string;
  handle(line: string): void;
}

/** Shared child-process plumbing: line-split stdout, forward aborts, fail with the CLI's last words. */
function drive(bin: string, cwd: string, o: CliAgentOptions, started: number, build: (finish: (fn: () => void) => void, resolve: (r: CliAgentResult) => void, reject: (e: Error) => void) => Spawned) {
  return new Promise<CliAgentResult>((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => { if (!settled) { settled = true; fn(); } };
    const plan = build(finish, resolve, reject);
    const child = spawn(bin, plan.args, { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    let buffer = '', stderr = '';
    const onAbort = () => { child.kill('SIGTERM'); finish(() => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }))); };
    if (o.signal?.aborted) return onAbort();
    o.signal?.addEventListener('abort', onAbort, { once: true });
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      buffer += chunk;
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) { const line = buffer.slice(0, nl).trim(); buffer = buffer.slice(nl + 1); if (line) plan.handle(line); }
    });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => { stderr = (stderr + chunk).slice(-4000); });
    child.on('error', err => finish(() => reject((err as NodeJS.ErrnoException).code === 'ENOENT'
      ? new Error(`"${bin}" was not found.`) : err)));
    child.on('close', code => {
      if (buffer.trim()) plan.handle(buffer.trim());
      o.signal?.removeEventListener('abort', onAbort);
      finish(() => reject(new Error(`${path.basename(bin)} exited (${code}) without a result. ${stderr.trim().split('\n').slice(-3).join(' ')}`.trim())));
    });
    child.stdin.on('error', () => { /* an early exit is reported on close */ });
    child.stdin.end(plan.stdin);
  });
}

/** Claude Code, with one MCP server and nothing else. */
export async function runClaudeAgent(o: CliAgentOptions): Promise<CliAgentResult> {
  if (!MODEL.test(o.model)) throw new Error(`Invalid Claude model "${o.model}".`);
  const effort = (CLAUDE_EFFORTS as readonly string[]).includes(o.effort) ? o.effort as ClaudeEffort : 'medium';
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-agent-'));
  const config = path.join(dir, 'mcp.json');
  await writeFile(config, JSON.stringify(mcpConfig(o.server)));
  const allowed = o.server.tools.map(t => `mcp__${o.server.name}__${t}`);
  const started = performance.now();
  const calls: CliAgentResult['calls'] = [];
  const pending = new Map<string, string>();
  let text = '';

  try {
    return await drive(claudeBin(), dir, o, started, (finish, resolve, reject) => ({
      args: [
        '-p', '--output-format', 'stream-json', '--verbose',
        '--model', o.model, '--effort', effort,
        '--system-prompt', o.system,
        '--mcp-config', config, '--strict-mcp-config',
        '--tools', '', '--allowedTools', ...allowed,
        '--disable-slash-commands', '--no-session-persistence', '--max-budget-usd', MAX_BUDGET_USD,
      ],
      stdin: o.prompt,
      handle(line) {
        let e: {
          type?: string; subtype?: string; is_error?: boolean; result?: string; total_cost_usd?: number;
          message?: { content?: { type?: string; text?: string; name?: string; id?: string; input?: Record<string, unknown>; tool_use_id?: string; is_error?: boolean; content?: unknown }[] };
        };
        try { e = JSON.parse(line); } catch { return; }
        for (const block of e.message?.content ?? []) {
          if (block.type === 'text' && block.text?.trim()) { text = block.text.trim(); o.onEvent?.({ type: 'text', text }); }
          if (block.type === 'tool_use' && block.name) {
            const name = bare(block.name);
            pending.set(block.id ?? '', name);
            o.onEvent?.({ type: 'tool', name, arguments: block.input ?? {} });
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
            o.onEvent?.({ type: 'result', name, ok: !block.is_error, summary: headline?.slice(0, 160) ?? '', detail: rest.join('\n').slice(0, 700), images });
          }
        }
        if (e.type === 'result') {
          if (e.is_error || e.subtype !== 'success') return finish(() => reject(new Error(`Claude CLI: ${e.result || e.subtype || 'error'}`)));
          const answer = (e.result ?? text).trim();
          o.onEvent?.({ type: 'done', reason: 'answered', text: answer });
          finish(() => resolve({ text: answer, reason: 'answered', calls, cost: e.total_cost_usd, seconds: (performance.now() - started) / 1000 }));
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
    return await drive(codexBin(), dir, o, started, (finish, resolve, reject) => ({
      args: [
        'exec', '--json', '--ephemeral', '--skip-git-repo-check', '--ignore-user-config', '--ignore-rules',
        '--sandbox', 'read-only', '--color', 'never',
        '-c', `model_reasoning_effort="${effort}"`,
        '-c', 'approval_policy="never"',
        '-c', `mcp_servers.${o.server.name}.command=${JSON.stringify(o.server.command)}`,
        '-c', `mcp_servers.${o.server.name}.args=${JSON.stringify(o.server.args)}`,
        ...(o.model === CODEX_DEFAULT_MODEL ? [] : ['--model', o.model]),
        '-',
      ],
      stdin: `${o.system}\n\n---\n\n${o.prompt}`,
      handle(line) {
        let e: {
          type?: string; message?: string; error?: { message?: string };
          item?: { type?: string; text?: string; tool?: string; server?: string; arguments?: unknown; status?: string; error?: unknown;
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
            const [headline, ...rest] = body.split('\n');
            calls.push({ name, ok });
            o.onEvent?.({ type: 'result', name, ok, summary: headline?.slice(0, 160) ?? '', detail: rest.join('\n').slice(0, 700), images: parts.filter(c => c.type === 'image').length });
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
          o.onEvent?.({ type: 'done', reason: 'answered', text });
          finish(() => resolve({ text, reason: 'answered', calls, seconds: (performance.now() - started) / 1000 }));
        }
      },
    }));
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

function safeJson(s: string): Record<string, unknown> {
  try { return JSON.parse(s) as Record<string, unknown>; } catch { return {}; }
}
