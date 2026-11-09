// Whether local models (Ollama, MLX) are on, for this computer (tools/local-models.ts). Off by default: until they are
// turned on, nothing is asked of Ollama or the MLX server, so no model is loaded. Every picker on the page shares one answer.
import { apiFetch, serverError } from '../api-fetch.ts';

let known: Promise<boolean> | undefined;
const listeners = new Set<() => void>();

export const localModels = {
  on(): Promise<boolean> {
    return known ??= apiFetch('/api/providers/local').then(r => r.ok ? r.json() as Promise<{ on?: boolean }> : {} as { on?: boolean }).then(b => b.on === true, () => false);
  },
  /** On: the MLX server is answering when this returns. Off: Ollama's models are unloaded and the MLX server stopped. */
  async set(on: boolean): Promise<void> {
    const res = await apiFetch('/api/providers/local', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on }) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? serverError(res));
    known = Promise.resolve(on);
    listeners.forEach(l => l());
  },
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};
