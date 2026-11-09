// Choosing who does the writing or building on the storyboard page: Claude Code, Codex, Gemini or a local Ollama model,
// with its model and effort. The choice is remembered, and each engine is checked once so the picker can say
// which are usable before a run fails on one.
import { tr } from '../i18n/index.ts';
import { KeyRound, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CLAUDE_EFFORTS, CLAUDE_MODELS, cliAtLeast } from '../agents/claude.ts';
import { ENGINE_IDS, isClaude } from '../agents/engines.ts';
import { providersApi, type ProviderLimits, type ProviderStatus } from '../agents/providers.ts';
import { CODEX_DEFAULT_MODEL, CODEX_EFFORTS, CODEX_MODELS, CodexCliClient, codexModelsOf, type CodexModel } from '../agents/codex.ts';
import { GEMINI_DEFAULT_MODEL, GEMINI_MODELS, GeminiCliClient } from '../agents/gemini.ts';
import { OllamaClient, pickDefaultModel, type OllamaModel } from '../agents/ollama.ts';
import { localModels } from '../agents/local-models.ts';
import type { ShotEngine } from './api.ts';
import { ProviderAuthModal } from './ProviderAuthModal.tsx';
import { QuotaMeter } from './meters.tsx';

interface Connection {
  /** off: local models (Ollama, MLX) are not turned on, so nothing of them runs (src/agents/local-models.ts). */
  state: 'checking' | 'ok' | 'down' | 'login' | 'limited' | 'missing' | 'off';
  version?: string; error?: string; account?: string; command?: string; canOpenTerminal?: boolean; limits?: ProviderLimits;
  /** A sign-in window was opened and the app is waiting for it to finish. */
  waiting?: boolean;
}

export const ENGINE_LABEL: Record<ShotEngine, string> = { codex: 'Codex', gemini: 'Gemini', claude: 'Claude', ollama: 'Ollama' };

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
const read = (): Shared => {
  const eng = store.get<ShotEngine>(KEYS.engine, 'claude');
  return {
    engine: eng, claudeModel: store.get(KEYS.claudeModel, 'opus'), claudeEffort: store.get(KEYS.claudeEffort, 'medium'),
    codexModel: store.get(KEYS.codexModel, CODEX_DEFAULT_MODEL), codexEffort: store.get(KEYS.codexEffort, 'medium'),
    geminiModel: store.get(KEYS.geminiModel, GEMINI_DEFAULT_MODEL), ollamaModel: store.get(KEYS.ollamaModel, ''),
  };
};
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
  /** Every engine's state, for the badges beside the engine buttons. */
  connections: Record<ShotEngine, Connection>;
  /** Open the provider's sign-in and wait for it to finish. */
  signIn(id: ShotEngine): void;
  /** Check every provider again now. */
  refresh(): void;
  /** Turn local models on: the MLX server starts and Ollama's models are listed. */
  turnOnLocal(): void;
  claudeTooOld: boolean;
  /** Only tool-calling Ollama models are offered. */
  tools: boolean;
}

const fromStatus = (s: ProviderStatus): Connection => ({
  state: s.state === 'ready' ? 'ok' : s.state, ...(s.version && { version: s.version }), ...(s.detail && { error: s.detail }),
  ...(s.account && { account: s.account }), ...(s.command && { command: s.command }), ...(s.canOpenTerminal && { canOpenTerminal: true }), ...(s.limits && { limits: s.limits }),
});

