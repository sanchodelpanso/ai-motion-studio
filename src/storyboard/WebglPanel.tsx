// Testing the experimental WebGL renderer (src/look-renderer/) on drawings made in Canvas: a look version's showcase
// applications, or a storyboard 2D look's scenes. A model rerenders them in the look-renderer DSL, and each is shown
// beside its Canvas drawing at the same moment, with the camera free to orbit. Rerendering adds a record every time:
// the Canvas drawing and the rerenders before stay as they are, and only the creator deletes one.
import { lang, tr } from '../i18n/index.ts';
import { X } from 'lucide-react';
import { andSpend } from '../agents/spend.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LookRenderer } from '../look-renderer/LookRenderer.ts';
import { MAX_WEBGL_FRAMES, sourceKey, webglApi, withAdditions, type WebglRender, type WebglSource, type WebglStatus } from '../look-renderer/renders.ts';
import type { Look, Scene } from '../look-renderer/schema.ts';
import { validateLook, validateScene } from '../look-renderer/validate.ts';
import { EngineNote, useEngine } from './engine.tsx';
import { took, usd } from './run-state.tsx';
import { blockingFrames, drawSketch } from './sketches/index.ts';
import { beatsOf, durationOf, type StoryboardDoc } from './types.ts';
import './webgl.css';

const W = 960, H = 540;
const when = (at: number) => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const round2 = (n: number) => Math.round(n * 100) / 100;

/** One WebGL context for the page, whatever shows it: a stage renders through it and copies the frame out. */
let shared: { canvas: HTMLCanvasElement; renderer: LookRenderer; loaded: string } | null = null;
function gl() {
  if (!shared) {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const renderer = new LookRenderer(canvas);
    renderer.setSize(W, H);
    shared = { canvas, renderer, loaded: '' };
  }
  return shared;
}

type Prepared = { ok: true; key: string; look: Look; scene: Scene } | { ok: false; problems: string[] };

/** A rerendered drawing checked against the renderer as it is now, which may have changed since it was written. */
function prepare(r: WebglRender, id: string): Prepared | null {
  const s = r.scenes[id];
  if (!s || !r.look) return null;
  const lines = (f: { path: string; message: string }[]) => f.map(x => `${x.path}: ${x.message}`);
  const look = validateLook(withAdditions(r.look, s.add));
  if (!look.ok) return { ok: false, problems: lines(look.findings) };
  const scene = validateScene(s.scene, look.value);
  if (!scene.ok) return { ok: false, problems: lines(scene.findings) };
  return { ok: true, key: `${r.id}/${id}`, look: look.value!, scene: scene.value! };
}

/** Canvas frames of each drawing for the model: a moment after each beat settles, and the end; at most a few. */
function framesOf(doc: StoryboardDoc, ids: string[]) {
  return Object.fromEntries(ids.flatMap(id => {
    const i = doc.scenes.findIndex(s => s.id === id);
    if (i < 0) return [];
    const s = doc.scenes[i], d = durationOf(s);
    const all = [...new Set([...beatsOf(s).map(([t]) => t + 0.6), d - 0.05].map(t => round2(Math.min(d - 0.05, Math.max(0, t)))))].sort((a, b) => a - b);
    const at = all.length <= MAX_WEBGL_FRAMES ? all : Array.from({ length: MAX_WEBGL_FRAMES }, (_, k) => all[Math.round(k * (all.length - 1) / (MAX_WEBGL_FRAMES - 1))]);
    return [[id, { at, frames: blockingFrames(doc, i, at.map(t => t / d), 640, 'image/jpeg') }]];
  }));
}

