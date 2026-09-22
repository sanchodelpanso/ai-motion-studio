import { useCallback, useEffect, useRef, useState } from 'react';
import { compile, type SceneDoc } from '../engine/index.ts';
import { api } from '../studio/api.ts';
import { CLAUDE_EFFORTS, CLAUDE_MODELS, ClaudeCliClient, type ClaudeEffort } from './claude.ts';
import { OllamaClient, pickDefaultModel, type OllamaModel } from './ollama.ts';
import { generateScene, type Attempt } from './pipeline.ts';
import Preview from './Preview.tsx';

type Engine = 'ollama' | 'claude';
interface Connection { state: 'checking' | 'ok' | 'down'; version?: string; error?: string }

const ollama = new OllamaClient();
const KEYS = {
  engine: 'cs-motion.generator.engine',
  model: 'cs-motion.generator.model',
  claudeModel: 'cs-motion.generator.claude-model',
  effort: 'cs-motion.generator.claude-effort',
  versions: 'cs-motion.generator.versions',
};
const EXAMPLES = [
  'a windmill whose blades turn',
  'a small car driving forward while its wheels spin',
  'a robot that waves its right arm',
  'a sun with three planets orbiting it',
  'a helicopter lifting off with a spinning rotor',
  'a bouncing ball that squashes',
  'a lighthouse with a rotating lamp',
  'a treasure chest whose lid opens',
];

interface Version {
  id: string;
  prompt: string;
  refine: boolean;
  /** Missing on versions saved before engines could be chosen: those came from Ollama. */
  engine?: Engine;
  model: string;
  doc: SceneDoc;
  attempts: { n: number; ok: boolean; tokens: number; seconds: number; cost?: number; fixes: string[]; errors: string[]; problems: string[]; output: string }[];
  salvaged: string[];
  created: number;
}

interface Running { attempt: number; repair: boolean; tokens: number; started: number; refine: boolean; thinking: boolean }

