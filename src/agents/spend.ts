// What model calls used, as the pages say it. On a subscription the dollar figure a CLI reports is an estimate at
// API prices, not money spent: what matters there is tokens and how much of the plan's limits is used. So that is
// what is shown, and the dollars only when the user asks for them (Settings: Show dollar estimates).
import type { ChatResult } from './ollama.ts';

/** Tokens a run's model calls read and wrote, and the subscription's meters as its last call saw them. */
export interface Spend {
  /** Every token read (those read from the cache among them) and written. */
  tokens: number;
  cached: number;
  output: number;
  calls: number;
  /** The subscription's windows, 0–1 used, at the run's first call and at its last (Claude CLI). */
  session?: number;
  week?: number;
  sessionAtStart?: number;
}

/** `spend` with one more call's tokens and meters. */
export function addSpend(spend: Spend | undefined, r: Pick<ChatResult, 'evalCount' | 'inputTokens' | 'cachedTokens' | 'limits'>): Spend {
  const s = spend ?? { tokens: 0, cached: 0, output: 0, calls: 0 };
  return {
    ...s, tokens: s.tokens + (r.inputTokens ?? 0) + (r.evalCount ?? 0), cached: s.cached + (r.cachedTokens ?? 0), output: s.output + (r.evalCount ?? 0), calls: s.calls + 1,
    ...(r.limits && { session: r.limits.session, week: r.limits.week, sessionAtStart: s.sessionAtStart ?? r.limits.session }),
  };
}

/** Two runs' spend as one (a run carried on, a look's runs): the meters are the later one's. */
export function mergeSpend(a: Spend | undefined, b: Spend | undefined): Spend | undefined {
  if (!a || !b) return a ?? b;
  // The share of the session used cannot be told across two runs: only the meters now are kept.
  const { sessionAtStart: _, ...later } = b;
  return { ...later, tokens: a.tokens + b.tokens, cached: a.cached + b.cached, output: a.output + b.output, calls: a.calls + b.calls, ...(b.session === undefined && a.session !== undefined && { session: a.session, week: a.week }) };
}

const kilo = (n: number) => n >= 1_000_000 ? `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M` : n >= 1000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k` : String(n);
const pct = (share: number) => `${Math.round(share * 100)}%`;
export const usd = (n: number) => n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`;

const DOLLARS_KEY = 'cs-motion.show-dollars', CHANGED = 'cs-motion:show-dollars';
/** Whether the user asked to see dollar estimates (off unless turned on in Settings). */
export function showDollars(): boolean {
  try { return typeof localStorage !== 'undefined' && localStorage.getItem(DOLLARS_KEY) === '1'; } catch { return false; }
}
export function setShowDollars(on: boolean) {
  try { if (on) localStorage.setItem(DOLLARS_KEY, '1'); else localStorage.removeItem(DOLLARS_KEY); window.dispatchEvent(new Event(CHANGED)); } catch { /* a convenience */ }
}
/** Call `changed` whenever the setting changes, here or in another tab; returns how to stop. */
export function onShowDollars(changed: () => void) {
  window.addEventListener(CHANGED, changed); window.addEventListener('storage', changed);
  return () => { window.removeEventListener(CHANGED, changed); window.removeEventListener('storage', changed); };
}

/**
 * What a run used, in a few words; '' when there is nothing to say. Tokens and the plan's limits by default
 * ("412k tokens, 38k written · 3% of the session · session 41% used, week 12%"); with dollar estimates turned on,
 * the CLI's figure too ("≈ $1.84 at API prices").
 */
export function spendLine(cost: number | undefined | null, spend?: Spend | null, dollars = showDollars()): string {
  const parts: string[] = [];
  if (spend?.tokens) {
    parts.push(`${kilo(spend.tokens)} tokens${spend.output ? `, ${kilo(spend.output)} written` : ''}`);
    const share = spend.session !== undefined && spend.sessionAtStart !== undefined ? spend.session - spend.sessionAtStart : 0;
    if (share >= 0.005) parts.push(`${pct(share)} of the session`);
    if (spend.session !== undefined) parts.push(`session ${pct(spend.session)} used${spend.week !== undefined ? `, week ${pct(spend.week)}` : ''}`);
  }
  if (dollars && cost) parts.push(`≈ ${usd(cost)} at API prices`);
  return parts.join(' · ');
}
/** The same, to follow other words on a line: led by " · ", or nothing. */
export const andSpend = (cost: number | undefined | null, spend?: Spend | null) => { const line = spendLine(cost, spend); return line ? ` · ${line}` : ''; };