/** `tools`: the run calls tools (a shot build), so only Ollama models that make tool calls will do. */
export function useEngine({ tools }: { tools: boolean }): EngineChoice {
  const { engine, claudeModel, claudeEffort, codexModel, codexEffort, geminiModel, ollamaModel } = useSyncExternalStore(shared.subscribe, shared.get);
  const { setEngine, setClaudeModel, setClaudeEffort, setCodexModel, setCodexEffort, setGeminiModel, setOllamaModel } = shared;
  // What this Codex sign-in can use, as its CLI lists them; a model it lacks fails the run.
  const [codexModels, setCodexModels] = useState<readonly CodexModel[]>(CODEX_MODELS);
  const [ollamaModels, setOllamaModels] = useState<OllamaModel[]>([]);
  const [conn, setConn] = useState<Record<ShotEngine, Connection>>({
    codex: { state: 'checking' }, gemini: { state: 'checking' }, claude: { state: 'checking' }, ollama: { state: 'checking' },
  });

  const loadProviders = useCallback(async (fresh = false) => {
    try {
      const all = await providersApi.status(fresh);
      setConn(cur => {
        const next = { ...cur };
        for (const s of all) next[s.id] = { ...fromStatus(s), ...(cur[s.id].waiting && s.state !== 'ready' && { waiting: true }) };
        return next;
      });
      const codex = all.find(s => s.id === 'codex');
      if (codex?.state === 'ready') {
        const offered = codexModelsOf(await new CodexCliClient().status());
        setCodexModels(offered);
        setCodexModel(current => offered.some(m => m.id === current) ? current : CODEX_DEFAULT_MODEL);
      }
      return all;
    } catch (e) {
      setConn(cur => Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, k === 'ollama' ? v : { state: 'down', error: (e as Error).message }])) as Record<ShotEngine, Connection>);
      return [];
    }
  }, [setCodexModel]);

  // Off, Ollama and the MLX server are not asked anything: listing them is what would start them.
  const loadLocal = useCallback(async () => {
    if (!await localModels.on()) {
      setOllamaModels([]);
      setConn(all => ({ ...all, ollama: { state: 'off', error: tr('Local models are off, so none is kept in memory. Choose Ollama, or turn them on in Settings.') } }));
      return;
    }
    try {
      const client = new OllamaClient(), models = (await client.models()).filter(m => !tools || m.capabilities.includes('tools'));
      setOllamaModels(models);
      setOllamaModel(current => models.some(m => m.name === current) ? current : pickDefaultModel(models));
      // MLX models run without Ollama; its version is only shown when it is up.
      const version = await client.version().catch(() => 'MLX only');
      setConn(all => ({ ...all, ollama: { state: 'ok', version } }));
    } catch (e) { setConn(all => ({ ...all, ollama: { state: 'down', error: `Ollama is not running. Start it with "ollama serve". (${(e as Error).message})` } })); }
  }, [tools, setOllamaModel]);

  useEffect(() => { void loadProviders(); }, [loadProviders]);
  useEffect(() => { void loadLocal(); return localModels.subscribe(() => { void loadLocal(); }); }, [loadLocal]);

  const turnOnLocal = useCallback(() => {
    setConn(all => ({ ...all, ollama: { state: 'checking' } }));
    localModels.set(true).catch(e => setConn(all => ({ ...all, ollama: { state: 'down', error: (e as Error).message } })));
  }, []);
  // Choosing Ollama is what turns local models on.
  const offLocal = conn.ollama.state === 'off';
  const chooseEngine = useCallback((e: ShotEngine) => { setEngine(e); if (e === 'ollama' && offLocal) turnOnLocal(); }, [setEngine, offLocal, turnOnLocal]);

  // After a sign-in window is opened, look again every few seconds until the provider is usable (or give up).
  const waitFor = useRef<{ id: ShotEngine; until: number } | null>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(async () => {
      const w = waitFor.current;
      if (!w) return;
      if (Date.now() > w.until) { waitFor.current = null; setConn(c => ({ ...c, [w.id]: { ...c[w.id], waiting: false } })); return; }
      const all = await loadProviders(true);
      if (all.find(s => s.id === w.id)?.state === 'ready') { waitFor.current = null; tick(n => n + 1); }
    }, 3000);
    return () => clearInterval(timer);
  }, [loadProviders]);

  const signIn = useCallback(async (id: ShotEngine) => {
    if (id === 'ollama') return;
    setConn(c => ({ ...c, [id]: { ...c[id], waiting: true } }));
    waitFor.current = { id, until: Date.now() + 5 * 60_000 };
    const r = await providersApi.login(id).catch(e => ({ ok: false, command: '', opened: false, error: (e as Error).message }));
    if (!r.ok) { waitFor.current = null; setConn(c => ({ ...c, [id]: { ...c[id], waiting: false, error: r.error ?? 'Could not open a terminal.' } })); }
    else if (!r.opened) setConn(c => ({ ...c, [id]: { ...c[id], command: r.command } }));
  }, []);

  const model = isClaude(engine) ? claudeModel : engine === 'codex' ? codexModel : engine === 'gemini' ? geminiModel : ollamaModel;
  const connection = conn[engine];
  const claudeTooOld = isClaude(engine) && connection.state === 'ok' && !cliAtLeast(connection.version, CLAUDE_MODELS.find(m => m.id === claudeModel)?.minVersion);
  return {
    engine, model,
    ...(isClaude(engine) && { effort: claudeEffort }), ...(engine === 'codex' && { effort: codexEffort }),
    vision: engine !== 'ollama' || !!ollamaModels.find(m => m.name === model)?.capabilities.includes('vision'),
    ready: connection.state === 'ok' && !!model && !claudeTooOld,
    picker: {
      engine, setEngine: chooseEngine, claudeModel, setClaudeModel, claudeEffort, setClaudeEffort, codexModel, setCodexModel, codexEffort, setCodexEffort,
      codexModels, geminiModel, setGeminiModel, ollamaModel, setOllamaModel, ollamaModels, connection, connections: conn, signIn,
      refresh: () => { void loadProviders(true); void loadLocal(); }, turnOnLocal, claudeTooOld, tools,
    },
  };
}

