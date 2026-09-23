// Mesh library: GLB files in scenes/models/, each with an optional source picture and a small JSON
// sidecar (label, how it was made). Scenes refer to them as "models/<name>.glb".
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { glbInfo } from '../src/generator/glb.ts';
import type { MeshFile } from '../src/generator/trellis.ts';
import { SCENES_DIR } from './scene-store.ts';

export const MODELS_DIR = path.join(SCENES_DIR, 'models');
const NAME = /^[a-z0-9][a-z0-9_-]{0,79}$/;
const IMAGE_TYPES: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'model';

/** A new file stem: readable, and unique so cached copies of an older file never show up. */
export const uniqueName = (label: string) => `${slug(label)}-${Date.now().toString(36)}`;

interface Sidecar { label?: string; source?: MeshFile['source']; created?: number; seconds?: number; quality?: string; image?: string }

function checkName(name: string) {
  if (!NAME.test(name)) throw Object.assign(new Error(`Invalid mesh name "${name}".`), { status: 400 });
}

async function describe(dir: string, name: string): Promise<MeshFile> {
  const file = path.join(dir, `${name}.glb`);
  const [bytes, info] = await Promise.all([readFile(file), stat(file)]);
  const meta: Sidecar = await readFile(path.join(dir, `${name}.json`), 'utf8').then(JSON.parse).catch(() => ({}));
  const glb = glbInfo(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
  return {
    name, src: `models/${name}.glb`, label: meta.label || name.replace(/-[a-z0-9]{6,}$/, '').replace(/[-_]+/g, ' '),
    ...(meta.image && { image: `models/${meta.image}` }),
    size: glb.size, triangles: glb.triangles, clips: glb.clips, bytes: info.size, created: meta.created ?? info.mtimeMs,
    source: meta.source ?? 'import', ...(meta.seconds !== undefined && { seconds: meta.seconds }), ...(meta.quality && { quality: meta.quality }),
  };
}

export async function listMeshes(dir = MODELS_DIR): Promise<MeshFile[]> {
  const files = await readdir(dir).catch(() => [] as string[]);
  const names = files.filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).filter(n => NAME.test(n));
  const out = await Promise.all(names.map(n => describe(dir, n).catch(() => null)));
  return out.filter((m): m is MeshFile => !!m).sort((a, b) => b.created - a.created);
}

export async function readMesh(name: string, dir = MODELS_DIR) {
  checkName(name);
  return describe(dir, name);
}

/** Store a GLB (and the picture it came from) under a new name. Rejects anything that is not a readable GLB. */
export async function saveMesh(input: {
  glb: Uint8Array; label: string; source: MeshFile['source']; image?: { data: Uint8Array; type: string };
  seconds?: number; quality?: string; dir?: string;
}): Promise<MeshFile> {
  glbInfo(input.glb);
  const dir = input.dir ?? MODELS_DIR;
  await mkdir(dir, { recursive: true });
  const name = uniqueName(input.label);
  const ext = input.image ? IMAGE_TYPES[input.image.type] : undefined;
  if (input.image && ext) await writeFile(path.join(dir, `${name}.${ext}`), input.image.data);
  await writeFile(path.join(dir, `${name}.glb`), input.glb);
  const meta: Sidecar = {
    label: input.label.trim().slice(0, 80) || name, source: input.source, created: Date.now(),
    ...(ext && { image: `${name}.${ext}` }), ...(input.seconds !== undefined && { seconds: Math.round(input.seconds * 10) / 10 }), ...(input.quality && { quality: input.quality }),
  };
  await writeFile(path.join(dir, `${name}.json`), `${JSON.stringify(meta, null, 2)}\n`);
  return describe(dir, name);
}

export async function deleteMesh(name: string, dir = MODELS_DIR) {
  checkName(name);
  const meta: Sidecar = await readFile(path.join(dir, `${name}.json`), 'utf8').then(JSON.parse).catch(() => ({}));
  await Promise.all([`${name}.glb`, `${name}.json`, ...(meta.image && path.basename(meta.image) === meta.image ? [meta.image] : [])]
    .map(f => rm(path.join(dir, f), { force: true })));
}

export function imageType(bytes: Uint8Array) {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[8] === 0x57 && bytes[9] === 0x45) return 'image/webp';
  return null;
}
