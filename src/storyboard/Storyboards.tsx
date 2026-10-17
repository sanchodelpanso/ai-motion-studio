// The storyboards page: every storyboard as a card with a picture of it, the ones opened lately first, so the creator
// gets back to where they were in one click. Making, importing and deleting storyboards happen here; a board opens
// on the tab it was last on.
import TitleEditor from './TitleEditor.tsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ellipsis } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { SettingsMenu, TopBar } from './AppChrome.tsx';
import { boardApi, type StoryboardSummary } from './api.ts';
import { EngineMenu } from './engine.tsx';
import { show3d } from './features.ts';
import { WORKSPACES } from './Navigation.tsx';
import { useBoardJob } from './NewStoryboard.tsx';
import { forgetBoard, recentBoards } from './recent.ts';
import { api } from './scenes-api.ts';
import { SKETCH_FONTS } from './sketches/index.ts';
import { compileThumbnail } from './thumbnail.ts';
import { checkStoryboard, shotName, type StoryboardDoc } from './types.ts';
import { readUI } from './ui-state.tsx';
import { upgradeStoryboard } from './upgrade.ts';

/** Cards in the Recent row. */
const RECENT = 4;
const boardUrl = (name: string) => `/storyboard.html?board=${encodeURIComponent(name)}`;

