// Calls to a 2D look run's engines: the client for each, and what is worth sending again after a wait.
import type { ShotEngine } from '../../src/storyboard/api.ts';
import type { ChatClient } from '../../src/agents/ollama.ts';
import { isLimit } from '../limits.ts';
import { engineClient } from '../engine-client.ts';

/** A call that failed on the connection or a busy provider is sent again after each of these waits, then given up on. */
export const RETRY_WAITS = [15_000, 45_000, 90_000];
const TRANSIENT = /ENOTFOUND|EAI_AGAIN|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|socket hang up|fetch failed|Can't reach the API|network|overloaded|\b(500|502|503|504|529)\b/i;
/** An error worth sending the call again for: the connection or the provider, never a usage limit. */
export const transient = (message: string) => !isLimit(message) && TRANSIENT.test(message);
export const waitFor = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal.addEventListener('abort', () => { clearTimeout(t); reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' })); }, { once: true });
});

// Code comes back in fenced blocks, not as JSON.
export function clientFor(engine: ShotEngine, effort?: string): ChatClient { return engineClient(engine, { effort, json: false }); }
