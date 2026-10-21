import { useEffect, useRef, useState } from 'react';
import { animaticSource, type AnimaticScene, type Transition } from './animatic.ts';
import type { DistillProbe, DistillRun, DistillStatus, EvalCompare } from './distill.ts';
import { lang } from '../i18n/index.ts';

const POLL_MS = 15_000;
const clock = (ms: number) => new Date(ms).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });

const compiled = new Map<string, AnimaticScene | null>();
function compile(style: string, code: string, transition: Transition): AnimaticScene | null {
  const { source } = animaticSource(style, code, transition);
  if (!compiled.has(source)) {
    let made: AnimaticScene | null = null;
    // Code the student model wrote, checked in a sandbox by the API before it is shown.
    try { made = new Function(source)() as AnimaticScene; } catch { /* shown as not drawing */ }
    compiled.set(source, made);
  }
  return compiled.get(source)!;
}

/** The scene drawn on a canvas: playing in a loop, or still at `at` seconds. */
function SceneCanvas({ run, code, play, at }: { run: Pick<DistillRun, 'style' | 'transition' | 'd'>; code: string; play?: boolean; at?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [broken, setBroken] = useState('');
  useEffect(() => {
    const canvas = ref.current, c = canvas?.getContext('2d');
    if (!canvas || !c) return;
    canvas.width = 1600; canvas.height = 900;
    const scene = compile(run.style, code, run.transition);
    if (!scene) return setBroken('Does not compile');
    setBroken('');
    const draw = (s: number) => { try { scene.frame(c, s, run.d); return true; } catch (e) { setBroken(String((e as Error).message ?? e).slice(0, 120)); return false; } };
    if (!play) { draw(at ?? run.d * 0.6); return; }
    let frame = 0;
    const t0 = performance.now();
    const loop = () => { if (draw(((performance.now() - t0) / 1000) % run.d)) frame = requestAnimationFrame(loop); };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [run.style, run.transition, run.d, code, play, at]);
  return <div className="distill-canvas"><canvas ref={ref} />{broken && <span className="distill-broken">{broken}</span>}</div>;
}

function LossChart({ run }: { run: DistillRun }) {
  const pts = run.losses;
  if (pts.length < 2) return <p className="hint">The loss appears after the first {pts.length ? 'two reports' : 'report'} (every 10 steps).</p>;
  const W = 600, H = 140, P = 28;
  const all = [...pts, ...run.valLosses];
  const maxIt = Math.max(run.iters, pts.at(-1)!.iter), hi = Math.max(...all.map(p => p.loss)), lo = Math.min(...all.map(p => p.loss));
  const x = (i: number) => P + (i / maxIt) * (W - P - 8), y = (l: number) => 8 + (1 - (l - lo) / (hi - lo || 1)) * (H - P);
  return <svg className="distill-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Train loss from ${pts[0].loss.toFixed(2)} to ${pts.at(-1)!.loss.toFixed(2)}`}>
    <text x={2} y={14}>{hi.toFixed(2)}</text><text x={2} y={H - P + 8}>{lo.toFixed(2)}</text>
    <text x={P} y={H - 4}>0</text><text x={W - 8} y={H - 4} textAnchor="end">{maxIt} steps</text>
    {run.probes.map(p => <line key={p.iter} className="probe-mark" x1={x(p.iter)} x2={x(p.iter)} y1={8} y2={H - P + 8} />)}
    <polyline points={pts.map(p => `${x(p.iter)},${y(p.loss)}`).join(' ')} />
    {run.valLosses.length > 1 && <polyline className="val" points={run.valLosses.map(p => `${x(p.iter)},${y(p.loss)}`).join(' ')} />}
    {run.valLosses.map(p => <circle key={p.iter} className="val" cx={x(p.iter)} cy={y(p.loss)} r={3}><title>{`Step ${p.iter}: validation loss ${p.loss.toFixed(3)}`}</title></circle>)}
  </svg>;
}

function verdict(p: Pick<DistillProbe, 'errors' | 'warnings'>) {
  return p.errors.length ? { cls: 'failed', text: 'Fails' } : p.warnings.length ? { cls: 'warn', text: `Runs · ${p.warnings.length} warning${p.warnings.length > 1 ? 's' : ''}` } : { cls: 'completed', text: 'Runs clean' };
}

function RunCard({ run, start, epochs, onStop, onPause, onContinue }: { run: DistillRun; start: string; epochs: number; onStop(): void; onPause(): void; onContinue(at: string): void }) {
  const [shown, setShown] = useState<number | 'claude' | null>(null);
  const last = run.losses.at(-1);
  const probe = typeof shown === 'number' ? run.probes.find(p => p.iter === shown) : undefined;
  const selected = shown === 'claude' ? run.claude : probe?.code ?? run.probes.at(-1)?.code;
  const going = run.phase === 'waiting' || run.phase === 'training';
  // To the length chosen above: a finished run continues too, when that is longer than it ran.
  const target = run.epochs ? epochs * Math.round(run.iters / run.epochs) : run.iters;
  const resumable = !going && run.saved > 0 && run.saved < target;
  const to = epochs === run.epochs ? '' : ` to ${epochs} epochs`;
  // run.json is last written when training started; probes included, so the estimate counts them.
  const pace = run.phase === 'training' && last && last.iter > run.from ? (Date.now() - run.updated) / (last.iter - run.from) : 0;
  return <article className="distill-run">
    <div className="distill-head">
      <b>{run.id}</b>
      <span className={`dev-state ${run.phase === 'training' ? 'running' : run.phase === 'done' ? 'completed' : run.phase === 'failed' ? 'failed' : ''}`}>{run.phase}</span>
      {run.phase === 'training' && <button disabled={run.pausing} onClick={onPause} title="Stops right after the next save (every 25 steps), so no step is lost">{run.pausing ? `Pausing at step ${run.saved + 25}…` : 'Pause at next save'}</button>}
      {going && <button onClick={onStop} title={run.phase === 'training' ? `Steps after ${run.saved} are lost` : undefined}>Stop now</button>}
      {resumable && <><button className="primary" onClick={() => onContinue('now')} title={`From step ${run.saved} to step ${target}`}>Continue now{to}</button>
        <button onClick={() => onContinue(start)} disabled={!start}>Continue at {start}{to}</button></>}
    </div>
    <p className="hint">
      {run.model.split('/').at(-1)} · {run.epochs} epoch{run.epochs > 1 ? 's' : ''}
      {run.phase === 'waiting' && run.startsAt ? ` · starts at ${clock(run.startsAt)}` : ''}
      {last ? ` · step ${last.iter}${run.iters ? ` / ${run.iters}` : ''} · loss ${last.loss.toFixed(3)}` : ''}
      {run.phase === 'training' && pace && run.iters ? ` · about ${clock(Date.now() + pace * (run.iters - last!.iter))} to finish` : ''}
      {run.saved ? ` · saved at step ${run.saved}` : ''}
    </p>
    {run.error && <p className="error">{run.error}</p>}
    <LossChart run={run} />
    {run.valLosses.length > 0 && <p className="hint"><span className="distill-key train" /> training loss <span className="distill-key val" /> validation loss, on looks it never trains on ({run.valLosses.at(-1)!.loss.toFixed(3)} at step {run.valLosses.at(-1)!.iter}): when it turns up while training keeps falling, more steps are memorising.</p>}
    <h3>Probe: {run.sceneTitle} <span className="hint">— the same held-out scene every 30 minutes; marks on the loss chart</span></h3>
    <div className="distill-probes">
      {run.probes.map(p => { const v = verdict(p); return <button key={p.iter} className={`distill-probe ${shown === p.iter || (shown === null && p === run.probes.at(-1)) ? 'selected' : ''}`} onClick={() => setShown(p.iter)}>
        {p.code ? <SceneCanvas run={run} code={p.code} /> : <div className="distill-canvas empty">No code</div>}
        <strong>{p.iter === 0 ? 'Before training' : `Step ${p.iter}`}</strong>
        <small className={`dev-state ${v.cls}`}>{v.text}</small>
        <small>{clock(p.at)} · {p.tokens} tokens · {p.seconds} s</small>
      </button>; })}
      <button className={`distill-probe ${shown === 'claude' ? 'selected' : ''}`} onClick={() => setShown('claude')}>
        <SceneCanvas run={run} code={run.claude} /><strong>Claude (target)</strong><small>What it is learning to write</small>
      </button>
      {!run.probes.length && <p className="hint">The first probe is drawn before the first step{run.phase === 'waiting' ? ', once training starts' : ''}.</p>}
    </div>
    {selected && <div className="distill-player">
      <SceneCanvas run={run} code={selected} play />
      {probe && (probe.errors.length + probe.warnings.length > 0) && <ul className="distill-issues">
        {probe.errors.map(e => <li key={e} className="error">{e}</li>)}
        {probe.warnings.map(w => <li key={w}>{w}</li>)}
      </ul>}
      <details><summary>Code ({selected.length.toLocaleString(lang)} characters)</summary><pre>{selected}</pre></details>
    </div>}
  </article>;
}

export function DistillPanel() {
  const [status, setStatus] = useState<DistillStatus | null>(null);
  const [error, setError] = useState('');
  const [start, setStart] = useState('01:00');
  const [epochs, setEpochs] = useState(2);
  const load = () => fetch('/api/dev/distill').then(r => r.json() as Promise<DistillStatus>).then(s => { setStatus(s); setError(''); }, e => setError((e as Error).message));
  useEffect(() => { void load(); const t = setInterval(load, POLL_MS); return () => clearInterval(t); }, []);
  const post = async (what: string, body: unknown) => {
    const r = await fetch(`/api/dev/distill/${what}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) setError(((await r.json()) as { error: string }).error);
    void load();
  };
  const going = status?.runs.some(r => r.phase === 'waiting' || r.phase === 'training');
  return <section className="distill" aria-label="Distillation training">
    <div className="sec-head"><h2 className="sec">Distillation training</h2></div>
    <p className="hint">Trains the local student on {status?.exports.at(-1) ?? 'the newest export'} with all of the GPU: the MLX server is stopped when it starts. The model draws one held-out scene every 30 minutes, so you can watch it learn.</p>
    <div className="distill-controls">
      <label>Start at <input type="time" value={start} onChange={e => setStart(e.target.value)} /></label>
      <label>Epochs <select value={epochs} onChange={e => setEpochs(Number(e.target.value))}>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} (about {Math.round(n * 4.3 + n * 0.8)} h)</option>)}</select></label>
      <button className="primary" disabled={going || !start} onClick={() => post('train', { start, epochs })}>Schedule</button>
      <button disabled={going} onClick={() => post('train', { start: 'now', epochs })}>Start now</button>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {status?.runs.map(run => <RunCard key={run.id} run={run} start={start} epochs={epochs}
      onStop={() => post('stop', { id: run.id })} onPause={() => post('stop', { id: run.id, pause: true })}
      onContinue={at => post('continue', { id: run.id, start: at, epochs })} />)}
  </section>;
}

/** Held-out scenes as each evaluated model drew them, beside Claude's: a still each, one played large on a click. */
export function EvalComparePanel() {
  const [loaded, setData] = useState<EvalCompare | null>(null);
  const [shown, setShown] = useState<{ scene: string; model: string } | null>(null);
  // The columns shown: chosen by hand, or (until then) the workflow runs when there are any.
  const [picked, setPicked] = useState<string[] | null>(null);
  useEffect(() => {
    const load = () => fetch('/api/dev/distill/evals').then(r => r.json() as Promise<EvalCompare>).then(setData, () => undefined);
    void load(); const t = setInterval(load, POLL_MS); return () => clearInterval(t);
  }, []);
  if (!loaded?.scenes.length) return null;
  let data = loaded;
  const workflows = data.models.filter(m => m.label.startsWith('wf-')).map(m => m.label);
  const on = picked ?? (workflows.length ? workflows : data.models.map(m => m.label));
  const all = data.models;
  data = { ...data, models: all.filter(m => on.includes(m.label)), scenes: data.scenes.filter(s => all.some(m => on.includes(m.label) && m.results[s.id])) };
  const scene = data.scenes.find(s => s.id === shown?.scene), result = data.models.find(m => m.label === shown?.model)?.results[shown?.scene ?? ''];
  const code = shown?.model === 'claude' ? scene?.claude : result?.code;
  return <section className="distill" aria-label="Model comparison">
    <div className="sec-head"><h2 className="sec">Model comparison</h2></div>
    <p className="hint">The same held-out scenes, each from the same prompt Claude had. A still at 60% of the scene; click one to play it and read its code. "Runs" is the app's own check of a scene.</p>
    <div className="eval-pick">{all.map(m => <label key={m.label}><input type="checkbox" checked={on.includes(m.label)}
      onChange={e => setPicked(e.target.checked ? [...on, m.label] : on.filter(l => l !== m.label))} /> {m.label}</label>)}</div>
    <div className="eval-grid" style={{ gridTemplateColumns: `140px repeat(${data.models.length + 1}, minmax(150px, 1fr))` }}>
      <span /><b>Claude</b>{data.models.map(m => { const all = Object.values(m.results); return <b key={m.label} title={m.label}>{m.model.replace(/[:-]cloud$/, '')} <small>{all.filter(r => r.ok).length}/{all.length} run</small></b>; })}
      {data.scenes.map(s => [
        <span key={s.id} className="eval-scene"><strong>{s.title}</strong><small>{s.look}</small></span>,
        <button key={`${s.id}:claude`} className={`distill-probe ${shown?.scene === s.id && shown.model === 'claude' ? 'selected' : ''}`} onClick={() => setShown({ scene: s.id, model: 'claude' })}>
          <SceneCanvas run={s} code={s.claude} /><small>{s.claude.length.toLocaleString(lang)} chars</small>
        </button>,
        ...data.models.map(m => { const r = m.results[s.id]; return r
          ? <button key={`${s.id}:${m.label}`} className={`distill-probe ${shown?.scene === s.id && shown.model === m.label ? 'selected' : ''}`} onClick={() => setShown({ scene: s.id, model: m.label })}>
            {r.code ? <SceneCanvas run={s} code={r.code} /> : <div className="distill-canvas empty">No code</div>}
            <small className={`dev-state ${verdict(r).cls}`}>{verdict(r).text}</small>
            <small>{r.code.length.toLocaleString(lang)} chars · {Math.round(r.seconds)} s{r.rounds ? ` · ${r.rounds} repair${r.rounds > 1 ? 's' : ''}` : ''}</small>
          </button>
          : <span key={`${s.id}:${m.label}`} className="distill-canvas empty">Not drawn yet</span>; }),
      ])}
    </div>
    {scene && code && <div className="distill-player">
      <h3>{scene.title} — {shown!.model === 'claude' ? 'Claude' : data.models.find(m => m.label === shown!.model)?.model}</h3>
      <SceneCanvas run={scene} code={code} play />
      {result && shown!.model !== 'claude' && (result.errors.length + result.warnings.length > 0) && <ul className="distill-issues">
        {result.errors.map(e => <li key={e} className="error">{e}</li>)}{result.warnings.map(w => <li key={w}>{w}</li>)}
      </ul>}
      <details><summary>Code ({code.length.toLocaleString(lang)} characters)</summary><pre>{code}</pre></details>
    </div>}
  </section>;
}
