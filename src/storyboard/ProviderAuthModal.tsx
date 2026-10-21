import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { providersApi, type AuthSessionState, type ProviderStatus } from '../agents/providers.ts';
import { tr } from '../i18n/index.ts';
import { useModalFocus } from './LookPicker.tsx';

const PROVIDER_NAMES: Record<ProviderStatus['id'], string> = {
  claude: 'Claude',
  codex: 'Codex',
  gemini: 'Gemini',
};

export function ProviderAuthModal({
  id,
  onClose,
  onSuccess,
}: {
  id: ProviderStatus['id'];
  onClose(): void;
  onSuccess?(): void;
}) {
  const [session, setSession] = useState<AuthSessionState | null>(null);
  const [inputVal, setInputVal] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [manualCommand, setManualCommand] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(false);
  const terminalRef = useRef<HTMLPreElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  // Callers pass a fresh onSuccess each render; keeping it out of the effect's dependencies stops a re-render
  // (a status refresh when the tab regains focus) from starting another sign-in, which opens another browser
  // window, which refocuses the tab, and so on.
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  // Auto-scroll terminal output to bottom
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [session?.output]);

  // Start session on mount
  useEffect(() => {
    let cancelled = false;
    let sse: EventSource | null = null;
    let pollTimer: NodeJS.Timeout | null = null;
    let succeeded = false;
    const succeed = () => { if (!succeeded) { succeeded = true; onSuccessRef.current?.(); } };

    providersApi.startAuth(id).then(
      init => {
        if (cancelled) return;
        setSession(init);

        // Connect SSE for real-time updates
        try {
          sse = new EventSource(`/api/providers/auth/stream?id=${encodeURIComponent(id)}`);
          sse.onmessage = e => {
            if (cancelled) return;
            try {
              const state = JSON.parse(e.data) as AuthSessionState;
              setSession(state);
              if (state.status === 'done') {
                succeed();
              }
            } catch { /* ignore parse error */ }
          };
          sse.addEventListener('chunk', e => {
            if (cancelled) return;
            try {
              const { chunk } = JSON.parse((e as MessageEvent).data) as { chunk: string };
              setSession(prev => prev ? { ...prev, output: (prev.output + chunk).slice(-80000) } : null);
            } catch { /* ignore */ }
          });
          sse.onerror = () => {
            // Fallback to polling if SSE has issues
            if (!pollTimer && !cancelled) {
              pollTimer = setInterval(async () => {
                const s = await providersApi.pollAuth(id).catch(() => null);
                if (s && !cancelled) {
                  setSession(s);
                  if (s.status === 'done') {
                    succeed();
                    if (pollTimer) clearInterval(pollTimer);
                  }
                }
              }, 1200);
            }
          };
        } catch {
          // Poll fallback
          pollTimer = setInterval(async () => {
            const s = await providersApi.pollAuth(id).catch(() => null);
            if (s && !cancelled) {
              setSession(s);
              if (s.status === 'done') {
                succeed();
                if (pollTimer) clearInterval(pollTimer);
              }
            }
          }, 1200);
        }
      },
      err => {
        if (cancelled) return;
        setSession({
          id,
          status: 'error',
          output: `Failed to start: ${(err as Error).message}`,
          error: (err as Error).message,
        });
      },
    );

    return () => {
      cancelled = true;
      if (sse) sse.close();
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [id]);

  // Focus input automatically when prompt asks for input
  useEffect(() => {
    if (session?.status === 'waiting_input') {
      inputRef.current?.focus();
    }
  }, [session?.status]);

  const handleSubmit = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputVal.trim() || submitting) return;
    setSubmitting(true);
    try {
      const updated = await providersApi.sendAuthInput(id, inputVal.trim());
      setSession(updated);
      setInputVal('');
    } catch (err) {
      setSession(prev => prev ? { ...prev, error: (err as Error).message } : null);
    } finally {
      setSubmitting(false);
    }
  }, [id, inputVal, submitting]);

  const handleCancel = useCallback(async () => {
    await providersApi.cancelAuth(id).catch(() => null);
    onClose();
  }, [id, onClose]);

  const handleOpenTerminalFallback = useCallback(async () => {
    const res = await providersApi.login(id).catch(() => null);
    if (res?.command) setManualCommand(res.command);
  }, [id]);

  const providerTitle = PROVIDER_NAMES[id] || id;
  const box = useRef<HTMLDivElement>(null);
  useModalFocus(box);
  const isRunning = session?.status === 'running' || session?.status === 'starting' || session?.status === 'waiting_input';
  const isDone = session?.status === 'done';
  const isError = session?.status === 'error';

  // Portalled to <body>: the sign-in buttons sit inside the top bar's menus, whose styles would otherwise
  // make the fixed backdrop position against them instead of the window.
  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal provider-auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-h" tabIndex={-1} ref={box}
        onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
        <header className="auth-header">
          <div className="auth-header-title">
            <h2 id="auth-h">{tr('Sign in to {provider}', { provider: providerTitle })}</h2>
            <div className={`auth-status-pill ${session?.status ?? 'starting'}`}>
              <span className="auth-status-dot" />
              {session?.status === 'done' ? tr('Ready')
                : session?.status === 'waiting_input' ? tr('Waiting for code')
                : session?.status === 'error' ? tr('Error')
                : tr('In progress…')}
            </div>
          </div>
          <button type="button" className="icon-button" aria-label={tr('Close')} onClick={onClose}><X className="glyph" /></button>
        </header>

        <div className="auth-body">
          {session?.authUrl && (
            <div className="auth-oauth-card">
              <div className="auth-oauth-info">
                <strong>{tr('Continue in your browser')}</strong>
                <p>{tr('Click below to authorize with your provider in the browser, then copy the generated code and paste it below.')}</p>
              </div>
              <a
                href={session.authUrl}
                target="_blank"
                rel="noreferrer"
                className="auth-open-url-btn"
                title={session.authUrl}
              >
                {tr('Open the sign-in page')} ↗
              </a>
            </div>
          )}

          <div className="auth-terminal-wrap">
            <div className="auth-terminal-bar">
              <span className="auth-term-dots"><i /><i /><i /></span>
              <span className="auth-term-label">{providerTitle} terminal session</span>
            </div>
            <pre ref={terminalRef} className="auth-terminal">
              {session?.output || tr('Starting authentication process…')}
            </pre>
          </div>

          {isRunning && (
            <form className="auth-input-form" onSubmit={handleSubmit}>
              <input
                ref={inputRef}
                type="text"
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
                placeholder={session?.status === 'waiting_input' ? tr('Paste authentication code here…') : tr('Type input or code and press Enter…')}
                aria-label={tr('Authentication code')}
                disabled={submitting}
              />
              <button type="submit" disabled={!inputVal.trim() || submitting} className="primary-btn">
                {submitting ? tr('Sending…') : tr('Submit code ↵')}
              </button>
            </form>
          )}

          {isDone && (
            <div className="auth-success-banner" role="status">
              ✓ {tr('{provider} is signed in', { provider: providerTitle })}
            </div>
          )}

          {isError && session?.error && (
            <div className="auth-error-banner" role="alert">
              {tr('Sign-in to {provider} did not finish: {error} Try again, or run the sign-in command in your own terminal below.', { provider: providerTitle, error: session.error })}
            </div>
          )}
        </div>

        <footer className="auth-footer">
          <button
            type="button"
            className="text-btn"
            onClick={() => {
              setShowManual(!showManual);
              if (!manualCommand) void handleOpenTerminalFallback();
            }}
          >
            {showManual ? tr('Hide terminal command') : tr('Open in external Terminal instead')}
          </button>

          <div className="auth-footer-actions">
            {isRunning && (
              <button type="button" onClick={handleCancel} className="cancel-btn">
                {tr('Cancel')}
              </button>
            )}
            {isDone && (
              <button type="button" onClick={onClose} className="primary-btn">
                {tr('Done')}
              </button>
            )}
            {isError && (
              <button type="button" onClick={onClose}>
                {tr('Close')}
              </button>
            )}
          </div>
        </footer>

        {showManual && (
          <div className="auth-manual-box">
            <p className="hint">{tr('If you prefer to run this in your system terminal:')}</p>
            <code>{manualCommand || `npm run ${id}`}</code>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