const ago = (at: number) => {
  const s = (Date.now() - at) / 1000;
  if (s < 60) return tr('just now');
  if (s < 3600) return `${Math.round(s / 60)} ${tr('min ago')}`;
  if (s < 86400) return `${Math.round(s / 3600)} ${tr('h ago')}`;
  if (s < 86400 * 30) return `${Math.round(s / 86400)} ${tr('d ago')}`;
  return new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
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
    const scene = compileThumbnail(p.style, p.code);
    if (!scene) return null;
    const full = document.createElement('canvas'), small = document.createElement('canvas');
    full.width = 1600; full.height = 900; small.width = 640; small.height = 360;
    try { scene.frame(full.getContext('2d')!, p.s, p.d); } catch { return null; }
    small.getContext('2d')!.drawImage(full, 0, 0, 640, 360);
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

function BoardCard({ board, opened, onDelete, onRename }: { board: StoryboardSummary; opened?: number; onDelete(): void; onRename(title: string): Promise<unknown> }) {
  const [renaming, setRenaming] = useState(false);
  const tab = opened ? lastTab(board.name) : undefined;
  const meta = [
    `${board.scenes} ${board.scenes === 1 ? tr('scene') : tr('scenes')}`,
    board.duration ? length(board.duration) : '',
    opened ? `${tr('opened')} ${ago(opened)}` : board.updated ? `${tr('edited')} ${ago(board.updated)}` : '',
  ].filter(Boolean).join(' · ');
  return <li className="board-card">
    {(() => {
      const content = <>
      <Preview board={board} />
      <span className="board-card-text">
        {renaming ? <TitleEditor value={board.title} onSave={onRename} onDone={() => setRenaming(false)} /> : <strong>{board.title}</strong>}
        {board.kicker && <span className="board-card-kicker">{board.kicker}</span>}
        <span className="board-card-meta">{meta}</span>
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
        <button type="button" className="btn" onClick={e => { (e.currentTarget.closest('details') as HTMLDetailsElement).open = false; setRenaming(true); }}>{tr('Rename…')}</button>
        <button type="button" className="btn danger" onClick={e => { (e.currentTarget.closest('details') as HTMLDetailsElement).open = false; onDelete(); }}>{tr('Delete storyboard…')}</button>
      </div>
    </details>
  </li>;
}

/** Deleting takes what was made for the storyboard with it, so the question says what that is. */
async function confirmDelete(doc: StoryboardDoc): Promise<boolean> {
  const files = new Set((await api.list().catch(() => [])).map(s => s.name));
  const own = doc.scenes.map((_, i) => shotName(doc, i)).filter(n => n.startsWith(`${doc.id}-`));
  const plural = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;
  const built = own.filter(n => files.has(n)).length;
  const blender = doc.scenes.filter(s => s.shot?.blender || s.shot?.runs?.some(r => r.target === 'blender')).length;
  const made = [
    built && `${plural(built, 'built shot')} (scene files)`,
    blender && `the Blender projects and renders of ${plural(blender, 'shot')}`,
    doc.lookTests?.length && plural(doc.lookTests.length, 'look test'),
    doc.sequence?.runs?.length && 'the whole-video Blender sequence',
    doc.voice && 'the voice-over audio',
  ].filter(Boolean);
  const also = made.length ? `This also deletes what was made for it: ${made.join(', ')}. Exported videos in renders/video stay.\n\n` : '';
  return confirm(`Delete “${doc.title}”?\n\n${also}This cannot be undone.`);
}

export default function StoryboardsPage() {
  const [boards, setBoards] = useState<StoryboardSummary[] | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const load = useCallback(() => boardApi.list().then(setBoards, e => setError((e as Error).message)), []);
  useEffect(() => { load(); }, [load]);
  // A storyboard being written from a prompt joins the list when it is saved.
  useBoardJob(useCallback(() => { load(); }, [load]));

  const recent = useMemo(() => {
    const by = new Map((boards ?? []).map(b => [b.name, b]));
    return recentBoards().flatMap(o => by.has(o.name) ? [{ board: by.get(o.name)!, at: o.at }] : []).slice(0, RECENT);
  }, [boards]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...(boards ?? [])].filter(b => !q || `${b.title} ${b.kicker ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) => (b.updated ?? 0) - (a.updated ?? 0) || a.title.localeCompare(b.title));
  }, [boards, query]);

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
  const importFile = async (f: File) => {
    setError('');
    try {
      // Match the server import path: old narration strings become stable parts before validation.
      const { doc: next, errors } = checkStoryboard(upgradeStoryboard(JSON.parse(await f.text())));
      if (!next) throw new Error(`Not a storyboard: ${errors.slice(0, 4).join(' ')}`);
      if (boards?.some(b => b.name === next.id) && !confirm(`Replace “${next.title}” with this cut? The look and the shots of scenes that are still in it carry over.`)) return;
      await boardApi.import(next);
      location.href = boardUrl(next.id);
    } catch (e) { setError((e as Error).message); }
  };

  return <div className="sb">
    <TopBar section="storyboards">
      <div className="spacer" />
      <EngineMenu />
      <SettingsMenu />
    </TopBar>
    <main className="wrap boards-page">
      <div className="boards-head">
        <h1>{tr('Storyboards')}</h1>
        {!!boards?.length && <input type="search" className="boards-search" value={query} onChange={e => setQuery(e.target.value)} placeholder={tr('Search storyboards')} aria-label={tr('Search storyboards')} />}
        <div className="spacer" />
        <button type="button" className="quiet" onClick={() => file.current?.click()}>{tr('Import storyboard…')}</button>
        <a className="go" href="/new-storyboard.html" title={tr('Write a new storyboard from a description of the video')}>{tr('New storyboard')}</a>
      </div>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ''; }} />
      {error && <p className="error" role="alert">{error}</p>}
      {!boards ? <p className="hint">{tr('Loading…')}</p>
        : !boards.length ? <div className="empty">
          <h2>{tr('No storyboard yet')}</h2>
          <p>{show3d() ? tr('Write one from a description of the video, or import a storyboard JSON file: the plan for a video, scene by scene, with timing, narration, camera, visuals and motion. Each scene can then be built as a 3D shot.')
            : tr('Write one from a description of the video, or import a storyboard JSON file: the plan for a video, scene by scene, with timing, narration, camera, visuals and motion.')}</p>
        </div>
        : <>
          {!query && !!recent.length && <section className="boards-section" aria-labelledby="recent-h">
            <h2 id="recent-h">{tr('Recent')}</h2>
            <ul className="boards-grid recent">{recent.map(r => <BoardCard key={r.board.name} board={r.board} opened={r.at} onDelete={() => remove(r.board)} onRename={title => rename(r.board, title)} />)}</ul>
          </section>}
          <section className="boards-section" aria-labelledby="all-h">
            <h2 id="all-h">{query ? `${tr('Found')} ${shown.length}` : `${tr('All storyboards')} · ${boards.length}`}</h2>
            {shown.length ? <ul className="boards-grid">{shown.map(b => <BoardCard key={b.name} board={b} onDelete={() => remove(b)} onRename={title => rename(b, title)} />)}</ul>
              : <p className="hint">{tr('No storyboard matches.')}</p>}
          </section>
        </>}
    </main>
  </div>;
}
