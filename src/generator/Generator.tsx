import { useCallback, useEffect, useRef, useState } from 'react';
import { compile, type SceneDoc } from '../engine/index.ts';
import { api } from '../studio/api.ts';
import { CLAUDE_EFFORTS, CLAUDE_MODELS, ClaudeCliClient, type ClaudeEffort } from './claude.ts';
import { CODEX_DEFAULT_MODEL, CODEX_EFFORTS, CODEX_MODELS, CodexCliClient, type CodexEffort } from './codex.ts';
import { OllamaClient, pickDefaultModel, type OllamaModel } from './ollama.ts';
import { generateScene, type Attempt } from './pipeline.ts';
import BlenderPanel from './BlenderPanel.tsx';
import MeshPanel from './MeshPanel.tsx';
import { meshTask, type MeshAsset } from './mesh.ts';
import Preview from './Preview.tsx';
import { sequenceTask } from './sequence.ts';
import { reviewDraft } from './review.ts';

type Engine = 'ollama' | 'claude' | 'codex';
interface Connection { state: 'checking' | 'ok' | 'down'; version?: string; error?: string }

const ollama = new OllamaClient();
const KEYS = {
  engine: 'cs-motion.generator.engine',
  model: 'cs-motion.generator.model',
  claudeModel: 'cs-motion.generator.claude-model',
  claudeEffort: 'cs-motion.generator.claude-effort',
  codexModel: 'cs-motion.generator.codex-model',
  codexEffort: 'cs-motion.generator.codex-effort',
  reviews: 'cs-motion.generator.reviews',
  views: 'cs-motion.generator.views',
  context: 'cs-motion.generator.context',
  versions: 'cs-motion.generator.versions',
  build: 'cs-motion.generator.build',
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
  /** This version rewrote only the animation timeline and kept every object fixed. */
  sequence?: boolean;
  /** Missing on versions saved before engines could be chosen: those came from Ollama. */
  engine?: Engine;
  /** Set when the scene animates a mesh (TRELLIS.2 or imported) instead of shapes. */
  asset?: MeshAsset;
  model: string;
  doc: SceneDoc;
  attempts: { n: number; mode?: Attempt['mode']; ok: boolean; tokens: number; seconds: number; cost?: number; fixes: string[]; errors: string[]; problems: string[]; output: string }[];
  salvaged: string[];
  created: number;
}

interface Running { attempt: number; mode: Attempt['mode']; repair: boolean; tokens: number; reasoning: number; started: number; refine: boolean; thinking: boolean; mesh?: boolean; sequence?: boolean }

