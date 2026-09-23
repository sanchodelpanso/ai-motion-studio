// Blender as a long-lived headless worker. `blender --background --python tools/blender/bridge.py` keeps
// one .blend alive and answers JSON requests on stdin, so a model can build a body, look at a render, and
// add the arms to the same scene instead of re-running one big script from scratch.
//
// This is the execution core. The MCP server (mcp/blender-server.ts) turns these calls into tools; the
// community blender-mcp addon is a second front end onto the same idea, for a Blender the user has open.
import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { ROOT } from './scene-store.ts';

export const BRIDGE = path.join(ROOT, 'tools', 'blender', 'bridge.py');

/** Where Blender usually is on this platform, before falling back to whatever is on PATH. */
const CANDIDATES = [
  '/Applications/Blender.app/Contents/MacOS/Blender',
  '/opt/homebrew/bin/blender',
  '/usr/local/bin/blender',
  '/usr/bin/blender',
];

export function blenderBin() {
  if (process.env.BLENDER_BIN) return process.env.BLENDER_BIN;
  return CANDIDATES.find(p => existsSync(p)) ?? 'blender';
}

export interface BlenderProblem { message: string; fix?: string; link?: string }
export interface BlenderStatus { ready: boolean; bin: string; version?: string; problems: BlenderProblem[] }

/** The oldest Blender whose glTF exporter bakes actions the way the `play` verb expects. */
const MIN_VERSION = [4, 0];

const INSTALL: BlenderProblem = {
  message: 'Blender is not installed. The headless builder runs it in the background; no window is opened.',
  fix: 'brew install --cask blender',
  link: 'https://www.blender.org/download/',
};

export function blenderVersion(): Promise<{ version?: string; error?: string }> {
  return new Promise(resolve => {
    execFile(blenderBin(), ['--version'], { timeout: 20_000 }, (error, stdout, stderr) => {
      if (error) {
        const missing = (error as NodeJS.ErrnoException).code === 'ENOENT';
        resolve({ error: missing ? 'not-found' : (stderr || error.message).trim() });
      } else resolve({ version: /Blender\s+([\d.]+)/.exec(stdout)?.[1] ?? stdout.trim().split('\n')[0] });
    });
  });
}

export async function blenderStatus(): Promise<BlenderStatus> {
  const bin = blenderBin();
  const problems: BlenderProblem[] = [];
  if (!existsSync(BRIDGE)) problems.push({ message: `The Blender bridge script is missing (${BRIDGE}).` });
  const { version, error } = await blenderVersion();
  if (error === 'not-found') problems.push({ ...INSTALL, message: `${INSTALL.message} "${bin}" was not found; set BLENDER_BIN if it is somewhere else.` });
  else if (error) problems.push({ message: `Blender could not be started: ${error}`, fix: 'brew install --cask blender' });
  else if (version) {
    const parts = version.split('.').map(Number);
    if (parts[0] < MIN_VERSION[0]) {
      problems.push({ message: `Blender ${version} is too old; ${MIN_VERSION.join('.')} or newer bakes animation into glTF correctly.`, fix: 'brew upgrade --cask blender' });
    }
  }
  return { ready: !problems.length, bin, ...(version && { version }), problems };
}

/** The port the community blender-mcp addon listens on inside a running Blender. */
export const LIVE_PORT = Number(process.env.BLENDER_MCP_PORT ?? 9876);

const reachable = (port: number, timeout = 1200) => new Promise<boolean>(resolve => {
  const socket = net.connect({ host: '127.0.0.1', port });
  const settle = (ok: boolean) => { socket.destroy(); resolve(ok); };
  socket.setTimeout(timeout);
  socket.once('connect', () => settle(true));
  socket.once('timeout', () => settle(false));
  socket.once('error', () => settle(false));
});

/**
 * The other transport: a Blender the user has open, with the community blender-mcp addon connected. It
 * sees the real viewport and brings asset libraries with it, but it cannot be started for them.
 */
export async function liveBlenderStatus(): Promise<BlenderStatus> {
  const bin = process.env.BLENDER_MCP_BIN || 'uvx';
  const problems: BlenderProblem[] = [];
  const runner = await new Promise<boolean>(resolve => execFile(bin, ['--version'], { timeout: 15_000 }, e => resolve(!e)));
  if (!runner) {
    problems.push({
      message: `"${bin}" was not found; it runs the community blender-mcp server.`,
      fix: 'brew install uv', link: 'https://github.com/ahujasid/blender-mcp',
    });
  }
  if (!await reachable(LIVE_PORT)) {
    problems.push({
      message: `Nothing is listening on 127.0.0.1:${LIVE_PORT}. Open Blender, install the blender-mcp addon, then press "Connect to MCP server" in its sidebar panel (View3D > Sidebar > BlenderMCP).`,
      link: 'https://github.com/ahujasid/blender-mcp#installation',
    });
  }
  return { ready: !problems.length, bin, problems };
}

