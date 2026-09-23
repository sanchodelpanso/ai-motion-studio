import { useCallback, useEffect, useRef, useState } from 'react';
import type { AgentEvent } from './agent-events.ts';
import { buildApi, waitForBuild, type BuildDone, type BuildEngine, type BuildJob, type BuildStatus, type BuildTransport } from './blender.ts';
import type { MeshFile } from './trellis.ts';

interface Props {
  /** The engine chosen in the top bar, which is the one that will drive the MCP tools. */
  engine: BuildEngine;
  model: string;
  effort?: string;
  engineReady: boolean;
  engineLabel: string;
  /** A local model that can look at the renders it asks for. */
  vision: boolean;
  numCtx?: number;
  /** A finished build, so the library can refresh and select it. */
  onBuilt(mesh: MeshFile): void;
}

const EXAMPLES = [
  'a treasure chest whose lid opens and closes',
  'a windmill with four blades that turn continuously',
  'a desk lamp that swings its arm down and lights up',
  'a walking robot with jointed legs and swinging arms',
  'a drawbridge over a stone gatehouse that lowers',
  'a rocket with three fins and a hatch that slides open',
];
const KEY = 'cs-motion.generator.blender-prompt';
const TRANSPORT_KEY = 'cs-motion.generator.blender-transport';
const seconds = (s: number) => s >= 90 ? `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s` : `${Math.round(s)}s`;

/** The tool calls worth a line in the log; a bare "text" event is the model thinking out loud. */
interface LogLine { id: number; name: string; detail: string; state: 'running' | 'ok' | 'failed'; images: number }

