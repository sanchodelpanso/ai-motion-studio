// Claude's plan meters as the app has read them: every Claude call is told how much of the 5-hour and weekly
// windows is used (tools/claude-meters.ts keeps each change), so the meters are as fresh as the last call, at no
// cost. A run's use of a window is the meter after it less the meter before it: while other runs go at the same
// time, theirs is in it too.

/** One reading: the share of each window used (0–1) and when it resets (the CLI's seconds, or ms). */
export interface MeterReading { at: number; session: number; week: number; sessionResets: number; weekResets: number; status?: string }

export const resetMs = (t: number) => (t && t < 1e12 ? t * 1000 : t);

/** The meters now from the last reading: a window whose reset has passed is empty again. */
export function metersNow(last: MeterReading | undefined, now = Date.now()) {
  if (!last) return null;
  const sessionGone = !!last.sessionResets && resetMs(last.sessionResets) <= now, weekGone = !!last.weekResets && resetMs(last.weekResets) <= now;
  return { ...last, session: sessionGone ? 0 : last.session, week: weekGone ? 0 : last.week, sessionGone, weekGone };
}

/**
 * When Claude's usage limit next resets (the week's, when that is the one used up), a minute after, as the last
 * reading has it: the reset is not always on the second. Null when no reading has a reset still to come.
 */
export function nextReset(last: MeterReading | undefined, now = Date.now()): number | null {
  if (!last) return null;
  const session = resetMs(last.sessionResets), week = resetMs(last.weekResets);
  const at = last.week >= 1 && week > now ? week : session > now ? session : 0;
  return at ? at + 60_000 : null;
}

/**
 * What the windows went up by from `from` to `to` (running: to now). Settled once a reading after `to` came in: the
 * meter a call is told is from before it, so a run's last call shows only in the next one. Null with nothing read.
 */
export function meterUse(readings: MeterReading[], from: number, to?: number, now = Date.now()): { session: number; week: number; settled: boolean } | null {
  const end = to ?? now;
  const startAt = readings.findLastIndex(r => r.at <= from), first = startAt >= 0 ? startAt : readings.findIndex(r => r.at >= from && r.at <= end);
  if (first < 0) return null;
  const afterEnd = to === undefined ? -1 : readings.findIndex(r => r.at >= to);
  const last = afterEnd >= 0 ? afterEnd : readings.findLastIndex(r => r.at <= end);
  if (last < first) return null;
  let session = 0, week = 0;
  for (let k = first + 1; k <= last; k++) {
    const p = readings[k - 1], q = readings[k];
    // Within a window only what went up counts; in a new window, all it holds is since the reset.
    session += q.sessionResets === p.sessionResets ? Math.max(0, q.session - p.session) : q.session;
    week += q.weekResets === p.weekResets ? Math.max(0, q.week - p.week) : q.week;
  }
  return { session, week, settled: afterEnd >= 0 };
}

const pct = (share: number) => share > 0 && share < 0.005 ? '<1%' : `${Math.round(share * 100)}%`;

/** "5h +3%" for a run's use of the 5-hour window ("so far" while its last call is not counted yet); '' when it used none seen. */
export function useText(use: ReturnType<typeof meterUse>): string {
  if (!use || use.session <= 0) return '';
  return `5h +${pct(use.session)}${use.settled ? '' : ' so far'}`;
}
