// New storyboard, a page of its own (MG-20): what the video explains and its sources, how long, in which language,
// how it is shown (2D, 2D and 3D, or 3D) and in which look, reference pictures and any notes the planner must follow. One plan is written from
// it as the draft of a motion graph: every scene's narration with its tags and the things on screen, playing at once
// as placeholders. The planning runs in the API process, so it carries on if the page is closed or reloaded; the page
// follows it and opens the storyboard when it is saved.
import { isMarkdownFile, parseMarkdown } from './markdown-source.ts';
import { show3d } from './features.ts';
import { Check, Presentation, X } from 'lucide-react';
import { SettingsMenu, TopBar } from './AppChrome.tsx';
import { useModalFocus } from './LookPicker.tsx';
import { andSpend } from '../agents/spend.ts';
import { tr } from '../i18n/index.ts';
import { useCallback, useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import { libraryApi, type LibraryLookSummary } from '../looks/library.ts';
import DeckLook from '../looks/DeckLook.tsx';
import LookPreview from '../looks/LookPreview.tsx';
import { newBoardApi, type ApproachMedium, type ApproachSummary, type BoardDone, type BoardJob, type PresentationAttachment } from './api.ts';
import { ENGINE_LABEL, EngineNote, store, useEngine } from './engine.tsx';
import { api } from './dev-server.ts';
import { BOARD_MINUTES, speechRate } from './generate.ts';
import { took } from './run-state.tsx';
import { FRAME, framePreset, MAX_LOOK_PICKS, MAX_PLAN_REFS, MAX_SCRIPT_CHARS, MAX_TOPIC_CHARS, pad2, pointsOf, timecode, type ExplanationBrief, type PlanRef } from './types.ts';
import { FrameChoices } from './FramePicker.tsx';
import { fitSlidePictures, pictureCount } from './slide-pictures.ts';

const DRAFT = 'cs-motion.storyboard.new-brief.v2';
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const kilo = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
const clock = (s: number) => `${Math.floor(s / 60)}:${pad2(Math.floor(s % 60))}`;
const MEDIUM_LABEL: Record<ApproachMedium, string> = { '2d': '2D', mixed: '2D + 3D', '3d': '3D' };

/** The storyboard being written in the dev server, followed until it ends; `onSaved` hears the new one's name. */
export function useBoardJob(onSaved: (name: string) => void) {
  const [job, setJob] = useState<BoardJob | null>(null);
  const [last, setLast] = useState<BoardDone | null>(null);
  const following = useRef(false);
  const saved = useRef(onSaved);
  saved.current = onSaved;

  const follow = useCallback(async () => {
    if (following.current) return;
    following.current = true;
    try {
      for (; ;) {
        const s = await newBoardApi.status();
        setJob(s.job);
        if (!s.job) {
          setLast(s.last);
          if (s.last?.ok && s.last.name) saved.current(s.last.name);
          return;
        }
        await sleep(1000);
      }
    } catch { /* the dev server went away; the next look picks it up */ }
    finally { following.current = false; }
  }, []);
  // A storyboard being written when the page loads is followed; one that ended before is old news.
  useEffect(() => { newBoardApi.status().then(s => { if (s.job) { setJob(s.job); follow(); } }).catch(() => undefined); }, [follow]);

  const start = async (request: Parameters<typeof newBoardApi.start>[0]) => {
    setLast(null);
    setJob(await newBoardApi.start(request));
    follow();
  };
  const cancel = () => newBoardApi.cancel().catch(() => undefined);
  return { job, last, start, cancel };
}

/** What the planner is doing, in words. */
export function jobLine(job: BoardJob) {
  const retry = job.attempt > 1 ? `Fixing what was wrong (try ${job.attempt}) · ` : '';
  if (job.phase === 'checking') return `${retry}Checking the timing and the references…`;
  if (job.phase === 'writing') return `${retry}Writing · ${kilo(job.chars)} characters · ${job.scenes} scene${job.scenes === 1 ? '' : 's'} so far`;
  return `${retry}Working out the explanation…`;
}

/** The page as typed. */
interface Draft {
  topic: string; minutes: number; language: string;
  /** What the planner must say, must not say or must correct: one point to a line. */
  notes: string;
  /** The narration word for word, when the creator wrote it: kept as written, the scenes, things and tags added to it. */
  script: string;
  /** Check changeable facts on the web while planning. */
  research: boolean;
  looks: { look: string; version: string }[];
  approach: string;
  /** The 3D look (library/looks3d) the 3D scenes are made in. */
  world: string;
  presentation?: PresentationAttachment;
  /** The frame it is made in (FRAMES); 16:9 when left out. */
  frame?: [number, number];
  /** Reference pictures the planner names, sizes and places the things from, each with what it shows. */
  refs: PlanRef[];
}
const EMPTY: Draft = { topic: '', minutes: 3, language: 'English', notes: '', script: '', research: false, looks: [], approach: 'paper-2d', world: '', presentation: undefined, refs: [] };

/** The draft kept in this browser; the dialog's topic carries over to a first one. */
function savedDraft(): Draft {
  const saved = store.get<Partial<Draft> | null>(DRAFT, null);
  if (saved) return { ...EMPTY, ...saved };
  return { ...EMPTY, topic: store.get<{ topic?: string }>('cs-motion.storyboard.brief', {}).topic ?? '' };
}

/** The words a script speaks: its tags are not read. */
const wordsOf = (script: string) => script.trim() ? script.replace(/\[[^\]]*\]/g, ' ').split(/\s+/).filter(Boolean).length : 0;
/** About how long a script runs: its words at the language's rate, and its [pause n] tags (1.5 s when unsized). */
const secondsOf = (script: string, language: string) => Math.round(wordsOf(script) / speechRate(language)
  + [...script.matchAll(/\[pause(?:\s+(\d+(?:\.\d+)?))?/gi)].reduce((n, m) => n + (m[1] === undefined ? 1.5 : Math.min(20, Math.max(0.3, Number(m[1])))), 0));
/** The length option nearest a script's run, since the form asks for one of a few lengths. */
const minutesOf = (script: string, language: string) => { const m = secondsOf(script, language) / 60; return BOARD_MINUTES.reduce((best, x) => Math.abs(x - m) < Math.abs(best - m) ? x : best, BOARD_MINUTES[0]); };

/** The page as a brief, leaving out what was left empty. */
function briefOf(d: Draft): ExplanationBrief {
  const notes = pointsOf(d.notes);
  return {
    topic: d.topic.trim(), minutes: d.minutes,
    ...(notes.length && { notes: notes.slice(0, 20) }),
    ...(d.script.trim() && { script: d.script.trim() }),
    ...(d.research && { research: true }),
    ...(d.language.trim() && { language: d.language.trim() }),
    ...(d.presentation && { presentation: d.presentation }),
  };
}

/**
 * The look library as a grid of previews; one look is picked to try the video in first. The list is read again when
 * the page is back in view, so a look mixed in the library meanwhile is there to pick, and when `fresh` changes:
 * a look was made from here.
 */
function LookPicks({ picked, disabled, fresh, onChange }: { picked: Draft['looks']; disabled: boolean; fresh: number; onChange(change: (picked: Draft['looks']) => Draft['looks']): void }) {
  const [looks, setLooks] = useState<LibraryLookSummary[] | null>(null);
  const [hovered, setHovered] = useState('');
  useEffect(() => {
    const load = () => libraryApi.list().then(list => {
      setLooks(list);
      // A look gone from the library since it was picked is let go; a draft from when several could be picked keeps its first.
      onChange(all => all.length <= MAX_LOOK_PICKS && all.every(p => list.some(l => l.id === p.look)) ? all : all.filter(p => list.some(l => l.id === p.look)).slice(0, MAX_LOOK_PICKS));
    }).catch(() => setLooks(l => l ?? []));
    load();
    const back = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [fresh]);
  if (!looks) return <p className="hint">{tr('Loading the look library…')}</p>;
  if (!looks.length) return <p className="hint">{tr('No looks in the library yet.')} <a href="/looks.html">{tr('Make one')}</a>{tr(', or choose a look on the board later.')}</p>;
  return (
    <div className="look-picks" role="radiogroup" aria-label={tr('Look')}>
      {looks.map(l => {
        const on = picked.some(p => p.look === l.id);
        return (
          <button key={l.id} type="button" role="radio" className={`look-pick${on ? ' on' : ''}`} aria-checked={on} aria-disabled={disabled}
            title={`${on ? 'Unpick' : 'Pick'} "${l.name}"`}
            onClick={() => { if (!disabled) onChange(() => on ? [] : [{ look: l.id, version: l.version }]); }}
            onMouseEnter={() => setHovered(l.id)} onMouseLeave={() => setHovered('')} onFocus={() => setHovered(l.id)} onBlur={() => setHovered('')}>
            <span className="look-pick-frame">
              <LookPreview look={l} playing={hovered === l.id} />
              {on && <span className="look-pick-n"><Check className="glyph" /></span>}
            </span>
            <span className="look-pick-name">{l.name}</span>
            <span className="look-pick-meta">{l.version}{l.drawn ? ' · 2D' : ''}{l.stills.length && show3d() ? ' · 3D' : ''}</span>
          </button>
        );
      })}
    </div>
  );
}


/** The three approaches as cards: how the video is shown, 2D, 2D and 3D, or 3D. Its style is the look; its viewport the frame. */
function ApproachPicks({ approaches, picked, disabled, onPick }: { approaches: ApproachSummary[]; picked: string; disabled: boolean; onPick(id: string): void }) {
  return (
    <div className="approach-picks" role="radiogroup" aria-label={tr('Approach')}>
      {approaches.map(a => {
        const on = a.id === picked;
        return <button key={a.id} type="button" role="radio" aria-checked={on} aria-disabled={disabled} className={`approach-pick${on ? ' on' : ''}`} onClick={() => { if (!disabled) onPick(a.id); }}>
          <span className="approach-pick-head"><b>{a.name}</b>{on && <Check className="glyph" aria-hidden="true" />}</span>
          <span className="hint">{a.description}</span>
        </button>;
      })}
    </div>
  );
}

/** Pictures a model can look at. */
const PICTURE = /^image\/(png|jpeg|webp)$/;
/** The long edge a vision model reads a picture at: a larger one is scaled down to it before it is uploaded. */
const REF_EDGE = 1568;

/** A picture as a JPEG no larger than a model reads, or the file as it is when it is small enough already. */
async function fittedRef(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, REF_EDGE / Math.max(bitmap.width, bitmap.height));
  if (k === 1 && file.size <= 1_500_000) { bitmap.close(); return file; }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k); canvas.height = Math.round(bitmap.height * k);
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const jpeg = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error(tr('Could not read that picture.'))), 'image/jpeg', 0.88));
  return new File([jpeg], `${file.name.replace(/\.[^.]+$/, '') || 'reference'}.jpg`, { type: 'image/jpeg' });
}

