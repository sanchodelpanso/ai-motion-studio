// Is each CLI provider usable right now? Installed, signed in, and not out of allowance; and the command that
// fixes it when not. Claude has two accounts (this machine's login, and the Docker container's); the picker
// shows both. Sign-in is interactive (a browser, a code to paste), so "log in" opens a terminal window with the
// right command instead of trying to drive it from here.
import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chmod, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ProviderLimits, ProviderState, ProviderStatus } from '../src/agents/providers.ts';
import { claudeBin, claudeStatus, DOCKER_IMAGE, DOCKER_VOLUME, probeLimits } from './claude-cli.ts';
import { codexBin, codexStatus } from './codex-cli.ts';
import { geminiBin, geminiStatus } from './gemini-cli.ts';
import { limitedNow } from './provider-health.ts';
import { ROOT } from './scene-store.ts';

type Id = ProviderStatus['id'];
const sh = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

/** The command that signs a provider in (or, for Docker, sets everything up and signs in). */
export const loginCommand = (id: Id): string => ({
  claude: `${sh(claudeBin())} auth login`,
  'claude-docker': `cd ${sh(ROOT)} && npm run claude:docker`,
  codex: `${sh(codexBin())} login`,
  gemini: `command -v ${sh(geminiBin())} >/dev/null || npm i -g @google/gemini-cli; echo 'Choose "Login with Google", finish in the browser, then type /quit.'; ${sh(geminiBin())}`,
})[id];

function run(bin: string, args: string[], timeout = 15_000) {
  return new Promise<{ code: number; stdout: string; stderr: string; missing: boolean }>(resolve => {
    execFile(bin, args, { timeout, maxBuffer: 4 * 1024 * 1024, env: { ...process.env, CLAUDECODE: undefined } as NodeJS.ProcessEnv }, (error, stdout, stderr) => {
      const code = error ? (typeof (error as { code?: unknown }).code === 'number' ? (error as unknown as { code: number }).code : 1) : 0;
      resolve({ code, stdout, stderr, missing: (error as NodeJS.ErrnoException | null)?.code === 'ENOENT' });
    });
  });
}

const authOf = (stdout: string): { loggedIn: boolean; account?: string } => {
  try { const j = JSON.parse(stdout) as { loggedIn?: boolean; email?: string }; return { loggedIn: !!j.loggedIn, ...(j.email && { account: j.email }) }; }
  catch { return { loggedIn: false }; }
};

// Probing a limit costs a one-word request, so a reading is kept for a while and refreshed by real runs' errors.
const limitCache = new Map<string, { at: number; value: ProviderLimits | null }>();
async function limitsFor(id: 'claude' | 'claude-docker', fresh: boolean): Promise<ProviderLimits | null> {
  const hit = limitCache.get(id);
  if (hit && !fresh && Date.now() - hit.at < 5 * 60_000) return hit.value;
  const value = await probeLimits(id === 'claude-docker');
  limitCache.set(id, { at: Date.now(), value });
  return value;
}
const exhausted = (l: ProviderLimits | null) => !!l && (l.status === 'rejected' || l.session >= 1 || l.week >= 1);
const resetText = (l: ProviderLimits) => {
  const at = (l.session >= 1 ? l.sessionResets : l.weekResets) * (l.sessionResets < 1e12 ? 1000 : 1);
  return at ? ` Resets ${new Date(at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}.` : '';
};

async function claudeProvider(id: 'claude' | 'claude-docker', fresh: boolean): Promise<ProviderStatus> {
  const base = { id, command: loginCommand(id), canOpenTerminal: process.platform === 'darwin' };
  const docker = id === 'claude-docker';
  let version: string | undefined;
  if (docker) {
    const info = await run('docker', ['info', '--format', '{{.ServerVersion}}'], 10_000);
    if (info.missing) return { ...base, state: 'missing', detail: 'Docker is not installed.' };
    if (info.code !== 0) return { ...base, state: 'down', detail: 'Docker is not running. Start Docker Desktop, or press Set up.' };
    if ((await run('docker', ['image', 'inspect', DOCKER_IMAGE()], 10_000)).code !== 0) return { ...base, state: 'missing', detail: 'The container image is not built yet. Press Set up.' };
    const v = await run('docker', ['run', '--rm', '-v', `${DOCKER_VOLUME()}:/home/node/.claude`, DOCKER_IMAGE(), '--version'], 60_000);
    version = v.stdout.trim().split(/\s+/)[0] || undefined;
  } else {
    const s = await claudeStatus();
    if (!s.available) return { ...base, state: 'missing', detail: s.error };
    version = s.version;
  }
  const auth = docker
    ? await run('docker', ['run', '--rm', '-v', `${DOCKER_VOLUME()}:/home/node/.claude`, DOCKER_IMAGE(), 'auth', 'status'], 60_000)
    : await run(claudeBin(), ['auth', 'status']);
  const who = authOf(auth.stdout);
  if (!who.loggedIn) return { ...base, state: 'login', ...(version && { version }), detail: docker ? 'The container account is not signed in. Press Sign in.' : 'Claude Code is not signed in on this machine. Press Sign in.' };
  const seen = limitedNow(id);
  const limits = await limitsFor(id, fresh);
  const out = (state: ProviderState, detail?: string): ProviderStatus => ({ ...base, state, ...(version && { version }), ...(who.account && { account: who.account }), ...(limits && { limits }), ...(detail && { detail }) });
  if (exhausted(limits)) return out('limited', `Out of ${limits!.session >= 1 ? '5-hour' : 'weekly'} allowance.${resetText(limits!)}`);
  if (seen) return out('limited', seen.message);
  return out('ready');
}

