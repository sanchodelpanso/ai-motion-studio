// The video in a look, in 2D: trying looks on its own scenes, and producing it in the one chosen. A try is drawn
// the way the look library draws its showcase (a style written in the look, then scenes redrawn in it from the
// mock, keeping its blocking), so looks can be compared side by side on what this video shows. The look chosen
// is then drawn scene by scene, or every scene at once, and its scenes connected so the cuts read as one video.
// The mock stays as it is: it is the blocking of every look tried, and of the 3D.
import { useEffect, useRef, useState } from 'react';
import { currentVersion, libraryApi, type LibraryLookSummary } from '../looks/library.ts';
import { look2dApi, MAX_LOOK2D_FRAMES, type Look2DRequest, type Look2DStatus } from './api.ts';
import { EnginePicker, store, useEngine } from './engine.tsx';
import { contentHash } from './mock-plan.ts';
import { took, usd } from './run-state.tsx';
import { FRAME_H, FRAME_W, SKETCH_FONTS, blockingFrames, drawSketch, drawnInLook } from './sketches/index.ts';
import { defaultMoments, durationOf, keyMoments, pad2, type Look2D, type Staging, type StoryboardDoc } from './types.ts';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenesKey = (board: string) => `cs-motion.storyboard.look2d-scenes.${board}`;
const STAGING_KEY = 'cs-motion.storyboard.look2d-staging';

/** What a look's style says it depicts the video's things as: its "// Depicts:" lines. */
const depictionsOf = (style: string) => [...style.matchAll(/^\s*\/\/\s*Depicts:\s*(.+)$/gim)].map(m => m[1].trim()).slice(0, 8);
/** A preview's frames a second: enough to read the motion of a few at once. */
const FPS = 20;