export default function BlenderPanel(p: Props) {
  const [status, setStatus] = useState<BuildStatus | null>(null);
  const [prompt, setPrompt] = useState(() => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } });
  const [transport, setTransport] = useState<BuildTransport>(() => { try { return localStorage.getItem(TRANSPORT_KEY) === 'live' ? 'live' : 'headless'; } catch { return 'headless'; } });
  const [job, setJob] = useState<BuildJob | null>(null);
  const [log, setLog] = useState<LogLine[]>([]);
  const [said, setSaid] = useState('');
  const [done, setDone] = useState<BuildDone | null>(null);
  const [error, setError] = useState('');
  const [, setTick] = useState(0);
  const following = useRef<AbortController | null>(null);
  const latest = useRef(p);
  latest.current = p;

  const onEvent = useCallback((e: AgentEvent) => {
    if (e.type === 'text' && e.text.trim()) setSaid(e.text.trim());
    if (e.type === 'tool') {
      const argument = typeof e.arguments.label === 'string' ? e.arguments.label
        : typeof e.arguments.code === 'string' ? `${String(e.arguments.code).trim().split('\n')[0].slice(0, 60)}…`
        : Array.isArray(e.arguments.angles) ? `${(e.arguments.angles as number[]).join('°, ')}°${e.arguments.frame !== undefined ? ` · frame ${e.arguments.frame}` : ''}`
        : '';
      setLog(lines => [...lines, { id: lines.length, name: e.name, detail: argument, state: 'running', images: 0 }]);
    }
    if (e.type === 'result') {
      setLog(lines => {
        const i = lines.findLastIndex(l => l.name === e.name && l.state === 'running');
        if (i < 0) return lines;
        const next = [...lines];
        next[i] = { ...next[i], state: e.ok ? 'ok' : 'failed', images: e.images, detail: e.ok ? next[i].detail : e.summary.slice(0, 90) };
        return next;
      });
    }
  }, []);

  const follow = useCallback(async (id: string) => {
    following.current?.abort();
    const controller = new AbortController();
    following.current = controller;
    try {
      const finished = await waitForBuild(id, { signal: controller.signal, onEvent });
      setDone(finished);
      if (finished.error) setError(finished.error);
      else if (finished.mesh) latest.current.onBuilt(finished.mesh);
      else setError('The build finished without exporting a model. Its log is above.');
    } catch (e) {
      if (!controller.signal.aborted) setError((e as Error).message);
    } finally {
      if (following.current === controller) { following.current = null; setJob(null); }
    }
  }, [onEvent]);

  useEffect(() => {
    setStatus(null);
    buildApi.status(0, transport).then(s => {
      setStatus(s);
      // A build keeps running in the dev server, so a reloaded page picks it back up.
      if (s.job && !s.last) { setJob(s.job); setLog([]); follow(s.job.id); }
    }).catch(e => setError((e as Error).message));
    return () => following.current?.abort();
  }, [follow, transport]);
  useEffect(() => { try { localStorage.setItem(TRANSPORT_KEY, transport); } catch { /* a convenience */ } }, [transport]);
  useEffect(() => { try { localStorage.setItem(KEY, prompt); } catch { /* a convenience */ } }, [prompt]);
  useEffect(() => {
    if (!job) return;
    const timer = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, [job]);

  const start = async () => {
    if (!prompt.trim() || job || !p.engineReady) return;
    setError(''); setLog([]); setSaid(''); setDone(null);
    try {
      const started = await buildApi.start({
        prompt: prompt.trim(), engine: p.engine, transport, model: p.model,
        ...(p.effort && { effort: p.effort }), vision: p.vision, ...(p.numCtx && { numCtx: p.numCtx }),
      });
      setJob(started);
      follow(started.id);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const elapsed = job ? Math.max(0, (Date.now() - job.started) / 1000) : 0;
  const ready = status?.ready ?? false;

  return (
    <section className="gen-section">
      <h2 className="gen-label">1 · Build a model in Blender</h2>
      <div className="gen-build">
        <span className="gen-label">Blender</span>
        <div className="segmented" role="radiogroup" aria-label="Which Blender">
          <button role="radio" aria-checked={transport === 'headless'} className={transport === 'headless' ? 'on' : ''} disabled={!!job}
            onClick={() => setTransport('headless')} title="This server starts Blender in the background; no window opens">Headless</button>
          <button role="radio" aria-checked={transport === 'live'} className={transport === 'live' ? 'on' : ''} disabled={!!job}
            onClick={() => setTransport('live')} title="Your own open Blender, through the community blender-mcp addon: it sees the real viewport and can pull in Poly Haven and Sketchfab assets">Your open Blender</button>
        </div>
      </div>
      {status && !ready && (
        <div className="mesh-setup">
          <strong>Blender is not ready</strong>
          {status.problems.map((problem, i) => (
            <div key={i} className="mesh-problem">
              <p>{problem.message}{problem.link && <> <a href={problem.link} target="_blank" rel="noreferrer">Downloads ↗</a></>}</p>
              {problem.fix && <code>{problem.fix}</code>}
            </div>
          ))}
          <p className="muted">{transport === 'live'
            ? 'This transport drives a Blender you have open, so it cannot be started for you.'
            : 'It runs in the background; no Blender window is opened.'}</p>
          <button className="btn compact" onClick={() => buildApi.status().then(setStatus).catch(e => setError((e as Error).message))}>Check again</button>
        </div>
      )}

      <label className="gen-label" htmlFor="blender-prompt">Describe the model and what moves</label>
      <textarea id="blender-prompt" rows={4} value={prompt} placeholder={EXAMPLES[0]}
        onChange={e => setPrompt(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); start(); } }} />
      <div className="gen-chips" aria-label="Examples">
        {EXAMPLES.map(x => <button key={x} className="chip" onClick={() => setPrompt(x)}>{x}</button>)}
      </div>

      {job ? (
        <div className="mesh-progress" role="status">
          <div className="mesh-progress-head">
            <span className="spinner" aria-hidden="true" />
            <span>{p.engineLabel} is modeling · {log.length} tool call{log.length === 1 ? '' : 's'} · {seconds(elapsed)}</span>
          </div>
          <button className="btn compact" onClick={() => buildApi.cancel().catch(e => setError((e as Error).message))}>Cancel build</button>
        </div>
      ) : (
        <div className="gen-actions">
          <button className="btn primary" disabled={!prompt.trim() || !ready || !p.engineReady} onClick={start}>Build in Blender <kbd>⌘↵</kbd></button>
        </div>
      )}

      {!!log.length && (
        <ol className="blender-log" aria-label="What the model is doing in Blender">
          {log.map(line => (
            <li key={line.id} className={line.state}>
              <span className="mono">{line.name.replace(/^blender_/, '')}</span>
              {line.detail && <span className="muted small">{line.detail}</span>}
              {!!line.images && <span className="muted small">{line.images} view{line.images === 1 ? '' : 's'}</span>}
            </li>
          ))}
        </ol>
      )}
      {said && <p className="muted small">{said}</p>}
      {error && <p className="field-error">{error}</p>}
      {done?.mesh && (
        <p className="muted small">
          Built in {seconds(done.seconds)}{done.cost ? ` · $${done.cost.toFixed(2)}` : ''}. It is in the library below
          {done.mesh.clips.length
            ? `, carrying ${done.mesh.clips.map(c => `“${c.name}” (${c.duration}s)`).join(', ')}.`
            : ', with no baked animation: it will be animated as one rigid piece.'}
        </p>
      )}
      <p className="muted small">
        {p.engineLabel} writes Python against Blender through MCP tools, looks at renders of what it built, fixes it,
        and exports a GLB. Unlike a mesh built from a picture, this model can carry its own animation: jointed limbs,
        turning wheels, opening lids. {transport === 'live'
          ? 'Your open Blender keeps whatever else is in the scene, and the model can pull in Poly Haven and Sketchfab assets.'
          : 'The build keeps going if you leave the page.'}
      </p>
    </section>
  );
}
