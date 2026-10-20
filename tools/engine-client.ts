// The client a job talks to an engine through: Claude, Codex or Gemini by their CLIs, or a local model in Ollama.
import type { ChatClient } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';

/**
 * A client for `engine` at `effort`, or `fallback` when none is asked. `json`: the reply is one JSON object (a plan,
 * a review); off, for prompts that ask for code (a scene, a style, edits) in their own words.
 */
export function engineClient(engine: string, { effort, json = true, fallback = 'medium' }: { effort?: string; json?: boolean; fallback?: string } = {}): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? fallback) as ClaudeEffort, json);
  if (engine === 'codex') return new NodeCodexClient((effort ?? fallback) as CodexEffort, json);
  if (engine === 'gemini') return new NodeGeminiClient(json);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}
