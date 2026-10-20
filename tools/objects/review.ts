// The review: the candidates of the last analysis of a look, until they are extracted. One file per board and look,
// written whole, one write at a time.
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { placementProblem, type Bounds, type Candidate, type CandidatePatch, type Placement, type ObjectReview } from '../../src/storyboard/canvas-objects.ts';
import { RENDERS_DIR } from '../paths.ts';
import { readStoryboard, storyboardPath } from '../storyboard-store.ts';
import { fail } from '../http.ts';

const REVIEWS_DIR = path.join(RENDERS_DIR, 'objects-review');
const reviewFile = (board: string, look: string) => {
  storyboardPath(board);
  if (!/^[\w-]{1,80}$/.test(look)) throw fail(400, `Invalid look "${look}".`);
  return path.join(REVIEWS_DIR, board, `${look}.json`);
};
export async function readReview(board: string, look: string): Promise<ObjectReview | null> {
  try { return JSON.parse(await readFile(reviewFile(board, look), 'utf8')) as ObjectReview; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
}
let reviewing: Promise<unknown> = Promise.resolve();
export function changeReview(board: string, look: string, change: (was: ObjectReview | null) => ObjectReview | null): Promise<ObjectReview | null> {
  const run = reviewing.then(async () => {
    const file = reviewFile(board, look), next = change(await readReview(board, look));
    await mkdir(path.dirname(file), { recursive: true });
    if (next) { const tmp = `${file}.${process.pid}.tmp`; await writeFile(tmp, `${JSON.stringify(next, null, 2)}\n`); await rename(tmp, file); }
    else await rm(file, { force: true });
    return next;
  });
  reviewing = run.catch(() => undefined);
  return run;
}
export const clearReview = (board: string, look: string) => changeReview(board, look, () => null).then(() => undefined);

const STATUSES = ['proposed', 'approved', 'discarded'];
const isBounds = (v: unknown): v is Bounds => Array.isArray(v) && v.length === 4 && v.every(n => typeof n === 'number' && Number.isFinite(n) && n >= -1.01 && n <= 2.01);

/** What the page changed of the candidates: their status, where their code is, and where it draws. Checked against the scenes as they are. */
export async function patchReview(board: string, lookId: string, patches: CandidatePatch[]): Promise<ObjectReview> {
  const doc = await readStoryboard(board), look = doc.looks2d?.find(l => l.id === lookId);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  const next = await changeReview(board, lookId, was => {
    if (!was) throw fail(404, 'There is nothing to review: analyze the scenes first.');
    return { ...was, candidates: was.candidates.map(c => {
      const p = patches.find(x => x?.id === c.id);
      if (!p) return c;
      const out: Candidate = { ...c };
      if (p.status !== undefined) { if (!STATUSES.includes(p.status)) throw fail(400, `Unknown status "${p.status}".`); out.status = p.status; }
      if (p.at !== undefined) {
        const bad = placementProblem(p.at, look.scenes[c.scene]?.code ?? '', look.style);
        if (bad) throw fail(400, `${c.name}: ${bad}`);
        out.at = p.at.fn !== undefined ? { fn: p.at.fn } : { lines: [p.at.lines![0], p.at.lines![1]] };
        // Moved onto one drawing call, it is that call alone.
        delete out.also;
      }
      if (p.bounds !== undefined) {
        const entries = Object.entries(p.bounds ?? {});
        if (entries.length > 12 || !entries.every(([t, b]) => Number.isFinite(Number(t)) && isBounds(b))) throw fail(400, `${c.name}: bounds are x, y, width, height as fractions of the frame (a frame beyond each edge at most), by time.`);
        if (entries.length) out.bounds = Object.fromEntries(entries.map(([t, b]) => [t, b.map(n => Math.round(n * 1e5) / 1e5) as Bounds])); else delete out.bounds;
      }
      if (p.problem !== undefined) { if (p.problem) out.problem = String(p.problem).slice(0, 200); else delete out.problem; }
      return out;
    }) };
  });
  return next!;
}

/**
 * Merge candidates into one. In the same scene, its code takes theirs as pieces of the same thing and its boxes cover
 * theirs; in another scene, theirs takes its name and meaning, so they are written as one object.
 */
export async function mergeCandidates(board: string, lookId: string, into: string, from: string[]): Promise<ObjectReview> {
  const next = await changeReview(board, lookId, was => {
    if (!was) throw fail(404, 'There is nothing to review: analyze the scenes first.');
    const target = was.candidates.find(c => c.id === into), others = was.candidates.filter(c => from.includes(c.id) && c.id !== into);
    if (!target || !others.length) throw fail(400, 'Pick the candidates to merge: two at least.');
    const same = (a: Placement, b: Placement) => JSON.stringify(a) === JSON.stringify(b);
    const merged: Candidate = { ...target };
    for (const o of others.filter(o => o.scene === target.scene)) {
      const parts = [...(merged.also ?? [])];
      for (const p of [o.at, ...(o.also ?? [])]) if (!same(p, merged.at) && !parts.some(q => same(p, q))) parts.push(p);
      if (parts.length) merged.also = parts;
      const times = new Set([...Object.keys(merged.bounds ?? {}), ...Object.keys(o.bounds ?? {})]);
      const bounds = Object.fromEntries([...times].map(t => {
        const a = merged.bounds?.[t], b = o.bounds?.[t];
        if (!a || !b) return [t, (a ?? b)!];
        const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]);
        return [t, [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y] as Bounds];
      }));
      if (times.size) { merged.bounds = bounds; delete merged.problem; }
      if (o.status === 'approved') merged.status = 'approved';
    }
    return { ...was, candidates: was.candidates.flatMap(c => c.id === into ? [merged]
      : !others.includes(c) ? [c]
      : c.scene === target.scene ? []
      : [(({ reuse: _, ...rest }) => ({ ...rest, name: target.name, means: target.means, ...(target.reuse && { reuse: target.reuse }) }))(c)]) };
  });
  return next!;
}
