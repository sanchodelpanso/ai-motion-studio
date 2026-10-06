// Choosing who does the writing or building on the storyboard page: Claude Code, Codex or a local Ollama model,
// with its model and effort. The choice is remembered, and each engine is checked once so the picker can say
// which are usable before a run fails on one.
import { useEffect, useState } from 'react';
import { CLAUDE_EFFORTS, CLAUDE_MODELS, ClaudeCliClient, cliAtLeast } from '../agents/claude.ts';
import { CODEX_DEFAULT_MODEL, CODEX_EFFORTS, CODEX_MODELS, CodexCliClient, codexModelsOf, type CodexModel } from '../agents/codex.ts';
import { OllamaClient, pickDefaultModel, type OllamaModel } from '../agents/ollama.ts';
import type { ShotEngine } from './api.ts';

interface Connection { state: 'checking' | 'ok' | 'down'; version?: string; error?: string }

export const ENGINE_LABEL: Record<ShotEngine, string> = { claude: 'Claude', codex: 'Codex', ollama: 'Ollama' };

const KEYS = {
  engine: 'cs-motion.storyboard.engine',
  claudeModel: 'cs-motion.storyboard.claude-model',
  claudeEffort: 'cs-motion.storyboard.claude-effort',
  codexModel: 'cs-motion.storyboard.codex-model',
  codexEffort: 'cs-motion.storyboard.codex-effort',
  ollamaModel: 'cs-motion.storyboard.ollama-model',
};
export const store = {
  get<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } },
  set(key: string, value: unknown) { try { if (value === '') localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* a convenience */ } },
};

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
  ollamaModel: string; setOllamaModel(m: string): void;
  ollamaModels: OllamaModel[];
  connection: Connection;
  claudeTooOld: boolean;
  /** Only tool-calling Ollama models are offered. */
  tools: boolean;
}

/** `tools`: the run calls tools (a shot build), so only Ollama models that make tool calls will do. */
export function useEngine({ tools }: { tools: boolean }): EngineChoice {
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

  useEffect(() => { store.set(KEYS.engine, engine); }, [engine]);
  useEffect(() => { store.set(KEYS.claudeModel, claudeModel); }, [claudeModel]);
  useEffect(() => { store.set(KEYS.claudeEffort, claudeEffort); }, [claudeEffort]);
  useEffect(() => { store.set(KEYS.codexModel, codexModel); }, [codexModel]);
  useEffect(() => { store.set(KEYS.codexEffort, codexEffort); }, [codexEffort]);
  useEffect(() => { if (ollamaModel) store.set(KEYS.ollamaModel, ollamaModel); }, [ollamaModel]);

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
      const models = (await client.models()).filter(m => !tools || m.capabilities.includes('tools'));
      setOllamaModels(models);
      setOllamaModel(current => models.some(m => m.name === current) ? current : pickDefaultModel(models));
      return { state: 'ok', version };
    });
  }, [tools]);

  const model = engine === 'claude' ? claudeModel : engine === 'codex' ? codexModel : ollamaModel;
  const connection = conn[engine];
  const claudeTooOld = engine === 'claude' && connection.state === 'ok' && !cliAtLeast(connection.version, CLAUDE_MODELS.find(m => m.id === claudeModel)?.minVersion);
  return {
    engine, model,
    ...(engine === 'claude' && { effort: claudeEffort }), ...(engine === 'codex' && { effort: codexEffort }),
    vision: engine !== 'ollama' || !!ollamaModels.find(m => m.name === model)?.capabilities.includes('vision'),
    ready: connection.state === 'ok' && !!model && !claudeTooOld,
    picker: {
      engine, setEngine, claudeModel, setClaudeModel, claudeEffort, setClaudeEffort, codexModel, setCodexModel, codexEffort, setCodexEffort,
      codexModels, ollamaModel, setOllamaModel, ollamaModels, connection, claudeTooOld, tools,
    },
  };
}

/** The engine, model and effort pickers, and why the chosen engine cannot be used when it cannot. */
/** `engines`: the ones this run can use, when not every engine will do. */
export function EnginePicker({ choice, disabled, engines = ['claude', 'codex', 'ollama'] }: { choice: EngineChoice; disabled?: boolean; engines?: readonly ShotEngine[] }) {
  const p = choice.picker, { connection } = p;
  return (
    <>
      <div className="engine">
        <div className="seg-btns" role="radiogroup" aria-label="Engine">
          {engines.map(e => <button key={e} type="button" role="radio" aria-checked={p.engine === e} disabled={disabled} onClick={() => p.setEngine(e)}>{ENGINE_LABEL[e]}</button>)}
        </div>
        {p.engine === 'claude' && <>
          <select aria-label="Claude model" value={p.claudeModel} onChange={e => p.setClaudeModel(e.target.value)} disabled={disabled}>
            {CLAUDE_MODELS.map(m => <option key={m.id} value={m.id} disabled={connection.state === 'ok' && !cliAtLeast(connection.version, m.minVersion)}>{m.label} · {m.note}</option>)}
          </select>
          <select aria-label="Effort" value={p.claudeEffort} onChange={e => p.setClaudeEffort(e.target.value)} disabled={disabled}>{CLAUDE_EFFORTS.map(v => <option key={v} value={v}>{v} effort</option>)}</select>
        </>}
        {p.engine === 'codex' && <>
          <select aria-label="Codex model" value={p.codexModel} onChange={e => p.setCodexModel(e.target.value)} disabled={disabled}>{p.codexModels.map(m => <option key={m.id} value={m.id} title={m.note}>{m.label}</option>)}</select>
          <select aria-label="Effort" value={p.codexEffort} onChange={e => p.setCodexEffort(e.target.value)} disabled={disabled}>{CODEX_EFFORTS.map(v => <option key={v} value={v}>{v} effort</option>)}</select>
        </>}
        {p.engine === 'ollama' && (
          <select aria-label="Ollama model" value={p.ollamaModel} onChange={e => p.setOllamaModel(e.target.value)} disabled={disabled || !p.ollamaModels.length}>
            {!p.ollamaModels.length && <option value="">{p.tools ? 'No tool-calling models' : 'No models'}</option>}
            {p.ollamaModels.map(m => <option key={m.name} value={m.name}>{m.name}{m.capabilities.includes('vision') ? ' · sees' : ''}</option>)}
          </select>
        )}
        <span className={`conn ${connection.state}`} title={connection.error}>
          {connection.state === 'ok' ? `${ENGINE_LABEL[p.engine]} ${connection.version ?? ''}` : connection.state === 'checking' ? 'Checking…' : `${ENGINE_LABEL[p.engine]} unavailable`}
        </span>
      </div>
      {p.claudeTooOld && <p className="error">This Claude Code is too old for {p.claudeModel}. Update it, or pick another model.</p>}
      {connection.state === 'down' && connection.error && <p className="hint">{connection.error}</p>}
    </>
  );
}