const SENTINEL = '##CSMOTION##';

export interface BlenderReply { ok: boolean; error?: string; [key: string]: unknown }

interface Pending {
  resolve(value: BlenderReply): void;
  reject(error: Error): void;
  timer: NodeJS.Timeout;
}

export interface SessionOptions {
  /** Longest a single request may take. A render or an export is the slow one. */
  timeout?: number;
  /** Blender's own stdout, minus the protocol lines: useful when a build goes wrong. */
  onLog?(line: string): void;
}

/**
 * One headless Blender, held open. Requests are answered in order; a reply that never arrives (a script
 * that hangs, a crash mid-render) rejects on its timeout rather than stalling the whole session.
 */
export class BlenderSession {
  private child: ChildProcessWithoutNullStreams | null = null;
  private pending = new Map<number, Pending>();
  private buffer = '';
  private nextId = 1;
  private started: Promise<string> | null = null;
  private closed = false;
  /** Blender's last words, for the error message when it dies without replying. */
  private tail: string[] = [];

  constructor(private opts: SessionOptions = {}) {}

  get running() { return !!this.child && !this.closed; }

  /** Start Blender and settle once the bridge reports itself ready. Repeated calls share one start. */
  start(): Promise<string> {
    if (this.started) return this.started;
    this.started = new Promise<string>((resolve, reject) => {
      if (!existsSync(BRIDGE)) return reject(new Error(`The Blender bridge script is missing (${BRIDGE}).`));
      const child = spawn(blenderBin(), ['--background', '--factory-startup', '--python', BRIDGE], {
        cwd: ROOT, stdio: ['pipe', 'pipe', 'pipe'],
      });
      this.child = child;
      const ready = setTimeout(() => reject(new Error('Blender did not start within 90 s.')), 90_000);
      const onReady = (reply: BlenderReply) => {
        if (!reply.ready) return;
        clearTimeout(ready);
        resolve(String(reply.blender ?? ''));
      };
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (chunk: string) => this.read(chunk, onReady));
      child.stderr.setEncoding('utf8');
      child.stderr.on('data', (chunk: string) => { for (const line of chunk.split('\n')) this.log(line); });
      child.on('error', err => {
        clearTimeout(ready);
        reject((err as NodeJS.ErrnoException).code === 'ENOENT'
          ? new Error(`"${blenderBin()}" was not found. Install Blender, or set BLENDER_BIN to its path.`)
          : err);
      });
      child.on('close', code => {
        clearTimeout(ready);
        this.closed = true;
        const why = `Blender exited (${code}). ${this.tail.slice(-4).join(' ')}`.trim();
        reject(new Error(why));
        for (const [, p] of this.pending) { clearTimeout(p.timer); p.reject(new Error(why)); }
        this.pending.clear();
      });
    });
    return this.started;
  }

  private log(line: string) {
    const text = line.trimEnd();
    if (!text) return;
    this.tail = [...this.tail, text].slice(-20);
    this.opts.onLog?.(text);
  }

  private read(chunk: string, onReady?: (r: BlenderReply) => void) {
    this.buffer += chunk;
    let nl: number;
    while ((nl = this.buffer.indexOf('\n')) >= 0) {
      const line = this.buffer.slice(0, nl);
      this.buffer = this.buffer.slice(nl + 1);
      const at = line.indexOf(SENTINEL);
      if (at < 0) { this.log(line); continue; }
      let reply: BlenderReply;
      try { reply = JSON.parse(line.slice(at + SENTINEL.length)); } catch { this.log(line); continue; }
      if (reply.ready) { onReady?.(reply); continue; }
      const waiting = this.pending.get(Number(reply.id));
      if (!waiting) continue;
      this.pending.delete(Number(reply.id));
      clearTimeout(waiting.timer);
      waiting.resolve(reply);
    }
  }

  /** Send one request. Resolves with the bridge's reply, including its own `ok: false` failures. */
  async request(op: string, payload: Record<string, unknown> = {}, timeout = this.opts.timeout ?? 180_000): Promise<BlenderReply> {
    await this.start();
    if (!this.child || this.closed) throw new Error('The Blender session is not running.');
    const id = this.nextId++;
    return new Promise<BlenderReply>((resolve, reject) => {
      this.pending.set(id, {
        resolve, reject,
        timer: setTimeout(() => {
          this.pending.delete(id);
          reject(new Error(`Blender did not answer "${op}" within ${Math.round(timeout / 1000)} s. A script may be looping; the session has been restarted.`));
          this.close();
        }, timeout),
      });
      this.child!.stdin.write(`${JSON.stringify({ id, op, ...payload })}\n`);
    });
  }

  close() {
    this.closed = true;
    this.child?.stdin.end();
    this.child?.kill('SIGTERM');
    this.child = null;
    this.started = null;
  }
}
