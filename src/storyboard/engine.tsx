// Choosing who does the writing or building on the storyboard page: Claude Code, Codex, Gemini or a local Ollama model,
// with its model and effort. The choice is remembered, and each engine is checked once so the picker can say
// which are usable before a run fails on one.
import { tr } from '../i18n/index.ts';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { CLAUDE_EFFORTS, CLAUDE_MODELS, ClaudeCliClient, cliAtLeast } from '../agents/claude.ts';
import { CODEX_DEFAULT_MODEL, CODEX_EFFORTS, CODEX_MODELS, CodexCliClient, codexModelsOf, type CodexModel } from '../agents/codex.ts';
import { GEMINI_DEFAULT_MODEL, GEMINI_MODELS, GeminiCliClient } from '../agents/gemini.ts';
import { OllamaClient, pickDefaultModel, type OllamaModel } from '../agents/ollama.ts';
import type { ShotEngine } from './api.ts';

interface Connection { state: 'checking' | 'ok' | 'down'; version?: string; error?: string }

export const ENGINE_LABEL: Record<ShotEngine, string> = { claude: 'Claude', codex: 'Codex', gemini: 'Gemini', ollama: 'Local' };

const KEYS = {
  engine: 'cs-motion.storyboard.engine',
  claudeModel: 'cs-motion.storyboard.claude-model',
  claudeEffort: 'cs-motion.storyboard.claude-effort',
  codexModel: 'cs-motion.storyboard.codex-model',
  codexEffort: 'cs-motion.storyboard.codex-effort',
  geminiModel: 'cs-motion.storyboard.gemini-model',
  ollamaModel: 'cs-motion.storyboard.ollama-model',
};
export const store = {
  get<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } },
  set(key: string, value: unknown) { try { if (value === '') localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* a convenience */ } },
};

// One choice for the whole app: every run reads it, and the top bar's picker sets it.
interface Shared { engine: ShotEngine; claudeModel: string; claudeEffort: string; codexModel: string; codexEffort: string; geminiModel: string; ollamaModel: string; }
const read = (): Shared => ({
  engine: store.get(KEYS.engine, 'claude'), claudeModel: store.get(KEYS.claudeModel, 'opus'), claudeEffort: store.get(KEYS.claudeEffort, 'medium'),
  codexModel: store.get(KEYS.codexModel, CODEX_DEFAULT_MODEL), codexEffort: store.get(KEYS.codexEffort, 'medium'),
  geminiModel: store.get(KEYS.geminiModel, GEMINI_DEFAULT_MODEL), ollamaModel: store.get(KEYS.ollamaModel, ''),
});
const shared = (() => {
  let state = read();
  const listeners = new Set<() => void>();
  const put = <K extends keyof Shared>(k: K) => (v: Shared[K] | ((cur: Shared[K]) => Shared[K])) => {
    const next = typeof v === 'function' ? (v as (cur: Shared[K]) => Shared[K])(state[k]) : v;
    if (next === state[k]) return;
    state = { ...state, [k]: next };
    store.set(KEYS[k], next);
    listeners.forEach(l => l());
  };
  // Another tab changed it.
  if (typeof window !== 'undefined') window.addEventListener('storage', e => { if (e.key?.startsWith('cs-motion.storyboard.')) { state = read(); listeners.forEach(l => l()); } });
  return {
    get: () => state,
    subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
    setEngine: put('engine'), setClaudeModel: put('claudeModel'), setClaudeEffort: put('claudeEffort'), setCodexModel: put('codexModel'), setCodexEffort: put('codexEffort'), setGeminiModel: put('geminiModel'), setOllamaModel: put('ollamaModel'),
  };
})();

export interface EngineChoice {
  engine: ShotEngine;
  model: string;
  /** Claude or Codex reasoning effort. */
  effort?: string;
  /** Whether the chosen model can look at pictures (always, for Claude and Codex). */
  vision: boolean;
  /** Usable now: connected, a model picked, and a Claude Code new enough for it. */
  ready: boolean;
  picker: PickerState;
}

