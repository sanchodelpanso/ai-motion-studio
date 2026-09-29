import { useCallback, useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { compile, type SceneDoc } from '../engine/index.ts';
import { api } from '../studio/api.ts';
import type { AgentEvent } from './agent-events.ts';
import { MAX_REFERENCES, buildApi, type BuildStatus, type BuildTransport } from './blender.ts';
import { baseFor, finishBlenderStep, logEvent, startBlenderStep, type BlenderSettings, type LogLine, type PendingStep } from './blender-step.ts';
import { CLAUDE_EFFORTS, CLAUDE_MODELS, ClaudeCliClient, cliAtLeast, type ClaudeEffort } from './claude.ts';
import { CODEX_DEFAULT_MODEL, CODEX_EFFORTS, CODEX_MODELS, CodexCliClient, codexModelsOf, type CodexEffort, type CodexModel } from './codex.ts';
import { OllamaClient, pickDefaultModel, type OllamaModel } from './ollama.ts';
import { lightingTask } from './lighting.ts';
import { isLit, lightingOf } from './lights.ts';
import { generateScene, type Attempt } from './pipeline.ts';
import MeshPanel from './MeshPanel.tsx';
import { meshTask, type MeshAsset } from './mesh.ts';
import Preview from './Preview.tsx';
import { sceneTask } from './scene.ts';
import { sequenceTask } from './sequence.ts';
import { readReference, type Reference } from './references.ts';
import { reviewDraft } from './review.ts';
import { isAnimated, isMeshDoc, stepNote, type Connector, type Step } from './steps.ts';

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
  connectors: 'cs-motion.generator.connectors',
  transport: 'cs-motion.generator.blender-transport',
  pending: 'cs-motion.generator.blender-pending',
};
const SCENE_EXAMPLES = [
  'a windmill with four sails',
  'a small red car',
  'a robot with jointed arms',
  'a sun with three planets',
  'a helicopter on a landing pad',
  'a lighthouse on a rocky island',
  'a wooden treasure chest',
  'a desk with a lamp and a laptop',
];
const ANIMATION_EXAMPLES = [
  'turn the moving parts slowly',
  'drive forward while the wheels spin',
  'wave the right arm three times',
  'open the lid, pause, then close it',
  'circle the camera around it once',
];
const LIGHTING_EXAMPLES = [
  'warm sunset light from the left',
  'night, lit by one flickering lamp',
  'a spotlight that sweeps across it',
  'daylight fading to dusk',
  'red and blue police lights flashing',
];

/** The page's steps: the three a connector runs, and lighting, which the language model does on its own. */
type PageStep = Step | 'light';
/** The page's steps, plus the TRELLIS panel's own first step: stage and animate a mesh at once. */
type RunStep = PageStep | 'mesh';
/** Where a scene starts. A picture goes through TRELLIS.2, its own workflow; Shapes and Blender are connectors of a step. */
type Build = 'scene' | 'trellis';

interface Version {
  id: string;
  prompt: string;
  refine: boolean;
  /** This version rewrote only the animation timeline and kept every object fixed. */
  sequence?: boolean;
  /** Which step made it. Missing on versions saved before the steps were separate. */
  kind?: PageStep;
  /** Which connector ran the step. Missing means Shapes. */
  connector?: Connector;
  /** Missing on versions saved before engines could be chosen: those came from Ollama. */
  engine?: Engine;
  /** Set when the scene holds a model file (Blender, TRELLIS.2 or imported) instead of parts. */
  asset?: MeshAsset;
  model: string;
  doc: SceneDoc;
  attempts: { n: number; mode?: Attempt['mode']; ok: boolean; tokens: number; seconds: number; cost?: number; fixes: string[]; errors: string[]; problems: string[]; output: string }[];
  salvaged: string[];
  /** How a Blender step went: its tool log, time and cost, and what happened to the scene around the model. */
  blender?: { log: LogLine[]; said: string; seconds: number; cost?: number; transport: BuildTransport; file: string; notes: string[] };
  created: number;
}

interface Running {
  step: RunStep; connector: Connector; started: number;
  // Shapes
  attempt: number; mode: Attempt['mode']; repair: boolean; tokens: number; reasoning: number; thinking: boolean;
  // Blender
  phase?: string; log?: LogLine[]; said?: string;
}

/** A Blender step in flight, remembered so a reloaded page can pick it back up. */
type Pending = PendingStep & { engine: Engine; model: string; transport: BuildTransport };

