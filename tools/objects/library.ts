// The objects library: one file per library look, written whole, one write at a time; and its objects copied into a
// board look's style.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { withObjects, type CanvasObject, type ObjectLibrary } from '../../src/storyboard/canvas-objects.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import { DATA_ROOT } from '../paths.ts';
import { readStoryboard, updateStoryboard } from '../storyboard-store.ts';
import { fail } from '../http.ts';

export const OBJECTS_DIR = path.join(DATA_ROOT, 'library', 'objects');

const LOOK_NAME = /^[a-z0-9][a-z0-9-]{0,80}$/;

const libraryFile = (look: string) => {
  if (!LOOK_NAME.test(look)) throw fail(400, `Invalid library look "${look}".`);
  return path.join(OBJECTS_DIR, `${look}.json`);
};
export async function readObjects(look: string): Promise<ObjectLibrary> {
  try { return JSON.parse(await readFile(libraryFile(look), 'utf8')) as ObjectLibrary; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { look, objects: [] }; throw e; }
}
let writing: Promise<unknown> = Promise.resolve();
export function addObjects(look: string, objects: CanvasObject[]): Promise<ObjectLibrary> {
  const run = writing.then(async () => {
    const lib = await readObjects(look), file = libraryFile(look), tmp = `${file}.${process.pid}.tmp`;
    const next = { look, objects: [...lib.objects.filter(o => !objects.some(n => n.name === o.name)), ...objects] };
    await mkdir(OBJECTS_DIR, { recursive: true });
    await writeFile(tmp, `${JSON.stringify(next, null, 2)}\n`);
    await rename(tmp, file);
    return next;
  });
  writing = run.catch(() => undefined);
  return run;
}

/**
 * Copy the library's objects into a board look's style: the ones named (with what it has already), or all of them.
 * The block is written from the library each time, so an object changed there arrives here too.
 */
export async function syncObjects(board: string, lookId: string, names?: string[]): Promise<StoryboardDoc> {
  const doc = await readStoryboard(board), look = doc.looks2d?.find(l => l.id === lookId);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (!look.library) throw fail(409, 'Only a look from the look library has library objects.');
  const lib = await readObjects(look.library.look), want = new Set([...(look.objects ?? []), ...(names ?? lib.objects.map(o => o.name))]);
  const objects = lib.objects.filter(o => want.has(o.name));
  return (await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    return { ...d, looks2d: d.looks2d!.map(l => l.id !== lookId ? l : { ...l, style: withObjects(l.style, objects), ...(objects.length ? { objects: objects.map(o => o.name) } : { objects: undefined }) }) };
  })).doc;
}
