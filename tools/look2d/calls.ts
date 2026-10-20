// Calls to a 2D look run's engines: the client for each, and what is worth sending again after a wait.
import type { ShotEngine } from '../../src/storyboard/api.ts';
import type { ChatClient } from '../../src/agents/ollama.ts';
import { OllamaClient } from '../../src/agents/ollama.ts';
import type { ClaudeEffort } from '../../src/agents/claude.ts';
import type { CodexEffort } from '../../src/agents/codex.ts';
import { NodeClaudeClient } from '../claude-cli.ts';
import { NodeCodexClient } from '../codex-cli.ts';
import { NodeGeminiClient } from '../gemini-cli.ts';
import { isLimit } from '../limits.ts';

/** A call that failed on the connection or a busy provider is sent again after each of these waits, then given up on. */
export const RETRY_WAITS = [15_000, 45_000, 90_000];
const TRANSIENT = /ENOTFOUND|EAI_AGAIN|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|socket hang up|fetch failed|Can't reach the API|network|overloaded|\b(500|502|503|504|529)\b/i;
/** An error worth sending the call again for: the connection or the provider, never a usage limit. */
export const transient = (message: string) => !isLimit(message) && TRANSIENT.test(message);
export const waitFor = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal.addEventListener('abort', () => { clearTimeout(t); reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' })); }, { once: true });
});

export function clientFor(engine: ShotEngine, effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort, false);
  // Code comes back in a fenced block, not as JSON.
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort, false);
  if (engine === 'gemini') return new NodeGeminiClient(false);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}
