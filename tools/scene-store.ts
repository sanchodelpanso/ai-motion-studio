import { copyFile, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The code: this checkout, or the copy inside the desktop app, which is read-only. */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/**
 * The work: storyboards, scenes, the look library, renders and Blender shots. The checkout itself, unless
 * CS_MOTION_DATA names a folder of its own (the desktop app's, in Documents), laid out the same way.
 */
export const DATA_ROOT = process.env.CS_MOTION_DATA ? path.resolve(process.env.CS_MOTION_DATA) : ROOT;
export const SCENES_DIR = path.join(DATA_ROOT, 'scenes');
export const RENDERS_DIR = path.join(DATA_ROOT, 'renders');

/** What a process this one starts (an MCP server, the API process) needs to find the same data, ports and Node. */
export function runtimeEnv(): Record<string, string> {
  const keys = ['CS_MOTION_DATA', 'CS_MOTION_API_PORT', 'CS_MOTION_CACHE_DIR', 'CS_MOTION_URL', 'ELECTRON_RUN_AS_NODE', 'VOICE_TTS_DIR'];
  return Object.fromEntries(keys.flatMap(k => process.env[k] ? [[k, process.env[k]!]] : []));
}
export const HISTORY_DIR = path.join(SCENES_DIR, '.history');
const KEEP_VERSIONS = 20;
export const NAME_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
export const SCHEMA_REF = './scene.schema.json';

export function scenePath(name: string) {
  const clean = name.replace(/\.json$/, '');
  if (!NAME_PATTERN.test(clean)) throw new Error(`Invalid scene name "${name}". Use lowercase letters, digits, - and _ (e.g. "array-insertion").`);
  return path.join(SCENES_DIR, `${clean}.json`);
}

/** JSON with short arrays kept on one line, so vectors read as [0, 1.5, 12]. */
export function formatScene(doc: unknown): string {
  const text = JSON.stringify(doc, null, 2);
  return text.replace(/\[\s+([^[\]{}]*?)\s+\]/g, (match, body: string) => {
    const flat = `[${body.replace(/,\n\s*/g, ', ')}]`;
    return flat.length <= 72 ? flat : match;
  }) + '\n';
}

export function withSchema(doc: Record<string, unknown>) {
  const { $schema: _, ...rest } = doc;
  return { $schema: SCHEMA_REF, ...rest };
}

export interface SceneSummary { name: string; title: string; updated: number; objects: number; steps: number; error?: string }
export interface SceneVersion { id: string; created: number; title: string; objects: number; steps: number; error?: string }

export async function listScenes(): Promise<SceneSummary[]> {
  await mkdir(SCENES_DIR, { recursive: true });
  const files = (await readdir(SCENES_DIR)).filter(f => f.endsWith('.json') && f !== 'scene.schema.json');
  const out = await Promise.all(files.map(async file => {
    const name = file.replace(/\.json$/, '');
    const full = path.join(SCENES_DIR, file);
    const updated = (await stat(full)).mtimeMs;
    try {
      const doc = JSON.parse(await readFile(full, 'utf8'));
      return { name, title: String(doc.title ?? name), updated, objects: doc.objects?.length ?? 0, steps: doc.timeline?.length ?? 0 };
    } catch (e) {
      return { name, title: name, updated, objects: 0, steps: 0, error: (e as Error).message };
    }
  }));
  return out.filter(s => NAME_PATTERN.test(s.name)).sort((a, b) => a.name.localeCompare(b.name));
}

export async function readSceneText(name: string) {
  return readFile(scenePath(name), 'utf8');
}

export async function readScene(name: string): Promise<unknown> {
  return JSON.parse(await readSceneText(name));
}

/** Atomic write so the studio's file watcher never sees a half-written scene. */
export async function writeSceneText(name: string, text: string) {
  const file = scenePath(name);
  await mkdir(SCENES_DIR, { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, text);
  await rename(tmp, file);
  return file;
}

export async function writeScene(name: string, doc: Record<string, unknown>) {
  const text = formatScene(withSchema(doc));
  await writeSceneText(name, text);
  return text;
}

/** Keep the previous version before an automated overwrite, so a rewrite is always recoverable. */
export async function backupScene(name: string) {
  const file = scenePath(name);
  try { await stat(file); } catch { return null; }
  await mkdir(HISTORY_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const out = path.join(HISTORY_DIR, `${name}.${stamp}.json`);
  await copyFile(file, out);
  const old = (await readdir(HISTORY_DIR)).filter(f => f.startsWith(`${name}.`) && f.endsWith('.json')).sort();
  await Promise.all(old.slice(0, Math.max(0, old.length - KEEP_VERSIONS)).map(f => rm(path.join(HISTORY_DIR, f))));
  return out;
}

export async function listSceneHistory(name: string): Promise<SceneVersion[]> {
  scenePath(name);
  const prefix = `${name}.`;
  const files = (await readdir(HISTORY_DIR).catch(() => [])).filter(file => file.startsWith(prefix) && file.endsWith('.json')).sort().reverse();
  return Promise.all(files.map(async id => {
    const full = path.join(HISTORY_DIR, id), created = (await stat(full)).mtimeMs;
    try {
      const doc = JSON.parse(await readFile(full, 'utf8'));
      return { id, created, title: String(doc.title ?? name), objects: doc.objects?.length ?? 0, steps: doc.timeline?.length ?? 0 };
    } catch (e) { return { id, created, title: name, objects: 0, steps: 0, error: (e as Error).message }; }
  }));
}

export async function readSceneHistory(name: string, id: string) {
  scenePath(name);
  if (path.basename(id) !== id || !id.startsWith(`${name}.`) || !id.endsWith('.json')) throw new Error('Invalid version id.');
  return JSON.parse(await readFile(path.join(HISTORY_DIR, id), 'utf8'));
}
