// The page an invite opens: one storyboard to watch and comment on, under the name the reviewer gives (kept on their
// device: there are no accounts yet). The owner can open it too, as /review.html?board=<id>, to see what a reviewer
// sees. What it may reach is the server's to decide (tools/share-gate.ts); this page only shows what it got.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { onServerEvent } from '../storyboard/dev-server.ts';
import { GUEST_NAME_KEY, MAX_GUEST_NAME, commentsOf, shareApi, type ShareMe, type ShareView } from '../storyboard/share.ts';
import { useModalFocus } from '../storyboard/LookPicker.tsx';
import ReviewPlayer from './ReviewPlayer.tsx';
import ScriptPanel, { type Target } from './ScriptPanel.tsx';

const storedName = () => { try { return localStorage.getItem(GUEST_NAME_KEY)?.trim() ?? ''; } catch { return ''; } };

function NameDialog({ title, name, onSave, onCancel }: { title: string; name: string; onSave(name: string): void; onCancel?(): void }) {
  const [value, setValue] = useState(name);
  // The page behind is inert while it asks: focus stays in the dialog and goes back where it was after.
  const box = useRef<HTMLFormElement>(null), field = useRef<HTMLInputElement>(null);
  useModalFocus(box);
  useEffect(() => field.current?.focus(), []);
  return <div className="review-modal-backdrop">
    <form ref={box} tabIndex={-1} className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-name-h" onSubmit={e => { e.preventDefault(); if (value.trim()) onSave(value.trim().slice(0, MAX_GUEST_NAME)); }}
      onKeyDown={e => { if (e.key === 'Escape' && onCancel) onCancel(); }}>
      <p className="review-kicker">{tr('You\'re invited to review')}</p>
      <h1 id="review-name-h">{title}</h1>
      <label className="review-field"><span>{tr('Your name')}</span>
        <input ref={field} value={value} maxLength={MAX_GUEST_NAME} onChange={e => setValue(e.target.value)} placeholder={tr('e.g. Anna')} autoComplete="name" /></label>
      <p className="hint">{tr('Shown next to your comments. Saved on this device only.')}</p>
      <div className="review-compose-actions">
        {onCancel && <button type="button" className="quiet" onClick={onCancel}>{tr('Cancel')}</button>}
        <button type="submit" className="go" disabled={!value.trim()}>{tr('Continue')}</button>
      </div>
    </form>
  </div>;
}

export default function ReviewPage() {
  // The owner previews a board by naming it; a guest's board is the invite's, whatever the address says.
  const preview = new URLSearchParams(location.search).get('board') ?? undefined;
  const [me, setMe] = useState<ShareMe | null>(null);
  const [view, setView] = useState<ShareView | null>(null);
  const [failed, setFailed] = useState('');
  const [name, setName] = useState(storedName);
  const [askName, setAskName] = useState(false);
  const [index, setIndex] = useState(0);
  const [seekTo, setSeekTo] = useState<{ t: number; k: number } | null>(null);
  const [composing, setComposing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => shareApi.view(preview).then(setView), [preview]);
  useEffect(() => {
    shareApi.me(preview).then(m => { setMe(m); document.title = `${m.title} · ${tr('Review')}`; return load(); })
      .catch(e => setFailed((e as Error).message));
  }, [preview, load]);
  // Others' comments, and the creator's changes, as they are saved.
  useEffect(() => onServerEvent<{ name: string }>('cs-motion:storyboard-changed', ({ name: n }) => { if (n === me?.board) load().catch(() => undefined); }), [me?.board, load]);

  const comments = useMemo(() => view ? commentsOf(view.doc) : [], [view]);
  const counts = useMemo(() => view ? view.doc.scenes.map(s => comments.filter(f => f.scenes?.includes(s.id)).length) : [], [view, comments]);
  const saveName = (next: string) => { try { localStorage.setItem(GUEST_NAME_KEY, next); } catch { /* kept for this visit */ } setName(next); setAskName(false); };
  const seek = (t: number) => setSeekTo(s => ({ t, k: (s?.k ?? 0) + 1 }));
  const write = async (work: () => Promise<ShareView>) => {
    if (!name) { setAskName(true); return false; }
    setBusy(true); setError('');
    try { setView(await work()); return true; } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); }
  };
  const comment = (t: Target, text: string) => write(() => shareApi.comment({ ...(preview && { board: preview }), name, scene: t.scene, section: t.section, item: t.item, quote: t.quote, text }));
  const reply = (id: string, text: string) => write(() => shareApi.reply({ ...(preview && { board: preview }), name, id, text }));

  if (failed) return <div className="sb review-page"><div className="review-ended"><h1>{tr('This review is not available')}</h1><p>{failed}</p></div></div>;
  if (!me || !view) return <div className="sb review-page"><p className="review-loading" role="status">{tr('Opening the storyboard…')}</p></div>;
  const doc = view.doc, scene = Math.min(index, doc.scenes.length - 1);

  return <div className="sb review-page">
    <header className="topbar review-top">
      <div className="review-title"><strong>{doc.title}</strong><span className="hint">{me.role === 'owner' ? tr('Your preview of what reviewers see') : tr('Shared with you to watch and comment on')}{me.label ? ` · ${me.label}` : ''}</span></div>
      <span className="spacer" />
      <button type="button" className="review-name" onClick={() => setAskName(true)} title={tr('Change the name your comments are shown with')}>
        {name ? <><span className="review-avatar" aria-hidden="true">{name[0].toUpperCase()}</span>{name}</> : tr('Set your name')}
      </button>
    </header>
    {(askName || !name) && <NameDialog title={doc.title} name={name} onSave={saveName} onCancel={name ? () => setAskName(false) : undefined} />}
    <main className="review-layout">
      <ReviewPlayer view={view} counts={counts} seekTo={seekTo} pauseWhen={composing} onScene={setIndex} />
      <ScriptPanel doc={doc} index={scene} comments={comments} busy={busy} error={error} onComposing={setComposing}
        onStep={by => { const s = doc.scenes[Math.max(0, Math.min(doc.scenes.length - 1, scene + by))]; seek(s.start); }}
        onSeek={seek} onComment={comment} onReply={reply} />
    </main>
  </div>;
}
