import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { claudeBin } from './claude-cli.ts';
import { codexBin } from './codex-cli.ts';
import { geminiBin } from './gemini-cli.ts';
import { ROOT } from './scene-store.ts';

import { getAppAuthDir, isDockerPreferred } from './cli-binaries.ts';

export type ProviderId = 'claude' | 'claude-docker' | 'codex' | 'gemini';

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

const URL_REGEX = /(https:\/\/[^\s'"\(\)\[\]<>]+)/;

class AuthSession {
  private child: ChildProcess | null = null;
  private output = '';
  private authUrl?: string;
  private status: AuthSessionState['status'] = 'starting';
  private error?: string;
  private startedAt = Date.now();
  private exitCode: number | null = null;
  private listeners = new Set<AuthListener>();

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

    if (this.id === 'claude' || this.id === 'claude-docker') {
      bin = claudeBin();
      args = ['auth', 'login'];
      env.CLAUDE_CONFIG_DIR = getAppAuthDir('claude');
    } else if (this.id === 'codex') {
      bin = codexBin();
      args = ['login'];
      env.CODEX_HOME = getAppAuthDir('codex');
    } else if (this.id === 'gemini') {
      bin = geminiBin();
      args = [];
      const geminiDir = getAppAuthDir('gemini');
      env.HOME = geminiDir;
      if (process.platform === 'win32') {
        env.USERPROFILE = geminiDir;
        env.APPDATA = geminiDir;
        env.LOCALAPPDATA = geminiDir;
      }
      env.GEMINI_CLI_HOME = geminiDir;
      env.AGY_CONFIG_DIR = path.join(geminiDir, '.gemini');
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
      const match = URL_REGEX.exec(text);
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
    this.output += `> ${clean}\n`;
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
  if (existing && existing.getState().status === 'running') {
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
    if (!['claude', 'claude-docker', 'codex', 'gemini'].includes(id)) {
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

