// Claude's plan meters as every Claude call reads them (rate_limit_event), kept in renders/claude-meters.jsonl: one
// line per change, from any process, so the top bar is as fresh as the last call and a run's use of the 5-hour
// window can be measured (src/agents/meters.ts). Readings older than a week and a day are dropped.
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { ClaudeLimits } from '../src/agents/claude.ts';
import type { MeterReading } from '../src/agents/meters.ts';
import { RENDERS_DIR } from './scene-store.ts';

export const metersFile = () => process.env.CLAUDE_METERS_LOG || path.join(RENDERS_DIR, 'claude-meters.jsonl');
const KEEP_MS = 8 * 864e5, COMPACT_BYTES = 1_000_000, HEARTBEAT_MS = 10 * 60_000;

let last: MeterReading | undefined;
const same = (a: MeterReading, b: MeterReading) => a.session === b.session && a.week === b.week && a.sessionResets === b.sessionResets && a.weekResets === b.weekResets && a.status === b.status;

/** A reading from a call; kept when it changed (or, unchanged, every ten minutes: to say it is still so). */
export function noteMeters(l: ClaudeLimits) {
  try {
    const r: MeterReading = { at: Date.now(), session: l.session, week: l.week, sessionResets: l.sessionResets, weekResets: l.weekResets, ...(l.status && { status: l.status }) };
    if (last && same(last, r) && r.at - last.at < HEARTBEAT_MS) return;
    last = r;
    mkdirSync(path.dirname(metersFile()), { recursive: true });
    appendFileSync(metersFile(), `${JSON.stringify(r)}\n`);
  } catch { /* The meters must never make a call fail. */ }
}

/** The readings of the last eight days, oldest first. */
export function readMeters(): MeterReading[] {
  const file = metersFile();
  if (!existsSync(file)) return [];
  const since = Date.now() - KEEP_MS, rows: MeterReading[] = [];
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line) continue;
    try { const r = JSON.parse(line) as MeterReading; if (r.at >= since) rows.push(r); } catch { /* a line being written */ }
  }
  rows.sort((a, b) => a.at - b.at);
  try { if (statSync(file).size > COMPACT_BYTES) writeFileSync(file, rows.map(r => JSON.stringify(r)).join('\n') + '\n'); } catch { /* kept as it is */ }
  return rows;
}
