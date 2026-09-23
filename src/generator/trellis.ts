// TRELLIS.2 turns one picture into a textured mesh. The dev server runs it locally through trellis2mlx
// (tools/trellis.ts) and keeps the results in scenes/models/; this is the browser side of that API.
import type { Vec3 } from '../engine/index.ts';
import type { GlbClip } from './glb.ts';

export const TRELLIS_QUALITIES = [
  { id: 'draft', label: 'Draft', note: 'about 1 min · 50k faces' },
  { id: 'standard', label: 'Standard', note: 'a few minutes · 100k faces' },
  { id: 'high', label: 'High', note: 'about 10 min · 200k faces' },
] as const;
export type TrellisQuality = typeof TRELLIS_QUALITIES[number]['id'];

/** A GLB in the mesh library. */
export interface MeshFile {
  name: string;
  /** Path inside scenes/, as a model object's `src`: "models/<name>.glb". */
  src: string;
  label: string;
  /** The picture it was built from, inside scenes/. */
  image?: string;
  /** Bounding size in the file's own units. */
  size: Vec3;
  triangles: number;
  bytes: number;
  created: number;
  /** Baked animations inside the file. TRELLIS.2 never produces any; Blender can. */
  clips: GlbClip[];
  source: 'trellis' | 'import' | 'blender';
  seconds?: number;
  quality?: string;
}

export interface TrellisStage { id: string; label: string; index: number; total: number }
export interface TrellisJob { id: string; label: string; quality: TrellisQuality; started: number; stage: TrellisStage | null; line: string }
export interface TrellisResult { id: string; finished: number; mesh?: MeshFile; error?: string }
export interface TrellisProblem { message: string; fix?: string; link?: string }
export interface TrellisStatus { ready: boolean; dir: string; problems: TrellisProblem[]; job: TrellisJob | null; last: TrellisResult | null }

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? `${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const meshApi = {
  status: () => fetch('/api/meshes/status').then(r => json<TrellisStatus>(r)),
  list: () => fetch('/api/meshes').then(r => json<MeshFile[]>(r)),
  import: (file: File) => fetch('/api/meshes/import', { method: 'POST', headers: { 'X-File-Name': encodeURIComponent(file.name) }, body: file }).then(r => json<MeshFile>(r)),
  remove: (name: string) => fetch(`/api/meshes/${encodeURIComponent(name)}`, { method: 'DELETE' }).then(r => json<{ ok: true }>(r)),
  /** Start building a mesh from a base64 picture. It keeps running on the server if this page closes. */
  start: (input: { image: string; label: string; quality: TrellisQuality; seed?: number }) => fetch('/api/meshes/generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  }).then(r => json<TrellisJob>(r)),
  cancel: () => fetch('/api/meshes/cancel', { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
};

/** Follow job `id` until it finishes. Rejects with the job's error, or when the signal aborts (the job keeps running). */
export async function waitForMesh(id: string, opts: { signal?: AbortSignal; onProgress?(job: TrellisJob): void; interval?: number } = {}): Promise<MeshFile> {
  for (;;) {
    if (opts.signal?.aborted) throw Object.assign(new Error('Stopped following the mesh build.'), { name: 'AbortError' });
    const status = await meshApi.status();
    if (status.job?.id === id) opts.onProgress?.(status.job);
    else if (status.last?.id === id) {
      if (status.last.mesh) return status.last.mesh;
      throw new Error(status.last.error ?? 'The mesh build failed.');
    } else throw new Error('The mesh build is no longer running (the dev server may have restarted).');
    await new Promise(resolve => setTimeout(resolve, opts.interval ?? 1500));
  }
}

/** A picture from scenes/ as base64, for vision models. */
export async function scenesImageBase64(pathInScenes: string): Promise<string | null> {
  const res = await fetch(`/scenes/${pathInScenes}`);
  if (!res.ok) return null;
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    res.blob().then(b => reader.readAsDataURL(b), reject);
  });
  return url.slice(url.indexOf(',') + 1);
}
