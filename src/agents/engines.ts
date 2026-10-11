// The five things a run can be sent to. Claude is two accounts: the CLI signed in on this machine, and the
// same CLI in a Docker container with its own login (see tools/claude-docker).
export type EngineId = 'ollama' | 'claude' | 'claude-docker' | 'codex' | 'gemini';
export const ENGINE_IDS: readonly EngineId[] = ['codex', 'gemini', 'claude', 'claude-docker', 'ollama'];
export const isClaude = (engine: string | undefined) => engine === 'claude' || engine === 'claude-docker';