const store = {
  get<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } },
  set(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is a convenience */ } },
  drop(key: string) { try { localStorage.removeItem(key); } catch { /* a convenience */ } },
};
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'model';
const summarize = (a: Attempt): Version['attempts'][number] => ({
  n: a.n, mode: a.mode, ok: a.ok, tokens: a.stats?.evalCount ?? 0, seconds: a.stats?.totalSeconds ?? 0, cost: a.stats?.cost,
  fixes: a.fixes, errors: a.errors.map(e => `${e.path}: ${e.message}`), problems: a.problems, output: a.output,
});
const claudeLabel = (id: string) => `Claude ${CLAUDE_MODELS.find(m => m.id === id)?.label ?? id}`;
const codexLabel = (id: string) => id === CODEX_DEFAULT_MODEL ? 'Codex default' : `Codex ${id}`;
const stepOf = (v: Version): PageStep => v.kind ?? (v.sequence ? 'animate' : v.refine ? 'edit' : 'scene');
const connectorOf = (v: Version): Connector => v.connector ?? 'shapes';
/** How the list names where a version came from: its connector, or TRELLIS.2 for a picture's first animation. */
const originOf = (v: Version) => connectorOf(v) === 'blender' ? 'Blender' : v.asset && !v.kind ? 'TRELLIS' : 'Shapes';
const STEP_PREFIX: Record<PageStep, string> = { scene: '', edit: '↳ ', animate: '↳ animate: ', light: '↳ light: ' };
const CONNECTOR_LABEL: Record<Connector, string> = { shapes: 'Shapes', blender: 'Blender' };
const modelLabel = (v: Version) => v.engine === 'claude' ? claudeLabel(v.model) : v.engine === 'codex' ? codexLabel(v.model) : v.model;
/** Solid parts, not counting the groups that hold them or the lights around them. */
const partCount = (doc: SceneDoc) => doc.objects.filter(o => o.type !== 'group' && o.type !== 'light').length;
const lightCount = (doc: SceneDoc) => doc.objects.filter(o => o.type === 'light').length;
/** Something happens over time: the model moves, or its lights change. */
const isTimed = (doc: SceneDoc) => isAnimated(doc) || lightingOf(doc).timeline.length > 0;
const usd = (n: number) => n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`;
const seconds = (s: number) => s >= 90 ? `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s` : `${Math.round(s)}s`;
/** The tab was "shapes", "mesh" or "blender" before Blender became a connector of each step. */
const initialBuild = (): Build => ['mesh', 'trellis'].includes(store.get<string>(KEYS.build, 'scene')) ? 'trellis' : 'scene';

const SHAPES_PHASE: Record<RunStep, string> = { scene: 'Modeling', edit: 'Applying change', animate: 'Animating', light: 'Lighting', mesh: 'Animating' };
const BLENDER_PHASE: Record<Step, string> = { scene: 'Modeling in Blender', edit: 'Changing it in Blender', animate: 'Animating in Blender' };
const idle = (step: RunStep, connector: Connector, extra: Partial<Running> = {}): Running => ({
  step, connector, started: performance.now(), attempt: 1, mode: 'initial', repair: false, tokens: 0, reasoning: 0, thinking: false, ...extra,
});

function Log({ lines }: { lines: LogLine[] }) {
  if (!lines.length) return null;
  return (
    <ol className="blender-log" aria-label="What the model is doing in Blender">
      {lines.map(line => (
        <li key={line.id} className={line.state}>
          <span className="mono">{line.name.replace(/^blender_/, '')}</span>
          {line.detail && <span className="muted small">{line.detail}</span>}
          {!!line.images && <span className="muted small">{line.images} view{line.images === 1 ? '' : 's'}</span>}
        </li>
      ))}
    </ol>
  );
}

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
  // What this Codex sign-in can use, as its CLI lists them; a model it lacks fails the run.
  const [codexModels, setCodexModels] = useState<readonly CodexModel[]>(CODEX_MODELS);
  const [codexEffort, setCodexEffort] = useState<CodexEffort>(() => store.get(KEYS.codexEffort, 'medium'));
  const [prompt, setPrompt] = useState('');
  const [change, setChange] = useState('');
  const [animation, setAnimation] = useState('');
  const [lighting, setLighting] = useState('');
  // Reference pictures, per step: what the scene should look like, what the change should look like, the poses
  // to aim for, the light to match.
  const [refs, setRefs] = useState<Record<PageStep, Reference[]>>({ scene: [], edit: [], animate: [], light: [] });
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
  const [build, setBuild] = useState<Build>(initialBuild);
  const [connectors, setConnectors] = useState<Record<Step, Connector>>(() => ({ scene: 'shapes', edit: 'shapes', animate: 'shapes', ...store.get<Partial<Record<Step, Connector>>>(KEYS.connectors, {}) }));
  const [transport, setTransport] = useState<BuildTransport>(() => {
    // The old Blender panel saved this as plain text ("live"), not JSON; read either.
    try { const raw = localStorage.getItem(KEYS.transport); return raw === 'live' || raw === '"live"' ? 'live' : 'headless'; } catch { return 'headless'; }
  });
  const [blender, setBlender] = useState<BuildStatus | null>(null);
  // Bumped when a Blender step exports a model, so the TRELLIS panel's library picks it up.
  const [built, setBuilt] = useState<{ token: number; name: string | null }>({ token: 0, name: null });
  // A mesh on its turntable, shown until it is animated or a version is picked.
  const [meshPreview, setMeshPreview] = useState<SceneDoc | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const abort = useRef<AbortController | null>(null);
  // The Blender log as it grows, readable when the step ends (state updates are not).
  const blenderLog = useRef<{ lines: LogLine[]; said: string }>({ lines: [], said: '' });

  const active = versions.find(v => v.id === activeId) ?? null;
  const info = models.find(m => m.name === model);
  const connection = engine === 'ollama' ? ollamaConn : engine === 'claude' ? claudeConn : codexConn;
  const modelName = engine === 'ollama' ? model : engine === 'claude' ? claudeModel : codexModel;
  // A model the installed Claude Code is too old for (picked before, or remembered from an update since undone).
  const claudeTooOld = engine === 'claude' && claudeConn.state === 'ok' && !cliAtLeast(claudeConn.version, CLAUDE_MODELS.find(m => m.id === claudeModel)?.minVersion);
  const ready = connection.state === 'ok' && !!modelName && !claudeTooOld;
  const vision = engine !== 'ollama' || !!info?.capabilities.includes('vision');
  const selectedModelLabel = engine === 'ollama' ? model || 'The local model' : engine === 'claude' ? claudeLabel(claudeModel) : codexLabel(codexModel);
  const usesBlender = Object.values(connectors).includes('blender');
  const blenderReady = !!blender?.ready;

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
      const offered = codexModelsOf(status);
      setCodexModels(offered);
      setCodexModel(current => offered.some(m => m.id === current) ? current : CODEX_DEFAULT_MODEL);
      setCodexConn(status.available ? { state: 'ok', version: status.version } : { state: 'down', version: status.version, error: status.error });
    } catch (e) {
      setCodexConn({ state: 'down', error: (e as Error).message });
    }
  }, []);
  const checkBlender = useCallback(async (which: BuildTransport) => {
    setBlender(null);
    try { setBlender(await buildApi.status(0, which)); }
    catch (e) { setBlender({ ready: false, transport: which, problems: [{ message: (e as Error).message }], job: null, last: null }); }
  }, []);
  useEffect(() => { connectOllama(); connectClaude(); connectCodex(); }, [connectOllama, connectClaude, connectCodex]);
  // Asked only once a step uses Blender: for "your open Blender" the check probes its socket.
  useEffect(() => { if (usesBlender) checkBlender(transport); }, [usesBlender, transport, checkBlender]);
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
  useEffect(() => { store.set(KEYS.connectors, connectors); }, [connectors]);
  useEffect(() => { store.set(KEYS.transport, transport); }, [transport]);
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

  const addVersion = useCallback((version: Version) => {
    setVersions(vs => [version, ...vs].slice(0, 20));
    setActiveId(version.id);
    setMeshPreview(null);
    // A change and an animation are one-off requests, so their pictures go with them; the scene's stay.
    if (version.kind === 'animate') { setAnimation(''); setRefs(r => ({ ...r, animate: [] })); }
    else if (version.kind === 'edit') { setChange(''); setRefs(r => ({ ...r, edit: [] })); }
    else if (version.kind === 'light') { setLighting(''); setRefs(r => ({ ...r, light: [] })); }
  }, []);

  /**
   * A step with the Shapes connector, or the lighting step: a language model writes the scene JSON. With
   * `mesh`, it stages a TRELLIS mesh.
   */
  const runShapes = async (text: string, step: RunStep, mesh?: { asset: MeshAsset; image: string | null }) => {
    if (!text.trim() || running || !ready) return;
    if ((step === 'edit' || step === 'animate' || step === 'light') && !active) return;
    if (step === 'mesh' && !mesh) return;
    setError('');
    setLive(null);
    const controller = new AbortController();
    abort.current = controller;
    const request = text.trim();
    const pictures = step !== 'mesh' && vision ? refs[step].map(r => r.data) : [];
    // Animating a model scene keeps animating the same model.
    const asset = step === 'mesh' ? mesh!.asset : step === 'scene' ? undefined : active!.asset;
    const task = step === 'mesh' ? meshTask({ asset: mesh!.asset, prompt: request, current: null, image: mesh!.image })
      : step === 'light' ? lightingTask({ current: active!.doc, prompt: request, images: pictures })
      : step === 'animate' ? sequenceTask({ current: active!.doc, prompt: request, images: pictures, base: asset ? meshTask({ asset, prompt: request, current: active!.doc, image: null }) : undefined })
      : sceneTask({ prompt: request, current: step === 'edit' ? active!.doc : null, images: pictures });
    setRunning(idle(step, 'shapes'));
    try {
      const result = await generateScene({
        client: engine === 'ollama' ? ollama : engine === 'claude' ? new ClaudeCliClient({ effort: claudeEffort }) : new CodexCliClient({ effort: codexEffort }),
        task, model: modelName, prompt: request, repairs, reviews, signal: controller.signal,
        review: doc => reviewDraft(doc, { vision, views, signal: controller.signal }),
        numCtx: engine === 'ollama' ? context : undefined,
        temperature: engine === 'ollama' ? temperature : undefined,
        think: engine === 'ollama' && info?.capabilities.includes('thinking') ? false : undefined,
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
      addVersion({
        id: `${Date.now()}`, prompt: request, refine: step !== 'scene' && step !== 'mesh', ...(step !== 'mesh' && { kind: step }), ...(step === 'animate' && { sequence: true }),
        connector: 'shapes', engine, ...(asset && { asset }), model: modelName, doc: result.doc,
        attempts: result.attempts.map(summarize), salvaged: result.salvaged, created: Date.now(),
      });
    } catch (e) {
      setError(controller.signal.aborted ? 'Stopped.' : (e as Error).message);
    } finally {
      setRunning(null);
      setLive(null);
      abort.current = null;
    }
  };

  /** Follow a Blender step (just started, or picked back up after a reload) and file what it exported. */
  const followBlender = useCallback(async (pending: Pending, from: Version | null, controller: AbortController) => {
    blenderLog.current = { lines: [], said: '' };
    setRunning(r => r && { ...r, phase: BLENDER_PHASE[pending.step], log: [] });
    const onEvent = (e: AgentEvent) => {
      const current = blenderLog.current;
      current.lines = logEvent(current.lines, e);
      if (e.type === 'text' && e.text.trim()) current.said = e.text.trim();
      setRunning(r => r && { ...r, log: current.lines, said: current.said });
    };
    try {
      const result = await finishBlenderStep({ jobId: pending.jobId, step: pending.step, previous: from && { doc: from.doc, asset: from.asset }, signal: controller.signal, onEvent });
      addVersion({
        id: `${Date.now()}`, prompt: pending.prompt, refine: pending.step !== 'scene', kind: pending.step, ...(pending.step === 'animate' && { sequence: true }),
        connector: 'blender', engine: pending.engine, asset: result.asset, model: pending.model, doc: result.doc, attempts: [], salvaged: [],
        blender: {
          log: blenderLog.current.lines, said: blenderLog.current.said, seconds: result.done.seconds, ...(result.done.cost !== undefined && { cost: result.done.cost }),
          transport: pending.transport, file: result.mesh.src, notes: result.notes,
        },
        created: Date.now(),
      });
      setBuilt(b => ({ token: b.token + 1, name: result.mesh.name }));
    } finally {
      // Finished or failed: nothing is left to pick up. An abort is either Stop, which cancels the build and
      // forgets it itself, or the page going away, when the build carries on and a reload picks it up.
      if (!controller.signal.aborted) store.drop(KEYS.pending);
    }
  }, [addVersion]);

  /** A step with the Blender connector: the selected engine drives Blender through MCP and exports a model file. */
  const runBlender = async (text: string, step: Step) => {
    const from = step === 'scene' ? null : active;
    if (!text.trim() || running || !ready || !blenderReady || (step !== 'scene' && !from)) return;
    setError('');
    const controller = new AbortController();
    abort.current = controller;
    const request = text.trim();
    setRunning(idle(step, 'blender', { phase: from && !from.asset ? 'Exporting the scene for Blender' : 'Starting Blender', log: [] }));
    try {
      const base = from ? await baseFor(from) : undefined;
      if (controller.signal.aborted) throw new Error('Stopped.');
      const settings: BlenderSettings = {
        engine, model: modelName, transport, vision,
        ...(engine === 'claude' && { effort: claudeEffort }), ...(engine === 'codex' && { effort: codexEffort }), ...(engine === 'ollama' && { numCtx: context }),
      };
      const job = await startBlenderStep({ step, prompt: request, base, settings, images: vision ? refs[step].map(r => r.data) : [] });
      const pending: Pending = { jobId: job.id, step, prompt: request, ...(from && { from: from.id }), ...(base && { base }), engine, model: modelName, transport };
      store.set(KEYS.pending, pending);
      await followBlender(pending, from, controller);
    } catch (e) {
      setError(controller.signal.aborted ? 'Stopped. The Blender build was cancelled.' : (e as Error).message);
    } finally {
      setRunning(null);
      abort.current = null;
    }
  };

  // A Blender step keeps running in the dev server when the page reloads: pick it back up.
  useEffect(() => {
    const pending = store.get<Pending | null>(KEYS.pending, null);
    if (!pending) return;
    const from = pending.from ? store.get<Version[]>(KEYS.versions, []).find(v => v.id === pending.from) ?? null : null;
    const controller = new AbortController();
    abort.current = controller;
    setRunning(idle(pending.step, 'blender', { phase: BLENDER_PHASE[pending.step], log: [] }));
    let unmounted = false;
    followBlender(pending, from, controller)
      .catch(e => { if (!controller.signal.aborted) setError((e as Error).message); })
      .finally(() => { if (!unmounted) { setRunning(null); abort.current = null; } });
    return () => { unmounted = true; controller.abort(); };
  }, [followBlender]);

  const run = (text: string, step: Step) => connectors[step] === 'blender' ? runBlender(text, step) : runShapes(text, step);
  const stop = () => {
    // Only a build this page started is cancelled: before it starts (while the scene exports), there is none,
    // and the server's one build slot may belong to someone else, such as `npm run model`.
    if (running?.connector === 'blender' && store.get<Pending | null>(KEYS.pending, null)) {
      buildApi.cancel().catch(() => undefined);
      store.drop(KEYS.pending);
    }
    abort.current?.abort();
  };

  /** Add pictures to a step: from the file picker, a drop, or a paste. Anything past the limit is left out. */
  const addRefs = async (step: PageStep, files: FileList | File[] | null | undefined) => {
    const list = [...(files ?? [])].filter(f => f.type.startsWith('image/'));
    if (!list.length) return;
    const room = MAX_REFERENCES - refs[step].length;
    if (room <= 0) { setError(`A step takes at most ${MAX_REFERENCES} reference pictures.`); return; }
    const read = await Promise.allSettled(list.slice(0, room).map(readReference));
    const added = read.flatMap(r => r.status === 'fulfilled' ? [r.value] : []);
    const failed = read.flatMap(r => r.status === 'rejected' ? [(r.reason as Error).message] : []);
    setRefs(r => ({ ...r, [step]: [...r[step], ...added].slice(0, MAX_REFERENCES) }));
    if (failed.length || list.length > room) setError([...failed, ...(list.length > room ? [`Only ${MAX_REFERENCES} reference pictures fit; ${list.length - room} left out.`] : [])].join(' '));
  };
  const dropRefs = (step: PageStep) => ({
    onDragOver: (e: DragEvent) => { if (active || step === 'scene') e.preventDefault(); },
    onDrop: (e: DragEvent) => { if (!(active || step === 'scene')) return; e.preventDefault(); addRefs(step, e.dataTransfer.files); },
  });
  const pasteRefs = (step: PageStep) => (e: ClipboardEvent) => { if (e.clipboardData.files.length) { e.preventDefault(); addRefs(step, e.clipboardData.files); } };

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
  // The Blender a running step actually uses: the one it was started with, which a reload remembers.
  const runningTransport = store.get<Pending | null>(KEYS.pending, null)?.transport ?? transport;
  const animated = !!active && isAnimated(active.doc);
  const lit = !!active && isLit(lightingOf(active.doc));
  const activeIsMesh = !!active && (!!active.asset || isMeshDoc(active.doc));
  const stats = active && !running ? compile(active.doc) : null;
  const totalCost = (active?.attempts.reduce((sum, a) => sum + (a.cost ?? 0), 0) ?? 0) + (active?.blender?.cost ?? 0);
  const engineName = engine === 'ollama' ? 'Ollama' : engine === 'claude' ? 'Claude Code' : 'Codex CLI';
  const phase = !running ? ''
    : running.connector === 'blender' ? running.phase ?? 'Blender'
    : running.thinking ? 'Thinking' : running.mode === 'review' ? `Reviewing draft (pass ${running.attempt})` : running.repair ? `Repairing (attempt ${running.attempt})` : SHAPES_PHASE[running.step];
  const setConnector = (step: Step, c: Connector) => setConnectors(cs => ({ ...cs, [step]: c }));
  const keys = (fn: () => void) => (e: KeyboardEvent) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); fn(); } };

  const blenderSetup = blender && !blender.ready && (
    <div className="mesh-setup">
      <strong>{transport === 'live' ? 'Your open Blender is not reachable' : 'Blender is not ready'}</strong>
      {blender.problems.map((problem, i) => (
        <div key={i} className="mesh-problem">
          <p>{problem.message}{problem.link && <> <a href={problem.link} target="_blank" rel="noreferrer">Downloads ↗</a></>}</p>
          {problem.fix && <code>{problem.fix}</code>}
        </div>
      ))}
      <p className="muted">{transport === 'live' ? 'Open Blender and start its MCP add-on, or switch the Blender bar above to Headless.' : 'It runs in the background; no Blender window opens.'}</p>
      <button className="btn compact" onClick={() => checkBlender(transport)}>Check again</button>
    </div>
  );

  /** The heading of a step, with the connector that will run it. */
  const stepHead = (step: Step, n: number | null, title: string) => (
    <div className="gen-step-head">
      <h2 className="gen-step">{n !== null && <span>{n}</span>}{title}</h2>
      <div className="segmented mini" role="radiogroup" aria-label={`${title} with`}>
        {(['shapes', 'blender'] as const).map(c => (
          <button key={c} role="radio" aria-checked={connectors[step] === c} className={connectors[step] === c ? 'on' : ''} disabled={!!running}
            onClick={() => setConnector(step, c)}
            title={c === 'shapes' ? 'The language model writes the scene as parts and a timeline' : 'The language model works in Blender through MCP tools and exports a model file'}>
            {CONNECTOR_LABEL[c]}
          </button>
        ))}
      </div>
    </div>
  );

  /** What the step's connector will do with the current version, and what is missing to run it. */
  const stepFooter = (step: Step, current: Version | null): ReactNode => (
    <>
      {(step === 'scene' || current) && <p className="muted small">
        {stepNote(step, connectors[step], current && { doc: current.doc, asset: current.asset })}
        {connectors[step] === 'blender' && (transport === 'live'
          ? ` It happens in your open Blender, in a scene named “CS Motion”${step === 'scene' ? '' : ' that the current scene is imported into'}, so you can watch it and keep editing by hand afterwards.`
          : ' It happens in a headless Blender, with no window: switch the Blender bar to “Your open Blender” to watch it.')}
      </p>}
      {connectors[step] === 'blender' && blenderSetup}
    </>
  );

  /** A step's reference pictures: thumbnails to remove, and a picker that takes several at once. */
  const references = (step: PageStep, purpose: string) => (
    <div className="gen-image gen-refs" aria-label={`${{ scene: 'Scene', edit: 'Edit', animate: 'Animation', light: 'Lighting' }[step]} reference pictures`}>
      {refs[step].map(r => (
        <div key={r.id} className="gen-ref">
          <img src={r.url} alt={r.name} title={r.name} />
          <button className="gen-ref-remove" aria-label={`Remove ${r.name}`} disabled={!!running}
            onClick={() => setRefs(all => ({ ...all, [step]: all[step].filter(x => x.id !== r.id) }))}>×</button>
        </div>
      ))}
      {refs[step].length < MAX_REFERENCES && (
        <label className={`btn ghost${vision && !running ? '' : ' disabled'}`}
          title={vision ? `${purpose}. Several at once, up to ${MAX_REFERENCES}; you can also drop or paste pictures here` : 'Choose a vision model (for example qwen3-vl), Claude or Codex to use pictures'}>
          {refs[step].length ? 'Add…' : 'Reference images…'}
          <input type="file" multiple accept="image/png,image/jpeg,image/webp" disabled={!vision || !!running} hidden
            onChange={e => { addRefs(step, e.target.files); e.target.value = ''; }} />
        </label>
      )}
      {refs[step].length > 0 && !vision && <span className="muted small">This model can't see pictures; they will be ignored.</span>}
    </div>
  );

  /** The step's button, or the way to stop it while it runs. */
  const stepActions = (step: PageStep, label: string, enabled: boolean, onRun: () => void, primary: boolean, kbd = false) => {
    const blenderStep = step !== 'light' && connectors[step] === 'blender';
    return (
      <div className="gen-actions">
        {running?.step === step ? <button className="btn" onClick={stop}>{running.connector === 'blender' ? 'Cancel Blender build' : 'Stop'}</button>
          : <button className={`btn${primary ? ' primary' : ''}`} disabled={!enabled || !ready || !!running || (blenderStep && !blenderReady)} onClick={onRun}>{label}{kbd && <kbd>⌘↵</kbd>}</button>}
      </div>
    );
  };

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
      {engine === 'ollama' && <label className="gen-row">Context
        <select aria-label="Ollama context" value={context} onChange={e => setContext(Number(e.target.value))}>
          <option value={16384}>16K</option><option value={32768}>32K</option><option value={65536}>64K</option>
        </select><span /></label>}

      <h3 className="gen-settings-head">Shapes</h3>
      <label className="gen-row">Repair attempts <input type="range" min={0} max={4} step={1} value={repairs} onChange={e => setRepairs(Number(e.target.value))} /><output>{repairs}</output></label>
      <label className="gen-row">Quality reviews <input type="range" min={0} max={5} step={1} value={reviews} onChange={e => setReviews(Number(e.target.value))} /><output>{reviews}</output></label>
      <label className="gen-row"><input type="checkbox" checked={views} onChange={e => setViews(e.target.checked)} /> Send orthographic views (exact silhouettes, several times the tokens of the table)</label>
      <p className="muted small">Errors are sent back for repair. Each quality review inspects a storyboard when the model supports vision, then asks the same engine to revise the valid draft; text-only models receive the geometry and timed motion report. A revision that stages worse than the draft it was given is discarded.</p>

      {engine === 'claude' && <p className="muted small">Claude runs through your Claude Code sign-in. Each run counts toward your plan's usage, or is billed to your API key.</p>}
      {engine === 'codex' && <p className="muted small">Codex runs through your Codex CLI sign-in. Each run uses your plan or API billing.</p>}
    </details>
  );

  return (
    <div className="gen">
      <header className="topbar">
        <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>CS Motion</div>
        <nav className="gen-nav" aria-label="Sections">
          <a href="/">Studio</a>
          <a href="/generate.html" aria-current="page">Generate</a>
          <a href="/storyboard.html">Storyboard</a>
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
              {CLAUDE_MODELS.map(m => {
                const supported = cliAtLeast(claudeConn.version, m.minVersion);
                return <option key={m.id} value={m.id} disabled={!supported}>{m.label} · {supported ? m.note : `needs Claude Code ${m.minVersion}+`}</option>;
              })}
            </select>
          ) : (
            <select aria-label="Codex model" value={codexModel} onChange={e => setCodexModel(e.target.value)} disabled={!!running}>
              {codexModels.map(m => <option key={m.id} value={m.id} title={m.note}>{m.label}{m.note ? ` · ${m.note}` : ''}</option>)}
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
        {claudeTooOld && (
          <div className="gen-alert">
            <strong>{claudeLabel(claudeModel)} needs a newer Claude Code.</strong>
            <p>You have {claudeConn.version}; it needs {CLAUDE_MODELS.find(m => m.id === claudeModel)?.minVersion} or newer. Run <code>claude update</code>, then retry, or pick another model.</p>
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
          <span className="gen-label">Start from</span>
          <div className="segmented" role="radiogroup" aria-label="Start from">
            <button role="radio" aria-checked={build === 'scene'} className={build === 'scene' ? 'on' : ''} disabled={!!running} onClick={() => { setBuild('scene'); setMeshPreview(null); }}
              title="Describe a scene, then change and animate it, with Shapes or Blender at each step">A prompt</button>
            <button role="radio" aria-checked={build === 'trellis'} className={build === 'trellis' ? 'on' : ''} disabled={!!running} onClick={() => setBuild('trellis')}
              title="TRELLIS.2 builds a textured mesh from a picture; the language model stages and animates it">A picture · TRELLIS.2</button>
          </div>
        </div>

        {usesBlender && (
          <div className="gen-blender-bar">
            <span className="gen-label">Blender</span>
            <div className="segmented" role="radiogroup" aria-label="Which Blender">
              <button role="radio" aria-checked={transport === 'headless'} className={transport === 'headless' ? 'on' : ''} disabled={!!running}
                onClick={() => setTransport('headless')} title="This server starts Blender in the background; no window opens">Headless</button>
              <button role="radio" aria-checked={transport === 'live'} className={transport === 'live' ? 'on' : ''} disabled={!!running}
                onClick={() => setTransport('live')} title="A Blender you have open, through its MCP add-on. The model builds in a scene named CS Motion, and you watch it happen">Your open Blender</button>
            </div>
            <span className={`gen-conn ${!blender ? 'checking' : blender.ready ? 'ok' : 'down'}`}>
              {!blender ? 'Checking…' : blender.ready ? `Blender ${blender.version ?? ''}`.trim() : 'Not ready'}
            </span>
          </div>
        )}

        {build === 'trellis' && (
          <MeshPanel engineReady={ready} engineLabel={selectedModelLabel} vision={vision}
            showBuild refreshToken={built.token} selectName={built.name}
            busy={running?.step === 'mesh'} onPreview={showMesh} onAnimate={(asset, text, picture) => runShapes(text, 'mesh', { asset, image: picture })}
            onStop={stop} />
        )}

        {build === 'scene' && <section className="gen-section" {...dropRefs('scene')}>
          {stepHead('scene', 1, 'Scene')}
          <label className="gen-label" htmlFor="gen-prompt">Describe the scene</label>
          <textarea id="gen-prompt" rows={4} value={prompt} placeholder="a windmill with four sails on a grassy hill"
            onChange={e => setPrompt(e.target.value)} onKeyDown={keys(() => run(prompt, 'scene'))} onPaste={pasteRefs('scene')} />
          <div className="gen-chips" aria-label="Scene examples">
            {SCENE_EXAMPLES.map(x => <button key={x} className="chip" onClick={() => setPrompt(x)}>{x}</button>)}
          </div>
          {references('scene', 'Used as the reference for parts, proportions and colors')}
          {stepFooter('scene', null)}
          {stepActions('scene', connectors.scene === 'blender' ? 'Build in Blender' : 'Generate scene', !!prompt.trim(), () => run(prompt, 'scene'), true, true)}
        </section>}

        {(build === 'scene' || active) && (
          <section className={`gen-section${active ? '' : ' locked'}`} {...dropRefs('edit')}>
            {stepHead('edit', build === 'scene' ? 2 : null, 'Edit')}
            <label className="gen-label" htmlFor="gen-change">Change the scene</label>
            <textarea id="gen-change" rows={2} value={change} disabled={!active}
              placeholder={!active ? 'Generate a scene first' : connectors.edit === 'blender' ? 'bevel the edges and add a stone base' : activeIsMesh ? 'add a small fence around it' : 'make the sails red and add a small fence'}
              onChange={e => setChange(e.target.value)} onKeyDown={keys(() => run(change, 'edit'))} onPaste={pasteRefs('edit')} />
            {active && references('edit', 'Shows how the changed parts should look')}
            {stepFooter('edit', active)}
            {stepActions('edit', connectors.edit === 'blender' ? 'Change in Blender' : 'Apply change', !!active && !!change.trim(), () => run(change, 'edit'), false)}
          </section>
        )}

        {(build === 'scene' || active) && (
          <section className={`gen-section${active ? '' : ' locked'}`} {...dropRefs('animate')}>
            {stepHead('animate', build === 'scene' ? 3 : null, 'Animate')}
            <label className="gen-label" htmlFor="gen-animation">{animated ? 'Change the animation' : 'Describe the animation'}</label>
            <textarea id="gen-animation" rows={3} value={animation} disabled={!active}
              placeholder={!active ? 'Generate a scene first' : animated ? 'keep the entrance, make the main action faster, then add a final spin' : 'the sails turn slowly while the camera circles once'}
              onChange={e => setAnimation(e.target.value)} onKeyDown={keys(() => run(animation, 'animate'))} onPaste={pasteRefs('animate')} />
            {active && !animated && <div className="gen-chips" aria-label="Animation examples">
              {ANIMATION_EXAMPLES.map(x => <button key={x} className="chip" onClick={() => setAnimation(x)}>{x}</button>)}
            </div>}
            {active && references('animate', 'Shows the poses or motion to aim for')}
            {stepFooter('animate', active)}
            {stepActions('animate', connectors.animate === 'blender' ? 'Animate in Blender' : animated ? 'Update animation' : 'Animate', !!active && !!animation.trim(), () => run(animation, 'animate'), true)}
          </section>
        )}

        {(build === 'scene' || active) && (
          <section className={`gen-section${active ? '' : ' locked'}`} {...dropRefs('light')}>
            <div className="gen-step-head">
              <h2 className="gen-step">{build === 'scene' && <span>4</span>}Lighting</h2>
            </div>
            <label className="gen-label" htmlFor="gen-lighting">{lit ? 'Change the lighting' : 'Describe the lighting'}</label>
            <textarea id="gen-lighting" rows={2} value={lighting} disabled={!active}
              placeholder={!active ? 'Generate a scene first' : lit ? 'later in the evening, and the lamp flickers' : 'warm sunset from the left; the lamp switches on at the end'}
              onChange={e => setLighting(e.target.value)} onKeyDown={keys(() => runShapes(lighting, 'light'))} onPaste={pasteRefs('light')} />
            {active && !lit && <div className="gen-chips" aria-label="Lighting examples">
              {LIGHTING_EXAMPLES.map(x => <button key={x} className="chip" onClick={() => setLighting(x)}>{x}</button>)}
            </div>}
            {active && references('light', 'Shows the lighting to match: its direction, colors and mood')}
            {active && <p className="muted small">
              {lit ? 'Replaces the scene\'s lighting: the stage light, its lights and their animation. ' : 'Sets the stage light and places lights around the scene, animated in time with its motion. '}
              {activeIsMesh ? 'The model file and its motion stay exactly as they are.' : 'The parts and their motion stay exactly as they are.'}
            </p>}
            {stepActions('light', lit ? 'Update lighting' : 'Light scene', !!active && !!lighting.trim(), () => runShapes(lighting, 'light'), false)}
          </section>
        )}

        <section className="gen-section">{settings}</section>

        <section className="gen-section grow">
          <h2 className="gen-label">Versions</h2>
          {!versions.length && <p className="muted small">Every step's result is kept here in this browser. Pick one to change or animate it from there.</p>}
          <ul className="gen-versions">
            {versions.map(v => (
              <li key={v.id}>
                <button className={v.id === activeId ? 'selected' : ''} onClick={() => { setActiveId(v.id); setMeshPreview(null); }}>
                  <span className="v-title">{STEP_PREFIX[stepOf(v)]}{v.prompt}</span>
                  <span className="muted mono">
                    <span className={`v-origin ${originOf(v).toLowerCase()}`}>{originOf(v)}</span>{' '}
                    {modelLabel(v)} · {v.asset ? 'model file' : `${partCount(v.doc)} parts`}{lightCount(v.doc) ? ` · ${lightCount(v.doc)} light${lightCount(v.doc) === 1 ? '' : 's'}` : ''} · {isTimed(v.doc) ? `${v.doc.timeline.length} steps` : 'still'}
                    {v.blender ? ` · ${v.blender.log.length} tool calls` : ` · ${v.attempts.length} attempt${v.attempts.length === 1 ? '' : 's'}`}{v.salvaged.length ? ' · salvaged' : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {versions.length > 0 && <button className="linklike small" disabled={!!running} onClick={() => { setVersions([]); setActiveId(null); setMeshPreview(null); }}>Clear versions</button>}
        </section>
      </aside>

      <main className="gen-main">
        <Preview doc={shown} building={!!running && running.connector === 'shapes'} playKey={meshPreview && !live ? `mesh-${previewKey}` : activeId ?? ''} />
        {running && (
          <div className="gen-progress" role="status">
            <span className="spinner" aria-hidden="true" />
            {running.connector === 'blender'
              ? <>{phase} ({runningTransport === 'live' ? 'your open Blender' : 'headless'}) · {running.log?.length ?? 0} tool call{running.log?.length === 1 ? '' : 's'} · {seconds(elapsed)}{running.log?.length ? ` · ${running.log.at(-1)!.name.replace(/^blender_/, '')}` : ''}</>
              : <>{phase} · {running.thinking ? running.reasoning : running.tokens} tokens · {elapsed.toFixed(0)}s{live && ` · ${live.objects.length} parts so far`}</>}
          </div>
        )}
        {error && <div className="gen-error" role="alert">{error}</div>}
      </main>

      <aside className="gen-details" aria-label="Result">
        {running?.connector === 'blender' && (
          <section className="gen-section">
            <h2 className="gen-label">In Blender now</h2>
            <p className="muted small">{selectedModelLabel} writes Python against {runningTransport === 'live' ? 'your open Blender, in its CS Motion scene' : 'a headless Blender, with no window'}, renders what it built, fixes it and exports a model file.</p>
            <Log lines={running.log ?? []} />
            {running.said && <p className="muted small">{running.said}</p>}
          </section>
        )}
        {!active && !running && <p className="muted">Generate a scene to see how it was built.</p>}
        {active && (
          <>
            <section className="gen-section">
              <h2 className="gen-title">{active.doc.title}</h2>
              <p className="muted small">{originOf(active)} · {modelLabel(active)} · {new Date(active.created).toLocaleTimeString()}{totalCost > 0 ? ` · ${usd(totalCost)}` : ''}</p>
              {stats && <dl className="gen-stats">
                <div><dt>{active.asset ? 'Clips' : 'Parts'}</dt><dd>{active.asset ? active.asset.clips?.length ?? 0 : partCount(active.doc)}</dd></div>
                <div><dt>{lit ? 'Lights' : 'Groups'}</dt><dd>{lit ? lightCount(active.doc) : active.doc.objects.filter(o => o.type === 'group').length}</dd></div>
                <div><dt>Steps</dt><dd>{isTimed(active.doc) ? active.doc.timeline.length : 0}</dd></div>
                <div><dt>Length</dt><dd>{isTimed(active.doc) ? `${stats.duration.toFixed(1)}s` : 'still'}</dd></div>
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
              {active.blender ? (
                <>
                  <p className="muted small">
                    In {active.blender.transport === 'live' ? 'your open Blender' : 'a headless Blender'}, {seconds(active.blender.seconds)}{active.blender.cost ? ` · ${usd(active.blender.cost)}` : ''}.
                    {' '}Exported <span className="mono">{active.blender.file}</span>{active.asset?.clips?.length ? ` with ${active.asset.clips.map(c => `“${c.name}” (${c.duration}s)`).join(', ')}` : ', with no clips'}.
                  </p>
                  {active.blender.notes.map((n, i) => <p key={i} className="muted small">{n}</p>)}
                  {active.blender.said && <p className="muted small">{active.blender.said}</p>}
                  <details><summary className="small">{active.blender.log.length} tool calls</summary><Log lines={active.blender.log} /></details>
                </>
              ) : (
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
              )}
              {active.salvaged.length > 0 && <p className="muted small">Removed to make it usable: {active.salvaged.join(', ')}.</p>}
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
