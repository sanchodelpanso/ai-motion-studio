// A look test's look as a kit (blender/looks/<board>/<test>/kit.blend, with kit.json beside it): the world, the
// materials its stills use, their node groups, the compositor and line styles, and the render settings they need.
// Once the director applies the test, every shot and the whole-video sequence load it when they are opened
// (the bridge's apply_kit), so they are built with the very materials the director approved.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BOARD_NAME, LOOK_ID, type LookKitInfo, type StoryboardDoc } from '../src/storyboard/types.ts';
import type { ShotSetup } from './blender-shot-store.ts';
import { BlenderSession } from './blender.ts';
import { DATA_ROOT } from './scene-store.ts';

export const LOOKS_DIR = path.join(DATA_ROOT, 'blender', 'looks');

const checked = (board: string, id: string) => {
  if (!BOARD_NAME.test(board) || !LOOK_ID.test(id)) throw Object.assign(new Error(`Invalid look test "${board}/${id}".`), { status: 400 });
  return [board, id];
};
export const lookFile = (board: string, id: string) => path.join(LOOKS_DIR, ...checked(board, id), 'look.blend');
export const kitFile = (board: string, id: string) => path.join(LOOKS_DIR, ...checked(board, id), 'kit.blend');
const kitInfoFile = (board: string, id: string) => path.join(LOOKS_DIR, ...checked(board, id), 'kit.json');

/** Write a look test's look as a kit, beside its file. */
export async function exportKit(board: string, id: string): Promise<LookKitInfo> {
  const session = new BlenderSession();
  try {
    const r = await session.request('kit_export', { path: lookFile(board, id), out: kitFile(board, id) }, 300_000);
    if (!r.ok) throw new Error(`The look kit could not be written: ${r.error}`);
    const { ok: _, id: __, ...info } = r as unknown as LookKitInfo & { ok: boolean; id?: unknown };
    await writeFile(kitInfoFile(board, id), JSON.stringify(info, null, 2));
    return info;
  } finally {
    session.close();
  }
}

/** The kit a storyboard's look applies, as a shot setup carries it, or null when it has none (or it is gone). */
export async function lookKit(doc: StoryboardDoc): Promise<NonNullable<ShotSetup['kit']> | null> {
  const kit = doc.look?.kit;
  if (!kit) return null;
  const info = await readFile(kitInfoFile(doc.id, kit.test), 'utf8').then(t => JSON.parse(t) as LookKitInfo, () => null);
  return info ? { id: `${kit.test}-${kit.at}`, path: kitFile(doc.id, kit.test), info } : null;
}
