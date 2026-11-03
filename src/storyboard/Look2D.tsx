import { lang, tr } from '../i18n/index.ts';
import { Check, ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react';
import { andSpend } from '../agents/spend.ts';
import { Disclosure, Help } from './ui-state.tsx';
// The video in a look, in 2D: trying looks on its own scenes (Look & style), and what producing it in the one chosen
// shares with them (the 2D animatic workspace is Animatic2D.tsx). Staged anew (the default), a look is drawn the way
// the look library draws its showcase: a director decides from the explanation how the look shows each thing and
// each scene, a style is written in the look, then each scene is drawn from its direction. The sketch mock is for
// review only and none of it is sent. Producing does it all in one run, every scene and then the cuts.
import { useEffect, useMemo, useRef, useState } from 'react';
import { libraryApi, type LibraryLookSummary } from '../looks/library.ts';
import LookPreview from '../looks/LookPreview.tsx';
import { LookChoice, LookPickerModal, useModalFocus, type LookPickItem } from './LookPicker.tsx';
import { NewLookModal } from './NewLook.tsx';
import { graphId, sgLooksApi, type GraphLooks } from '../sg/api.ts';
import { look2dApi, MAX_LOOK2D_FRAMES, type Look2DRequest, type Look2DStatus } from './api.ts';
import { EngineNote, store, useEngine } from './engine.tsx';
import { LookRunPanel } from './LookRun.tsx';
import { ComposeLooks } from './ComposeLooks.tsx';
import { contentHash } from './content-hash.ts';
import { changedSinceDrawn } from './staleness.ts';
import { took, usd } from './run-state.tsx';
import { FRAME_H, FRAME_W, SKETCH_FONTS, blockingFrames, drawSketch, drawnInLook, videoInLook } from './sketches/index.ts';
import { transitionOf } from './animatic.ts';
import { defaultMoments, durationOf, earlierDrawings, keyMoments, pad2, sceneLookOf, type Look2D, type Staging, type StoryboardDoc } from './types.ts';
import { RunUse } from './meters.tsx';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const when = (at: number) => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenesKey = (board: string) => `cs-motion.storyboard.look2d-scenes.${board}`;
/** Canvas code or scene graph; a new key, so the scene graph default saved before is not kept. */
const FORMAT_KEY = 'cs-motion.storyboard.look2d-format';

/** Which library looks have a scene graph version, read again every few seconds while one is being rewritten. */
function useGraphLooks() {
  const [state, setState] = useState<GraphLooks | null>(null);
  const load = () => sgLooksApi.list().then(setState).catch(() => undefined);
  useEffect(() => { load(); }, []);
  const busy = !!state?.jobs.some(j => j.alive);
  useEffect(() => { if (!busy) return; const id = setInterval(load, 5000); return () => clearInterval(id); }, [busy]);
  return { state, reload: load };
}

/** What a look's style says it depicts the video's things as: its "// Depicts:" lines. */
/** A preview's frames a second: enough to read the motion of a few at once. */
const FPS = 20;

/** What a look run is doing, in a line. */
export function runLine(doc: StoryboardDoc, job: NonNullable<Look2DStatus['job']>, named = true): string {
  const sc = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`, inLook = named ? ` in ${job.name}` : '';
  const counts = `${job.done.length} of ${job.scenes.length}${job.drawing.length ? ` · now ${job.drawing.map(sc).join(', ')}` : ''}${job.failed.length ? ` · ${job.failed.length} failed` : ''}`;
  const now = job.phase === 'direction' ? `Directing the video${inLook}…` : job.phase === 'style' ? job.kind === 'restyle' ? `Redrawing a thing in the style${inLook}…` : `Writing the style${inLook}…` : job.phase === 'objects' ? `Making the video's objects${inLook}…`
    : job.phase === 'connect' ? `Connecting cuts${inLook}${job.drawing.length ? ` · now ${job.drawing.map(sc).join(', ')}` : ''}` : `${job.kind === 'connect' ? 'Connecting' : job.kind === 'restyle' ? 'Bringing scenes onto the style' : 'Drawing'}${inLook} · ${counts}`;
  return `${now}${job.queued ? ` · then ${job.queued} more look${job.queued === 1 ? '' : 's'}` : ''}`;
}

/** The mock's frames are sent only to keep the mock's layout; a look staged anew is drawn from its direction. */
/** The mock's frames for a look keeping its layout; a look drawn from the stills is sent them by the server. */
export const framesFor = (doc: StoryboardDoc, look: Pick<Look2D, 'staging' | 'fromStills'>, ids: string[]) => look.staging === 'keep' && !look.fromStills ? { frames: mockFrames(doc, ids) } : {};

/** Each scene to connect, seen at the cut: the last frame of the scene before, and its own first moment. */
export function cutFrames(doc: StoryboardDoc, look: Look2D, ids: string[]): NonNullable<Look2DRequest['frames']> {
  // As the video plays: the scene before in its own look, so a cut between two looks is seen as it is.
  const shown = videoInLook(doc) ?? drawnInLook(doc, look);
  return Object.fromEntries(ids.map(id => {
    const i = doc.scenes.findIndex(s => s.id === id), d = durationOf(doc.scenes[i]), into = Math.min(0.6, d / 2) / d;
    return [id, { at: [0, Math.round(into * d * 100) / 100], frames: [...blockingFrames(shown, i - 1, [0.995], 640, 'image/jpeg'), ...blockingFrames(shown, i, [into], 640, 'image/jpeg')] }];
  }));
}

/** Vocabulary and continuity belong to the entire sequence. */
function SequenceDirection({ doc, look }: { doc: StoryboardDoc; look: Look2D }) {
  const d = look.direction;
  if (!d) return null;
  const name = (id: string) => doc.entities?.find(e => e.id === id)?.name ?? id;
  return <Disclosure board={doc.id} name={`sequence-direction.${look.id}`} title={tr('Sequence visual language')} description={tr('Shared depictions and continuity rules for every scene.')} defaultOpen className="direction">
    <h4 className="direction-label">{tr('How things are depicted')}</h4>
    <ul className="direction-things">{d.vocabulary.map(v => <li key={v.entity}><b>{name(v.entity)}</b> {v.depiction}{v.states ? <span className="hint"> · {Object.entries(v.states).map(([k, x]) => `${k}: ${x}`).join(' · ')}</span> : null}</li>)}</ul>
    {!!d.continuity.length && <><h4 className="direction-label">{tr('Continuity across scenes')}</h4><ul className="direction-things">{d.continuity.map((c, i) => <li key={i}>{c}</li>)}</ul></>}
  </Disclosure>;
}

/** The left-hand scene selection controls the description shown here. */
function DirectionView({ doc, look, index }: { doc: StoryboardDoc; look: Look2D; index: number }) {
  const scene = doc.scenes[index], x = look.direction?.scenes[scene.id];
  const name = (id: string) => doc.entities?.find(e => e.id === id)?.name ?? id;
  return <Disclosure board={doc.id} name={`look-direction.${look.id}`} title={tr('Visual direction')} description={`Scene ${pad2(index + 1)} · ${scene.title}`} defaultOpen className="direction">
    {x ? <div className="scene-direction">
      <div className="actions"><span className="badge">{x.view}</span>{x.hash !== contentHash(scene) && <span className="badge warn">{tr('Scene changed since direction was written')}</span>}</div>
      <p className="hint">{x.why}</p>
      <dl><div><dt>{tr('Composition')}</dt><dd>{x.composition}</dd></div><div><dt>{tr('Camera')}</dt><dd>{x.camera}</dd></div><div><dt>{tr('Transition in')}</dt><dd>{transitionOf(scene, x)}</dd></div><div><dt>{tr('Opening')}</dt><dd>{x.opens}</dd></div><div><dt>{tr('Closing')}</dt><dd>{x.closes}</dd></div>
      {!!x.carries?.length && <div><dt>{tr('Carries over')}</dt><dd>{x.carries.map(name).join(', ')}</dd></div>}</dl>
    </div> : <p className="hint">{tr('No visual direction has been generated for this scene yet.')}</p>}
  </Disclosure>;
}

/** The look run on `board` (one at a time), followed until it ends; checked again whenever the board changes. */
export function useLook2D(board: string, changed: unknown) {
  const [status, setStatus] = useState<Look2DStatus>({ job: null, last: null, paused: null });
  const [following, setFollowing] = useState(0);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        // A try with looks queued after it is followed a little past its end, until the next one starts.
        for (let after = 0; ;) {
          const s = await look2dApi.status(board);
          if (!alive) return;
          setStatus(s);
          if (s.job) after = s.job.queued ? 10 : 0;
          else if (after-- <= 0) return;
          await sleep(1000);
        }
      } catch { /* the dev server went away; the next look picks it up */ }
    })();
    return () => { alive = false; };
  }, [board, changed, following]);
  // Another try may start beside the runs going: it joins them.
  const start = async (request: Look2DRequest) => {
    const job = await look2dApi.start(board, request);
    setStatus(s => ({ job: s.job ?? job, jobs: [...(s.jobs ?? (s.job ? [s.job] : [])), job], last: null, paused: null }));
    setFollowing(n => n + 1);
  };
  /** Stop one run by its id, or every run going. */
  const cancel = (id?: string) => look2dApi.cancel(board, id).catch(() => undefined);
  /** The calls in hand finish and are saved, nothing new starts; the run waits to be continued. */
  const pause = async () => { await look2dApi.pause(board); setStatus(s => s.job ? { ...s, job: { ...s.job, pausing: true } } : s); };
  /** Carry on the run that stopped with work left, with the engine it had or another. */
  const resume = async (engine?: Pick<Look2DRequest, 'engine' | 'model' | 'effort'>) => {
    const job = await look2dApi.resume(board, engine);
    setStatus({ job, last: null, paused: null });
    setFollowing(n => n + 1);
  };
  const discard = async () => { await look2dApi.discard(board); setStatus(s => ({ ...s, paused: null })); };
  const jobs = status.jobs ?? (status.job ? [status.job] : []);
  return { ...status, jobs, paused: status.paused ?? null, start, cancel, pause, resume, discard };
}
export type Look2DRun = ReturnType<typeof useLook2D>;