const store = {
  get<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } },
  set(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is a convenience */ } },
};
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'model';
const summarize = (a: Attempt): Version['attempts'][number] => ({
  n: a.n, mode: a.mode, ok: a.ok, tokens: a.stats?.evalCount ?? 0, seconds: a.stats?.totalSeconds ?? 0, cost: a.stats?.cost,
  fixes: a.fixes, errors: a.errors.map(e => `${e.path}: ${e.message}`), problems: a.problems, output: a.output,
});
const claudeLabel = (id: string) => `Claude ${CLAUDE_MODELS.find(m => m.id === id)?.label ?? id}`;
const codexLabel = (id: string) => id === CODEX_DEFAULT_MODEL ? 'Codex default' : `Codex ${id}`;
const modelLabel = (v: Version) => v.engine === 'claude' ? claudeLabel(v.model) : v.engine === 'codex' ? codexLabel(v.model) : v.model;
const usd = (n: number) => n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`;

export default function Generator() {
  const [engine, setEngine] = useState<Engine>(() => store.get(KEYS.engine, 'ollama'));
  const [ollamaConn, setOllamaConn] = useState<Connection>({ state: 'checking' });
  const [claudeConn, setClaudeConn] = useState<Connection>({ state: 'checking' });
  const [codexConn, setCodexConn] = useState<Connection>({ state: 'checking' });
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [model, setModel] = useState(() => store.get(KEYS.model, ''));
  const [claudeModel, setClaudeModel] = useState(() => store.get(KEYS.claudeModel, 'sonnet'));
  const [claudeEffort, setClaudeEffort] = useState<ClaudeEffort>(() => store.get(KEYS.claudeEffort, 'medium'));
  const [codexModel, setCodexModel] = useState(() => store.get(KEYS.codexModel, CODEX_DEFAULT_MODEL));
  const [codexEffort, setCodexEffort] = useState<CodexEffort>(() => store.get(KEYS.codexEffort, 'medium'));
  const [prompt, setPrompt] = useState('');
  const [change, setChange] = useState('');
  const [sequenceChange, setSequenceChange] = useState('');
  const [image, setImage] = useState<{ name: string; data: string; url: string } | null>(null);
  const [temperature, setTemperature] = useState(0.4);
  const [repairs, setRepairs] = useState(2);
  const [reviews, setReviews] = useState(() => store.get(KEYS.reviews, 2));
  const [views, setViews] = useState(() => store.get(KEYS.views, false));
  const [context, setContext] = useState(() => store.get(KEYS.context, 32768));
  const [versions, setVersions] = useState<Version[]>(() => store.get(KEYS.versions, []));
  const [activeId, setActiveId] = useState<string | null>(() => versions[0]?.id ?? null);
  const [running, setRunning] = useState<Running | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [live, setLive] = useState<SceneDoc | null>(null);
  const [error, setError] = useState('');
  const [saveName, setSaveName] = useState('');
  const [saved, setSaved] = useState<{ name: string; state: 'saving' | 'done' | 'error'; message?: string } | null>(null);
  const [showRaw, setShowRaw] = useState<number | null>(null);
  const [build, setBuild] = useState<'shapes' | 'mesh' | 'blender'>(() => store.get(KEYS.build, 'shapes'));
  // Bumped when a Blender build finishes, so the shared library picks the new model up.
  const [built, setBuilt] = useState<{ token: number; name: string | null }>({ token: 0, name: null });
  // A mesh on its turntable, shown until it is animated or a version is picked.
  const [meshPreview, setMeshPreview] = useState<SceneDoc | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const abort = useRef<AbortController | null>(null);

  const active = versions.find(v => v.id === activeId) ?? null;
  const info = models.find(m => m.name === model);
  const connection = engine === 'ollama' ? ollamaConn : engine === 'claude' ? claudeConn : codexConn;
  const modelName = engine === 'ollama' ? model : engine === 'claude' ? claudeModel : codexModel;
  const ready = connection.state === 'ok' && !!modelName;
  const vision = engine !== 'ollama' || !!info?.capabilities.includes('vision');
  const selectedModelLabel = engine === 'ollama' ? model || 'The local model' : engine === 'claude' ? claudeLabel(claudeModel) : codexLabel(codexModel);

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
  const connectCodex = useCallback(async () => {
    setCodexConn({ state: 'checking' });
    try {
      const status = await new CodexCliClient().status();
      setCodexConn(status.available ? { state: 'ok', version: status.version } : { state: 'down', version: status.version, error: status.error });
    } catch (e) {
      setCodexConn({ state: 'down', error: (e as Error).message });
    }
  }, []);
  useEffect(() => { connectOllama(); connectClaude(); connectCodex(); }, [connectOllama, connectClaude, connectCodex]);
  useEffect(() => { store.set(KEYS.engine, engine); }, [engine]);
  useEffect(() => { if (model) store.set(KEYS.model, model); }, [model]);
  useEffect(() => { store.set(KEYS.claudeModel, claudeModel); }, [claudeModel]);
  useEffect(() => { store.set(KEYS.claudeEffort, claudeEffort); }, [claudeEffort]);
  useEffect(() => { store.set(KEYS.codexModel, codexModel); }, [codexModel]);
  useEffect(() => { store.set(KEYS.codexEffort, codexEffort); }, [codexEffort]);
  useEffect(() => { store.set(KEYS.reviews, reviews); }, [reviews]);
  useEffect(() => { store.set(KEYS.views, views); }, [views]);
  useEffect(() => { store.set(KEYS.context, context); }, [context]);
  useEffect(() => { store.set(KEYS.versions, versions.slice(0, 20)); }, [versions]);
  useEffect(() => { store.set(KEYS.build, build); }, [build]);
  useEffect(() => { if (active) setSaveName(slug(active.doc.title)); setSaved(null); }, [activeId]);

  // The clock has to tick on its own: a model can be quiet for minutes while it loads or reasons.
  useEffect(() => {
    if (!running) return;
    const started = running.started;
    setElapsed(0);
    const id = setInterval(() => setElapsed((performance.now() - started) / 1000), 250);
    return () => clearInterval(id);
  }, [running?.started]);

  const showMesh = useCallback((doc: SceneDoc | null) => { setMeshPreview(doc); setPreviewKey(k => k + 1); }, []);

  /** Generate or change a scene. With `mesh`, the language model animates that mesh instead of building shapes. */
  const run = async (text: string, refine: boolean, mesh?: { asset: MeshAsset; image: string | null }, sequenceOnly = false) => {
    if (!text.trim() || running || !ready) return;
    setError('');
    setLive(null);
    const controller = new AbortController();
    abort.current = controller;
    // Changing a mesh scene keeps animating the same mesh.
    const asset = mesh?.asset ?? (refine ? active?.asset : undefined);
    const baseTask = asset ? meshTask({ asset, prompt: text.trim(), current: refine ? active?.doc : null, image: mesh?.image ?? null }) : undefined;
    const task = sequenceOnly && active ? sequenceTask({ current: active.doc, prompt: text.trim(), base: baseTask }) : baseTask;
    setRunning({ attempt: 1, mode: 'initial', repair: false, tokens: 0, reasoning: 0, started: performance.now(), refine, thinking: false, mesh: !!asset, sequence: sequenceOnly });
    try {
      const result = await generateScene({
        task,
        client: engine === 'ollama' ? ollama : engine === 'claude' ? new ClaudeCliClient({ effort: claudeEffort }) : new CodexCliClient({ effort: codexEffort }),
        model: modelName, prompt: text.trim(), repairs, reviews, signal: controller.signal,
        review: doc => reviewDraft(doc, { vision, views, signal: controller.signal }),
        numCtx: engine === 'ollama' ? context : undefined,
        temperature: engine === 'ollama' ? temperature : undefined,
        think: engine === 'ollama' && info?.capabilities.includes('thinking') ? false : undefined,
        current: refine ? active?.doc : null,
        image: !refine && vision ? image?.data : null,
        onProgress: p => {
          if (p.type === 'attempt') setRunning(r => r && { ...r, attempt: p.n, mode: p.mode, repair: p.repair, tokens: 0, reasoning: 0, thinking: false });
          if (p.type === 'status') setRunning(r => r && { ...r, thinking: p.status === 'thinking' });
          if (p.type === 'token' && p.count % 8 === 0) setRunning(r => r && { ...r, tokens: p.count });
          if (p.type === 'reasoning' && p.count % 8 === 0) setRunning(r => r && { ...r, reasoning: p.count });
          if (p.type === 'partial') setLive(p.doc);
        },
      });
      if (!result.doc) {
        setError(`The model did not produce a usable scene after ${result.attempts.length} attempt(s). Try rephrasing, a simpler object, or another model.`);
        return;
      }
      const version: Version = {
        id: `${Date.now()}`, prompt: text.trim(), refine, ...(sequenceOnly && { sequence: true }), engine, ...(asset && { asset }), model: modelName, doc: result.doc,
        attempts: result.attempts.map(summarize), salvaged: result.salvaged, created: Date.now(),
      };
      setVersions(vs => [version, ...vs].slice(0, 20));
      setActiveId(version.id);
      setMeshPreview(null);
      if (sequenceOnly) setSequenceChange('');
      else if (refine) setChange('');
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

  const shown = live ?? meshPreview ?? active?.doc ?? null;
  const stats = active && !running ? compile(active.doc) : null;
  const totalCost = active?.attempts.reduce((sum, a) => sum + (a.cost ?? 0), 0) ?? 0;
  const engineName = engine === 'ollama' ? 'Ollama' : engine === 'claude' ? 'Claude Code' : 'Codex CLI';
  const phase = !running ? '' : running.thinking ? 'Thinking' : running.mode === 'review' ? `Reviewing draft (pass ${running.attempt})` : running.repair ? `Repairing (attempt ${running.attempt})` : running.sequence ? 'Modifying sequence' : running.refine ? 'Applying change' : running.mesh ? 'Animating' : 'Modeling';

  const settings = (
    <details className="gen-settings">
      <summary>Settings</summary>
      {engine === 'ollama' && <label className="gen-row">Creativity <input type="range" min={0} max={1} step={0.05} value={temperature} onChange={e => setTemperature(Number(e.target.value))} /><output>{temperature.toFixed(2)}</output></label>}
      {engine === 'claude' && <label className="gen-row">Effort
        <select aria-label="Claude effort" value={claudeEffort} onChange={e => setClaudeEffort(e.target.value as ClaudeEffort)}>
          {CLAUDE_EFFORTS.map(x => <option key={x} value={x}>{x}</option>)}
        </select><span /></label>}
      {engine === 'codex' && <label className="gen-row">Effort
        <select aria-label="Codex effort" value={codexEffort} onChange={e => setCodexEffort(e.target.value as CodexEffort)}>
          {CODEX_EFFORTS.map(x => <option key={x} value={x}>{x}</option>)}
        </select><span /></label>}
      <label className="gen-row">Repair attempts <input type="range" min={0} max={4} step={1} value={repairs} onChange={e => setRepairs(Number(e.target.value))} /><output>{repairs}</output></label>
      <label className="gen-row">Quality reviews <input type="range" min={0} max={5} step={1} value={reviews} onChange={e => setReviews(Number(e.target.value))} /><output>{reviews}</output></label>
      <label className="gen-row"><input type="checkbox" checked={views} onChange={e => setViews(e.target.checked)} /> Send orthographic views (exact silhouettes, several times the tokens of the table)</label>
      {engine === 'ollama' && <label className="gen-row">Context
        <select aria-label="Ollama context" value={context} onChange={e => setContext(Number(e.target.value))}>
          <option value={16384}>16K</option><option value={32768}>32K</option><option value={65536}>64K</option>
        </select><span /></label>}
      <p className="muted small">Errors are sent back for repair. Each quality review inspects a storyboard when the model supports vision, then asks the same engine to revise the valid draft; text-only models receive the geometry and timed motion report. A revision that stages worse than the draft it was given is discarded, and the remaining passes are skipped. Every review also carries a table of exact world-space bounds and contacts, which a contact sheet cannot resolve.</p>
      {engine === 'claude' && <p className="muted small">Claude runs through your Claude Code sign-in with its tools turned off. Each generation counts toward your plan's usage, or is billed to your API key. Higher effort thinks longer: slower, usually better proportions.</p>}
      {engine === 'codex' && <p className="muted small">Codex runs through your Codex CLI sign-in in an empty, read-only sandbox. The generation uses your plan or API billing. Higher effort spends more time reasoning about structure and motion.</p>}
    </details>
  );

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
          <button role="radio" aria-checked={engine === 'codex'} className={engine === 'codex' ? 'on' : ''} disabled={!!running} onClick={() => setEngine('codex')} title="Codex through your local Codex CLI sign-in">Codex · CLI</button>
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
          ) : engine === 'claude' ? (
            <select aria-label="Claude model" value={claudeModel} onChange={e => setClaudeModel(e.target.value)} disabled={!!running}>
              {CLAUDE_MODELS.map(m => <option key={m.id} value={m.id}>{m.label} · {m.note}</option>)}
            </select>
          ) : (
            <select aria-label="Codex model" value={codexModel} onChange={e => setCodexModel(e.target.value)} disabled={!!running}>
              {CODEX_MODELS.map(m => <option key={m.id} value={m.id}>{m.label} · {m.note}</option>)}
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
        {engine === 'codex' && codexConn.state === 'down' && (
          <div className="gen-alert">
            <strong>Can't run the Codex CLI.</strong>
            <p>{codexConn.error ?? 'The codex command did not respond.'}</p>
            <p>Install Codex CLI, run <code>codex login</code>, then retry. If it is installed elsewhere, set <code>CODEX_BIN</code> before <code>npm run dev</code>.</p>
            <button className="btn" onClick={connectCodex}>Retry</button>
          </div>
        )}

        <div className="gen-build">
          <span className="gen-label">Build with</span>
          <div className="segmented" role="radiogroup" aria-label="Build with">
            <button role="radio" aria-checked={build === 'shapes'} className={build === 'shapes' ? 'on' : ''} disabled={!!running} onClick={() => { setBuild('shapes'); setMeshPreview(null); }} title="The language model builds the object from simple shapes and animates its parts">Shapes</button>
            <button role="radio" aria-checked={build === 'mesh'} className={build === 'mesh' ? 'on' : ''} disabled={!!running} onClick={() => setBuild('mesh')} title="TRELLIS.2 builds a textured mesh from a picture; the language model animates it">Mesh · TRELLIS.2</button>
            <button role="radio" aria-checked={build === 'blender'} className={build === 'blender' ? 'on' : ''} disabled={!!running} onClick={() => setBuild('blender')} title="The selected model builds the object in a headless Blender through MCP tools, with its own baked animation">Blender · MCP</button>
          </div>
        </div>

        {(build === 'mesh' || build === 'blender') && (
          <>
            {build === 'blender' && (
              <BlenderPanel engine={engine} model={modelName} engineReady={ready} engineLabel={selectedModelLabel} vision={vision}
                effort={engine === 'claude' ? claudeEffort : engine === 'codex' ? codexEffort : undefined}
                numCtx={engine === 'ollama' ? context : undefined}
                onBuilt={mesh => setBuilt(b => ({ token: b.token + 1, name: mesh.name }))} />
            )}
            <MeshPanel engineReady={ready} engineLabel={selectedModelLabel} vision={vision}
              showBuild={build === 'mesh'} refreshToken={built.token} selectName={built.name}
              busy={!!running && !running.refine} onPreview={showMesh} onAnimate={(asset, text, picture) => run(text, false, { asset, image: picture })}
              onStop={() => abort.current?.abort()} />
            <section className="gen-section">{settings}</section>
          </>
        )}

        {build === 'shapes' && <section className="gen-section">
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
              <label className={`btn ghost${vision ? '' : ' disabled'}`} title={vision ? 'Used as the reference for parts, proportions and colors' : 'Choose a vision model (for example qwen3-vl), Claude or Codex to use an image'}>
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
          {settings}
        </section>}

        {active && (
          <section className="gen-section">
            <label className="gen-label" htmlFor="gen-change">Change this model</label>
            <textarea id="gen-change" rows={2} value={change} placeholder={active.asset ? 'hop higher, then finish with a spin' : 'make the blades red and spin twice as fast'}
              onChange={e => setChange(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(change, true); } }} />
            <p className="muted small">Uses the engine selected above: {selectedModelLabel}.</p>
            <div className="gen-actions">
              {running?.refine && !running.sequence ? <button className="btn" onClick={() => abort.current?.abort()}>Stop</button>
                : <button className="btn" disabled={!change.trim() || !ready || !!running} onClick={() => run(change, true)}>Apply change</button>}
            </div>
          </section>
        )}

        {active && (
          <section className="gen-section">
            <label className="gen-label" htmlFor="gen-sequence-change">Modify animation sequence</label>
            <textarea id="gen-sequence-change" rows={3} value={sequenceChange} placeholder="keep the entrance, make the main action faster, then add a final spin"
              onChange={e => setSequenceChange(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(sequenceChange, true, undefined, true); } }} />
            <p className="muted small">Rewrites the timeline while keeping every model object, material and mesh fixed.</p>
            <div className="gen-actions">
              {running?.sequence ? <button className="btn" onClick={() => abort.current?.abort()}>Stop</button>
                : <button className="btn" disabled={!sequenceChange.trim() || !ready || !!running} onClick={() => run(sequenceChange, true, undefined, true)}>Modify sequence</button>}
            </div>
          </section>
        )}

        <section className="gen-section grow">
          <h2 className="gen-label">Versions</h2>
          {!versions.length && <p className="muted small">Each generation and change is kept here in this browser.</p>}
          <ul className="gen-versions">
            {versions.map(v => (
              <li key={v.id}>
                <button className={v.id === activeId ? 'selected' : ''} onClick={() => { setActiveId(v.id); setMeshPreview(null); }}>
                  <span className="v-title">{v.sequence ? '↳ sequence: ' : v.refine ? '↳ ' : ''}{v.prompt}</span>
                  <span className="muted mono">{modelLabel(v)} · {v.asset ? `mesh · ${v.doc.timeline.length} steps` : `${v.doc.objects.filter(o => o.type !== 'group').length} parts`} · {v.attempts.length} attempt{v.attempts.length > 1 ? 's' : ''}{v.salvaged.length ? ' · salvaged' : ''}</span>
                </button>
              </li>
            ))}
          </ul>
          {versions.length > 0 && <button className="linklike small" onClick={() => { setVersions([]); setActiveId(null); setMeshPreview(null); }}>Clear versions</button>}
        </section>
      </aside>

      <main className="gen-main">
        <Preview doc={shown} building={!!running} playKey={meshPreview && !live ? `mesh-${previewKey}` : activeId ?? ''} />
        {running && (
          <div className="gen-progress" role="status">
            <span className="spinner" aria-hidden="true" />
            {phase} · {running.thinking ? running.reasoning : running.tokens} tokens · {elapsed.toFixed(0)}s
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
                      <strong>{a.mode === 'review' ? `Quality review ${a.n - 1}` : a.n === 1 ? 'First reply' : `Repair ${a.n - 1}`}</strong>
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
