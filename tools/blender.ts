// Blender as a long-lived headless worker. `blender --background --python tools/blender/bridge.py` keeps
// one .blend alive and answers JSON requests on stdin, so a model can build a body, look at a render, and
// add the arms to the same scene instead of re-running one big script from scratch.
//
// This is the execution core. The MCP server (mcp/blender-server.ts) turns these calls into tools; the
// community blender-mcp addon is a second front end onto the same idea, for a Blender the user has open.
import { createHash } from 'node:crypto';
import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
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

/** The port the community blender-mcp addon listens on inside a running Blender. Read per call, not once. */
export const livePort = () => Number(process.env.BLENDER_MCP_PORT ?? 9876) || 9876;

const reachable = (port: number, timeout = 1200) => new Promise<boolean>(resolve => {
  const socket = net.connect({ host: '127.0.0.1', port });
  const settle = (ok: boolean) => { socket.destroy(); resolve(ok); };
  socket.setTimeout(timeout);
  socket.once('connect', () => settle(true));
  socket.once('timeout', () => settle(false));
  socket.once('error', () => settle(false));
});

const ADDON: BlenderProblem = {
  message: 'Open Blender, enable its MCP add-on (Preferences > Add-ons > "MCP", by Blender Lab), and start its server from the sidebar panel.',
  link: 'https://www.blender.org/lab/mcp-server/',
};

/**
 * One request to the add-on's socket. It is a null-terminated JSON envelope carrying Python to run, and
 * the reply carries whatever that Python printed. Every op below is expressed in those terms.
 */
export function liveExecute(code: string, timeout = 180_000): Promise<{ status: string; message?: string; stdout?: string; stderr?: string }> {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: '127.0.0.1', port: livePort() });
    let buffer = '';
    let settled = false;
    const finish = (fn: () => void) => { if (!settled) { settled = true; socket.destroy(); fn(); } };
    socket.setTimeout(timeout);
    socket.once('connect', () => socket.write(`${JSON.stringify({ type: 'execute', code, strict_json: false })}\0`));
    socket.on('data', chunk => {
      buffer += chunk.toString();
      const end = buffer.indexOf('\0');
      if (end < 0) return;
      try { const reply = JSON.parse(buffer.slice(0, end)); finish(() => resolve(reply)); }
      catch (e) { finish(() => reject(new Error(`Blender's add-on sent something unreadable: ${(e as Error).message}`))); }
    });
    socket.once('timeout', () => finish(() => reject(new Error(`Blender did not answer within ${Math.round(timeout / 1000)} s. It may be busy, or waiting on a dialog.`))));
    socket.once('error', e => finish(() => reject(new Error(
      (e as NodeJS.ErrnoException).code === 'ECONNREFUSED'
        ? `Nothing is listening on 127.0.0.1:${livePort()}. ${ADDON.message}`
        : (e as Error).message))));
  });
}

/**
 * The other transport: a Blender the user has open, running Blender Lab's own MCP add-on. Its socket runs
 * Python, which is all the bridge needs, so both transports end up with exactly the same tools.
 */
export async function liveBlenderStatus(): Promise<BlenderStatus> {
  const port = livePort();
  const bin = `127.0.0.1:${port}`;
  if (!await reachable(port)) {
    return { ready: false, bin, problems: [{ ...ADDON, message: `Nothing is listening on 127.0.0.1:${port}. ${ADDON.message}` }] };
  }
  // Something listening is not the same as something that answers: ask it what Blender it is.
  try {
    const reply = await liveExecute('import bpy; print(bpy.app.version_string)', 8000);
    if (reply.status !== 'ok') {
      return { ready: false, bin, problems: [{ message: `The add-on on port ${port} refused a simple command: ${reply.message ?? 'no reason given'}. It may not be Blender Lab's MCP add-on.`, link: ADDON.link }] };
    }
    return { ready: true, bin, problems: [], version: (reply.stdout ?? '').trim().split(/\s+/)[0] };
  } catch (e) {
    return { ready: false, bin, problems: [{ message: (e as Error).message, link: ADDON.link }] };
  }
}

/**
 * The file the user's open Blender has loaded ("" for an unsaved one), or null when no Blender is listening
 * with the MCP add-on. Quick enough to ask before every shot run and on page load.
 */
export async function liveOpenFile(timeout = 4000): Promise<{ file: string; dirty: boolean } | null> {
  if (!await reachable(livePort(), Math.min(timeout, 1200))) return null;
  try {
    const reply = await liveExecute('import bpy, json\nprint(json.dumps({"file": bpy.data.filepath, "dirty": bpy.data.is_dirty}))', timeout);
    if (reply.status !== 'ok') return null;
    const line = (reply.stdout ?? '').trim().split('\n').at(-1) ?? '';
    return JSON.parse(line) as { file: string; dirty: boolean };
  } catch { return null; }
}

/** Save the open Blender's file, so a render started from disk sees what is on screen there. */
export async function liveSave(timeout = 60_000): Promise<boolean> {
  try {
    const reply = await liveExecute(`import bpy
try:
    bpy.ops.wm.save_mainfile()
except RuntimeError:
    with bpy.context.temp_override(window=bpy.context.window_manager.windows[0]):
        bpy.ops.wm.save_mainfile()
print("saved")`, timeout);
    return reply.status === 'ok';
  } catch { return false; }
}