/** The mock of these scenes at a few moments each: the blocking a look is drawn from. */
function mockFrames(doc: StoryboardDoc, ids: string[]): Look2DRequest['frames'] {
  const many = ids.length > 8, width = many ? 512 : 640, count = many ? 2 : MAX_LOOK2D_FRAMES;
  return Object.fromEntries(ids.map(id => {
    const i = doc.scenes.findIndex(s => s.id === id), s = doc.scenes[i], key = keyMoments(s);
    const at = Array.from({ length: Math.min(count, key.length) }, (_, k) => key[Math.round(k * (key.length - 1) / Math.max(1, count - 1))]);
    return [id, { at: at.map(f => Math.round(f * durationOf(s) * 100) / 100), frames: blockingFrames(doc, i, at, width, 'image/jpeg') }];
  }));
}

/** A scene playing on a loop while it is in view and asked to play, else still at its card's moment. */
export function SceneLoop({ doc, index, playing, onClick }: { doc: StoryboardDoc; index: number; playing: boolean; onClick?(): void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const [fonts, setFonts] = useState(0);
  useEffect(() => { Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(() => setFonts(1)); }, []);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '120px' });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  // The page hands a new doc on every render (a run's clock re-renders it each second): the loop draws the newest
  // without starting over, which would show as a blink.
  const shown = useRef(doc);
  shown.current = doc;
  useEffect(() => {
    const c = canvas.current?.getContext('2d'), s = doc.scenes[index];
    if (!c || !s || !visible || (playing && !reduced())) return;
    drawSketch(c, doc, index, s.thumb);
  }, [doc, index, playing, visible, fonts]);
  useEffect(() => {
    const c = canvas.current?.getContext('2d'), s = shown.current.scenes[index];
    if (!c || !s || !visible || !playing || reduced()) return;
    const d = durationOf(s), start = performance.now();
    let frame = 0, last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 1000 / FPS) return;
      last = now;
      drawSketch(c, shown.current, index, (((now - start) / 1000) % d) / d);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [index, playing, visible, fonts]);
  const label = `${pad2(index + 1)} ${doc.scenes[index]?.title}`;
  const loop = <canvas ref={canvas} width={FRAME_W / 4} height={FRAME_H / 4} className="look-loop" title={label} />;
  // Opened from the keyboard too: the canvas sits in a button.
  return onClick ? <button type="button" className="look-loop-open" aria-label={tr('Watch {scene} large', { scene: label })} onClick={onClick}>{loop}</button> : loop;
}

/**
 * One look's drawn scenes, played large where they are: a try is looked at in its own look, here, since the
 * storyboard's player shows the video in the look it is produced in.
 */
