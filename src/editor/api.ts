// The page's side of /api/edit (tools/vite-edit.ts).
import type { StoryboardDoc, StoryEdit } from '../storyboard/types.ts';
import type { VoiceManifest } from '../voice/api.ts';
import type { BoardAnalysis } from './analysis.ts';
import type { EditOp } from './ops.ts';
import type { Proposal } from './assist.ts';
import { apiFetch, serverError } from '../api-fetch.ts';

/** The board and its voice-over as an edit left them. */
export interface CutSaved { doc: StoryboardDoc; voice: VoiceManifest | null }
/** A step saved from the Editor: when, how many edits it made and the first of them in a few words, and the edit layer before and after it. */
export interface EditStep { at: number; edits: number; what: string[]; before: StoryEdit | null; after: StoryEdit | null }
/** The takes of an ElevenLabs sentence kept in the cache, and the one playing. */
export interface Takes { takes: { take: number; seconds: number; made: number; starred: boolean }[]; current: number }
const path = (board: string, clip: string) => `/api/edit/takes/${encodeURIComponent(board)}/${encodeURIComponent(clip)}`;

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? serverError(res));
  return res.json() as Promise<T>;
}

export const editApi = {
  /** Every audio file of the board analysed so far, and how many are still being analysed. */
  analysis: (board: string) => apiFetch(`/api/edit/analysis/${encodeURIComponent(board)}`).then(r => json<BoardAnalysis>(r)),
  /** Applies edits to the cut, which is laid out and mixed again where they move the voice. */
  apply: (board: string, ops: EditOp[]) => apiFetch(`/api/edit/ops/${encodeURIComponent(board)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ops }) }).then(r => json<CutSaved>(r)),
  takes: (board: string, clip: string) => apiFetch(path(board, clip)).then(r => json<Takes>(r)),
  star: (board: string, clip: string, take: number, starred: boolean) => apiFetch(path(board, clip), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ take, starred }) }).then(r => json<Takes>(r)),
  takeUrl: (board: string, clip: string, take: number) => `${path(board, clip)}/${take}`,
  /** The steps saved from the Editor, newest first, each with the edit layer before and after it. */
  history: (board: string) => apiFetch(`/api/edit/history/${encodeURIComponent(board)}`).then(r => json<{ steps: EditStep[] }>(r)),
  /** Edits a model proposes for the ask, checked; nothing is saved until they are accepted. */
  propose: (board: string, ask: string, choice: { engine: string; model?: string; effort?: string }) => apiFetch(`/api/edit/propose/${encodeURIComponent(board)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ask, ...choice }) }).then(r => json<Proposal>(r)),
};