async function codexProvider(): Promise<ProviderStatus> {
  const base = { id: 'codex' as const, command: loginCommand('codex'), canOpenTerminal: process.platform === 'darwin' };
  const s = await codexStatus();
  if (!s.available) {
    if (s.version) return { ...base, state: 'login', version: s.version, detail: 'Codex is not signed in. Press Sign in.' };
    return { ...base, state: 'missing', detail: s.error };
  }
  const seen = limitedNow('codex');
  const account = s.login?.replace(/^Logged in (using|with)\s+/i, '');
  return { ...base, state: seen ? 'limited' : 'ready', ...(s.version && { version: s.version }), ...(account && { account }), ...(seen && { detail: seen.message }) };
}

/** Gemini has no `status` command; a sign-in is a credentials file (or an API key / Vertex variable). */
export function geminiSignedIn(env = process.env, home = os.homedir()) {
  return !!(env.GEMINI_API_KEY || env.GOOGLE_API_KEY || env.GOOGLE_GENAI_USE_VERTEXAI || env.GOOGLE_GENAI_USE_GCA
    || existsSync(path.join(home, '.gemini', 'oauth_creds.json')));
}
async function geminiProvider(): Promise<ProviderStatus> {
  const base = { id: 'gemini' as const, command: loginCommand('gemini'), canOpenTerminal: process.platform === 'darwin' };
  const s = await geminiStatus();
  if (!s.available) return { ...base, state: 'missing', detail: 'Gemini CLI is not installed. Press Set up to install it and sign in.' };
  if (!geminiSignedIn()) return { ...base, state: 'login', ...(s.version && { version: s.version }), detail: 'Gemini CLI is not signed in. Press Sign in.' };
  const seen = limitedNow('gemini');
  return { ...base, state: seen ? 'limited' : 'ready', ...(s.version && { version: s.version }), ...(seen && { detail: seen.message }) };
}

const cache = new Map<Id, { at: number; value: ProviderStatus }>();
const pending = new Map<Id, Promise<ProviderStatus>>();
const probes: Record<Id, (fresh: boolean) => Promise<ProviderStatus>> = {
  codex: () => codexProvider(), gemini: () => geminiProvider(),
  claude: fresh => claudeProvider('claude', fresh), 'claude-docker': fresh => claudeProvider('claude-docker', fresh),
};

/** One provider's status. Readings are reused for a few seconds, and a check already running is shared. */
export function providerStatus(id: Id, fresh = false): Promise<ProviderStatus> {
  const hit = cache.get(id);
  if (hit && !fresh && Date.now() - hit.at < 8_000) return Promise.resolve(hit.value);
  let p = pending.get(id);
  if (!p) {
    p = probes[id](fresh).catch(e => ({ id, state: 'down' as const, detail: (e as Error).message, command: loginCommand(id) }))
      .then(value => { cache.set(id, { at: Date.now(), value }); return value; })
      .finally(() => { pending.delete(id); });
    pending.set(id, p);
  }
  return p;
}

/** All CLI providers, in the order the picker lists them. */
export const PROVIDER_IDS: readonly Id[] = ['codex', 'gemini', 'claude', 'claude-docker'];
export const providerStatuses = (fresh = false) => Promise.all(PROVIDER_IDS.map(id => providerStatus(id, fresh)));

/** Open a terminal window running the provider's sign-in. Returns the command either way, for the UI to show. */
export async function openLogin(id: Id): Promise<{ ok: boolean; command: string; opened: boolean; error?: string }> {
  const command = loginCommand(id);
  cache.delete(id); limitCache.delete(id);
  if (process.platform !== 'darwin') return { ok: true, command, opened: false };
  try {
    const file = path.join(os.tmpdir(), `cs-motion-login-${id}-${Date.now()}.command`);
    await writeFile(file, `#!/bin/bash\nclear\necho "CS Motion: signing in to ${id}"\necho\n${command}\nstatus=$?\necho\nif [ $status -eq 0 ]; then echo "Done. Go back to the app; it will pick this up."; else echo "That did not finish (exit $status). Close this window and try again."; fi\necho "Press any key to close."\nread -n 1\n`);
    await chmod(file, 0o755);
    spawn('open', ['-a', 'Terminal', file], { detached: true, stdio: 'ignore' }).unref();
    return { ok: true, command, opened: true };
  } catch (e) {
    return { ok: false, command, opened: false, error: (e as Error).message };
  }
}
