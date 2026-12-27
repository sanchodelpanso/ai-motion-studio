// Split view: two storyboards side by side, to compare videos (episodes of one series, a redo beside its first cut).
// storyboard.html?board=<left>&split=<right> lays out two panes; each is the whole board page in a frame of its own
// (?pane=left|right), so its player, timeline and panels lay out for the pane's width and play on their own clock.
// A pane's top row picks its board (its series first) or closes it, which leaves the other one as the page.
import { useEffect, useRef, useState } from 'react';
import { Columns2, X } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { boardApi, type Series, type StoryboardSummary } from './api.ts';
import { recentBoards } from './recent.ts';

type Side = 'left' | 'right';
const RATIO_KEY = 'cs-motion.split.ratio';
const params = () => new URLSearchParams(location.search);

/**
 * What one pane says to the other, through the split page: a comment on one side asks the other for an area to refer
 * to (pick), and gets back a picture of it and a reference line (ref), or nothing (ref-cancel); pick-cancel withdraws the ask.
 */
export type SplitMessage = { kind: 'pick' } | { kind: 'pick-cancel' } | { kind: 'ref'; image: string; text: string } | { kind: 'ref-cancel' };
/** Sends a message to the other pane (nothing outside a split). */
export const splitSend = (msg: SplitMessage) => { if (paneSide()) parent.postMessage({ split: 'relay', side: paneSide(), msg }, location.origin); };
/** Listens for the other pane's messages; returns how to stop. */
export function onSplitMessage(fn: (m: SplitMessage) => void) {
  if (!paneSide()) return () => {};
  const on = (e: MessageEvent) => { if (e.origin === location.origin && e.source === parent && e.data?.splitRelay) fn(e.data.splitRelay as SplitMessage); };
  addEventListener('message', on);
  return () => removeEventListener('message', on);
}

/**
 * An area of a frame as a reference picture: the whole frame with the area outlined, and the area up close beside it,
 * at the frame's height (as the area card's Copy makes it).
 */
export function areaPicture(source: CanvasImageSource, W: number, H: number, [x, y, w, h]: [number, number, number, number]): Promise<Blob> {
  const whole = document.createElement('canvas');
  whole.width = W; whole.height = H;
  const g = whole.getContext('2d')!;
  g.drawImage(source, 0, 0, W, H);
  const crop = document.createElement('canvas'), k = Math.min(2, 1200 / Math.max(w * W, h * H, 1));
  crop.width = Math.max(1, Math.round(w * W * k)); crop.height = Math.max(1, Math.round(h * H * k));
  crop.getContext('2d')!.drawImage(whole, x * W, y * H, w * W, h * H, 0, 0, crop.width, crop.height);
  g.strokeStyle = '#00b8d9'; g.lineWidth = Math.max(3, W / 320);
  g.strokeRect(x * W, y * H, w * W, h * H);
  const gap = 16, cw = Math.round(crop.width * H / crop.height), both = document.createElement('canvas');
  both.width = W + gap + cw; both.height = H;
  const b = both.getContext('2d')!;
  b.fillStyle = '#ffffff'; b.fillRect(0, 0, both.width, both.height);
  b.drawImage(whole, 0, 0); b.drawImage(crop, W + gap, 0, cw, H);
  return new Promise((ok, no) => both.toBlob(x => (x ? ok(x) : no(new Error(tr('The frame could not be captured.')))), 'image/png'));
}

/** Set in a pane's frame: which side it is. */
export const paneSide = (): Side | null => { const p = params().get('pane'); return p === 'left' || p === 'right' ? p : null; };

/** The board page's address, on a tab when one is known. */
const boardHref = (board: string, extra: Record<string, string> = {}) => {
  const q = new URLSearchParams({ board, ...extra });
  return `/storyboard.html?${q}`;
};

/** The board a split opens beside `name`: the next in its series (or the one before), else the last one opened. */
async function partnerOf(name: string): Promise<string | null> {
  const series = await boardApi.series().catch(() => [] as Series[]);
  const s = series.find(x => x.boards.includes(name));
  if (s) { const i = s.boards.indexOf(name); const n = s.boards[i + 1] ?? s.boards[i - 1]; if (n) return n; }
  return recentBoards().find(o => o.name !== name)?.name ?? (await boardApi.list().catch(() => [])).find(b => b.name !== name)?.name ?? null;
}

/** The top bar's icon that opens the split, with this board on the left. */
export function SplitButton({ name }: { name: string }) {
  const [busy, setBusy] = useState(false);
  return <button type="button" className="btn split-open" disabled={busy} aria-label={tr('Split view')}
    title={tr('Split view: another storyboard beside this one, to compare them (the next in its series first)')}
    onClick={async () => {
      setBusy(true);
      const other = await partnerOf(name);
      setBusy(false);
      if (!other) return;
      const tab = params().get('tab');
      location.href = boardHref(name, { split: other, ...(tab && { tab }) });
    }}><Columns2 className="glyph" /></button>;
}

