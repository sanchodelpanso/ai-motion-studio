import { tr } from '../i18n/index.ts';
import { useUIState } from './ui-state.tsx';
import { useEffect, useRef, type CSSProperties } from 'react';
import { durationOf, pad2, timecode, type StoryboardDoc } from './types.ts';

export const WORKSPACES = [
  { id: 'review', label: tr('Review') },
  { id: 'plan', label: tr('Plan') },
  { id: 'scenes', label: tr('All scenes') },
  { id: 'sketch', label: tr('Sketch') },
  { id: 'animatic', label: tr('2D animatic') },
  { id: 'sequence', label: tr('3D sequence') },
  { id: 'voice', label: tr('Voice-over') },
  { id: 'sound', label: tr('Sound') },
  { id: 'look', label: tr('Look & style') },
  { id: 'thumbnails', label: tr('Thumbnails') },
  { id: 'tags', label: 'Tag Explorer' },
  { id: 'final', label: tr('Final review') },
  { id: 'export', label: tr('Export') },
  { id: 'production', label: tr('Production notes') },
] as const;
export type Workspace = typeof WORKSPACES[number]['id'];

/** Roving focus keeps a tab set to one stop in the keyboard's Tab order. */
export function Tabs<T extends string>({ id, label, items, value, onChange }: {
  id: string; label: string; items: readonly { id: T; label: string }[]; value: T; onChange(value: T): void;
}) {
  return <div className="workspace-tabs" role="tablist" aria-label={label}>
    {items.map((item, index) => <button key={item.id} id={`${id}-tab-${item.id}`} role="tab"
      aria-selected={value === item.id} aria-controls={`${id}-panel-${item.id}`} tabIndex={value === item.id ? 0 : -1}
      onClick={() => onChange(item.id)} onKeyDown={e => {
        const next = e.key === 'ArrowRight' ? (index + 1) % items.length : e.key === 'ArrowLeft' ? (index + items.length - 1) % items.length
          : e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : -1;
        if (next < 0) return;
        e.preventDefault();
        onChange(items[next].id);
        document.getElementById(`${id}-tab-${items[next].id}`)?.focus();
      }}>{item.label}</button>)}
  </div>;
}

export function SceneNavigator({ doc, index, built, onSelect, statuses }: {
  statuses?: { label: string; detail: string; tone: string }[];
  doc: StoryboardDoc; index: number; built: boolean[]; onSelect(index: number): void;
}) {
  const [query, setQuery] = useUIState(doc.id, 'scene-search', '');
  const [chapter, setChapter] = useUIState(doc.id, 'scene-chapter', '', v => !v || doc.chapters.some(c => c.id === v));
  const list = useRef<HTMLDivElement>(null);
  const needle = query.trim().toLocaleLowerCase();
  const scenes = doc.scenes.map((scene, i) => ({ scene, i })).filter(({ scene, i }) =>
    (!chapter || scene.chapter === chapter) && `${pad2(i + 1)} ${scene.title} ${scene.short} ${doc.categories[scene.category]?.label}`.toLocaleLowerCase().includes(needle));
  useEffect(() => {
    const root = list.current;
    if (!root) return;
    const reveal = () => {
      const current = root.querySelector<HTMLElement>('[aria-current="true"]');
      if (!current) return;
      const a = root.getBoundingClientRect(), b = current.getBoundingClientRect();
      if (b.left < a.left) root.scrollLeft -= a.left - b.left;
      else if (b.right > a.right) root.scrollLeft += b.right - a.right;
      if (b.top < a.top) root.scrollTop -= a.top - b.top;
      else if (b.bottom > a.bottom) root.scrollTop += b.bottom - a.bottom;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(root);
    return () => observer.disconnect();
  }, [index, query, chapter]);

  return <aside className="scene-browser" aria-label={tr('Scene navigator')}>
    <div className="scene-browser-heading"><h2>{tr('Scenes')}</h2><span>{doc.scenes.length}</span></div>
    <div className="scene-search">
      <input type="search" aria-label={tr('Search scenes')} placeholder={tr('Search scenes…')} value={query} onChange={e => setQuery(e.target.value)} />
      <select aria-label={tr('Filter scenes by chapter')} value={chapter} onChange={e => setChapter(e.target.value)}>
        <option value="">{tr('All chapters')}</option>
        {doc.chapters.map((c, i) => <option key={c.id} value={c.id}>{i + 1}. {c.title}</option>)}
      </select>
    </div>
    <div className="scene-list" ref={list}>
      {scenes.map(({ scene, i }) => <button key={scene.id} className="scene-item" aria-current={i === index ? 'true' : undefined}
        title={statuses?.[i]?.detail} aria-label={`Go to scene ${i + 1}: ${scene.title}${statuses?.[i] ? `, ${statuses[i].label}` : ''}`} onClick={() => onSelect(i)} style={{ '--cat': doc.categories[scene.category]?.color } as CSSProperties}>
        <span className="scene-number">{pad2(i + 1)}</span>
        <span className="scene-copy"><strong>{scene.short || scene.title}</strong><span>{timecode(scene.start)} <span aria-hidden="true">·</span> {durationOf(scene).toFixed(1)}s{scene.hero ? tr(' · Hero') : ''}</span>{statuses?.[i] && <span className={`scene-status ${statuses[i].tone}`}>{statuses[i].label}</span>}</span>
        {!statuses && built[i] && <span className="scene-built" title={tr('Built in 3D')}>3D</span>}
      </button>)}
      {!scenes.length && <div className="scene-empty"><p>{tr('No scenes found.')}</p><button className="quiet" onClick={() => { setQuery(''); setChapter(''); }}>{tr('Clear filters')}</button></div>}
    </div>
    <div className="scene-browser-footer">{tr('Scene')} {pad2(index + 1)} {tr('of')} {doc.scenes.length}{!statuses && <span>{built.filter(Boolean).length} {tr('ready in 3D')}</span>}</div>
  </aside>;
}