/**
 * Reference pictures for the plan: the things the video shows as they really look, each with an optional note of what
 * it is and how big. The planner names them as types and gives each its size against the others.
 */
function PlanRefs({ refs, disabled, onChange }: { refs: PlanRef[]; disabled: boolean; onChange(change: (refs: PlanRef[]) => PlanRef[]): void }) {
  const input = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false), [over, setOver] = useState(false), [error, setError] = useState('');
  const add = async (files: File[]) => {
    const pictures = files.filter(f => PICTURE.test(f.type)).slice(0, Math.max(0, MAX_PLAN_REFS - refs.length));
    if (!pictures.length) { if (files.length) setError(refs.length >= MAX_PLAN_REFS ? `${tr('At most')} ${MAX_PLAN_REFS} ${tr('pictures')}.` : tr('Use PNG, JPEG or WebP pictures.')); return; }
    setAdding(true); setError('');
    try {
      for (const file of pictures) {
        const { path } = await api.uploadReference(await fittedRef(file));
        onChange(all => all.length < MAX_PLAN_REFS ? [...all, { src: path }] : all);
      }
    } catch (e) { setError((e as Error).message); } finally { setAdding(false); }
  };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); if (!disabled) void add([...e.dataTransfer.files]); };
  const paste = (e: ClipboardEvent) => { const files = [...e.clipboardData.files]; if (files.length && !disabled) { e.preventDefault(); void add(files); } };
  return (
    <div className={`plan-refs${over ? ' drop' : ''}`} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop} onPaste={paste}>
      {refs.map((r, i) => (
        <figure className="plan-ref" key={r.src}>
          <a href={`/scenes/${r.src}`} target="_blank" rel="noreferrer"><img src={`/scenes/${r.src}`} alt={r.note || `${tr('Reference')} ${i + 1}`} /></a>
          <input value={r.note ?? ''} disabled={disabled} maxLength={300} aria-label={`${tr('What reference')} ${i + 1} ${tr('shows')}`} placeholder={tr('What it shows, how big')}
            onChange={e => { const note = e.target.value; onChange(all => all.map(x => x.src === r.src ? { ...x, note } : x)); }} />
          <button type="button" className="chip-icon" disabled={disabled} aria-label={`${tr('Remove reference')} ${i + 1}`} title={tr('Remove')} onClick={() => onChange(all => all.filter(x => x.src !== r.src))}><X className="glyph" /></button>
        </figure>
      ))}
      {refs.length < MAX_PLAN_REFS && (
        <button type="button" className="plan-ref-add" disabled={disabled || adding} onClick={() => input.current?.click()}>
          {adding ? tr('Adding…') : tr('+ Add pictures')}<span className="hint">{tr('or drop or paste them here')}</span>
        </button>
      )}
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={e => { void add([...e.target.files ?? []]); e.target.value = ''; }} />
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

