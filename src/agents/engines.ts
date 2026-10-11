// The engines a run can be sent to: Codex, Gemini, Claude (isolated app profile), and Ollama.
export type EngineId = 'codex' | 'gemini' | 'claude' | 'ollama' | 'claude-docker';
export const ENGINE_IDS: readonly EngineId[] = ['codex', 'gemini', 'claude', 'ollama'];
export const isClaude = (engine: string | undefined) => engine === 'claude' || engine === 'claude-docker';
