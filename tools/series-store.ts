// Series group storyboards: a run of videos (a playlist, a course) shown together on the storyboards page, in their
// order. Each series is a file, storyboards/series/<id>.json: {title, boards: [board names in order], plan?}. A board
// belongs to one series at most; the boards themselves don't change when they join or leave one.
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BOARD_NAME, MAX_BOARD_TITLE } from '../src/storyboard/types.ts';
import { fail } from './http.ts';
import { STORYBOARDS_DIR } from './storyboard-store.ts';

export const SERIES_DIR = path.join(STORYBOARDS_DIR, 'series');

export interface Series {
  id: string;
  title: string;
  /** Its storyboards' names, in the series' order. */
  boards: string[];
  /** Where its plan is written, relative to the repository (docs/<series>/series-plan.md). */
  plan?: string;
}
export interface SeriesPatch { title?: string; boards?: string[]; plan?: string | null }

const file = (id: string) => {
  if (!BOARD_NAME.test(id)) throw fail(400, `Invalid series id "${id}".`);
  return path.join(SERIES_DIR, `${id}.json`);
};

async function read(id: string): Promise<Series> {
  const raw = JSON.parse(await readFile(file(id), 'utf8')) as Partial<Series>;
  return {
    id, title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : id,
    boards: Array.isArray(raw.boards) ? [...new Set(raw.boards.filter(b => typeof b === 'string' && BOARD_NAME.test(b)))] : [],
    ...(typeof raw.plan === 'string' && raw.plan && { plan: raw.plan }),
  };
}

/** Atomic, so a watcher never sees half a file; the id lives in the file's name, not in it. */
async function write(s: Series) {
  await mkdir(SERIES_DIR, { recursive: true });
  const { id: _, ...body } = s, to = file(s.id), tmp = `${to}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(body, null, 2)}\n`);
  await rename(tmp, to);
}

export async function listSeries(): Promise<Series[]> {
  const names = (await readdir(SERIES_DIR).catch(() => [] as string[])).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).filter(n => BOARD_NAME.test(n));
  const all = await Promise.all(names.map(n => read(n).catch(() => null)));
  return all.filter((s): s is Series => !!s).sort((a, b) => a.title.localeCompare(b.title));
}

// One change at a time: moving a board into a series takes it out of every other series in the same step.
let queue: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => Promise<T>): Promise<T> => { const run = queue.then(fn); queue = run.catch(() => undefined); return run; };

const checkTitle = (title: unknown) => {
  if (typeof title !== 'string' || !title.trim() || title.trim().length > MAX_BOARD_TITLE) throw fail(400, `A series title is 1 to ${MAX_BOARD_TITLE} characters.`);
  return title.trim();
};
const checkBoards = (boards: unknown) => {
  if (!Array.isArray(boards) || !boards.every(b => typeof b === 'string' && BOARD_NAME.test(b))) throw fail(400, 'boards is a list of storyboard names, in the series\' order.');
  const missing = boards.filter(b => !existsSync(path.join(STORYBOARDS_DIR, `${b}.json`)));
  if (missing.length) throw fail(404, `No storyboard ${missing.map(b => `"${b}"`).join(', ')}.`);
  return [...new Set(boards as string[])];
};

/** Takes these boards out of every series but `keep`. */
async function release(boards: string[], keep?: string) {
  if (!boards.length) return;
  for (const s of await listSeries()) {
    if (s.id === keep || !s.boards.some(b => boards.includes(b))) continue;
    await write({ ...s, boards: s.boards.filter(b => !boards.includes(b)) });
  }
}

export const createSeries = (body: { title?: unknown; boards?: unknown; plan?: unknown }) => serial(async () => {
  const title = checkTitle(body.title), boards = body.boards === undefined ? [] : checkBoards(body.boards);
  const base = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'series';
  let id = base;
  for (let n = 2; existsSync(file(id)); n++) id = `${base}-${n}`;
  await release(boards);
  const s: Series = { id, title, boards, ...(typeof body.plan === 'string' && body.plan.trim() && { plan: body.plan.trim() }) };
  await write(s);
  return s;
});

export const patchSeries = (id: string, patch: SeriesPatch) => serial(async () => {
  if (!existsSync(file(id))) throw fail(404, `No series "${id}".`);
  const was = await read(id), boards = patch.boards === undefined ? was.boards : checkBoards(patch.boards);
  const next: Series = { ...was, ...(patch.title !== undefined && { title: checkTitle(patch.title) }), boards };
  if (patch.plan === null || patch.plan === '') delete next.plan;
  else if (typeof patch.plan === 'string') next.plan = patch.plan.trim();
  await release(boards.filter(b => !was.boards.includes(b)), id);
  await write(next);
  return next;
});

/** The series goes; its storyboards stay. */
export const deleteSeries = (id: string) => serial(async () => {
  if (!existsSync(file(id))) throw fail(404, `No series "${id}".`);
  await rm(file(id));
});

/** A deleted storyboard leaves its series. */
export const leaveSeries = (board: string) => serial(() => release([board]));
