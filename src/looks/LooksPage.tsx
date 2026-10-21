// The look library: art directions kept across storyboards. Describe a look in words and pictures, have ten
// applications of it planned (each from another subject, seen another way), see them drawn as 2D loops in the
// look, and iterate: every round is a version, kept to compare and to go back to. A storyboard takes a version
// as its guide.
import { SettingsMenu, TopBar } from '../storyboard/AppChrome.tsx';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import BoardLook from './BoardLook.tsx';
import DeckLook, { readPptx } from './DeckLook.tsx';
import { pictureList } from '../storyboard/slide-pictures.ts';
import { andSpend } from '../agents/spend.ts';
import { lang, tr } from '../i18n/index.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import RefStrip from '../storyboard/RefStrip.tsx';
import LookPreview from './LookPreview.tsx';
import Showcase3D from './Showcase3D.tsx';
import { show3d } from '../storyboard/features.ts';
import WebglPanel from '../storyboard/WebglPanel.tsx';
import MachinesSection from './MachinesSection.tsx';
import { codeHash } from '../look-renderer/renders.ts';
import { TOPICS } from './topics.ts';
import { CopyRef } from './RefUI.tsx';
import { useModalFocus } from '../storyboard/LookPicker.tsx';
import { refText } from './refs.ts';
import { DOMAINS } from './propose.ts';
import PerspectivePicker from './PerspectivePicker.tsx';
import { perspectivesUsed } from './perspectives.ts';
import { exportLibrary, type LibraryExportProgress, type LibraryExportResult } from './export-library.ts';
import { EngineNote, store, useEngine } from '../storyboard/engine.tsx';
import { took, usd, useShotRun } from '../storyboard/run-state.tsx';
import { boardApi, type ShotJob, type StoryboardSummary } from '../storyboard/api.ts';
import { ActivityButton, ActivityNotes, useActivity } from '../storyboard/Activity.tsx';
import { FRAME_H, FRAME_W, drawSketch } from '../storyboard/sketches/index.ts';
import { FAMILY_LABEL, type StoryboardDoc } from '../storyboard/types.ts';
import { missingSkills, styleCard } from '../storyboard/animatic.ts';
import { paletteColors, recolorSketch, recolorSpec, type LookPalette } from './recolor.ts';
import {
  BOARD_APPLICATIONS, DECK_APPLICATIONS, MIX_LOOKS, SHOWCASE_SIZE, currentVersion, isDraft, libraryApi, showcaseBoard, showcaseDoc,
  type LibraryLook, type LibraryLookSummary, type LookApplication, type LookDeck, type LookJob, type LookJobDone, type LookJobStatus, type LookVersion,
} from './library.ts';

const when = (at: number) => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const PLAY_KEY = 'cs-motion.looks.play';
const TOPICS_KEY = 'cs-motion.looks.topics';

/** An application drawn in the look: a loop at its own speed while playing, else its card moment. */
function Loop({ doc, index, playing }: { doc: StoryboardDoc; index: number; playing: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    const s = doc.scenes[index], d = s.end - s.start;
    if (!playing) { drawSketch(c, doc, index, s.thumb); return; }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      drawSketch(c, doc, index, (((now - start) / 1000) % d) / d);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [doc, index, playing]);
  return <canvas ref={canvas} width={FRAME_W / 3} height={FRAME_H / 3} className="look-loop" />;
}

/** One drawn application at full size: play, pause, scrub, step through the others. */
function AppDetail({ doc, apps, index, onIndex, onClose }: { doc: StoryboardDoc; apps: LookApplication[]; index: number; onIndex(i: number): void; onClose(): void }) {
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null);
  useModalFocus(box);
  const s = doc.scenes[index], d = s.end - s.start, a = apps[index];
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  const time = useRef(0);
  useEffect(() => { time.current = 0; setT(0); }, [index]);
  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    if (!playing) { drawSketch(c, doc, index, time.current / d); return; }
    let frame = 0, last = performance.now();
    const tick = (now: number) => {
      time.current = (time.current + (now - last) / 1000) % d;
      last = now;
      drawSketch(c, doc, index, time.current / d);
      setT(time.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [doc, index, playing, d]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === ' ') { e.preventDefault(); setPlaying(p => !p); }
      else if (e.key === 'ArrowRight') onIndex((index + 1) % apps.length);
      else if (e.key === 'ArrowLeft') onIndex((index - 1 + apps.length) % apps.length);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [index, apps.length, onIndex, onClose]);
  const seek = (v: number) => {
    time.current = v; setT(v); setPlaying(false);
    const c = canvas.current?.getContext('2d');
    if (c) drawSketch(c, doc, index, v / d);
  };
  return (
    <div className="look-detail-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="look-detail" role="dialog" aria-modal="true" aria-label={a.title} tabIndex={-1} ref={box}>
        <div className="look-detail-head">
          <strong>{a.title}</strong>
          <span className="hint">{a.perspective} · {a.domain} · {index + 1} / {apps.length}</span>
          <div className="spacer" />
          <button type="button" className="icon-btn" aria-label={tr('Previous')} onClick={() => onIndex((index - 1 + apps.length) % apps.length)}><ChevronLeft className="glyph" /></button>
          <button type="button" className="icon-btn" aria-label={tr('Next')} onClick={() => onIndex((index + 1) % apps.length)}><ChevronRight className="glyph" /></button>
          <button type="button" className="icon-btn" aria-label={tr('Close')} onClick={onClose}><X className="glyph" /></button>
        </div>
        <canvas ref={canvas} width={FRAME_W} height={FRAME_H} className="look-detail-canvas" onClick={() => setPlaying(p => !p)} />
        <div className="look-detail-controls">
          <button type="button" className="quiet" onClick={() => setPlaying(p => !p)}>{playing ? tr('Pause') : tr('Play')}</button>
          <input type="range" min={0} max={d} step={0.01} value={t} onChange={e => seek(Number(e.target.value))} aria-label={tr('Time')} />
          <span className="hint">{t.toFixed(1)} / {d.toFixed(1)} s</span>
        </div>
        <p className="look-detail-brief">{a.brief}</p>
        {a.note && <p className="hint">{tr('Asked: “')}{a.note}”</p>}
      </div>
    </div>
  );
}

