import type { SceneDoc, Validation } from '../engine';

export interface SceneSummary { name: string; title: string; updated: number; objects: number; steps: number; error?: string }

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error((body as { error?: string }).error ?? res.statusText), { status: res.status, body });
  }
  return res.json() as Promise<T>;
}

export const api = {
  list: () => fetch('/api/scenes').then(r => json<SceneSummary[]>(r)),
  read: (name: string) => fetch(`/api/scenes/${encodeURIComponent(name)}`).then(r => json<SceneDoc>(r)),
  save: (name: string, doc: SceneDoc) => fetch(`/api/scenes/${encodeURIComponent(name)}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(doc),
  }).then(r => json<{ ok: true; warnings: Validation['warnings'] }>(r)),
};

type Handler<T> = (data: T) => void;

/** Server pushes: a scene file changed on disk, the scene list changed, or Claude asked to open a scene. */
export function onServerEvent<T>(event: 'cs-motion:scene-changed' | 'cs-motion:scene-list' | 'cs-motion:open', handler: Handler<T>) {
  if (!import.meta.hot) return () => undefined;
  import.meta.hot.on(event, handler);
  return () => import.meta.hot?.off(event, handler);
}