interface PickerState {
  engine: ShotEngine; setEngine(e: ShotEngine): void;
  claudeModel: string; setClaudeModel(m: string): void;
  claudeEffort: string; setClaudeEffort(e: string): void;
  codexModel: string; setCodexModel(m: string): void;
  codexEffort: string; setCodexEffort(e: string): void;
  codexModels: readonly CodexModel[];
  geminiModel: string; setGeminiModel(m: string): void;
  ollamaModel: string; setOllamaModel(m: string): void;
  ollamaModels: OllamaModel[];
  connection: Connection;
  claudeTooOld: boolean;
  /** Only tool-calling Ollama models are offered. */
  tools: boolean;
}

/** `tools`: the run calls tools (a shot build), so only Ollama models that make tool calls will do. */
export function useEngine({ tools }: { tools: boolean }): EngineChoice {
  const { engine, claudeModel, claudeEffort, codexModel, codexEffort, geminiModel, ollamaModel } = useSyncExternalStore(shared.subscribe, shared.get);
  const { setEngine, setClaudeModel, setClaudeEffort, setCodexModel, setCodexEffort, setGeminiModel, setOllamaModel } = shared;
  // What this Codex sign-in can use, as its CLI lists them; a model it lacks fails the run.
  const [codexModels, setCodexModels] = useState<readonly CodexModel[]>(CODEX_MODELS);
  const [ollamaModels, setOllamaModels] = useState<OllamaModel[]>([]);
  const [conn, setConn] = useState<Record<ShotEngine, Connection>>({ claude: { state: 'checking' }, codex: { state: 'checking' }, gemini: { state: 'checking' }, ollama: { state: 'checking' } });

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
    check('gemini', async () => { const s = await new GeminiCliClient().status(); return s.available ? { state: 'ok', version: s.version } : { state: 'down', error: s.error }; });
    check('ollama', async () => {
      const client = new OllamaClient(), models = (await client.models()).filter(m => !tools || m.capabilities.includes('tools'));
      setOllamaModels(models);
      setOllamaModel(current => models.some(m => m.name === current) ? current : pickDefaultModel(models));
      // MLX models run without Ollama; its version is only shown when it is up.
      const version = await client.version().catch(() => 'MLX only');
      return { state: 'ok', version };
    });
  }, [tools]);

  const model = engine === 'claude' ? claudeModel : engine === 'codex' ? codexModel : engine === 'gemini' ? geminiModel : ollamaModel;
  const connection = conn[engine];
  const claudeTooOld = engine === 'claude' && connection.state === 'ok' && !cliAtLeast(connection.version, CLAUDE_MODELS.find(m => m.id === claudeModel)?.minVersion);
  return {
    engine, model,
    ...(engine === 'claude' && { effort: claudeEffort }), ...(engine === 'codex' && { effort: codexEffort }),
    vision: engine !== 'ollama' || !!ollamaModels.find(m => m.name === model)?.capabilities.includes('vision'),
    ready: connection.state === 'ok' && !!model && !claudeTooOld,
    picker: {
      engine, setEngine, claudeModel, setClaudeModel, claudeEffort, setClaudeEffort, codexModel, setCodexModel, codexEffort, setCodexEffort,
      codexModels, geminiModel, setGeminiModel, ollamaModel, setOllamaModel, ollamaModels, connection, claudeTooOld, tools,
    },
  };
}