/** An application as planned: editable while its version is a draft. */
function AppCard({ app, at, draft, kept, onKeep, onChange, onRemove }: {
  /** Its @reference, once it is saved in a version. */
  app: LookApplication; at?: string; draft: boolean; kept?: boolean; onKeep?(on: boolean): void; onChange(app: LookApplication): void; onRemove(): void;
}) {
  const field = (key: 'title' | 'perspective' | 'domain' | 'brief', label: string, rows = 0) => draft
    ? rows
      ? <textarea aria-label={label} rows={rows} defaultValue={app[key]} onBlur={e => e.target.value.trim() !== app[key] && onChange({ ...app, [key]: e.target.value.trim() })} />
      : <input aria-label={label} defaultValue={app[key]} onBlur={e => e.target.value.trim() !== app[key] && onChange({ ...app, [key]: e.target.value.trim() })} />
    : <span>{app[key]}</span>;
  return (
    <div className="look-app plan">
      <div className="look-app-head">
        {field('title', 'Title')}
        {draft && <button type="button" className="icon-btn" aria-label={`Remove ${app.title}`} onClick={onRemove}><X className="glyph" /></button>}
      </div>
      <div className="look-app-tags">{field('perspective', 'Perspective')}<span aria-hidden="true">·</span>{field('domain', 'Subject')}</div>
      {field('brief', 'What it shows', 3)}
      <div className="hint">{app.d} s · {app.beats.map(([t, w]) => `${t}s ${w}`).join(' · ')}</div>
      {at && <CopyRef value={at} label={app.title} />}
      {draft && onKeep && <label className="check"><input type="checkbox" checked={!!kept} onChange={e => onKeep(e.target.checked)} /> {tr('Keep when proposing again')}</label>}
    </div>
  );
}

const OWN = '__own';
/** The showcase plan's source: a presentation, attached or the one the version was planned from. */
const DECK = '__deck';
/** The showcase plan's source: a storyboard's scenes, this followed by its id. */
const BOARD = '__board:';

type AddAsk = { domain: string; perspective?: string; ask?: string; app?: LookApplication; suggest?: boolean; reasoning?: 'compact' };
const ADD_REASONING_KEY = 'cs-motion.looks.add-reasoning';

/**
 * One more application, from a domain the director picks. Suggest plans one around the ones the version has and
 * shows it to edit; Add adds the suggestion as it is, or with none showing, plans one and adds it straight away.
 */
function AddApp({ v, draft, busy, ready, job, last, now, onAdd }: {
  v: LookVersion; draft: boolean; busy: boolean; ready: boolean; job: LookJobStatus['job']; last: LookJobDone | null; now: number;
  onAdd(b: AddAsk): Promise<unknown>;
}) {
  const [pick, setPick] = useState(DOMAINS[0]);
  const [own, setOwn] = useState('');
  const [perspective, setPerspective] = useState('');
  const [ask, setAsk] = useState('');
  const [reasoning, setReasoning] = useState<'standard' | 'compact'>(() => store.get(ADD_REASONING_KEY, 'standard'));
  const [suggestion, setSuggestion] = useState<LookApplication | null>(null);
  useEffect(() => { store.set(ADD_REASONING_KEY, reasoning); }, [reasoning]);
  // A suggest run that ends here shows what it planned; one for another version is not this one's.
  useEffect(() => {
    setSuggestion(last?.kind === 'add' && last.suggestion && last.version === v.id ? last.suggestion : null);
  }, [last?.id, v.id]);
  const domain = pick === OWN ? own.trim() : pick;
  const asked = { domain, ...(perspective && { perspective }), ...(ask.trim() && { ask: ask.trim() }) };
  const reasoningAsk = reasoning === 'compact' ? { reasoning: 'compact' as const } : {};
  const add = () => onAdd(suggestion ? { ...asked, domain: suggestion.domain, app: suggestion } : { ...asked, ...reasoningAsk }).then(() => { setAsk(''); setSuggestion(null); });
  return (
    <div className="looks-add">
      <div className="field-label">{tr('Add an application')}<span>{draft ? tr('Planned around the ones above, added to this version.') : `Planned around the ones above, added to a new version made from ${v.id}, and drawn.`}</span></div>
      <div className="looks-add-row">
        <select aria-label={tr('Domain')} value={pick} disabled={busy} onChange={e => setPick(e.target.value)}>
          <optgroup label={tr('Subjects')}>{DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}</optgroup>
          <optgroup label={tr('This quarter\'s videos')}>{TOPICS.map(t => <option key={t} value={t}>{t}</option>)}</optgroup>
          <option value={OWN}>{tr('Other…')}</option>
        </select>
        {pick === OWN && <input value={own} onChange={e => setOwn(e.target.value)} disabled={busy} placeholder={tr('The domain, e.g. astronomy')} aria-label={tr('Your own domain')} />}
        <PerspectivePicker value={perspective} disabled={busy} used={perspectivesUsed(v.applications)} onChange={setPerspective} />
      </div>
      <div className="looks-add-row">
        <input value={ask} onChange={e => setAsk(e.target.value)} disabled={busy} placeholder={tr('Optional: what it should show, e.g. a packet crossing routers.')} aria-label={tr('What the application should show')} />
        <label className="looks-reasoning" title={tr('Compact notes keep the model’s private reasoning terse without reducing its reasoning or final-answer allowance.')}>
          <span>{tr('Reasoning')}</span>
          <select aria-label={tr('Reasoning style')} value={reasoning} disabled={busy} onChange={e => setReasoning(e.target.value as 'standard' | 'compact')}>
            <option value="standard">{tr('Standard')}</option>
            <option value="compact">{tr('Compact notes')}</option>
          </select>
        </label>
        <button className="quiet" disabled={busy || !ready || !domain} onClick={() => onAdd({ ...asked, ...reasoningAsk, suggest: true })}
          title={tr('Plan one from this domain and show it here to edit, without adding it')}>{suggestion ? tr('Suggest another') : tr('Suggest')}</button>
        <button className={suggestion ? 'go' : 'quiet'} disabled={busy || !ready || (!suggestion && !domain)} onClick={add}
          title={suggestion ? tr('Add the suggestion as it is shown') : tr('Plan one from this domain and add it')}>{suggestion ? tr('Add this one') : tr('Add')}</button>
      </div>
      {suggestion && (
        <div className="looks-grid">
          <AppCard key={last?.id} app={suggestion} draft={!busy} onChange={setSuggestion} onRemove={() => setSuggestion(null)} />
        </div>
      )}
      {job?.kind === 'add' && <span className="hint">{tr('Planning one from')} {domain || tr('the domain')} ({job.phase}) · {took((now - job.started) / 1000)}</span>}
      {!job && last?.kind === 'add' && !last.ok && <span className="error">{last.error}</span>}
    </div>
  );
}

