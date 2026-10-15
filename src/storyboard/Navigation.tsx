import { tr } from '../i18n/index.ts';
import { useUIState } from './ui-state.tsx';
import { useLayoutEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { durationOf, pad2, timecode, type StoryboardDoc } from './types.ts';
import { show3d } from './features.ts';

export const WORKSPACES = [
  { id: 'editor', label: tr('Editor') },
  { id: 'plan', label: tr('Plan') },
  { id: 'sketch', label: tr('Sketch') },
  { id: 'animatic', label: tr('2D animatic') },
  { id: 'sequence', label: tr('3D sequence') },
  { id: 'voice', label: tr('Voice-over') },
  { id: 'sound', label: tr('Sound') },
  { id: 'look', label: tr('Look & style') },
  { id: 'objects', label: tr('Objects') },
  { id: 'assets', label: tr('Assets') },
  { id: 'thumbnails', label: tr('Thumbnails') },
  { id: 'tags', label: 'Tag Explorer' },
  { id: 'final', label: tr('Final review') },
  { id: 'export', label: tr('Export') },
  { id: 'production', label: tr('Production notes') },
  { id: 'history', label: tr('History') },
  { id: 'technical', label: tr('Technical details') },
] as const;
export type Workspace = typeof WORKSPACES[number]['id'];
/** The workspaces that show: the 3D sequence only with the 3D features on. */
export const shownWorkspaces = () => WORKSPACES.filter(w => show3d() || w.id !== 'sequence');

const WORKSPACE_ICONS: Record<Workspace, ReactNode> = {
  plan: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V2h6v2M9 9h6M9 13h6M9 17h4" /></>,
  sketch: <><path d="m4 16-1 5 5-1L20 8l-4-4ZM13 7l4 4M3 21h18" /></>,
  animatic: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4m-7-7-4 3 4 3Z" /></>,
  sequence: <path d="m12 2 9 5v10l-9 5-9-5V7Zm-9 5 9 5 9-5M12 12v10" />,
  voice: <><rect x="9" y="2" width="6" height="13" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" /></>,
  sound: <path d="M3 10v4M7 6v12M12 3v18M17 6v12M21 10v4" />,
  look: <><path d="M21 12a9 9 0 1 0-9 9h1a2 2 0 0 0 1-3.7 1.8 1.8 0 0 1 1-3.3h4a2 2 0 0 0 2-2Z" /><circle cx="7" cy="10" r=".8" /><circle cx="10" cy="6.5" r=".8" /><circle cx="15" cy="7" r=".8" /></>,
  objects: <><path d="m12 2 8.5 4.9v9.8L12 21.6l-8.5-4.9V6.9Z" /><path d="m3.5 6.9 8.5 4.9 8.5-4.9M12 11.8v9.8" /></>,
  assets: <><rect x="3" y="7" width="14" height="14" rx="2" /><path d="M7 3h12a2 2 0 0 1 2 2v12M3 17l4-4 3 3 3-4 4 5" /></>,
  thumbnails: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8" cy="9" r="1.5" /><path d="m3 17 5-5 4 4 4-5 5 6" /></>,
  tags: <><path d="M3 3h8l10 10-8 8L3 11Z" /><circle cx="7.5" cy="7.5" r="1" /></>,
  editor: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M3 14.5h18M8 4v5M14 9v5.5M10.5 14.5V20" /></>,
  final: <><path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6Zm-4 10 3 3 5-6" /></>,
  export: <path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" />,
  production: <><path d="M5 3h14v13l-5 5H5Zm9 18v-5h5M8 7h8M8 11h8" /></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 3" /></>,
  technical: <><path d="m8 5-6 7 6 7m8-14 6 7-6 7M14 3l-4 18" /></>,
};

/** Compact workspace tabs; the separate tooltip stays outside the scrolling rail. */
export function WorkspaceRail({ value, onChange, boardTitle, detailsOpen }: { value: Workspace; onChange(value: Workspace): void; boardTitle: string; detailsOpen: boolean }) {
  const [tip, setTip] = useState<{ id: string; label: string; top: number; left: number } | null>(null);
  const showTip = (button: HTMLButtonElement, item: { id: string; label: string }) => {
    const rect = button.getBoundingClientRect();
    setTip({ ...item, top: Math.min(window.innerHeight - 24, Math.max(76, rect.top + rect.height / 2)), left: rect.right + 12 });
  };
  const items = shownWorkspaces();
  return <div className="workspace-rail">
    <div className="workspace-rail-board">
      <button type="button" className="storyboard-details-toggle" aria-label={tr('About this storyboard')} aria-haspopup="dialog" aria-expanded={detailsOpen}
        aria-controls="storyboard-details" popoverTarget="storyboard-details"
        onMouseEnter={e => showTip(e.currentTarget, { id: 'board', label: boardTitle })} onMouseLeave={() => setTip(null)}
        onFocus={e => showTip(e.currentTarget, { id: 'board', label: boardTitle })} onBlur={() => setTip(null)}
        onClick={() => setTip(null)} onKeyDown={e => { if (e.key === 'Escape') setTip(null); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M3 9h18M9 9v12M13 13h4M13 17h4" /></svg>
      </button>
    </div>
    <div className="workspace-rail-tabs" role="tablist" aria-label={tr('Storyboard workspaces')} aria-orientation="vertical" onScroll={e => {
      const focused = document.activeElement;
      const item = items.find(w => focused?.id === `workspace-tab-${w.id}`);
      if (item && focused instanceof HTMLButtonElement && e.currentTarget.contains(focused)) showTip(focused, item);
      else setTip(null);
    }}>
      {items.map((item, index) => <button key={item.id} type="button" role="tab" id={`workspace-tab-${item.id}`}
        aria-label={item.label} aria-selected={value === item.id} aria-controls={`workspace-panel-${item.id}`}
        aria-describedby={tip?.id === item.id ? 'workspace-rail-tooltip' : undefined} tabIndex={value === item.id ? 0 : -1}
        onMouseEnter={e => showTip(e.currentTarget, item)} onMouseLeave={() => setTip(null)}
        onFocus={e => showTip(e.currentTarget, item)} onBlur={() => setTip(null)}
        onClick={() => onChange(item.id)} onKeyDown={e => {
          if (e.key === 'Escape') { setTip(null); return; }
          const next = e.key === 'ArrowDown' ? (index + 1) % items.length
            : e.key === 'ArrowUp' ? (index + items.length - 1) % items.length
              : e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : -1;
          if (next < 0) return;
          e.preventDefault();
          onChange(items[next].id);
          document.getElementById(`workspace-tab-${items[next].id}`)?.focus({ preventScroll: true });
          document.getElementById(`workspace-tab-${items[next].id}`)?.scrollIntoView({ block: 'nearest' });
        }}>
        <svg viewBox="0 0 24 24" aria-hidden="true">{WORKSPACE_ICONS[item.id]}</svg>
      </button>)}
    </div>
    {tip && !detailsOpen && <span id="workspace-rail-tooltip" role="tooltip" className="workspace-rail-tooltip" style={{ top: tip.top, left: tip.left }}>{tip.label}</span>}
  </div>;
}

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

/** A workspace's views as tabs (when it has several), the buttons that open its side panels, and what it holds as a tooltip on ⓘ. */
export function ViewToolbar<T extends string>({ tabs, lead, help, helpLabel, children }: {
  tabs?: { id: string; label: string; items: readonly { id: T; label: string }[]; value: T; onChange(value: T): void };
  /** What sits on the left when the workspace has no views: a line saying where it stands. */
  lead?: ReactNode;
  help: string; helpLabel: string; children?: ReactNode;
}) {
  return <div className={`view-toolbar${tabs || lead || children ? '' : ' bare'}`}>
    {tabs ? <Tabs<T> {...tabs} /> : lead ? <div className="view-toolbar-lead">{lead}</div> : <span />}
    <div className="view-toolbar-actions">
      {children}
      <button type="button" className="view-help" aria-label={helpLabel} data-tooltip={help}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.25" /><path d="M10 9.25v4M10 6.5h.01" /></svg>
      </button>
    </div>
  </div>;
}

/** Opens a side panel: its icon and name, then a pulse while it works or a count waiting in it. */
export function PanelToggle({ panel, open, onToggle, icon, label, busy, busyTitle, count, countTitle }: {
  panel: string; open: boolean; onToggle(): void; icon: ReactNode; label: string;
  busy?: boolean; busyTitle?: string; count?: number; countTitle?: string;
}) {
  return <button type="button" className="panel-toggle" aria-expanded={open} aria-controls={panel} onClick={onToggle}>
    <svg viewBox="0 0 20 20" aria-hidden="true">{icon}</svg>
    {label}
    {busy ? <span className="panel-toggle-busy" title={busyTitle} /> : count ? <span className="panel-toggle-count" title={countTitle}>{count}</span> : null}
  </button>;
}

/**
 * A panel on the right, over the workspace: what it belongs to, its name and a close button, then its content.
 * Hidden rather than unmounted when closed, so work it follows keeps being followed.
 */
export function SidePanel({ id, kicker, title, open, onClose, closeLabel, anchored, children }: {
  id: string; kicker: string; title: string; open: boolean; onClose(): void; closeLabel: string;
  /** Opens as a popover just below the button that toggles it, as tall as its content, rather than down the right edge. */
  anchored?: boolean;
  children: ReactNode;
}) {
  const [at, setAt] = useState<CSSProperties>();
  useLayoutEffect(() => {
    if (!anchored || !open) return;
    const place = () => {
      const r = document.querySelector(`[aria-controls="${id}"]`)?.getBoundingClientRect();
      setAt(r && r.width ? { top: r.bottom + 6, right: Math.max(8, window.innerWidth - r.right) } : undefined);
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [anchored, open, id]);
  return <aside id={id} className={`scene-comments tool-panel${anchored ? ' popover' : ''}`} style={anchored ? at : undefined} aria-labelledby={`${id}-h`} hidden={!open}>
    <div className="comments-head"><div><p className="scene-block-label">{kicker}</p><h3 id={`${id}-h`}>{title}</h3></div>
      <button className="comments-close" aria-label={closeLabel} title={closeLabel} onClick={onClose}>×</button></div>
    {children}
  </aside>;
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
