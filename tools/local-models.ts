// Local models (Ollama's, and those the MLX server runs) are off until they are turned on, in Settings or by choosing
// Ollama in an engine picker: while off, the MLX server is not started and the pages ask nothing of Ollama, so no model
// sits in memory. Turning them off unloads what Ollama has loaded and stops the MLX server. The choice is kept for this
// computer, beside the API keys (tools/api-keys.ts).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { getAppAuthDir } from './cli-binaries.ts';
import { ensureMlxServer, stopMlxServer } from './mlx-server.ts';

const file = () => path.join(getAppAuthDir('settings'), 'local-models.json');
const ollama = process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434';

export function localModelsOn(): boolean {
  try { return (JSON.parse(readFileSync(file(), 'utf8')) as { on?: unknown }).on === true; } catch { return false; }
}

/** Ollama keeps a model for five minutes after its last request; this lets go of every one now. */
async function unloadOllama(): Promise<string> {
  const loaded = await fetch(`${ollama}/api/ps`, { signal: AbortSignal.timeout(1500) })
    .then(r => r.ok ? r.json() as Promise<{ models?: { name: string }[] }> : {} as { models?: { name: string }[] }, () => undefined);
  if (!loaded) return 'Ollama is not running.';
  const names = (loaded.models ?? []).map(m => m.name);
  await Promise.all(names.map(model => fetch(`${ollama}/api/generate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, keep_alive: 0 }), signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined)));
  return names.length ? `Ollama unloaded ${names.join(', ')}.` : 'Ollama had no model loaded.';
}

/** Turns them on (the MLX server is started and answering when this returns) or off. Says what it did. */
export async function setLocalModels(on: boolean): Promise<string> {
  writeFileSync(file(), JSON.stringify({ on }));
  if (on) return ensureMlxServer({ wait: true });
  return `${stopMlxServer()} ${await unloadOllama()}`;
}
