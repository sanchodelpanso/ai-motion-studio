import { tr } from '../i18n/index.ts';
import { useUIState } from './ui-state.tsx';
import { type CSSProperties } from 'react';
import { durationOf, pad2, timecode, type StoryboardDoc } from './types.ts';

export const WORKSPACES = [
  { id: 'review', label: tr('Review') },
  { id: 'plan', label: tr('Plan') },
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

/** A chip in the right half of the strip opens its tooltip leftwards, so it stays on screen. */
function flipTip(e: { currentTarget: HTMLElement }) {
  const chip = e.currentTarget, strip = chip.parentElement!.getBoundingClientRect(), r = chip.getBoundingClientRect();
  chip.dataset.tip = r.left + r.width / 2 > strip.left + strip.width / 2 ? 'left' : 'right';
}

export type SceneStatus = { label: string; detail: string; tone: string };

/**
 * The scenes as a strip of chips above the workspace, each with what it says about the scene in this workspace
 * and a coloured line for its tone. Collapsed, it keeps the scene in hand and steps to its neighbours.
 */
export function SceneStrip({ doc, index, onSelect, statuses, summary }: {
  doc: StoryboardDoc; index: number; onSelect(index: number): void;
  /** What each scene is in this workspace; left out, a chip says its time and length. */
  statuses?: SceneStatus[];
  summary?: string;
}) {
  const [open, setOpen] = useUIState(doc.id, 'section.scene-strip', true);
  const s = doc.scenes[index];
  const ready = statuses?.filter(x => x.tone === 'ready').length ?? 0;
  const left = statuses ? statuses.length - ready : 0;
  const line = summary ?? (statuses ? `${ready} ${tr('of')} ${doc.scenes.length} ${tr('ready')}${left ? ` · ${left} ${tr('to do')}` : ''}` : `${doc.scenes.length} ${tr('scenes')}`);
  return <nav className={`scene-strip${open ? '' : ' closed'}`} aria-label={tr('Scenes')}>
    <div className="scene-strip-head">
      <button type="button" className="scene-strip-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span aria-hidden="true" className="chev">›</span>
        <strong>{tr('Scenes')}</strong>
        <span className="hint">{line}</span>
      </button>
      <span className="scene-strip-here"><span className="n">{pad2(index + 1)}</span> {s.short || s.title}</span>
      <span className="scene-strip-step">
        <button type="button" className="quiet" disabled={index === 0} aria-label={tr('Previous scene')} onClick={() => onSelect(index - 1)}>‹</button>
        <button type="button" className="quiet" disabled={index === doc.scenes.length - 1} aria-label={tr('Next scene')} onClick={() => onSelect(index + 1)}>›</button>
      </span>
    </div>
    {open && <div className="seq-shots scene-strip-chips" role="group" aria-label={tr('Scenes')}>
      {doc.scenes.map((scene, i) => {
        const st = statuses?.[i];
        const more = st?.detail.split(' · ').filter(x => x && !st.label.split(' · ').includes(x)) ?? [];
        return <button key={scene.id} type="button" className={`chip${st ? ` ${st.tone}` : ''}`} aria-pressed={i === index}
          aria-describedby={`scene-tip-${scene.id}`} style={{ '--cat': doc.categories[scene.category]?.color } as CSSProperties}
          onMouseEnter={flipTip} onFocus={flipTip} onClick={() => onSelect(i)}>
          <span className="n">{pad2(i + 1)}</span>{scene.short || scene.title}
          <span className="chip-tip" role="tooltip" id={`scene-tip-${scene.id}`}>
            <strong>{pad2(i + 1)} {scene.title}</strong>
            {st && <span className={`chip-status ${st.tone}`}>{st.label}</span>}
            {more.map(x => <span key={x}>{x}</span>)}
            <span className="when">{timecode(scene.start)}–{timecode(scene.end)} · {durationOf(scene).toFixed(1)}s{scene.hero ? tr(' · Hero') : ''}</span>
          </span>
        </button>;
      })}
    </div>}
  </nav>;
}