export default function NewStoryboardPage() {
  const [draft, setDraft] = useState<Draft>(savedDraft);
  const [examples, setExamples] = useState<{ id: string; brief: ExplanationBrief }[]>([]);
  const [approaches, setApproaches] = useState<ApproachSummary[]>([]);
  const [worlds, setWorlds] = useState<{ id: string; name: string; notes: string }[]>([]);
  const [error, setError] = useState('');
  const [said, setSaid] = useState('');
  const [now, setNow] = useState(Date.now());
  const [uploadingPpt, setUploadingPpt] = useState(false);
  const [pptDragging, setPptDragging] = useState(false);
  const [pptError, setPptError] = useState('');
  const [showSlidesModal, setShowSlidesModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Writing needs no tools, so any local model will do.
  const choice = useEngine({ tools: false });
  /** Counts the looks made from here, for the picks to read the library again. */
  const [looksMade, setLooksMade] = useState(0);
  const state = useBoardJob(useCallback((name: string) => { location.href = `/storyboard.html?board=${encodeURIComponent(name)}`; }, []));
  const { job, last } = state;

  useEffect(() => { store.set(DRAFT, draft); }, [draft]);
  useEffect(() => {
    newBoardApi.briefs().then(setExamples).catch(() => undefined);
    newBoardApi.approaches().then(r => { setApproaches(r.approaches); setWorlds(r.worlds); }).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!job) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);

  const set = (change: Partial<Draft>) => setDraft(d => ({ ...d, ...change }));
  const setRefs = useCallback((change: (refs: PlanRef[]) => PlanRef[]) => setDraft(d => ({ ...d, refs: change(d.refs) })), []);
  const setLooks = useCallback((change: (picked: Draft['looks']) => Draft['looks']) => setDraft(d => { const looks = change(d.looks); return looks === d.looks ? d : { ...d, looks }; }), []);
  const approach = approaches.find(a => a.id === draft.approach) ?? approaches[0];
  const medium: ApproachMedium = approach?.medium ?? '2d';
  // A world is needed once the approach makes 3D scenes: the first one, until another is picked.
  useEffect(() => { if (medium !== '2d' && !draft.world && worlds[0]) set({ world: worlds[0].id }); }, [medium, worlds.length]);

  const handlePptFile = async (file: File) => {
    if (!file) return;
    if (isMarkdownFile(file.name)) {
      setPptError('');
      try {
        const presentation = parseMarkdown(await file.text(), file.name);
        set({ presentation, ...(draft.topic.trim().length < 8 && presentation.slides[0]?.title && { topic: presentation.slides[0].title }) });
        setSaid(`Attached document “${presentation.filename}” (${presentation.slideCount} section${presentation.slideCount === 1 ? '' : 's'}): the planner reads it whole.`);
      } catch (e) { setPptError((e as Error).message); }
      return;
    }
    if (!/\.pptx$/i.test(file.name)) { setPptError(tr('Please attach a PowerPoint presentation (.pptx) or a Markdown document (.md).')); return; }
    if (file.size > 150 * 1024 * 1024) { setPptError(`Presentation file is too large (${Math.round(file.size / (1024 * 1024))}MB). Maximum supported size is 150MB.`); return; }
    setPptError(''); setUploadingPpt(true);
    try {
      const res = await newBoardApi.parsePresentation({ filename: file.name, file });
      if (res.ok && res.presentation) {
        // Its pictures are scaled to what a model reads, so the planner and the agents can be sent them.
        const presentation = await fitSlidePictures(res.presentation), pictures = pictureCount(presentation);
        set({ presentation, ...(draft.topic.trim().length < 8 && presentation.slides[0]?.title && !/^Slide \d+$/.test(presentation.slides[0].title) && { topic: presentation.slides[0].title }) });
        setSaid(`Attached presentation “${presentation.filename}” (${presentation.slideCount} slides${pictures ? `, ${pictures} picture${pictures === 1 ? '' : 's'} the planner will see` : ''}).`);
      }
    } catch (e) { setPptError((e as Error).message); } finally { setUploadingPpt(false); }
  };
  const handlePptDrop = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setPptDragging(false); const file = e.dataTransfer.files?.[0]; if (file) void handlePptFile(file); };

  const startOver = () => {
    if (!confirm('Clear the whole form and start over?')) return;
    setDraft(EMPTY); setSaid(''); setError('');
  };
  const busy = !!job;
  const topicReady = draft.topic.trim().length >= 8;
  const scriptWords = wordsOf(draft.script), scriptSeconds = secondsOf(draft.script, draft.language);
  const worldReady = medium === '2d' || !!draft.world;
  const ready = topicReady && worldReady && choice.ready && !job;
  const write = async () => {
    setError('');
    try {
      await state.start({
        prompt: draft.topic, minutes: draft.minutes, brief: briefOf(draft),
        ...(draft.presentation && { presentation: draft.presentation }),
        ...(medium !== '3d' && draft.looks.length && { looks: draft.looks }),
        approach: approach?.id ?? draft.approach, ...(medium !== '2d' && draft.world && { world: draft.world }),
        ...(draft.frame && (draft.frame[0] !== FRAME[0] || draft.frame[1] !== FRAME[1]) && { frame: draft.frame }),
        ...(draft.refs.length && { refs: draft.refs.map(r => ({ src: r.src, ...(r.note?.trim() && { note: r.note.trim() }) })) }),
        engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }),
      });
    } catch (e) { setError((e as Error).message); }
  };
  const missing = [!topicReady && 'say what the video explains', !worldReady && 'pick the 3D world'].filter(Boolean);
  const notes = pointsOf(draft.notes);

  return (
    <div className="sb new-page">
      <TopBar section="storyboards" engine>
        <nav className="crumbs" aria-label={tr('Where you are')}>
          <a href="/storyboard.html">{tr('Storyboards')}</a>
          <span aria-hidden="true">/</span>
          <span className="crumb-here" aria-current="page">{tr('New storyboard')}</span>
        </nav>
        <div className="spacer" />
        <SettingsMenu />
      </TopBar>

      <div className="wrap new-wrap">
        <header className="new-head">
          <div className="kicker">{tr('Storyboard')}</div>
          <h1>{tr('New storyboard')}</h1>
          <p className="lede">{tr('Say what the video explains. The planner writes every scene as its narration with tags and the things on screen, in the approach you pick, and the scenes play at once as placeholders. Judge them by watching and listening, then let the agents write each scene\'s graph and its components.')}</p>
        </header>

        <div className="new-layout">
          <div className="new-main">
            <section className="new-sec" aria-labelledby="new-video">
              <div className="sec-head"><h2 className="sec" id="new-video"><span className="new-n">1</span>{tr('The video')}</h2>
                {!!examples.length && (
                  <select aria-label={tr('Start from an example')} value="" disabled={busy} onChange={e => { const b = examples.find(x => x.id === e.target.value); if (b) set({ topic: b.brief.topic, minutes: (BOARD_MINUTES as readonly number[]).includes(b.brief.minutes) ? b.brief.minutes : draft.minutes, notes: (b.brief.notes ?? []).join('\n'), script: b.brief.script ?? '' }); }}>
                    <option value="">{tr('Start from an example…')}</option>
                    {examples.map(x => <option key={x.id} value={x.id}>{x.brief.topic.slice(0, 70)}{x.brief.topic.length > 70 ? '…' : ''}</option>)}
                  </select>
                )}
              </div>
              <label className="vfield">
                <span className="field-label">{tr('What does the video explain?')}</span>
                <textarea rows={4} maxLength={MAX_TOPIC_CHARS} value={draft.topic} disabled={busy} onChange={e => set({ topic: e.target.value })} autoFocus
                  placeholder={tr('e.g. How a hash table finds a value in one step, and what a collision costs. A whole plan can be pasted in too; a finished script goes in the field below.')} />
              </label>
              <label className="vfield">
                <span className="field-label">{tr('The script, word for word')}<span>{tr('Optional · the planner keeps every sentence and adds the scenes, the things on screen and the tags; the video is as long as the script')}</span></span>
                <textarea rows={draft.script ? 10 : 3} maxLength={MAX_SCRIPT_CHARS} value={draft.script} disabled={busy} onChange={e => set({ script: e.target.value, ...(e.target.value.trim() && { minutes: minutesOf(e.target.value, draft.language) }) })}
                  placeholder={tr('Paste the narration as it will be read. [pause 2] marks a two-second silence.')} />
                {scriptWords > 0 && <span className="hint">{scriptWords} {tr('words')} · {tr('about')} {timecode(scriptSeconds)} {tr('spoken, with its pauses')}</span>}
              </label>
              <div className="vfield">
                <span className="field-label">{tr('Source: presentation or document')}<span>{tr('Optional · kept beside the storyboard, read by the planner')}</span></span>
                {!draft.presentation ? (
                  <div className={`ppt-dropzone${pptDragging ? ' dragging' : ''}`} onDragOver={e => { e.preventDefault(); setPptDragging(true); }} onDragLeave={() => setPptDragging(false)} onDrop={handlePptDrop}>
                    <input type="file" ref={fileInputRef} accept=".pptx,.md,.markdown" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) void handlePptFile(f); }} />
                    <button type="button" className="btn-ppt-upload" disabled={busy || uploadingPpt} onClick={() => fileInputRef.current?.click()}>
                      {uploadingPpt ? tr('Reading PowerPoint…') : <><Presentation className="glyph" aria-hidden="true" /> {tr('Attach PowerPoint (.pptx) or Markdown (.md)')}</>}
                    </button>
                    {pptError && <span className="error">{pptError}</span>}
                  </div>
                ) : (
                  <div className="ppt-attached-card">
                    <div className="ppt-icon-col"><span className="ppt-badge">{draft.presentation.kind === 'markdown' ? 'MD' : 'PPTX'}</span></div>
                    <div className="ppt-info-col">
                      <div className="ppt-filename">{draft.presentation.filename}</div>
                      <div className="ppt-meta">{draft.presentation.slideCount} {draft.presentation.kind === 'markdown' ? tr('sections') : tr('slides extracted')}</div>
                    </div>
                    <div className="ppt-actions-col">
                      <button type="button" className="btn-sm" disabled={busy} onClick={() => setShowSlidesModal(true)}>{draft.presentation.kind === 'markdown' ? tr('View sections') : tr('View slides')}</button>
                      <button type="button" className="chip-icon" disabled={busy} onClick={() => set({ presentation: undefined })} title={tr('Remove presentation')} aria-label={tr('Remove presentation')}>×</button>
                    </div>
                  </div>
                )}
              </div>
              {said && <p className="hint" role="status">{said}</p>}
              <div className="vfield">
                <span className="field-label">{tr('Reference pictures')}<span>{`${tr('Optional · up to')} ${MAX_PLAN_REFS} · ${tr('the planner names the things in them and plans their sizes against each other')}`}</span></span>
                <PlanRefs refs={draft.refs} disabled={busy} onChange={setRefs} />
                {!!draft.refs.length && choice.engine === 'ollama' && <span className="hint">{tr('A local model does not see pictures: their notes are not sent either. Pick Claude, Codex or Gemini to plan from them.')}</span>}
              </div>
              <div className="new-row">
                <div className="vfield">
                  <span className="field-label">{tr('Length')}</span>
                  <div className="seg-btns" role="radiogroup" aria-label={tr('Length')}>
                    {BOARD_MINUTES.map(m => <button key={m} type="button" role="radio" aria-checked={draft.minutes === m} disabled={busy} onClick={() => set({ minutes: m })}>{m} {tr('min')}</button>)}
                  </div>
                </div>
                <div className="vfield">
                  <span className="field-label">{tr('Frame')}</span>
                  <FrameChoices value={draft.frame ?? [FRAME[0], FRAME[1]]} disabled={busy} onPick={frame => set({ frame })} />
                </div>
                <div className="vfield">
                  <span className="field-label">{tr('Language')}</span>
                  <div className="seg-btns" role="radiogroup" aria-label={tr('Language')}>
                    <button type="button" role="radio" aria-checked={draft.language === 'English'} disabled={busy} onClick={() => set({ language: 'English' })}>English</button>
                    <button type="button" role="radio" aria-checked={draft.language === 'Ukrainian' || draft.language === 'Українська'} disabled={busy} onClick={() => set({ language: 'Ukrainian' })}>🇺🇦 Українська</button>
                  </div>
                </div>
              </div>
            </section>

            <section className="new-sec" aria-labelledby="new-approach">
              <div className="sec-head"><h2 className="sec" id="new-approach"><span className="new-n">2</span>{tr('How it is shown')}</h2><p>{tr('Its style is the look, its viewport the frame')}</p></div>
              <ApproachPicks approaches={approaches.filter(a => show3d() || a.medium === '2d')} picked={approach?.id ?? draft.approach} disabled={busy} onPick={id => set({ approach: id })} />
              {medium !== '2d' && <label className="vfield"><span className="field-label">{tr('3D world')}<span>{tr('The 3D look its 3D scenes are made in')}</span></span>
                <select value={draft.world} disabled={busy} onChange={e => set({ world: e.target.value })}>
                  {!worlds.length && <option value="">{tr('No 3D looks in the library yet')}</option>}
                  {worlds.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select></label>}
            </section>

            {medium !== '3d' && <section className="new-sec" aria-labelledby="new-looks">
              <div className="sec-head"><h2 className="sec" id="new-looks"><span className="new-n">3</span>{tr('Look')}</h2><p>{tr('One per video · hover to play')}</p></div>
              <p className="hint">{tr('The components are drawn in it. Left empty, you pick it in the Motion graph workspace before the first scene is written.')}</p>
              <DeckLook presentation={draft.presentation} choice={choice} disabled={busy} then={tr('It is picked for this video.')}
                onMade={look => { setLooks(() => [{ look: look.id, version: look.versions[0].id }]); setLooksMade(n => n + 1); }} />
              <LookPicks picked={draft.looks} disabled={busy} fresh={looksMade} onChange={setLooks} />
            </section>}

            <section className="new-sec" aria-labelledby="new-notes">
              <div className="sec-head"><h2 className="sec" id="new-notes"><span className="new-n">{medium !== '3d' ? 4 : 3}</span>{tr('Notes to the planner')}</h2><p>{tr('Optional · one to a line')}</p></div>
              <textarea rows={4} value={draft.notes} disabled={busy} onChange={e => set({ notes: e.target.value })} aria-label={tr('Notes to the planner')}
                placeholder={tr('What it must say, must not say, or must correct. e.g. Use DeepSeek as the running example. Leave out quantum computing. Correct the idea that the app is the model.')} />
              <label className="check research-check" title={tr('The planner searches and reads sources for anything that can change or be disputed, instead of relying on what it remembers. Slower, and a little more expensive.')}>
                <input type="checkbox" checked={draft.research} disabled={busy || choice.engine !== 'claude'} onChange={e => set({ research: e.target.checked })} />
                {tr('Check facts on the web while planning')}{choice.engine !== 'claude' && <span className="hint"> {tr('(on Claude)')}</span>}
              </label>
            </section>
          </div>

          <aside className="new-aside" aria-label={tr('Plan it')}>
            <h2 className="sec">{tr('Plan it')}</h2>
            <dl className="new-summary">
              <div><dt>{tr('Video')}</dt><dd>{topicReady ? `${scriptWords ? `${tr('the script')} · ${timecode(scriptSeconds)}` : `${draft.minutes} min`} · ${draft.language || 'English'}` : tr('Not described yet')}</dd></div>
              <div><dt>{tr('Approach')}</dt><dd>{approach ? `${approach.name} · ${MEDIUM_LABEL[medium]}` : tr('Loading…')}</dd></div>
              <div><dt>{tr('Frame')}</dt><dd>{tr(framePreset(draft.frame ?? [FRAME[0], FRAME[1]])?.name ?? 'Wide 16:9')}</dd></div>
              <div><dt>{tr('Look')}</dt><dd>{medium === '3d' ? worlds.find(w => w.id === draft.world)?.name ?? tr('Pick a 3D world') : draft.looks.length ? tr('Picked') : tr('Choose later')}</dd></div>
              <div><dt>{tr('References')}</dt><dd>{draft.refs.length || tr('None')}</dd></div>
              <div><dt>{tr('Notes')}</dt><dd>{notes.length}</dd></div>
            </dl>
            <EngineNote choice={choice} />
            <div className="actions">
              {job ? <button type="button" className="go stop" onClick={state.cancel}>{tr('Stop')}</button>
                : <button type="button" className="go" disabled={!ready} onClick={write}>{tr('Plan the storyboard')}</button>}
            </div>
            {job && <p className="hint ticking"><span role="status">{jobLine(job)}</span> · {ENGINE_LABEL[job.engine]} {job.model} · {clock((now - job.started) / 1000)}</p>}
            {job?.sentBack?.length ? <details className="hint"><summary>{tr('Why it was sent back')}</summary><ul>{job.sentBack.at(-1)!.map(e => <li key={e}>{e}</li>)}</ul></details> : null}
            {!job && !!missing.length && <p className="hint">{tr('To plan it,')} {missing.join(' and ')}.</p>}
            {!job && !missing.length && <p className="hint">{tr('A few minutes for a long video, then the board opens and its scenes play as placeholders. It keeps going if you leave this page.')}</p>}
            {error && <p className="error" role="alert">{error}</p>}
            {!job && last && !last.ok && <p className="error">{last.error}</p>}
            {!job && last?.ok && last.cost !== undefined && <p className="hint">{tr('Planned in')} {took(last.seconds)}{andSpend(last.cost)}.</p>}
            <button type="button" className="quiet new-over" disabled={busy} onClick={startOver}>{tr('Start over')}</button>
          </aside>
        </div>
      </div>

      {showSlidesModal && draft.presentation && <SlidesModal presentation={draft.presentation} onClose={() => setShowSlidesModal(false)} />}
    </div>
  );
}

