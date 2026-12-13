// The storyboards page: every storyboard as a card with a picture of it, the ones opened lately first, so the creator
// gets back to where they were in one click. Making, importing and deleting storyboards happen here; a board opens
// on the tab it was last on. Series (tools/series-store.ts) group boards into their own sections, in series order.
import TitleEditor from './TitleEditor.tsx';
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { ChevronRight, Ellipsis, FolderPlus, LayoutGrid, List as ListIcon } from 'lucide-react';
import { lang, tr, trn } from '../i18n/index.ts';
import { SettingsMenu, TopBar } from './AppChrome.tsx';
import { motionScene } from '../mg/playback.ts';
import type { AnimaticScene } from './animatic.ts';
import { boardApi, type Series, type StoryboardSummary } from './api.ts';
import { loadAssetImages } from './asset-images.ts';
import { show3d } from './features.ts';
import { WORKSPACES } from './Navigation.tsx';
import { useBoardJob } from './NewStoryboard.tsx';
import { forgetBoard, recentBoards } from './recent.ts';
import { SKETCH_FONTS } from './sketches/index.ts';
import { compileThumbnail } from './thumbnail.ts';
import { MAX_BOARD_TITLE, checkStoryboard, frameSize, type StoryboardDoc } from './types.ts';
import { readUI } from './ui-state.tsx';
import { upgradeStoryboard } from './upgrade.ts';

/** Cards in the Recent row. */
const RECENT = 4;
/** Which storyboards the page shows: all, the videos, or the interactive ones (lessons, explorable demos); kept on this computer. */
type Kind = 'all' | 'video' | 'interactive';
const KIND_KEY = 'cs-motion.boards.kind';
const KINDS: { id: Kind; label: string }[] = [{ id: 'all', label: tr('All') }, { id: 'video', label: tr('Video') }, { id: 'interactive', label: tr('Interactive') }];
const kindOf = (b: StoryboardSummary): Exclude<Kind, 'all'> => b.kind === 'lesson' ? 'interactive' : 'video';
const keptKind = (): Kind => { try { const k = localStorage.getItem(KIND_KEY); return KINDS.some(x => x.id === k) ? k as Kind : 'all'; } catch { return 'all'; } };
/** How the library below Recent is shown, and in what order: kept in this browser. */
type Layout = 'list' | 'grid';
type Sort = 'edited' | 'title' | 'length';
const LAYOUT_KEY = 'cs-motion.boards.layout', SORT_KEY = 'cs-motion.boards.sort', FOLDED_KEY = 'cs-motion.boards.folded';
const kept = <T extends string>(key: string, ok: readonly T[], fallback: T): T => { try { const v = localStorage.getItem(key) as T; return ok.includes(v) ? v : fallback; } catch { return fallback; } };
const keep = (key: string, v: string) => { try { localStorage.setItem(key, v); } catch { /* not kept */ } };
const SORTS: { id: Sort; label: string }[] = [{ id: 'edited', label: tr('Last edited') }, { id: 'title', label: tr('Title') }, { id: 'length', label: tr('Length') }];
const sorter = (sort: Sort) => (a: StoryboardSummary, b: StoryboardSummary) => sort === 'title' ? a.title.localeCompare(b.title)
  : sort === 'length' ? (b.duration ?? 0) - (a.duration ?? 0) || a.title.localeCompare(b.title)
  : (b.updated ?? 0) - (a.updated ?? 0) || a.title.localeCompare(b.title);
const boardUrl = (name: string) => `/storyboard.html?board=${encodeURIComponent(name)}`;

// How long ago, in the interface language (not the system's): "5 min. ago", "5 мин. назад".
const relative = new Intl.RelativeTimeFormat(lang, { numeric: 'auto', style: 'short' });
const ago = (at: number) => {
  const s = (Date.now() - at) / 1000;
  if (s < 60) return tr('just now');
  if (s < 3600) return relative.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return relative.format(-Math.round(s / 3600), 'hour');
  if (s < 86400 * 30) return relative.format(-Math.round(s / 86400), 'day');
  return new Date(at).toLocaleDateString(lang, { month: 'short', day: 'numeric', year: 'numeric' });
};
const length = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