/** The Canvas drawing and its WebGL rerender at the same moment, playing together, with an inspection orbit. */
function Stage({ doc, index, prepared, empty }: { doc: StoryboardDoc; index: number; prepared: Prepared | null; empty: string }) {
  const left = useRef<HTMLCanvasElement>(null), right = useRef<HTMLCanvasElement>(null);
  const d = durationOf(doc.scenes[index]);
  const time = useRef(0);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [yaw, setYaw] = useState(0);
  const [elevation, setElevation] = useState(0);
  const [moves, setMoves] = useState(true);
  const [ready, setReady] = useState('');
  const [glError, setGlError] = useState('');

  // Loaded once per rerendered drawing, then waited on for its type's faces.
  useEffect(() => {
    setGlError('');
    if (!prepared?.ok) return;
    let live = true;
    try {
      const g = gl();
      if (g.loaded !== prepared.key) { g.renderer.load(prepared.look, prepared.scene); g.loaded = prepared.key; }
      void g.renderer.ready().then(() => { if (live) setReady(prepared.key); });
    } catch (e) { setGlError((e as Error).message); }
    return () => { live = false; };
  }, [prepared]);

  const draw = useCallback((s: number) => {
    const c = left.current?.getContext('2d');
    if (c) drawSketch(c, doc, index, s / d);
    const w = right.current?.getContext('2d');
    if (!w) return;
    if (prepared?.ok && ready === prepared.key && !glError) {
      try {
        const g = gl();
        if (g.loaded !== prepared.key) { g.renderer.load(prepared.look, prepared.scene); g.loaded = prepared.key; }
        g.renderer.render(s, { referenceCamera: !moves, ...((yaw || elevation) && { inspect: { yawDeg: yaw, elevationDeg: elevation } }) });
        w.drawImage(g.canvas, 0, 0, W, H);
        return;
      } catch (e) { setGlError((e as Error).message); }
    }
    w.fillStyle = '#0B0C0E'; w.fillRect(0, 0, W, H);
  }, [doc, index, d, prepared, ready, glError, moves, yaw, elevation]);

  useEffect(() => {
    time.current = Math.min(time.current, d);
    if (!playing) { draw(time.current); return; }
    let frame = 0, last = performance.now();
    const tick = (now: number) => {
      time.current = (time.current + (now - last) / 1000) % d;
      last = now;
      draw(time.current);
      setT(time.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, draw, d]);

  const seek = (s: number) => { setPlaying(false); time.current = s; setT(s); draw(s); };
  const says = !prepared ? empty : !prepared.ok ? 'No longer validates with the renderer as it is now' : glError ? `The renderer failed: ${glError}` : ready !== prepared.key ? 'Loading…' : '';

  return (
    <div className="webgl-stage-wrap">
      <div className="webgl-stage">
        <figure><canvas ref={left} width={W} height={H} /><figcaption>{tr('Canvas')}</figcaption></figure>
        <figure>
          <canvas ref={right} width={W} height={H} />
          {says && <div className="webgl-says">{says}</div>}
          <figcaption>{tr('WebGL')}{yaw || elevation ? ` · orbit ${yaw > 0 ? '+' : ''}${yaw}° / ${elevation > 0 ? '+' : ''}${elevation}°` : ''}</figcaption>
        </figure>
      </div>
      {prepared && !prepared.ok && <ul className="webgl-problems">{prepared.problems.slice(0, 8).map(p => <li key={p}>{p}</li>)}</ul>}
      <div className="webgl-tools">
        <button type="button" className="quiet" onClick={() => setPlaying(p => !p)}>{playing ? tr('Pause') : tr('Play')}</button>
        <label>{tr('time')} <input type="range" min={0} max={d} step={0.01} value={t} onChange={e => seek(Number(e.target.value))} /><output>{t.toFixed(2)} s</output></label>
        <label title={tr('Turn the camera around its target, on top of the scene\'s own camera')}>{tr('yaw')} <input type="range" min={-180} max={180} step={1} value={yaw} onChange={e => setYaw(Number(e.target.value))} /><output>{yaw}°</output></label>
        <label title={tr('Raise or lower the camera, on top of the scene\'s own camera')}>{tr('elevation')} <input type="range" min={-60} max={60} step={1} value={elevation} onChange={e => setElevation(Number(e.target.value))} /><output>{elevation}°</output></label>
        <label className="check" title={tr('Play the scene\'s camera tracks; off holds its reference camera')}><input type="checkbox" checked={moves} onChange={e => setMoves(e.target.checked)} /> {tr('Camera moves')}</label>
        {(yaw !== 0 || elevation !== 0) && <button type="button" className="quiet" onClick={() => { setYaw(0); setElevation(0); }}>{tr('Reset view')}</button>}
      </div>
    </div>
  );
}

export interface WebglPanelProps {
  scope?: 'sequence' | 'scene';
  source: WebglSource;
  /** The Canvas side: the drawings as a storyboard whose scenes they are. */
  doc: StoryboardDoc;
  /** Drawings drawn in Canvas: the ones that can be rerendered. */
  drawn: string[];
  /** Each drawing's Canvas code now (codeHash of style and code), to mark a rerender made from an older drawing. */
  hashes: Record<string, string>;
  /** The drawing shown, when the page decides it (a storyboard's current scene); else the panel's own pick. */
  current?: string;
  /** What a drawing is called here: "application", "scene". */
  label: string;
  /** Why no rerender can start now: another run on the same drawings. */
  blocked?: string;
}

export default function WebglPanel({ source, doc, drawn, hashes, current, label, blocked, scope }: WebglPanelProps) {
  const choice = useEngine({ tools: false });
  const key = sourceKey(source);
  const [status, setStatus] = useState<WebglStatus>({ job: null, renders: [] });
  const [picked, setPicked] = useState('');
  const [renderId, setRenderId] = useState('');
  const [recipe, setRecipe] = useState('');
  const [ask, setAsk] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());

  const load = useCallback(() => webglApi.status(source).then(setStatus).catch(e => setError((e as Error).message)), [key]);
  useEffect(() => { setStatus({ job: null, renders: [] }); setRenderId(''); setRecipe(''); void load(); }, [load]);
  const job = status.job;
  // While a rerender runs: its scenes as they are saved.
  useEffect(() => {
    if (!job) return;
    const poll = setInterval(() => { void load(); setNow(Date.now()); }, 1500);
    return () => clearInterval(poll);
  }, [job?.render, load]);

  const id = current ?? (drawn.includes(picked) ? picked : drawn[0] ?? '');
  const index = doc.scenes.findIndex(s => s.id === id);
  const title = (x: string) => doc.scenes.find(s => s.id === x)?.title ?? x;
  const renders = status.renders;
  const forThis = renders.filter(r => r.scenes[id] || r.asked.includes(id));
  const listed = scope === 'sequence' ? renders : forThis;
  const shown = forThis.find(r => r.id === renderId) ?? forThis.find(r => r.scenes[id]) ?? forThis[0];
  const scene = shown?.scenes[id];
  // Polling hands back new objects every time: checked again only when the rerendered drawing shown changes.
  const prepared = useMemo(() => shown ? prepare(shown, id) : null, [shown?.id, id, scene?.at, !!shown?.look]);
  const withRecipe = renders.filter(r => r.look && r.state !== 'running');
  const failure = shown?.failed.find(f => f.scene === id);

  const start = async (ids: string[]) => {
    setError('');
    try {
      const j = await webglApi.start({
        source, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }),
        only: ids, frames: framesOf(doc, ids), ...(recipe && { recipeFrom: recipe }), ...(ask.trim() && { ask: ask.trim() }),
      });
      setRenderId(j.render);
      setStatus(s => ({ ...s, job: j }));
      void load();
    } catch (e) { setError((e as Error).message); }
  };
  const remove = async (r: WebglRender) => {
    const n = Object.keys(r.scenes).length;
    if (!confirm(`Delete WebGL rerender #${r.n}${r.look ? ', its recipe' : ''} and its ${n} ${label}${n === 1 ? '' : 's'}? This cannot be undone.`)) return;
    setError('');
    try { await webglApi.remove(source, r.id); await load(); } catch (e) { setError((e as Error).message); }
  };
  const stop = () => webglApi.cancel(source).then(load).catch(e => setError((e as Error).message));
  const progress = job && `${job.phase === 'recipe' ? 'Writing the recipe' : `Porting ${job.done.length + job.failed.length} of ${job.todo.length}${job.drawing.length ? ` · now ${job.drawing.map(title).join(', ')}` : ''}${job.failed.length ? ` · ${job.failed.length} failed` : ''}`} · ${took((now - job.started) / 1000)}`;

  if (!drawn.length) return <p className="hint">{tr('Draw it in 2D first: the WebGL renderer is tested on Canvas drawings.')}</p>;
  return (
    <div className="webgl-panel">
      {scope !== 'sequence' && current === undefined && (
        <div className="seq-shots" role="group" aria-label={`${label}s to compare`}>
          {drawn.map(x => {
            const has = renders.some(r => r.scenes[x]);
            return <button key={x} type="button" className="chip" aria-pressed={x === id} onClick={() => setPicked(x)} title={has ? tr('Rerendered in WebGL') : tr('Not rerendered in WebGL yet')}>{title(x)}{has ? ' ◆' : ''}</button>;
          })}
        </div>
      )}
      {scope !== 'sequence' && index >= 0 && <Stage doc={doc} index={index} prepared={prepared}
        empty={!shown ? `Not rerendered with WebGL yet` : shown.state === 'running' && !failure ? tr('Porting it…') : failure ? `#${shown.n} could not port it` : `#${shown.n} has no rerender of it`} />}

      {listed.length > 0 && (
        <div className="webgl-renders" role="group" aria-label={scope === 'sequence' ? tr('Sequence rerenders') : `Rerenders of this ${label}`}>
          {listed.map(r => {
            const s = r.scenes[id], failed = r.failed.find(f => f.scene === id);
            const state = scope === 'sequence' ? `${Object.keys(r.scenes).length} scenes · ${r.state}` : s ? `${s.gaps.length} gap${s.gaps.length === 1 ? '' : 's'}` : failed ? 'failed' : r.state === 'running' ? 'porting…' : r.state;
            return (
              <span key={r.id} className={`webgl-render${r.id === shown?.id ? ' on' : ''}`}>
                <button type="button" onClick={() => setRenderId(r.id)} aria-pressed={r.id === shown?.id} disabled={scope === 'sequence'}>
                  <b>#{r.n}</b> {when(r.at)} · {r.model} · {state}{s && hashes[id] && s.hash !== hashes[id] ? tr(' · drawing changed since') : ''}
                </button>
                {scope !== 'scene' && <button type="button" className="icon-btn" aria-label={`Delete rerender #${r.n}`} title={`Delete rerender #${r.n}`} disabled={r.state === 'running' && job?.render === r.id} onClick={() => remove(r)}><X className="glyph" /></button>}
              </span>
            );
          })}
        </div>
      )}
      {scope !== 'sequence' && shown && (
        <div className="webgl-detail">
          <p className="hint">
            #{shown.n}: {shown.engine} {shown.model}{shown.effort ? ` (${shown.effort})` : ''} · {shown.recipeFrom ? `recipe from #${renders.find(r => r.id === shown.recipeFrom)?.n ?? '(deleted)'}` : tr('its own recipe')}
            {scene ? ` · ${scene.repairs ? `validated after ${scene.repairs} repair${scene.repairs === 1 ? '' : 's'}` : 'validated first time'}` : ''}
            {andSpend(shown.cost)}{shown.seconds ? ` · ${took(shown.seconds)}` : ''}
            {shown.ask ? ` · asked: “${shown.ask}”` : ''}
          </p>
          {failure && <p className="error">{tr('Could not port it:')} {failure.error}</p>}
          {!scene && !failure && shown.state !== 'running' && shown.error && <p className="error">{shown.error}</p>}
          {scene && (scene.gaps.length
            ? <details className="webgl-gaps" open><summary>{tr('What the renderer cannot draw yet (')}{scene.gaps.length})</summary><ul>{scene.gaps.map(g => <li key={g}>{g}</li>)}</ul></details>
            : <p className="hint">{tr('No gaps reported.')}</p>)}
        </div>
      )}

      <textarea rows={2} value={ask} onChange={e => setAsk(e.target.value)} disabled={!!job} aria-label={tr('What to ask of the rerender')}
        placeholder={tr('Optional. e.g. Give the boxes real depth; keep labels on the front faces.')} />
      <div className="actions">
        <label>{tr('Recipe')} <select value={withRecipe.some(r => r.id === recipe) ? recipe : ''} onChange={e => setRecipe(e.target.value)} disabled={!!job}>
          <option value="">{tr('Write a new one')}</option>
          {withRecipe.map(r => <option key={r.id} value={r.id}>{tr('Take #')}{r.n}'s ({when(r.at)})</option>)}
        </select></label>
      </div>
      <EngineNote choice={choice} />
      <div className="actions">
        {job
          ? <button className="go stop" onClick={stop}>{tr('Stop')}</button>
          : <>
            {scope !== 'sequence' && <button className="go" disabled={!choice.ready || !!blocked || !drawn.includes(id)} onClick={() => start([id])}
              title={blocked ?? (drawn.includes(id) ? undefined : `This ${label} is not drawn in Canvas yet`)}>{tr('Rerender this')} {label} {tr('with WebGL')}</button>}
            {scope !== 'scene' && (scope === 'sequence' || drawn.length > 1) && <button className="quiet" disabled={!choice.ready || !!blocked} onClick={() => start(drawn)} title={blocked}>{tr('Rerender all')} {drawn.length} {tr('with WebGL')}</button>}
          </>}
        {job ? <span className="hint" role="status">{progress}</span> : <span className="hint">{tr('A rerender is kept beside the Canvas drawing and every rerender before it; only you delete one.')}</span>}
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
