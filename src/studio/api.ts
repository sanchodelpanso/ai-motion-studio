import type { SceneDoc, Validation } from '../engine';

export interface SceneSummary { name: string; title: string; updated: number; objects: number; steps: number; error?: string }
export interface SceneVersion { id: string; created: number; title: string; objects: number; steps: number; error?: string }

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error((body as { error?: string }).error ?? res.statusText), { status: res.status, body });
  }
  return res.json() as Promise<T>;
}

const revisions = new Map<string, string>();

export const api = {
  list: () => fetch('/api/scenes').then(r => json<SceneSummary[]>(r)),
  read: (name: string) => fetch(`/api/scenes/${encodeURIComponent(name)}`).then(async r => { const doc = await json<SceneDoc>(r), revision = r.headers.get('ETag'); if (revision) revisions.set(name, revision); return doc; }),
  save: (name: string, doc: SceneDoc) => fetch(`/api/scenes/${encodeURIComponent(name)}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json', ...(revisions.has(name) ? { 'If-Match': revisions.get(name)! } : {}) }, body: JSON.stringify(doc),
  }).then(async r => { const result = await json<{ ok: true; warnings: Validation['warnings'] }>(r), revision = r.headers.get('ETag'); if (revision) revisions.set(name, revision); return result; }),
  history: (name: string) => fetch(`/api/scenes/${encodeURIComponent(name)}/history`).then(r => json<SceneVersion[]>(r)),
  checkpoint: (name: string) => fetch(`/api/scenes/${encodeURIComponent(name)}/checkpoint`, { method: 'POST' }).then(r => json<{ ok: true; id: string | null }>(r)),
  readVersion: (name: string, id: string) => fetch(`/api/scenes/${encodeURIComponent(name)}/history/${encodeURIComponent(id)}`).then(r => json<SceneDoc>(r)),
  uploadReference: (file: File) => fetch('/api/assets/reference', { method: 'POST', headers: { 'X-File-Name': file.name }, body: file }).then(r => json<{ path: string }>(r)),
};

type Handler<T> = (data: T) => void;

/** Server pushes: a scene file changed on disk, the scene list changed, Claude asked to open a scene, or a storyboard file changed. */
export function onServerEvent<T>(event: 'cs-motion:scene-changed' | 'cs-motion:scene-list' | 'cs-motion:open' | 'cs-motion:storyboard-changed', handler: Handler<T>) {
  if (!import.meta.hot) return () => undefined;
  import.meta.hot.on(event, handler);
  return () => import.meta.hot?.off(event, handler);
}
