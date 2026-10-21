// A chapter drawn freestyle, to explore ideas (src/storyboard/chapter-draft.ts, tools/chapter-draft-job.ts): the
// creator says what the chapter must make clear and picks a look of the library, as the library defines it; the agent invents the scenes, the motion and the
// transitions, as one continuous animation. Each take plays here, scrubbable, with the scenes it chose as marks.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Pause, Play, X } from 'lucide-react';
import { lang, tr } from '../i18n/index.ts';
import { andSpend } from '../agents/spend.ts';
import { chapterDraftApi } from './api.ts';
import { EngineNote, useEngine } from './engine.tsx';
import { CHAPTER_PLAY_MODES, DRAFT_LENGTH, DRAFT_SCENE, MAX_DRAFT_BRIEF, MAX_DRAFT_TAKES, chapterBrief, chapterLength, type ChapterDraft, type ChapterDraftStatus, type ChapterPlay, type ChapterPlayMode, type ChapterTake, type DraftTake } from './chapter-draft.ts';
import { FRAME_H, FRAME_W, SKETCH_FONTS, drawSketch, drawnInLook } from './sketches/index.ts';
import { chapterEnd, chapterStart, timecode, type Look2D, type StoryboardDoc, type StoryScene } from './types.ts';
import { useUIState } from './ui-state.tsx';
import { libraryApi, type LibraryLookSummary } from '../looks/library.ts';
import LookPreview from '../looks/LookPreview.tsx';

/** A take as a storyboard of one scene, the chapter, drawn on its draft's style: what the player plays. */
function draftDoc(doc: StoryboardDoc, draft: ChapterDraft, code: string): StoryboardDoc {
  const first = doc.scenes.find(s => s.chapter === draft.chapter) ?? doc.scenes[0];
  const { voiceTiming: _v, visualClocks: _c, ...rest } = first;
  const scene: StoryScene = { ...rest, id: DRAFT_SCENE, start: 0, end: draft.length, thumb: 0.15, camera: { ...first.camera, transition: 'cut' }, beats: [], type: [], sfx: [] };
  const look: Look2D = { id: `draft-${draft.id}`, name: draft.look.name, notes: '', refs: [], staging: 'keep', style: draft.style, scenes: { [DRAFT_SCENE]: { code, hash: 'draft', at: draft.at } }, at: draft.at, engine: draft.engine, model: draft.model };
  return drawnInLook({ ...doc, scenes: [scene], duration: draft.length, start: 0 }, look);
}

/** One take, played: play and pause, a scrubber, and the scenes it chose to jump to. */
function TakePlayer({ doc, length, marks }: { doc: StoryboardDoc; length: number; marks: DraftTake['marks'] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fonts, setFonts] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => { Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(() => setFonts(1)); }, []);
  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    try { drawSketch(c, doc, 0, t / length); setError(''); } catch (e) { setError((e as Error).message); }
  }, [doc, t, length, fonts]);
  useEffect(() => {
    if (!playing) return;
    let frame = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setT(v => { const next = v + dt; if (next >= length) { setPlaying(false); return length; } return next; });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, length]);
  const toggle = () => { if (!playing && t >= length) setT(0); setPlaying(p => !p); };
  const current = marks.findLast(m => m.at <= t);
  return <div className="draft-player">
    <canvas ref={canvas} width={FRAME_W / 2} height={FRAME_H / 2} onClick={toggle} />
    {error && <p className="error">{error}</p>}
    <div className="draft-controls">
      <button type="button" className="quiet" aria-label={playing ? tr('Pause') : tr('Play')} onClick={toggle}>{playing ? <Pause className="glyph" /> : <Play className="glyph" />}</button>
      <input type="range" min={0} max={length} step={0.05} value={t} aria-label={tr('Time in the chapter')} onChange={e => { setPlaying(false); setT(Number(e.target.value)); }} />
      <span className="scene-subtle">{timecode(t)} / {timecode(length)}</span>
    </div>
    {marks.length > 0 && <ol className="draft-marks">
      {marks.map((m, k) => <li key={k} className={m === current ? 'on' : ''}>
        <button type="button" className="link" onClick={() => { setPlaying(false); setT(m.at); }} title={m.idea}>{timecode(m.at)} · {m.title}</button>
      </li>)}
    </ol>}
  </div>;
}