function LookViewer({ doc, look, index, drawn, chosen, busy, onIndex, onClose, onRefresh }: {
  doc: StoryboardDoc; look: Look2D; index: number; drawn: number[]; chosen: boolean; busy: boolean; onIndex(i: number): void; onClose(): void; onRefresh(): void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null);
  const scene = doc.scenes[index], d = durationOf(scene);
  // The scene's versions: the drawing now, then each earlier one (drawn again as the same try), newest first.
  const here = look.scenes[scene.id], earlier = here ? earlierDrawings(here) : [], versions = earlier.length + 1;
  const [back, setBack] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => { setBack(0); setError(''); }, [index, look.id, versions]);
  // An earlier version's code is fetched when it is looked at: the board comes without it.
  const wanted = back ? `${look.id}/${scene.id}/${back - 1}/${earlier[back - 1]?.at}` : '';
  const [fetched, setFetched] = useState<{ key: string; code: string } | null>(null);
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    look2dApi.earlier(doc.id, look.id, scene.id, back - 1).then(code => { if (live) setFetched({ key: wanted, code }); }, e => { if (live) setError((e as Error).message); });
    return () => { live = false; };
  }, [wanted]);
  const backCode = wanted && fetched?.key === wanted ? fetched.code : undefined;
  const shown = useMemo(() => backCode !== undefined && here ? drawnInLook(doc, { ...look, scenes: { ...look.scenes, [scene.id]: { ...here, code: backCode } } }) : drawnInLook(doc, look), [doc, look, backCode, index]);
  const keep = async () => {
    setError('');
    try { await look2dApi.restore(doc.id, look.id, scene.id, back - 1); onRefresh(); } catch (e) { setError((e as Error).message); }
  };
  const [playing, setPlaying] = useState(!reduced());
  const [at, setAt] = useState(0);
  const time = useRef(0);
  useEffect(() => { time.current = 0; setAt(0); }, [index, look.id]);
  useModalFocus(box);
  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    let frame = 0, last = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (playing) { time.current = (time.current + (now - last) / 1000) % d; setAt(time.current); }
      last = now;
      drawSketch(c, shown, index, time.current / d);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [shown, index, playing, d]);
  const where = drawn.indexOf(index), go = (step: number) => onIndex(drawn[(where + step + drawn.length) % drawn.length]);
  return <div className="look-viewer" role="dialog" aria-modal="true" aria-label={`${look.name}: ${scene.title}`} tabIndex={-1} ref={box}
    onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    onKeyDown={e => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === ' ') { e.preventDefault(); setPlaying(v => !v); } }}>
    <div className="look-viewer-box">
      <div className="look-viewer-head">
        <b>{look.name}{look.library ? ` ${look.library.version}` : ''}</b>
        <span className={`badge${chosen ? ' solid' : ''}`}>{chosen ? tr('The video\'s 2D look') : tr('Try: not the video\'s look')}</span>
        <span className="hint">SC {pad2(index + 1)} · {scene.title} · {where + 1} {tr('of')} {drawn.length} {tr('drawn in this look')}</span>
        {versions > 1 && <span className="look-viewer-versions" role="group" aria-label={tr('Versions of this scene')}>
          <button type="button" className="quiet" disabled={back >= versions - 1} onClick={() => setBack(b => b + 1)} aria-label={tr('The version before')}><ChevronLeft className="glyph" /></button>
          <span className="mono">{tr('Version')} {versions - back} {tr('of')} {versions}</span>
          <button type="button" className="quiet" disabled={back === 0} onClick={() => setBack(b => b - 1)} aria-label={tr('The version after')}><ChevronRight className="glyph" /></button>
          {back > 0 && <button type="button" className="go" disabled={busy} onClick={keep}
            title={tr('Makes this version the scene\'s drawing; the one now joins the earlier versions.')}>{tr('Keep this version')}</button>}
        </span>}
        <button type="button" className="quiet" onClick={onClose}>{tr('Close')}</button>
      </div>
      {error && <p className="error">{error}</p>}
      <canvas ref={canvas} width={FRAME_W} height={FRAME_H} />
      <div className="look-viewer-bar">
        <button type="button" className="quiet" disabled={drawn.length < 2} onClick={() => go(-1)} aria-label={tr('The scene before')}><ChevronLeft className="glyph" /></button>
        <button type="button" className="quiet" onClick={() => setPlaying(v => !v)}>{playing ? tr('Pause') : tr('Play')}</button>
        <input type="range" min={0} max={d} step={0.05} value={at} aria-label={tr('Time in the scene')} onChange={e => { time.current = Number(e.target.value); setAt(time.current); setPlaying(false); }} />
        <span className="mono">{at.toFixed(1)} / {d.toFixed(1)} s</span>
        <button type="button" className="quiet" disabled={drawn.length < 2} onClick={() => go(1)} aria-label={tr('The next scene')}><ChevronRight className="glyph" /></button>
      </div>
      {!chosen && <p className="hint">{tr('This is the try, played here. The storyboard\'s 2D animatic keeps showing the video\'s look until you press Produce the whole video in this look on the try\'s card.')}</p>}
    </div>
  </div>;
}

/** What a look's runs reported, as one line. */
export const madeBy = (l: Look2D) => `${l.engine === 'claude' ? 'Claude' : l.engine} ${l.model} · ${when(l.at)}${andSpend(l.cost, l.usage)}`;

/** A look to try: this storyboard's own art direction, or a library look by id. */
const OWN = 'own';
/**
 * Looks a try may draw, one after another on the test card, to compare them: the picker keeps several (a click picks
 * or lets go; past the most, the earliest picked is let go), the preview shows them two to a row, and the try runs
 * them in turn. At 1, picking a look replaces the one picked. Each look costs a direction, a style and a call a scene.
 */
const MAX_LOOKS: number = 4;
const libOf = (src: string) => src.startsWith('lib:') ? src.slice(4) : '';

/** A look's preview: a library look plays what it renders; the storyboard's own art direction shows its first reference. */
function LookTile({ src, library, doc, playing }: { src: string; library: LibraryLookSummary[]; doc: StoryboardDoc; playing: boolean }) {
  // The own art direction taken from the library previews as that look, until it has pictures of its own.
  const ref = src === OWN ? doc.look?.refs[0] : undefined;
  const l = library.find(x => x.id === (src === OWN && !ref ? doc.look?.library?.look : libOf(src)));
  if (l) return <LookPreview look={l} playing={playing} />;
  return ref ? <img className="look-loop" src={`/scenes/${ref}`} alt="" /> : <span className="look-loop empty-loop">{tr('No preview')}</span>;
}
const tileName = (src: string, library: LibraryLookSummary[], applied?: { look: string; version: string }) => {
  if (src === OWN) return applied ? tr('Art direction, as edited here') : tr('This storyboard\'s art direction');
  const l = library.find(x => x.id === libOf(src));
  return l ? `${l.name} ${applied?.look === l.id ? applied.version : l.version}` : libOf(src);
};

