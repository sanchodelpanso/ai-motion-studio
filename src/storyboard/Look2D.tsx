import { tr } from '../i18n/index.ts';
import StyleTiles, { type StyleOption } from './StyleTiles.tsx';
import { Disclosure, Help, useUIState } from './ui-state.tsx';
// The video in a look, in 2D: trying looks on its own scenes, and producing it in the one chosen. Staged anew
// (the default), a look is drawn the way the look library draws its showcase: a director decides from the
// explanation how the look shows each thing and each scene, a style is written in the look, then each scene is
// drawn from its direction. The sketch mock is for review only and none of it is sent. Producing does it all in
// one run, every scene and then the cuts; a scene can then be drawn again or connected on its own.
import { useEffect, useMemo, useRef, useState } from 'react';
import { currentVersion, libraryApi, type LibraryLookSummary } from '../looks/library.ts';
import { look2dApi, MAX_LOOK2D_FRAMES, type Look2DRequest, type Look2DStatus } from './api.ts';
import { EngineNote, store, useEngine } from './engine.tsx';
import { contentHash } from './mock-plan.ts';
import { took, usd } from './run-state.tsx';
import WebglPanel from './WebglPanel.tsx';
import { codeHash } from '../look-renderer/renders.ts';
import { FRAME_H, FRAME_W, SKETCH_FONTS, blockingFrames, drawSketch, drawnInLook } from './sketches/index.ts';
import { defaultMoments, durationOf, earlierDrawings, keyMoments, noteWork, openNotes, pad2, type Look2D, type Staging, type StoryboardDoc } from './types.ts';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenesKey = (board: string) => `cs-motion.storyboard.look2d-scenes.${board}`;
const STAGING_KEY = 'cs-motion.storyboard.look2d-staging';

/** What a look's style says it depicts the video's things as: its "// Depicts:" lines. */
const depictionsOf = (style: string) => [...style.matchAll(/^\s*\/\/\s*Depicts:\s*(.+)$/gim)].map(m => m[1].trim()).slice(0, 8);
/** A preview's frames a second: enough to read the motion of a few at once. */
const FPS = 20;

