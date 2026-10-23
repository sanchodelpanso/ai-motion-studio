// The looks whose style the provider's prompt cache holds now. Every scene or cut call of a 2D run sends the look's
// style in one system prompt (sceneSystem), and Claude Code keeps it cached for an hour from the start of the last call
// that wrote or read it, for that model and effort. Noted here per board, so the page can say that a scene drawn within
// the hour reads the style from the cache rather than writing it again. Kept on disk: the API process restarts with
// every change to the code.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { mkdir, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Look2DCache, ShotEngine } from '../../src/storyboard/api.ts';
import { sceneSystem } from '../../src/storyboard/animatic.ts';
import { DATA_ROOT } from '../paths.ts';
import { readStoryboard, storyboardPath } from '../storyboard-store.ts';

/** How long Claude Code keeps a prompt cached (it writes the one-hour cache), from the start of the last call to use it. */
export const CACHE_MS = 3600_000;
const FILE = path.join(DATA_ROOT, 'renders', 'look2d-cache.json');

interface Entry { board: string; look: string; engine: ShotEngine; model: string; effort?: string; hash: string; at: number; tokens?: number }

let entries: Entry[] | undefined;
const all = () => entries ??= (() => { try { return JSON.parse(readFileSync(FILE, 'utf8')) as Entry[]; } catch { return []; } })();
let writing = Promise.resolve();
const save = () => {
  const now = [...all()];
  writing = writing.then(async () => {
    await mkdir(path.dirname(FILE), { recursive: true });
    await writeFile(`${FILE}.${process.pid}.tmp`, JSON.stringify(now));
    await rename(`${FILE}.${process.pid}.tmp`, FILE);
  }).catch(e => console.warn(`The 2D prompt cache record could not be saved: ${(e as Error).message}`));
};

const hashOf = (system: string) => createHash('sha256').update(system).digest('hex').slice(0, 16);
const same = (a: Pick<Entry, 'hash' | 'model' | 'effort'>, b: Pick<Entry, 'hash' | 'model' | 'effort'>) => a.hash === b.hash && a.model === b.model && (a.effort ?? '') === (b.effort ?? '');

/** A call that sent a look's style as its system prompt, and started at `at`: the cache holds it an hour from then. */
export function noteCache(o: { board: string; look: string; engine: ShotEngine; model: string; effort?: string; system: string; at: number; read?: number }) {
  if (o.engine !== 'claude') return;
  const now = Date.now(), key = { hash: hashOf(o.system), model: o.model, ...(o.effort && { effort: o.effort }) };
  const was = all().find(x => same(x, key)), tokens = o.read || was?.tokens;
  entries = [...all().filter(x => x.at + CACHE_MS > now && !same(x, key)),
    { board: o.board, look: o.look, engine: o.engine, ...key, at: Math.max(o.at, was?.at ?? 0), ...(tokens && { tokens }) }];
  save();
}

/** Per board, the style each look has now, read again only when the storyboard's file changed. */
const styles = new Map<string, { mtime: number; hashes: Map<string, string> }>();

/** The looks of a board whose style is cached now, and whether each one's style is still the one cached. */
export async function warmCaches(board: string): Promise<Look2DCache[]> {
  const now = Date.now(), warm = all().filter(x => x.board === board && x.at + CACHE_MS > now);
  if (!warm.length) return [];
  const mtime = (await stat(storyboardPath(board)).catch(() => null))?.mtimeMs ?? 0;
  let known = styles.get(board);
  if (!known || known.mtime !== mtime) {
    const doc = await readStoryboard(board).catch(() => null);
    known = { mtime, hashes: new Map((doc?.looks2d ?? []).flatMap(l => l.style && !l.graph ? [[l.id, hashOf(sceneSystem(l.style))] as const] : [])) };
    styles.set(board, known);
  }
  return warm.map(x => ({ look: x.look, engine: x.engine, model: x.model, ...(x.effort && { effort: x.effort }), until: x.at + CACHE_MS, ...(x.tokens && { tokens: x.tokens }), current: known!.hashes.get(x.look) === x.hash }));
}
