// The page's side of /api/edit (tools/vite-edit.ts).
import type { StoryboardDoc } from '../storyboard/types.ts';
import type { BoardAnalysis } from './analysis.ts';
import type { EditOp } from './ops.ts';

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? `${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const editApi = {
  /** Every audio file of the board analysed so far, and how many are still being analysed. */
  analysis: (board: string) => fetch(`/api/edit/analysis/${encodeURIComponent(board)}`).then(r => json<BoardAnalysis>(r)),
  /** Applies edits to the cut and returns the board as saved. */
  apply: (board: string, ops: EditOp[]) => fetch(`/api/edit/ops/${encodeURIComponent(board)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ops }) }).then(r => json<StoryboardDoc>(r)),
};