// A card's picture: drawn here once from what the server says to draw, kept in this browser until that changes.
const PREVIEW_KEY = (name: string) => `cs-motion.board-preview.v1.${name}`;
function keptPreview(b: StoryboardSummary): string | null {
  if (!b.preview) return null;
  try { const v = JSON.parse(localStorage.getItem(PREVIEW_KEY(b.name)) ?? 'null'); return v?.key === b.preview && typeof v.url === 'string' ? v.url : null; } catch { return null; }
}
/** One drawing at a time, so a page of cards does not stall the page. */
let drawing: Promise<unknown> = Promise.resolve();
const fonts = () => Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined);
function drawPreview(b: StoryboardSummary): Promise<string | null> {
  const run = drawing.then(async () => {
    const p = await boardApi.preview(b.name).catch(() => null);
    if (!p) return null;
    await fonts();
    let scene: Pick<AnimaticScene, 'frame'> | null;
    if ('motion' in p) {
      // a take of the motion graph: its pictures loaded first, as a drawing cannot wait for them
      await loadAssetImages(p).catch(() => undefined);
      await document.fonts?.ready;
      try { scene = motionScene(p.motion); } catch { return null; }
    } else scene = compileThumbnail(p.style, p.code);
    if (!scene) return null;
    // in the board's frame (a vertical board's card shows its tall picture whole)
    const frame: [number, number] = ('motion' in p && p.motion.frame) || [1600, 900], [sw, sh] = frameSize(frame, 640);
    const full = document.createElement('canvas'), small = document.createElement('canvas');
    [full.width, full.height] = frame; small.width = sw; small.height = sh;
    try { scene.frame(full.getContext('2d')!, p.s, p.d, null); } catch { return null; }
    small.getContext('2d')!.drawImage(full, 0, 0, sw, sh);
    const url = small.toDataURL('image/jpeg', 0.82);
    try { localStorage.setItem(PREVIEW_KEY(b.name), JSON.stringify({ key: b.preview, url })); } catch { /* storage full: drawn again next time */ }
    return url;
  });
  drawing = run.catch(() => undefined);
  return run;
}

function Preview({ board }: { board: StoryboardSummary }) {
  const [url, setUrl] = useState(() => keptPreview(board));
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setUrl(keptPreview(board));
    if (keptPreview(board) || !board.preview || !box.current) return;
    let alive = true;
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      drawPreview(board).then(u => { if (alive && u) setUrl(u); }, () => undefined);
    }, { rootMargin: '300px' });
    seen.observe(box.current);
    return () => { alive = false; seen.disconnect(); };
  }, [board.name, board.preview]);
  return <div className="board-card-picture" ref={box}>
    {url ? <img src={url} alt="" /> : <span className="board-card-blank" aria-hidden="true">{board.title.trim().charAt(0).toUpperCase()}</span>}
  </div>;
}

/** The tab a board opens on: the one it was left on, on this computer. */
const lastTab = (name: string) => WORKSPACES.find(w => w.id === readUI<string>(name, 'workspace', ''))?.label;

/** Where a card sits in its series, and how to move it there; `place` is its number, from 1. */
interface InSeries { place: number; count: number; move(by: -1 | 1): void; leave(): void }

