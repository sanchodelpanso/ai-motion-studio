import { tr } from '../i18n/index.ts';
import { andSpend } from '../agents/spend.ts';
import { Disclosure } from './ui-state.tsx';
// The video in a look, in 2D: trying looks on its own scenes (Look & style), and what producing it in the one chosen
// shares with them (the 2D animatic workspace is Animatic2D.tsx). Staged anew (the default), a look is drawn the way
// the look library draws its showcase: a director decides from the explanation how the look shows each thing and
// each scene, a style is written in the look, then each scene is drawn from its direction. The sketch mock is for
// review only and none of it is sent. Producing does it all in one run, every scene and then the cuts.
import { useEffect, useRef, useState } from 'react';
import { currentVersion, libraryApi, type LibraryLookSummary } from '../looks/library.ts';
import { graphId, sgLooksApi, type GraphLooks } from '../sg/api.ts';
import { look2dApi, MAX_LOOK2D_FRAMES, type Look2DRequest, type Look2DStatus } from './api.ts';
import { EngineNote, store, useEngine } from './engine.tsx';
import { LookRunPanel } from './LookRun.tsx';
import { contentHash } from './mock-plan.ts';
import { changedSinceDrawn } from './staleness.ts';
import { took, usd } from './run-state.tsx';
import { FRAME_H, FRAME_W, SKETCH_FONTS, blockingFrames, drawSketch, drawnInLook } from './sketches/index.ts';
import { transitionOf } from './animatic.ts';
import { defaultMoments, durationOf, keyMoments, pad2, type Look2D, type Staging, type StoryboardDoc } from './types.ts';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenesKey = (board: string) => `cs-motion.storyboard.look2d-scenes.${board}`;
const FORMAT_KEY = 'cs-motion.storyboard.look2d-graph';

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
const depictionsOf = (style: string) => [...style.matchAll(/^\s*\/\/\s*Depicts:\s*(.+)$/gim)].map(m => m[1].trim()).slice(0, 8);
/** A preview's frames a second: enough to read the motion of a few at once. */
const FPS = 20;

/** What a look run is doing, in a line. */
export function runLine(doc: StoryboardDoc, job: NonNullable<Look2DStatus['job']>, named = true): string {
  const sc = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`, inLook = named ? ` in ${job.name}` : '';
  const counts = `${job.done.length} of ${job.scenes.length}${job.drawing.length ? ` · now ${job.drawing.map(sc).join(', ')}` : ''}${job.failed.length ? ` · ${job.failed.length} failed` : ''}`;
  const now = job.phase === 'direction' ? `Directing the video${inLook}…` : job.phase === 'style' ? `Writing the style${inLook}…` : job.phase === 'objects' ? `Making the video's objects${inLook}…`
    : job.phase === 'connect' ? `Connecting cuts${inLook}${job.drawing.length ? ` · now ${job.drawing.map(sc).join(', ')}` : ''}` : `${job.kind === 'connect' ? 'Connecting' : 'Drawing'}${inLook} · ${counts}`;
  return `${now}${job.queued ? ` · then ${job.queued} more look${job.queued === 1 ? '' : 's'}` : ''}`;
}

/** The mock's frames are sent only to keep the mock's layout; a look staged anew is drawn from its direction. */
export const framesFor = (doc: StoryboardDoc, staging: Staging | undefined, ids: string[]) => staging === 'keep' ? { frames: mockFrames(doc, ids) } : {};

/** Each scene to connect, seen at the cut: the last frame of the scene before, and its own first moment. */
export function cutFrames(doc: StoryboardDoc, look: Look2D, ids: string[]): NonNullable<Look2DRequest['frames']> {
  const shown = drawnInLook(doc, look);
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
  const start = async (request: Look2DRequest) => {
    const job = await look2dApi.start(board, request);
    setStatus({ job, last: null, paused: null });
    setFollowing(n => n + 1);
  };
  const cancel = () => look2dApi.cancel(board).catch(() => undefined);
  /** The calls in hand finish and are saved, nothing new starts; the run waits to be continued. */
  const pause = async () => { await look2dApi.pause(board); setStatus(s => s.job ? { ...s, job: { ...s.job, pausing: true } } : s); };
  /** Carry on the run that stopped with work left, with the engine it had or another. */
  const resume = async (engine?: Pick<Look2DRequest, 'engine' | 'model' | 'effort'>) => {
    const job = await look2dApi.resume(board, engine);
    setStatus({ job, last: null, paused: null });
    setFollowing(n => n + 1);
  };
  const discard = async () => { await look2dApi.discard(board); setStatus(s => ({ ...s, paused: null })); };
  return { ...status, paused: status.paused ?? null, start, cancel, pause, resume, discard };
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
  useEffect(() => {
    const c = canvas.current?.getContext('2d'), s = doc.scenes[index];
    if (!c || !s || !visible) return;
    const d = durationOf(s);
    if (!playing || reduced()) { drawSketch(c, doc, index, s.thumb); return; }
    const start = performance.now();
    let frame = 0, last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 1000 / FPS) return;
      last = now;
      drawSketch(c, doc, index, (((now - start) / 1000) % d) / d);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [doc, index, playing, visible, fonts]);
  return <canvas ref={canvas} width={FRAME_W / 4} height={FRAME_H / 4} className="look-loop" onClick={onClick} title={`${pad2(index + 1)} ${doc.scenes[index]?.title}`} />;
}

