// What every page's top bar shares: the burger menu of the studio's sections, its name, and its settings.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Aperture, Menu, RefreshCw, Settings } from 'lucide-react';
import { onShowDollars, setShowDollars, showDollars } from '../agents/spend.ts';
import { locked3d, setShow3d, show3d } from './features.ts';
import { LANGS, lang, setLang, tr, type Lang } from '../i18n/index.ts';
import { providersApi, type ApiKeyStatus, type ProviderStatus } from '../agents/providers.ts';
import { localModels } from '../agents/local-models.ts';
import { ProviderAuthModal } from './ProviderAuthModal.tsx';
import { ChatDock } from '../chat/ChatDrawer.tsx';
import { QuotaMeter } from './meters.tsx';
import { EngineMenu } from './engine.tsx';
import { openPerspectives } from '../looks/PerspectiveOverview.tsx';
import { APP_ICON, APP_NAME, sections, type Section } from './nav.ts';
import { openSetup, setupApi, type SetupItem } from './setup-api.ts';


/** The studio's icon and name; it goes to the storyboards. */
export const Brand = () => <a className="brand" href="/storyboard.html" title={tr('All storyboards')}><img className="brand-icon" src={APP_ICON} alt="" />{APP_NAME}</a>;

/** The burger menu: the studio's sections, the one this page is marked; then references open over any page. */
export function AppMenu({ current }: { current?: Section }) {
  const menu = useRef<HTMLDetailsElement>(null);
  return <details className="dropdown app-menu" ref={menu}>
    <summary className="app-menu-btn" aria-label={tr('Menu')} title={tr('Menu')}>
      <Menu />
    </summary>
    <nav className="app-menu-panel" aria-label={tr('Sections')}>
      {sections().map(s => <a key={s.id} href={s.href} aria-current={s.id === current ? 'page' : undefined}>{tr(s.label)}</a>)}
      <hr className="app-menu-sep" />
      <button type="button" className="app-menu-item" onClick={() => { menu.current?.removeAttribute('open'); openPerspectives(); }}
        title={tr('Every way of seeing a moment, with its @reference for the chat')}><Aperture aria-hidden="true" />{tr('Perspectives')}</button>
    </nav>
  </details>;
}

/** Every page's top bar: the burger menu and the brand first, then what the page puts there, Claude's meters, and the chat last. */
/** engine: the page's runs use the engine picked here, which then opens from the plan meter. */
export function TopBar({ section, engine, children }: { section?: Section; engine?: boolean; children?: ReactNode }) {
  return <header className="topbar"><AppMenu current={section} /><Brand />{children}{engine ? <EngineMenu /> : <QuotaMeter />}<ChatDock /></header>;
}

const PROVIDER_TITLES: Record<ProviderStatus['id'], string> = {
  claude: 'Claude',
  codex: 'Codex',
  gemini: 'Gemini',
};

const PROVIDER_ORDER: ProviderStatus['id'][] = ['claude', 'codex', 'gemini'];