/** The two panes, side by side, with a divider that drags. */
export function SplitPage({ left, right }: { left: string; right: string }) {
  const [boards, setBoards] = useState<Record<Side, string>>({ left, right });
  const [ratio, setRatio] = useState(() => { const r = Number(localStorage.getItem(RATIO_KEY)); return r > .15 && r < .85 ? r : .5; });
  const [dragging, setDragging] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const frames = { left: useRef<HTMLIFrameElement>(null), right: useRef<HTMLIFrameElement>(null) };
  // Each frame opens once on the tab the page was on; after that a pane moves itself, and says so.
  const [srcs] = useState(() => {
    const tab = params().get('tab');
    const src = (side: Side, b: string) => boardHref(b, { pane: side, ...(tab && { tab }) });
    return { left: src('left', left), right: src('right', right) };
  });

  useEffect(() => { document.title = tr('Split view'); }, []);
  // The address keeps both boards, so a reload or a copied link opens the same comparison.
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set('board', boards.left); url.searchParams.set('split', boards.right);
    history.replaceState(history.state, '', url);
  }, [boards]);

  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== location.origin) return;
      const m = e.data as { split?: 'board' | 'close' | 'relay'; side?: Side; board?: string };
      if (!m?.split || (m.side !== 'left' && m.side !== 'right')) return;
      if (m.split === 'relay') { frames[m.side === 'left' ? 'right' : 'left'].current?.contentWindow?.postMessage({ splitRelay: (e.data as { msg: unknown }).msg }, location.origin); return; }
      if (m.split === 'board' && m.board) setBoards(b => ({ ...b, [m.side!]: m.board! }));
      if (m.split === 'close') {
        // what stays becomes the page, on the tab its pane was on
        const keep: Side = m.side === 'left' ? 'right' : 'left';
        let tab: string | null = null;
        try { tab = new URL(frames[keep].current!.contentWindow!.location.href).searchParams.get('tab'); } catch { /* not loaded yet */ }
        location.href = boardHref(boards[keep], tab ? { tab } : {});
      }
    };
    addEventListener('message', on);
    return () => removeEventListener('message', on);
  }, [boards]);

  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !root.current) return;
    const r = root.current.getBoundingClientRect();
    setRatio(Math.min(.85, Math.max(.15, (e.clientX - r.left) / r.width)));
  };
  const drop = () => { if (!dragging) return; setDragging(false); localStorage.setItem(RATIO_KEY, String(ratio)); };

  return <div className={`split-view${dragging ? ' dragging' : ''}`} ref={root} style={{ gridTemplateColumns: `${ratio}fr 6px ${1 - ratio}fr` }}>
    <iframe ref={frames.left} src={srcs.left} title={tr('Left storyboard')} />
    <div className="split-divider" role="separator" aria-orientation="vertical" title={tr('Drag to resize; double-click for half and half')}
      onPointerDown={drag} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}
      onDoubleClick={() => { setRatio(.5); localStorage.setItem(RATIO_KEY, '.5'); }} />
    <iframe ref={frames.right} src={srcs.right} title={tr('Right storyboard')} />
  </div>;
}

/** A pane's top row, in place of the page's top bar: which board it shows (its series first), and close. */
export function PaneBar({ name, side, children }: { name: string; side: Side; children?: React.ReactNode }) {
  const [list, setList] = useState<StoryboardSummary[]>([]);
  const [series, setSeries] = useState<Series[]>([]);
  useEffect(() => {
    void boardApi.list().then(setList).catch(() => {});
    void boardApi.series().then(setSeries).catch(() => {});
  }, []);
  const title = (b: string) => list.find(x => x.name === b)?.title ?? b;
  const inSeries = new Set(series.flatMap(s => s.boards));
  const mine = series.find(s => s.boards.includes(name));
  const ordered = [...(mine ? [mine] : []), ...series.filter(s => s !== mine)];
  const rest = list.filter(b => !inSeries.has(b.name) && !b.error);
  const post = (m: object) => parent.postMessage({ ...m, side }, location.origin);
  const pick = (board: string) => {
    if (board === name) return;
    post({ split: 'board', board });
    const url = new URL(location.href);
    url.searchParams.set('board', board);
    location.href = url.toString();
  };
  return <header className="topbar pane-bar">
    <select value={name} onChange={e => pick(e.target.value)} aria-label={tr('Storyboard in this pane')} title={title(name)}>
      {!list.some(b => b.name === name) && <option value={name}>{name}</option>}
      {ordered.map(s => <optgroup key={s.id} label={s.title}>
        {s.boards.map(b => <option key={b} value={b}>{title(b)}</option>)}
      </optgroup>)}
      {!!rest.length && <optgroup label={tr('Not in a series')}>
        {rest.map(b => <option key={b.name} value={b.name}>{b.title}</option>)}
      </optgroup>}
    </select>
    <div className="spacer" />
    {children}
    <button type="button" className="btn" onClick={() => post({ split: 'close' })} aria-label={tr('Close this side')}
      title={tr('Close this side: the other storyboard fills the window')}><X className="glyph" /></button>
  </header>;
}