/** The engine, model and effort pickers, and why the chosen engine cannot be used when it cannot. */
/** `engines`: the ones this run can use, when not every engine will do. */
export function EnginePicker({ choice, disabled, engines = ['claude', 'codex', 'gemini', 'ollama'] }: { choice: EngineChoice; disabled?: boolean; engines?: readonly ShotEngine[] }) {
  const p = choice.picker, { connection } = p;
  return (
    <>
      <div className="engine">
        <div className="seg-btns" role="radiogroup" aria-label={tr('Engine')}>
          {engines.map(e => <button key={e} type="button" role="radio" aria-checked={p.engine === e} disabled={disabled} onClick={() => p.setEngine(e)}>{ENGINE_LABEL[e]}</button>)}
        </div>
        {p.engine === 'claude' && <>
          <select aria-label={tr('Claude model')} value={p.claudeModel} onChange={e => p.setClaudeModel(e.target.value)} disabled={disabled}>
            {CLAUDE_MODELS.map(m => <option key={m.id} value={m.id} disabled={connection.state === 'ok' && !cliAtLeast(connection.version, m.minVersion)}>{m.label} · {m.note}</option>)}
          </select>
          <select aria-label={tr('Effort')} value={p.claudeEffort} onChange={e => p.setClaudeEffort(e.target.value)} disabled={disabled}>{CLAUDE_EFFORTS.map(v => <option key={v} value={v}>{v} {tr('effort')}</option>)}</select>
        </>}
        {p.engine === 'codex' && <>
          <select aria-label={tr('Codex model')} value={p.codexModel} onChange={e => p.setCodexModel(e.target.value)} disabled={disabled}>{p.codexModels.map(m => <option key={m.id} value={m.id} title={m.note}>{m.label}</option>)}</select>
          <select aria-label={tr('Effort')} value={p.codexEffort} onChange={e => p.setCodexEffort(e.target.value)} disabled={disabled}>{CODEX_EFFORTS.map(v => <option key={v} value={v}>{v} {tr('effort')}</option>)}</select>
        </>}
        {p.engine === 'gemini' && (
          <select aria-label={tr('Gemini model')} value={p.geminiModel} onChange={e => p.setGeminiModel(e.target.value)} disabled={disabled}>{GEMINI_MODELS.map(m => <option key={m.id} value={m.id} title={m.note}>{m.label}</option>)}</select>
        )}
        {p.engine === 'ollama' && (
          <select aria-label={tr('Ollama model')} value={p.ollamaModel} onChange={e => p.setOllamaModel(e.target.value)} disabled={disabled || !p.ollamaModels.length}>
            {!p.ollamaModels.length && <option value="">{p.tools ? tr('No tool-calling models') : tr('No models')}</option>}
            {p.ollamaModels.map(m => <option key={m.name} value={m.name}>{m.name.startsWith('mlx:') ? `${m.name.slice(m.name.lastIndexOf('/') + 1)} · MLX` : m.name}{m.capabilities.includes('vision') ? tr(' · sees') : ''}</option>)}
          </select>
        )}
        <span className={`conn ${connection.state}`} title={connection.error}>
          {connection.state === 'ok' ? `${ENGINE_LABEL[p.engine]} ${connection.version ?? ''}` : connection.state === 'checking' ? tr('Checking…') : `${ENGINE_LABEL[p.engine]} unavailable`}
        </span>
      </div>
      {p.claudeTooOld && <p className="error">{tr('This Claude Code is too old for')} {p.claudeModel}{tr('. Update it, or pick another model.')}</p>}
      {connection.state === 'down' && connection.error && <p className="hint">{connection.error}</p>}
    </>
  );
}

const describe = (c: EngineChoice) => `${ENGINE_LABEL[c.engine]} · ${c.model || 'no model'}${c.effort ? ` · ${c.effort}` : ''}`;

/** The top bar's one picker: the engine, model and effort every run on every page uses. */
export function EngineMenu() {
  const choice = useEngine({ tools: false });
  return (
    <details className="engine-menu">
      <summary title={tr('The engine every run uses')}>{describe(choice)}</summary>
      <div className="engine-menu-panel"><EnginePicker choice={choice} /></div>
    </details>
  );
}

/** What a run will use, in place of a picker beside each action; it is changed in the top bar. */
export function EngineNote({ choice, engines }: { choice: EngineChoice; engines?: readonly ShotEngine[] }) {
  const { connection } = choice.picker, allowed = !engines || engines.includes(choice.engine);
  return (
    <>
      <p className="hint engine-note">{tr('Runs on')} {describe(choice)} {tr('· change it in the top bar')}</p>
      {!allowed && <p className="error">{tr('This run can\'t use')} {ENGINE_LABEL[choice.engine]}{tr('. Pick')} {engines!.map(e => ENGINE_LABEL[e]).join(' or ')} {tr('in the top bar.')}</p>}
      {choice.picker.claudeTooOld && <p className="error">{tr('This Claude Code is too old for')} {choice.model}{tr('. Update it, or pick another model in the top bar.')}</p>}
      {connection.state === 'down' && <p className="error">{ENGINE_LABEL[choice.engine]} {tr('is unavailable')}{connection.error ? `: ${connection.error}` : ''}.</p>}
    </>
  );
}
