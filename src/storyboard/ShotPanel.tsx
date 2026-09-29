import { useCallback, useEffect, useRef, useState } from 'react';
import type { Compiled } from '../engine/index.ts';
import type { AgentEvent } from '../generator/agent-events.ts';
import { CLAUDE_EFFORTS, CLAUDE_MODELS, ClaudeCliClient, cliAtLeast } from '../generator/claude.ts';
import { CODEX_DEFAULT_MODEL, CODEX_EFFORTS, CODEX_MODELS, CodexCliClient, codexModelsOf, type CodexModel } from '../generator/codex.ts';
import { OllamaClient, pickDefaultModel, type OllamaModel } from '../generator/ollama.ts';
import { BLOCKING_AT, shotApi, type ShotDone, type ShotEngine, type ShotJob } from './api.ts';
import RefStrip from './RefStrip.tsx';
import { blockingFrames } from './sketches/index.ts';
import { durationOf, pad2, shotName, type StoryboardDoc, type StoryboardPatch } from './types.ts';

interface Connection { state: 'checking' | 'ok' | 'down'; version?: string; error?: string }
interface Line { id: number; name: string; detail: string; state: 'running' | 'ok' | 'failed' }

const KEYS = {
  engine: 'cs-motion.storyboard.engine',
  claudeModel: 'cs-motion.storyboard.claude-model',
  claudeEffort: 'cs-motion.storyboard.claude-effort',
  codexModel: 'cs-motion.storyboard.codex-model',
  codexEffort: 'cs-motion.storyboard.codex-effort',
  ollamaModel: 'cs-motion.storyboard.ollama-model',
};
const directionKey = (board: string, scene: string) => `cs-motion.storyboard.direction.${board}.${scene}`;
const store = {
  get<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } },
  set(key: string, value: unknown) { try { if (value === '') localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* a convenience */ } },
};
const ENGINE_LABEL: Record<ShotEngine, string> = { claude: 'Claude', codex: 'Codex', ollama: 'Ollama' };
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const usd = (n: number) => n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`;
const kilo = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
const took = (s: number) => s >= 90 ? `${Math.floor(s / 60)}m ${pad2(Math.round(s % 60))}s` : `${Math.round(s)}s`;

/** Fold an agent event into the log: one line per tool call, marked when its result comes back. */
function fold(lines: Line[], e: AgentEvent): Line[] {
  if (e.type === 'tool') {
    const a = e.arguments;
    const detail = Array.isArray(a.changes) ? `${a.changes.length} change${a.changes.length === 1 ? '' : 's'}` : typeof a.name === 'string' ? a.name : Array.isArray(a.times) ? `at ${(a.times as number[]).join(', ')} s` : typeof a.layout === 'string' ? a.layout : '';
    return [...lines, { id: lines.length, name: e.name, detail, state: 'running' }];
  }
  if (e.type === 'result') {
    const i = lines.findLastIndex(l => l.name === e.name && l.state === 'running');
    if (i < 0) return lines;
    // A refused call says why in its detail ("- objects[25] (spot).intensity: must be ≤ 400"), not its headline.
    const errors = e.detail.split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2));
    const why = errors.length ? `${errors[0]}${errors.length > 1 ? ` (+${errors.length - 1} more)` : ''}` : e.summary;
    const next = [...lines];
    next[i] = { ...next[i], state: e.ok ? 'ok' : 'failed', detail: e.ok ? next[i].detail : why.slice(0, 160) };
    return next;
  }
  return lines;
}

interface Props {
  doc: StoryboardDoc;
  index: number;
  /** The shot's scene, compiled, when it has been built. */
  compiled: Compiled | null;
  onPatch(patch: StoryboardPatch): Promise<void>;
  /** Reload the storyboard and the shot after a run. */
  onRefresh(): void;
  onSeek(index: number): void;
}

export default function ShotPanel({ doc, index, compiled, onPatch, onRefresh, onSeek }: Props) {
  const scene = doc.scenes[index], name = shotName(doc, index), shot = scene.shot ?? {};
  const [engine, setEngine] = useState<ShotEngine>(() => store.get(KEYS.engine, 'claude'));
  const [claudeModel, setClaudeModel] = useState(() => store.get(KEYS.claudeModel, 'opus'));
  const [claudeEffort, setClaudeEffort] = useState(() => store.get(KEYS.claudeEffort, 'medium'));
  const [codexModel, setCodexModel] = useState(() => store.get(KEYS.codexModel, CODEX_DEFAULT_MODEL));
  const [codexEffort, setCodexEffort] = useState(() => store.get(KEYS.codexEffort, 'medium'));
  // What this Codex sign-in can use, as its CLI lists them; a model it lacks fails the run.
  const [codexModels, setCodexModels] = useState<readonly CodexModel[]>(CODEX_MODELS);
  const [ollamaModel, setOllamaModel] = useState(() => store.get(KEYS.ollamaModel, ''));
  const [ollamaModels, setOllamaModels] = useState<OllamaModel[]>([]);
  const [conn, setConn] = useState<Record<ShotEngine, Connection>>({ claude: { state: 'checking' }, codex: { state: 'checking' }, ollama: { state: 'checking' } });
  const [direction, setDirection] = useState('');
  const [fresh, setFresh] = useState(false);
  const [job, setJob] = useState<ShotJob | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [said, setSaid] = useState('');
  const [last, setLast] = useState<ShotDone | null>(null);
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  /** When the agent last did something visible: a model can think or write for minutes between tool calls. */
  const [quietSince, setQuietSince] = useState(0);
  const [activity, setActivity] = useState<ShotJob['activity'] | null>(null);
  const following = useRef<string | null>(null);

  useEffect(() => { store.set(KEYS.engine, engine); }, [engine]);
  useEffect(() => { store.set(KEYS.claudeModel, claudeModel); }, [claudeModel]);
  useEffect(() => { store.set(KEYS.claudeEffort, claudeEffort); }, [claudeEffort]);
  useEffect(() => { store.set(KEYS.codexModel, codexModel); }, [codexModel]);
  useEffect(() => { store.set(KEYS.codexEffort, codexEffort); }, [codexEffort]);
  useEffect(() => { if (ollamaModel) store.set(KEYS.ollamaModel, ollamaModel); }, [ollamaModel]);
  // The direction is a draft per scene, kept until a run takes it.
  useEffect(() => { setDirection(store.get(directionKey(doc.id, scene.id), '')); setFresh(false); setError(''); }, [doc.id, scene.id]);
  useEffect(() => { store.set(directionKey(doc.id, scene.id), direction); }, [direction]);

  useEffect(() => {
    const check = async (which: ShotEngine, probe: () => Promise<Connection>) => {
      try { const c = await probe(); setConn(all => ({ ...all, [which]: c })); }
      catch (e) { setConn(all => ({ ...all, [which]: { state: 'down', error: (e as Error).message } })); }
    };
    check('claude', async () => { const s = await new ClaudeCliClient().status(); return s.available ? { state: 'ok', version: s.version } : { state: 'down', error: s.error }; });
    check('codex', async () => {
      const s = await new CodexCliClient().status(), offered = codexModelsOf(s);
      setCodexModels(offered);
      setCodexModel(current => offered.some(m => m.id === current) ? current : CODEX_DEFAULT_MODEL);
      return s.available ? { state: 'ok', version: s.version } : { state: 'down', error: s.error };
    });
    check('ollama', async () => {
      const client = new OllamaClient(), version = await client.version();
      // A shot is built with tool calls, so only models that make them are offered.
      const models = (await client.models()).filter(m => m.capabilities.includes('tools'));
      setOllamaModels(models);
      setOllamaModel(current => models.some(m => m.name === current) ? current : pickDefaultModel(models));
      return { state: 'ok', version };
    });
  }, []);

  useEffect(() => {
    if (!job) return;
    const started = job.started;
    const id = setInterval(() => setElapsed((Date.now() - started) / 1000), 500);
    return () => clearInterval(id);
  }, [job?.id]);

  /** Follow a run in the dev server until it ends, whether this page started it or found it running. */
  const follow = useCallback(async (id: string) => {
    if (following.current === id) return;
    following.current = id;
    let since = 0, folded: Line[] = [];
    setLines([]); setSaid(''); setQuietSince(Date.now());
    try {
      while (following.current === id) {
        const status = await shotApi.status(since);
        if (status.job?.id === id) {
          for (const e of status.job.events) { folded = fold(folded, e); if (e.type === 'text' && e.text.trim()) setSaid(e.text.trim()); }
          if (status.job.events.length) setQuietSince(Date.now());
          setActivity(status.job.activity ?? null);
          since += status.job.events.length;
          setLines(folded);
        }
        if (status.last?.id === id) { setLast(status.last); setJob(null); onRefresh(); return; }
        // A restarted dev server forgets its runs. One still going carries on and its shot appears when written.
        if (status.job?.id !== id) {
          setError('The dev server no longer knows this run: it restarted. If the run was still going, its shot appears here once it is written.');
          setJob(null);
          return;
        }
        await sleep(1000);
      }
    } catch (e) {
      setError(`Lost track of the run: ${(e as Error).message}`);
      setJob(null);
    } finally {
      if (following.current === id) following.current = null;
    }
  }, [onRefresh]);

  // A run keeps going in the dev server when the page reloads: pick it back up.
  useEffect(() => {
    shotApi.status().then(status => {
      if (status.job && status.last?.id !== status.job.id) { setJob(status.job); follow(status.job.id); }
      else if (status.last) setLast(status.last);
    }).catch(() => undefined);
    return () => { following.current = null; };
  }, [follow]);

  const model = engine === 'claude' ? claudeModel : engine === 'codex' ? codexModel : ollamaModel;
  const connection = conn[engine];
  const claudeTooOld = engine === 'claude' && connection.state === 'ok' && !cliAtLeast(connection.version, CLAUDE_MODELS.find(m => m.id === claudeModel)?.minVersion);
  const ready = connection.state === 'ok' && !!model && !claudeTooOld;
  const busyHere = job?.board === doc.id && job.scene === scene.id;
  const built = !!compiled;
  const lastHere = last && last.board === doc.id && last.scene === scene.id ? last : null;

  /** Build, revise, or continue the stopped run with this `at`. */
  const build = async (continues?: number) => {
    if (job || !ready) return;
    setError('');
    try {
      const vision = engine !== 'ollama' || !!ollamaModels.find(m => m.name === model)?.capabilities.includes('vision');
      const started = await shotApi.build({
        board: doc.id, scene: scene.id, engine, model, direction, fresh: continues === undefined && built && fresh,
        ...(continues !== undefined && { continues }),
        ...(engine === 'claude' && { effort: claudeEffort }), ...(engine === 'codex' && { effort: codexEffort }),
        ...(engine === 'ollama' && { vision }),
        blocking: blockingFrames(doc, index, BLOCKING_AT),
      });
      setJob(started);
      setLast(null);
      setDirection('');
      follow(started.id);
    } catch (e) { setError((e as Error).message); }
  };
  const stop = async () => { try { await shotApi.cancel(); } catch (e) { setError((e as Error).message); } };

  const dur = durationOf(scene);
  // The latest run stopped (a limit, an error, Stop) and nothing has run on this shot since.
  const stopped = !busyHere && shot.runs?.[0] && !shot.runs[0].ok ? shot.runs[0] : null;
  const off = compiled && Math.abs(compiled.duration - dur) > 0.5;
  const otherIndex = job && !busyHere ? doc.scenes.findIndex(s => s.id === job.scene) : -1;

  return (
    <section className="shot" aria-label="3D shot">
      <div className="shot-head">
        <h3>3D shot {built ? <span className="badge solid">Built</span> : <span className="badge">Not built</span>}</h3>
        <span className="state">
          {compiled ? <>{compiled.duration.toFixed(1)} s{off && <span style={{ color: 'var(--amber)' }}> (board {dur} s)</span>} · {compiled.doc.objects.length} objects · {compiled.doc.timeline.length} step{compiled.doc.timeline.length === 1 ? '' : 's'}</> : `${dur} s to fill`}
        </span>
      </div>
      <div className="shot-file">
        <span>scenes/{name}.json</span>
        {built && <a href={`/?scene=${encodeURIComponent(name)}`} target="_blank" rel="noreferrer">Open in Studio ↗</a>}
      </div>

      <div>
        <div className="field-label">{built ? 'What should change' : 'Direction'}<span>The beat, timed narration, look and blocking frames are sent for you.</span></div>
        <textarea value={direction} onChange={e => setDirection(e.target.value)} disabled={busyHere}
          placeholder={built ? 'e.g. Make the volumes matte clay with soft rim light; slow the cyan jump and hold on slot 4 for a beat longer.' : 'Optional. e.g. Tactile, matte materials; a shallow three-quarter angle; the pulse should feel like light, not a line.'} />
      </div>

      <div>
        <div className="field-label">Style references for this shot<span>Added to the look references below.</span></div>
        <RefStrip label="Style references for this shot" refs={shot.refs ?? []} onChange={refs => onPatch({ shots: { [scene.id]: { refs } } })} />
      </div>

      <div className="engine">
        <div className="seg-btns" role="radiogroup" aria-label="Engine">
          {(['claude', 'codex', 'ollama'] as const).map(e => <button key={e} role="radio" aria-checked={engine === e} disabled={!!job} onClick={() => setEngine(e)}>{ENGINE_LABEL[e]}</button>)}
        </div>
        {engine === 'claude' && <>
          <select aria-label="Claude model" value={claudeModel} onChange={e => setClaudeModel(e.target.value)} disabled={!!job}>
            {CLAUDE_MODELS.map(m => <option key={m.id} value={m.id} disabled={connection.state === 'ok' && !cliAtLeast(connection.version, m.minVersion)}>{m.label} · {m.note}</option>)}
          </select>
          <select aria-label="Effort" value={claudeEffort} onChange={e => setClaudeEffort(e.target.value)} disabled={!!job}>{CLAUDE_EFFORTS.map(v => <option key={v} value={v}>{v} effort</option>)}</select>
        </>}
        {engine === 'codex' && <>
          <select aria-label="Codex model" value={codexModel} onChange={e => setCodexModel(e.target.value)} disabled={!!job}>{codexModels.map(m => <option key={m.id} value={m.id} title={m.note}>{m.label}</option>)}</select>
          <select aria-label="Effort" value={codexEffort} onChange={e => setCodexEffort(e.target.value)} disabled={!!job}>{CODEX_EFFORTS.map(v => <option key={v} value={v}>{v} effort</option>)}</select>
        </>}
        {engine === 'ollama' && (
          <select aria-label="Ollama model" value={ollamaModel} onChange={e => setOllamaModel(e.target.value)} disabled={!!job || !ollamaModels.length}>
            {!ollamaModels.length && <option value="">No tool-calling models</option>}
            {ollamaModels.map(m => <option key={m.name} value={m.name}>{m.name}{m.capabilities.includes('vision') ? ' · sees' : ''}</option>)}
          </select>
        )}
        <span className={`conn ${connection.state}`} title={connection.error}>
          {connection.state === 'ok' ? `${ENGINE_LABEL[engine]} ${connection.version ?? ''}` : connection.state === 'checking' ? 'Checking…' : `${ENGINE_LABEL[engine]} unavailable`}
        </span>
      </div>
      {claudeTooOld && <p className="error">This Claude Code is too old for {claudeModel}. Update it, or pick another model.</p>}
      {connection.state === 'down' && connection.error && <p className="hint">{connection.error}</p>}

      <div className="actions">
        {busyHere
          ? <button className="go stop" onClick={stop}>Stop</button>
          : <button className="go" onClick={() => build()} disabled={!!job || !ready}>{built && !fresh ? 'Revise shot' : 'Build shot'}</button>}
        {built && !busyHere && <label className="check"><input type="checkbox" checked={fresh} onChange={e => setFresh(e.target.checked)} disabled={!!job} /> Start over</label>}
        {busyHere && <span className="hint">{ENGINE_LABEL[job.engine]} {job.model} · {took(elapsed)}</span>}
        {otherIndex >= 0 && <span className="hint">Building shot {pad2(otherIndex + 1)} · <button className="quiet" onClick={() => onSeek(otherIndex)}>Go to it</button></span>}
      </div>
      {error && <p className="error">{error}</p>}
      {stopped && (
        <div className="gaps">
          <div className="field-label">The last run stopped before it finished<span>{new Date(stopped.at).toLocaleString()}</span></div>
          <p className="hint">{stopped.error} Its saved changes are in the scene, which may be half-done. Continue it to finish “{stopped.direction.length > 120 ? `${stopped.direction.slice(0, 120)}…` : stopped.direction || 'the storyboard'}”; anything you write above is added to it.</p>
          <div className="actions" style={{ marginTop: 8 }}><button className="quiet" onClick={() => build(stopped.at)} disabled={!!job || !ready}>Continue it</button></div>
        </div>
      )}

      {busyHere && <>
        {!!lines.length && <ol className="log" aria-label="What the agent is doing">{lines.map(l => <li key={l.id} className={l.state}><span className="mono">{l.name}</span>{l.detail && <span className="detail">{l.detail}</span>}</li>)}</ol>}
        <p className="hint" role="status">{activity
          ? <>{activity.phase === 'thinking' ? 'Thinking' : activity.phase === 'writing' ? `Writing ${activity.tool ?? 'a tool call'}` : 'Writing its answer'}{activity.chars ? ` · ${kilo(activity.chars)} chars` : ''} ·{took(Math.max(0, elapsed - (activity.since - job.started) / 1000))}</>
          : <>{lines.at(-1)?.state === 'running' ? `Waiting on ${lines.at(-1)!.name}` : lines.length ? 'Working on its next step' : 'Reading the brief'} · {took(Math.max(0, elapsed - (quietSince - job.started) / 1000))}</>}</p>
        {said && <p className="said">{said.length > 400 ? `${said.slice(0, 400)}…` : said}</p>}
      </>}
      {!busyHere && lastHere && (lastHere.ok
        ? <p className="said">{lastHere.summary || 'Finished.'} <span className="hint">{took(lastHere.seconds)}{lastHere.cost !== undefined ? ` · ${usd(lastHere.cost)}` : ''}{lastHere.written ? '' : ' · the scene was not changed'}</span></p>
        : <p className="error">{lastHere.error}</p>)}

      {!!shot.gaps?.length && (
        <div className="gaps">
          <div className="field-label">Missing from the renderer<span>What the last run needed and could not express.</span></div>
          <ul>{shot.gaps.map(g => <li key={g}>{g}</li>)}</ul>
        </div>
      )}

      {!!shot.runs?.length && (
        <details className="runs">
          <summary>Runs ({shot.runs.length})</summary>
          <ol>{shot.runs.map(r => (
            <li key={r.at}>
              <div className="when">{new Date(r.at).toLocaleString()} · {ENGINE_LABEL[r.engine as ShotEngine] ?? r.engine} {r.model} · {took(r.seconds)}{r.cost !== undefined ? ` · ${usd(r.cost)}` : ''}{r.fresh ? ' · from scratch' : ''}</div>
              {r.direction && <div>“{r.direction}”</div>}
              {r.ok ? <div>{r.summary}</div> : <div className="run-error">{r.error}</div>}
            </li>
          ))}</ol>
        </details>
      )}
    </section>
  );
}
