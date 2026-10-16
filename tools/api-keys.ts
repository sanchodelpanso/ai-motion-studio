// API keys entered in Settings. They live beside the CLI sign-ins in the app's own data directory, never in the
// repository, and never go back to the browser: the page only learns whether a key is set and its last four characters.
// An environment variable, when set, wins over the saved key.
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { getAppAuthDir } from './cli-binaries.ts';

export const KEY_IDS = ['elevenlabs', 'gemini'] as const;
export type KeyId = typeof KEY_IDS[number];
// Gemini's key draws stills only; the Gemini CLI keeps its own sign-in (a saved key is never put in its environment).
const ENV: Record<KeyId, string> = { elevenlabs: 'ELEVENLABS_API_KEY', gemini: 'GEMINI_API_KEY' };

export interface KeyStatus { id: KeyId; set: boolean; source?: 'env' | 'settings'; env: string; last4?: string }

const file = (id: KeyId) => path.join(getAppAuthDir('keys'), `${id}.key`);

function saved(id: KeyId): string | undefined {
  try { return existsSync(file(id)) ? readFileSync(file(id), 'utf8').trim() || undefined : undefined; } catch { return undefined; }
}

/** The key to call the service with, or undefined when none is set. */
export const apiKey = (id: KeyId): string | undefined => process.env[ENV[id]]?.trim() || saved(id);

export function keyStatus(id: KeyId): KeyStatus {
  const env = process.env[ENV[id]]?.trim(), key = env || saved(id);
  return { id, set: !!key, env: ENV[id], ...(key && { source: env ? 'env' : 'settings', last4: key.slice(-4) }) };
}

/** Saves the key (owner-only file), or forgets it when empty. */
export function saveApiKey(id: KeyId, key: string): KeyStatus {
  const value = key.trim();
  // ElevenLabs lists each key by an ID too; only the secret, shown once when the key is made, starts with sk_.
  if (value && id === 'elevenlabs' && !value.startsWith('sk_'))
    throw Object.assign(new Error('That looks like the key\'s ID. ElevenLabs API keys start with sk_ and are shown once, when the key is created or rotated.'), { status: 400 });
  if (value) { writeFileSync(file(id), value, { mode: 0o600 }); chmodSync(file(id), 0o600); }
  else rmSync(file(id), { force: true });
  return keyStatus(id);
}