const EXPORT_KEY = 'cs-motion.looks.export-v2';
const kb = (bytes: number) => bytes > 1024 ** 2 ? `${(bytes / 1024 ** 2).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;

/** The whole 2D library as a page to share: every look's current version, each application a looping WebP. */
function ExportLibrary() {
  const [settings, setSettings] = useState(() => store.get(EXPORT_KEY, { width: 640, fps: 15 }));
  const [progress, setProgress] = useState<LibraryExportProgress | null>(null);
  const [result, setResult] = useState<LibraryExportResult | null>(null);
  const [error, setError] = useState('');
  const abort = useRef<AbortController | null>(null);
  useEffect(() => { store.set(EXPORT_KEY, settings); }, [settings]);
  const start = async () => {
    setError(''); setResult(null);
    abort.current = new AbortController();
    try {
      setResult(await exportLibrary(settings, { signal: abort.current.signal, onProgress: setProgress }));
    } catch (e) {
      setError((e as Error).name === 'AbortError' ? 'Export cancelled.' : (e as Error).message);
    } finally {
      abort.current = null;
      setProgress(null);
    }
  };
  const running = !!progress;
  return (
    <details className="looks-export">
      <summary>{tr('Export 2D library')}</summary>
      <p className="hint">{tr('Every look\'s current version, each application a looping animated WebP, on one page with filters. 3D is left out.')}</p>
      <div className="looks-add-row">
        <select aria-label={tr('Size')} value={settings.width} disabled={running} onChange={e => setSettings(s => ({ ...s, width: Number(e.target.value) }))}>
          <option value={480}>{tr('480 × 270 (smallest)')}</option><option value={640}>640 × 360</option><option value={854}>{tr('854 × 480 (about 4× the size)')}</option>
        </select>
        <select aria-label={tr('Frames per second')} value={settings.fps} disabled={running} onChange={e => setSettings(s => ({ ...s, fps: Number(e.target.value) }))}>
          <option value={12}>{tr('12 fps')}</option><option value={15}>{tr('15 fps')}</option><option value={24}>{tr('24 fps (heavier)')}</option>
        </select>
        {running
          ? <button className="go stop" onClick={() => abort.current?.abort()}>{tr('Stop')}</button>
          : <button className="go" onClick={start}>{tr('Export')}</button>}
      </div>
      {progress && <span className="hint">{progress.clip < progress.clips ? `${progress.clip + 1} of ${progress.clips} · ${progress.look}: ${progress.title}` : tr('Writing the page')}</span>}
      {result && <span className="hint"><a href={result.url} target="_blank" rel="noreferrer">{tr('Open the page')}</a> · {result.clips} {tr('clips ·')} {kb(result.bytes)} · {result.dir}</span>}
      {error && <span className="error">{error}</span>}
    </details>
  );
}

/** One look's version as a page of its own: the drawn applications in a grid, with no words. */
function ExportLook({ look, v }: { look: LibraryLook; v: LookVersion }) {
  const [progress, setProgress] = useState<LibraryExportProgress | null>(null);
  const [result, setResult] = useState<LibraryExportResult | null>(null);
  const [error, setError] = useState('');
  const abort = useRef<AbortController | null>(null);
  useEffect(() => { setResult(null); setError(''); }, [look.id, v.id]);
  const start = async () => {
    setError(''); setResult(null);
    abort.current = new AbortController();
    try {
      // The size and speed set for the library's export.
      const { width, fps } = store.get(EXPORT_KEY, { width: 640, fps: 15 });
      setResult(await exportLibrary({ width, fps, look: look.id, version: v.id }, { signal: abort.current.signal, onProgress: setProgress }));
    } catch (e) {
      setError((e as Error).name === 'AbortError' ? 'Export cancelled.' : (e as Error).message);
    } finally {
      abort.current = null;
      setProgress(null);
    }
  };
  return (
    <span className="looks-export-one">
      {progress
        ? <>
          <span className="hint">{progress.clip < progress.clips ? `${progress.clip + 1} of ${progress.clips}` : tr('Writing the page')}</span>
          <button type="button" className="quiet stop" onClick={() => abort.current?.abort()}>{tr('Stop')}</button>
        </>
        : <button type="button" className="quiet" onClick={start} title={tr('This version\'s drawn applications as looping animated WebPs, in a grid on a page with no words')}>{tr('Export page')}</button>}
      {result && <a className="hint" href={result.url} target="_blank" rel="noreferrer" title={result.dir}>{tr('Open the page')} · {kb(result.bytes)}</a>}
      {error && <span className="error">{error}</span>}
    </span>
  );
}

const WEBGL_KEY = 'cs-motion.looks.webgl-open';

/** The experimental WebGL renderer tried on this version's applications: opened on demand, as it takes a GPU context. */
function WebglSection({ look, v, doc, busy }: { look: LibraryLook; v: LookVersion; doc: StoryboardDoc; busy: boolean }) {
  const [open, setOpen] = useState(() => store.get(WEBGL_KEY, false));
  useEffect(() => { store.set(WEBGL_KEY, open); }, [open]);
  const sketch = v.sketch!;
  const drawn = v.applications.filter(a => sketch.scenes[a.id]).map(a => a.id);
  const hashes = useMemo(() => Object.fromEntries(Object.entries(sketch.scenes).map(([id, code]) => [id, codeHash(sketch.style, code)])), [sketch]);
  return (
    <details className="looks-webgl" open={open} onToggle={e => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary>
        <h2 className="sec">{tr('WebGL')} <span className="badge new">{tr('experimental')}</span></h2>
        <span className="hint">{tr('The applications rerendered in real 3D by the experimental WebGL renderer, beside their Canvas drawings: orbit them to see what holds up.')}</span>
      </summary>
      {open && <WebglPanel key={`${look.id}/${v.id}`} source={{ kind: 'library', look: look.id, version: v.id }} doc={doc} drawn={drawn} hashes={hashes}
        label={tr('application')} blocked={busy ? 'The look is being worked on: wait for that run' : undefined} />}
    </details>
  );
}

/** Blender's run, followed from the library's grid where no look's 3D panel is open: the look it is building. */
function Building3D({ onRun, onDone }: { onRun(job: ShotJob | null): void; onDone(): void }) {
  const run = useShotRun(onDone);
  useEffect(() => { onRun(run.job); }, [run.job?.id]);
  return null;
}

/**
 * Other palettes for a drawn version: proposed in one text call, tried at once by clicking (the drawing recoloured on
 * the page, nothing drawn again), and the one tried kept as the next version.
 */
function Palettes({ v, busy, ready, job, next, tried, onTry, onPropose, onKeep }: {
  v: LookVersion; busy: boolean; ready: boolean; job: LookJob | null; next: string; tried: LookPalette | null;
  onTry(p: LookPalette | null): void; onPropose(ask: string): void; onKeep(p: LookPalette): void;
}) {
  const [ask, setAsk] = useState('');
  const colors = useMemo(() => paletteColors(v.sketch?.style ?? ''), [v.sketch?.style]);
  if (!colors.length) return null;
  const strip = (pick: (hex: string) => string) => <span className="swatches">{colors.map(c => <i key={c.hex} style={{ background: pick(c.hex) }} />)}</span>;
  const palettes = v.palettes ?? [];
  return (
    <div className="look-palettes">
      <div className="look-palette-row" role="radiogroup" aria-label={tr('Palette')}>
        <button type="button" role="radio" aria-checked={!tried} className={`look-palette${tried ? '' : ' on'}`} onClick={() => onTry(null)} title={tr('The palette it was drawn in')}>
          {strip(h => h)}<span>{tr('Original')}</span>
        </button>
        {palettes.map((p, i) => (
          <button key={`${p.name}-${i}`} type="button" role="radio" aria-checked={tried === p} className={`look-palette${tried === p ? ' on' : ''}`}
            onClick={() => onTry(tried === p ? null : p)} title={p.mood ?? p.name}>
            {strip(h => p.colors[h] ?? h)}<span>{p.name}</span>
          </button>
        ))}
      </div>
      <div className="actions">
        <input value={ask} onChange={e => setAsk(e.target.value)} disabled={busy} placeholder={tr('Optional: what to try, e.g. dark ground; warmer; one green accent')} aria-label={tr('What the palettes should try')} />
        <button type="button" className="quiet" disabled={busy || !ready} onClick={() => onPropose(ask)}
          title={tr('Other palettes for this drawing, each recolouring every colour while keeping its role: click one to try it at once')}>
          {palettes.length ? tr('Propose more palettes') : tr('Propose other palettes')}</button>
        {tried && <button type="button" className="go" disabled={busy} onClick={() => onKeep(tried)}
          title={tr('A new version with the drawing in this palette: nothing is drawn again')}>{tr('Keep as')} {next}</button>}
        {job?.kind === 'palettes' && <span className="hint">{tr('Proposing palettes')} ({job.phase})</span>}
      </div>
    </div>
  );
}

function Spec({ v }: { v: LookVersion }) {
  const spec = v.spec;
  if (!spec) return null;
  return (
    <details className="look-spec">
      <summary>
        <span className="badge">{FAMILY_LABEL[spec.family]}</span>
        {spec.palette && <span className="swatches">{[spec.palette.paper, ...spec.palette.inks.map(i => i.color)].map(c => <i key={c} style={{ background: c }} title={c} />)}</span>}
        {spec.medium && <span className="hint">{spec.medium}</span>}
      </summary>
      {spec.signatures.length > 0 && <><div className="field-label">{tr('What makes it this look')}</div><ul>{spec.signatures.map(s => <li key={s}>{s}</li>)}</ul></>}
      {spec.avoid.length > 0 && <><div className="field-label">{tr('Avoid')}</div><ul>{spec.avoid.map(s => <li key={s}>{s}</li>)}</ul></>}
    </details>
  );
}

export default function LooksPage() {
  const choice = useEngine({ tools: false });
  const [looks, setLooks] = useState<LibraryLookSummary[] | null>(null);
  const [detail, setDetail] = useState<number | null>(null);
  const activity = useActivity('looks', libraryApi.activity);
  const [id, setId] = useState(() => new URLSearchParams(location.search).get('look') ?? '');
  const [look, setLook] = useState<LibraryLook | null>(null);
  const [versionId, setVersionId] = useState('');
  useEffect(() => setDetail(null), [id, versionId]);
  const [status, setStatus] = useState<LookJobStatus>({ job: null, last: null });
  /** The storyboard (a look's showcase is one) Blender is building in 3D, if any. */
  const [building3d, setBuilding3d] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  /** Looks picked to mix into a new one, while mixing (?mix= opens it, with the looks listed in it picked). */
  const [mixing, setMixing] = useState<string[] | null>(() => { const m = new URLSearchParams(location.search).get('mix'); return m === null ? null : m.split(',').filter(Boolean).slice(0, MIX_LOOKS.max); });
  const [mixAsk, setMixAsk] = useState('');
  const [ask, setAsk] = useState('');
  const [feedback, setFeedback] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [keep, setKeep] = useState<string[]>([]);
  const [playing, setPlaying] = useState(() => store.get(PLAY_KEY, true));
  const [topics, setTopics] = useState(() => store.get(TOPICS_KEY, false));
  /** The one subject or video the showcase is proposed from; none spreads it over many. */
  const [from, setFrom] = useState('');
  const [fromOwn, setFromOwn] = useState('');
  /** A presentation attached here to take the applications from; it goes with the look it was attached for. */
  const [attached, setAttached] = useState<LookDeck | null>(null);
  const [attaching, setAttaching] = useState(false);
  const deckInput = useRef<HTMLInputElement>(null);
  /** The storyboards a showcase can be proposed from, read when a draft is open. */
  const [boards, setBoards] = useState<StoryboardSummary[] | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => { store.set(PLAY_KEY, playing); }, [playing]);
  useEffect(() => { store.set(TOPICS_KEY, topics); }, [topics]);
  const loadList = useCallback(() => libraryApi.list().then(setLooks).catch(e => setError((e as Error).message)), []);
  useEffect(() => { loadList(); }, [loadList]);

  const loadLook = useCallback(async (which = id) => {
    if (!which) { setLook(null); return; }
    try {
      const l = await libraryApi.get(which);
      setLook(l);
      setVersionId(v => l.versions.some(x => x.id === v) ? v : (currentVersion(l)?.id ?? ''));
    } catch (e) {
      // Never leave another look on screen under this one's name: a button there would act on the wrong look.
      setLook(null);
      setError((e as Error).message);
      loadList();
    }
  }, [id, loadList]);
  // Back on the tab: what changed meanwhile shows (a run that ended, or a build cut off part way).
  useEffect(() => {
    const back = () => { if (document.visibilityState === 'visible') { loadLook(); loadList(); } };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [loadLook, loadList]);
  useEffect(() => {
    // The look picked before stays on screen only until this one arrives, never in its place.
    setLook(l => l?.id === id ? l : null);
    setError('');
    setAttached(null);
    loadLook();
    // Opening a look and going back to the library are steps the browser's back and forward retrace.
    const url = new URL(location.href);
    if (id) url.searchParams.set('look', id); else url.searchParams.delete('look');
    if (url.href !== location.href) { history.pushState(null, '', url); scrollTo(0, 0); }
  }, [id, loadLook]);
  useEffect(() => {
    const moved = () => setId(new URLSearchParams(location.search).get('look') ?? '');
    addEventListener('popstate', moved);
    return () => removeEventListener('popstate', moved);
  }, []);

  // While a run works on the look: its progress, and the look as it saves more of it.
  const job = status.job;
  useEffect(() => {
    if (!id) return;
    let stop = false;
    (async () => {
      let seen = -1, ran = false;
      for (;;) {
        const s = await libraryApi.status(id).catch(() => null);
        if (stop) return;
        if (s) {
          setStatus(s);
          const progress = s.job ? s.job.done.length + s.job.failed.length : -2;
          if (progress !== seen) { seen = progress; loadLook(); }
          // A run that ends changes what the look renders: its preview in the list too.
          if (!s.job) { if (ran) loadList(); return; }
          ran = true;
        }
        await sleep(1500);
      }
    })();
    return () => { stop = true; };
  }, [id, job?.id, loadLook, loadList]);
  useEffect(() => {
    if (!job) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [job?.id]);

  const v = look?.versions.find(x => x.id === versionId) ?? (look ? currentVersion(look) : undefined);
  // A version made for a storyboard is proposed from its scenes, and one made or planned from a presentation from
  // that, with nothing attached again, unless another source is picked. Its deck can arrive after the version does (a
  // look being read from one): it is picked then. Another look's storyboard or deck is not carried over to this one.
  useEffect(() => { setFrom(f => v?.board ? `${BOARD}${v.board.id}` : v?.deck ? DECK : (f === DECK && !attached) || f.startsWith(BOARD) ? '' : f); }, [look?.id, v?.id, v?.deck?.filename, v?.board?.id]);
  const [tried, setTried] = useState<LookPalette | null>(null);
  useEffect(() => { setTried(null); }, [look?.id, v?.id]);
  // The palette being tried recolours the drawing on the page only: nothing is saved until it is kept.
  const shown = useMemo(() => v && tried && v.sketch ? { ...v, sketch: recolorSketch(v.sketch, tried.colors), ...(v.spec && { spec: recolorSpec(v.spec, tried.colors) }) } : v, [v, tried]);
  const doc = useMemo(() => look && shown ? showcaseDoc(look, shown) : null, [look, shown]);
  const draft = !!v && isDraft(v);
  useEffect(() => { if (draft && !boards) boardApi.list().then(list => setBoards(list.filter(b => !b.error && b.scenes > 0))).catch(() => setBoards([])); }, [draft, boards]);
  const busy = !!job;
  const missing = v?.sketch ? v.applications.filter(a => !v.sketch!.scenes[a.id]) : [];
  const run = { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };
  const fromBoard = from.startsWith(BOARD) ? from.slice(BOARD.length) : '';
  const fromDomain = from === OWN ? fromOwn.trim() : from === DECK || fromBoard ? '' : from;
  /** The presentation the applications come from: one attached here, else the one this version was planned from. */
  const deck = attached ?? v?.deck;
  const deckName = deck?.filename.replace(/\.pptx$/i, '') ?? '';

  const act = async (work: () => Promise<unknown>) => {
    setError('');
    try { await work(); } catch (e) { setError((e as Error).message); }
  };
  const begin = (started: Promise<unknown>) => act(async () => { await started; setStatus(await libraryApi.status(id)); });

  const create = () => act(async () => {
    const made = await libraryApi.create({ name: newName.trim(), notes: '', refs: [] });
    setNewName('');
    await loadList();
    setId(made.id);
  });
  const stopMixing = () => {
    setMixing(null);
    const url = new URL(location.href);
    url.searchParams.delete('mix');
    history.replaceState(null, '', url);
  };
  const pickToMix = (look: string) => setMixing(all => !all ? all : all.includes(look) ? all.filter(x => x !== look) : all.length < MIX_LOOKS.max ? [...all, look] : all);
  const mixed = (mixing ?? []).flatMap(m => looks?.find(l => l.id === m) ?? []);
  const mix = () => act(async () => {
    const { look: made } = await libraryApi.mix({ ...run, looks: mixed.map(l => ({ look: l.id, version: l.version })), ...(mixAsk.trim() && { ask: mixAsk.trim() }) });
    stopMixing();
    setMixAsk('');
    await loadList();
    setId(made.id);
  });
  const edit = (change: { notes?: string; refs?: string[]; applications?: LookApplication[] }) => act(async () => {
    if (!look || !v) return;
    setLook(await libraryApi.edit(look.id, { version: v.id, ...change }));
  });
  const branch = () => act(async () => {
    if (!look || !v) return;
    const l = await libraryApi.branch(look.id, v.id);
    setLook(l);
    setVersionId(l.versions[0].id);
  });
  const propose = () => v && begin(libraryApi.propose(id, { ...run, version: v.id, ask, keep: keep.filter(k => v.applications.some(a => a.id === k)), ...(from === DECK ? deck && { deck } : fromBoard ? { board: fromBoard } : fromDomain ? { domain: fromDomain } : { topics }) }));
  const attachDeck = (file: File) => act(async () => {
    setAttaching(true);
    try {
      const p = await readPptx(file);
      setAttached({ filename: p.filename, text: p.summaryText, slides: p.slideCount, pictures: pictureList(p) });
      setFrom(DECK);
    } finally { setAttaching(false); }
  });
  const sketch = () => v && begin(libraryApi.sketch(id, { ...run, version: v.id }).then(j => { setVersionId(j.version); return j; }));
  const redraw = () => v && confirm(`Redraw ${v.id} in 2D from scratch with ${choice.model}, as a new version? ${v.id} keeps its drawing.`)
    && begin(libraryApi.sketch(id, { ...run, version: v.id, rebuild: true }).then(j => { setVersionId(j.version); return j; }));
  const redrawOnStyle = () => v && confirm(`Redraw every application of ${v.id} with ${choice.model}, on the style ${v.id} has (its recipe and helpers kept as they are), as a new version? No application is added and the style is not rewritten; ${v.id} keeps its drawing.`)
    && begin(libraryApi.sketch(id, { ...run, version: v.id, redraw: true }).then(j => { setVersionId(j.version); return j; }));
  const teach = () => v && confirm(`Teach ${v.id}'s style with ${choice.model}: a new version whose style adds this look's way of composing and moving (helpers and a recipe), learnt from its drawn applications, so other models draw in it more like it. Its applications are kept as they are.`)
    && begin(libraryApi.teach(id, { ...run, version: v.id }).then(j => { setVersionId(j.version); return j; }));
  const iterate = () => v && begin(libraryApi.sketch(id, { ...run, version: v.id, feedback, notes }).then(j => {
    setVersionId(j.version);
    setFeedback('');
    setNotes({});
    return j;
  }));
  const addApp = (b: AddAsk) => v
    ? begin(libraryApi.add(id, { ...run, version: v.id, ...b }).then(j => { setVersionId(j.version); return j; }))
    : Promise.resolve();
  const nextId = look ? `v${look.versions.reduce((n, x) => Math.max(n, Number(x.id.slice(1))), 0) + 1}` : '';
  const proposePalettes = (paletteAsk: string) => v && begin(libraryApi.palettes(id, { ...run, version: v.id, ...(paletteAsk.trim() && { ask: paletteAsk.trim() }) }));
  const keepPalette = (p: LookPalette) => v && act(async () => {
    const l = await libraryApi.keepPalette(id, { version: v.id, palette: p });
    setLook(l);
    setVersionId(l.versions[0].id);
    setTried(null);
    await loadList();
  });
  const removeLook = () => look && confirm(`Delete the look "${look.name}" and all its versions?`) && act(async () => {
    await libraryApi.remove(look.id);
    setId('');
    await loadList();
  });

  const lastHere = status.last && status.last.look === id ? status.last : null;
  const noted = Object.values(notes).filter(n => n.trim()).length;
  /** The library's grid shows with no look open, and while mixing, to pick the looks from. */
  const library = !id || mixing !== null;

  return (
    <div className="sb looks">
      <TopBar section="looks" engine>
        <div className="spacer" />
        <SettingsMenu />
        <ActivityButton state={activity} doc={null} scope={tr('the look library')} />
      </TopBar>

      <div className="looks-page">
        {library ? (
          <main className="looks-library" aria-labelledby="looks-library-h">
            {show3d() && <Building3D onRun={j => setBuilding3d(j?.board ?? null)} onDone={loadList} />}
            {error && <p className="error" role="alert">{error}</p>}
            <div className="looks-intro">
              <h1 id="looks-library-h">{tr('Look library')}</h1>
              <p>{tr('Art directions kept across storyboards. Each is tried on ten applications, from different subjects and seen in different ways, drawn as short 2D loops; every round of changes is a version, and a storyboard takes one as its guide.')}</p>
            </div>
            <div className="looks-tools">
              <form className="looks-new" onSubmit={e => { e.preventDefault(); if (newName.trim()) create(); }}>
                <input value={newName} onChange={e => setNewName(e.target.value)} placeholder={tr('New look\'s name')} aria-label={tr('New look\'s name')} />
                <button className="go" disabled={!newName.trim()}>{tr('New look')}</button>
              </form>
              {mixing ? <div className="looks-mix" role="group" aria-label={tr('Mix looks')}>
                <div className="field-label">{tr('Mix looks')}<span>{tr('Pick')} {MIX_LOOKS.min} {tr('or')} {MIX_LOOKS.max} {tr('in the list below')}</span></div>
                <p className="looks-mix-picked">{mixed.length ? mixed.map(l => l.name).join(' × ') : tr('None picked yet')}</p>
                <textarea rows={3} value={mixAsk} onChange={e => setMixAsk(e.target.value)} aria-label={tr('What to take from each')}
                  placeholder={tr('Optional. e.g. The cel shading and outlines from one, the palette and white grid from the other.')} />
                <EngineNote choice={choice} />
                <p className="hint">{tr('The mix is a new look with its own words and parts and no pictures; then propose its showcase and draw it like any look.')}</p>
                <div className="actions">
                  <button className="go" disabled={mixed.length < MIX_LOOKS.min || !choice.ready} onClick={mix}>{tr('Mix into a new look')}</button>
                  <button className="quiet" onClick={stopMixing}>{tr('Cancel')}</button>
                </div>
              </div> : <button type="button" className="quiet looks-mix-start" onClick={() => setMixing([])}>{tr('Mix looks into a new one…')}</button>}
              {!mixing && <DeckLook choice={choice} then={tr('It opens here.')} onMade={async made => { await loadList(); setId(made.id); }} />}
              {!mixing && <BoardLook choice={choice} then={tr('It opens here.')} onMade={async made => { await loadList(); setId(made.id); }} />}
              <ExportLibrary />
            </div>
            <div className="looks-gallery">
              {looks?.map(l => (
                <button key={l.id} type="button" className={`looks-item${mixing?.includes(l.id) ? ' picked' : ''}`}
                  aria-pressed={mixing ? mixing.includes(l.id) : undefined} onClick={() => mixing ? pickToMix(l.id) : setId(l.id)}>
                  {mixing && <span className="looks-mix-mark" aria-hidden="true">{mixing.includes(l.id) ? mixing.indexOf(l.id) + 1 : ''}</span>}
                  <LookPreview look={l} playing={playing} />
                  <span className="looks-name">{l.name}</span>
                  <span className="hint">{l.versions} {tr('version')}{l.versions === 1 ? '' : 's'}{l.current ? ` · ${l.current} current` : ''}{building3d === showcaseBoard(l.id) && <span className="busy3d"> {tr('· building in 3D')}</span>}</span>
                </button>
              ))}
            </div>
            {looks && !looks.length && <p className="hint">{tr('No looks yet. Name one above to start: describe it in words and pictures, and its showcase is planned and drawn from them.')}</p>}
            <MachinesSection choice={choice} />
          </main>
        ) : (
        <main className="looks-main">
          {error && <p className="error" role="alert">{error}</p>}
          {look && look.id === id && v && doc && (
            <>
              <div className="looks-head">
                <button type="button" className="quiet looks-back" onClick={() => setId('')}>← {tr('All looks')}</button>
                <input className="looks-title" defaultValue={look.name} key={look.id} aria-label={tr('Look name')}
                  onBlur={e => { const name = e.target.value.trim(); if (name && name !== look.name) act(async () => { setLook(await libraryApi.rename(look.id, name)); loadList(); }); }} />
                <CopyRef value={refText(look.id, v.id)} label={`${look.name} ${v.id}`} />
                <button type="button" className="quiet" onClick={() => setMixing([look.id])} title={tr('Mix looks into a new one…')}>{tr('Mix with other looks…')}</button>
                <button type="button" className="quiet" onClick={removeLook} disabled={busy}>{tr('Delete look')}</button>
              </div>

              <div className="looks-versions" role="tablist" aria-label={tr('Versions')}>
                {look.versions.map(x => (
                  <button key={x.id} role="tab" aria-selected={x.id === v.id} onClick={() => setVersionId(x.id)} className="looks-version">
                    <strong>{x.id}</strong>{look.current === x.id && <span className="badge solid">{tr('current')}</span>}
                    {isDraft(x) && <span className="badge new">{tr('draft')}</span>}
                    {x.sketch?.taught && <span className="badge" title={`${tr('Style taught by')} ${x.sketch.taught.model}`}>{tr('taught')}</span>}
                    <span className="hint">{when(x.at)}{x.from ? ` · from ${x.from}` : ''}</span>
                  </button>
                ))}
              </div>
              <div className="actions">
                {look.current !== v.id && !draft && <button className="quiet" onClick={() => act(async () => setLook(await libraryApi.setCurrent(look.id, v.id)))}>{tr('Make')} {v.id} {tr('current')}</button>}
                {look.versions.length > 1 && <button className="quiet" disabled={busy} onClick={() => confirm(`Delete ${v.id}?`) && act(async () => { const l = await libraryApi.removeVersion(look.id, v.id); setLook(l); setVersionId(currentVersion(l)?.id ?? ''); })}>{tr('Delete')} {v.id}</button>}
                {v.ask && <span className="hint">{tr('Asked of it: “')}{v.ask}”</span>}
              </div>

              <section className="looks-direction">
                <div className="field-label">{tr('Art direction')}<span>{draft ? tr('Words and pictures: what every frame in this look is.') : `${v.id} is ${v.sketch ? 'drawn' : 'built'} and kept as it is.`}</span></div>
                {draft
                  ? <textarea key={`${v.id}:${v.notes.length}:${v.notes.slice(-24)}`} defaultValue={v.notes} rows={6} disabled={busy} onBlur={e => e.target.value !== v.notes && edit({ notes: e.target.value })}
                    placeholder={tr('e.g. Two-ink risograph print of isometric 3D dioramas: warm off-white paper, ink blue #2B4C9B and fluorescent pink #FF4F9A, shading as coarse grain, no gradients; thick even outlines; condensed grotesque type set small.')} />
                  : <p className="looks-notes">{v.notes || <span className="hint">{tr('No words: the pictures are the look.')}</span>}</p>}
                {draft
                  ? <RefStrip refs={v.refs} onChange={refs => edit({ refs })} label={tr('Look pictures')} max={8} />
                  : <div className="refs">{v.refs.map(r => <a key={r} className="ref" href={`/scenes/${r}`} target="_blank" rel="noreferrer"><img src={`/scenes/${r}`} alt="" /></a>)}</div>}
                {v.board && <p className="hint">{tr('Made for the storyboard')} <a href={`/storyboard.html?board=${encodeURIComponent(v.board.id)}`}>{v.board.title}</a></p>}
                {!draft && <div className="actions"><button className="quiet" onClick={branch} disabled={busy}>{tr('Change the words or pictures (new version)')}</button></div>}
                {(job?.kind === 'mix' || job?.kind === 'deck' || job?.kind === 'board') && <div className="actions"><span className="hint" role="status">{job.kind === 'mix' ? tr('Mixing: writing its words and parts') : job.kind === 'deck' ? tr('Reading the presentation\'s pictures: writing its words and parts') : tr('Reading the storyboard\'s plan: writing its words, parts and first applications')} ({job.phase}) · {took((now - job.started) / 1000)}</span>
                  <button className="quiet" onClick={() => act(() => libraryApi.cancel(id))}>{tr('Stop')}</button></div>}
                {!job && (lastHere?.kind === 'mix' || lastHere?.kind === 'deck' || lastHere?.kind === 'board') && <p className={lastHere.ok ? 'hint' : 'error'}>{lastHere.ok ? `${lastHere.kind === 'mix' ? tr('Mixed in') : lastHere.kind === 'deck' ? tr('Read from the presentation in') : tr('Written for the storyboard in')} ${took(lastHere.seconds)}${andSpend(lastHere.cost)}. ${v.applications.length ? tr('Next: draw it in 2D, or change its showcase first.') : tr('Next: propose its showcase.')}` : lastHere.error}</p>}
                <Spec v={shown ?? v} />
              </section>

              {draft && (
                <section className="looks-plan" aria-labelledby="looks-plan-h">
                  <div className="looks-showcase-head">
                    <h2 className="sec" id="looks-plan-h">{tr('Showcase plan')}</h2>
                    <span className="hint">{v.applications.length ? `${v.applications.length} applications: edit them, or keep some and propose again` : tr('Not planned yet')}</span>
                  </div>
                  {v.applications.length ? (
                    <div className="looks-grid">
                      {v.applications.map((a, i) => (
                        <AppCard key={`${v.id}-${a.id}`} app={a} at={refText(look.id, v.id, a.id)} draft={!busy} kept={keep.includes(a.id)}
                          onKeep={on => setKeep(k => on ? [...k, a.id] : k.filter(x => x !== a.id))}
                          onChange={next => edit({ applications: v.applications.map((x, k) => k === i ? next : x) })}
                          onRemove={() => edit({ applications: v.applications.filter((_, k) => k !== i) })} />
                      ))}
                    </div>
                  ) : <p className="hint">{from === DECK
                    ? tr('Propose the showcase: {n} applications of the look, all from the presentation’s content, each a different idea from it seen a different way (isometric, flat front-on, top-down, close-up, wide, cutaway…).', { n: DECK_APPLICATIONS })
                    : fromBoard
                    ? tr('Propose the showcase: {n} applications of the look, all from the storyboard’s scenes, each a different scene seen a different way (isometric, flat front-on, top-down, close-up, wide, cutaway…).', { n: BOARD_APPLICATIONS })
                    : fromDomain
                    ? tr('Propose the showcase: ten applications of the look, all from {domain}, each seen a different way (isometric, flat front-on, top-down, close-up, wide, cutaway…).', { domain: fromDomain })
                    : <>{tr('Propose the showcase: ten applications of the look, each from a different')} {topics ? tr('one of this quarter\'s videos') : tr('subject')} {tr('and seen a different way (isometric, flat front-on, top-down, close-up, wide, cutaway…).')}</>}</p>}
                  {v.applications.length > 0 && <AddApp v={v} draft busy={busy} ready={choice.ready} job={job} last={lastHere} now={now} onAdd={addApp} />}
                  <div className="looks-run">
                    <input value={ask} onChange={e => setAsk(e.target.value)} disabled={busy} placeholder={tr('Optional: what the applications should explore, e.g. more data graphics; one dark scene; a character.')} aria-label={tr('What the applications should explore')} />
                    <div className="actions">
                      <select aria-label={tr('Where the applications come from')} value={from} disabled={busy || attaching}
                        onChange={e => { setFrom(e.target.value); if (e.target.value === DECK && !deck) deckInput.current?.click(); }}
                        title={tr('Take every application from one subject or video, from a presentation or a storyboard, or spread them over many.')}>
                        <option value="">{tr('A different subject each')}</option>
                        <option value={DECK}>{deck ? tr('From the presentation “{name}”', { name: deckName }) : tr('From a PowerPoint presentation…')}</option>
                        {v.board && <option value={`${BOARD}${v.board.id}`}>{tr('From the storyboard “{name}”', { name: v.board.title })}</option>}
                        {!!boards?.some(b => b.name !== v.board?.id) && <optgroup label={tr('From a storyboard\'s scenes')}>
                          {boards.filter(b => b.name !== v.board?.id).map(b => <option key={b.name} value={`${BOARD}${b.name}`}>{b.title}</option>)}
                        </optgroup>}
                        <optgroup label={tr('Subjects')}>{DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}</optgroup>
                        <optgroup label={tr('This quarter\'s videos')}>{TOPICS.map(t => <option key={t} value={t}>{t}</option>)}</optgroup>
                        <option value={OWN}>{tr('Other…')}</option>
                      </select>
                      {from === OWN && <input value={fromOwn} onChange={e => setFromOwn(e.target.value)} disabled={busy} placeholder={tr('The domain, e.g. astronomy')} aria-label={tr('Your own domain')} />}
                      {from === DECK && <>
                        <button type="button" className="quiet" disabled={busy || attaching} onClick={() => deckInput.current?.click()}>
                          {attaching ? tr('Reading the presentation…') : deck ? tr('Another .pptx…') : tr('Attach a .pptx…')}</button>
                        {deck && !attaching && <span className="hint">{[deck.slides && tr('{n} slides', { n: deck.slides }), !attached && deck.pictures?.length && tr('{n} of its pictures kept', { n: deck.pictures.length }), deck.topic, !attached && tr('kept with this look: nothing to attach')].filter(Boolean).join(' · ')}</span>}
                      </>}
                      <input ref={deckInput} type="file" hidden accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                        onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) attachDeck(file); }} />
                      {!from && <label className="check" title={`Take every application from the ${TOPICS.length} videos planned this quarter (CS, dev, AI: src/looks/topics.ts), never from maths, biology and the other general subjects.`}>
                        <input type="checkbox" checked={topics} disabled={busy} onChange={e => setTopics(e.target.checked)} /> {tr('Quarter\'s topics only')}
                      </label>}
                      <button className={v.applications.length ? 'quiet' : 'go'} disabled={busy || attaching || !choice.ready || (!v.notes.trim() && !v.refs.length) || (from === OWN && !fromDomain) || (from === DECK && !deck)} onClick={propose}
                        title={!v.notes.trim() && !v.refs.length ? tr('Describe the look in words or pictures first') : from === OWN && !fromDomain ? tr('Name the subject first') : from === DECK && !deck ? tr('Attach a .pptx first') : from === DECK ? tr('{n} applications from the presentation, planned around any you keep', { n: DECK_APPLICATIONS }) : fromBoard ? tr('{n} applications from the storyboard\'s scenes, planned around any you keep', { n: BOARD_APPLICATIONS }) : undefined}>{v.applications.length ? `Propose again${keep.length ? ` (keeping ${keep.length})` : ''}` : tr('Propose the showcase')}</button>
                      {job?.kind === 'propose' && <span className="hint">{tr('Planning (')}{job.phase}) · {took((now - job.started) / 1000)}</span>}
                    </div>
                  </div>
                </section>
              )}

              {v.applications.length > 0 && (
                <section className="looks-showcase" aria-labelledby="looks-2d-h">
                  <div className="looks-showcase-head">
                    <h2 className="sec" id="looks-2d-h">2D</h2>
                    {v.sketch ? <span className="looks-showcase-tools">
                      <ExportLook look={look} v={v} />
                      <label className="check"><input type="checkbox" checked={playing} onChange={e => setPlaying(e.target.checked)} /> {tr('Play')}</label>
                    </span>
                      : <span className="hint">{tr('Each application drawn as a short loop in the look: quick and cheap, and what the 3D build follows.')}</span>}
                  </div>
                  {v.sketch && <Palettes v={v} busy={busy} ready={choice.ready} job={job} next={nextId} tried={tried} onTry={setTried} onPropose={proposePalettes} onKeep={keepPalette} />}
                  {v.sketch && !missingSkills(v.sketch.style).length && (
                    <details className="look-skill">
                      <summary>{tr('How this look draws')}{v.sketch.taught && <span className="hint"> · {tr('taught by')} {v.sketch.taught.model} {tr('from')} {v.from}{tr('\'s applications, which are kept unchanged')}</span>}</summary>
                      <p className="hint">{tr('Its style\'s recipe and helpers: what every model drawing in this look is shown and asked to compose, local ones especially.')}</p>
                      <pre>{styleCard(v.sketch.style)}</pre>
                    </details>
                  )}
                  {v.sketch && (
                    <div className="looks-grid">
                      {v.applications.map((a, i) => (
                        <figure key={a.id} className="look-app">
                          {v.sketch!.scenes[a.id]
                            ? <button type="button" className="look-loop-open" onClick={() => setDetail(i)} aria-label={`Open ${a.title}`}><Loop doc={doc} index={i} playing={playing} /></button>
                            : <div className="look-loop empty-loop">{job?.drawing.includes(a.id) ? tr('Drawing…') : v.sketch!.failed?.find(f => f.scene === a.id)?.error ?? tr('Not drawn yet')}</div>}
                          <figcaption>
                            <strong>{a.title}</strong>
                            <span className="hint">{a.perspective} · {a.domain}</span>
                            <CopyRef value={refText(look.id, v.id, a.id)} label={a.title} />
                            {a.note && <span className="hint">{tr('Asked: “')}{a.note}”</span>}
                            <input aria-label={`Note on ${a.title} for the next version`} placeholder={tr('Note for the next version')} value={notes[a.id] ?? ''} disabled={busy}
                              onChange={e => setNotes(n => ({ ...n, [a.id]: e.target.value }))} />
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  )}
                  {v.sketch && detail !== null && v.applications[detail] && v.sketch.scenes[v.applications[detail].id] && (
                    <AppDetail doc={doc} apps={v.applications} index={detail} onClose={() => setDetail(null)}
                      onIndex={i => { const drawn = v.applications.map((x, k) => [x, k] as const).filter(([x]) => v.sketch!.scenes[x.id]).map(([, k]) => k);
                        const step = (i - detail + v.applications.length) % v.applications.length === 1 ? 1 : -1;
                        let k = detail; do { k = (k + step + v.applications.length) % v.applications.length; } while (!drawn.includes(k) && k !== detail); setDetail(k); }} />
                  )}
                  {!draft && <AddApp v={v} draft={false} busy={busy} ready={choice.ready} job={job} last={lastHere} now={now} onAdd={addApp} />}
                  <div className="looks-run">
                    {v.sketch && (
                      <>
                        <div className="field-label">{tr('Next version')}<span>{noted ? `${noted} application note${noted === 1 ? '' : 's'}` : tr('What to change, for the whole look')}</span></div>
                        <textarea value={feedback} onChange={e => setFeedback(e.target.value)} rows={3} disabled={busy}
                          placeholder={tr('e.g. Less pink, more paper; outlines thinner; type smaller and set in caps; the grain coarser in shadows.')} />
                      </>
                    )}
                    <EngineNote choice={choice} />
                    <div className="actions">
                      {busy
                        ? <button className="go stop" onClick={() => act(() => libraryApi.cancel(id))}>{tr('Stop')}</button>
                        : !v.sketch
                          ? <button className="go" disabled={!choice.ready} onClick={sketch}>{tr('Draw it in 2D')}</button>
                          : <>
                            {missing.length > 0 && <button className="go" disabled={!choice.ready} onClick={sketch} title={tr('Carry on the drawing: only the applications not drawn yet, in the style it has')}>{tr('Continue: draw the')} {missing.length} {tr('missing')}</button>}
                            <button className="quiet" disabled={!choice.ready} onClick={redraw} title={tr('Draw it again from nothing as a new version, keeping this one: for a drawing that went wrong, or with a better model')}>{tr('Redraw from scratch')}</button>
                            <button className="quiet" disabled={!choice.ready} onClick={redrawOnStyle}
                              title={tr('Draw every application again on this style, as a new version: to compare models on the same style and recipe')}>{tr('Redraw on this style')}</button>
                            {!missing.length && missingSkills(v.sketch.style).length > 0 && <button className="quiet" disabled={!choice.ready} onClick={teach}
                              title={tr('A new version whose style adds this look\'s way of composing and moving, learnt from its applications: what lets other models, local ones especially, draw in it well')}>{tr('Teach its style')}</button>}
                            <button className="go" disabled={!choice.ready || (!feedback.trim() && !noted)} onClick={iterate}>{tr('Make')} {`v${look.versions.reduce((n, x) => Math.max(n, Number(x.id.slice(1))), 0) + 1}`}</button>
                          </>}
                      {job?.kind === 'teach' && <span className="hint">{tr('Teaching the style')} ({job.phase}) · {job.version} · {took((now - job.started) / 1000)}</span>}
                      {job?.kind === 'sketch' && <span className="hint">{job.phase === 'style' ? tr('Writing the style') : `Drawing ${job.done.length + job.failed.length} of ${job.todo.length}${job.todo.length < v.applications.length ? ` (the rest kept)` : ''}`} · {job.version} · {took((now - job.started) / 1000)}</span>}
                      {!job && lastHere && <span className={lastHere.ok ? 'hint' : 'error'}>{lastHere.ok ? `Done in ${took(lastHere.seconds)}` : lastHere.error}{andSpend(lastHere.cost)}</span>}
                    </div>
                  </div>
                </section>
              )}

              {v.sketch && show3d() && <WebglSection look={look} v={v} doc={doc} busy={busy} />}

              {v.applications.length > 0 && show3d() && <Showcase3D key={look.id} look={look} v={v} doc={doc} busy2d={busy} onChanged={() => { loadLook(); loadList(); }} onVersion={setVersionId} onRun={j => setBuilding3d(j?.board ?? null)} />}
            </>
          )}
        </main>
        )}
      </div>
      <ActivityNotes state={activity} doc={null} />
    </div>
  );
}
