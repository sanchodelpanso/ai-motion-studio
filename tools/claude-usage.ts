// Token log and limits for the Claude CLI. One JSON line per request in renders/claude-usage.jsonl, so cost
// questions (which hour, which weekday, which job) can be answered by summing the file.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { RENDERS_DIR } from './scene-store.ts';

export interface UsageEntry {
  ts: number; hour: number; dow: number; account: string; /** Which CLI; rows from before this field are Claude. */ engine?: string; model: string; effort: string; job: string;
  input: number; output: number; cacheWrite: number; cacheRead: number; cost: number; seconds: number; ok: boolean;
}
export const usageFile = () => process.env.CLAUDE_USAGE_LOG || path.join(RENDERS_DIR, 'claude-usage.jsonl');
export const totalTokens = (e: Pick<UsageEntry, 'input' | 'output' | 'cacheWrite' | 'cacheRead'>) => e.input + e.output + e.cacheWrite + e.cacheRead;

export function logUsage(e: Omit<UsageEntry, 'hour' | 'dow'>) {
  try {
    const d = new Date(e.ts), file = usageFile();
    mkdirSync(path.dirname(file), { recursive: true });
    appendFileSync(file, `${JSON.stringify({ ...e, hour: d.getHours(), dow: d.getDay() })}\n`);
  } catch { /* Logging must never make the model call fail. */ }
}

export function readUsage(): UsageEntry[] {
  const file = usageFile();
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line) as UsageEntry]; } catch { return []; } });
}

const num = (name: string) => { const v = Number(process.env[name]); return v > 0 ? v : 0; };

/** Throws when the daily or per-job allowance is already spent, counted per CLI. Limits are env vars; unset means unlimited. */
export function assertWithinLimits(job: string, engine = 'claude', now = Date.now()) {
  const dayLimit = num('CLAUDE_DAILY_TOKEN_LIMIT'), jobLimit = num('CLAUDE_JOB_TOKEN_LIMIT');
  if (!dayLimit && !jobLimit) return;
  const midnight = new Date(now).setHours(0, 0, 0, 0), rows = readUsage().filter(r => (r.engine ?? 'claude') === engine);
  if (dayLimit) {
    const used = rows.filter(r => r.ts >= midnight).reduce((n, r) => n + totalTokens(r), 0);
    if (used >= dayLimit) throw new Error(`Claude daily token limit reached (${used.toLocaleString()} of ${dayLimit.toLocaleString()}). Raise CLAUDE_DAILY_TOKEN_LIMIT or wait until tomorrow.`);
  }
  if (jobLimit && job) {
    const used = rows.filter(r => r.job === job).reduce((n, r) => n + totalTokens(r), 0);
    if (used >= jobLimit) throw new Error(`Claude job "${job}" reached its token limit (${used.toLocaleString()} of ${jobLimit.toLocaleString()}).`);
  }
}

export interface UsageGroup { key: string; requests: number; tokens: number; output: number; cost: number }
export function groupUsage(rows: UsageEntry[], key: (e: UsageEntry) => string): UsageGroup[] {
  const map = new Map<string, UsageGroup>();
  for (const e of rows) {
    const k = key(e), g = map.get(k) ?? { key: k, requests: 0, tokens: 0, output: 0, cost: 0 };
    g.requests++; g.tokens += totalTokens(e); g.output += e.output; g.cost += e.cost; map.set(k, g);
  }
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}