/** The look run on `board` (one at a time), followed until it ends; checked again whenever the board changes. */
export function useLook2D(board: string, changed: unknown) {
  const [status, setStatus] = useState<Look2DStatus>({ job: null, last: null });
  const [following, setFollowing] = useState(0);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        for (;;) {
          const s = await look2dApi.status(board);
          if (!alive) return;
          setStatus(s);
          if (!s.job) return;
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
  useEffect(() => { libraryApi.list().then(list => { setLibrary(list); setSource(s => s || (list[0] ? `lib:${list[0].id}` : s)); }).catch(() => undefined); }, []);
  useEffect(() => { store.set(scenesKey(doc.id), scenes); }, [scenes]);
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
  const tryIt = () => go({ scenes, staging, frames: mockFrames(doc, scenes), ...(pick && { source: { library: { look: pick.id, version: pick.version } } }), ...(direction.trim() && { direction }) });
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
      await look2dApi.use(doc.id, l.id);
      onRefresh();
    } catch (e) { setError((e as Error).message); }
  };
  const remove = async (l: Look2D) => {
    if (!confirm(`Delete the 2D try in "${l.name}"${doc.look2d === l.id ? ', the look the 2D is produced in,' : ''} with its ${Object.keys(l.scenes).length} drawn scenes?`)) return;
    setError('');
    try { await look2dApi.remove(doc.id, l.id); onRefresh(); } catch (e) { setError((e as Error).message); }
  };
  const progress = job && (job.phase === 'style' ? `Writing the style in ${job.name}…` : `${job.kind === 'connect' ? 'Connecting' : 'Drawing'} in ${job.name} · ${job.done.length} of ${job.scenes.length}${job.drawing.length ? ` · now ${job.drawing.map(id => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`).join(', ')}` : ''}${job.failed.length ? ` · ${job.failed.length} failed` : ''}`);

  return (
    <div className="looks2d">
      <div className="field-label">Try looks in 2D<span>On this video's own scenes, the way the look library shows a look</span></div>
      <p className="hint">A look's style is written for this video, then the scenes you pick are redrawn in it from the mock, keeping its blocking. Try several and compare them here; the one you choose is the look the 2D is produced in (2D animatic tab). The mock itself is not changed.</p>
      <div className="looks2d-form">
        <label className="vfield"><span className="field-label">Look</span>
          <select value={source} onChange={e => setSource(e.target.value)} disabled={!!job}>
            {own && <option value="own">This storyboard's art direction</option>}
            {library.map(l => <option key={l.id} value={`lib:${l.id}`}>{l.name} {l.version}{l.drawn ? ' · drawn in 2D' : ''}</option>)}
            {!own && !library.length && <option value="">No look yet: write an art direction or add one to the library</option>}
          </select>
        </label>
        <div className="vfield">
          <span className="field-label">On these scenes<span>{scenes.length} picked · a scene costs a model call</span></span>
          <div className="seq-shots" role="group" aria-label="Scenes to try the look on">
            {doc.scenes.map((s, i) => <button key={s.id} type="button" className={`chip${i === index ? ' here' : ''}`} aria-pressed={scenes.includes(s.id)} disabled={!!job}
              onClick={() => setScenes(all => all.includes(s.id) ? all.filter(x => x !== s.id) : [...all, s.id])}><span className="n">{pad2(i + 1)}</span>{s.short}</button>)}
          </div>
        </div>
      </div>
      <div className="vfield">
        <span className="field-label">Staging<span>{staging === 'free' ? 'The mock says what each scene shows; the look decides how: its own depictions, camera and composition' : 'The mock\'s own layout, redrawn in the look'}</span></span>
        <div className="seg-btns" role="radiogroup" aria-label="Staging">
          <button type="button" role="radio" aria-checked={staging === 'free'} disabled={!!job} onClick={() => setStaging('free')}>Staged anew in the look</button>
          <button type="button" role="radio" aria-checked={staging === 'keep'} disabled={!!job} onClick={() => setStaging('keep')}>The mock's layout</button>
        </div>
      </div>
      <textarea rows={2} value={direction} onChange={e => setDirection(e.target.value)} disabled={!!job} aria-label="What to ask of the look"
        placeholder="Optional. e.g. Keep the cells as paper tiles; the pointer is a hand-drawn arrow." />
      <EnginePicker choice={choice} disabled={!!job} />
      <div className="actions">
        {job
          ? <button className="go stop" onClick={cancel}>Stop</button>
          : <button className="go" disabled={!choice.ready || !scenes.length || !source} onClick={tryIt}>Try it in 2D</button>}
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
                  {chosen && <span className="badge solid">Produced in this look</span>}
                  <span className="badge">{l.staging === 'free' ? 'Staged anew' : 'Mock layout'}</span>
                  <span className="hint">{drawn.length} of {doc.scenes.length} scenes · {madeBy(l)}</span>
                </div>
                {!!depictionsOf(l.style).length && <p className="hint look2d-depicts">Depicts {depictionsOf(l.style).join(' · ')}</p>}
                <div className="look2d-scenes">
                  {drawn.length
                    ? drawn.map(i => <SceneLoop key={i} doc={shown} index={i} playing={hovered === l.id} onClick={() => onSeek(i)} />)
                    : <span className="hint">{job?.look === l.id ? 'Being drawn…' : 'No scene drawn yet.'}</span>}
                </div>
                {!!l.failed?.length && <p className="hint">{l.failed.map(f => `SC ${pad2(doc.scenes.findIndex(s => s.id === f.scene) + 1)}: ${f.error}`).join(' · ')}</p>}
                <div className="actions">
                  {chosen
                    ? <button className="quiet" disabled={!!job} onClick={() => look2dApi.use(doc.id, null).then(onRefresh, e => setError((e as Error).message))}>Stop producing in it</button>
                    : <button className="go" disabled={!!job || !l.style} onClick={() => use(l)}>Produce the 2D in this look</button>}
                  {!l.scenes[scene.id] && <button className="quiet" disabled={!!job || !choice.ready || !l.style} onClick={() => go({ look: l.id, scenes: [scene.id], frames: mockFrames(doc, [scene.id]) })}>Draw scene {pad2(index + 1)} too</button>}
                  <button className="quiet" disabled={job?.look === l.id} onClick={() => remove(l)}>Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {!!tries.length && <p className="hint">Hover over a look to play its scenes; click one to see it in the player.</p>}
    </div>
  );
}

interface ProductionProps {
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

/** The 2D animatic tab: the video drawn in the look chosen, scene by scene or whole, and its scenes connected. */
export function LookProduction({ doc, index, run, onRefresh, onSeek, onWatch, onChoose }: ProductionProps) {
  const choice = useEngine({ tools: false });
  const { job, last, start, cancel } = run;
  const [direction, setDirection] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!job) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);
  const look = doc.looks2d?.find(l => l.id === doc.look2d), scene = doc.scenes[index];

  if (!look) {
    return (
      <div className="shot animatic">
        <div className="shot-head"><h3>In its look</h3><span className="state">No 2D look chosen</span></div>
        <p className="hint">The 2D is produced in a look you choose after trying some on this video's scenes. Try looks in 2D in Look &amp; style, then choose one to produce in: it is drawn here scene by scene, or every scene at once, from the mock.</p>
        <div className="actions"><button className="go" onClick={onChoose}>Try looks in Look &amp; style</button></div>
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
    try { await start({ look: look.id, scenes: ids, frames: mockFrames(doc, ids), ...engine, ...(direction.trim() && { direction }) }); } catch (e) { setError((e as Error).message); }
  };
  /** Each scene to connect, seen at the cut: the last frame of the scene before, and its own first moment. */
  const connect = async (ids: string[]) => {
    setError('');
    const frames = Object.fromEntries(ids.map(id => {
      const i = doc.scenes.findIndex(s => s.id === id), d = durationOf(doc.scenes[i]), into = Math.min(0.6, d / 2) / d;
      return [id, { at: [0, Math.round(into * d * 100) / 100], frames: [...blockingFrames(shown, i - 1, [0.995], 640, 'image/jpeg'), ...blockingFrames(shown, i, [into], 640, 'image/jpeg')] }];
    }));
    try { await start({ look: look.id, scenes: ids, connect: true, frames, ...engine }); } catch (e) { setError((e as Error).message); }
  };
  const restore = async () => {
    setError('');
    try { await look2dApi.restore(doc.id, look.id, scene.id); onRefresh(); } catch (e) { setError((e as Error).message); }
  };
  const progress = job && (job.phase === 'style' ? `Writing the style in ${job.name}…` : `${job.kind === 'connect' ? 'Connecting' : 'Drawing'} · ${job.done.length} of ${job.scenes.length}${job.drawing.length ? ` · now ${job.drawing.map(id => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`).join(', ')}` : ''}${job.failed.length ? ` · ${job.failed.length} failed` : ''}`);
  const here = look.scenes[scene.id];

  return (
    <div className="shot animatic">
      <div className="shot-head">
        <h3>In its look: {look.name}{look.library ? ` ${look.library.version}` : ''} <span className={`badge${drawn.length === doc.scenes.length ? ' solid' : ''}`}>{drawn.length} of {doc.scenes.length} scenes</span></h3>
        <span className="state">{madeBy(look)}</span>
      </div>
      <div className="seq-shots" role="group" aria-label="Scenes in the look">
        {doc.scenes.map((s, i) => {
          const state = job?.look === look.id && job.drawing.includes(s.id) ? 'rendering' : failed.has(s.id) ? 'failed' : stale(s.id) ? 'stale' : look.scenes[s.id] ? 'rendered' : '';
          const says = state === 'rendering' ? 'being drawn' : state === 'failed' ? `could not be drawn: ${failed.get(s.id)}` : state === 'stale' ? 'changed since it was drawn in the look' : look.scenes[s.id] ? `in the look${look.scenes[s.id].connected ? ', connected to the scene before' : ''}` : 'not in the look yet: plays its mock';
          return (
            <button key={s.id} type="button" className={`chip ${state}${i === index ? ' here' : ''}`} onClick={() => onSeek(i)} title={`${pad2(i + 1)} ${s.title} · ${says}`}>
              <span className="n">{pad2(i + 1)}</span>{s.short}{look.scenes[s.id]?.connected ? ' ↔' : ''}
            </button>
          );
        })}
      </div>
      <div className="look-preview">
        <SceneLoop doc={shown} index={index} playing onClick={onWatch} />
        <div>
          <strong>{pad2(index + 1)} {scene.title}</strong>
          <p className="hint">{here ? `In the look${here.connected ? ', connected to the scene before' : ''}${stale(scene.id) ? ', but changed since it was drawn' : ''}.` : 'Not in the look yet: it plays its mock, in the look\'s colours.'} Pick a scene above to draw it or connect it.</p>
          <button className="quiet" onClick={onWatch}>Watch it in the player</button>
        </div>
      </div>
      <textarea rows={2} value={direction} onChange={e => setDirection(e.target.value)} disabled={!!job} aria-label="What to ask of the scenes drawn now"
        placeholder="Optional. e.g. Slower entrances; the formula sits on a paper card." />
      <EnginePicker choice={choice} disabled={!!job} />
      <div className="actions">
        {job
          ? <button className="go stop" onClick={cancel}>Stop</button>
          : <>
            <button className="go" disabled={!choice.ready} onClick={() => draw([scene.id])}>{here ? `Draw scene ${pad2(index + 1)} again` : `Draw scene ${pad2(index + 1)} in the look`}</button>
            {!!remaining.length && <button className="quiet" disabled={!choice.ready} onClick={() => draw(remaining)}>Draw the {remaining.length} scene{remaining.length === 1 ? '' : 's'} left</button>}
            {!remaining.length && <button className="quiet" disabled={!choice.ready} onClick={() => { if (confirm(`Draw all ${doc.scenes.length} scenes in the look again? Each costs a model call; the drawings now can be put back scene by scene.`)) draw(doc.scenes.map(s => s.id)); }}>Draw every scene again</button>}
          </>}
        {job && <span className="hint" role="status">{progress} · {took((now - job.started) / 1000)}</span>}
      </div>
      <div className="actions">
        {!job && !!connectable.length && <button className="quiet" disabled={!choice.ready} onClick={() => connect(unconnected.length ? unconnected : connectable)}>
          {unconnected.length ? `Connect the scenes (${unconnected.length} cut${unconnected.length === 1 ? '' : 's'})` : 'Connect every cut again'}</button>}
        {!job && connectable.includes(scene.id) && <button className="quiet" disabled={!choice.ready} onClick={() => connect([scene.id])}>Connect scene {pad2(index + 1)} to the one before</button>}
        {!job && here?.previous && <button className="quiet" onClick={restore}>Put back scene {pad2(index + 1)}'s previous drawing</button>}
        <span className="hint">Connecting redraws each scene's opening to carry on from the one before it: what both show stays where it was.</span>
      </div>
      {!job && last && last.look === look.id && <p className={last.ok ? 'hint' : 'error'}>{last.ok ? `${last.kind === 'connect' ? 'Connected' : 'Drew'} ${last.drawn} scene${last.drawn === 1 ? '' : 's'} in ${took(last.seconds)}${last.cost ? ` · ≈ ${usd(last.cost)} at API prices` : ''}.` : last.error}{last.failed.length ? ` ${last.failed.map(f => `SC ${pad2(doc.scenes.findIndex(s => s.id === f.scene) + 1)}: ${f.error}`).join(' ')}` : ''}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