function BoardCard({ board, opened, onDelete, onRename, onSeries, inSeries, seriesTitle }: {
  board: StoryboardSummary; opened?: number; onDelete(): void; onRename(title: string): Promise<unknown>;
  /** Opens the series picker for this board. */
  onSeries(): void;
  /** Set on a card shown in its series' section. */
  inSeries?: InSeries;
  /** The series it belongs to, said on cards shown outside that section (Recent, search results). */
  seriesTitle?: string;
}) {
  const [renaming, setRenaming] = useState(false);
  const tab = opened ? lastTab(board.name) : undefined;
  const close = (e: MouseEvent) => { (e.currentTarget.closest('details') as HTMLDetailsElement).open = false; };
  // Its numbers, each its own column in the list (blank ones keep their place there), joined with dots on a card.
  const meta: [string, string][] = [
    ['place', inSeries ? `${inSeries.place}/${inSeries.count}` : ''],
    ['scenes', trn(board.scenes, '{n} scene', '{n} scenes')],
    ['length', board.duration ? length(board.duration) : ''],
    ['when', opened ? tr('opened {when}', { when: ago(opened) }) : board.updated ? tr('edited {when}', { when: ago(board.updated) }) : ''],
  ];
  return <li className="board-card">
    {(() => {
      const content = <>
      <Preview board={board} />
      <span className="board-card-text">
        {renaming ? <TitleEditor value={board.title} onSave={onRename} onDone={() => setRenaming(false)} /> : <strong>{board.title}</strong>}
        {board.kicker && <span className="board-card-kicker">{board.kicker}</span>}
        {seriesTitle && !inSeries && <span className="board-card-series">{seriesTitle}</span>}
        <span className="board-card-meta">{meta.map(([k, v]) => <span key={k} className={`m-${k}${v ? '' : ' blank'}`}>{v}</span>)}</span>
        {tab && <span className="board-card-tab">{tr('Opens in')} {tab}</span>}
        {board.error && <span className="error">{board.error}</span>}
      </span>
      </>;
      // Being renamed, the card is no link: a click in its title field must not open the storyboard.
      return renaming ? <div className="board-card-link">{content}</div> : <a className="board-card-link" href={boardUrl(board.name)}>{content}</a>;
    })()}
    <details className="dropdown board-card-menu">
      <summary aria-label={`${tr('Actions for')} ${board.title}`} title={tr('More')}>
        <Ellipsis />
      </summary>
      <div className="board-actions-menu">
        <a className="btn" href={boardUrl(board.name)}>{tr('Open')}</a>
        <a className="btn" href={boardUrl(board.name)} target="_blank" rel="noreferrer">{tr('Open in a new tab')}</a>
        <button type="button" className="btn" onClick={e => { close(e); setRenaming(true); }}>{tr('Rename…')}</button>
        <button type="button" className="btn" onClick={e => { close(e); onSeries(); }} title={tr('Put it in a series, move it to another, or take it out')}>{tr('Series…')}</button>
        {inSeries && <>
          <button type="button" className="btn" disabled={inSeries.place === 1} onClick={e => { close(e); inSeries.move(-1); }}>{tr('Move earlier')}</button>
          <button type="button" className="btn" disabled={inSeries.place === inSeries.count} onClick={e => { close(e); inSeries.move(1); }}>{tr('Move later')}</button>
          <button type="button" className="btn" onClick={e => { close(e); inSeries.leave(); }}>{tr('Take out of the series')}</button>
        </>}
        <button type="button" className="btn danger" onClick={e => { close(e); onDelete(); }}>{tr('Delete storyboard…')}</button>
      </div>
    </details>
  </li>;
}

/** What the series dialog is open for: a new series, renaming one, or choosing a board's series. */
type SeriesAsk = { mode: 'new' } | { mode: 'rename'; series: Series } | { mode: 'pick'; board: StoryboardSummary };

