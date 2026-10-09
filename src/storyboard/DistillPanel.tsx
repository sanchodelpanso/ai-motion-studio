import { useEffect, useRef, useState } from 'react';
import { animaticSource, type AnimaticScene, type Transition } from './animatic.ts';
import type { DistillProbe, DistillRun, DistillStatus } from './distill.ts';

const POLL_MS = 15_000;
const clock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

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
function SceneCanvas({ run, code, play, at }: { run: DistillRun; code: string; play?: boolean; at?: number }) {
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
  const maxIt = Math.max(run.iters, pts.at(-1)!.iter), hi = Math.max(...pts.map(p => p.loss)), lo = Math.min(...pts.map(p => p.loss));
  const x = (i: number) => P + (i / maxIt) * (W - P - 8), y = (l: number) => 8 + (1 - (l - lo) / (hi - lo || 1)) * (H - P);
  return <svg className="distill-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Train loss from ${pts[0].loss.toFixed(2)} to ${pts.at(-1)!.loss.toFixed(2)}`}>
    <text x={2} y={14}>{hi.toFixed(2)}</text><text x={2} y={H - P + 8}>{lo.toFixed(2)}</text>
    <text x={P} y={H - 4}>0</text><text x={W - 8} y={H - 4} textAnchor="end">{maxIt} steps</text>
    {run.probes.map(p => <line key={p.iter} className="probe-mark" x1={x(p.iter)} x2={x(p.iter)} y1={8} y2={H - P + 8} />)}
    <polyline points={pts.map(p => `${x(p.iter)},${y(p.loss)}`).join(' ')} />
  </svg>;
}

function verdict(p: DistillProbe) {
  return p.errors.length ? { cls: 'failed', text: 'Fails' } : p.warnings.length ? { cls: 'warn', text: `Runs · ${p.warnings.length} warning${p.warnings.length > 1 ? 's' : ''}` } : { cls: 'completed', text: 'Runs clean' };
}

function RunCard({ run, onStop }: { run: DistillRun; onStop(): void }) {
  const [shown, setShown] = useState<number | 'claude' | null>(null);
  const last = run.losses.at(-1);
  const probe = typeof shown === 'number' ? run.probes.find(p => p.iter === shown) : undefined;
  const selected = shown === 'claude' ? run.claude : probe?.code ?? run.probes.at(-1)?.code;
  const going = run.phase === 'waiting' || run.phase === 'training';
  // run.json is last written when training started; probes included, so the estimate counts them.
  const pace = run.phase === 'training' && last ? (Date.now() - run.updated) / last.iter : 0;
  return <article className="distill-run">
    <div className="distill-head">
      <b>{run.id}</b>
      <span className={`dev-state ${run.phase === 'training' ? 'running' : run.phase === 'done' ? 'completed' : run.phase === 'failed' ? 'failed' : ''}`}>{run.phase}</span>
      {going && <button onClick={onStop}>Stop</button>}
    </div>
    <p className="hint">
      {run.model.split('/').at(-1)} · {run.epochs} epoch{run.epochs > 1 ? 's' : ''}
      {run.phase === 'waiting' && run.startsAt ? ` · starts at ${clock(run.startsAt)}` : ''}
      {last ? ` · step ${last.iter}${run.iters ? ` / ${run.iters}` : ''} · loss ${last.loss.toFixed(3)}` : ''}
      {run.phase === 'training' && pace && run.iters ? ` · about ${clock(Date.now() + pace * (run.iters - last!.iter))} to finish` : ''}
    </p>
    {run.error && <p className="error">{run.error}</p>}
    <LossChart run={run} />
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
      <details><summary>Code ({selected.length.toLocaleString()} characters)</summary><pre>{selected}</pre></details>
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
      <label>Epochs <select value={epochs} onChange={e => setEpochs(Number(e.target.value))}>{[1, 2, 3].map(n => <option key={n} value={n}>{n} (about {Math.round(n * 4.3 + n * 0.8)} h)</option>)}</select></label>
      <button className="primary" disabled={going || !start} onClick={() => post('train', { start, epochs })}>Schedule</button>
      <button disabled={going} onClick={() => post('train', { start: 'now', epochs })}>Start now</button>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {status?.runs.map(run => <RunCard key={run.id} run={run} onStop={() => post('stop', { id: run.id })} />)}
  </section>;
}
