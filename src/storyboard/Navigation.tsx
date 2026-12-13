import { tr } from '../i18n/index.ts';
import { Fragment, createElement, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { durationOf, pad2, timecode, type StoryboardDoc } from './types.ts';
import { show3d } from './features.ts';
import { LayoutDashboard, AudioLines, ClipboardList, Diamond, Sparkles, Download, Film, GraduationCap, History, Info, Palette, PanelsTopLeft, X, type LucideIcon } from 'lucide-react';

export const WORKSPACES = [
  { id: 'overview', label: tr('Overview') },
  { id: 'lesson', label: tr('Lesson') },
  { id: 'plan', label: tr('Plan') },
  { id: 'sketch', label: tr('Stills') },
  { id: 'animatic', label: tr('2D animatic') },
  { id: 'motion', label: tr('Motion graph') },
  { id: 'sequence', label: tr('3D sequence') },
  { id: 'voice', label: tr('Voice-over') },
  { id: 'sound', label: tr('Music & effects') },
  { id: 'look', label: tr('Look & style') },
  { id: 'objects', label: tr('Objects') },
  { id: 'assets', label: tr('Assets') },
  { id: 'thumbnails', label: tr('Thumbnails') },
  { id: 'tags', label: 'YouTube' },
  { id: 'shorts', label: tr('Shorts') },
  { id: 'final', label: tr('Final review') },
  { id: 'export', label: tr('Export') },
  { id: 'production', label: tr('Production notes') },
  { id: 'history', label: tr('History') },
  { id: 'technical', label: tr('Technical details') },
] as const;
export type Workspace = typeof WORKSPACES[number]['id'];
/** The workspaces of a lesson board (showcases/PLAN.md): the lesson first, then what builds its stage, then its export. */
const LESSON_WORKSPACES: readonly Workspace[] = ['lesson', 'plan', 'motion', 'look', 'objects', 'assets', 'export', 'history', 'technical'];
/**
 * The workspaces that show: the 3D sequence only with the 3D features on; on a lesson board its own, on a video's
 * all but the lesson. Without a board (an address read before it loads), every one that could.
 */
export const shownWorkspaces = (doc?: Pick<StoryboardDoc, 'kind'>) => WORKSPACES.filter(w => (show3d() || w.id !== 'sequence')
  && (!doc || (doc.kind === 'lesson' ? LESSON_WORKSPACES.includes(w.id) : w.id !== 'lesson')));

/**
 * The rail's entries: each a part of making the video, its pages shown as tabs in the page's title row. Opening an
 * entry opens the page last used in it. About (notes, history, technical) is kept at the rail's foot.
 */
export const HUBS: readonly { id: string; label: string; icon: LucideIcon; members: readonly Workspace[] }[] = [
  { id: 'overview', label: tr('Overview'), icon: LayoutDashboard, members: ['overview'] },
  { id: 'lesson', label: tr('Lesson'), icon: GraduationCap, members: ['lesson'] },
  { id: 'plan', label: tr('Plan'), icon: ClipboardList, members: ['plan'] },
  { id: 'scenes', label: tr('Scenes'), icon: Film, members: ['animatic', 'motion', 'sketch', 'sequence'] },
  { id: 'sound', label: tr('Sound'), icon: AudioLines, members: ['voice', 'sound'] },
  { id: 'look', label: tr('Look'), icon: Palette, members: ['look', 'objects', 'assets'] },
  { id: 'publish', label: tr('Publish'), icon: Download, members: ['final', 'thumbnails', 'tags', 'shorts', 'export'] },
  { id: 'about', label: tr('About'), icon: Info, members: ['production', 'history', 'technical'] },
];
export const hubOf = (w: Workspace) => HUBS.find(h => h.members.includes(w)) ?? HUBS[1];
/** The page each entry opens: the one last used in it, else its first. */
const LAST_KEY = 'storyboard-hub-last';
const lastIn = (hub: string): Workspace | undefined => { try { return JSON.parse(localStorage.getItem(LAST_KEY) ?? '{}')[hub]; } catch { return undefined; } };
export function rememberWorkspace(w: Workspace) {
  try { const all = JSON.parse(localStorage.getItem(LAST_KEY) ?? '{}'); all[hubOf(w).id] = w; localStorage.setItem(LAST_KEY, JSON.stringify(all)); } catch { /* storage off: always the first page */ }
}

/** Compact workspace tabs; the separate tooltip stays outside the scrolling rail. It shows for a mouse and the keyboard, never after a tap. */
export function WorkspaceRail({ value, onChange, boardTitle, detailsOpen, doc }: { value: Workspace; onChange(value: Workspace): void; boardTitle: string; detailsOpen: boolean; doc: Pick<StoryboardDoc, 'kind'> }) {
  const [tip, setTip] = useState<{ id: string; label: string; top: number; left: number } | null>(null);
  const showTip = (button: HTMLButtonElement, item: { id: string; label: string }) => {
    const rect = button.getBoundingClientRect();
    setTip({ ...item, top: Math.min(window.innerHeight - 24, Math.max(76, rect.top + rect.height / 2)), left: rect.right + 12 });
  };
  const shown = shownWorkspaces(doc).map(w => w.id);
  // The entries with a page on this board, each with the pages it shows.
  const items = HUBS.map(h => ({ ...h, pages: h.members.filter(m => shown.includes(m)) })).filter(h => h.pages.length);
  const current = hubOf(value).id;
  return <div className="workspace-rail">
    <div className="workspace-rail-board">
      <button type="button" className="storyboard-details-toggle" aria-label={tr('About this storyboard')} aria-haspopup="dialog" aria-expanded={detailsOpen}
        aria-controls="storyboard-details" popoverTarget="storyboard-details"
        onPointerEnter={e => e.pointerType === 'mouse' && showTip(e.currentTarget, { id: 'board', label: boardTitle })} onPointerLeave={() => setTip(null)}
        onFocus={e => e.currentTarget.matches(':focus-visible') && showTip(e.currentTarget, { id: 'board', label: boardTitle })} onBlur={() => setTip(null)}
        onClick={() => setTip(null)} onKeyDown={e => { if (e.key === 'Escape') setTip(null); }}>
        <PanelsTopLeft />
      </button>
    </div>
    <div className="workspace-rail-tabs" role="tablist" aria-label={tr('Storyboard workspaces')} aria-orientation="vertical" data-activate="manual" onScroll={e => {
      const focused = document.activeElement;
      const item = items.find(w => focused?.id === `workspace-hub-${w.id}`);
      if (item && focused instanceof HTMLButtonElement && e.currentTarget.contains(focused)) showTip(focused, item);
      else setTip(null);
    }}>
      {items.map(item => <Fragment key={item.id}>{item.id === 'about' && <span role="separator" className="workspace-rail-sep last" />}<button type="button" role="tab" id={`workspace-hub-${item.id}`}
        aria-label={item.label} aria-selected={current === item.id} tabIndex={current === item.id ? 0 : -1}
        aria-describedby={tip?.id === item.id ? 'workspace-rail-tooltip' : undefined}
        onPointerEnter={e => e.pointerType === 'mouse' && showTip(e.currentTarget, item)} onPointerLeave={() => setTip(null)}
        onFocus={e => e.currentTarget.matches(':focus-visible') && showTip(e.currentTarget, item)} onBlur={() => setTip(null)}
        onClick={() => { const last = lastIn(item.id); onChange(last && item.pages.includes(last) ? last : item.pages[0]); }} onKeyDown={e => { if (e.key === 'Escape') setTip(null); }}>
        {createElement(item.icon)}
      </button></Fragment>)}
    </div>
    {tip && !detailsOpen && <span id="workspace-rail-tooltip" role="tooltip" className="workspace-rail-tooltip" style={{ top: tip.top, left: tip.left }}>{tip.label}</span>}
  </div>;
}

/** The page's title: its entry's pages as tabs when it has several (the panels name these tabs), else the page's name. */
export function WorkspaceTitle({ value, onChange, doc }: { value: Workspace; onChange(value: Workspace): void; doc: Pick<StoryboardDoc, 'kind'> }) {
  const shown = shownWorkspaces(doc);
  const pages = hubOf(value).members.flatMap(m => shown.filter(w => w.id === m));
  if (pages.length < 2) return <h1 id={`workspace-tab-${value}`}>{shown.find(w => w.id === value)?.label}</h1>;
  return <nav className="workspace-title" role="tablist" aria-label={hubOf(value).label}>
    {pages.map(w => <button key={w.id} type="button" role="tab" id={`workspace-tab-${w.id}`} aria-selected={w.id === value} aria-controls={`workspace-panel-${w.id}`}
      tabIndex={w.id === value ? 0 : -1} onClick={() => onChange(w.id)}>{w.label}</button>)}
  </nav>;
}

/** A set of tabs: a click opens one. */
export function Tabs<T extends string>({ id, label, items, value, onChange }: {
  id: string; label: string; items: readonly { id: T; label: string }[]; value: T; onChange(value: T): void;
}) {
  return <div className="workspace-tabs" role="tablist" aria-label={label}>
    {items.map(item => <button key={item.id} id={`${id}-tab-${item.id}`} role="tab"
      aria-selected={value === item.id} aria-controls={`${id}-panel-${item.id}`} tabIndex={value === item.id ? 0 : -1}
      onClick={() => onChange(item.id)}>{item.label}</button>)}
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
      <HelpButton label={helpLabel} help={help} />
    </div>
  </div>;
}

/** A workspace's ⓘ: what it is and what its buttons do, on hover, and as its description for screen readers. */
export function HelpButton({ label, help }: { label: string; help: string }) {
  const id = useId();
  return <><button type="button" className="view-help" aria-label={label} aria-describedby={id} data-tooltip={help}><Info /></button>
    <span id={id} hidden>{help}</span></>;
}

/** Opens a side panel: its icon and name, then a pulse while it works or a count waiting in it. */
export function PanelToggle({ panel, open, onToggle, icon, label, busy, busyTitle, count, countTitle, iconOnly }: {
  panel: string; open: boolean; onToggle(): void; icon: ReactNode; label: string;
  busy?: boolean; busyTitle?: string; count?: number; countTitle?: string;
  /** Just its icon, its label as its tooltip (and its name for screen readers). */
  iconOnly?: boolean;
}) {
  return <button type="button" className={`panel-toggle${iconOnly ? ' head-icon' : ''}`} aria-expanded={open} aria-controls={panel} onClick={onToggle}
    {...(iconOnly && { 'aria-label': label, 'data-tooltip': label })}>
    {icon}
    {!iconOnly && label}
    {busy ? <span className="panel-toggle-busy" title={busyTitle} /> : count ? <span className="panel-toggle-count" title={countTitle}>{count}</span> : null}
  </button>;
}

/**
 * A panel on the right, over the workspace: what it belongs to, its name and a close button, then its content.
 * Hidden rather than unmounted when closed, so work it follows keeps being followed.
 */
export function SidePanel({ id, kicker, title, open, onClose, closeLabel, anchored, docked, children }: {
  id: string; kicker: string; title: string; open: boolean; onClose(): void; closeLabel: string;
  /** Opens as a popover just below the button that toggles it, as tall as its content, rather than down the right edge. */
  anchored?: boolean;
  /** Sits in the layout beside what it is about (the player), rather than over the workspace. */
  docked?: boolean;
  children: ReactNode;
}) {
  const [at, setAt] = useState<CSSProperties>();
  const toggle = () => document.querySelector<HTMLElement>(`[aria-controls="${id}"]`);
  const was = useRef(open);
  useEffect(() => {
    if (open && !was.current && document.activeElement === toggle()) document.getElementById(`${id}-h`)?.focus();
    was.current = open;
  }, [open, id]);
  const close = () => { const back = toggle(); onClose(); back?.focus(); };
  useLayoutEffect(() => {
    if (!anchored || !open) return;
    const place = () => {
      const r = document.querySelector(`[aria-controls="${id}"]`)?.getBoundingClientRect();
      if (!r || !r.width) return setAt(undefined);
      // As tall as its content, never past the bottom of the window, scrolling inside; with little room left below its
      // button, it opens from the top of the window instead.
      const top = window.innerHeight - r.bottom - 18 < 480 ? 62 : r.bottom + 6;
      setAt({ top, right: Math.max(8, window.innerWidth - r.right), maxHeight: window.innerHeight - top - 12 });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [anchored, open, id]);
  return <aside id={id} className={docked ? 'stage-aside dock-panel tool-panel' : `scene-comments tool-panel${anchored ? ' popover' : ''}`} style={anchored ? at : undefined} aria-labelledby={`${id}-h`} hidden={!open}
    onKeyDown={(e: ReactKeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.stopPropagation(); close(); } }}>
    {docked ? <div className="stage-aside-head"><p className="field-label" id={`${id}-h`} tabIndex={-1}>{title}</p>
      <button type="button" className="comments-close" aria-label={closeLabel} title={closeLabel} onClick={close}><X className="glyph" /></button></div>
    : <div className="comments-head"><div><p className="scene-block-label">{kicker}</p><h3 id={`${id}-h`} tabIndex={-1}>{title}</h3></div>
      <button type="button" className="comments-close" aria-label={closeLabel} title={closeLabel} onClick={close}><X className="glyph" /></button></div>}
    {children}
  </aside>;
}

/** A chip in the right half of the strip opens its tooltip leftwards, so it stays on screen. */
function flipTip(e: { currentTarget: HTMLElement }) {
  const chip = e.currentTarget, strip = chip.closest('.scene-strip')!.getBoundingClientRect(), r = chip.getBoundingClientRect();
  chip.dataset.tip = r.left + r.width / 2 > strip.left + strip.width / 2 ? 'left' : 'right';
}

export type SceneStatus = { label: string; detail: string; tone: string };

/**
 * The scenes as a strip of chips above the workspace, each with what it says about the scene in this workspace
 * and a coloured line for its tone. The chips run in one row by chapter.
 */
export function SceneStrip({ doc, index, onSelect, statuses, marks, counts, onCount, chapterAction, chapterTools }: {
  doc: StoryboardDoc; index: number; onSelect(index: number): void;
  /** What each scene is in this workspace; left out (for all or for one), a chip says its time and length. */
  statuses?: (SceneStatus | undefined)[];
  /** Per scene, a short mark on its chip and why (a scene in a look of its own); none where left out. */
  marks?: (string | undefined)[];
  /** Per scene, a count on its chip and what it counts (review suggestions waiting); none where left out. */
  counts?: ({ n: number; label: string } | undefined)[];
  /** A click on a chip's count rather than the rest of it: the scene is selected and what it counts shown. */
  onCount?(index: number): void;
  /** A small icon on each chapter's name, and what it does: drawing the chapter freestyle, in the 2D animatic. */
  chapterAction?: { label: string; onClick(chapter: string): void };
  /** More on a chapter's name, before that icon: the chapter's draft and how it plays, in the 2D animatic. */
  chapterTools?(chapter: string): ReactNode;
}) {
  // The chips run in one row, by chapter, moved sideways under a clipped view: by the wheel, by dragging, and to
  // put the scene in hand in the middle. No scrollbar, so the tooltips below the chips are not clipped.
  const groups: { chapter?: StoryboardDoc['chapters'][number]; n: number; first: number; scenes: number[] }[] = [];
  doc.scenes.forEach((scene, i) => {
    const last = groups.at(-1);
    if (last && doc.scenes[last.first].chapter === scene.chapter) last.scenes.push(i);
    else {
      const at = doc.chapters.findIndex(c => c.id === scene.chapter);
      groups.push({ chapter: doc.chapters[at], n: at + 1, first: i, scenes: [i] });
    }
  });
  const view = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null);
  // The offset is written to the row itself, not kept in state: a wheel tick re-rendering every chip and its tooltip
  // dropped frames. Only the fades at the ends are state, and they change only when the row reaches or leaves an end.
  const x = useRef(0), room = useRef(0);
  const [ends, setEnds] = useState({ left: false, right: false });
  const dragged = useRef(false);
  // Eased only when it moves to a scene; the wheel and a drag move it as the hand does.
  const moveTo = (v: number, glide: boolean) => {
    const t = track.current;
    if (!t) return;
    x.current = Math.min(0, Math.max(-room.current, v));
    t.classList.toggle('glide', glide);
    t.style.transform = `translateX(${x.current}px)`;
    const left = x.current < 0, right = x.current > -room.current;
    setEnds(e => (e.left === left && e.right === right ? e : { left, right }));
  };
  // The scene in hand, in the middle of the row.
  const centre = () => {
    const chip = track.current?.querySelectorAll<HTMLElement>('.chip')[index], t = track.current, v = view.current;
    if (!chip || !t || !v) return;
    const at = chip.getBoundingClientRect().left - t.getBoundingClientRect().left + chip.offsetWidth / 2;
    moveTo(v.clientWidth / 2 - at, true);
  };
  const centreNow = useRef(centre);
  centreNow.current = centre;
  useLayoutEffect(() => {
    const measure = () => {
      room.current = Math.max(0, (track.current?.scrollWidth ?? 0) - (view.current?.clientWidth ?? 0));
      centreNow.current();
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (view.current) ro.observe(view.current);
    if (track.current) ro.observe(track.current);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(centre, [index]);
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const wheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d || !room.current) return;
      e.preventDefault();
      moveTo(x.current - d, false);
    };
    v.addEventListener('wheel', wheel, { passive: false });
    return () => v.removeEventListener('wheel', wheel);
  }, []);
  const reveal = (e: ReactFocusEvent) => {
    const v = view.current?.getBoundingClientRect(), r = (e.target as HTMLElement).getBoundingClientRect();
    if (!v || (r.left >= v.left && r.right <= v.right)) return;
    moveTo(x.current + v.left + v.width / 2 - (r.left + r.width / 2), true);
  };
  const grab = (e: ReactPointerEvent) => {
    if (e.button !== 0 || !room.current) return;
    const from = e.clientX, start = x.current;
    dragged.current = false;
    const move = (m: PointerEvent) => {
      if (!dragged.current && Math.abs(m.clientX - from) < 4) return;
      dragged.current = true;
      moveTo(start + m.clientX - from, false);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      // The click that ends a drag is swallowed; the next one is not.
      setTimeout(() => { dragged.current = false; });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  return <nav className="scene-strip" aria-label={tr('Scenes')}>
    <div className={`scene-strip-view${ends.left ? ' more-left' : ''}${ends.right ? ' more-right' : ''}`} ref={view}
      onPointerDown={grab} onClickCapture={e => { if (dragged.current) { e.stopPropagation(); e.preventDefault(); } }}>
      <div className="seq-shots scene-strip-chips" ref={track} role="group" aria-label={tr('Scenes')} onFocus={reveal}>
        {groups.map(g => <div key={`${g.first}-${g.chapter?.id ?? ''}`} className="scene-chapter" role="group" aria-label={g.chapter ? `${tr('Chapter')} ${g.n}: ${g.chapter.title}` : undefined}>
          {g.chapter && <span className="scene-chapter-head">
            <span className="scene-chapter-name" title={g.chapter.title}><span className="n">{g.n}</span> {g.chapter.name}</span>
            {chapterTools?.(g.chapter.id)}
            {chapterAction && <button type="button" className="scene-chapter-action" title={`${chapterAction.label}: ${g.chapter.title}`} aria-label={`${chapterAction.label}: ${g.chapter.title}`}
              onClick={() => chapterAction.onClick(g.chapter!.id)}><Sparkles className="glyph" /></button>}
          </span>}
          <div className="scene-chapter-chips">
            {g.scenes.map(i => {
              const scene = doc.scenes[i];
              const st = statuses?.[i];
              const more = st?.detail.split(' · ').filter(x => x && !st.label.split(' · ').includes(x)) ?? [];
              return <button key={scene.id} type="button" className={`chip${st ? ` ${st.tone}` : ''}`} aria-pressed={i === index}
                aria-describedby={`scene-tip-${scene.id}`} style={{ '--cat': doc.categories[scene.category]?.color } as CSSProperties}
                onMouseEnter={flipTip} onFocus={flipTip} onClick={e => onCount && counts?.[i] && (e.target as HTMLElement).closest('.chip-count') ? onCount(i) : onSelect(i)}>
                <span className="n">{pad2(i + 1)}</span>{scene.short || scene.title}{marks?.[i] && <span className="chip-mark" aria-hidden="true"><Diamond className="glyph filled" /></span>}
                {counts?.[i] && <span className="chip-count" aria-hidden="true">{counts[i].n}</span>}
                <span className="chip-tip" role="tooltip" id={`scene-tip-${scene.id}`}>
                  <strong>{pad2(i + 1)} {scene.title}</strong>
                  {marks?.[i] && <span>{marks[i]}</span>}
                  {counts?.[i] && <span>{counts[i].label}</span>}
                  {st && <span className={`chip-status ${st.tone}`}>{st.label}</span>}
                  {more.map(x => <span key={x}>{x}</span>)}
                  <span className="when">{timecode(scene.start)}–{timecode(scene.end)} · {durationOf(scene).toFixed(1)}s{scene.hero ? tr(' · Hero') : ''}</span>
                </span>
              </button>;
            })}
          </div>
        </div>)}
      </div>
    </div>
  </nav>;
}

/**
 * A page with nothing to show yet: what goes here, in a line, and the one thing to do next. It sits where the page's
 * content would, centred, so a blank page always says why it is blank.
 */
export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: { label: string; onClick(): void } }) {
  return <div className="empty-state" role="status">
    {icon && <span className="empty-state-icon" aria-hidden="true">{icon}</span>}
    <h2>{title}</h2>
    {children && <p>{children}</p>}
    {action && <button type="button" className="go" onClick={action.onClick}>{action.label}</button>}
  </div>;
}
