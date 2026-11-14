// A take's own component types made the board's (MG-15), so every scene can place them and the component job writes
// each once, seeing every node that uses it. Their code and specimen sheets move with them. A type stays the take's
// when the board already has one of that name, or when it is built on a type that stays.
import { existsSync } from 'node:fs';
import { mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
import { KIT_DEFS } from '../../src/mg/kit.ts';
import type { MotionDoc } from '../../src/mg/types.ts';
import { codeFile, codePath, sheetFile, updateMotion } from './store.ts';

/** Read, changed and written as one update of the board's graph, so jobs running side by side never undo it. */
export const shareTypes = (board: string, key: string, only?: string[]) => updateMotion(board, motion => share(motion, key, board, only));

async function share(motion: MotionDoc | null, key: string, board: string, only?: string[]) {
  const seq = motion?.sequences[key];
  if (!motion || !seq) throw Object.assign(new Error(`No motion graph "${key}".`), { status: 404 });
  const own = seq.components ?? {}, kept: { type: string; why: string }[] = [];
  const asked = new Set((only ?? Object.keys(own)).filter(t => t in own));
  for (const t of only ?? []) if (!(t in own)) kept.push({ type: t, why: `it is not a type of ${key} itself` });
  for (const t of [...asked]) if (t in motion.components || t in KIT_DEFS) { asked.delete(t); kept.push({ type: t, why: 'the board already has a type of that name' }); }
  // what a type is built on has to go with it, or be there already
  const built = (t: string) => [own[t].extends, ...(own[t].parts ?? []).map(p => p.type)].filter((b): b is string => !!b);
  for (let moved = true; moved;) {
    moved = false;
    for (const t of [...asked]) {
      const stays = built(t).find(b => b in own && !asked.has(b));
      if (stays) { asked.delete(t); kept.push({ type: t, why: `it is built on "${stays}", which stays the take's` }); moved = true; }
    }
  }
  for (const t of asked) {
    const { code, ...def } = own[t];
    if (code) {
      // a part kept in several files moves as its folder
      const file = code.file.endsWith('/') ? path.dirname(codeFile(t)) + '/' : codeFile(t);
      await mkdir(path.dirname(codePath(board, file.replace(/\/$/, ''))), { recursive: true });
      await rename(codePath(board, code.file), codePath(board, file));
      motion.components[t] = { ...def, code: { ...code, file } };
    } else motion.components[t] = def;
    if (existsSync(sheetFile(board, t, key))) { await mkdir(path.dirname(sheetFile(board, t)), { recursive: true }); await rename(sheetFile(board, t, key), sheetFile(board, t)); }
    delete own[t];
  }
  if (!Object.keys(own).length) delete seq.components;
  return { shared: [...asked], kept };
}