function SeriesDialog({ ask, series, onClose, onDone }: { ask: SeriesAsk; series: Series[]; onClose(): void; onDone(): Promise<unknown> }) {
  const current = ask.mode === 'pick' ? series.find(s => s.boards.includes(ask.board.name))?.id ?? '' : '';
  /** pick: the series chosen ('' none, 'new' a new one by the title typed). */
  const [choice, setChoice] = useState<string>(ask.mode === 'pick' ? current || (series.length ? '' : 'new') : 'new');
  const [title, setTitle] = useState(ask.mode === 'rename' ? ask.series.title : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const naming = ask.mode !== 'pick' || choice === 'new';
  const ready = !busy && (naming ? !!title.trim() : ask.mode === 'pick' && choice !== current);
  const save = async () => {
    if (!ready) return;
    setBusy(true); setError('');
    try {
      if (ask.mode === 'new') await boardApi.newSeries(title.trim());
      else if (ask.mode === 'rename') await boardApi.patchSeries(ask.series.id, { title: title.trim() });
      else if (choice === 'new') await boardApi.newSeries(title.trim(), [ask.board.name]);
      else if (choice) { const to = series.find(s => s.id === choice)!; await boardApi.patchSeries(to.id, { boards: [...to.boards, ask.board.name] }); }
      else { const from = series.find(s => s.id === current)!; await boardApi.patchSeries(from.id, { boards: from.boards.filter(b => b !== ask.board.name) }); }
      await onDone();
      onClose();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  const heading = ask.mode === 'new' ? tr('New series') : ask.mode === 'rename' ? tr('Rename series') : tr('Series for “{title}”', { title: ask.board.title });
  return <div className="modal-backdrop" onPointerDown={e => { if (e.target === e.currentTarget && !busy) onClose(); }}>
    <form className="modal series-dialog" role="dialog" aria-label={heading} onSubmit={e => { e.preventDefault(); void save(); }}
      onKeyDown={e => { if (e.key === 'Escape' && !busy) onClose(); }}>
      <header><h2>{heading}</h2></header>
      {ask.mode === 'pick' && <div className="series-choices" role="radiogroup" aria-label={tr('Series')}>
        <label className="check"><input type="radio" name="series" checked={choice === ''} disabled={busy} onChange={() => setChoice('')} />{tr('Not in a series')}</label>
        {series.map(s => <label key={s.id} className="check"><input type="radio" name="series" checked={choice === s.id} disabled={busy} onChange={() => setChoice(s.id)} />
          {s.title}<span className="series-choice-n">{trn(s.boards.length, '{n} storyboard', '{n} storyboards')}</span></label>)}
        <label className="check"><input type="radio" name="series" checked={choice === 'new'} disabled={busy} onChange={() => setChoice('new')} />{tr('A new series…')}</label>
      </div>}
      {naming && <label>{tr('Title')}<input autoFocus value={title} maxLength={MAX_BOARD_TITLE} placeholder={tr('e.g. Statistics for Finance')} disabled={busy}
        onFocus={e => e.currentTarget.select()} onChange={e => setTitle(e.target.value)} /></label>}
      {ask.mode === 'new' && <small>{tr('A series groups storyboards on this page, in their order. Add storyboards to it from each card\'s menu, with Series….')}</small>}
      {error && <p className="error" role="alert">{error}</p>}
      <footer><span />
        <span><button type="button" className="quiet" disabled={busy} onClick={onClose}>{tr('Cancel')}</button>{' '}
          <button type="submit" className="go" disabled={!ready}>{busy ? tr('Saving…') : ask.mode === 'new' || choice === 'new' ? tr('Make the series') : tr('Save')}</button></span>
      </footer>
    </form>
  </div>;
}

/** A series' heading row: its title, how many boards and how long they run together, and its menu. */
function SeriesHead({ series, boards, folded, onFold, onRename, onDelete }: { series: Series; boards: StoryboardSummary[]; folded: boolean; onFold(): void; onRename(): void; onDelete(): void }) {
  const total = boards.reduce((t, b) => t + (b.duration ?? 0), 0);
  const close = (e: MouseEvent) => { (e.currentTarget.closest('details') as HTMLDetailsElement).open = false; };
  return <div className="series-head">
    <h2 id={`series-${series.id}`}><button type="button" className="series-fold" aria-expanded={!folded} onClick={onFold} title={series.plan ? `${tr('Plan')}: ${series.plan}` : undefined}>
      <ChevronRight className="series-chev" aria-hidden="true" />{series.title}<span className="series-n">{trn(series.boards.length, '{n} storyboard', '{n} storyboards')}{total ? ` · ${length(total)}` : ''}</span></button></h2>
    <details className="dropdown board-card-menu series-menu">
      <summary aria-label={`${tr('Actions for')} ${series.title}`} title={tr('More')}><Ellipsis /></summary>
      <div className="board-actions-menu">
        <button type="button" className="btn" onClick={e => { close(e); onRename(); }}>{tr('Rename…')}</button>
        <button type="button" className="btn danger" onClick={e => { close(e); onDelete(); }}>{tr('Delete series…')}</button>
      </div>
    </details>
  </div>;
}

/** Deleting takes what was made for the storyboard with it (tools/storyboard-delete.ts), so the question says what that is. */
async function confirmDelete(doc: StoryboardDoc): Promise<boolean> {
  return confirm(tr('Delete “{title}”?\n\nThis permanently deletes the storyboard and everything made for it on this computer: its drawings, voice-over, music and sound effects, asset pictures, source files, look tests, WebGL rerenders, Blender projects and renders, and its plan history. Exported videos in renders/video stay. You can’t undo this.', { title: doc.title }));
}

export default function StoryboardsPage() {
  const [boards, setBoards] = useState<StoryboardSummary[] | null>(null);
  const [query, setQuery] = useState('');
  const [kind, setKindState] = useState<Kind>(keptKind);
  const setKind = (k: Kind) => { setKindState(k); try { localStorage.setItem(KIND_KEY, k); } catch { /* not kept */ } };
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const [series, setSeries] = useState<Series[]>([]);
  const [seriesAsk, setSeriesAsk] = useState<SeriesAsk | null>(null);
  const [layout, setLayoutState] = useState<Layout>(() => kept(LAYOUT_KEY, ['list', 'grid'] as const, 'list'));
  const [sort, setSortState] = useState<Sort>(() => kept(SORT_KEY, ['edited', 'title', 'length'] as const, 'edited'));
  const setLayout = (v: Layout) => { setLayoutState(v); keep(LAYOUT_KEY, v); };
  const setSort = (v: Sort) => { setSortState(v); keep(SORT_KEY, v); };
  const [folded, setFolded] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(FOLDED_KEY) ?? '[]'); } catch { return []; } });
  const fold = (id: string) => setFolded(f => { const next = f.includes(id) ? f.filter(x => x !== id) : [...f, id]; keep(FOLDED_KEY, JSON.stringify(next)); return next; });
  const load = useCallback(() => Promise.all([
    boardApi.list().then(setBoards, e => setError((e as Error).message)),
    boardApi.series().then(setSeries, e => setError((e as Error).message)),
  ]), []);
  useEffect(() => { load(); }, [load]);
  // A storyboard being written from a prompt joins the list when it is saved.
  useBoardJob(useCallback(() => { load(); }, [load]));

  const counts = useMemo(() => {
    const n: Record<Kind, number> = { all: 0, video: 0, interactive: 0 };
    for (const b of boards ?? []) { n.all++; n[kindOf(b)]++; }
    return n;
  }, [boards]);
  const ofKind = useCallback((b: StoryboardSummary) => kind === 'all' || kindOf(b) === kind, [kind]);
  const recent = useMemo(() => {
    const by = new Map((boards ?? []).filter(ofKind).map(b => [b.name, b]));
    return recentBoards().flatMap(o => by.has(o.name) ? [{ board: by.get(o.name)!, at: o.at }] : []).slice(0, RECENT);
  }, [boards, ofKind]);
  /** Each board's series. */
  const seriesOf = useMemo(() => new Map(series.flatMap(s => s.boards.map(b => [b, s] as const))), [series]);
  // Searching lists every match together; otherwise boards in a series show in its section, not here.
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...(boards ?? [])].filter(b => ofKind(b) && (q ? `${b.title} ${b.kicker ?? ''} ${seriesOf.get(b.name)?.title ?? ''}`.toLowerCase().includes(q) : !seriesOf.has(b.name)))
      .sort(sorter(sort));
  }, [boards, query, ofKind, seriesOf, sort]);
  /** The series sections: each with its boards of the kind shown, in series order. An empty series shows under All only. */
  const groups = useMemo(() => {
    const by = new Map((boards ?? []).map(b => [b.name, b]));
    return series.map(s => ({ series: s, boards: s.boards.flatMap(n => by.get(n) ?? []).filter(ofKind) }))
      .filter(g => g.boards.length || kind === 'all');
  }, [boards, series, ofKind, kind]);
  const moveIn = async (s: Series, name: string, by: -1 | 1) => {
    const list = [...s.boards], at = list.indexOf(name), to = at + by;
    if (at < 0 || to < 0 || to >= list.length) return;
    [list[at], list[to]] = [list[to], list[at]];
    setError('');
    try { await boardApi.patchSeries(s.id, { boards: list }); await load(); } catch (e) { setError((e as Error).message); }
  };
  const leave = async (s: Series, name: string) => {
    setError('');
    try { await boardApi.patchSeries(s.id, { boards: s.boards.filter(b => b !== name) }); await load(); } catch (e) { setError((e as Error).message); }
  };
  const removeSeries = async (s: Series) => {
    if (!confirm(tr('Delete the series “{title}”? Its storyboards stay, outside any series.', { title: s.title }))) return;
    setError('');
    try { await boardApi.removeSeries(s.id); await load(); } catch (e) { setError((e as Error).message); }
  };
  const card = (b: StoryboardSummary, extra: { opened?: number; inSeries?: InSeries } = {}) =>
    <BoardCard key={b.name} board={b} {...extra} seriesTitle={seriesOf.get(b.name)?.title} onDelete={() => remove(b)} onRename={title => rename(b, title)} onSeries={() => setSeriesAsk({ mode: 'pick', board: b })} />;

  const rename = async (b: StoryboardSummary, title: string) => { await boardApi.patch(b.name, { title }); await load(); };
  const remove = async (b: StoryboardSummary) => {
    setError('');
    try {
      if (!(await confirmDelete(await boardApi.read(b.name)))) return;
      await boardApi.remove(b.name);
      forgetBoard(b.name);
      try { localStorage.removeItem(PREVIEW_KEY(b.name)); } catch { /* nothing kept */ }
      await load();
    } catch (e) { setError((e as Error).message); }
  };
  /** New lesson's title box (null: closed), and whether the lesson is being made. */
  const [lessonTitle, setLessonTitle] = useState<string | null>(null);
  const [makingLesson, setMakingLesson] = useState(false);
  /** A lesson board from the template (tools/storyboard-api/lesson.ts), opened on its Lesson workspace. */
  const newLesson = async () => {
    const title = lessonTitle?.trim();
    if (!title) return;
    setMakingLesson(true); setError('');
    try {
      const res = await fetch('/api/storyboards-new/lesson', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) });
      const body = await res.json() as { id?: string; error?: string };
      if (!res.ok || !body.id) throw new Error(body.error ?? res.statusText);
      location.href = `${boardUrl(body.id)}&tab=lesson`;
    } catch (e) { setError((e as Error).message); setMakingLesson(false); setLessonTitle(null); }
  };
  const [importing, setImporting] = useState(false);
  /** A project file (Export project, tools/project-export.ts): the board with what was made for it. */
  const importProject = async (f: File) => {
    setImporting(true);
    try {
      let done = await boardApi.importProject(f);
      if ('exists' in done) {
        if (!confirm(tr('Replace “{title}” with the one in the project file? What this computer has of the parts the project carries is replaced; library looks and reference pictures already here stay.', { title: done.title }))) { await boardApi.dropUpload(done.upload); return; }
        done = await boardApi.importProject(null, { upload: done.upload });
        if ('exists' in done) throw new Error(tr('The storyboard is still here: try again.'));
      }
      if (done.kept.length) alert(`${tr('Imported. Kept as this computer has them:')}\n\n${done.kept.slice(0, 12).map(k => `${k.file}: ${k.why}`).join('\n')}${done.kept.length > 12 ? `\n… ${done.kept.length - 12}` : ''}`);
      location.href = boardUrl(done.board);
    } finally { setImporting(false); }
  };
  const importFile = async (f: File) => {
    setError('');
    try {
      if (/\.zip$/i.test(f.name) || f.type === 'application/zip') return await importProject(f);
      // Match the server import path: old narration strings become stable parts before validation.
      const { doc: next, errors } = checkStoryboard(upgradeStoryboard(JSON.parse(await f.text())));
      if (!next) throw new Error(`Not a storyboard: ${errors.slice(0, 4).join(' ')}`);
      if (boards?.some(b => b.name === next.id) && !confirm(tr('Replace “{title}” with the imported file? The look and the shots of scenes that are still in it carry over.', { title: next.title }))) return;
      await boardApi.import(next);
      location.href = boardUrl(next.id);
    } catch (e) { setError((e as Error).message); }
  };

  return <div className="sb">
    <TopBar section="storyboards" engine>
      <div className="spacer" />
      <SettingsMenu />
    </TopBar>
    <main className="wrap boards-page">
      <div className="boards-head">
        <h1>{tr('Storyboards')}</h1>
        <div className="seg-btns boards-kind" role="radiogroup" aria-label={tr('Show')}>
          {KINDS.map(k => <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} disabled={!boards?.length} onClick={() => setKind(k.id)}>
            {k.label}{boards ? <span className="boards-kind-n">{counts[k.id]}</span> : null}</button>)}
        </div>
        {!!boards?.length && <input type="search" className="boards-search" value={query} onChange={e => setQuery(e.target.value)} placeholder={tr('Search storyboards')} aria-label={tr('Search storyboards')} />}
        <div className="spacer" />
        <button type="button" className="quiet" disabled={importing} onClick={() => file.current?.click()} title={tr('A storyboard JSON file, or a project file made with Export project')}>{importing ? tr('Importing…') : tr('Import storyboard…')}</button>
        <button type="button" className="quiet icon-btn boards-new-series" disabled={!boards} onClick={() => setSeriesAsk({ mode: 'new' })} aria-label={tr('New series')} title={tr('New series: storyboards shown together in their order, such as a playlist or a course')}><FolderPlus /></button>
        <button type="button" className="quiet" onClick={() => setLessonTitle('')} title={tr('An interactive lesson: steps a learner works through on a 3D stage, played in the browser')}>{tr('New lesson')}</button>
        <a className="go" href="/new-storyboard.html" title={tr('Write a new storyboard from a description of the video')}>{tr('New storyboard')}</a>
      </div>
      {lessonTitle !== null && <div className="modal-backdrop" onPointerDown={e => { if (e.target === e.currentTarget && !makingLesson) setLessonTitle(null); }}>
        <form className="modal" role="dialog" aria-label={tr('New lesson')} onSubmit={e => { e.preventDefault(); void newLesson(); }}>
          <header><h2>{tr('New lesson')}</h2></header>
          <label>{tr('Title')}<input autoFocus value={lessonTitle} maxLength={120} placeholder={tr('e.g. Demystifying Aperture')} disabled={makingLesson}
            onChange={e => setLessonTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Escape' && !makingLesson) setLessonTitle(null); }} /></label>
          <small>{tr('It starts as one step on an empty stage in the Optical Daylight look. Build it from there with the chat: steps are the board\'s scenes, what the learner does is in lesson.json.')}</small>
          <footer><span />
            <span><button type="button" className="quiet" disabled={makingLesson} onClick={() => setLessonTitle(null)}>{tr('Cancel')}</button>{' '}
              <button type="submit" className="go" disabled={!lessonTitle.trim() || makingLesson}>{makingLesson ? tr('Making…') : tr('Make the lesson')}</button></span>
          </footer>
        </form>
      </div>}
      {seriesAsk && <SeriesDialog ask={seriesAsk} series={series} onClose={() => setSeriesAsk(null)} onDone={load} />}
      <input ref={file} type="file" accept="application/json,.json,application/zip,.zip" hidden onChange={e => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ''; }} />
      {error && <p className="error" role="alert">{error}</p>}
      {!boards ? (error ? null : <p className="hint">{tr('Loading…')}</p>)
        : !boards.length ? <div className="empty">
          <h2>{tr('No storyboard yet')}</h2>
          <p>{show3d() ? tr('Write one from a description of the video, or import a storyboard JSON file: the plan for a video, scene by scene, with timing, narration, camera, visuals and motion. Each scene can then be built as a 3D shot.')
            : tr('Write one from a description of the video, or import a storyboard JSON file: the plan for a video, scene by scene, with timing, narration, camera, visuals and motion.')}</p>
        </div>
        : <>
          {!query && !!recent.length && <section className="boards-section" aria-labelledby="recent-h">
            <h2 id="recent-h">{tr('Recent')}</h2>
            <ul className="boards-grid recent">{recent.map(r => card(r.board, { opened: r.at }))}</ul>
          </section>}
          {/* the library: every board, in its series or not, as a list or as cards */}
          <div className="boards-library-head">
            <h2>{query ? tr('Found {n}', { n: shown.length }) : tr('Library')}</h2>
            <label className="boards-sort"><span className="visually-hidden">{tr('Sort by')}</span>
              <select value={sort} onChange={e => setSort(e.target.value as Sort)} aria-label={tr('Sort by')}>{SORTS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
            <span className="seg-btns boards-layout" role="radiogroup" aria-label={tr('Show as')}>
              <button type="button" role="radio" aria-checked={layout === 'list'} aria-label={tr('List')} data-tooltip={tr('List')} onClick={() => setLayout('list')}><ListIcon /></button>
              <button type="button" role="radio" aria-checked={layout === 'grid'} aria-label={tr('Cards')} data-tooltip={tr('Cards')} onClick={() => setLayout('grid')}><LayoutGrid /></button>
            </span>
          </div>
          {!query && groups.map(g => <section key={g.series.id} className={`boards-section series-section${folded.includes(g.series.id) ? ' folded' : ''}`} aria-labelledby={`series-${g.series.id}`}>
            <SeriesHead series={g.series} boards={g.boards} folded={folded.includes(g.series.id)} onFold={() => fold(g.series.id)} onRename={() => setSeriesAsk({ mode: 'rename', series: g.series })} onDelete={() => removeSeries(g.series)} />
            {folded.includes(g.series.id) ? null : g.boards.length ? <ul className={`boards-grid${layout === 'list' ? ' as-list' : ''}`}>{g.boards.map(b => card(b, { inSeries: { place: g.series.boards.indexOf(b.name) + 1, count: g.series.boards.length, move: by => moveIn(g.series, b.name, by), leave: () => leave(g.series, b.name) } }))}</ul>
              : <p className="hint">{tr('No storyboard in it yet: choose Series… in a storyboard\'s menu to add it.')}</p>}
          </section>)}
          <section className="boards-section" aria-labelledby="all-h">
            {!query && <div className="series-head"><h2 id="all-h"><button type="button" className="series-fold" aria-expanded={!folded.includes('-loose')} onClick={() => fold('-loose')}>
              <ChevronRight className="series-chev" aria-hidden="true" />{groups.length ? tr('Not in a series') : kind === 'video' ? tr('Videos') : kind === 'interactive' ? tr('Interactive') : tr('All storyboards')}<span className="series-n">{trn(groups.length ? shown.length : counts[kind], '{n} storyboard', '{n} storyboards')}</span></button></h2></div>}
            {!query && folded.includes('-loose') ? null : shown.length ? <ul className={`boards-grid${layout === 'list' ? ' as-list' : ''}`}>{shown.map(b => card(b))}</ul>
              : groups.length && !query ? <p className="hint">{tr('Every storyboard is in a series.')}</p>
              : query ? <p className="hint">{tr('No storyboard matches “{query}”.', { query: query.trim() })} <button type="button" className="link" onClick={() => setQuery('')}>{tr('Clear search')}</button></p>
              : <p className="hint">{kind === 'interactive' ? tr('No interactive storyboard yet: New lesson makes one.') : tr('No video storyboard yet.')}</p>}
          </section>
        </>}
    </main>
  </div>;
}
