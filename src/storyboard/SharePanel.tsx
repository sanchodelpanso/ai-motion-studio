// Share, in the storyboard's top bar: invite links that open this storyboard to watch and to comment on its narration
// and visuals (src/review/), who each was for, how often it was opened and how much was written with it, and revoking
// one. Links are made with the address the studio is reached from outside (a tunnel's), which the owner sets here.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Share2, X } from 'lucide-react';
import { lang, tr } from '../i18n/index.ts';
import { useMenu } from './menus.ts';
import { MAX_INVITE_LABEL, inviteLink, isLocalAddress, ownerLink, shareApi, type InviteView, type ShareStatus } from './share.ts';
import type { StoryboardDoc } from './types.ts';

const when = (at: number) => new Date(at).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });

function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="quiet" onClick={() => navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }, () => undefined)}
    aria-label={label}>{done ? tr('Copied') : tr('Copy')}</button>;
}

function SharePanel({ doc, onClose }: { doc: StoryboardDoc; onClose(): void }) {
  const here = isLocalAddress(location.origin) ? '' : location.origin;
  const [status, setStatus] = useState<ShareStatus | null>(null);
  const [base, setBase] = useState('');
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    let s = await shareApi.status(doc.id);
    // Opened through the tunnel, the studio knows its own address: links are made with it.
    if (!s.base && here) { await shareApi.setBase(here); s = { ...s, base: here }; }
    setStatus(s); setBase(s.base ?? '');
  }, [doc.id, here]);
  useEffect(() => { load().catch(e => setError((e as Error).message)); }, [load]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await work(); await load(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const saved = status?.base ?? '';
  const active = status?.invites.filter(i => !i.revoked) ?? [], revoked = status?.invites.filter(i => i.revoked) ?? [];
  const link = (i: InviteView) => inviteLink(saved, i.token);

  return <div className="share-panel" role="dialog" aria-labelledby="share-h">
    <div className="share-head">
      <div><p className="share-kicker">{tr('Share')}</p><h2 id="share-h">{doc.title}</h2></div>
      <button type="button" className="comments-close" aria-label={tr('Close')} onClick={onClose}><X className="glyph" /></button>
    </div>
    <p className="hint">{doc.kind === 'lesson'
      ? tr('Anyone with an invite link can try this lesson as a learner would (its live conversations too) and comment on what they click, at the step and settings they are on. Their comments show in the Lesson tab. They cannot edit it, run anything else or export.')
      : tr('Anyone with an invite link can watch and listen to this storyboard, and comment on its scenes or on a part of the picture. They cannot edit it, run anything or export.')}</p>

    <form className="share-row" onSubmit={e => { e.preventDefault(); run(() => shareApi.setBase(base)); }}>
      <label className="share-field"><span>{tr('Public address')}</span>
        <input value={base} onChange={e => setBase(e.target.value)} placeholder="https://name.trycloudflare.com" inputMode="url" spellCheck={false} /></label>
      <button type="submit" className="quiet" disabled={busy || base.trim() === saved}>{tr('Save')}</button>
    </form>
    <p className="hint">{saved
      ? tr('Where the studio is reached from outside, such as your Cloudflare tunnel. A quick tunnel gets a new address each time it starts: update it here and copy the links again; they keep working.')
      : tr('Set the address your tunnel gives the studio first: links made with this computer\'s own address open nowhere else.')}</p>

    <form className="share-row" onSubmit={e => { e.preventDefault(); run(async () => { await shareApi.create(doc.id, label); setLabel(''); }); }}>
      <label className="share-field"><span>{tr('For (optional)')}</span>
        <input value={label} maxLength={MAX_INVITE_LABEL} onChange={e => setLabel(e.target.value)} placeholder={tr('e.g. For Anna')} /></label>
      <button type="submit" className="go" disabled={busy || !status}>{tr('Create invite link')}</button>
    </form>
    {error && <p className="error" role="alert">{error}</p>}

    {!!active.length && <ul className="share-invites">{active.map(i => <li key={i.id}>
      <div className="share-invite-head"><b>{i.label || tr('Invite')}</b>
        <span className="hint">{tr('made {when}', { when: when(i.created) })} · {i.opened ? tr('opened {n}×, last {when}', { n: i.opened, when: when(i.lastOpened!) }) : tr('not opened yet')} · {tr('{n} comments', { n: i.comments })}</span></div>
      <div className="share-row">
        <input readOnly value={saved ? link(i) : tr('Set the public address to get the link')} aria-label={tr('Invite link')} onFocus={e => e.currentTarget.select()} />
        {saved && <Copy text={link(i)} label={tr('Copy the invite link')} />}
        <button type="button" className="quiet danger" disabled={busy} onClick={() => { if (confirm(tr('Revoke this link? Whoever has it can no longer open the storyboard. Their comments stay.'))) run(() => shareApi.revoke(i.id)); }}>{tr('Revoke')}</button>
      </div>
    </li>)}</ul>}
    {status && !active.length && <p className="hint">{tr('No invite links yet.')}</p>}
    {!!revoked.length && <details className="share-more"><summary>{tr('Revoked ({n})', { n: revoked.length })}</summary>
      <ul className="share-invites">{revoked.map(i => <li key={i.id} className="revoked"><b>{i.label || tr('Invite')}</b> <span className="hint">{tr('revoked {when}', { when: when(i.revoked!) })} · {tr('{n} comments', { n: i.comments })}</span></li>)}</ul>
    </details>}

    <a className="share-preview" href={`/review.html?board=${encodeURIComponent(doc.id)}`} target="_blank" rel="noreferrer">{tr('See what reviewers see')} ↗</a>
    {status && saved && <details className="share-more">
      <summary>{tr('Your own full-access link')}</summary>
      <p className="hint">{tr('Opens the whole studio through the tunnel, as at this computer: for you on another device. Do not share it.')}</p>
      <div className="share-row"><input readOnly value={ownerLink(saved, status.ownerKey)} aria-label={tr('Your full-access link')} onFocus={e => e.currentTarget.select()} /><Copy text={ownerLink(saved, status.ownerKey)} label={tr('Copy your full-access link')} /></div>
    </details>}
  </div>;
}

/** Share, as an icon in the top bar; its panel follows the rule for menus (one open, closed by a press outside). */
export default function ShareButton({ doc }: { doc: StoryboardDoc }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  useMenu(open, () => setOpen(false), root);
  return <span className="share-menu" ref={root}>
    <button type="button" className="topbar-icon" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(o => !o)}
      aria-label={tr('Share')} title={`${tr('Share')}: ${tr('Invite people to watch and comment')}`}>
      <Share2 />
    </button>
    {open && <SharePanel doc={doc} onClose={() => setOpen(false)} />}
  </span>;
}