/**
 * One look's drawn scenes, played large where they are: a try is looked at in its own look, here, since the
 * storyboard's player shows the video in the look it is produced in.
 */
function LookViewer({ doc, look, index, drawn, chosen, onIndex, onClose }: { doc: StoryboardDoc; look: Look2D; index: number; drawn: number[]; chosen: boolean; onIndex(i: number): void; onClose(): void }) {
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null);
  const shown = drawnInLook(doc, look), scene = doc.scenes[index], d = durationOf(scene);
  const [playing, setPlaying] = useState(!reduced());
  const [at, setAt] = useState(0);
  const time = useRef(0);
  useEffect(() => { time.current = 0; setAt(0); }, [index, look.id]);
  useEffect(() => { box.current?.focus(); }, []);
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
  }, [doc, look, index, playing, d]);
  const where = drawn.indexOf(index), go = (step: number) => onIndex(drawn[(where + step + drawn.length) % drawn.length]);
  return <div className="look-viewer" role="dialog" aria-modal="true" aria-label={`${look.name}: ${scene.title}`} tabIndex={-1} ref={box}
    onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    onKeyDown={e => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === ' ') { e.preventDefault(); setPlaying(v => !v); } }}>
    <div className="look-viewer-box">
      <div className="look-viewer-head">
        <b>{look.name}{look.library ? ` ${look.library.version}` : ''}</b>
        <span className={`badge${chosen ? ' solid' : ''}`}>{chosen ? tr('The video\'s 2D look') : tr('Try: not the video\'s look')}</span>
        <span className="hint">SC {pad2(index + 1)} · {scene.title} · {where + 1} {tr('of')} {drawn.length} {tr('drawn in this look')}</span>
        <button type="button" className="quiet" onClick={onClose}>{tr('Close')}</button>
      </div>
      <canvas ref={canvas} width={FRAME_W} height={FRAME_H} />
      <div className="look-viewer-bar">
        <button type="button" className="quiet" disabled={drawn.length < 2} onClick={() => go(-1)} aria-label={tr('The scene before')}>‹</button>
        <button type="button" className="quiet" onClick={() => setPlaying(v => !v)}>{playing ? tr('Pause') : tr('Play')}</button>
        <input type="range" min={0} max={d} step={0.05} value={at} aria-label={tr('Time in the scene')} onChange={e => { time.current = Number(e.target.value); setAt(time.current); setPlaying(false); }} />
        <span className="mono">{at.toFixed(1)} / {d.toFixed(1)} s</span>
        <button type="button" className="quiet" disabled={drawn.length < 2} onClick={() => go(1)} aria-label={tr('The next scene')}>›</button>
      </div>
      {!chosen && <p className="hint">{tr('This is the try, played here. The storyboard\'s Editor and 2D animatic tabs keep showing the video\'s look until you press Produce the whole video in this look on the try\'s card.')}</p>}
    </div>
  </div>;
}

/** What a look's runs reported, as one line. */
export const madeBy = (l: Look2D) => `${l.engine === 'claude' ? 'Claude' : l.engine} ${l.model} · ${when(l.at)}${andSpend(l.cost, l.usage)}`;

interface TriesProps {
  doc: StoryboardDoc;
  /** The scene in the player. */
  index: number;
  run: Look2DRun;
  onRefresh(): void;
  onSeek(index: number): void;
  /** A library look was made the storyboard's art direction. */
  onUsed?(notes: string): void;
}

