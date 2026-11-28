// Is each CLI provider usable right now? Installed, signed in, and not out of allowance; and the command that
// fixes it when not. All providers are isolated to the app profile directory. Sign-in is interactive,
// supported via in-app OAuth modal or terminal fallback.
import { execFile, execFileSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chmod, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ProviderLimits, ProviderState, ProviderStatus } from '../src/agents/providers.ts';
import { claudeBin, claudeStatus, probeLimits } from './claude-cli.ts';
import { codexBin, codexStatus } from './codex-cli.ts';
import { geminiBin, geminiStatus } from './gemini-cli.ts';
import { limitedNow } from './provider-health.ts';
import { ROOT } from './paths.ts';
import { getAppAuthDir } from './cli-binaries.ts';

type Id = ProviderStatus['id'];
const sh = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

/** The command that signs a provider in. */
export const loginCommand = (id: Id): string => ({
  claude: `CLAUDE_CONFIG_DIR=${sh(getAppAuthDir('claude'))} ${sh(claudeBin())} auth login`,
  codex: `CODEX_HOME=${sh(getAppAuthDir('codex'))} ${sh(codexBin())} login`,
  gemini: `command -v ${sh(geminiBin())} >/dev/null || curl -fsSL https://antigravity.google/cli/install.sh | bash; echo 'Choose "Login with Google", finish in the browser, then type /quit.'; HOME=${sh(getAppAuthDir('gemini'))} ${sh(geminiBin())}`,
})[id];

function run(bin: string, args: string[], timeout = 15_000, extraEnv: Record<string, string> = {}) {
  return new Promise<{ code: number; stdout: string; stderr: string; missing: boolean }>(resolve => {
    execFile(bin, args, { timeout, maxBuffer: 4 * 1024 * 1024, env: { ...process.env, CLAUDECODE: undefined, ...extraEnv } as NodeJS.ProcessEnv }, (error, stdout, stderr) => {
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
async function limitsFor(fresh: boolean): Promise<ProviderLimits | null> {
  const hit = limitCache.get('claude');
  if (hit && !fresh && Date.now() - hit.at < 5 * 60_000) return hit.value;
  const value = await probeLimits();
  limitCache.set('claude', { at: Date.now(), value });
  return value;
}
const exhausted = (l: ProviderLimits | null) => !!l && (l.status === 'rejected' || l.session >= 1 || l.week >= 1);
const resetText = (l: ProviderLimits) => {
  const at = (l.session >= 1 ? l.sessionResets : l.weekResets) * (l.sessionResets < 1e12 ? 1000 : 1);
  return at ? ` Resets ${new Date(at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}.` : '';
};

async function claudeProvider(fresh: boolean): Promise<ProviderStatus> {
  const base = { id: 'claude' as const, command: loginCommand('claude'), canOpenTerminal: process.platform === 'darwin' };
  const s = await claudeStatus();
  if (!s.available) return { ...base, state: 'missing', detail: s.error };
  const version = s.version;
  const auth = await run(claudeBin(), ['auth', 'status'], 15_000, { CLAUDE_CONFIG_DIR: getAppAuthDir('claude') });
  const who = authOf(auth.stdout);
  if (!who.loggedIn) return { ...base, state: 'login', ...(version && { version }), detail: 'Claude is not signed in. Press Sign in.' };
  const seen = limitedNow('claude');
  const limits = await limitsFor(fresh);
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

/** Antigravity CLI 1.5+ on macOS keeps its token in the keychain (service "gemini", account "antigravity"), in the
 *  auth directory's own keychain that geminiEnv() makes, and no longer writes the token file. Only the item's
 *  presence is read, never the secret. */
function geminiKeychainToken(home: string) {
  if (process.platform !== 'darwin') return false;
  const keychain = path.join(home, 'Library', 'Keychains', 'login.keychain-db');
  if (!existsSync(keychain)) return false;
  try {
    execFileSync('/usr/bin/security', ['find-generic-password', '-s', 'gemini', '-a', 'antigravity', keychain],
      { env: { ...process.env, HOME: home }, stdio: 'ignore', timeout: 5_000 });
    return true;
  } catch { return false; }
}

/** Gemini / Antigravity CLI sign-in: credentials in the app auth directory (keychain or file) or API key / Vertex
 *  variable. Older Antigravity CLIs kept the token in .gemini/antigravity-cli; the Gemini CLI used the other two files. */
export function geminiSignedIn(env = process.env, home = getAppAuthDir('gemini')) {
  return !!(env.GEMINI_API_KEY || env.GOOGLE_API_KEY || env.GOOGLE_GENAI_USE_VERTEXAI || env.GOOGLE_GENAI_USE_GCA
    || existsSync(path.join(home, '.gemini', 'antigravity-cli', 'antigravity-oauth-token'))
    || existsSync(path.join(home, '.gemini', 'oauth_creds.json'))
    || existsSync(path.join(home, '.gemini', 'google_accounts.json'))
    || geminiKeychainToken(home));
}
async function geminiProvider(): Promise<ProviderStatus> {
  const base = { id: 'gemini' as const, command: loginCommand('gemini'), canOpenTerminal: process.platform === 'darwin' };
  const s = await geminiStatus();
  if (!s.available) return { ...base, state: 'missing', detail: 'Antigravity CLI is not installed. Press Set up to install it and sign in.' };
  if (!geminiSignedIn()) return { ...base, state: 'login', ...(s.version && { version: s.version }), detail: 'Antigravity CLI is not signed in. Press Sign in.' };
  const seen = limitedNow('gemini');
  return { ...base, state: seen ? 'limited' : 'ready', ...(s.version && { version: s.version }), ...(seen && { detail: seen.message }) };
}

const cache = new Map<Id, { at: number; value: ProviderStatus }>();
const pending = new Map<Id, Promise<ProviderStatus>>();
const probes: Record<Id, (fresh: boolean) => Promise<ProviderStatus>> = {
  codex: () => codexProvider(), gemini: () => geminiProvider(),
  claude: fresh => claudeProvider(fresh),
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
export const PROVIDER_IDS: readonly Id[] = ['codex', 'gemini', 'claude'];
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