/** Reload the open Blender's file from disk, after it was replaced there (a version restored). */
export async function liveRevert(timeout = 60_000): Promise<boolean> {
  try {
    const reply = await liveExecute(`import bpy
try:
    bpy.ops.wm.revert_mainfile()
except RuntimeError:
    with bpy.context.temp_override(window=bpy.context.window_manager.windows[0]):
        bpy.ops.wm.revert_mainfile()
print("reverted")`, timeout);
    return reply.status === 'ok';
  } catch { return false; }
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


// ---- the same ops, inside a Blender the user has open ----

/** Marks the one line of a reply that is ours, so Blender's own prints do not get parsed as the result. */
const MARK = '<<<CSMOTION>>>';
const MODULE = 'csmotion_bridge';

const py = (value: unknown) => JSON.stringify(JSON.stringify(value));

/**
 * The live transport. Blender Lab's MCP add-on runs Python and returns what it printed, and plain globals
 * do not survive between calls — but `sys.modules` does. So the bridge is loaded once as a module there
 * and every op is a call into it, which gives a live Blender exactly the tools the headless one has,
 * persistent script namespace included.
 */
export class LiveBlenderSession {
  private loaded: Promise<void> | null = null;
  private closed = false;

  constructor(private opts: SessionOptions = {}) {}

  get running() { return !this.closed; }

  /** Report the Blender on the other end, and put the bridge into it if it is not there yet. */
  async start(): Promise<string> {
    const status = await liveBlenderStatus();
    if (!status.ready) throw new Error(status.problems.map(p => p.message).join(' '));
    await this.load();
    return status.version ?? '';
  }

  private load(): Promise<void> {
    if (this.loaded) return this.loaded;
    const source = readFileSync(BRIDGE, 'utf8');
    // The module outlives this session inside Blender, so an older copy of the bridge would keep answering
    // after an update. It is tagged with a hash of its source and replaced when that no longer matches.
    // Within one version it is loaded once: reloading on every request would throw away the script
    // namespace the model is building up.
    const hash = createHash('sha1').update(source).digest('hex').slice(0, 12);
    const bootstrap = `
import sys, types
__old = sys.modules.get(${JSON.stringify(MODULE)})
if __old is None or getattr(__old, "SOURCE_HASH", None) != ${JSON.stringify(hash)}:
    __csm = types.ModuleType(${JSON.stringify(MODULE)})
    __csm.LIVE = True
    __csm.SOURCE_HASH = ${JSON.stringify(hash)}
    __csm.LIB_DIR = ${JSON.stringify(path.join(path.dirname(BRIDGE), 'csm'))}
    exec(compile(${JSON.stringify(source)}, "csmotion_bridge.py", "exec"), __csm.__dict__)
    sys.modules[${JSON.stringify(MODULE)}] = __csm
print(${JSON.stringify(MARK)} + "loaded")
`;
    this.loaded = liveExecute(bootstrap, 60_000).then(reply => {
      if (reply.status !== 'ok') throw new Error(`The build tools could not be loaded into your Blender: ${reply.message ?? 'no reason given'}`);
    });
    this.loaded.catch(() => { this.loaded = null; });
    return this.loaded;
  }

  async request(op: string, payload: Record<string, unknown> = {}, timeout = this.opts.timeout ?? 180_000): Promise<BlenderReply> {
    if (this.closed) throw new Error('The Blender session is not running.');
    await this.load();
    const call = `
import sys, json
__csm = sys.modules[${JSON.stringify(MODULE)}]
__req = json.loads(${py({ ...payload, op })})
__handler = __csm.OPS.get(${JSON.stringify(op)})
__out = {"ok": False, "error": "Unknown op ${op}"} if __handler is None else __handler(__req)
print(${JSON.stringify(MARK)} + json.dumps(__out))
`;
    const reply = await liveExecute(call, timeout);
    if (reply.status !== 'ok') return { ok: false, error: reply.message ?? 'Blender refused the request.' };
    const line = (reply.stdout ?? '').split('\n').find(l => l.startsWith(MARK));
    if (!line) {
      this.opts.onLog?.(reply.stdout ?? '');
      return { ok: false, error: `Blender ran the request but printed no result.${reply.stderr ? ` ${reply.stderr.slice(-300)}` : ''}` };
    }
    // Anything Blender printed alongside the result is log, not protocol.
    for (const other of (reply.stdout ?? '').split('\n')) if (other && !other.startsWith(MARK)) this.opts.onLog?.(other);
    try { return JSON.parse(line.slice(MARK.length)) as BlenderReply; }
    catch (e) { return { ok: false, error: `Unreadable result from Blender: ${(e as Error).message}` }; }
  }

  close() { this.closed = true; this.loaded = null; }
}

/** Either transport, behind the one interface the MCP server uses. */
export type AnyBlenderSession = Pick<BlenderSession, 'start' | 'request' | 'close' | 'running'>;
