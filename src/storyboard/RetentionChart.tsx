// Audience retention over the uploaded video, on YouTube's clock: the curve, the never-rising curve under it (dashed),
// where the upload's pieces join (an edit: the board jumps there), and bands for what the Shorts play. Hovering a
// point says where it is on YouTube and what of the board plays there. Used by the YouTube tab and the Shorts tab.
import { useMemo, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { clockOf, neverRising, retentionDrops, retentionPeaks, type RetentionRow } from './shorts.ts';

const signed = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`;

export interface RetentionBand { id: string; label: string; title: string; spans: { start: number; end: number }[] }

interface Props {
  rows: RetentionRow[];
  /** The upload's length on YouTube. */
  length: number;
  /** YouTube seconds where one piece of the upload gives way to the next. */
  joins?: number[];
  bands?: RetentionBand[];
  onPick?(id: string): void;
  heading?: string;
  /** The chapters at their YouTube times, labelled along the top. */
  chapters?: { start: number; title: string; n?: number }[];
  /** The band picked: drawn stronger. */
  picked?: string | null;
  /** The explanation goes into a tooltip on the heading instead of a line beside it; the best runs and drops are marked on the curve. */
  compact?: boolean;
}

export default function RetentionChart({ rows, length, joins = [], bands = [], onPick, heading, chapters = [], picked, compact }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const fit = useMemo(() => neverRising(rows.map(r => r.retention)), [rows]);
  const peaks = useMemo(() => retentionPeaks(rows, 5), [rows]), drops = useMemo(() => retentionDrops(rows, 4), [rows]);
  const W = 1000, H = compact ? 260 : 220, L = 44, R = 10, T = chapters.length ? 30 : 12, B = compact ? 34 : 26, top = Math.max(25, Math.ceil(Math.max(...rows.map(r => r.retention)) / 25) * 25);
  const x = (p: number) => L + p / 99 * (W - L - R), y = (v: number) => T + (1 - v / top) * (H - T - B);
  const xAt = (s: number) => L + Math.min(1, Math.max(0, s / length)) * (W - L - R);
  const line = (vs: number[]) => vs.map((v, p) => `${p ? 'L' : 'M'}${x(p).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const minutes = Math.max(1, Math.round(length / 60 / 6));
  const ticks = Array.from({ length: Math.floor(length / 60 / minutes) + 1 }, (_, i) => i * minutes * 60).filter(s => s < length);
  const row = hover === null ? null : rows[hover];
  const board = (r: RetentionRow) => r.off ? tr('only on YouTube') : `${tr('board')} ${clockOf(r.from)}–${clockOf(r.to)}`;
  const explain = `${tr('% of viewers still watching, on YouTube\'s clock; dashed, the curve with no one going back; ticks, where the upload was edited')}${bands.length ? tr('; bands, what the Shorts play') : ''}`;
  return <section className={`tag-card shorts-chart${compact ? ' compact' : ''}`} aria-labelledby="retention-chart-h">
    {compact
      ? <h2 id="retention-chart-h" className="yt-head" data-tooltip={explain}>{heading ?? tr('Audience retention')}</h2>
      : <h2 id="retention-chart-h" className="yt-head">{heading ?? tr('Audience retention')}<span className="hint">{explain}</span></h2>}
    <div className="shorts-chart-plot" onPointerLeave={() => setHover(null)}
      onPointerMove={e => { const box = e.currentTarget.getBoundingClientRect(), px = (e.clientX - box.left) / box.width * W; setHover(Math.min(99, Math.max(0, Math.round((px - L) / (W - L - R) * 99)))); }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={tr('Audience retention over the uploaded video')}>
        {Array.from({ length: top / 25 + 1 }, (_, i) => i * 25).map(v => <g key={v} className="grid"><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text x={L - 6} y={y(v)} dy="0.35em" textAnchor="end">{v}%</text></g>)}
        {ticks.map(s => <text key={s} className="tick" x={xAt(s)} y={H - 8} textAnchor={s ? 'middle' : 'start'}>{clockOf(s)}</text>)}
        {chapters.map((c, i) => {
          const x0 = xAt(c.start), x1 = xAt(chapters[i + 1]?.start ?? length), room = Math.max(0, Math.floor((x1 - x0 - 10) / (compact ? 9.8 : 6.8)));
          const label = `${String(c.n ?? i + 1).padStart(2, '0')} ${c.title}`;
          return <g key={i} className="chapter"><line x1={x0} x2={x0} y1={4} y2={H - B} /><text x={x0 + 4} y={16}>{room < 4 ? '' : label.length > room ? `${label.slice(0, room - 1)}…` : label}<title>{label}</title></text></g>;
        })}
        {joins.map(s => <line key={s} className="join" x1={xAt(s)} x2={xAt(s)} y1={T} y2={H - B}><title>{tr('Edit at {t} on YouTube', { t: clockOf(s) })}</title></line>)}
        {bands.map(b => <g key={b.id} className={`band${b.id === picked ? ' picked' : ''}`} onClick={() => onPick?.(b.id)}>
          {b.spans.map((g, k) => <rect key={k} x={xAt(g.start)} y={T} width={Math.max(3, xAt(g.end) - xAt(g.start))} height={H - T - B} rx={2}><title>{b.title}</title></rect>)}
          {b.spans[0] && <text x={xAt(b.spans[0].start) + 4} y={T + 12}>{b.label}</text>}
        </g>)}
        <path className="fit" d={line(fit)} />
        <path className="curve" d={line(rows.map(r => r.retention))} />
        {compact && peaks.slice(0, 3).map(p => { const r = rows.reduce((a, b) => b.p >= p.first && b.p <= p.last && b.retention > a.retention ? b : a, rows[p.first]);
          return <g key={`s${p.first}`} className="mark spike"><circle cx={x(r.p)} cy={y(r.retention)} r={3.5} /><text x={x(r.p)} y={y(r.retention) - 9} textAnchor="middle">{tr('Spike')}</text></g>; })}
        {compact && drops.filter((r, k, all) => all.slice(0, k).every(o => Math.abs(o.p - r.p) > 6) && peaks.slice(0, 3).every(p => r.p < p.first - 3 || r.p > p.last + 3)).slice(0, 2).map(r => <g key={`d${r.p}`} className="mark drop"><circle cx={x(r.p)} cy={y(r.retention)} r={3.5} /><text x={x(r.p)} y={y(r.retention) + 18} textAnchor="middle">{tr('Drop')}</text></g>)}
        {row && <g className="cursor"><line x1={x(row.p)} x2={x(row.p)} y1={T} y2={H - B} /><circle cx={x(row.p)} cy={y(row.retention)} r={4} /></g>}
      </svg>
      {row && <div className={`shorts-tip${row.p > 70 ? ' left' : ''}`} style={{ left: `${x(row.p) / W * 100}%` }} role="status">
        <strong>{row.p}% · {tr('YouTube')} {clockOf(row.yt)}</strong>
        <span>{tr('retention')} {row.retention.toFixed(1)}% · {tr('rise')} {signed(row.rise)}</span>
        <span>{tr('above the curve')} {signed(row.extra)}{row.relative !== undefined ? ` · ${tr('vs similar')} ${row.relative.toFixed(2)}` : ''}</span>
        <span className="hint">{board(row)}</span>
      </div>}
    </div>
    <details className="shorts-runs">
      <summary>{tr('Best runs and steepest drops')}</summary>
      <ul>{peaks.map(p => <li key={p.first}>{tr('Held or rewatched')}: {p.first}–{p.last}% · {tr('YouTube')} {clockOf(rows[p.first].yt)}–{clockOf(rows[p.last].yt + length / 100)} · {tr('board')} {clockOf(p.from)}–{clockOf(p.to)}</li>)}
        {drops.map(r => <li key={`d${r.p}`}>{tr('Viewers left')}: {r.p}% · {tr('YouTube')} {clockOf(r.yt)} · {signed(r.rise)}</li>)}</ul>
    </details>
  </section>;
}

/** A Short's retention as a small line over its own length, 0–100+ %. */
export function RetentionSpark({ values, label }: { values: number[]; label: string }) {
  const W = 300, H = 60, top = Math.max(100, ...values);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${(i / 99 * W).toFixed(1)},${(H - v / top * H).toFixed(1)}`).join('');
  return <svg className="retention-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label}>
    <line x1={0} x2={W} y1={H - 100 / top * H} y2={H - 100 / top * H} className="full" />
    <path d={d} />
  </svg>;
}
