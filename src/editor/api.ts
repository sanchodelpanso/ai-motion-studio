// The page's side of /api/edit (tools/vite-edit.ts).
import type { BoardAnalysis } from './analysis.ts';

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? `${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const editApi = {
  /** Every audio file of the board analysed so far, and how many are still being analysed. */
  analysis: (board: string) => fetch(`/api/edit/analysis/${encodeURIComponent(board)}`).then(r => json<BoardAnalysis>(r)),
};
