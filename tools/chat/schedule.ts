// The chat's scheduled messages (ChatScheduled, src/chat/types.ts): what each should do now, decided apart from the
// API process that does it (tools/vite-chat.ts), so it is tested without a clock, a model or a process.
import { MAX_RETRIES, type ChatScheduled, type ChatTurn } from '../../src/chat/types.ts';
import { isLimit } from '../limits.ts';

export { nextReset } from '../../src/agents/meters.ts';

/** When the reset is not known (not Claude, or no call has read it), an answer the limit stopped is tried in an hour. */
export const RETRY_UNKNOWN_MS = 3600_000;
/**
 * How long after its last answer ended a chat that runs by itself is still followed with no run of its going: between
 * a run's note and the answer it wakes there is a moment with neither.
 */
export const SETTLE_MS = 90_000;

export type ScheduledStep =
  | { do: 'wait' }
  | { do: 'send' }
  /** Done with: its answer ended (why: what the chat is told, when it is told anything). */
  | { do: 'drop'; why?: string }
  /** A later answer of the chat is being written (it runs by itself, or the creator wrote): that one is followed. */
  | { do: 'follow'; turn: string }
  /** Its answer stopped at the usage limit: tried again at `at`. */
  | { do: 'retry'; at: number; turn: string; error: string };

/** The chat as the scheduler sees it. */
export interface ScheduledWorld {
  now: number;
  /** The chat's latest answer, as liveTurn reads it. */
  turn: ChatTurn | null;
  running: boolean;
  /** Another of the chat's scheduled messages went before this one and is still followed, or is to be tried again. */
  ahead: boolean;
  auto: boolean;
  /** Runs its requests started that the API is following. */
  runs: number;
  /** nextReset now. */
  reset: number | null;
}

export function scheduledStep(s: ChatScheduled, w: ScheduledWorld): ScheduledStep {
  if (!s.sent) {
    // An answer to try again goes only while that answer is still the chat's last: anything since, and it is moot.
    if (s.stopped && w.turn && w.turn.turn !== s.stopped.turn) return { do: 'drop' };
    // Messages go one after another: each waits for the answers of the one before.
    return s.at <= w.now && !w.running && (s.stopped || !w.ahead) ? { do: 'send' } : { do: 'wait' };
  }
  const t = w.turn;
  if (!t || t.started < s.sent.at) return { do: 'drop' };
  if (w.running) return t.turn === s.sent.turn ? { do: 'wait' } : { do: 'follow', turn: t.turn };
  if (t.phase === 'failed' && isLimit(t.error ?? '')) {
    const tries = s.retry ?? 0;
    if (tries >= MAX_RETRIES) return { do: 'drop', why: `The answer stopped at the engine's usage limit again, after ${tries} tries: it waits for you now.` };
    return { do: 'retry', at: Math.max(w.reset ?? w.now + RETRY_UNKNOWN_MS, w.now), turn: t.turn, error: t.error ?? '' };
  }
  // A chat that runs by itself goes on when a run of its ends: followed until it has nothing going.
  if (w.auto && (w.runs > 0 || w.now - (t.finished ?? t.started) < SETTLE_MS)) return { do: 'wait' };
  return { do: 'drop' };
}