/**
 * Draw a chapter freestyle: what it must make clear, the look, its length and how many takes. The takes of the draft
 * shown play side by side; earlier drafts of the storyboard are kept to look back at. Nothing on the storyboard changes.
 */
export function ChapterDraftDialog({ doc, chapter: opened, look: openedLook, onClose }: { doc: StoryboardDoc; chapter: string; look?: Look2D; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const choice = useEngine({ tools: false });
  // The library's looks, one each at the version the library shows; those drawn in 2D can be picked.
  const [library, setLibrary] = useState<LibraryLookSummary[] | null>(null);
  useEffect(() => { libraryApi.list().then(setLibrary).catch(e => setError((e as Error).message)); }, []);
  const looks = (library ?? []).filter(l => l.drawn > 0);
  const [hovered, setHovered] = useState('');
  const [chapter, setChapter] = useState(opened);
  const [lookId, setLookId] = useUIState(doc.id, 'chapter-draft.library-look', openedLook?.library?.look ?? '');
  const look = looks.find(l => l.id === lookId) ?? looks.find(l => l.id === openedLook?.library?.look) ?? looks[0];
  const [brief, setBrief] = useUIState(doc.id, `chapter-draft.brief.${chapter}`, '');
  const [lookNote, setLookNote] = useUIState(doc.id, `chapter-draft.look-note.${chapter}`, '');
  const [length, setLength] = useUIState(doc.id, `chapter-draft.length.${chapter}`, chapterLength(doc, chapter), v => typeof v === 'number' && v >= DRAFT_LENGTH.min && v <= DRAFT_LENGTH.max);
  const [takes, setTakes] = useUIState(doc.id, 'chapter-draft.takes', 1, v => Number.isInteger(v) && v >= 1 && v <= MAX_DRAFT_TAKES);
  const [status, setStatus] = useState<ChapterDraftStatus | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shownId, setShownId] = useState('');
  useEffect(() => {
    let live = true, timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try { const next = await chapterDraftApi.status(doc.id); if (live) setStatus(next); } catch (e) { if (live) setError((e as Error).message); }
      if (live) timer = setTimeout(poll, 2000);
    };
    void poll();
    return () => { live = false; clearTimeout(timer); };
  }, [doc.id]);

  const job = status?.job ?? null;
  const mine = (status?.drafts ?? []).filter(d => d.chapter === chapter);
  const shown = mine.find(d => d.id === shownId) ?? mine[0];
  const others = (status?.drafts ?? []).filter(d => d.chapter !== chapter && doc.chapters.some(c => c.id === d.chapter));
  const chapterTitle = (id: string) => { const i = doc.chapters.findIndex(c => c.id === id); return i < 0 ? id : `${i + 1} · ${doc.chapters[i].title}`; };

  const start = async () => {
    if (!look) return;
    setError(''); setBusy(true);
    try {
      await chapterDraftApi.start(doc.id, { chapter, look: { library: look.id, version: look.version }, brief: brief.trim(), ...(lookNote.trim() && { lookNote: lookNote.trim() }), length, takes, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });
      setShownId(''); setStatus(await chapterDraftApi.status(doc.id));
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const remove = async (d: ChapterDraft) => {
    if (!confirm(tr('Delete this chapter draft and its takes?'))) return;
    setError('');
    try { await chapterDraftApi.remove(doc.id, d.id); setShownId(''); setStatus(await chapterDraftApi.status(doc.id)); } catch (e) { setError((e as Error).message); }
  };

  return <dialog ref={dialog} className="sb-modal explore chapter-draft" aria-labelledby="chapter-draft-h" onClose={onClose} onClick={e => { if (e.target === e.currentTarget && !busy) dialog.current?.close(); }}>
    <div className="sb-modal-head">
      <div><p className="scene-block-label">{tr('Chapter freestyle')}{look ? ` · ${look.name} ${look.version}` : ''}</p>
        <h2 id="chapter-draft-h">{tr('Chapter')} {chapterTitle(chapter)}</h2></div>
      <button type="button" className="comments-close" aria-label={tr('Close')} title={tr('Close')} disabled={busy} onClick={() => dialog.current?.close()}><X className="glyph" /></button>
    </div>
    <p className="hint">{tr('The agent is told only what the chapter must make clear and the look: no plan, no narration. It invents the scenes, the motion and the transitions, drawn as one animation in the look. For exploring ideas: nothing on the storyboard changes.')}</p>
    {!library ? <p className="hint" role="status">{tr('Loading visual styles…')}</p> : !looks.length ? <p className="error">{tr('No look in the library is drawn in 2D yet: draw a look\'s showcase first.')}</p> : <>
      <div className="draft-form">
        <label><span className="field-label">{tr('Chapter')}</span>
          <select value={chapter} disabled={!!job} onChange={e => { setChapter(e.target.value); setShownId(''); }}>
            {doc.chapters.map(c => <option key={c.id} value={c.id}>{chapterTitle(c.id)}</option>)}
          </select></label>
        <label><span className="field-label">{tr('Length')} <span>{tr('seconds')}</span></span>
          <input type="number" min={DRAFT_LENGTH.min} max={DRAFT_LENGTH.max} value={length} disabled={!!job} onChange={e => { const v = Math.round(Number(e.target.value)); if (v >= DRAFT_LENGTH.min && v <= DRAFT_LENGTH.max) setLength(v); }} /></label>
        <label><span className="field-label">{tr('Takes')}</span>
          <select value={takes} disabled={!!job} onChange={e => setTakes(Number(e.target.value))}>
            {Array.from({ length: MAX_DRAFT_TAKES }, (_, k) => k + 1).map(n => <option key={n} value={n}>{n}</option>)}
          </select></label>
      </div>
      <div className="field-label">{tr('Look')} <span>{tr('From the library, as the library defines it')}</span></div>
      <div className="try-look-grid draft-looks" role="radiogroup" aria-label={tr('Look')}>
        {looks.map(l => <button key={l.id} type="button" role="radio" aria-checked={l.id === look?.id} className={`look-pick${l.id === look?.id ? ' on' : ''}`} disabled={!!job}
          title={`${l.name} ${l.version}`} onClick={() => setLookId(l.id)}
          onMouseEnter={() => setHovered(l.id)} onMouseLeave={() => setHovered('')} onFocus={() => setHovered(l.id)} onBlur={() => setHovered('')}>
          <span className="look-pick-frame"><LookPreview look={l} playing={hovered === l.id} /></span>
          <span className="look-pick-name">{l.name}</span>
          <span className="look-pick-meta">{l.version}</span>
        </button>)}
      </div>
      <label><span className="field-label">{tr('What the chapter must make clear')} <span><button type="button" className="link" disabled={!!job} onClick={() => setBrief(chapterBrief(doc, chapter))}>{tr('Start from the plan\'s purposes')}</button></span></span>
        <textarea rows={6} value={brief} maxLength={MAX_DRAFT_BRIEF} disabled={!!job} onChange={e => setBrief(e.target.value)}
          placeholder={tr('e.g. Why a model trained only to predict the next word ends up able to answer questions. The viewer should leave seeing training as compression, not memorisation.')} /></label>
      <label><span className="field-label">{tr('Look notes')} <span>{tr('Optional')}</span></span>
        <textarea rows={2} value={lookNote} maxLength={MAX_DRAFT_BRIEF} disabled={!!job} onChange={e => setLookNote(e.target.value)}
          placeholder={tr('e.g. Mostly dark, one bright accent; slow camera moves; large type.')} /></label>
      <EngineNote choice={choice} />
      <div className="actions">
        <button className="go" disabled={busy || !!job || !choice.ready || !brief.trim() || !look} onClick={start}>{takes > 1 ? `${tr('Draw')} ${takes} ${tr('takes')}` : tr('Draw the chapter')}</button>
        <span className="hint">{takes > 1 ? `${takes + 1} ${tr('model calls: the concepts, then one drawing each')}` : tr('One model call, plus a repair if the code does not run')}</span>
        {job && <button className="quiet" onClick={() => chapterDraftApi.cancel(doc.id).catch(e => setError((e as Error).message))}>{tr('Stop')}</button>}
      </div>
    </>}
    {job && <p className="hint" role="status">{job.chapter !== chapter ? `${tr('Drawing chapter')} ${chapterTitle(job.chapter)}…` : job.phase === 'concepts' ? tr('Thinking up the concepts…') : `${tr('Drawing')} ${job.done + job.failed} ${tr('of')} ${job.total}…`}</p>}
    {status?.last && !job && !status.last.ok && <p className="error">{status.last.error}</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {mine.length > 1 && <label className="explore-earlier"><span className="field-label">{tr('Drafts of this chapter')}</span>
      <select value={shown?.id ?? ''} onChange={e => setShownId(e.target.value)}>
        {mine.map(d => <option key={d.id} value={d.id}>{new Date(d.at).toLocaleString(lang)} · {d.brief.slice(0, 60)}</option>)}
      </select></label>}
    {!mine.length && !job && <p className="hint">{tr('No drafts of this chapter yet.')}</p>}
    {shown && <DraftView doc={doc} draft={shown} drawing={job?.id === shown.id} onDelete={() => remove(shown)} />}
    {others.length > 0 && <section className="explore-others" aria-label={tr('Drafts of other chapters')}>
      <p className="field-label">{tr('Drafts of other chapters')}</p>
      <ul>{others.map(d => <li key={d.id}>
        <span>{tr('Chapter')} {chapterTitle(d.chapter)} · {d.takes.filter(t => t.code).length} {tr('takes')} · <span className="scene-subtle">{new Date(d.at).toLocaleString(lang)}</span></span>
        <button type="button" className="quiet" disabled={!!job} onClick={() => { setChapter(d.chapter); setShownId(d.id); }}>{tr('Open')}</button>
      </li>)}</ul>
    </section>}
  </dialog>;
}

/** A draft: what it was asked, and its takes side by side. */
function DraftView({ doc, draft, drawing, onDelete }: { doc: StoryboardDoc; draft: ChapterDraft; drawing: boolean; onDelete(): void }) {
  const docs = useMemo(() => draft.takes.map(t => (t.code ? draftDoc(doc, draft, t.code) : null)), [doc, draft]);
  return <>
    <p className="scene-subtle">{draft.engine} {draft.model}{andSpend(draft.cost)} · {draft.length} s · {draft.look.name} {draft.look.version}
      {!drawing && <> · <button type="button" className="link" onClick={onDelete}>{tr('Delete')}</button></>}</p>
    <details><summary className="scene-subtle">{tr('What it was asked')}</summary><p className="aside-text draft-brief">{draft.brief}{draft.lookNote ? `\n\n${tr('Look notes')}: ${draft.lookNote}` : ''}</p></details>
    <div className={`draft-takes n${draft.takes.length}`}>
      {draft.takes.map((t, k) => <article key={t.id} className="explore-option">
        {docs[k] ? <TakePlayer doc={docs[k]!} length={draft.length} marks={t.marks} />
          : <div className="look-loop empty-loop">{t.error ? `${tr('Not drawn')}: ${t.error}` : drawing ? tr('Drawing…') : tr('Not drawn')}</div>}
        <h3>{t.title}</h3>
        {t.concept && <p className="aside-text">{t.concept}</p>}
        {t.code && <div className="actions"><button type="button" className="quiet" onClick={() => navigator.clipboard?.writeText(t.code!).catch(() => undefined)}>{tr('Copy code')}</button></div>}
      </article>)}
      {!draft.takes.length && drawing && <p className="hint">{tr('Thinking up the concepts…')}</p>}
    </div>
  </>;
}

/**
 * On a chapter's name in the 2D animatic's strip, once a take of it is drawn: whether the chapter's scenes play it,
 * and how they do (Auto, Draft, Scenes) and which take, in a popover under it.
 */
export function ChapterTakeSwitch({ doc, take, takes, onPlay, onOpen }: {
  doc: StoryboardDoc; take: ChapterTake;
  /** The chapter's drawn takes, newest draft first. */
  takes: { draft: ChapterDraft; take: DraftTake }[];
  onPlay(play: ChapterPlay): void;
  /** Open the chapter's drafts. */
  onOpen(): void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const id = `chapter-take-${take.chapter}`, n = take.playing.length;
  const span = chapterEnd(doc, take.chapter) - chapterStart(doc, take.chapter);
  const undrawn = take.total - take.drawn.length;
  const modes: Record<ChapterPlayMode, [string, string]> = {
    auto: [tr('Auto'), take.drawn.length
      ? tr('In the {n} scenes not drawn in their look yet; the {m} drawn play their drawing.', { n: undrawn, m: take.drawn.length })
      : tr('In every scene, as none is drawn in its look yet. A scene drawn later plays its drawing.')],
    draft: [tr('Draft'), tr('Over every scene of the chapter, drawn or not.')],
    scenes: [tr('Scenes'), tr('Never: each scene plays its own drawing, or nothing until it is drawn.')],
  };
  const state = n === 0 ? tr('not playing') : n === take.total ? tr('playing in every scene') : tr('playing in {n} of {m} scenes', { n, m: take.total });
  const label = `${tr('Chapter draft')}: ${state}`;
  // The popover is in the top layer, out of the strip's moving row: it opens under the button, kept on screen.
  const place = (e: { currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect(), el = menu.current;
    if (!el) return;
    el.style.top = `${Math.round(r.bottom + 6)}px`;
    el.style.left = `${Math.round(Math.max(8, Math.min(r.left, window.innerWidth - 308)))}px`;
  };
  const choose = (change: Partial<ChapterPlay>) => onPlay({ mode: take.mode, draft: take.draft.id, take: take.take.id, ...change });
  return <>
    <button type="button" className={`scene-chapter-take${n ? ' on' : ''}`} popoverTarget={id} onClick={place} title={label} aria-label={label}>
      <Clapperboard className="glyph" /><span>{tr('Draft')}</span>{n > 0 && n < take.total && <span className="count">{n}/{take.total}</span>}
    </button>
    <div id={id} ref={menu} popover="auto" role="dialog" aria-label={tr('Chapter draft')} className="chapter-take-menu" onPointerDown={e => e.stopPropagation()}>
      <p className="field-label">{tr('Chapter draft')} <span>{state}</span></p>
      {takes.length > 1
        ? <select value={`${take.draft.id}/${take.take.id}`} aria-label={tr('Take')} onChange={e => { const [draft, t] = e.target.value.split('/'); choose({ draft, take: t }); }}>
          {takes.map(t => <option key={`${t.draft.id}/${t.take.id}`} value={`${t.draft.id}/${t.take.id}`}>{t.take.title} · {t.draft.look.name} · {new Date(t.draft.at).toLocaleString(lang)}</option>)}
        </select>
        : <p className="chapter-take-title"><b>{take.take.title}</b></p>}
      <p className="scene-subtle">{take.draft.look.name} {take.draft.look.version} · {take.draft.length} s{Math.abs(take.draft.length - span) >= 1 ? ` · ${tr('played over the chapter\'s {s} s', { s: span.toFixed(1) })}` : ''}</p>
      <div className="chapter-take-modes" role="radiogroup" aria-label={tr('Plays')}>
        {CHAPTER_PLAY_MODES.map(m => <button key={m} type="button" role="radio" aria-checked={take.mode === m} onClick={() => choose({ mode: m })}>
          <b>{modes[m][0]}</b><span>{modes[m][1]}</span>
        </button>)}
      </div>
      <button type="button" className="link" onClick={() => { menu.current?.hidePopover(); onOpen(); }}>{tr('Open the chapter\'s drafts…')}</button>
    </div>
  </>;
}