/** Look & style: try looks in 2D on a few of this video's scenes, compare them, and choose the one to produce in. */
export function Look2DTries({ doc, index, run, onRefresh, onSeek, onUsed }: TriesProps) {
  const choice = useEngine({ tools: false });
  const { job, last, start, cancel } = run;
  const [library, setLibrary] = useState<LibraryLookSummary[]>([]);
  const own = !!(doc.look?.notes.trim() || doc.look?.refs.length || doc.look?.spec);
  // An art direction taken from the look library is that library look: tried as itself, it can be drawn as a scene graph.
  const applied = doc.look?.library;
  const [source, setSource] = useState(applied ? `lib:${applied.look}` : own ? 'own' : '');
  useEffect(() => { if (applied) setSource(`lib:${applied.look}`); }, [applied?.look, applied?.version]);
  const valid = (ids: string[]) => ids.filter(id => doc.scenes.some(s => s.id === id));
  const [scenes, setScenes] = useState<string[]>(() => {
    const kept = valid(store.get<string[]>(scenesKey(doc.id), []));
    return kept.length ? kept : [...new Set(defaultMoments(doc, 2).map(m => m.scene))];
  });
  const [direction, setDirection] = useState('');
  // A new try is always staged anew in the look. Keeping the sketch mock's layout is the Sketch tab's work, not a
  // choice here; a try drawn that way earlier keeps it when more of its scenes are drawn.
  const staging: Staging = 'free';
  const [hovered, setHovered] = useState('');
  /** The test card scene whose row plays, in every look side by side. */
  const [comparing, setComparing] = useState('');
  /** The try's scene open large, in its own look. */
  const [viewing, setViewing] = useState<{ look: string; index: number } | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  // Drawn as scene graphs (the default where the look has a graph version) or as canvas code.
  const graphs = useGraphLooks();
  const [asGraph, setAsGraph] = useState(() => store.get<boolean>(FORMAT_KEY, true));
  useEffect(() => { store.set(FORMAT_KEY, asGraph); }, [asGraph]);
  // The looks picked on New storyboard come first, and the first of them not tried yet is the one offered.
  const picks = doc.lookPicks ?? [];
  useEffect(() => {
    libraryApi.list().then(all => {
      const rank = (l: LibraryLookSummary) => { const i = picks.findIndex(p => p.look === l.id); return i < 0 ? picks.length : i; };
      const list = [...all].sort((a, b) => rank(a) - rank(b));
      const untried = list.find(l => picks.some(p => p.look === l.id) && !doc.looks2d?.some(t => t.library?.look === l.id));
      setLibrary(list);
      setSource(s => s || (untried ?? list[0] ? `lib:${(untried ?? list[0]).id}` : s));
    }).catch(() => undefined);
  }, []);
  useEffect(() => { store.set(scenesKey(doc.id), scenes); }, [scenes]);
  // Once the look offered has been tried, the next pick not tried yet is offered.
  const tried = (look: string) => !!doc.looks2d?.some(t => t.library?.look === look);
  const untried = picks.filter(p => !tried(p.look) && library.some(l => l.id === p.look));
  useEffect(() => {
    if (untried.length) setSource(s => s.startsWith('lib:') && tried(s.slice(4)) ? `lib:${untried[0].look}` : s);
  }, [doc.looks2d?.length]);
  useEffect(() => {
    if (!job) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);

  const tries = doc.looks2d ?? [], scene = doc.scenes[index];
  const found = library.find(l => `lib:${l.id}` === source);
  // The art direction's look is tried at the version the storyboard took, not the library's newest.
  const pick = found && applied?.look === found.id ? { ...found, version: applied.version } : found;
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
  // Where this look is on the way to being the video's: what is done, what is next.
  const pickTry = pick && tries.find(t => t.library?.look === pick.id && (!inGraph || t.graph)), pickDrawn = pickTry ? doc.scenes.filter(s => pickTry.scenes[s.id]).length : 0;
  const flow = pick ? [
    ...(inGraph ? [{ name: tr('Scene graph version'), state: hasGraph ? 'done' : rewriting ? 'now' : 'next', note: hasGraph ? tr('in the look library') : rewriting ? tr('being written') : tr('not written yet') }] : []),
    { name: tr('Tried on this video'), state: pickTry && pickDrawn ? 'done' : job?.kind === 'try' && job.name === pick.name ? 'now' : inGraph && !hasGraph ? 'waiting' : 'next', note: pickTry ? `${pickDrawn} ${tr('of')} ${doc.scenes.length} ${tr('scenes drawn')}` : `${scenes.length} ${tr('scenes picked')}` },
    { name: tr('Whole video produced'), state: pickTry && doc.look2d === pickTry.id && pickDrawn === doc.scenes.length ? 'done' : job?.kind === 'produce' && job.look === pickTry?.id ? 'now' : pickTry && pickDrawn ? 'next' : 'waiting', note: pickTry && doc.look2d === pickTry.id ? tr('the 2D is produced in it') : tr('after you like the try') },
  ] : [];
  const tryIt = () => go({ scenes, staging, ...framesFor(doc, staging, scenes), ...(pick && { source: { library: { look: pick.id, version: pick.version } } }), ...(inGraph && hasGraph && { graph: true }), ...(direction.trim() && { direction }) });
  /** Every look picked for this video and not tried yet, one after another on the same scenes. */
  const tryPicks = () => {
    const [first, ...rest] = untried;
    go({ scenes, staging, ...framesFor(doc, staging, scenes), source: { library: { look: first.look, version: first.version } }, ...(rest.length && { next: rest.map(p => ({ look: p.look, version: p.version })) }), ...(direction.trim() && { direction }) });
  };
  const use = async (l: Look2D) => {
    setError('');
    try {
      // A library look becomes the storyboard's art direction too, so the 3D and the look tests read it.
      if (l.library && (doc.look?.library?.look !== l.library.look || doc.look.library.version !== l.library.version)) {
        if (doc.look?.notes.trim() && !confirm(`Make "${l.name}" ${l.library.version} this storyboard's art direction too? Its words and look references replace the ones in the Art direction field.`)) return;
        await libraryApi.apply(l.library.look, { version: l.library.version, board: doc.id });
        const look = await libraryApi.get(l.library.look);
        onUsed?.(look.versions.find(v => v.id === l.library!.version)?.notes ?? currentVersion(look).notes);
      }
      // Producing in it draws every scene left and connects the cuts, in one run; it becomes the 2D's look at once.
      const left = doc.scenes.filter(s => !l.scenes[s.id] || changedSinceDrawn(s, l.scenes[s.id].hash, l.scenes[s.id].code)).map(s => s.id);
      if (!left.length) { await look2dApi.use(doc.id, l.id); onRefresh(); return; }
      if (!confirm(`Produce the whole video in "${l.name}"? The ${left.length} scene${left.length === 1 ? '' : 's'} not drawn in it are drawn (a model call each), then the cuts that carry something over are connected.`)) return;
      await start({ look: l.id, produce: true, scenes: doc.scenes.map(s => s.id), ...engine, ...framesFor(doc, l.staging, doc.scenes.map(s => s.id)) });
    } catch (e) { setError((e as Error).message); }
  };
  const remove = async (l: Look2D) => {
    if (!confirm(`Delete the 2D try in "${l.name}"${doc.look2d === l.id ? ', the look the 2D is produced in,' : ''} with its ${Object.keys(l.scenes).length} drawn scenes?`)) return;
    setError('');
    try { await look2dApi.remove(doc.id, l.id); onRefresh(); } catch (e) { setError((e as Error).message); }
  };

  return (
    <div className="looks2d">
      <div className="field-label">{tr('Try looks in 2D')}<span>{tr('On this video\'s own scenes, the way the look library shows a look')}</span></div>
      <p className="hint">{tr('Three steps. 1: pick a look and a few scenes. 2: Try it: those scenes are drawn in the look, so you can judge it on this video. 3: when you like a try, produce the whole video in it. Tries are kept side by side below; nothing here changes the plan or the sketch mock, and the mock is not used: each look stages the scenes itself, from the plan.')}</p>
      {!!picks.length && <div className="vfield">
        <span className="field-label">{tr('Picked for this video')}<span>{tr('On New storyboard ·')} {untried.length ? `${untried.length} not tried yet` : tr('all tried')}</span></span>
        <div className="seq-shots" role="group" aria-label={tr('Looks picked for this video')}>
          {picks.map(p => {
            const done = tried(p.look), missing = !library.some(l => l.id === p.look);
            return <button key={p.look} type="button" className={`chip${done ? ' rendered' : ''}`} aria-pressed={source === `lib:${p.look}`} disabled={!!job || missing}
              title={missing ? tr('No longer in the look library') : done ? tr('Tried: its scenes are below') : tr('Not tried yet')} onClick={() => setSource(`lib:${p.look}`)}>
              {p.name} {p.version}{done ? ' ✓' : ''}</button>;
          })}
        </div>
      </div>}
      {applied && source !== `lib:${applied.look}` && <p className="hint" role="status">{tr('This storyboard\'s art direction is')} “{applied.name}” {applied.version}, {tr('but another look is selected below.')} <button type="button" className="link" disabled={!!job} onClick={() => setSource(`lib:${applied.look}`)}>{tr('Select it')}</button></p>}
      <div className="looks2d-form">
        <label className="vfield"><span className="field-label">{tr('Look')}</span>
          <select value={source} onChange={e => setSource(e.target.value)} disabled={!!job}>
            {own && <option value="own">{applied ? tr('This storyboard\'s art direction, as edited here (canvas code only)') : tr('This storyboard\'s art direction')}</option>}
            {library.map(l => <option key={l.id} value={`lib:${l.id}`}>{l.name} {applied?.look === l.id ? applied.version : l.version}{applied?.look === l.id ? tr(' · this storyboard\'s art direction') : ''}{picks.some(p => p.look === l.id) ? tr(' · picked for this video') : ''}{l.drawn ? tr(' · drawn in 2D') : ''}</option>)}
            {!own && !library.length && <option value="">{tr('No look yet: write an art direction or add one to the library')}</option>}
          </select>
        </label>
        <div className="vfield">
          <span className="field-label">{tr('Test card')}<span>{scenes.length} {tr('scenes · every look is tried on these, so looks compare like for like · a scene costs a model call')}</span></span>
          <div className="seq-shots" role="group" aria-label={tr('Scenes to try the look on')}>
            {doc.scenes.map((s, i) => <button key={s.id} type="button" className={`chip${i === index ? ' here' : ''}`} aria-pressed={scenes.includes(s.id)} disabled={!!job}
              onClick={() => setScenes(all => all.includes(s.id) ? all.filter(x => x !== s.id) : [...all, s.id])}><span className="n">{pad2(i + 1)}</span>{s.short}</button>)}
          </div>
        </div>
      </div>
      {!!flow.length && <ol className="flow-steps" aria-label={tr('Where this look is for this video')}>
        {flow.map((f, i) => <li key={f.name} className={f.state} aria-current={f.state === 'now' ? 'step' : undefined}>
          <i aria-hidden="true">{f.state === 'done' ? '✓' : i + 1}</i><span><b>{f.name}</b><small>{f.note}</small></span>
        </li>)}
      </ol>}
      {pick && <div className="vfield">
        <span className="field-label">{tr('Drawn as')}<span>{tr('How a scene is made: from reusable objects, or as free drawing code')}</span></span>
        <div className="choice-cards" role="radiogroup" aria-label={tr('Drawn as')}>
          <button type="button" role="radio" aria-checked={asGraph} disabled={!!job} onClick={() => setAsGraph(true)}>
            <b>{tr('Scene graph')} <span className="badge">{tr('Recommended')}</span></b>
            <span>{tr('Each scene is built from objects: the look\'s ready-made ones, plus objects made once for the things this video talks about, placed and animated. The same object is reused in every scene, so things look the same throughout.')}</span>
            <small>{tr('Choose it for a whole video. The objects show in the Objects tab. Needs the look\'s scene graph version, written once per look.')}</small>
          </button>
          <button type="button" role="radio" aria-checked={!asGraph} disabled={!!job} onClick={() => setAsGraph(false)}>
            <b>{tr('Canvas code')}</b>
            <span>{tr('Each scene is a small drawing program the model writes from scratch in the look\'s style. There are no shared objects: the same thing can come out a little different from scene to scene.')}</span>
            <small>{tr('Choose it for a quick try: it works with any look right away, with nothing to prepare.')}</small>
          </button>
        </div>
        {!asGraph && <p className="hint">{tr('Canvas code is selected: nothing needs preparing. The look\'s style is written for this video as the first step of the try.')}</p>}
        {asGraph && !hasGraph && <div className="actions">
          {!rewriting && <><span className="hint">{rewriteEnded?.stage === 'scene' ? tr('Its theme is written; the example scene is not yet.') : tr('This look has no scene graph version yet.')}</span>
            <button type="button" className="go" disabled={!!job} onClick={rewriteLook}>{rewriteEnded?.stage === 'scene' ? tr('Continue the rewrite') : tr('Rewrite this look as a scene graph')}</button></>}
          {!rewriting && rewriteEnded?.stopped && <span className="hint">{tr('The rewrite was stopped; what it wrote is kept.')}</span>}
        </div>}
        {asGraph && !hasGraph && rewriting && <section className="run-panel" aria-label={tr('The look being rewritten as a scene graph')}>
          <div className="run-head">
            <i className="dot" aria-hidden="true" /><b>{tr('Rewriting')} “{pick.name}” {pick.version} {tr('as a scene graph')}</b><span className="badge">{tr('Running')}</span>
            <span className="mono run-meta" role="status">{took((Date.now() - Date.parse(rewriting.started)) / 1000)}</span>
            <span className="run-buttons"><button className="go stop" onClick={stopRewrite} title={tr('Stops it now. A theme already written is kept, and the rewrite continues from it next time.')}>{tr('Stop')}</button></span>
          </div>
          <ol className="run-steps">
            <li className={rewriting.stage === 'scene' ? 'done' : 'now'}><i aria-hidden="true">{rewriting.stage === 'scene' ? '✓' : 1}</i><span>{tr('Theme')}</span></li>
            <li className={rewriting.stage === 'scene' ? 'now' : 'waiting'}><i aria-hidden="true">2</i><span>{tr('Example scene')}</span></li>
          </ol>
          <p className="hint">{rewriting.stage === 'scene' ? tr('The look\'s theme is written. One of its showcase scenes is now redrawn as a scene graph, checked and repaired: the worked example every scene of a video follows.') : tr('The look\'s style is being rewritten as a theme: its palette, materials and objects as data.')} {tr('This is done once for the look, and saved in the look library for every video; it does not draw this video\'s scenes yet. Each step is one call to write, then calls to repair what a check finds: up to 7 for the theme and 6 for the scene, about 3 minutes each. Your picked scenes are drawn after it, with Try it in 2D.')} <a href="/dev.html" target="_blank" rel="noreferrer">{tr('See each call\'s input, thinking and output on the Dev page')}</a></p>
          {!!rewriting.tail.length && <ol className="run-tail" aria-label={tr('Its latest output')}>{rewriting.tail.map((line, i) => <li key={i} className="mono">{line}</li>)}</ol>}
        </section>}
        {asGraph && hasGraph && <section className="run-panel result ok" aria-label={tr('This look\'s scene graph version')}>
          <div className="run-head">
            <i className="mark ok" aria-hidden="true">✓</i><b>{tr('Scene graph version ready')}</b>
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
          <div className="run-head"><i className="mark" aria-hidden="true">✗</i><b>{tr('The rewrite did not finish')}</b>
            <span className="mono run-meta">{rewriteEnded.ended ? when(rewriteEnded.ended) : ''} · {rewriteEnded.stage === 'scene' ? tr('the theme is written; the example scene is not') : tr('the theme was not written')}</span></div>
          {!!rewriteEnded.tail.length && <ol className="run-tail">{rewriteEnded.tail.map((line, i) => <li key={i} className="mono">{line}</li>)}</ol>}
          <p className="hint">{tr('Press the button above to run it again: what was written is kept.')}</p>
        </section>}
      </div>}
      {!job && !!source && <p className="looks2d-will" role="note"><b>{tr('Try it in 2D will')}:</b> {inGraph && !hasGraph
        ? tr('do nothing yet: this look needs its scene graph version first (above), or switch Drawn as to Canvas code.')
        : [tr('write a direction for these scenes only (how the look shows each thing, and how it frames them; the rest are directed if you produce in it)'), inGraph ? tr('make this video\'s objects in the look') : tr('write the look\'s style for this video'),
          `${tr('draw')} ${scenes.length ? scenes.map(id => `SC ${pad2(doc.scenes.findIndex(x => x.id === id) + 1)}`).join(', ') : tr('no scene: pick some above')}`].filter(Boolean).join(' → ')
          + `. ${tr('About')} ${2 + scenes.length} ${tr('model calls, a few minutes each. It adds a card below; the video\'s current look is not changed.')}`}</p>}
      {!job && <div className="try-row">
        <input type="text" className="try-ask" value={direction} onChange={e => setDirection(e.target.value)} disabled={!!job} maxLength={4000}
          aria-label={tr('Extra instructions for this try')} placeholder={tr('Optional, e.g. Keep the cells as paper tiles; the pointer is a hand-drawn arrow.')}
          title={`${tr('Extra instructions for this try')}. ${inGraph ? tr('Sent with every scene this try draws.') : tr('Sent with the look\'s style and every scene this try draws.')} ${tr('Not saved to the storyboard or the look: leave it empty to try the look as it is.')}`} />
        {!job && <div className="try-buttons">
          <button className="go" disabled={!choice.ready || !scenes.length || !source || (inGraph && !hasGraph)} onClick={tryIt}>{tr('Try it in 2D')}</button>
          {untried.length > 1 && <button className="quiet" disabled={!choice.ready || !scenes.length} onClick={tryPicks}
            title={`${untried.map(p => p.name).join(', then ')}: one after another, on the scenes picked`}>{tr('Try the')} {untried.length} {tr('picked looks')}</button>}
        </div>}
      </div>}
      <EngineNote choice={choice} quiet />
      <div className="actions">
        {!job && last && <span className={last.ok ? 'hint' : 'error'}>{last.ok ? `${last.kind === 'connect' ? 'Connected' : 'Drew'} ${last.drawn} scene${last.drawn === 1 ? '' : 's'} in ${doc.looks2d?.find(l => l.id === last.look)?.name ?? 'a look'} in ${took(last.seconds)}${andSpend(last.cost, last.usage)}.` : last.error}</span>}
      </div>
      {error && <p className="error">{error}</p>}
      <LookRunPanel doc={doc} run={run} engine={{ ...engine, ready: choice.ready }} />

      {!!tries.length && <div className="field-label">{tr('Looks tried on this video')}<span>{tries.length} · {tr('each card is one look drawn on some of this video\'s scenes')}</span></div>}
      {!!tries.length && (
        <div className="looks2d-grid">
          {tries.map(l => {
            const drawn = doc.scenes.flatMap((s, i) => l.scenes[s.id] ? [i] : []), shown = drawnInLook(doc, l), chosen = doc.look2d === l.id;
            const leftHere = doc.scenes.filter(s => !l.scenes[s.id] || changedSinceDrawn(s, l.scenes[s.id].hash, l.scenes[s.id].code)).length;
            return (
              <div key={l.id} className={`look2d${chosen ? ' on' : ''}`} onMouseEnter={() => setHovered(l.id)} onMouseLeave={() => setHovered('')} onFocus={() => setHovered(l.id)}>
                <div className="look2d-head">
                  <strong>{l.name}{l.library ? ` ${l.library.version}` : ''}</strong>
                  {chosen ? <span className="badge solid" title={tr('The 2D animatic plays this look: scenes drawn in it show as drawn, the rest still show their sketch mock.')}>{tr('The video\'s 2D look')}</span>
                    : <span className="badge" title={tr('A try: drawn on a few scenes to judge the look. The video is not produced in it.')}>{tr('Try')}</span>}
                  <span className="badge" title={l.staging === 'free' ? tr('The look decided how each scene is composed, from the plan.') : tr('Each scene keeps the sketch mock\'s layout, redrawn in the look.')}>{l.staging === 'free' ? tr('Staged anew') : tr('Mock layout')}</span>
                  <span className={`badge${leftHere ? ' warn' : ''}`}>{leftHere ? `${doc.scenes.length - leftHere}/${doc.scenes.length} ${tr('scenes drawn')} · ${leftHere} ${tr('left')}` : tr('Every scene drawn')}</span>
                  {l.graph && <span className="badge" title={tr('Drawn from the look\'s scene graph version, copied to this storyboard {when}', { when: when(l.graph.at) })}>{tr('Scene graph')}{Object.keys(l.graph.objects).length ? ` · ${Object.keys(l.graph.objects).length} ${tr('objects made')}` : ''}</span>}
                  <span className="hint">{drawn.length} {tr('of')} {doc.scenes.length} {tr('scenes ·')} {madeBy(l)}</span>
                </div>
                {!!depictionsOf(l.style).length && <p className="hint look2d-depicts">{tr('Depicts')} {depictionsOf(l.style).join(' · ')}</p>}
                <div className="look2d-scenes">
                  {drawn.length
                    ? drawn.map(i => <SceneLoop key={i} doc={shown} index={i} playing={hovered === l.id} onClick={() => setViewing({ look: l.id, index: i })} />)
                    : <span className="hint">{job?.look === l.id ? tr('Being drawn…') : tr('No scene drawn yet.')}</span>}
                </div>
                <SequenceDirection doc={doc} look={l} /><DirectionView doc={doc} look={l} index={index} />
                {!!l.failed?.length && <p className="hint">{l.failed.map(f => `SC ${pad2(doc.scenes.findIndex(s => s.id === f.scene) + 1)}: ${f.error}`).join(' · ')}</p>}
                <div className="actions">
                  {chosen && leftHere > 0 && <button className="go" disabled={!!job || (!l.style && !l.graph) || !choice.ready} onClick={() => use(l)}
                    title={tr('Draws every scene not drawn in this look yet (a model call each), then connects the cuts. It can be paused and continued.')}>{tr('Draw the')} {leftHere} {leftHere === 1 ? tr('scene left') : tr('scenes left')}</button>}
                  {chosen
                    ? <button className="quiet" disabled={!!job} onClick={() => look2dApi.use(doc.id, null).then(onRefresh, e => setError((e as Error).message))}
                      title={tr('The video stops using this look: the 2D animatic goes back to the sketch mock. Nothing is deleted; this card and its drawn scenes stay, and you can choose it again.')}>{tr('Don\'t use it for the video')}</button>
                    : <>
                      <button className="go" disabled={!!job || (!l.style && !l.graph)} onClick={() => look2dApi.use(doc.id, l.id).then(onRefresh, e => setError((e as Error).message))}
                        title={tr('Only switches the look: the Editor and the 2D animatic show the video in this look from now on. Nothing is drawn and no model is called. Scenes not drawn in it yet show their sketch mock. The look used now keeps its card here, and you can switch back the same way.')}>{tr('Use this look for the video')}</button>
                      {leftHere > 0 && <button className="quiet" disabled={!!job || (!l.style && !l.graph) || !choice.ready} onClick={() => use(l)}
                        title={tr('Switches to this look and draws every scene not drawn in it yet (a model call each), then connects the cuts. It can be paused and continued.')}>{tr('Use it and draw the')} {leftHere} {leftHere === 1 ? tr('scene left') : tr('scenes left')}</button>}
                    </>}
                  {!l.scenes[scene.id] && <button className="quiet" disabled={!!job || !choice.ready || (!l.style && !l.graph)} onClick={() => go({ look: l.id, scenes: [scene.id], ...framesFor(doc, l.staging, [scene.id]) })}>{tr('Draw scene')} {pad2(index + 1)} {tr('too')}</button>}
                  {(() => {
                    const missing = scenes.filter(id => !l.scenes[id]);
                    return missing.length > 0 && <button className="quiet" disabled={!!job || !choice.ready || (!l.style && !l.graph)} onClick={() => go({ look: l.id, scenes: missing, ...framesFor(doc, l.staging, missing) })}
                      title={tr('Draws the test card scenes this look has not drawn yet (a model call each), so it compares with the other looks on the same scenes.')}>{tr('Draw the test card')} ({missing.length} {tr('left')})</button>;
                  })()}
                  <button className="quiet danger" disabled={job?.look === l.id} onClick={() => remove(l)}
                    title={tr('Removes this card and its drawn scenes from this storyboard for good. The look in the library is not touched.')}>{tr('Delete this try')}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {!!tries.length && <p className="hint">{tr('Hover over a look to play its scenes; click one to watch it large, in that look.')}</p>}
      {(() => {
        // Side by side on the test card: one row per scene, one column per look that drew it.
        const rows = scenes.filter(id => tries.filter(l => l.scenes[id]).length > 1);
        if (!rows.length) return null;
        const cols = tries.filter(l => rows.some(id => l.scenes[id]));
        return <>
          <div className="field-label">{tr('Compare on the test card')}<span>{cols.length} {tr('looks · hover a row to play it in every look')}</span></div>
          <div className="looks2d-compare" style={{ gridTemplateColumns: `minmax(90px, 140px) repeat(${cols.length}, minmax(180px, 1fr))` }}>
            <span />
            {cols.map(l => <b key={l.id} className="looks2d-compare-head">{l.name}{l.library ? ` ${l.library.version}` : ''}</b>)}
            {rows.map(id => {
              const i = doc.scenes.findIndex(s => s.id === id);
              return <div key={id} className="looks2d-compare-row" onMouseEnter={() => setComparing(id)} onMouseLeave={() => setComparing('')}>
                <span className="hint"><span className="mono">SC {pad2(i + 1)}</span> {doc.scenes[i].short}</span>
                {cols.map(l => l.scenes[id]
                  ? <SceneLoop key={l.id} doc={drawnInLook(doc, l)} index={i} playing={comparing === id} onClick={() => setViewing({ look: l.id, index: i })} />
                  : <span key={l.id} className="hint looks2d-compare-empty">{tr('Not drawn in this look')}</span>)}
              </div>;
            })}
          </div>
        </>;
      })()}
      {(() => {
        const l = viewing && tries.find(t => t.id === viewing.look), drawn = l ? doc.scenes.flatMap((sc, i) => l.scenes[sc.id] ? [i] : []) : [];
        return l && viewing && drawn.includes(viewing.index)
          ? <LookViewer doc={doc} look={l} index={viewing.index} drawn={drawn} chosen={doc.look2d === l.id} onIndex={i => setViewing({ look: l.id, index: i })} onClose={() => setViewing(null)} /> : null;
      })()}
    </div>
  );
}

/** Each scene in the 2D look the video is produced in: drawing, failed, changed since drawn, ready or still its mock. */
export function lookSceneStatuses(doc: StoryboardDoc, run: Pick<Look2DRun, 'job'>) {
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  if (!look) return undefined;
  const job = run.job?.look === look.id ? run.job : null;
  const failed = new Map((job ? job.failed : look.failed ?? []).map(f => [f.scene, f.error]));
  return doc.scenes.map(s => {
    const drawn = look.scenes[s.id], stale = !!drawn && changedSinceDrawn(s, drawn.hash, drawn.code);
    const state = job?.drawing.includes(s.id) ? 'drawing' : failed.has(s.id) ? 'failed' : stale ? 'stale' : drawn ? 'ready' : 'empty';
    const label = state === 'drawing' ? tr('Drawing') : state === 'failed' ? tr('Failed') : state === 'stale' ? tr('Needs update') : state === 'ready' ? tr('Ready') : tr('Not drawn');
    const detail = state === 'drawing' ? 'being drawn' : state === 'failed' ? `could not be drawn: ${failed.get(s.id)}` : state === 'stale' ? 'changed since it was drawn in the look'
      : drawn ? `in the look${drawn.connected ? ', connected to the scene before' : ''}` : 'not in the look yet: plays its mock';
    return { label: `${label}${drawn?.connected ? tr(' · Connected') : ''}`, detail, tone: state === 'drawing' ? 'rendering' : state === 'failed' ? 'error' : state === 'stale' ? 'warning' : state === 'ready' ? 'ready' : 'muted' };
  });
}
