// What every page's top bar shares: the studio's name and its settings.
import { useCallback, useEffect, useRef, useState } from 'react';
import { onShowDollars, setShowDollars, showDollars } from '../agents/spend.ts';
import { LANGS, lang, setLang, tr, type Lang } from '../i18n/index.ts';
import { providersApi, type ProviderStatus } from '../agents/providers.ts';
import { ProviderAuthModal } from './ProviderAuthModal.tsx';

export const Brand = () => <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>Explanation Motion Studio</div>;

const PROVIDER_TITLES: Record<ProviderStatus['id'], string> = {
  claude: 'Claude',
  codex: 'Codex',
  gemini: 'Gemini',
};

const PROVIDER_ORDER: ProviderStatus['id'][] = ['claude', 'codex', 'gemini'];

/** Settings that belong to this browser (or the desktop app): the interface language and AI providers. */
export function SettingsMenu() {
  const [authModal, setAuthModal] = useState<ProviderStatus['id'] | null>(null);
  const [providers, setProviders] = useState<Record<string, ProviderStatus>>({});
  const [loading, setLoading] = useState(false);
  const detailsRef = useRef<HTMLDetailsElement | null>(null);
  const [dollars, setDollars] = useState(showDollars());
  useEffect(() => onShowDollars(() => setDollars(showDollars())), []);

  const loadProviders = useCallback(async (fresh = false) => {
    setLoading(true);
    try {
      const list = await providersApi.status(fresh);
      const map: Record<string, ProviderStatus> = {};
      for (const p of list) map[p.id] = p;
      setProviders(map);
    } catch {
      // ignore network errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProviders(false);
  }, [loadProviders]);

  const handleOpenAuth = (id: ProviderStatus['id']) => {
    if (detailsRef.current) detailsRef.current.open = false;
    setAuthModal(id);
  };

  return (
    <>
      <details
        ref={detailsRef}
        className="board-actions settings-menu"
        onToggle={e => {
          if ((e.currentTarget as HTMLDetailsElement).open) {
            void loadProviders(true);
          }
        }}
        onBlur={e => {
          if (!authModal && !e.currentTarget.contains(e.relatedTarget)) {
            e.currentTarget.open = false;
          }
        }}
        onKeyDown={e => {
          if (e.key === 'Escape') {
            e.currentTarget.open = false;
            e.currentTarget.querySelector('summary')?.focus();
          }
        }}
      >
        <summary className="btn" aria-label={tr('Settings')} title={tr('Settings')}>⚙</summary>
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

          <div className="settings-divider" />

          <div className="settings-providers-header">
            <span className="settings-section-title">{tr('AI Providers & Auth')}</span>
            <button
              type="button"
              className="settings-refresh-btn"
              disabled={loading}
              onClick={() => void loadProviders(true)}
              title={tr('Refresh provider statuses')}
            >
              ↻
            </button>
          </div>

          <div className="settings-providers-list">
            {PROVIDER_ORDER.map(id => {
              const p = providers[id];
              const state = p?.state ?? (loading ? 'checking' : 'missing');
              const isReady = state === 'ready';
              const isLogin = state === 'login';
              const name = PROVIDER_TITLES[id] || id;

              return (
                <div key={id} className={`settings-provider-row ${state}`}>
                  <div className="settings-provider-info">
                    <span className="settings-provider-name">{name}</span>
                    <span className={`settings-provider-state-tag ${state}`}>
                      {state === 'ready' ? (p?.account ? `${tr('Ready')} · ${p.account}` : tr('Ready'))
                        : state === 'login' ? tr('Sign-in required')
                        : state === 'missing' ? tr('Not set up')
                        : state === 'down' ? tr('Offline')
                        : state === 'limited' ? tr('Limited')
                        : tr('Checking…')}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={`settings-auth-btn ${isLogin ? 'primary' : 'secondary'}`}
                    onClick={() => handleOpenAuth(id)}
                    title={tr('Authenticate without opening terminal')}
                  >
                    {isReady ? tr('Re-auth') : isLogin ? tr('Sign In') : tr('Auth / Setup')}
                  </button>
                </div>
              );
            })}
          </div>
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