const store = {
  get<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } },
  set(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is a convenience */ } },
};
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'model';
const summarize = (a: Attempt): Version['attempts'][number] => ({
  n: a.n, ok: a.ok, tokens: a.stats?.evalCount ?? 0, seconds: a.stats?.totalSeconds ?? 0, cost: a.stats?.cost,
  fixes: a.fixes, errors: a.errors.map(e => `${e.path}: ${e.message}`), problems: a.problems, output: a.output,
});
const claudeLabel = (id: string) => `Claude ${CLAUDE_MODELS.find(m => m.id === id)?.label ?? id}`;
const modelLabel = (v: Version) => v.engine === 'claude' ? claudeLabel(v.model) : v.model;
const usd = (n: number) => n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`;

export default function Generator() {
  const [engine, setEngine] = useState<Engine>(() => store.get(KEYS.engine, 'ollama'));
  const [ollamaConn, setOllamaConn] = useState<Connection>({ state: 'checking' });
  const [claudeConn, setClaudeConn] = useState<Connection>({ state: 'checking' });
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [model, setModel] = useState(() => store.get(KEYS.model, ''));
  const [claudeModel, setClaudeModel] = useState(() => store.get(KEYS.claudeModel, 'sonnet'));
  const [effort, setEffort] = useState<ClaudeEffort>(() => store.get(KEYS.effort, 'medium'));
  const [prompt, setPrompt] = useState('');
  const [change, setChange] = useState('');
  const [image, setImage] = useState<{ name: string; data: string; url: string } | null>(null);
  const [temperature, setTemperature] = useState(0.4);
  const [repairs, setRepairs] = useState(2);
  const [versions, setVersions] = useState<Version[]>(() => store.get(KEYS.versions, []));
  const [activeId, setActiveId] = useState<string | null>(() => versions[0]?.id ?? null);
  const [running, setRunning] = useState<Running | null>(null);
  const [live, setLive] = useState<SceneDoc | null>(null);
  const [error, setError] = useState('');
  const [saveName, setSaveName] = useState('');
  const [saved, setSaved] = useState<{ name: string; state: 'saving' | 'done' | 'error'; message?: string } | null>(null);
  const [showRaw, setShowRaw] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);

  const active = versions.find(v => v.id === activeId) ?? null;
  const info = models.find(m => m.name === model);
  const connection = engine === 'ollama' ? ollamaConn : claudeConn;
  const modelName = engine === 'ollama' ? model : claudeModel;
  const ready = connection.state === 'ok' && !!modelName;
  const vision = engine === 'claude' || !!info?.capabilities.includes('vision');

  const connectOllama = useCallback(async () => {
    setOllamaConn({ state: 'checking' });
    try {
      const version = await ollama.version();
      const list = await ollama.models();
      setModels(list);
      setModel(current => list.some(m => m.name === current) ? current : pickDefaultModel(list));
      setOllamaConn({ state: 'ok', version });
    } catch (e) {
      setOllamaConn({ state: 'down', error: (e as Error).message });
    }
  }, []);
  const connectClaude = useCallback(async () => {
    setClaudeConn({ state: 'checking' });
    try {
      const status = await new ClaudeCliClient().status();
      setClaudeConn(status.available ? { state: 'ok', version: status.version } : { state: 'down', error: status.error });
    } catch (e) {
      setClaudeConn({ state: 'down', error: (e as Error).message });
    }
  }, []);
  useEffect(() => { connectOllama(); connectClaude(); }, [connectOllama, connectClaude]);
  useEffect(() => { store.set(KEYS.engine, engine); }, [engine]);
  useEffect(() => { if (model) store.set(KEYS.model, model); }, [model]);
  useEffect(() => { store.set(KEYS.claudeModel, claudeModel); }, [claudeModel]);
  useEffect(() => { store.set(KEYS.effort, effort); }, [effort]);
  useEffect(() => { store.set(KEYS.versions, versions.slice(0, 20)); }, [versions]);
  useEffect(() => { if (active) setSaveName(slug(active.doc.title)); setSaved(null); }, [activeId]);

  const run = async (text: string, refine: boolean) => {
    if (!text.trim() || running || !ready) return;
    setError('');
    setLive(null);
    const controller = new AbortController();
    abort.current = controller;
    setRunning({ attempt: 1, repair: false, tokens: 0, started: performance.now(), refine, thinking: false });
    try {
      const result = await generateScene({
        client: engine === 'ollama' ? ollama : new ClaudeCliClient({ effort }),
        model: modelName, prompt: text.trim(), repairs, signal: controller.signal,
        temperature: engine === 'ollama' ? temperature : undefined,
        think: engine === 'ollama' && info?.capabilities.includes('thinking') ? false : undefined,
        current: refine ? active?.doc : null,
        image: !refine && vision ? image?.data : null,
        onProgress: p => {
          if (p.type === 'attempt') setRunning(r => r && { ...r, attempt: p.n, repair: p.repair, tokens: 0, thinking: false });
          if (p.type === 'status') setRunning(r => r && { ...r, thinking: p.status === 'thinking' });
          if (p.type === 'token' && p.count % 8 === 0) setRunning(r => r && { ...r, tokens: p.count });
          if (p.type === 'partial') setLive(p.doc);
        },
      });
      if (!result.doc) {
        setError(`The model did not produce a usable scene after ${result.attempts.length} attempt(s). Try rephrasing, a simpler object, or another model.`);
        return;
      }
      const version: Version = {
        id: `${Date.now()}`, prompt: text.trim(), refine, engine, model: modelName, doc: result.doc,
        attempts: result.attempts.map(summarize), salvaged: result.salvaged, created: Date.now(),
      };
      setVersions(vs => [version, ...vs].slice(0, 20));
      setActiveId(version.id);
      if (refine) setChange('');
    } catch (e) {
      setError(controller.signal.aborted ? 'Stopped.' : (e as Error).message);
    } finally {
      setRunning(null);
      setLive(null);
      abort.current = null;
    }
  };

  const onImage = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      setImage({ name: file.name, url, data: url.slice(url.indexOf(',') + 1) });
    };
    reader.readAsDataURL(file);
  };

  const save = async () => {
    if (!active) return;
    const name = slug(saveName);
    setSaveName(name);
    try {
      const existing = await api.list();
      if (existing.some(s => s.name === name) && !window.confirm(`scenes/${name}.json already exists. Replace it?`)) return;
      setSaved({ name, state: 'saving' });
      await api.save(name, active.doc);
      setSaved({ name, state: 'done' });
    } catch (e) {
      setSaved({ name, state: 'error', message: (e as Error).message });
    }
  };

  const shown = live ?? active?.doc ?? null;
  const elapsed = running ? (performance.now() - running.started) / 1000 : 0;
  const stats = active && !running ? compile(active.doc) : null;
  const totalCost = active?.attempts.reduce((sum, a) => sum + (a.cost ?? 0), 0) ?? 0;
  const engineName = engine === 'ollama' ? 'Ollama' : 'Claude Code';
  const phase = !running ? '' : running.thinking ? 'Thinking' : running.repair ? `Repairing (attempt ${running.attempt})` : running.refine ? 'Applying change' : 'Modeling';

  return (
    <div className="gen">
      <header className="topbar">
        <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>CS Motion</div>
        <nav className="gen-nav" aria-label="Sections">
          <a href="/">Studio</a>
          <a href="/generate.html" aria-current="page">Generate</a>
        </nav>
        <div className="spacer" />
        <div className="segmented" role="radiogroup" aria-label="Engine">
          <button role="radio" aria-checked={engine === 'ollama'} className={engine === 'ollama' ? 'on' : ''} disabled={!!running} onClick={() => setEngine('ollama')} title="A local model through Ollama: private and free">Local · Ollama</button>
          <button role="radio" aria-checked={engine === 'claude'} className={engine === 'claude' ? 'on' : ''} disabled={!!running} onClick={() => setEngine('claude')} title="Claude through your Claude Code CLI sign-in">Claude · CLI</button>
        </div>
        <span className={`gen-conn ${connection.state}`} role="status">
          {connection.state === 'ok' ? `${engineName} ${connection.version}` : connection.state === 'checking' ? `Checking ${engineName}…` : `${engineName} unavailable`}
        </span>
        <label className="compact-select">Model
          {engine === 'ollama' ? (
            <select aria-label="Ollama model" value={model} onChange={e => setModel(e.target.value)} disabled={!models.length || !!running}>
              {!models.length && <option value="">none</option>}
              {models.map(m => <option key={m.name} value={m.name}>{m.name}{m.parameterSize ? ` · ${m.parameterSize}` : ''}{m.capabilities.includes('vision') ? ' · vision' : ''}</option>)}
            </select>
          ) : (
            <select aria-label="Claude model" value={claudeModel} onChange={e => setClaudeModel(e.target.value)} disabled={!!running}>
              {CLAUDE_MODELS.map(m => <option key={m.id} value={m.id}>{m.label} · {m.note}</option>)}
            </select>
          )}
        </label>
      </header>

      <aside className="gen-controls" aria-label="Prompt">
        {engine === 'ollama' && ollamaConn.state === 'down' && (
          <div className="gen-alert">
            <strong>Can't reach Ollama.</strong>
            <p>Start it with <code>ollama serve</code>. The studio server forwards <code>/ollama</code> to <code>http://127.0.0.1:11434</code>; set <code>OLLAMA_HOST</code> before <code>npm run dev</code> to use another address.</p>
            <button className="btn" onClick={connectOllama}>Retry</button>
          </div>
        )}
        {engine === 'ollama' && ollamaConn.state === 'ok' && !models.length && (
          <div className="gen-alert"><strong>No chat models installed.</strong><p>Pull one, for example <code>ollama pull qwen3-coder:30b</code>, then <button className="linklike" onClick={connectOllama}>refresh</button>.</p></div>
        )}
        {engine === 'claude' && claudeConn.state === 'down' && (
          <div className="gen-alert">
            <strong>Can't run the Claude CLI.</strong>
            <p>{claudeConn.error ?? 'The claude command did not respond.'}</p>
            <p>Install Claude Code, run <code>claude</code> once to sign in, then retry. If it is installed elsewhere, set <code>CLAUDE_BIN</code> before <code>npm run dev</code>.</p>
            <button className="btn" onClick={connectClaude}>Retry</button>
          </div>
        )}

        <section className="gen-section">
          <label className="gen-label" htmlFor="gen-prompt">Describe a 3D model and how it moves</label>
          <textarea id="gen-prompt" rows={4} value={prompt} placeholder="a windmill whose blades turn in the wind"
            onChange={e => setPrompt(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(prompt, false); } }} />
          <div className="gen-chips" aria-label="Examples">
            {EXAMPLES.map(x => <button key={x} className="chip" onClick={() => setPrompt(x)}>{x}</button>)}
          </div>
          <div className="gen-image">
            {image ? (
              <div className="gen-thumb"><img src={image.url} alt="Reference" /><span>{image.name}</span><button className="linklike" onClick={() => setImage(null)}>Remove</button></div>
            ) : (
              <label className={`btn ghost${vision ? '' : ' disabled'}`} title={vision ? 'Used as the reference for parts, proportions and colors' : 'Choose a vision model (for example qwen3-vl) or Claude to use an image'}>
                Reference image…
                <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" disabled={!vision} hidden onChange={e => onImage(e.target.files?.[0])} />
              </label>
            )}
            {image && !vision && <span className="muted small">This model can't see images; it will be ignored.</span>}
          </div>
          <div className="gen-actions">
            {running && !running.refine ? <button className="btn" onClick={() => abort.current?.abort()}>Stop</button>
              : <button className="btn primary" disabled={!prompt.trim() || !ready || !!running} onClick={() => run(prompt, false)}>Generate <kbd>⌘↵</kbd></button>}
          </div>
          <details className="gen-settings">
            <summary>Settings</summary>
            {engine === 'ollama'
              ? <label className="gen-row">Creativity <input type="range" min={0} max={1} step={0.05} value={temperature} onChange={e => setTemperature(Number(e.target.value))} /><output>{temperature.toFixed(2)}</output></label>
              : <label className="gen-row">Effort
                  <select aria-label="Claude effort" value={effort} onChange={e => setEffort(e.target.value as ClaudeEffort)}>
                    {CLAUDE_EFFORTS.map(x => <option key={x} value={x}>{x}</option>)}
                  </select><span /></label>}
            <label className="gen-row">Repair attempts <input type="range" min={0} max={4} step={1} value={repairs} onChange={e => setRepairs(Number(e.target.value))} /><output>{repairs}</output></label>
            <p className="muted small">When a reply has errors, the problems are sent back to the model to fix. After the last attempt, broken steps are dropped so you still get a model.</p>
            {engine === 'claude' && <p className="muted small">Claude runs through your Claude Code sign-in with its tools turned off. Each generation counts toward your plan's usage, or is billed to your API key. Higher effort thinks longer: slower, usually better proportions.</p>}
          </details>
        </section>

        {active && (
          <section className="gen-section">
            <label className="gen-label" htmlFor="gen-change">Change this model</label>
            <textarea id="gen-change" rows={2} value={change} placeholder="make the blades red and spin twice as fast"
              onChange={e => setChange(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(change, true); } }} />
            <p className="muted small">Uses the engine selected above: {engine === 'ollama' ? model || 'no model' : claudeLabel(claudeModel)}.</p>
            <div className="gen-actions">
              {running?.refine ? <button className="btn" onClick={() => abort.current?.abort()}>Stop</button>
                : <button className="btn" disabled={!change.trim() || !ready || !!running} onClick={() => run(change, true)}>Apply change</button>}
            </div>
          </section>
        )}

        <section className="gen-section grow">
          <h2 className="gen-label">Versions</h2>
          {!versions.length && <p className="muted small">Each generation and change is kept here in this browser.</p>}
          <ul className="gen-versions">
            {versions.map(v => (
              <li key={v.id}>
                <button className={v.id === activeId ? 'selected' : ''} onClick={() => setActiveId(v.id)}>
                  <span className="v-title">{v.refine ? '↳ ' : ''}{v.prompt}</span>
                  <span className="muted mono">{modelLabel(v)} · {v.doc.objects.filter(o => o.type !== 'group').length} parts · {v.attempts.length} attempt{v.attempts.length > 1 ? 's' : ''}{v.salvaged.length ? ' · salvaged' : ''}</span>
                </button>
              </li>
            ))}
          </ul>
          {versions.length > 0 && <button className="linklike small" onClick={() => { setVersions([]); setActiveId(null); }}>Clear versions</button>}
        </section>
      </aside>

      <main className="gen-main">
        <Preview doc={shown} building={!!running} playKey={activeId ?? ''} />
        {running && (
          <div className="gen-progress" role="status">
            <span className="spinner" aria-hidden="true" />
            {phase} · {running.tokens} tokens · {elapsed.toFixed(0)}s
            {live && ` · ${live.objects.length} parts so far`}
          </div>
        )}
        {error && <div className="gen-error" role="alert">{error}</div>}
      </main>

      <aside className="gen-details" aria-label="Result">
        {!active && <p className="muted">Generate a model to see how it was built.</p>}
        {active && (
          <>
            <section className="gen-section">
              <h2 className="gen-title">{active.doc.title}</h2>
              <p className="muted small">{modelLabel(active)} · {new Date(active.created).toLocaleTimeString()}{totalCost > 0 ? ` · ${usd(totalCost)}` : ''}</p>
              {stats && <dl className="gen-stats">
                <div><dt>Parts</dt><dd>{active.doc.objects.filter(o => o.type !== 'group').length}</dd></div>
                <div><dt>Groups</dt><dd>{active.doc.objects.filter(o => o.type === 'group').length}</dd></div>
                <div><dt>Steps</dt><dd>{active.doc.timeline.length}</dd></div>
                <div><dt>Length</dt><dd>{stats.duration.toFixed(1)}s</dd></div>
              </dl>}
            </section>
            <section className="gen-section">
              <h3 className="gen-label">Save</h3>
              <div className="gen-save">
                <span className="mono muted">scenes/</span>
                <input aria-label="Scene file name" value={saveName} onChange={e => setSaveName(e.target.value)} spellCheck={false} />
                <span className="mono muted">.json</span>
              </div>
              <button className="btn primary" onClick={save} disabled={!saveName || saved?.state === 'saving'}>Save to Studio</button>
              {saved?.state === 'done' && <p className="ok-note">Saved. <a href={`/?scene=${encodeURIComponent(saved.name)}`}>Open in Studio →</a></p>}
              {saved?.state === 'error' && <p className="field-error">{saved.message}</p>}
            </section>
            <section className="gen-section">
              <h3 className="gen-label">How it was made</h3>
              <ol className="gen-attempts">
                {active.attempts.map(a => (
                  <li key={a.n} className={a.ok ? 'ok' : 'bad'}>
                    <div className="attempt-head">
                      <strong>{a.n === 1 ? 'First reply' : `Repair ${a.n - 1}`}</strong>
                      <span className="muted mono">{a.tokens} tok · {a.seconds.toFixed(1)}s{a.cost ? ` · ${usd(a.cost)}` : a.seconds ? ` · ${Math.round(a.tokens / a.seconds)}/s` : ''}</span>
                      <span className="attempt-state">{a.ok ? 'accepted' : 'needed fixes'}</span>
                    </div>
                    {a.fixes.length > 0 && <details><summary>{a.fixes.length} automatic fix{a.fixes.length > 1 ? 'es' : ''}</summary><ul>{a.fixes.map((f, i) => <li key={i}>{f}</li>)}</ul></details>}
                    {[...a.errors, ...a.problems].length > 0 && <ul className="attempt-issues">{[...a.errors, ...a.problems].map((f, i) => <li key={i}>{f}</li>)}</ul>}
                    <button className="linklike small" onClick={() => setShowRaw(showRaw === a.n ? null : a.n)}>{showRaw === a.n ? 'Hide' : 'Show'} raw reply</button>
                    {showRaw === a.n && <pre className="gen-raw">{a.output}</pre>}
                  </li>
                ))}
              </ol>
              {active.salvaged.length > 0 && <p className="muted small">Removed to make it usable: {active.salvaged.join(', ')}.</p>}
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
