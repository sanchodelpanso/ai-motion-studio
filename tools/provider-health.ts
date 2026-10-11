// What the last real runs said about each provider. A subscription CLI cannot be asked "how much is left" for
// free, but it does fail with a clear message when the allowance is gone, so that failure is remembered here
// until a later run succeeds or the window passes.
export const LIMIT_MESSAGE = /rate.?limit|usage limit|quota|resource.?exhausted|exhausted|limit (reached|exceeded)|too many requests|\b429\b|out of (usage|credits)|max(imum)? budget/i;
const HOLD_MS = 30 * 60_000;
const limited = new Map<string, { at: number; message: string }>();

/** Record a run's end for a provider id: an error that reads as a limit marks it, any success clears it. */
export function noteRun(id: string, error?: unknown) {
  if (!error) { limited.delete(id); return; }
  const e = error as Error;
  if (e.name === 'AbortError') return;
  if (LIMIT_MESSAGE.test(e.message ?? '')) limited.set(id, { at: Date.now(), message: e.message.slice(0, 300) });
}

export function limitedNow(id: string, now = Date.now()) {
  const l = limited.get(id);
  if (!l || now - l.at > HOLD_MS) return null;
  return l;
}

/** Wrap a run so its outcome is remembered. */
export function tracked<T>(id: string, run: Promise<T>): Promise<T> {
  return run.then(v => { noteRun(id); return v; }, e => { noteRun(id, e); throw e; });
}
