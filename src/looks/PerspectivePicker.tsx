// The perspective something is seen from (an added application, a scene re-staged), picked from a grid of small
// static diagrams (./PerspectiveDrawings.tsx) so each way of seeing reads at a glance instead of as a phrase. What
// each way means lives in ./perspectives.ts, shared with the planner, the 2D animatic and the chat. The grid floats
// over the page, so it opens whole from a narrow side panel too.
import { Aperture, ChevronDown } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.ts';
import { GROUPS, PERSPECTIVE_LIST, perspectiveOf } from './perspectives.ts';
import { Drawing } from './PerspectiveDrawings.tsx';
import PerspectiveOverview from './PerspectiveOverview.tsx';
import './perspectives.css';

/** The grid's widest and tallest, and the room it keeps from the window's edges. */
const POP_W = 640, POP_H = 560, EDGE = 8;

export default function PerspectivePicker({ value, disabled, used, usedTitle = 'Applications of this version seen this way', anyLabel = 'Any unused perspective', anyMeaning = 'Let the planner pick one the showcase has not used yet.', onChange }: {
  /** A perspective's name, as applications store it; '' for none chosen (`anyLabel`). */
  value: string;
  disabled?: boolean;
  /** How many of what is around are seen each way, by perspective id, so the ones not used yet stand out. */
  used?: Record<string, number>;
  /** What the counts in `used` are of. */
  usedTitle?: string;
  /** What choosing none means here. */
  anyLabel?: string;
  anyMeaning?: string;
  onChange(next: string): void;
}) {
  const [open, setOpen] = useState(false);
  const [overview, setOverview] = useState(false);
  const [place, setPlace] = useState<CSSProperties | null>(null);
  const root = useRef<HTMLDivElement>(null), pop = useRef<HTMLDivElement>(null);
  const label = (name: string) => (name || tr(anyLabel));
  const meaningOf = (name: string) => (name ? perspectiveOf(name)?.meaning ?? '' : anyMeaning);
  // Below the button where there is room, else above; right-aligned with it, inside the window.
  useLayoutEffect(() => {
    if (!open) { setPlace(null); return; }
    const set = () => {
      const r = root.current?.getBoundingClientRect();
      if (!r) return;
      const width = Math.min(POP_W, innerWidth - 2 * EDGE), below = innerHeight - r.bottom - 6 - EDGE, above = r.top - 6 - EDGE;
      const left = Math.max(EDGE, Math.min(r.right - width, innerWidth - width - EDGE));
      setPlace(below >= Math.min(POP_H, 320) || below >= above
        ? { left, width, top: r.bottom + 6, maxHeight: Math.min(POP_H, below) }
        : { left, width, bottom: innerHeight - r.top + 6, maxHeight: Math.min(POP_H, above) });
    };
    set();
    addEventListener('resize', set);
    addEventListener('scroll', set, true);
    return () => { removeEventListener('resize', set); removeEventListener('scroll', set, true); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { const t = e.target as Node; if (!root.current?.contains(t) && !pop.current?.contains(t)) setOpen(false); };
    // Escape gives focus back to the button that opened it, rather than leaving it on a tile that is gone.
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); root.current?.querySelector<HTMLButtonElement>('button')?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc, true); };
  }, [open]);
  // The picked tile takes focus once the grid is placed, so arrows and Enter work straight away.
  const placed = !!place;
  useEffect(() => { if (placed) pop.current?.querySelector<HTMLButtonElement>('.pp-tile[aria-selected="true"]')?.focus(); }, [placed]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  // Arrows move between tiles as they are laid out: up and down to the nearest tile of the row above or below,
  // across the group headings.
  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const tiles = [...(pop.current?.querySelectorAll<HTMLButtonElement>('.pp-tile') ?? [])];
    const at = tiles.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    let next = at;
    if (e.key === 'ArrowRight') next = at + 1;
    else if (e.key === 'ArrowLeft') next = at - 1;
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const down = e.key === 'ArrowDown', here = tiles[at].getBoundingClientRect();
      const boxes = tiles.map((t, i) => ({ i, b: t.getBoundingClientRect() })).filter(({ b }) => (down ? b.top > here.top + 4 : b.top < here.top - 4));
      if (boxes.length) {
        const row = down ? Math.min(...boxes.map(x => x.b.top)) : Math.max(...boxes.map(x => x.b.top));
        next = boxes.filter(x => Math.abs(x.b.top - row) < 4).sort((a, b) => Math.abs(a.b.left - here.left) - Math.abs(b.b.left - here.left))[0].i;
      }
    } else return;
    e.preventDefault();
    tiles[Math.min(tiles.length - 1, Math.max(0, next))].focus();
  };
  const pick = (name: string) => { onChange(name); setOpen(false); };
  const tile = (name: string, id: string) => (
    <button key={id || 'any'} type="button" role="option" aria-selected={name === value} className="pp-tile"
      title={tr(meaningOf(name))} onClick={() => pick(name)}>
      <Drawing id={id} />
      {!!used?.[id] && <span className="pp-used" title={tr(usedTitle)}>×{used[id]}</span>}
      <span className="pp-name">{label(name)}</span>
      <span className="pp-meaning">{tr(meaningOf(name))}</span>
    </button>
  );
  return (
    <div className="pp" ref={root}>
      <button type="button" className="pp-button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open}
        aria-label={`${tr('Perspective')}: ${label(value)}`} title={tr(meaningOf(value))} onClick={() => setOpen(o => !o)}>
        <Drawing id={value} className="pp-thumb" />
        <span>{label(value)}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      <button type="button" className="pp-all" onClick={() => { setOpen(false); setOverview(true); }}
        title={tr('All perspectives: what each one shows, and its @reference for the chat')} aria-label={tr('All perspectives')}>
        <Aperture size={15} aria-hidden="true" />
      </button>
      {open && place && createPortal(
        <div className="pp-pop" ref={pop} style={place} role="listbox" aria-label={tr('Perspective')} onKeyDown={move}>
          {tile('', '')}
          {GROUPS.map(g => (
            <div key={g.id} className="pp-group" role="group" aria-label={tr(g.label)}>
              <div className="pp-group-head" aria-hidden="true">{tr(g.label)}<span>{tr(g.hint)}</span></div>
              {PERSPECTIVE_LIST.filter(p => p.group === g.id).map(p => tile(p.name, p.id))}
            </div>
          ))}
        </div>,
        root.current?.closest('.sb') ?? document.body,
      )}
      {overview && <PerspectiveOverview used={used} usedTitle={usedTitle} onClose={() => setOverview(false)} />}
    </div>
  );
}