/** The slides or sections read from the attached file, over the page. */
function SlidesModal({ presentation, onClose }: { presentation: PresentationAttachment; onClose(): void }) {
  const box = useRef<HTMLDivElement>(null);
  useModalFocus(box);
  return (
    <div className="slides-modal-backdrop" onClick={onClose}>
      <div className="slides-modal" role="dialog" aria-modal="true" aria-labelledby="slides-modal-h" tabIndex={-1} ref={box}
        onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
        <div className="slides-modal-head">
          <h3 id="slides-modal-h">
            <Presentation className="glyph" aria-hidden="true" /> {presentation.filename} ({presentation.slideCount} {presentation.kind === 'markdown' ? tr('sections') : tr('slides extracted')})
          </h3>
          <button type="button" className="chip-icon" onClick={onClose} title={tr('Close')} aria-label={tr('Close')}><X className="glyph" /></button>
        </div>
        <div className="slides-modal-body">
          {presentation.slides.map(slide => (
            <div key={slide.number} className="slide-item-card">
              <div className="slide-item-title">
                <span className="slide-num-pill">#{slide.number}</span>
                {slide.title}
              </div>
              {!!slide.pictures?.length && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '8px 0' }}>
                  {slide.pictures.map(src => <img key={src} src={`/${src}`} alt="" loading="lazy" style={{ maxHeight: '140px', maxWidth: '100%', borderRadius: '6px', border: '1px solid var(--line, rgba(128,128,128,.3))' }} />)}
                </div>
              )}
              {!!slide.bullets.length && (
                <ul className="slide-item-bullets">
                  {slide.bullets.map((b, idx) => <li key={idx}>{b}</li>)}
                </ul>
              )}
              {presentation.kind === 'markdown' && !slide.bullets.length && slide.text && (
                <div className="slide-item-notes">{slide.text.length > 600 ? `${slide.text.slice(0, 600)}…` : slide.text}</div>
              )}
              {slide.notes && (
                <div className="slide-item-notes">
                  <strong>Notes:</strong> {slide.notes}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
