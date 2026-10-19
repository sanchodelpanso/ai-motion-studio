import { spawn, type ChildProcess } from 'node:child_process';
import { claudeBin } from './claude-cli.ts';
import { codexBin } from './codex-cli.ts';
import { geminiBin, geminiEnv } from './gemini-cli.ts';
import { ROOT } from './scene-store.ts';

import { getAppAuthDir } from './cli-binaries.ts';

export type ProviderId = 'claude' | 'codex' | 'gemini';

export interface AuthSessionState {
  id: ProviderId;
  status: 'starting' | 'running' | 'waiting_input' | 'done' | 'error';
  output: string;
  authUrl?: string;
  error?: string;
  startedAt: number;
  exitCode?: number | null;
}

export interface AuthListener {
  onUpdate(state: AuthSessionState): void;
  onChunk(chunk: string): void;
}

// Strip ANSI codes from output so text is readable
const stripAnsi = (str: string) => str.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '').replace(/\r/g, '');

// The URL counts once whitespace follows it, so one split across output chunks is not cut short.
const URL_REGEX = /(https:\/\/[^\s'"\(\)\[\]<>]+)\s/;

// Antigravity's CLI offers a sign-in URL and a code prompt only when stdin is a terminal; on a pipe it just
// says to run `agy` and exits, and with no arguments it opens its full-screen UI, which never draws over a
// pipe. So it runs in print mode under a pseudo-terminal: it prints the URL, reads the pasted code, signs in,
// answers the one-word prompt and exits 0. Python's pty module is the terminal; macOS `script` refuses a
// non-terminal stdin.
const PTY_WRAPPER = 'import pty, sys; sys.exit(pty.spawn(sys.argv[1:]) >> 8)';

class AuthSession {
  private child: ChildProcess | null = null;
  private output = '';
  private authUrl?: string;
  private status: AuthSessionState['status'] = 'starting';
  private error?: string;
  private startedAt = Date.now();
  private exitCode: number | null = null;
  private listeners = new Set<AuthListener>();
  /** A pseudo-terminal echoes typed input itself. */
  private echoes = false;

  constructor(public readonly id: ProviderId) {}

  subscribe(listener: AuthListener) {
    this.listeners.add(listener);
    listener.onUpdate(this.getState());
    return () => { this.listeners.delete(listener); };
  }

  private notify() {
    const s = this.getState();
    for (const l of this.listeners) l.onUpdate(s);
  }

  private notifyChunk(chunk: string) {
    for (const l of this.listeners) l.onChunk(chunk);
  }

  getState(): AuthSessionState {
    return {
      id: this.id,
      status: this.status,
      output: this.output,
      authUrl: this.authUrl,
      error: this.error,
      startedAt: this.startedAt,
      exitCode: this.exitCode,
    };
  }

  start() {
    this.status = 'running';
    let bin = '';
    let args: string[] = [];
    const env: NodeJS.ProcessEnv = { ...process.env, CI: 'false' };

    if (this.id === 'claude') {
      bin = claudeBin();
      args = ['auth', 'login'];
      env.CLAUDE_CONFIG_DIR = getAppAuthDir('claude');
    } else if (this.id === 'codex') {
      bin = codexBin();
      args = ['login'];
      env.CODEX_HOME = getAppAuthDir('codex');
    } else if (this.id === 'gemini') {
      Object.assign(env, geminiEnv());
      const login = [geminiBin(), '-p', 'Reply with OK'];
      if (process.platform === 'win32') {
        [bin, ...args] = login;
      } else {
        // A Mac without the command line tools has only a stub python3 that offers to install them; the app ships one.
        bin = process.env.CS_MOTION_PYTHON || 'python3';
        args = ['-c', PTY_WRAPPER, ...login];
        this.echoes = true;
      }
    }

    try {
      this.child = spawn(bin, args, {
        cwd: ROOT,
        env,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch (e) {
      this.status = 'error';
      this.error = (e as Error).message;
      this.notify();
      return;
    }

    const onData = (data: Buffer | string) => {
      const text = stripAnsi(data.toString('utf8'));
      this.output = (this.output + text).slice(-80000); // keep last 80KB

      // Detect authorization URLs
      const match = URL_REGEX.exec(this.output);
      if (match && !this.authUrl) {
        this.authUrl = match[1];
      }

      // Check if prompt is waiting for input (e.g. auth code)
      if (/paste code|enter code|authorization code|verification code|paste code here/i.test(this.output)) {
        this.status = 'waiting_input';
      }

      this.notifyChunk(text);
      this.notify();
    };

    this.child.stdout?.on('data', onData);
    this.child.stderr?.on('data', onData);

    this.child.on('error', err => {
      this.status = 'error';
      this.error = err.message;
      this.output += `\nError: ${err.message}\n`;
      this.notify();
    });

    this.child.on('close', code => {
      this.exitCode = code;
      if (code === 0) {
        this.status = 'done';
      } else {
        this.status = 'error';
        this.error = `Process exited with code ${code}`;
      }
      this.notify();
    });

    this.notify();
  }

  sendInput(input: string) {
    if (!this.child || !this.child.stdin || this.child.stdin.destroyed) {
      throw new Error('Process is not accepting input.');
    }
    const clean = input.trim();
    if (!this.echoes) this.output += `> ${clean}\n`;
    this.child.stdin.write(`${clean}\n`);
    this.status = 'running';
    this.notify();
  }

  cancel() {
    if (this.child) {
      try {
        this.child.kill('SIGTERM');
        setTimeout(() => {
          try { this.child?.kill('SIGKILL'); } catch { /* ignore */ }
        }, 2000).unref?.();
      } catch { /* ignore */ }
    }
    this.status = 'error';
    this.error = 'Cancelled by user';
    this.notify();
  }
}

const activeSessions = new Map<ProviderId, AuthSession>();

export const getAuthSession = (id: ProviderId) => activeSessions.get(id);

export function startAuthSession(id: ProviderId): AuthSessionState {
  const existing = activeSessions.get(id);
  // A sign-in still under way is joined, not replaced: replacing it starts the CLI again, which opens another
  // browser window and throws away the code the user is about to paste.
  const status = existing?.getState().status;
  if (existing && (status === 'starting' || status === 'running' || status === 'waiting_input')) {
    return existing.getState();
  }
  if (existing) {
    existing.cancel();
    activeSessions.delete(id);
  }
  const session = new AuthSession(id);
  activeSessions.set(id, session);
  session.start();
  return session.getState();
}

export function sendAuthSessionInput(id: ProviderId, input: string): AuthSessionState {
  const session = activeSessions.get(id);
  if (!session) throw new Error(`No active auth session for ${id}`);
  session.sendInput(input);
  return session.getState();
}

export function cancelAuthSession(id: ProviderId): AuthSessionState {
  const session = activeSessions.get(id);
  if (!session) throw new Error(`No active auth session for ${id}`);
  session.cancel();
  return session.getState();
}

export const authSessionManager = {
  getSession: (id: ProviderId) => activeSessions.get(id)?.getState() ?? null,
  startSession: async (id: ProviderId) => {
    if (!['claude', 'codex', 'gemini'].includes(id)) {
      return { id, status: 'error' as const, output: '', error: `Unknown provider ${id}`, startedAt: Date.now() };
    }
    return startAuthSession(id);
  },
  sendInput: async (id: ProviderId, input: string) => sendAuthSessionInput(id, input),
  cancelSession: async (id: ProviderId) => {
    const s = activeSessions.get(id);
    if (!s) return false;
    s.cancel();
    activeSessions.delete(id);
    return true;
  },
};

