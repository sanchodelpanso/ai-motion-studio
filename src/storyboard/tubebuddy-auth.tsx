// Signing in to TubeBuddy for its channel token, the one its tag scores need, without digging it out of the extension.
// TubeBuddy's own sign-in (/oauth/AuthRedirectLogin, the link its extension's Sign in button opens) ends on
// tubebuddy.com/redirect?t=<token>&c=<channel id>. In the desktop app that sign-in runs in a window of the app's own,
// which catches the address and sends back a `tubebuddy-token` event (electron/main.ts tubebuddySignIn). In a plain
// browser tab the address can be pasted instead. The token is kept on this device beside the channel ID.
import { useEffect, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { youtubeApi } from './api.ts';
import { TUBEBUDDY_CHANNEL_KEY, TUBEBUDDY_TOKEN_KEY } from './tag-explorer.ts';

export interface TubeBuddyCreds { channelId: string; token: string }

const get = (s: Storage, k: string) => { try { return s.getItem(k) ?? ''; } catch { return ''; } };
const put = (s: Storage, k: string, v: string) => { try { v ? s.setItem(k, v) : s.removeItem(k); } catch { /* this device only */ } };

/** The channel ID and token kept on this device (the token from this session, or a sign-in made here). */
export const readTubeBuddy = (): TubeBuddyCreds => ({
  channelId: get(localStorage, TUBEBUDDY_CHANNEL_KEY),
  token: get(sessionStorage, TUBEBUDDY_TOKEN_KEY) || get(localStorage, TUBEBUDDY_TOKEN_KEY),
});
export function saveTubeBuddy(c: TubeBuddyCreds) {
  put(localStorage, TUBEBUDDY_CHANNEL_KEY, c.channelId.trim());
  put(localStorage, TUBEBUDDY_TOKEN_KEY, c.token.trim());
  put(sessionStorage, TUBEBUDDY_TOKEN_KEY, c.token.trim());
  window.dispatchEvent(new CustomEvent('tubebuddy-creds'));
}

/** The token and channel from a pasted tubebuddy.com/redirect?t=…&c=… address, or null. */
export function parseTubeBuddyRedirect(text: string): TubeBuddyCreds | null {
  try {
    const u = new URL(text.trim());
    const token = u.searchParams.get('t'), channelId = u.searchParams.get('c');
    return token && channelId && token !== 'remove' ? { channelId, token } : null;
  } catch { return null; }
}

const inApp = () => /Electron/i.test(navigator.userAgent);

/** Runs TubeBuddy's sign-in for `channelId`; in the app it resolves with the token when the sign-in ends (null if closed). */
export function signInToTubeBuddy(channelId: string): Promise<TubeBuddyCreds | null> {
  const url = `https://www.tubebuddy.com/oauth/AuthRedirectLogin/?channelid=${encodeURIComponent(channelId)}&redirectUrl=${encodeURIComponent('https://studio.youtube.com/')}&timeZoneOffset=${-new Date().getTimezoneOffset() / 60}`;
  if (!inApp()) { window.open(url, '_blank', 'noopener'); return Promise.resolve(null); }
  return new Promise(resolve => {
    const got = (e: Event) => {
      window.removeEventListener('tubebuddy-token', got);
      const d = (e as CustomEvent<{ token: string; channel: string } | null>).detail;
      if (!d) return resolve(null);
      const creds = { channelId: d.channel, token: d.token };
      saveTubeBuddy(creds);
      resolve(creds);
    };
    window.addEventListener('tubebuddy-token', got);
    window.open(url, '_blank');
  });
}

/** Sign in to TubeBuddy, or say which channel is signed in; a paste box for the redirect address outside the app. */
export function TubeBuddyConnect({ onChange }: { onChange?(c: TubeBuddyCreds): void }) {
  const [creds, setCreds] = useState(readTubeBuddy);
  const [busy, setBusy] = useState(false), [paste, setPaste] = useState(''), [error, setError] = useState('');
  useEffect(() => { const r = () => setCreds(readTubeBuddy()); window.addEventListener('tubebuddy-creds', r); return () => window.removeEventListener('tubebuddy-creds', r); }, []);
  const signIn = async () => {
    setError(''); setBusy(true);
    try {
      const channel = creds.channelId || (await youtubeApi.status().catch(() => null))?.channel?.id || '';
      if (!channel) { setError(tr('Connect YouTube first (or enter the TubeBuddy channel ID): the sign-in needs the channel.')); return; }
      const c = await signInToTubeBuddy(channel);
      if (c) { setCreds(c); onChange?.(c); }
      else if (inApp()) setError(tr('The sign-in window closed before TubeBuddy gave a token.'));
    } finally { setBusy(false); }
  };
  const pasted = parseTubeBuddyRedirect(paste);
  return <div className="tb-connect">
    {creds.token
      ? <span className="pick-chip connected">{tr('TubeBuddy signed in · {c}', { c: `…${creds.channelId.slice(-6)}` })}</span>
      : <span className="pick-chip">{tr('TubeBuddy not signed in')}</span>}
    <button type="button" className={creds.token ? 'quiet' : 'go'} onClick={signIn} disabled={busy}>{busy ? tr('Signing in…') : creds.token ? tr('Sign in again') : tr('Sign in to TubeBuddy')}</button>
    {!inApp() && <form className="tb-paste" onSubmit={e => { e.preventDefault(); if (pasted) { saveTubeBuddy(pasted); setCreds(pasted); onChange?.(pasted); setPaste(''); } }}>
      <input value={paste} onChange={e => setPaste(e.target.value)} placeholder={tr('Paste the tubebuddy.com/redirect?t=… address it lands on')} aria-label={tr('TubeBuddy redirect address')} />
      <button className="quiet" type="submit" disabled={!pasted}>{tr('Use')}</button>
    </form>}
    {error && <span className="error">{error}</span>}
  </div>;
}
