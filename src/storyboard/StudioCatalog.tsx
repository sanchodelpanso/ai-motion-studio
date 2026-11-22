// The component studio's left rail (ComponentStudio.tsx): every kind of thing the video's motion graph places, as a
// searchable, filterable list. What is still to be built stands at the top (types a scene places that have no code, and
// the kinds the plan named that no graph has yet), then every component with how it stands and how many nodes place it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, PanelLeftClose, Search, Shapes, Sparkles } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import type { MotionView } from '../mg/types.ts';
import type { Entry } from './MotionBench.tsx';
import { dimOf, idOf, isMissing, stateOf, type Dim } from './studio-model.ts';

/** A kind of thing the plan named that no graph has made a component of yet. */
export interface PlanKind { id: string; name: string; means: string; scenes: { i: number; title: string; n: number }[] }
export const planId = (k: PlanKind) => `plan:${k.id}`;

type Filter = 'missing' | '3d' | '2d' | 'take' | 'scene';
const FILTERS: { id: Filter; label: string; tip: string }[] = [
  { id: 'missing', label: 'Missing', tip: 'Placed by a scene, with no code yet' },
  { id: '3d', label: '3D', tip: 'Built in a 3D world' },
  { id: '2d', label: '2D', tip: 'Drawn flat' },
  { id: 'take', label: 'Take only', tip: 'A type of one take alone, not yet the board\'s' },
];

export function StudioCatalog({ entries, plan, data, scene, selected, onSelect, onClose, busy, onWriteAll }: {
  entries: Entry[]; plan: PlanKind[]; data: MotionView;
  /** The scene the board has selected: its number, and the keys of the takes of it. */
  scene: { number: number; keys: Set<string> };
  selected: string; onSelect(id: string): void; onClose(): void; busy: boolean; onWriteAll(list: Entry[]): void;
}) {
  const [query, setQuery] = useState('');
  const [on, setOn] = useState<Set<Filter>>(new Set());
  const search = useRef<HTMLInputElement>(null);
  // "/" goes to the search, as in the rest of the studio
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable))) { e.preventDefault(); search.current?.focus(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const dims = useMemo(() => new Map(entries.map(e => [idOf(e), dimOf(e, data)] as const)), [entries, data]);
  const kinds = useMemo(() => new Set(dims.values()), [dims]);
  const toggle = (f: Filter) => setOn(s => { const n = new Set(s); if (n.has(f)) n.delete(f); else n.add(f); return n; });

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => entries.filter(e => {
    const id = idOf(e), dim = dims.get(id) as Dim;
    if (q && !`${e.type} ${e.def.about}`.toLowerCase().includes(q)) return false;
    if (on.has('missing') && !isMissing(e)) return false;
    if (on.has('take') && !e.own) return false;
    if (on.has('scene') && !e.uses.some(u => scene.keys.has(u.key))) return false;
    const kindsOn = (['3d', '2d'] as const).filter(k => on.has(k));
    return !kindsOn.length || kindsOn.includes(dim);
  }), [entries, dims, q, on, scene]);
  const missing = shown.filter(isMissing), planned = plan.filter(k => !q || `${k.id} ${k.name} ${k.means}`.toLowerCase().includes(q)), others = shown.filter(e => !isMissing(e));
  const order = [...planned.map(planId), ...missing.map(idOf), ...others.map(idOf)];
  // ↑ ↓ walk the list
  const walk = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const t = e.target as HTMLElement;
    if (t.tagName === 'INPUT') return;
    e.preventDefault();
    const at = order.indexOf(selected), next = order[Math.max(0, Math.min(order.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))];
    if (next && next !== selected) { onSelect(next); requestAnimationFrame(() => document.querySelector<HTMLElement>('.studio-row.on')?.scrollIntoView({ block: 'nearest' })); }
  };

  const row = (e: Entry) => {
    const id = idOf(e), dim = dims.get(id);
    return <button type="button" key={id} className={`studio-row${selected === id ? ' on' : ''}`} aria-pressed={selected === id} onClick={() => onSelect(id)} title={e.def.about}>
      <span className={`studio-dot ${stateOf(e)}`} title={stateOf(e) === 'code' ? tr('code written') : stateOf(e) === 'parts' ? tr('made of parts') : tr('no code yet')} />
      {dim === '3d' ? <Box className="studio-kind" /> : <Shapes className="studio-kind" />}
      <b>{e.type}</b>
      {e.own && <i className="studio-tag" title={`${tr('A type of')} ${e.own} ${tr('itself')}`}>{e.own.split('@')[1] ?? tr('take')}</i>}
      <span className="studio-count">{e.uses.length || ''}</span>
    </button>;
  };

  return <aside className="studio-rail" aria-label={tr('Components')} onKeyDown={walk}>
    <div className="studio-rail-head">
      <label className="studio-search"><Search />
        <input ref={search} type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={tr('Search components…')} aria-label={tr('Search components')}
          onKeyDown={e => { if (e.key === 'Escape') { setQuery(''); e.currentTarget.blur(); } }} />
      </label>
      <button type="button" className="studio-icon" onClick={onClose} aria-label={tr('Hide the list')} data-tooltip={tr('Hide the list')}><PanelLeftClose /></button>
    </div>
    <div className="studio-chips" role="group" aria-label={tr('Filter')}>
      {FILTERS.filter(f => (f.id !== '3d' && f.id !== '2d') || kinds.size > 1).map(f =>
        <button type="button" key={f.id} className={`studio-chip${on.has(f.id) ? ' on' : ''}`} aria-pressed={on.has(f.id)} title={tr(f.tip)} onClick={() => toggle(f.id)}>{tr(f.label)}</button>)}
      <button type="button" className={`studio-chip${on.has('scene') ? ' on' : ''}`} aria-pressed={on.has('scene')} title={tr('Placed in the scene the board has selected')} onClick={() => toggle('scene')}>{tr('Sc')} {String(scene.number).padStart(2, '0')}</button>
    </div>

    <div className="studio-list">
      <section>
        <div className="studio-group"><span>{tr('Missing / plan')} ({missing.length + planned.length})</span>
          <button type="button" className="studio-mini" disabled={busy || !missing.length} onClick={() => onWriteAll(missing)} title={tr('The component job writes the code of every missing type, one after another (about a minute each)')}><Sparkles />{tr('Write all')}</button></div>
        {planned.map(k => <button type="button" key={k.id} className={`studio-row${selected === planId(k) ? ' on' : ''}`} aria-pressed={selected === planId(k)} onClick={() => onSelect(planId(k))} title={k.means}>
          <span className="studio-dot plan" title={tr('Named by the plan: no graph has made it a component yet')} /><Shapes className="studio-kind" /><b>{k.id}</b>
          <span className="studio-count">{k.scenes.reduce((n, s) => n + s.n, 0) || ''}</span></button>)}
        {missing.map(row)}
        {!missing.length && !planned.length && <p className="studio-none">{tr('Nothing left to build')}</p>}
      </section>
      <section>
        <div className="studio-group"><span>{tr('Components')} ({others.length})</span></div>
        {others.map(row)}
        {!others.length && <p className="studio-none">{tr('No component matches')}</p>}
      </section>
    </div>
  </aside>;
}
