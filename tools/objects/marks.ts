// The creator's marks on a look's objects (src/storyboard/object-scan.ts ObjectMarks): groups of variants that are one
// object with the one kept as the standard and where each stands (merged, or open with the creator's call), functions
// left alone, and what a model suggested. One file per board and
// look beside its scan, written whole, one write at a time. And the merge plan a group comes to: where its standard
// and each copy are written, how each was drawn, and what calls each.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { emptyMarks, groupState, type GroupState, type InlineSuggestion, type ObjectGroup, type ObjectMarks, type ObjectScan } from '../../src/storyboard/object-scan.ts';
import { RENDERS_DIR } from '../paths.ts';
import { storyboardPath } from '../storyboard-store.ts';
import { fail } from '../http.ts';

const marksFile = (board: string, look: string) => {
  storyboardPath(board);
  if (!/^[\w-]{1,80}$/.test(look)) throw fail(400, `Invalid look "${look}".`);
  return path.join(RENDERS_DIR, 'objects-scan', board, `${look}.marks.json`);
};

export async function readMarks(board: string, look: string): Promise<ObjectMarks> {
  try { return { ...emptyMarks(), ...JSON.parse(await readFile(marksFile(board, look), 'utf8')) as ObjectMarks }; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return emptyMarks(); throw e; }
}

const text = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
const ids = (v: unknown, max: number) => Array.isArray(v) && v.length <= max && v.every(x => text(x, 300));

/** The marks as sent, checked; why not, when they cannot be kept. */
export function checkMarks(raw: unknown): { marks?: ObjectMarks; error?: string } {
  const m = raw as Partial<ObjectMarks> | null;
  if (!m || typeof m !== 'object' || !Array.isArray(m.groups) || m.groups.length > 2000) return { error: 'marks is {groups, leave, inline}.' };
  for (const g of m.groups as Partial<ObjectGroup>[]) {
    if (!text(g.id, 40) || !text(g.name, 80) || !ids(g.members, 1000) || !g.members!.length) return { error: 'Each group has an id, a name and its members.' };
    if (g.keep !== undefined && !g.members!.includes(g.keep)) return { error: `The standard of "${g.name}" is not one of its members.` };
    if (g.means !== undefined && !text(g.means, 300)) return { error: `What "${g.name}" is, in at most 300 characters.` };
    if (g.from !== 'creator' && g.from !== 'model') return { error: 'A group is from the creator or a model.' };
    if (g.status !== undefined && g.status !== 'suggested') return { error: 'A group is suggested, or not.' };
    if (g.merged !== undefined && typeof g.merged !== 'number') return { error: `When "${g.name}" was merged is a time.` };
    if (g.object !== undefined && !text(g.object, 300)) return { error: `The object "${g.name}" became is a function id.` };
    if (g.decision !== undefined && g.decision !== 'merge' && g.decision !== 'keep') return { error: `"${g.name}" is decided to merge or to keep apart.` };
    if (g.why !== undefined && !text(g.why, 1000)) return { error: `Why "${g.name}" is open, in at most 1000 characters.` };
    if (g.note !== undefined && !text(g.note, 1000)) return { error: `The note on "${g.name}", in at most 1000 characters.` };
  }
  if (!ids(m.leave ?? [], 10_000)) return { error: 'leave is a list of function ids.' };
  const inline = (m.inline ?? []) as Partial<InlineSuggestion>[];
  if (!Array.isArray(inline) || inline.length > 2000 || !inline.every(i => text(i.scene, 80) && Array.isArray(i.lines) && i.lines.length === 2 && i.lines.every(Number.isInteger) && text(i.name, 80) && text(i.means, 300) && (i.sameAs === undefined || text(i.sameAs, 120))))
    return { error: 'inline is a list of {scene, lines, name, means}.' };
  return { marks: { groups: m.groups as ObjectGroup[], leave: (m.leave ?? []) as string[], inline: inline as InlineSuggestion[], at: Date.now() } };
}

let writing: Promise<unknown> = Promise.resolve();
/** Change the marks: the change is given the marks as they are now, one change at a time. */
export function changeMarks(board: string, look: string, change: (was: ObjectMarks) => ObjectMarks): Promise<ObjectMarks> {
  const run = writing.then(async () => {
    const { marks, error } = checkMarks(change(await readMarks(board, look)));
    if (!marks) throw fail(400, error!);
    const file = marksFile(board, look), tmp = `${file}.${process.pid}.tmp`;
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(tmp, `${JSON.stringify(marks, null, 2)}\n`);
    await rename(tmp, file);
    return marks;
  });
  writing = run.catch(() => undefined);
  return run;
}

/** Where a function is written and how it was drawn, scene by scene, for a merge. */
export interface PlanFunction {
  id: string; name: string; lines: [number, number]; params: string[];
  /** Functions whose code calls it by name, where its name reaches them. */
  callers: string[];
  drawn: { scene: string; size: [number, number]; shadow: number; radii: number[]; fonts: string[] }[];
}
export interface PlanGroup { id: string; name: string; state: GroupState; why?: string; note?: string; keep: PlanFunction | null; copies: PlanFunction[] }

/** The merge plan of each group the creator marked (not those only suggested): the standard and every copy to make match it. */
export function mergePlan(scan: ObjectScan, marks: ObjectMarks): PlanGroup[] {
  const byId = new Map(scan.functions.map(f => [f.id, f]));
  const describe = (id: string): PlanFunction | null => {
    const f = byId.get(id);
    if (!f) return null;
    // A scene's function is reached from its scene only; a style's or shared module's, from anywhere that runs it.
    const callers = scan.functions.filter(c => c.id !== id && c.calls.includes(f.name) && (f.source === 'style' || f.source.startsWith('shared:') || c.source === f.source)).map(c => c.id);
    const drawn = Object.entries(scan.trace ?? {}).flatMap(([scene, t]) => t.fns[id] ? [{ scene, size: t.fns[id].size, shadow: t.fns[id].shadow, radii: t.fns[id].radii, fonts: t.fns[id].fonts }] : []);
    return { id, name: f.name, lines: f.lines, params: f.params, callers, drawn };
  };
  return marks.groups.filter(g => g.status !== 'suggested').map(g => ({
    id: g.id, name: g.name, state: groupState(g), ...(g.why && { why: g.why }), ...(g.note && { note: g.note }), keep: g.keep ? describe(g.keep) : null,
    copies: g.members.filter(m => m !== g.keep).map(describe).filter((x): x is PlanFunction => !!x),
  }));
}
