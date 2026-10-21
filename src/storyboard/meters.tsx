// Claude's plan meters on the page (src/agents/meters.ts): one poll for every part of it that shows them, the top
// bar's meter, and what each run used of the 5-hour window.
import { useEffect, useState } from 'react';
import { meterUse, metersNow, resetMs, useText, type MeterReading } from '../agents/meters.ts';
import { lang, tr } from '../i18n/index.ts';

const POLL_MS = 10_000;
let readings: MeterReading[] = [], timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

async function load() {
  try {
    const res = await fetch('/api/providers/meters');
    if (!res.ok) return;
    const next = (await res.json() as { readings: MeterReading[] }).readings;
    if (next.length === readings.length && next.at(-1)?.at === readings.at(-1)?.at) return;
    readings = next;
    for (const f of listeners) f();
  } catch { /* shown as last read */ }
}
const onFocus = () => void load();

/** The meters as read so far, oldest first; the page re-renders as new readings come in. */
export function useMeters(): MeterReading[] {
  const [, changed] = useState(0);
  useEffect(() => {
    const f = () => changed(n => n + 1);
    listeners.add(f);
    if (listeners.size === 1) {
      void load();
      timer = setInterval(() => { if (!document.hidden) void load(); }, POLL_MS);
      window.addEventListener('focus', onFocus);
    }
    return () => {
      listeners.delete(f);
      if (!listeners.size) { clearInterval(timer); window.removeEventListener('focus', onFocus); }
    };
  }, []);
  return readings;
}

/** "5h +3%": what a run from `from` to `to` (going: to now) used of the 5-hour window; '' when none was seen. */
export const runUse = (rs: MeterReading[], from?: number, to?: number) => (from ? useText(meterUse(rs, from, to)) : '');

const pct = (v: number) => `${Math.round(v * 100)}%`;
const level = (v: number) => (v >= 0.9 ? 'bad' : v >= 0.7 ? 'warn' : 'ok');
export function inTime(ms: number) {
  const m = Math.max(0, Math.round(ms / 60_000));
  return m >= 60 * 24 ? tr('{d} d {h} h', { d: Math.floor(m / 1440), h: Math.floor((m % 1440) / 60) }) : m >= 60 ? tr('{h} h {m} min', { h: Math.floor(m / 60), m: m % 60 }) : tr('{m} min', { m });
}
const clock = (at: number) => new Date(at).toLocaleString(lang, { weekday: 'short', hour: '2-digit', minute: '2-digit' });

function Meter({ label, value }: { label: string; value: number }) {
  return <span className={`quota-meter ${level(value)}`}>
    <span className="quota-label">{label}</span>
    <span className="quota-bar" aria-hidden="true"><i style={{ width: pct(Math.min(1, value)) }} /></span>
    <span className="quota-pct">{pct(value)}</span>
  </span>;
}

/**
 * The top bar's meter: how much of Claude's 5-hour and weekly windows is used, as fresh as the last call. Given a
 * name (the engine runs use, when it opens the engine picker), it shows that in place of "Claude", and shows even
 * before a reading.
 */
export function QuotaMeter({ name, hint }: { name?: string; hint?: string } = {}) {
  const rs = useMeters(), [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(t); }, []);
  const m = metersNow(rs.at(-1), now);
  if (!m) return name ? <span className="quota" title={hint}><span className="quota-dot" aria-hidden="true" /><span className="quota-name">{name}</span></span> : null;
  const age = now - m.at, live = age < 90_000;
  const resets = (t: number, gone: boolean) => (gone ? tr('reset since') : t ? tr('resets {at}, in {left}', { at: clock(resetMs(t)), left: inTime(resetMs(t) - now) }) : '');
  const title = [
    hint ?? '',
    tr('Claude plan: {s} of the 5-hour window used, {r}.', { s: pct(m.session), r: resets(m.sessionResets, m.sessionGone) }),
    tr('Week: {w} used, {r}.', { w: pct(m.week), r: resets(m.weekResets, m.weekGone) }),
    m.status === 'rejected' ? tr('Claude is refusing calls now: the allowance is used up.') : '',
    live ? tr('Read from a call just now.') : tr('Read from a call {left} ago; each Claude call reads it again.', { left: inTime(age) }),
  ].filter(Boolean).join('\n');
  return <span className={`quota${live ? ' live' : ''}${m.status === 'rejected' ? ' rejected' : ''}`} role="status" title={title} aria-label={title}>
    <span className="quota-dot" aria-hidden="true" />
    <span className="quota-name">{name ?? 'Claude'}</span>
    <Meter label={tr('5h')} value={m.session} />
    <Meter label={tr('wk')} value={m.week} />
  </span>;
}

/** " · 5h +3%" after a run's other words: what it used of Claude's 5-hour window; nothing when none was seen. */
export function RunUse({ from, to }: { from?: number; to?: number }) {
  const text = runUse(useMeters(), from, to);
  return text ? <span className="run-use" title={tr('What this run used of Claude\'s 5-hour window: the meter after it less the meter before it. Claude runs going at the same time are in it too.')}> · {text}</span> : null;
}
