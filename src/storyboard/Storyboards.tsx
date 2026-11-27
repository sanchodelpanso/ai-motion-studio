// The storyboards page: every storyboard as a card with a picture of it, the ones opened lately first, so the creator
// gets back to where they were in one click. Making, importing and deleting storyboards happen here; a board opens
// on the tab it was last on.
import TitleEditor from './TitleEditor.tsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ellipsis } from 'lucide-react';
import { lang, tr, trn } from '../i18n/index.ts';
import { SettingsMenu, TopBar } from './AppChrome.tsx';
import { motionScene } from '../mg/playback.ts';
import type { AnimaticScene } from './animatic.ts';
import { boardApi, type StoryboardSummary } from './api.ts';
import { loadAssetImages } from './asset-images.ts';
import { show3d } from './features.ts';
import { WORKSPACES } from './Navigation.tsx';
import { useBoardJob } from './NewStoryboard.tsx';
import { forgetBoard, recentBoards } from './recent.ts';
import { SKETCH_FONTS } from './sketches/index.ts';
import { compileThumbnail } from './thumbnail.ts';
import { checkStoryboard, frameSize, type StoryboardDoc } from './types.ts';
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

function BoardCard({ board, opened, onDelete, onRename }: { board: StoryboardSummary; opened?: number; onDelete(): void; onRename(title: string): Promise<unknown> }) {
  const [renaming, setRenaming] = useState(false);
  const tab = opened ? lastTab(board.name) : undefined;
  const meta = [
    trn(board.scenes, '{n} scene', '{n} scenes'),
    board.duration ? length(board.duration) : '',
    opened ? tr('opened {when}', { when: ago(opened) }) : board.updated ? tr('edited {when}', { when: ago(board.updated) }) : '',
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
  const load = useCallback(() => boardApi.list().then(setBoards, e => setError((e as Error).message)), []);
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
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...(boards ?? [])].filter(b => ofKind(b) && (!q || `${b.title} ${b.kicker ?? ''}`.toLowerCase().includes(q)))
      .sort((a, b) => (b.updated ?? 0) - (a.updated ?? 0) || a.title.localeCompare(b.title));
  }, [boards, query, ofKind]);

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
            <ul className="boards-grid recent">{recent.map(r => <BoardCard key={r.board.name} board={r.board} opened={r.at} onDelete={() => remove(r.board)} onRename={title => rename(r.board, title)} />)}</ul>
          </section>}
          <section className="boards-section" aria-labelledby="all-h">
            <h2 id="all-h">{query ? tr('Found {n}', { n: shown.length }) : `${kind === 'video' ? tr('Videos') : kind === 'interactive' ? tr('Interactive') : tr('All storyboards')} · ${counts[kind]}`}</h2>
            {shown.length ? <ul className="boards-grid">{shown.map(b => <BoardCard key={b.name} board={b} onDelete={() => remove(b)} onRename={title => rename(b, title)} />)}</ul>
              : query ? <p className="hint">{tr('No storyboard matches “{query}”.', { query: query.trim() })} <button type="button" className="link" onClick={() => setQuery('')}>{tr('Clear search')}</button></p>
              : <p className="hint">{kind === 'interactive' ? tr('No interactive storyboard yet: New lesson makes one.') : tr('No video storyboard yet.')}</p>}
          </section>
        </>}
    </main>
  </div>;
}