const BADGE: Partial<Record<Connection['state'], string>> = { login: 'sign in', limited: 'limit', missing: 'set up', down: 'off', off: 'off' };
const pct = (n: number) => `${Math.round(n * 100)}%`;

/** The engine, model and effort pickers, and why the chosen engine cannot be used when it cannot. */
/** `engines`: the ones this run can use, when not every engine will do. */
export function EnginePicker({ choice, disabled, engines = ENGINE_IDS }: { choice: EngineChoice; disabled?: boolean; engines?: readonly ShotEngine[] }) {
  const p = choice.picker, { connection } = p;
  const label = ENGINE_LABEL[p.engine];
  const fixable = p.engine !== 'ollama' && ['login', 'missing', 'down'].includes(connection.state);
  const action = connection.state === 'login' ? tr('Sign in') : tr('Set up');
  const [authModal, setAuthModal] = useState<ProviderStatus['id'] | null>(null);

  return (
    <div className="engine-picker">
      <div className="seg-btns" role="radiogroup" aria-label={tr('Engine')}>
        {engines.map(e => {
          const c = p.connections[e];
          return (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={p.engine === e}
              disabled={disabled}
              onClick={() => p.setEngine(e)}
              className={`eng-tab eng-${c.state}`}
              title={c.state === 'ok' ? `${ENGINE_LABEL[e]} ${c.version ?? ''}` : c.error ?? c.state}
            >
              <span className="eng-dot" aria-hidden="true" />
              <span className="eng-label-text">{ENGINE_LABEL[e]}</span>
            </button>
          );
        })}
      </div>

      <div className="engine-options-row">
        {isClaude(p.engine) && (
          <div className="engine-model-selects">
            <select aria-label={tr('Claude model')} value={p.claudeModel} onChange={e => p.setClaudeModel(e.target.value)} disabled={disabled}>
              {CLAUDE_MODELS.map(m => <option key={m.id} value={m.id} disabled={connection.state === 'ok' && !cliAtLeast(connection.version, m.minVersion)}>{m.label} · {m.note}</option>)}
            </select>
            <select aria-label={tr('Effort')} value={p.claudeEffort} onChange={e => p.setClaudeEffort(e.target.value)} disabled={disabled}>{CLAUDE_EFFORTS.map(v => <option key={v} value={v}>{v} {tr('effort')}</option>)}</select>
          </div>
        )}
        {p.engine === 'codex' && (
          <div className="engine-model-selects">
            <select aria-label={tr('Codex model')} value={p.codexModel} onChange={e => p.setCodexModel(e.target.value)} disabled={disabled}>{p.codexModels.map(m => <option key={m.id} value={m.id} title={m.note}>{m.label}</option>)}</select>
            <select aria-label={tr('Effort')} value={p.codexEffort} onChange={e => p.setCodexEffort(e.target.value)} disabled={disabled}>{CODEX_EFFORTS.map(v => <option key={v} value={v}>{v} {tr('effort')}</option>)}</select>
          </div>
        )}
        {p.engine === 'gemini' && (
          <div className="engine-model-selects">
            <select aria-label={tr('Gemini model')} value={p.geminiModel} onChange={e => p.setGeminiModel(e.target.value)} disabled={disabled}>{GEMINI_MODELS.map(m => <option key={m.id} value={m.id} title={m.note}>{m.label}</option>)}</select>
          </div>
        )}
        {p.engine === 'ollama' && (
          <div className="engine-model-selects">
            <select aria-label={tr('Ollama model')} value={p.ollamaModel} onChange={e => p.setOllamaModel(e.target.value)} disabled={disabled || !p.ollamaModels.length}>
              {!p.ollamaModels.length && <option value="">{p.tools ? tr('No tool-calling models') : tr('No models')}</option>}
              {p.ollamaModels.map(m => <option key={m.name} value={m.name}>{m.name.startsWith('mlx:') ? `${m.name.slice(m.name.lastIndexOf('/') + 1)} · MLX` : m.name}{m.capabilities.includes('vision') ? tr(' · sees') : ''}</option>)}
            </select>
          </div>
        )}

        <div className="engine-meta-row">
          <span className={`conn ${connection.state}`} title={connection.error}>
            {connection.state === 'ok'
              ? `${connection.version ?? ''}${connection.account ? ` · ${connection.account}` : ''}`
              : connection.state === 'checking' ? tr('Checking…')
              : connection.state === 'off' ? tr('Off')
              : connection.state === 'limited' ? tr('Out of allowance')
              : connection.state === 'login' ? tr('Signed out') : tr('Unavailable')}
          </span>
          {connection.state === 'ok' && connection.limits && isClaude(p.engine) && (
            <span className="conn" title={tr('Share of the plan\'s allowance used')}>{tr('5 h')} {pct(connection.limits.session)} · {tr('week')} {pct(connection.limits.week)}</span>
          )}
          {connection.state === 'ok' && p.engine !== 'ollama' && (
            <button
              type="button"
              className="eng-auth-trigger"
              onClick={() => setAuthModal(p.engine as ProviderStatus['id'])}
              title={tr('Switch account or re-authenticate')}
            >
              <KeyRound className="glyph" aria-hidden="true" /> {tr('Switch account')}
            </button>
          )}
          <button type="button" className="eng-refresh" onClick={p.refresh} title={tr('Check the providers again')} aria-label={tr('Check the providers again')}><RefreshCw className="glyph" /></button>
        </div>
      </div>

      {p.claudeTooOld && <p className="error">{tr('This Claude Code is too old for')} {p.claudeModel}{tr('. Update it, or pick another model.')}</p>}
      {connection.state === 'limited' && <p className="error">{connection.error ?? tr('The allowance is used up for now.')} {tr('Pick another engine, or wait for it to reset.')}</p>}

      {fixable && (
        <div className="engine-auth-banner">
          <div className="engine-auth-banner-info">
            <span className="engine-auth-banner-title">
              {label} {connection.state === 'login' ? tr('is not signed in') : tr('needs setup')}
            </span>
            <span className="engine-auth-banner-desc">
              {connection.error || tr('Dedicated account for this app, isolated from your terminal.')}
            </span>
          </div>
          <button
            type="button"
            className="engine-auth-banner-btn"
            onClick={() => setAuthModal(p.engine as ProviderStatus['id'])}
          >
            <KeyRound className="glyph" aria-hidden="true" /> {action}
          </button>
        </div>
      )}

      {fixable && connection.command && (
        <details className="engine-terminal-collapse">
          <summary>{tr('Terminal command fallback')}</summary>
          <code>{connection.command}</code>
        </details>
      )}

      {connection.state === 'down' && p.engine === 'ollama' && connection.error && <p className="hint">{connection.error}</p>}
      {connection.state === 'off' && p.engine === 'ollama' && (
        <p className="hint">{tr('Local models are off, so none is kept in memory.')} <button type="button" className="eng-auth-trigger" disabled={disabled} onClick={p.turnOnLocal}>{tr('Turn on local models')}</button></p>
      )}

      {authModal && (
        <ProviderAuthModal
          id={authModal}
          onClose={() => setAuthModal(null)}
          onSuccess={() => {
            p.refresh();
          }}
        />
      )}
    </div>
  );
}

