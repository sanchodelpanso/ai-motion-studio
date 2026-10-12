// The history of a board's cut (docs/editor-implementation-plan.md, ED-04, ED-14 step 11): every step saved from the
// Editor, in a few words, with the edit layer before and after it, kept beside the plan's revision log
// (storyboards/revisions/<board>.edits.json). The plan's log records what the plan says; this, how the cut was made.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { StoryEdit } from '../src/storyboard/types.ts';
import type { EditStep } from '../src/editor/api.ts';
import { describeOp, type EditOp } from '../src/editor/ops.ts';
import { revisionsPath } from './plan-review.ts';

/** The most steps kept: the oldest go first. */
const KEEP = 100;

const historyPath = (board: string) => revisionsPath(board).replace(/\.json$/, '.edits.json');
// As stored, a step's `before` is written only where it is not the step before's `after`: where the cut was changed
// elsewhere between them (the plan regenerated, say). The file does not hold every layer twice.
type Stored = Omit<EditStep, 'before'> & { before?: StoryEdit | null };

export async function readEditHistory(board: string): Promise<EditStep[]> {
  let stored: Stored[];
  try { stored = (JSON.parse(await readFile(historyPath(board), 'utf8')) as { steps: Stored[] }).steps; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; }
  return stored.map((s, i) => ({ ...s, before: s.before !== undefined ? s.before : i ? stored[i - 1].after : null }));
}

const writes = new Map<string, Promise<unknown>>();
/** Records a step saved from the Editor, one write at a time per board. */
export function recordEdit(board: string, ops: EditOp[], before: StoryEdit | undefined, after: StoryEdit | undefined) {
  const run = (writes.get(board) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const steps = [...await readEditHistory(board), { at: Date.now(), edits: ops.length, what: ops.slice(0, 20).map(describeOp), before: before ?? null, after: after ?? null } satisfies EditStep].slice(-KEEP);
    const stored = steps.map(({ before, ...s }, i): Stored => i && JSON.stringify(before) === JSON.stringify(steps[i - 1].after) ? s : { ...s, before });
    const file = historyPath(board), tmp = `${file}.${process.pid}.tmp`;
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(tmp, `${JSON.stringify({ board, steps: stored })}\n`);
    await rename(tmp, file);
  });
  writes.set(board, run);
  return run;
}