interface TriesProps {
  doc: StoryboardDoc;
  /** The scene in the player. */
  index: number;
  run: Look2DRun;
  onRefresh(): void;
  onSeek(index: number): void;
  /** Produce the video in this try: the 2D animatic opens with it chosen. */
  onUseForVideo(look: string): void;
}

/**
 * Look & style: try looks in 2D on a few of this video's scenes (the test card) and compare them. Producing the video
 * in one is the 2D animatic's: a try's Use for the video opens it there.
 */
export function Look2DTries({ doc, index, run, onRefresh, onSeek, onUseForVideo }: TriesProps) {
  const choice = useEngine({ tools: false });
  const { job, last, start } = run;
  // Another try can start while tries run (on the engine chosen then); any other run has the storyboard to itself.
  const running = run.jobs, locked = running.some(j => j.kind !== 'try' && j.kind !== 'draw'), drawingLook = (id: string) => running.some(j => j.look === id);
  const [library, setLibrary] = useState<LibraryLookSummary[]>([]);
  const own = !!(doc.look?.notes.trim() || doc.look?.refs.length || doc.look?.spec);
  // An art direction taken from the look library is that library look: tried as itself, it can be drawn as a scene graph.
  const applied = doc.look?.library;
  /** The looks this try draws, one after another (MAX_LOOKS of them): the storyboard's own art direction first when it is one. */
  const [sources, setSources] = useState<string[]>(applied ? [`lib:${applied.look}`] : own ? [OWN] : []);
  useEffect(() => { if (applied) setSources(s => s.includes(`lib:${applied.look}`) ? s : [`lib:${applied.look}`]); }, [applied?.look, applied?.version]);
  /** With one look at a time a pick replaces it; with several, a click picks or lets go, up to the most allowed. */
  const toggle = (src: string) => setSources(s => MAX_LOOKS === 1 ? [src] : s.includes(src) ? s.filter(x => x !== src) : [...s, src].slice(-MAX_LOOKS));
  const [picking, setPicking] = useState(false);
  const [making, setMaking] = useState(false);
  const valid = (ids: string[]) => ids.filter(id => doc.scenes.some(s => s.id === id));
  const [scenes, setScenes] = useState<string[]>(() => {
    const kept = valid(store.get<string[]>(scenesKey(doc.id), []));
    return kept.length ? kept : [...new Set(defaultMoments(doc, 2).map(m => m.scene))];
  });
  // A new try is always staged anew in the look. Keeping the sketch mock's layout is the Sketch tab's work, not a
  // choice here; a try drawn that way earlier keeps it when more of its scenes are drawn.
  const staging: Staging = 'free';
  /** Or each scene drawn from the board's stills, on the look's own style: their structure kept, in the look. */
  const stilled = Object.keys(doc.stills?.scenes ?? {}).length > 0;
  const [fromStills, setFromStills] = useState(false);
  const [hovered, setHovered] = useState('');
  /** The test card scene whose row plays, in every look side by side. */
  const [comparing, setComparing] = useState('');
  /** The try's scene open large, in its own look. */
  const [viewing, setViewing] = useState<{ look: string; index: number } | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  // Drawn as canvas code (the default) or, experimentally, as scene graphs where the look has a graph version.
  const graphs = useGraphLooks();
  const [asGraph, setAsGraph] = useState(() => store.get<string>(FORMAT_KEY, 'canvas') === 'graph');
  useEffect(() => { store.set(FORMAT_KEY, asGraph ? 'graph' : 'canvas'); }, [asGraph]);
  // The looks picked on New storyboard come first, and the first of them not tried yet is the one offered.
  const picks = doc.lookPicks ?? [];
  const loadLibrary = () => libraryApi.list().then(all => {
    const rank = (l: LibraryLookSummary) => { const i = picks.findIndex(p => p.look === l.id); return i < 0 ? picks.length : i; };
    const list = [...all].sort((a, b) => rank(a) - rank(b));
    const untried = list.find(l => picks.some(p => p.look === l.id) && !doc.looks2d?.some(t => t.library?.look === l.id));
    setLibrary(list);
    setSources(s => s.length || !(untried ?? list[0]) ? s : [`lib:${(untried ?? list[0]).id}`]);
  }).catch(() => undefined);
  useEffect(() => { void loadLibrary(); }, []);
  useEffect(() => { store.set(scenesKey(doc.id), scenes); }, [scenes]);
  const tried = (look: string) => !!doc.looks2d?.some(t => t.library?.look === look);
  useEffect(() => {
    if (!job) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);

  const tries = doc.looks2d ?? [], scene = doc.scenes[index];
  // The art direction's look is tried at the version the storyboard took, not the library's newest.
  const versioned = (l: LibraryLookSummary) => applied?.look === l.id ? { ...l, version: applied.version } : l;
  const libs = sources.flatMap(src => library.filter(l => l.id === libOf(src)).map(versioned)), ownChosen = sources.includes(OWN) && own;
  const count = libs.length + (ownChosen ? 1 : 0);
  // As scene graphs every look needs its graph version: the first without one is the one shown to write it.
  const hasGraphOf = (l: { id: string; version: string }) => !!graphs.state?.graph.includes(graphId(l.id, l.version));
  const pick = (asGraph && libs.find(l => !hasGraphOf(l))) || libs[0];
  const engine = { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };
  const go = async (request: Omit<Look2DRequest, 'engine' | 'model' | 'effort'>) => {
    setError('');
    try { await start({ ...request, ...engine }); } catch (e) { setError((e as Error).message); }
  };
  const pickGraph = pick ? graphId(pick.id, pick.version) : '', hasGraph = !!pick && !!graphs.state?.graph.includes(pickGraph);
  const rewriting = graphs.state?.jobs.find(j => j.alive && j.theme === pickGraph), rewriteEnded = graphs.state?.jobs.find(j => !j.alive && j.theme === pickGraph);
  const inGraph = !!pick && asGraph;
  const rewriteLook = async () => {
    if (!pick) return;
    if (!confirm(`Rewrite "${pick.name}" ${pick.version} as a scene graph? Its style becomes a theme and one of its showcase scenes the look's worked example. It is done once for the look and saved in the look library for every video; it does not draw this video's scenes. Expect 10 to 30 minutes: up to 13 model calls of about 3 minutes each.`)) return;
    setError('');
    try { await sgLooksApi.rewrite(pick.id, pick.version); await graphs.reload(); } catch (e) { setError((e as Error).message); }
  };
  const graphAbout = graphs.state?.about?.[pickGraph];
  const stopRewrite = async () => {
    setError('');
    try { await sgLooksApi.stop(pickGraph); await graphs.reload(); } catch (e) { setError((e as Error).message); }
  };
  const pickTry = pick && tries.find(t => t.library?.look === pick.id && (!inGraph || t.graph));
  /** Every look chosen, one after another on the test card: the storyboard's own art direction first, then the library's. */
  const tryIt = async () => {
    // The same try again (the same look and version, engine and model, way of drawing, and every scene drawn already)
    // is not a new card: asked first, its scenes are drawn again in it, the drawings now kept as earlier versions.
    const graph = inGraph && hasGraph, stills = fromStills && stilled && !inGraph;
    const sameAs = (lib: { id: string; version: string } | null) => tries.find(t => (lib ? t.library?.look === lib.id && t.library.version === lib.version : !t.library)
      && t.engine === choice.engine && t.model === choice.model && !!t.graph === graph && !!t.fromStills === stills && scenes.every(id => t.scenes[id]));
    const chosen = ownChosen ? [null, ...libs] : libs;
    const going = chosen.filter(l => running.some(j => j.kind === 'try' && (l ? j.library?.look === l.id && j.library.version === l.version : !j.library) && j.engine === choice.engine && j.model === choice.model));
    if (going.length) return setError(`${going.map(l => l?.name ?? tr('This storyboard\'s art direction')).join(', ')}: ${tr('being tried with this model already.')}`);
    const again = chosen.flatMap(l => { const t = sameAs(l); return t ? [{ l, t }] : []; });
    const fresh = chosen.filter(l => !again.some(a => a.l === l));
    const named = scenes.map(id => `SC ${pad2(doc.scenes.findIndex(x => x.id === id) + 1)}`).join(', ');
    if (again.length && !confirm(`${again.map(a => a.t.name).join(', ')} ${again.length === 1 ? 'was' : 'were'} tried on ${named} with ${choice.engine} ${choice.model} already.\n\nDraw ${again.length === 1 ? 'it' : 'them'} again as the next version? The direction and style are kept (a model call a scene); the drawings now stay as earlier versions, to flip back to.`)) return;
    setError('');
    try {
      for (const { t } of again) await start({ look: t.id, scenes, ...framesFor(doc, t, scenes), ...engine });
      const [first, ...rest] = fresh;
      if (fresh.length) await start({ scenes, ...(stills ? { staging: 'keep', fromStills: true } : { staging, ...framesFor(doc, { staging }, scenes) }), ...(first && { source: { library: { look: first.id, version: first.version } } }),
        ...(rest.length && { next: rest.map(l => ({ look: l!.id, version: l!.version })) }), ...(graph && { graph: true }), ...engine });
    } catch (e) { setError((e as Error).message); }
  };
  const remove = async (l: Look2D) => {
    if (!confirm(`Delete the 2D try in "${l.name}"${doc.look2d === l.id ? ', the look the 2D is produced in,' : ''} with its ${Object.keys(l.scenes).length} drawn scenes?`)) return;
    setError('');
    try { await look2dApi.remove(doc.id, l.id); onRefresh(); } catch (e) { setError((e as Error).message); }
  };

  const item = (src: string): LookPickItem => {
    const l = library.find(x => x.id === libOf(src));
    return {
      value: src, name: tileName(src, library, applied), preview: playing => <LookTile src={src} library={library} doc={doc} playing={playing} />,
      meta: [src === OWN || applied?.look === l?.id ? tr('art direction') : '', (src === OWN ? tries.some(t => !t.library) : !!l && tried(l.id)) ? tr('tried') : ''].filter(Boolean).join(' · '),
      // The storyboard's own art direction is drawn as canvas code only.
      ...(asGraph && src === OWN && { off: tr('Canvas only: switch to Canvas to try it') }),
    };
  };
  const picked = library.filter(l => picks.some(p => p.look === l.id));
  const sections = [
    { title: tr('Picked for this video'), items: picked.map(l => item(`lib:${l.id}`)) },
    // A storyboard's own art direction, from before every look was a library look.
    { title: tr('This storyboard'), items: own && !applied ? [item(OWN)] : [] },
    { title: tr('All looks'), items: library.filter(l => !picked.includes(l)).map(l => item(`lib:${l.id}`)) },
  ];

  return (
    <div className="looks2d">
      <div className="looks2d-top">
        <div className="field-label">{tr('Try looks in 2D')}<span>{tr('On this video\'s own scenes, the way the look library shows a look')}</span></div>
        <div className="seg-switch" role="radiogroup" aria-label={tr('Drawn as')}>
          <button type="button" role="radio" aria-checked={!asGraph} disabled={locked} onClick={() => setAsGraph(false)}
            data-tooltip={tr('Each scene is a small drawing program the model writes in the look\'s style. Works with any look right away, with nothing to prepare. The same thing can come out a little different from scene to scene.')}>{tr('Canvas')}</button>
          <button type="button" role="radio" aria-checked={asGraph} disabled={locked} onClick={() => { setAsGraph(true); setSources(s => s.filter(x => x !== OWN)); }}
            data-tooltip={tr('Experimental. Each scene is built from objects: the look\'s own, plus objects made once for this video\'s things, reused in every scene so they look the same throughout. Library looks only; each needs its scene graph version, written once (10 to 30 minutes).')}>{tr('Scene graph')} <span className="badge">{tr('Experimental')}</span></button>
        </div>
      </div>
      <div className="looks2d-form">
        <div className="vfield">
          <span className="field-label">{count > 1 ? `${count} ${tr('looks')}` : tr('Look')}<button type="button" className="link" disabled={locked} onClick={() => setMaking(true)}>+ {tr('New look')}</button></span>
          <LookChoice items={sources.map(item)} label={tr('Look')} disabled={locked} onOpen={() => setPicking(true)}
            empty={library.length || own ? tr('No look selected: click to choose') : tr('No look yet: make one with New look')} />
        </div>
        <div className="vfield">
          <span className="field-label">{tr('Test card')}<span>{scenes.length} {tr('scenes · every look is tried on these, so looks compare like for like · a scene costs a model call')}</span></span>
          <div className="seq-shots" role="group" aria-label={tr('Scenes to try the look on')}>
            {doc.scenes.map((s, i) => <button key={s.id} type="button" className={`chip${i === index ? ' here' : ''}`} aria-pressed={scenes.includes(s.id)} disabled={locked}
              onClick={() => setScenes(all => all.includes(s.id) ? all.filter(x => x !== s.id) : [...all, s.id])}><span className="n">{pad2(i + 1)}</span>{s.short}</button>)}
          </div>
        </div>
        {stilled && !asGraph && <label className="check" title={tr('Each scene is drawn on the look\'s own style from this storyboard\'s stills: their composition, things and labels are kept, their colours and drawing are the look\'s. No visual director: one call a scene. Library looks only.')}>
          <input type="checkbox" checked={fromStills} disabled={locked} onChange={e => { setFromStills(e.target.checked); if (e.target.checked) setSources(s => s.filter(x => x !== OWN)); }} /> {tr('Compose from the stills')}</label>}
      </div>
      {pick && asGraph && <div className="vfield">
        {asGraph && !hasGraph && <div className="actions">
          {!rewriting && <><span className="hint">{rewriteEnded?.stage === 'scene' ? tr('Its theme is written; the example scene is not yet.') : tr('This look has no scene graph version yet.')}</span>
            <button type="button" className="go" disabled={locked} onClick={rewriteLook}>{rewriteEnded?.stage === 'scene' ? tr('Continue the rewrite') : tr('Rewrite this look as a scene graph')}</button></>}
          {!rewriting && rewriteEnded?.stopped && <span className="hint">{tr('The rewrite was stopped; what it wrote is kept.')}</span>}
        </div>}
        {asGraph && !hasGraph && rewriting && <section className="run-panel" aria-label={tr('The look being rewritten as a scene graph')}>
          <div className="run-head">
            <i className="dot" aria-hidden="true" /><b>{tr('Rewriting')} “{pick.name}” {pick.version} {tr('as a scene graph')}</b><span className="badge">{tr('Running')}</span>
            <span className="mono run-meta" role="status">{took((Date.now() - Date.parse(rewriting.started)) / 1000)}</span>
            <span className="run-buttons"><button className="go stop" onClick={stopRewrite} title={tr('Stops it now. A theme already written is kept, and the rewrite continues from it next time.')}>{tr('Stop')}</button></span>
          </div>
          <ol className="run-steps">
            <li className={rewriting.stage === 'scene' ? 'done' : 'now'}><i aria-hidden="true">{rewriting.stage === 'scene' ? <Check className="glyph" /> : 1}</i><span>{tr('Theme')}</span></li>
            <li className={rewriting.stage === 'scene' ? 'now' : 'waiting'}><i aria-hidden="true">2</i><span>{tr('Example scene')}</span></li>
          </ol>
          <p className="hint">{rewriting.stage === 'scene' ? tr('The look\'s theme is written. One of its showcase scenes is now redrawn as a scene graph, checked and repaired: the worked example every scene of a video follows.') : tr('The look\'s style is being rewritten as a theme: its palette, materials and objects as data.')} {tr('This is done once for the look, and saved in the look library for every video; it does not draw this video\'s scenes yet. Each step is one call to write, then calls to repair what a check finds: up to 7 for the theme and 6 for the scene, about 3 minutes each. Your picked scenes are drawn after it, with Try it in 2D.')} <a href="/dev.html" target="_blank" rel="noreferrer">{tr('See each call\'s input, thinking and output on the Dev page')}</a></p>
          {!!rewriting.tail.length && <ol className="run-tail" aria-label={tr('Its latest output')}>{rewriting.tail.map((line, i) => <li key={i} className="mono">{line}</li>)}</ol>}
        </section>}
        {asGraph && hasGraph && <section className="run-panel result ok" aria-label={tr('This look\'s scene graph version')}>
          <div className="run-head">
            <i className="mark ok" aria-hidden="true"><Check className="glyph" /></i><b>{tr('Scene graph version ready')}</b>
            <span className="mono run-meta">{[graphAbout && `${graphAbout.objects.length} ${tr('objects')}`, graphAbout && `${graphAbout.scenes.length} ${graphAbout.scenes.length === 1 ? tr('example scene') : tr('example scenes')}`,
              rewriteEnded?.ended && `${tr('rewritten')} ${when(rewriteEnded.ended)}, ${tr('took')} ${took((rewriteEnded.ended - Date.parse(rewriteEnded.started)) / 1000)}`].filter(Boolean).join(' · ')}</span>
          </div>
          {!!graphAbout?.objects.length && <p className="hint">{tr('The look\'s own objects')}: {graphAbout.objects.join(', ')}. {tr('This video\'s things (what it talks about) are made as objects when you try the look.')}</p>}
          <div className="actions">
            {graphAbout?.sheets.map((src, i) => <a key={src} className="quiet" href={src} target="_blank" rel="noreferrer">{tr('Compare with the original')}{graphAbout.sheets.length > 1 ? ` ${i + 1}/${graphAbout.sheets.length}` : ''}</a>)}
            <a className="quiet" href="/scene2d-studio.html" target="_blank" rel="noreferrer">{tr('See its example scene in Scene 2D')}</a>
          </div>
          {!pickTry && <p className="hint"><b>{tr('Next')}:</b> {tr('press Try it in 2D below. It copies this version to the storyboard and draws the scenes you picked.')}</p>}
        </section>}
        {asGraph && !hasGraph && !rewriting && rewriteEnded && !rewriteEnded.stopped && <section className="run-panel held failed" aria-label={tr('The last rewrite of this look')}>
          <div className="run-head"><i className="mark" aria-hidden="true"><X className="glyph" /></i><b>{tr('The rewrite did not finish')}</b>
            <span className="mono run-meta">{rewriteEnded.ended ? when(rewriteEnded.ended) : ''} · {rewriteEnded.stage === 'scene' ? tr('the theme is written; the example scene is not') : tr('the theme was not written')}</span></div>
          {!!rewriteEnded.tail.length && <ol className="run-tail">{rewriteEnded.tail.map((line, i) => <li key={i} className="mono">{line}</li>)}</ol>}
          <p className="hint">{tr('Press the button above to run it again: what was written is kept.')}</p>
        </section>}
      </div>}
      {!locked && (() => {
        // The button and what it will do, on one line; the whole of it in the button's tooltip.
        const named = scenes.map(id => `SC ${pad2(doc.scenes.findIndex(x => x.id === id) + 1)}`).join(', ');
        // A library look in canvas code sets up in one call (direction and helpers); otherwise the direction, then the style or objects.
        const oneCall = !inGraph && libs.length > 0 && !ownChosen, stills = fromStills && stilled && !inGraph;
        const calls = count * ((stills ? 0 : oneCall ? 1 : 2) + scenes.length);
        const steps = (stills ? [`${tr('draws')} ${named} ${tr('from their stills, on the look\'s own style')}`] : oneCall ? [tr('in one call, how these scenes\' things look and how the scenes are framed, with helpers for them on the look\'s own style'), `${tr('then draws')} ${named}`]
          : [tr('a direction for these scenes only (how the look shows each thing, and how it frames them; the rest are directed if you produce in it)'),
            inGraph ? tr('the objects these scenes show, in the look') : tr('the look\'s style for this video'), `${tr('then draws')} ${named}`]).join(' → ');
        const blocked = inGraph && !hasGraph;
        return <div className="try-row">
          <button className="go" disabled={!choice.ready || !scenes.length || !count || blocked} onClick={tryIt}
            title={blocked ? undefined : `${count > 1 ? `${tr('For each of the')} ${count} ${tr('looks, one after another')}: ` : ''}${tr('Writes')} ${steps}. ${tr('It adds a card below; the video\'s current look is not changed.')}`}>
            {count > 1 ? `${tr('Try')} ${count} ${tr('looks on selected scenes')}` : tr('Try on selected scenes')}</button>
          <span className="hint try-will" role="note">{blocked
            ? `${tr('This look needs its scene graph version first (above), or switch to Canvas at the top.')}${count > 1 ? ` (${libs.filter(l => !hasGraphOf(l)).map(l => l.name).join(', ')})` : ''}`
            : !scenes.length ? tr('Pick scenes on the test card above.')
            : `${named} · ${tr('about')} ${calls} ${tr('model calls, a few minutes each')}`}</span>
        </div>;
      })()}
      <EngineNote choice={choice} quiet />
      <div className="actions">
        {!running.length && last && <span className={last.ok ? 'hint' : 'error'}>{last.ok ? `${last.kind === 'connect' ? 'Connected' : 'Drew'} ${last.drawn} scene${last.drawn === 1 ? '' : 's'} in ${doc.looks2d?.find(l => l.id === last.look)?.name ?? 'a look'} in ${took(last.seconds)}${andSpend(last.cost, last.usage)}.` : last.error}<RunUse from={last.finished - last.seconds * 1000} to={last.finished} /></span>}
      </div>
      {error && <p className="error">{error}</p>}
      <LookRunPanel doc={doc} run={run} engine={{ ...engine, ready: choice.ready }} />

      {!!tries.length && <div className="field-label">{tr('Looks tried on this video')}<span>{tries.length} · {tr('each card is one look drawn on some of this video\'s scenes')}</span></div>}
      {!!tries.length && (
        <div className="looks2d-grid">
          {tries.map(l => {
            const drawn = doc.scenes.flatMap((s, i) => l.scenes[s.id] ? [i] : []), shown = drawnInLook(doc, l), chosen = doc.look2d === l.id;
            // Drawn scenes the plan changed since: still drawn, to be drawn again before the video is produced in the look.
            const changed = drawn.filter(i => changedSinceDrawn(doc.scenes[i], l.scenes[doc.scenes[i].id].hash, l.scenes[doc.scenes[i].id].code)).length;
            return (
              <div key={l.id} className={`look2d${chosen ? ' on' : ''}`} onMouseEnter={() => setHovered(l.id)} onMouseLeave={() => setHovered('')} onFocus={() => setHovered(l.id)}>
                {/* The name, whether the video is produced in it, how much is drawn; the rest in the i's tooltip. */}
                <div className="look2d-head">
                  <strong>{l.name}{l.library ? ` ${l.library.version}` : ''}</strong>
                  {chosen && <span className="badge solid" title={tr('The 2D animatic plays this look: scenes drawn in it show as drawn, the rest still show their sketch mock.')}>{tr('The video\'s 2D look')}</span>}
                  <span className="badge" title={changed ? tr('{n} of them changed in the plan since: they still play, and are drawn again when the video is produced in this look.', { n: changed }) : undefined}>
                    {drawn.length}/{doc.scenes.length} {tr('scenes drawn')}{changed ? ' *' : ''}</span>
                  {l.direction && (() => {
                    // A try directs only the scenes it draws; producing directs the rest. Old tries directed the whole video.
                    const directed = doc.scenes.filter(s => l.direction!.scenes[s.id]).length, whole = directed === doc.scenes.length;
                    return <span className="badge" title={whole ? tr('Its direction covers the whole video: how the look shows each thing, and every scene\'s framing.')
                      : tr('Its direction covers {n} of the {all} scenes: how the look shows each thing, and those scenes\' framing. A try directs only the scenes it draws; the rest (and scenes changed since) are directed if the video is produced in it, keeping what is decided.', { n: directed, all: doc.scenes.length })}>
                      {whole ? tr('Directed: whole video') : `${tr('Directed')} ${directed}/${doc.scenes.length}`}</span>;
                  })()}
                  <Help label={tr('this try')} icon="i">{[madeBy(l), l.graph ? `${tr('Scene graph')}${Object.keys(l.graph.objects).length ? `, ${Object.keys(l.graph.objects).length} ${tr('objects made')}` : ''}` : tr('Canvas'),
                    changed ? tr('{n} drawn scenes changed in the plan since', { n: changed }) : ''].filter(Boolean).join(' · ')}</Help>
                </div>
                <div className="look2d-scenes">
                  {drawn.length
                    ? drawn.map(i => <SceneLoop key={i} doc={shown} index={i} playing={hovered === l.id} onClick={() => setViewing({ look: l.id, index: i })} />)
                    : <span className="hint">{drawingLook(l.id) ? tr('Being drawn…') : tr('No scene drawn yet.')}</span>}
                </div>
                <SequenceDirection doc={doc} look={l} /><DirectionView doc={doc} look={l} index={index} />
                {!!l.failed?.length && <p className="hint">{l.failed.map(f => `SC ${pad2(doc.scenes.findIndex(s => s.id === f.scene) + 1)}: ${f.error}`).join(' · ')}</p>}
                <div className="actions look2d-foot">
                  <button className={chosen ? 'quiet' : 'go'} disabled={!l.style && !l.graph} onClick={() => onUseForVideo(l.id)}
                    title={chosen ? tr('The video is produced in this look: open it in the 2D animatic.') : tr('Opens the 2D animatic with this look chosen, to produce the video in it. Its drawn scenes are kept: only the rest are drawn.')}>{chosen ? tr('Open in the 2D animatic') : tr('Use for the video')} →</button>
                  {(() => {
                    const missing = scenes.filter(id => !l.scenes[id]);
                    return missing.length > 0 && <button className="quiet" disabled={drawingLook(l.id) || !choice.ready || (!l.style && !l.graph)} onClick={() => go({ look: l.id, scenes: missing, ...framesFor(doc, l, missing) })}
                      title={tr('Draws the test card scenes this look has not drawn yet (a model call each), so it compares with the other looks on the same scenes.')}>{tr('Draw test card')} ({missing.length})</button>;
                  })()}
                  <button className="icon danger look2d-delete" disabled={drawingLook(l.id)} onClick={() => remove(l)} aria-label={`${tr('Delete this try')}: ${l.name}`}
                    title={tr('Delete this try: its drawn scenes go from this storyboard for good. The look in the library is not touched.')}>
                    <Trash2 />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {!!tries.length && <p className="hint">{tr('Hover over a look to play its scenes; click one to watch it large, in that look.')}</p>}
      <ComposeLooks doc={doc} busy={drawingLook} onMade={() => onRefresh()} />
      {(() => {
        // Side by side on the test card: one row per scene, one column per look that drew it.
        const rows = scenes.filter(id => tries.filter(l => l.scenes[id]).length > 1);
        if (!rows.length) return null;
        const cols = tries.filter(l => rows.some(id => l.scenes[id]));
        return <>
          <div className="field-label">{tr('Compare on the test card')}<span>{cols.length} {tr('looks · hover a row to play it in every look')}</span></div>
          {/* The row under the pointer plays; crossing the gaps between cells keeps it, leaving the grid stops it. */}
          <div className="looks2d-compare" style={{ gridTemplateColumns: `minmax(90px, 140px) repeat(${cols.length}, minmax(180px, 1fr))` }}
            onMouseOver={e => { const id = (e.target as HTMLElement).closest<HTMLElement>('[data-scene]')?.dataset.scene; if (id) setComparing(id); }} onMouseLeave={() => setComparing('')}>
            <span />
            {cols.map(l => <b key={l.id} className="looks2d-compare-head">{l.name}{l.library ? ` ${l.library.version}` : ''}</b>)}
            {rows.map(id => {
              const i = doc.scenes.findIndex(s => s.id === id);
              return <div key={id} className="looks2d-compare-row" data-scene={id}>
                <span className="hint"><span className="mono">SC {pad2(i + 1)}</span> {doc.scenes[i].short}</span>
                {cols.map(l => l.scenes[id]
                  ? <SceneLoop key={l.id} doc={drawnInLook(doc, l)} index={i} playing={comparing === id} onClick={() => setViewing({ look: l.id, index: i })} />
                  : <span key={l.id} className="hint looks2d-compare-empty">{tr('Not drawn in this look')}</span>)}
              </div>;
            })}
          </div>
        </>;
      })()}
      {picking && <LookPickerModal title={MAX_LOOKS > 1 ? tr('Looks to try') : tr('Choose a look to try')} hint={MAX_LOOKS > 1 ? `${tr('up to')} ${MAX_LOOKS} · ${tr('each is tried on the test card, one after another')}` : tr('It is drawn on the test card')} sections={sections}
        chosen={sources} several={MAX_LOOKS > 1} onToggle={toggle} onClose={() => setPicking(false)} />}
      {making && <NewLookModal doc={doc} onClose={() => { setMaking(false); void loadLibrary(); }}
        onMade={look => { void loadLibrary().then(() => toggle(`lib:${look.id}`)); setMaking(false); }} />}
      {(() => {
        const l = viewing && tries.find(t => t.id === viewing.look), drawn = l ? doc.scenes.flatMap((sc, i) => l.scenes[sc.id] ? [i] : []) : [];
        return l && viewing && drawn.includes(viewing.index)
          ? <LookViewer doc={doc} look={l} index={viewing.index} drawn={drawn} chosen={doc.look2d === l.id} busy={drawingLook(l.id)} onRefresh={onRefresh}
            onIndex={i => setViewing({ look: l.id, index: i })} onClose={() => setViewing(null)} /> : null;
      })()}
    </div>
  );
}

/** Each scene in the 2D look the video is produced in: drawing, failed, changed since drawn, ready or still its mock. */
export function lookSceneStatuses(doc: StoryboardDoc, run: Pick<Look2DRun, 'job'>) {
  // Before the video has a look, only the scenes tried in a look of their own have one.
  if (!doc.looks2d?.some(l => l.id === doc.look2d) && !doc.scenes.some(s => sceneLookOf(doc, s.id))) return undefined;
  return doc.scenes.map(s => {
    // A scene in a look of its own is that look's: its drawing, its run and its failures.
    const look = sceneLookOf(doc, s.id);
    if (!look) return { label: tr('No look'), detail: 'no look yet: try one on it with + beside the player', tone: 'muted' };
    const own = look.id !== doc.look2d;
    const job = run.job?.look === look.id ? run.job : null;
    const failed = new Map((job ? job.failed : look.failed ?? []).map(f => [f.scene, f.error]));
    const drawn = look.scenes[s.id], stale = !!drawn && changedSinceDrawn(s, drawn.hash, drawn.code);
    const state = job?.drawing.includes(s.id) ? 'drawing' : failed.has(s.id) ? 'failed' : stale ? 'stale' : drawn ? 'ready' : 'empty';
    const label = state === 'drawing' ? tr('Drawing') : state === 'failed' ? tr('Failed') : state === 'stale' ? tr('Needs update') : state === 'ready' ? tr('Ready') : tr('Not drawn');
    const detail = state === 'drawing' ? 'being drawn' : state === 'failed' ? `could not be drawn: ${failed.get(s.id)}` : state === 'stale' ? 'changed since it was drawn in the look'
      : drawn ? `in ${own ? look.name : 'the look'}${drawn.connected ? ', connected to the scene before' : ''}` : own ? `not drawn in ${look.name} yet: plays as the video's look has it` : 'not in the look yet: plays its mock';
    return { label: `${label}${drawn?.connected ? tr(' · Connected') : ''}`, detail, tone: state === 'drawing' ? 'rendering' : state === 'failed' ? 'error' : state === 'stale' ? 'warning' : state === 'ready' ? 'ready' : 'muted' };
  });
}