/** One API key: saved on the server (outside the repository), shown here only as set or not and its last four characters. */
function ApiKeyRow({ name, status, failed, onSaved }: { name: string; status?: ApiKeyStatus; failed?: boolean; onSaved: (s: ApiKeyStatus) => void }) {
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (key: string) => {
    if (!status) return;
    setBusy(true); setError('');
    try { onSaved(await providersApi.saveKey(status.id, key)); setDraft(''); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  const fromEnv = status?.source === 'env';
  return (
    <div className={`settings-provider-row settings-key-row ${status?.set ? 'ready' : 'missing'}`}>
      <div className="settings-provider-info">
        <span className="settings-provider-name">{name}</span>
        <span className={`settings-provider-state-tag ${status?.set ? 'ready' : 'missing'}`}>
          {!status ? (failed ? tr('Could not check') : tr('Checking…')) : !status.set ? tr('Not set') : fromEnv ? `${tr('From environment')} · …${status.last4}` : `${tr('Saved')} · …${status.last4}`}
        </span>
      </div>
      {!fromEnv && (
        <form className="settings-key-form" onSubmit={e => { e.preventDefault(); if (draft.trim()) void save(draft); }}>
          <input type="password" autoComplete="off" spellCheck={false} placeholder={status?.set ? tr('Replace key') : tr('Paste API key')}
            value={draft} disabled={busy || !status} onChange={e => setDraft(e.target.value)} aria-label={`${name} ${tr('API key')}`} />
          <button type="submit" className="settings-auth-btn primary" disabled={busy || !draft.trim()}>{tr('Save')}</button>
          {status?.set && <button type="button" className="settings-auth-btn secondary" disabled={busy}
            onClick={() => { if (confirm(tr('Remove the {name} API key from this computer? {name} stops working until you paste a key again.', { name }))) void save(''); }}>{tr('Remove key')}</button>}
        </form>
      )}
      {fromEnv && <small className="settings-key-note">{tr('Set by')} {status.env}</small>}
      {error && <small className="settings-key-error">{error}</small>}
    </div>
  );
}

/** Local models (Ollama, MLX), off by default: off, none is started or kept in memory, and turning them off frees what they hold. */
function LocalModelsCheck() {
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { const read = () => { void localModels.on().then(setOn); }; read(); return localModels.subscribe(read); }, []);
  const toggle = async (next: boolean) => {
    // Ticked at once; starting the MLX server takes a few seconds.
    setOn(next); setBusy(true); setError('');
    try { await localModels.set(next); } catch (e) { setOn(!next); setError((e as Error).message); } finally { setBusy(false); }
  };
  return <>
    <label className="settings-check" title={tr('On: the MLX server starts and Ollama\'s models are offered in the engine pickers. Off: Ollama\'s loaded models are unloaded and the MLX server is stopped, freeing the memory they held.')}>
      <input type="checkbox" checked={!!on} disabled={on === null || busy} onChange={e => void toggle(e.target.checked)} />
      <span>{tr('Local models (Ollama, MLX)')}<small>{busy ? (on ? tr('Starting…') : tr('Unloading…')) : tr('Off: none is started or kept in memory. Choosing Ollama turns them on.')}</small></span>
    </label>
    {error && <small className="settings-key-error" role="alert">{error}</small>}
  </>;
}

/** One line for this computer's tools: how many are missing, opening the setup page (SetupPanel.tsx). */
function ComputerRow({ items, failed, onOpen }: { items: SetupItem[] | null; failed: boolean; onOpen(): void }) {
  const missing = items?.filter(i => i.state === 'missing') ?? [], needed = missing.filter(i => i.group === 'needed');
  const state = !items ? (failed ? 'unknown' : 'checking') : needed.length ? 'missing' : missing.length ? 'login' : 'ready';
  return <div className={`settings-provider-row settings-computer-row ${state}`} onClick={onOpen}>
    <div className="settings-provider-info">
      <span className="settings-provider-name" title={tr('ffmpeg, a browser for rendering, Claude Code, Kokoro voice, Stable Audio 3')}>{tr('Tools the studio runs')}</span>
      <span className={`settings-provider-state-tag ${state}`}>
        {!items ? (failed ? tr('Could not check') : tr('Checking…'))
          : !missing.length ? tr('All installed')
          : needed.length ? tr('{n} needed missing', { n: needed.length }) : tr('{n} optional not installed', { n: missing.length })}
      </span>
    </div>
    <button type="button" className={`settings-auth-btn ${needed.length ? 'primary' : 'secondary'}`} onClick={e => { e.stopPropagation(); onOpen(); }}
      title={tr('See what is installed and install what is missing')}>{missing.length ? tr('Set up') : tr('Open')}</button>
  </div>;
}

/** Settings that belong to this browser (or the desktop app): the interface language, AI providers and API keys. */
export function SettingsMenu() {
  const [authModal, setAuthModal] = useState<ProviderStatus['id'] | null>(null);
  const [providers, setProviders] = useState<Record<string, ProviderStatus>>({});
  const [loading, setLoading] = useState(false);
  const [keys, setKeys] = useState<Record<string, ApiKeyStatus>>({});
  const [failed, setFailed] = useState({ providers: false, keys: false });
  const detailsRef = useRef<HTMLDetailsElement | null>(null);
  const [dollars, setDollars] = useState(showDollars());
  const [computer, setComputer] = useState<SetupItem[] | null>(null);
  const [computerFailed, setComputerFailed] = useState(false);
  const loadComputer = useCallback(async () => {
    try { setComputer((await setupApi.status()).items); setComputerFailed(false); } catch { setComputerFailed(true); }
  }, []);
  useEffect(() => onShowDollars(() => setDollars(showDollars())), []);

  const loadProviders = useCallback(async (fresh = false) => {
    setLoading(true);
    try {
      const list = await providersApi.status(fresh);
      const map: Record<string, ProviderStatus> = {};
      for (const p of list) map[p.id] = p;
      setProviders(map);
      setFailed(f => ({ ...f, providers: false }));
    } catch {
      setFailed(f => ({ ...f, providers: true }));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadKeys = useCallback(async () => {
    try { setKeys(Object.fromEntries((await providersApi.keys()).map(k => [k.id, k]))); setFailed(f => ({ ...f, keys: false })); }
    catch { setFailed(f => ({ ...f, keys: true })); }
  }, []);

  useEffect(() => {
    void loadProviders(false);
    void loadKeys();
  }, [loadProviders, loadKeys]);

  const handleOpenAuth = (id: ProviderStatus['id']) => {
    detailsRef.current?.querySelector('summary')?.focus();
    if (detailsRef.current) detailsRef.current.open = false;
    setAuthModal(id);
  };

  return (
    <>
      <details
        ref={detailsRef}
        className="dropdown board-actions settings-menu"
        onToggle={e => {
          if ((e.currentTarget as HTMLDetailsElement).open) {
            void loadProviders(true);
            void loadKeys();
            void loadComputer();
          }
        }}
      >
        <summary className="btn" aria-label={tr('Settings')} title={tr('Settings')}><Settings className="glyph" /></summary>
        <div className="board-actions-menu">
          <label className="settings-field">
            <span>{tr('Interface language')}</span>
            <select value={lang} onChange={e => setLang(e.target.value as Lang)}>
              {LANGS.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>

          <label className="settings-check" title={tr('A CLI on a subscription reports what its calls would cost at API prices: an estimate, not money spent. Off, runs say the tokens they used and how much of the plan\'s limits is used.')}>
            <input type="checkbox" checked={dollars} onChange={e => { setShowDollars(e.target.checked); location.reload(); }} />
            <span>{tr('Show dollar estimates')}<small>{tr('At API prices. Off: tokens and the plan\'s limits.')}</small></span>
          </label>

          {!locked3d && <label className="settings-check" title={tr('Off: the 3D sequence, 3D look tests, Blender showcases, 3D views and exports and the WebGL renderer are hidden, and using a library look no longer copies its 3D files into the video. Nothing made in 3D is deleted.')}>
            <input type="checkbox" checked={show3d()} onChange={e => { setShow3d(e.target.checked); location.reload(); }} />
            <span>{tr('3D features')}<small>{tr('Off: only the 2D workflow shows. Nothing is deleted.')}</small></span>
          </label>}

          <LocalModelsCheck />

          <div className="settings-divider" />

          <div className="settings-providers-header">
            <span className="settings-section-title">{tr('This computer')}</span>
          </div>
          <div className="settings-providers-list">
            <ComputerRow items={computer} failed={computerFailed} onOpen={() => {
              if (detailsRef.current) detailsRef.current.open = false;
              openSetup();
            }} />
          </div>

          <div className="settings-divider" />

          <div className="settings-providers-header">
            <span className="settings-section-title">{tr('AI providers')}</span>
            <button
              type="button"
              className="settings-refresh-btn"
              disabled={loading}
              onClick={() => { void loadProviders(true); void loadKeys(); }}
              title={tr('Refresh provider statuses')}
              aria-label={tr('Refresh provider statuses')}
            >
              <RefreshCw className="glyph" />
            </button>
          </div>

          <div className="settings-providers-list">
            {PROVIDER_ORDER.map(id => {
              const p = providers[id];
              const state = p?.state ?? (loading ? 'checking' : failed.providers ? 'unknown' : 'missing');
              const isReady = state === 'ready';
              const isLogin = state === 'login';
              const name = PROVIDER_TITLES[id] || id;

              return (
                <div key={id} className={`settings-provider-row ${state}`}>
                  <div className="settings-provider-info">
                    <span className="settings-provider-name">{name}</span>
                    <span className={`settings-provider-state-tag ${state}`}>
                      {state === 'ready' ? (p?.account ? `${tr('Ready')} · ${p.account}` : tr('Ready'))
                        : state === 'login' ? tr('Signed out')
                        : state === 'missing' ? tr('Not set up')
                        : state === 'down' ? tr('Offline')
                        : state === 'limited' ? tr('Out of allowance')
                        : state === 'unknown' ? tr('Could not check')
                        : tr('Checking…')}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={`settings-auth-btn ${isLogin ? 'primary' : 'secondary'}`}
                    onClick={() => handleOpenAuth(id)}
                    title={tr('Sign in here, without opening a terminal')}
                  >
                    {isReady ? tr('Switch account') : isLogin ? tr('Sign in') : tr('Set up')}
                  </button>
                </div>
              );
            })}
          </div>
          {failed.providers && !loading && <small className="settings-key-error" role="alert">{tr('Unable to check the providers. Refresh to try again.')}</small>}

          <div className="settings-divider" />

          <div className="settings-providers-header">
            <span className="settings-section-title">{tr('API keys')}</span>
          </div>
          <div className="settings-providers-list">
            <ApiKeyRow name="ElevenLabs" status={keys.elevenlabs} failed={failed.keys} onSaved={k => setKeys(prev => ({ ...prev, [k.id]: k }))} />
          </div>
          <small className="settings-key-note">{tr('Stored on this computer in the app\'s data folder, never in the project.')}</small>
        </div>
      </details>

      {authModal && (
        <ProviderAuthModal
          id={authModal}
          onClose={() => setAuthModal(null)}
          onSuccess={() => {
            void loadProviders(true);
          }}
        />
      )}
    </>
  );
}