/** What a look run is doing, in a line. */
function runLine(doc: StoryboardDoc, job: NonNullable<Look2DStatus['job']>, named = true): string {
  const sc = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`, inLook = named ? ` in ${job.name}` : '';
  const counts = `${job.done.length} of ${job.scenes.length}${job.drawing.length ? ` · now ${job.drawing.map(sc).join(', ')}` : ''}${job.failed.length ? ` · ${job.failed.length} failed` : ''}`;
  const now = job.phase === 'direction' ? `Directing the video${inLook}…` : job.phase === 'style' ? `Writing the style${inLook}…`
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
      <dl><div><dt>{tr('Composition')}</dt><dd>{x.composition}</dd></div><div><dt>{tr('Camera')}</dt><dd>{x.camera}</dd></div><div><dt>{tr('Opening')}</dt><dd>{x.opens}</dd></div><div><dt>{tr('Closing')}</dt><dd>{x.closes}</dd></div>
      {!!x.carries?.length && <div><dt>{tr('Carries over')}</dt><dd>{x.carries.map(name).join(', ')}</dd></div>}</dl>
    </div> : <p className="hint">{tr('No visual direction has been generated for this scene yet.')}</p>}
  </Disclosure>;
}

/**
 * Produce the whole video in 2D in one run: a look picked for it, another library look, its own art direction or
 * a look tried already; directed, styled, every scene drawn, and the cuts connected. It becomes the 2D's look.
 */
function ProduceVideo({ doc, run, compact }: { doc: StoryboardDoc; run: Look2DRun; compact?: boolean }) {
  const choice = useEngine({ tools: false });
  const { job, start } = run;
  const [library, setLibrary] = useState<LibraryLookSummary[]>([]);
  const [libraryError, setLibraryError] = useState('');
  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [direction, setDirection] = useUIState(doc.id, 'produce-direction', '');
  const [error, setError] = useState('');
  const picks = doc.lookPicks ?? [], tries = doc.looks2d ?? [];
  const own = !!(doc.look?.notes.trim() || doc.look?.refs.length || doc.look?.spec);
  const [source, setSource] = useUIState(doc.id, 'produce-source', '');
  const loadLibrary = () => { setLoadingLibrary(true); setLibraryError(''); libraryApi.list().then(setLibrary).catch(e => setLibraryError((e as Error).message)).finally(() => setLoadingLibrary(false)); };
  useEffect(loadLibrary, []);
  // A look picked for the video first, then a look tried here, then its own art direction.
  const options: StyleOption[] = [
    ...picks.filter(p => library.some(l => l.id === p.look)).map(p => ({ value: `pick:${p.look}`, label: p.name, detail: `${p.version} · Picked for this video`, library: { id: p.look, version: p.version } })),
    ...tries.filter(l => l.id !== doc.look2d).map(l => ({ value: `try:${l.id}`, label: l.name, detail: `${l.library?.version ?? 'Custom'} · Tried on ${Object.keys(l.scenes).length} scenes`, tried: l, refs: l.refs, spec: l.spec, ...(l.library && { library: { id: l.library.look, version: l.library.version } }) })),
    ...(own ? [{ value: 'own', label: tr('Storyboard art direction'), detail: 'Your art direction and references', refs: doc.look!.refs, spec: doc.look!.spec, ...(doc.look?.library && { library: { id: doc.look.library.look, version: doc.look.library.version } }) }] : []),
    ...library.filter(l => !picks.some(p => p.look === l.id)).map(l => ({ value: `lib:${l.id}`, label: l.name, detail: `${l.version} · Library style`, library: { id: l.id, version: l.version } })),
  ];
  const chosen = options.some(o => o.value === source) ? source : options[0]?.value ?? '';
  const go = async () => {
    const [kind, id] = chosen.split(':') as [string, string | undefined];
    const tried = kind === 'try' ? tries.find(l => l.id === id) : undefined;
    const left = tried ? doc.scenes.filter(s => !tried.scenes[s.id] || tried.scenes[s.id].hash !== contentHash(s)).length : doc.scenes.length;
    if (!confirm(`Produce the whole video in 2D in this look? ${tried ? '' : 'It is directed and styled first, then '}${left} scene${left === 1 ? '' : 's'} ${tried ? 'are' : 'are then'} drawn (a model call each) and the cuts that carry something over connected.`)) return;
    setError('');
    const engine = { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };
    const pick = picks.find(p => p.look === id), lib = library.find(l => l.id === id);
    const source = kind === 'pick' && pick ? { library: { look: pick.look, version: pick.version } } : kind === 'lib' && lib ? { library: { look: lib.id, version: lib.version } } : undefined;
    const ids = doc.scenes.map(s => s.id);
    try {
      await start({ produce: true, scenes: ids, ...engine, ...(tried ? { look: tried.id, ...framesFor(doc, tried.staging, ids) } : source ? { source } : {}), ...(direction.trim() && { direction }) });
    } catch (e) { setError((e as Error).message); }
  };
  return <div className={compact ? 'produce compact' : 'produce'}>
    {!compact && <p className="hint">{tr('Choose a look to draw every scene and connect its transitions. This uses the storyboard plan to create the staging, camera, and composition.')}</p>}
    <div className="field-label">{tr('Visual style')} <Help label={tr('visual style')}>{tr('Choose a tile to preview your selection. Production starts only when you press the produce button below.')}</Help></div>
    {loadingLibrary && <p className="hint" role="status">{tr('Loading visual styles…')}</p>}
    {libraryError && <p className="error" role="alert">{tr('Could not load the style library.')} <button className="quiet" onClick={loadLibrary}>{tr('Retry')}</button></p>}
    <StyleTiles doc={doc} options={options} value={chosen} onChange={setSource} disabled={!!job} />
    {!loadingLibrary && !libraryError && !options.length && <p className="hint">{tr('No styles available yet.')} <a href="/looks.html">{tr('Add a style to the library')}</a> {tr('or write an art direction in Look & style.')}</p>}
    <textarea rows={2} value={direction} onChange={e => setDirection(e.target.value)} disabled={!!job} aria-label={tr('What to ask of the whole video')}
      placeholder={tr('Optional. e.g. Make RAM a real desk seen from above; keep the warehouse far in the background.')} />
    <EngineNote choice={choice} />
    <div className="actions">
      <button className="go" disabled={!!job || !choice.ready || !chosen} onClick={go}>{tr('Produce the whole video in 2D')}</button>
      {job && <span className="hint" role="status">{runLine(doc, job)}</span>}
    </div>
    {error && <p className="error">{error}</p>}
  </div>;
}

/** The look run on `board` (one at a time), followed until it ends; checked again whenever the board changes. */
export function useLook2D(board: string, changed: unknown) {
  const [status, setStatus] = useState<Look2DStatus>({ job: null, last: null });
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
          await sleep(1500);
        }
      } catch { /* the dev server went away; the next look picks it up */ }
    })();
    return () => { alive = false; };
  }, [board, changed, following]);
  const start = async (request: Look2DRequest) => {
    const job = await look2dApi.start(board, request);
    setStatus({ job, last: null });
    setFollowing(n => n + 1);
  };
  const cancel = () => look2dApi.cancel(board).catch(() => undefined);
  return { ...status, start, cancel };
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
function SceneLoop({ doc, index, playing, onClick }: { doc: StoryboardDoc; index: number; playing: boolean; onClick?(): void }) {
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

/** What a look's runs reported, as one line. */
const madeBy = (l: Look2D) => `${l.engine === 'claude' ? 'Claude' : l.engine} ${l.model} · ${when(l.at)}${l.cost ? ` · ≈ ${usd(l.cost)} at API prices` : ''}`;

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
  const [source, setSource] = useState(own ? 'own' : '');
  const valid = (ids: string[]) => ids.filter(id => doc.scenes.some(s => s.id === id));
  const [scenes, setScenes] = useState<string[]>(() => {
    const kept = valid(store.get<string[]>(scenesKey(doc.id), []));
    return kept.length ? kept : [...new Set(defaultMoments(doc, 2).map(m => m.scene))];
  });
  const [direction, setDirection] = useState('');
  const [staging, setStaging] = useState<Staging>(() => store.get<Staging>(STAGING_KEY, 'free'));
  useEffect(() => { store.set(STAGING_KEY, staging); }, [staging]);
  const [hovered, setHovered] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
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
  const pick = library.find(l => `lib:${l.id}` === source);
  const engine = { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };
  const go = async (request: Omit<Look2DRequest, 'engine' | 'model' | 'effort'>) => {
    setError('');
    try { await start({ ...request, ...engine }); } catch (e) { setError((e as Error).message); }
  };
  const tryIt = () => go({ scenes, staging, ...framesFor(doc, staging, scenes), ...(pick && { source: { library: { look: pick.id, version: pick.version } } }), ...(direction.trim() && { direction }) });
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
      const left = doc.scenes.filter(s => !l.scenes[s.id] || l.scenes[s.id].hash !== contentHash(s)).map(s => s.id);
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
  const progress = job && runLine(doc, job);

  return (
    <div className="looks2d">
      <div className="field-label">{tr('Try looks in 2D')}<span>{tr('On this video\'s own scenes, the way the look library shows a look')}</span></div>
      <p className="hint">{tr('A look\'s style is written for this video, then the scenes you pick are redrawn in it from the mock, keeping its blocking. Try several and compare them here; the one you choose is the look the 2D is produced in (2D animatic tab). The mock itself is not changed.')}</p>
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
      <div className="looks2d-form">
        <label className="vfield"><span className="field-label">{tr('Look')}</span>
          <select value={source} onChange={e => setSource(e.target.value)} disabled={!!job}>
            {own && <option value="own">{tr('This storyboard\'s art direction')}</option>}
            {library.map(l => <option key={l.id} value={`lib:${l.id}`}>{l.name} {l.version}{picks.some(p => p.look === l.id) ? tr(' · picked for this video') : ''}{l.drawn ? tr(' · drawn in 2D') : ''}</option>)}
            {!own && !library.length && <option value="">{tr('No look yet: write an art direction or add one to the library')}</option>}
          </select>
        </label>
        <div className="vfield">
          <span className="field-label">{tr('On these scenes')}<span>{scenes.length} {tr('picked · a scene costs a model call')}</span></span>
          <div className="seq-shots" role="group" aria-label={tr('Scenes to try the look on')}>
            {doc.scenes.map((s, i) => <button key={s.id} type="button" className={`chip${i === index ? ' here' : ''}`} aria-pressed={scenes.includes(s.id)} disabled={!!job}
              onClick={() => setScenes(all => all.includes(s.id) ? all.filter(x => x !== s.id) : [...all, s.id])}><span className="n">{pad2(i + 1)}</span>{s.short}</button>)}
          </div>
        </div>
      </div>
      <div className="vfield">
        <span className="field-label">{tr('Staging')}<span>{staging === 'free' ? tr('The mock says what each scene shows; the look decides how: its own depictions, camera and composition') : tr('The mock\'s own layout, redrawn in the look')}</span></span>
        <div className="seg-btns" role="radiogroup" aria-label={tr('Staging')}>
          <button type="button" role="radio" aria-checked={staging === 'free'} disabled={!!job} onClick={() => setStaging('free')}>{tr('Staged anew in the look')}</button>
          <button type="button" role="radio" aria-checked={staging === 'keep'} disabled={!!job} onClick={() => setStaging('keep')}>{tr('The mock\'s layout')}</button>
        </div>
      </div>
      <textarea rows={2} value={direction} onChange={e => setDirection(e.target.value)} disabled={!!job} aria-label={tr('What to ask of the look')}
        placeholder={tr('Optional. e.g. Keep the cells as paper tiles; the pointer is a hand-drawn arrow.')} />
      <EngineNote choice={choice} />
      <div className="actions">
        {job
          ? <button className="go stop" onClick={cancel}>{tr('Stop')}</button>
          : <>
            <button className="go" disabled={!choice.ready || !scenes.length || !source} onClick={tryIt}>{tr('Try it in 2D')}</button>
            {untried.length > 1 && <button className="quiet" disabled={!choice.ready || !scenes.length} onClick={tryPicks}
              title={`${untried.map(p => p.name).join(', then ')}: one after another, on the scenes picked`}>{tr('Try the')} {untried.length} {tr('picked looks')}</button>}
          </>}
        {job && <span className="hint" role="status">{progress} · {took((now - job.started) / 1000)}</span>}
        {!job && last && <span className={last.ok ? 'hint' : 'error'}>{last.ok ? `${last.kind === 'connect' ? 'Connected' : 'Drew'} ${last.drawn} scene${last.drawn === 1 ? '' : 's'} in ${doc.looks2d?.find(l => l.id === last.look)?.name ?? 'a look'} in ${took(last.seconds)}${last.cost ? ` · ≈ ${usd(last.cost)} at API prices` : ''}.` : last.error}</span>}
      </div>
      {error && <p className="error">{error}</p>}

      {!!tries.length && (
        <div className="looks2d-grid">
          {tries.map(l => {
            const drawn = doc.scenes.flatMap((s, i) => l.scenes[s.id] ? [i] : []), shown = drawnInLook(doc, l), chosen = doc.look2d === l.id;
            return (
              <div key={l.id} className={`look2d${chosen ? ' on' : ''}`} onMouseEnter={() => setHovered(l.id)} onMouseLeave={() => setHovered('')} onFocus={() => setHovered(l.id)}>
                <div className="look2d-head">
                  <strong>{l.name}{l.library ? ` ${l.library.version}` : ''}</strong>
                  {chosen && <span className="badge solid">{tr('Produced in this look')}</span>}
                  <span className="badge">{l.staging === 'free' ? tr('Staged anew') : tr('Mock layout')}</span>
                  <span className="hint">{drawn.length} {tr('of')} {doc.scenes.length} {tr('scenes ·')} {madeBy(l)}</span>
                </div>
                {!!depictionsOf(l.style).length && <p className="hint look2d-depicts">{tr('Depicts')} {depictionsOf(l.style).join(' · ')}</p>}
                <div className="look2d-scenes">
                  {drawn.length
                    ? drawn.map(i => <SceneLoop key={i} doc={shown} index={i} playing={hovered === l.id} onClick={() => onSeek(i)} />)
                    : <span className="hint">{job?.look === l.id ? tr('Being drawn…') : tr('No scene drawn yet.')}</span>}
                </div>
                <SequenceDirection doc={doc} look={l} /><DirectionView doc={doc} look={l} index={index} />
                {!!l.failed?.length && <p className="hint">{l.failed.map(f => `SC ${pad2(doc.scenes.findIndex(s => s.id === f.scene) + 1)}: ${f.error}`).join(' · ')}</p>}
                <div className="actions">
                  {chosen
                    ? <button className="quiet" disabled={!!job} onClick={() => look2dApi.use(doc.id, null).then(onRefresh, e => setError((e as Error).message))}>{tr('Stop producing in it')}</button>
                    : <button className="go" disabled={!!job || !l.style || !choice.ready} onClick={() => use(l)}>{tr('Produce the whole video in this look')}</button>}
                  {!l.scenes[scene.id] && <button className="quiet" disabled={!!job || !choice.ready || !l.style} onClick={() => go({ look: l.id, scenes: [scene.id], ...framesFor(doc, l.staging, [scene.id]) })}>{tr('Draw scene')} {pad2(index + 1)} {tr('too')}</button>}
                  <button className="quiet" disabled={job?.look === l.id} onClick={() => remove(l)}>{tr('Delete')}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {!!tries.length && <p className="hint">{tr('Hover over a look to play its scenes; click one to see it in the player.')}</p>}
    </div>
  );
}

interface ProductionProps {
  scope: 'sequence' | 'scene';
  doc: StoryboardDoc;
  index: number;
  run: Look2DRun;
  onRefresh(): void;
  /** Select a scene, staying in this workspace. */
  onSeek(index: number): void;
  /** Play the selected scene in the player, in the look. */
  onWatch(): void;
  /** Open the Look & style tab, where looks are tried and chosen. */
  onChoose(): void;
}

/**
 * The experimental WebGL renderer tried on this look's scenes, beside their Canvas drawings. Mounted only while open:
 * it takes a GPU context and plays both sides.
 */
function WebglTest({ doc, look, shown, scene, busy, scope }: { scope: 'sequence' | 'scene'; doc: StoryboardDoc; look: Look2D; shown: StoryboardDoc; scene: string; busy: boolean }) {
  const [open, setOpen] = useUIState(doc.id, `section.webgl.${scope}`, false);
  const drawn = doc.scenes.filter(s => look.scenes[s.id]).map(s => s.id);
  const hashes = useMemo(() => Object.fromEntries(Object.entries(look.scenes).map(([id, s]) => [id, codeHash(look.style, s.code)])), [look]);
  return (
    <details className="ui-section webgl-test" open={open}>
      <summary onClick={e => { e.preventDefault(); setOpen(!open); }}><span>{tr('Test the WebGL renderer')} <span className="badge new">{tr('experimental')}</span><small>{scope === 'sequence' ? tr('Rerender all drawn scenes in real 3D. Every rerender is kept.') : tr('Rerender this scene in real 3D and compare it with its Canvas drawing.')}</small></span></summary>
      {open && <div className="ui-section-body">
        <WebglPanel scope={scope} key={look.id} source={{ kind: 'board', board: doc.id, look: look.id }} doc={shown} drawn={drawn} hashes={hashes}
          current={scene} label={tr('scene')} blocked={busy ? 'The look is being drawn: wait for that run' : undefined} />
      </div>}
    </details>
  );
}

/** The 2D animatic tab: the video drawn in the look chosen, scene by scene or whole, and its scenes connected. */
export function LookProduction({ doc, index, run, onRefresh, onSeek, onWatch, onChoose, scope }: ProductionProps) {
  const choice = useEngine({ tools: false });
  /** The earlier drawing picked to put back, for the scene it was picked on. */
  const [putBack, setPutBack] = useUIState(doc.id, `look-restore.${doc.look2d}.${doc.scenes[index].id}`, 0, v => Number.isInteger(v) && v >= 0);
  const { job, last, start, cancel } = run;
  const [direction, setDirection] = useUIState(doc.id, scope === 'sequence' ? 'look-production-direction' : `look-scene-direction.${doc.look2d}.${doc.scenes[index].id}`, '');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!job) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);
  const look = doc.looks2d?.find(l => l.id === doc.look2d), scene = doc.scenes[index];

  if (!look) {
    if (scope === 'scene') return <p className="hint">{tr('Choose a visual style in Whole sequence to produce this scene in that look.')}</p>;
    return (
      <div className="shot animatic">
        <div className="shot-head"><h3>{tr('Produce the video in 2D')}</h3><span className="state">{tr('No 2D look yet')}</span></div>
        <ProduceVideo doc={doc} run={run} />
        <div className="actions"><button className="quiet" onClick={onChoose}>{tr('Or try looks on a few scenes first, in Look & style')}</button></div>
      </div>
    );
  }

  const stale = (id: string) => { const s = doc.scenes.find(x => x.id === id)!; return !!look.scenes[id] && look.scenes[id].hash !== contentHash(s); };
  const drawn = doc.scenes.filter(s => look.scenes[s.id] && !stale(s.id));
  const remaining = doc.scenes.filter(s => !look.scenes[s.id] || stale(s.id)).map(s => s.id);
  // A scene connects to the one before it once both are drawn in the look.
  const connectable = doc.scenes.flatMap((s, i) => i > 0 && look.scenes[s.id] && look.scenes[doc.scenes[i - 1].id] ? [s.id] : []);
  const unconnected = connectable.filter(id => !look.scenes[id].connected);
  const failed = new Map((job?.look === look.id ? job.failed : look.failed ?? []).map(f => [f.scene, f.error]));
  const engine = { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };
  const shown = drawnInLook(doc, look);

  const draw = async (ids: string[]) => {
    setError('');
    try { await start({ look: look.id, scenes: ids, ...framesFor(doc, look.staging, ids), ...engine, ...(direction.trim() && { direction }) }); } catch (e) { setError((e as Error).message); }
  };
  /** The rest of the video in one run: every scene left, then the cuts. */
  const produceRest = async () => {
    setError('');
    const ids = doc.scenes.map(s => s.id);
    try { await start({ look: look.id, produce: true, scenes: ids, ...framesFor(doc, look.staging, ids), ...engine, ...(direction.trim() && { direction }) }); } catch (e) { setError((e as Error).message); }
  };
  const connect = async (ids: string[]) => {
    setError('');
    try { await start({ look: look.id, scenes: ids, connect: true, frames: cutFrames(doc, look, ids), ...engine }); } catch (e) { setError((e as Error).message); }
  };
  // The timeline's open notes, and what fixing each redraws: the scenes they lie in, the cuts they span.
  const sc = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
  const notes = openNotes(doc).map(n => ({ n, ...noteWork(doc, n) }));
  const touched = { revise: [...new Set(notes.flatMap(w => w.revise.map(r => r.scene)))], cuts: [...new Set(notes.flatMap(w => w.cuts))] };
  const fixNotes = async () => {
    setError('');
    try {
      await start({ look: look.id, notes: notes.map(w => w.n.id), scenes: [...new Set([...touched.revise, ...touched.cuts])], frames: cutFrames(doc, look, touched.cuts), ...engine, ...(direction.trim() && { direction }) });
    } catch (e) { setError((e as Error).message); }
  };
  const progress = job && runLine(doc, job, false);
  const here = look.scenes[scene.id];
  const earlier = here ? earlierDrawings(here) : [];
  const back = Math.min(putBack, Math.max(0, earlier.length - 1));
  const restore = async () => {
    setError('');
    try { await look2dApi.restore(doc.id, look.id, scene.id, back); setPutBack(0); onRefresh(); } catch (e) { setError((e as Error).message); }
  };

  return (
    <div className="shot animatic">
      {scope === 'sequence' ? <>
      <div className="shot-head">
        <h3>{tr('In its look:')} {look.name}{look.library ? ` ${look.library.version}` : ''} <span className={`badge${drawn.length === doc.scenes.length ? ' solid' : ''}`}>{drawn.length} {tr('of')} {doc.scenes.length} {tr('scenes')}</span></h3>
        <span className="state">{madeBy(look)}</span>
      </div>
      <Disclosure board={doc.id} name="styled-scenes" title={tr('Scene status')} description={`${drawn.length} of ${doc.scenes.length} ready · ${remaining.length} need drawing`}>
      <div className="seq-shots" role="group" aria-label={tr('Scenes in the look')}>
        {doc.scenes.map((s, i) => {
          const state = job?.look === look.id && job.drawing.includes(s.id) ? 'rendering' : failed.has(s.id) ? 'failed' : stale(s.id) ? 'stale' : look.scenes[s.id] ? 'rendered' : '';
          const says = state === 'rendering' ? 'being drawn' : state === 'failed' ? `could not be drawn: ${failed.get(s.id)}` : state === 'stale' ? 'changed since it was drawn in the look' : look.scenes[s.id] ? `in the look${look.scenes[s.id].connected ? ', connected to the scene before' : ''}` : 'not in the look yet: plays its mock';
          return (
            <button key={s.id} type="button" className={`chip ${state}${i === index ? ' here' : ''}`} onClick={() => onSeek(i)} aria-pressed={i === index} title={`${pad2(i + 1)} ${s.title} · ${says}`}>
              <span className="n">{pad2(i + 1)}</span>{s.short}<span className="chip-status">{state === 'rendering' ? tr('Drawing') : state === 'failed' ? tr('Failed') : state === 'stale' ? tr('Needs update') : state === 'rendered' ? tr('Ready') : tr('Not drawn')}{look.scenes[s.id]?.connected ? tr(' · Connected') : ''}</span>
            </button>
          );
        })}
      </div>
      </Disclosure>
      <SequenceDirection doc={doc} look={look} />
      <Disclosure board={doc.id} name="look-sequence-production" title={tr('Sequence production')} description={tr('Finish or redraw the whole video and connect its cuts.')}>
        <label className="field-label" htmlFor="sequence-production-direction">{tr('Instructions for the whole sequence')}</label>
        <textarea id="sequence-production-direction" rows={2} value={direction} onChange={e => setDirection(e.target.value)} disabled={!!job} placeholder={tr('Optional. e.g. Keep the same paper texture and slower entrances throughout.')} />
        <EngineNote choice={choice} />
        <div className="actions">
          {!!remaining.length && <button className="go" disabled={!!job || !choice.ready} onClick={produceRest}>{tr('Produce the')} {remaining.length} {tr('scene')}{remaining.length === 1 ? '' : 's'} {tr('left, then the cuts')}</button>}
          <button className="quiet" disabled={!!job || !choice.ready} onClick={() => { if (confirm(`Draw all ${doc.scenes.length} scenes in the look again? Each costs a model call; the drawings now can be put back scene by scene.`)) draw(doc.scenes.map(s => s.id)); }}>{tr('Draw every scene again')}</button>
          {!!connectable.length && <button className="quiet" disabled={!!job || !choice.ready} onClick={() => connect(unconnected.length ? unconnected : connectable)}>{unconnected.length ? `Connect the scenes (${unconnected.length} cuts)` : tr('Connect every cut again')}</button>}
        </div>
        <p className="hint">{tr('Connecting cuts redraws scene openings so shared objects continue from the previous scene.')}</p>
      </Disclosure>
      {!!notes.length && <div className="note-fixes">
        <div className="field-label">{tr('Timeline notes')}<span>{notes.length} {tr('open · fixing redraws only what they touch:')} {touched.revise.length + touched.cuts.length} {tr('model call')}{touched.revise.length + touched.cuts.length === 1 ? '' : 's'}</span></div>
        <ul>{notes.map(({ n, revise, cuts }) => <li key={n.id}>
          <b>{tr('Note')} {n.n}</b> {n.text}
          <span className="hint"> → {[...revise.map(r => `revise ${sc(r.scene)} at ${r.from.toFixed(1)}–${r.to.toFixed(1)} s`), ...cuts.map(c => `connect ${sc(c)} to the scene before`)].join(' · ')}</span>
        </li>)}</ul>
        <div className="actions">
          <button className="go" disabled={!!job || !choice.ready} onClick={fixNotes}>{tr('Fix the')} {notes.length} {tr('note')}{notes.length === 1 ? '' : 's'} {tr('in 2D')}</button>
          <span className="hint">{tr('Each note fixed is marked addressed on the timeline, saying what was redrawn; reopen it there if it still is not right.')}</span>
        </div>
      </div>}
      <WebglTest scope="sequence" doc={doc} look={look} shown={shown} scene={scene.id} busy={!!job} />
      <Disclosure board={doc.id} name="produce-other" title={tr('Use another visual style')} description={tr('Choose a preview tile to produce the whole sequence in a different look.')} className="produce-other"><ProduceVideo doc={doc} run={run} compact /></Disclosure>
      </> : <>
      <div className="look-preview">
        <SceneLoop doc={shown} index={index} playing onClick={onWatch} />
        <div>
          <strong>{pad2(index + 1)} {scene.title}</strong>
          <p className="hint">{here ? `In the look${here.connected ? ', connected to the scene before' : ''}${stale(scene.id) ? ', but changed since it was drawn' : ''}.` : tr('Not in the look yet: it plays its mock, in the look\'s colours.')} {tr('Choose a scene in the left-hand navigator to draw it or connect it.')}</p>
          <button className="quiet" onClick={onWatch}>{tr('Watch it in the player')}</button>
          {failed.has(scene.id) && <p className="error">{failed.get(scene.id)}</p>}
        </div>
      </div>
      <DirectionView doc={doc} look={look} index={index} />
      <Disclosure board={doc.id} name="look-redraw" title={tr('Draw this scene')} description={`Only scene ${pad2(index + 1)} is changed.`} defaultOpen>
        <label className="field-label" htmlFor="look-production-direction">{tr('What should change')} <Help label={tr('styled scene direction')}>{tr('Instructions for this scene only. Each scene keeps its own draft.')}</Help></label>
        <textarea id="look-production-direction" rows={2} value={direction} onChange={e => setDirection(e.target.value)} disabled={!!job} aria-label={tr('What to ask of this scene')} placeholder={tr('Optional. e.g. Hold the formula on its paper card for longer.')} />
        <EngineNote choice={choice} />
        <button className="go" disabled={!!job || !choice.ready} onClick={() => draw([scene.id])}>{here ? `Draw scene ${pad2(index + 1)} again` : `Draw scene ${pad2(index + 1)} in the look`}</button>
      </Disclosure>
      <Disclosure board={doc.id} name="look-transitions" title={tr('Transitions & recovery')} description={tr('Connect this scene to its predecessor or restore an earlier drawing.')}>
        <p className="hint">{tr('Scene connection')} <Help label={tr('connecting cuts')}>{tr('Redraws the start of this scene so shared objects continue from the previous scene. Both scenes must be drawn first. This uses a model call.')}</Help></p>
        <div className="actions">
          {connectable.includes(scene.id) ? <button className="quiet" disabled={!!job || !choice.ready} onClick={() => connect([scene.id])}>{tr('Connect scene')} {pad2(index + 1)} {tr('to the one before')}</button> : <p className="hint">{index === 0 ? tr('The first scene has no preceding cut.') : tr('Draw this scene and the previous one to connect them.')}</p>}
        {!job && earlier.length > 1 && <select aria-label={`Earlier drawing of scene ${pad2(index + 1)}`} value={back} onChange={e => setPutBack(Number(e.target.value))}>
          {earlier.map((x, k) => <option key={k} value={k}>{k === 0 ? tr('The previous drawing') : `Drawing ${k + 1} back`}{x.at ? ` · ${when(x.at)}` : ''}</option>)}
        </select>}
        {!job && earlier.length > 0 && <button className="quiet" onClick={restore} title={tr('The drawing now is kept with the earlier ones, to put back in turn')}>
          {earlier.length > 1 ? `Put it back in scene ${pad2(index + 1)}` : `Put back scene ${pad2(index + 1)}'s previous drawing`}</button>}
        </div>
      </Disclosure>
      <WebglTest scope="scene" doc={doc} look={look} shown={shown} scene={scene.id} busy={!!job} />
      </>}
      {scope === 'sequence' && !job && last && last.look === look.id && <p className={last.ok ? 'hint' : 'error'}>{last.ok ? `${last.kind === 'connect' ? 'Connected' : 'Drew'} ${last.drawn} scene${last.drawn === 1 ? '' : 's'} in ${took(last.seconds)}${last.cost ? ` · ≈ ${usd(last.cost)} at API prices` : ''}.` : last.error}{last.failed.length ? ` ${last.failed.map(f => `SC ${pad2(doc.scenes.findIndex(s => s.id === f.scene) + 1)}: ${f.error}`).join(' ')}` : ''}</p>}
      {scope === 'sequence' && job && <div className="actions"><button className="go stop" onClick={cancel}>{tr('Stop')}</button><span className="hint" role="status">{progress} · {took((now - job.started) / 1000)}</span></div>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
