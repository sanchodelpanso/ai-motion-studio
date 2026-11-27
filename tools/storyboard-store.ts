// Storyboards live in storyboards/<id>.json: the plan for a video, imported from a storyboard artifact, plus
// the production state of each scene's 3D shot. The page, the shot runs and anyone editing the file by hand
// all go through the same file, so every change is a read-modify-write, one at a time.
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { hashKey, motionPreviewAt, previewKey, previewOf, thumbnailPreview } from '../src/storyboard/board-preview.ts';
import { BOARD_NAME, checkStoryboard, notesFollowScenes, type StoryboardDoc } from '../src/storyboard/types.ts';
import { upgradeStoryboard } from '../src/storyboard/upgrade.ts';
import { DATA_ROOT } from './paths.ts';

export const STORYBOARDS_DIR = path.join(DATA_ROOT, 'storyboards');

export interface StoryboardSummary {
  /** shots: how many of its scenes have a Blender render. */
  name: string; title: string; scenes: number; shots: number; error?: string;
  /** When its file last changed; how long the video runs, in seconds; what it is about in a line. */
  updated?: number; duration?: number; kicker?: string;
  /** The key of its preview picture (src/storyboard/board-preview.ts), when it has one to draw. */
  preview?: string;
  /** 'lesson': an interactive piece (a lesson, an explorable demo) played in the browser, not a video. */
  kind?: 'lesson';
}

export function storyboardPath(name: string) {
  if (!BOARD_NAME.test(name)) throw Object.assign(new Error(`Invalid storyboard name "${name}".`), { status: 400 });
  return path.join(STORYBOARDS_DIR, `${name}.json`);
}

// What of a board's motion graph its card needs, read again only when the file changes (some are half a megabyte).
const played = new Map<string, { at: number; play: Record<string, string> | undefined }>();
async function motionPlayed(name: string) {
  // kept as files (format 2): play is in the folder's project.json
  const kept = path.join(STORYBOARDS_DIR, 'motion', name, 'project.json'), project = existsSync(kept);
  const file = project ? kept : path.join(STORYBOARDS_DIR, 'motion', `${name}.json`), at = await stat(file).then(i => i.mtimeMs, () => 0);
  if (!at) return null;
  const had = played.get(name);
  if (had?.at === at) return had;
  const next = { at, play: (JSON.parse(await readFile(file, 'utf8')) as { play?: Record<string, string> }).play };
  played.set(name, next);
  return next;
}

export async function listStoryboards(): Promise<StoryboardSummary[]> {
  const files = (await readdir(STORYBOARDS_DIR).catch(() => [] as string[])).filter(f => f.endsWith('.json'));
  const out = await Promise.all(files.map(async file => {
    const name = file.replace(/\.json$/, '');
    try {
      const full = path.join(STORYBOARDS_DIR, file), [text, info] = await Promise.all([readFile(full, 'utf8'), stat(full)]);
      const doc = JSON.parse(text) as StoryboardDoc;
      let preview: string | undefined;
      try {
        // in the order previewOf and the preview route take them: a thumbnail, a take the motion graph plays, a drawing
        const thumb = thumbnailPreview(doc), motion = !thumb && await motionPlayed(name), at = motion && motionPreviewAt(doc, motion.play);
        const p = thumb ?? (at ? null : previewOf(doc));
        preview = p ? previewKey(p) : at ? hashKey(`motion|${at.key}|${at.s}|${motion.at}`) : undefined;
      } catch { /* A board too old to have one shows without. */ }
      return {
        name, title: String(doc.title ?? name), scenes: doc.scenes?.length ?? 0, shots: doc.scenes?.filter(s => s.shot?.blender?.takes?.length).length ?? 0,
        updated: info.mtimeMs, ...(typeof doc.duration === 'number' && { duration: doc.duration }), ...(typeof doc.kicker === 'string' && doc.kicker && { kicker: doc.kicker }), ...(preview && { preview }), ...(doc.kind === 'lesson' && { kind: 'lesson' as const }),
      };
    } catch (e) { return { name, title: name, scenes: 0, shots: 0, error: (e as Error).message }; }
  }));
  return out.filter(s => BOARD_NAME.test(s.name)).sort((a, b) => a.name.localeCompare(b.name));
}

export async function readStoryboard(name: string): Promise<StoryboardDoc> {
  // Boards from before narration parts had ids get them here, the same ones on every read; a write saves them.
  const raw = upgradeStoryboard(JSON.parse(await readFile(storyboardPath(name), 'utf8')));
  const { doc, errors } = checkStoryboard(raw);
  if (!doc) throw Object.assign(new Error(`storyboards/${name}.json is not a valid storyboard: ${errors.join(' ')}`), { status: 422 });
  return doc;
}

/** Atomic, so a watcher never sees half a file. */
async function write(name: string, doc: StoryboardDoc) {
  const file = storyboardPath(name);
  await mkdir(STORYBOARDS_DIR, { recursive: true });
  const text = `${JSON.stringify(doc, null, 2)}\n`;
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, text);
  await rename(tmp, file);
  return text;
}

const queues = new Map<string, Promise<unknown>>();

/**
 * Change a storyboard. Updates to one file run one after another, each on the version the last one wrote,
 * so a shot run finishing while the page saves the look loses neither. `null` creates it from nothing.
 */
export function updateStoryboard(name: string, change: (doc: StoryboardDoc | null) => StoryboardDoc): Promise<{ doc: StoryboardDoc; text: string }> {
  const run = (queues.get(name) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const current = await readStoryboard(name).catch(e => { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; });
    // Whatever moves or retimes the scenes, the notes on the timeline stay on the scenes they were left on.
    const next = current ? notesFollowScenes(current, change(current)) : change(current);
    const { doc, errors } = checkStoryboard(next);
    if (!doc) throw Object.assign(new Error(errors.join(' ')), { status: 422 });
    if (doc.id !== name) throw Object.assign(new Error(`The storyboard's id is "${doc.id}", but it is being saved as "${name}".`), { status: 422 });
    return { doc, text: await write(name, doc) };
  });
  queues.set(name, run);
  return run;
}