const describe = (c: EngineChoice) => `${ENGINE_LABEL[c.engine]} · ${c.model || 'no model'}${c.effort ? ` · ${c.effort}` : ''}`;

/** The top bar's one picker: the engine, model and effort every run on every page uses. */
/** The engine every run uses, picked in the top bar: its name on Claude's plan meter, which opens the picker. */
export function EngineMenu() {
  const choice = useEngine({ tools: false });
  return (
    <details className="dropdown engine-menu">
      <summary><QuotaMeter name={describe(choice)} hint={tr('The engine every run uses: click to change it.')} /></summary>
      <div className="engine-menu-panel"><EnginePicker choice={choice} /></div>
    </details>
  );
}

/** What a run will use, in place of a picker beside each action; it is changed in the top bar. */
/** quiet: only what stops the run is said (the engine signed out, limited, too old), not which engine it runs on. */
export function EngineNote({ choice, engines, quiet }: { choice: EngineChoice; engines?: readonly ShotEngine[]; quiet?: boolean }) {
  const { connection } = choice.picker, allowed = !engines || engines.includes(choice.engine);
  return (
    <>
      {!quiet && <p className="hint engine-note">{tr('Runs on')} {describe(choice)} {tr('· change it in the top bar')}</p>}
      {!allowed && <p className="error">{tr('This run can\'t use')} {ENGINE_LABEL[choice.engine]}{tr('. Pick')} {engines!.map(e => ENGINE_LABEL[e]).join(' or ')} {tr('in the top bar.')}</p>}
      {choice.picker.claudeTooOld && <p className="error">{tr('This Claude Code is too old for')} {choice.model}{tr('. Update it, or pick another model in the top bar.')}</p>}
      {['down', 'missing', 'login', 'limited'].includes(connection.state) && <p className="error">{ENGINE_LABEL[choice.engine]} {connection.state === 'login' ? tr('is signed out') : connection.state === 'limited' ? tr('is out of allowance') : tr('is unavailable')}{connection.error ? `: ${connection.error}` : ''}</p>}
      {connection.state === 'off' && <p className="error">{tr('Local models are off: turn them on in the top bar\'s engine picker, or in Settings.')}</p>}
    </>
  );
}
