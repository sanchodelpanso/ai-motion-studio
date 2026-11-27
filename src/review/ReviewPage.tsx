// The page an invite opens: one storyboard to watch, listen to and comment on (the video, and the comments under it), under the name the reviewer gives (kept on their
// device: there are no accounts yet). The owner can open it too, as /review.html?board=<id>, to see what a reviewer
// sees. What it may reach is the server's to decide (tools/share-gate.ts); this page only shows what it got.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { onServerEvent } from '../storyboard/dev-server.ts';
import { GUEST_NAME_KEY, MAX_GUEST_NAME, authorOf, commentsOf, shareApi, type ShareComments, type ShareMe, type ShareView, type ShareWritten } from '../storyboard/share.ts';
import { frameStyle, type Finding } from '../storyboard/types.ts';
import ReviewPlayer, { type CommentMark, type FrameMark } from './ReviewPlayer.tsx';
import CommentsPanel, { type Target } from './CommentsPanel.tsx';
import LessonReview, { type LessonTarget } from './LessonReview.tsx';

const storedName = () => { try { return localStorage.getItem(GUEST_NAME_KEY)?.trim() ?? ''; } catch { return ''; } };

function NameDialog({ title, name, onSave, onCancel }: { title: string; name: string; onSave(name: string): void; onCancel?(): void }) {
  const [value, setValue] = useState(name);
  return <div className="review-modal-backdrop">
    <form className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-name-h" onSubmit={e => { e.preventDefault(); if (value.trim()) onSave(value.trim().slice(0, MAX_GUEST_NAME)); }}
      onKeyDown={e => { if (e.key === 'Escape' && onCancel) onCancel(); }}>
      <p className="review-kicker">{tr('You\'re invited to review')}</p>
      <h1 id="review-name-h">{title}</h1>
      <label className="review-field"><span>{tr('Your name')}</span>
        <input autoFocus value={value} maxLength={MAX_GUEST_NAME} onChange={e => setValue(e.target.value)} placeholder={tr('e.g. Anna')} autoComplete="name" /></label>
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
  const [target, setTarget] = useState<Target | null>(null);
  const [marking, setMarking] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // The storyboard is large: after the first load only the comments come, and only when they have changed (their
  // hash), unless the rest has (its stamp). A comment or reply written here comes back alone.
  const known = useRef({ stamp: '', hash: '' });
  const load = useCallback(() => shareApi.view(preview).then(v => { known.current = { stamp: v.stamp, hash: v.hash }; setView(v); }), [preview]);
  const findings = (change: (f: Finding[]) => Finding[]) => setView(v => v && { ...v, doc: { ...v.doc, review: { revision: 0, ...v.doc.review, findings: change(v.doc.review?.findings ?? []) } } });
  const take = useCallback(async (c: ShareComments) => {
    if (c.stamp !== known.current.stamp) return load();
    if (c.comments) { const next = c.comments; findings(() => next); }
    known.current.hash = c.hash;
  }, [load]);
  const took = async (w: ShareWritten) => {
    if (w.stamp !== known.current.stamp) return load();
    const { comment: made, reply: answer } = w;
    if (made) findings(f => [...f, made]);
    if (answer) findings(f => f.map(x => x.id === answer.id ? { ...x, replies: [...(x.replies ?? []), answer.reply] } : x));
    // Someone else's comment written meanwhile is not here yet: the old hash makes the next look fetch them all.
    if (w.before === known.current.hash) known.current.hash = w.hash;
  };
  useEffect(() => {
    shareApi.me(preview).then(m => { setMe(m); document.title = `${m.title} · ${tr('Review')}`; return load(); })
      .catch(e => setFailed((e as Error).message));
  }, [preview, load]);
  // Others' comments, and the creator's changes, as they are saved.
  // A write of this page's is heard before its answer comes: it is looked into once the answer is in.
  const writing = useRef(false), heard = useRef(false);
  const refresh = useCallback(() => shareApi.comments(preview, known.current.hash).then(take).catch(() => undefined), [preview, take]);
  useEffect(() => onServerEvent<{ name: string }>('cs-motion:storyboard-changed', ({ name: n }) => {
    if (n !== me?.board) return;
    if (writing.current) heard.current = true; else refresh();
  }), [me?.board, refresh]);

  const comments = useMemo(() => view ? commentsOf(view.doc) : [], [view]);
  const marks = useMemo(() => comments.flatMap((f): CommentMark[] => f.anchor?.area && f.scenes?.length
    ? [{ id: f.id, scene: f.scenes[0], at: f.anchor.at ?? 0, area: f.anchor.area, title: `${authorOf(f)}: ${f.text}` }] : []), [comments]);
  const counts = useMemo(() => view ? view.doc.scenes.map(s => comments.filter(f => f.scenes?.includes(s.id)).length) : [], [view, comments]);
  const saveName = (next: string) => { try { localStorage.setItem(GUEST_NAME_KEY, next); } catch { /* kept for this visit */ } setName(next); setAskName(false); };
  const seek = (t: number) => setSeekTo(s => ({ t, k: (s?.k ?? 0) + 1 }));
  const write = async (work: () => Promise<ShareWritten>) => {
    if (!name) { setAskName(true); return false; }
    setBusy(true); setError(''); writing.current = true;
    try { await took(await work()); return true; } catch (e) { setError((e as Error).message); return false; } finally {
      setBusy(false); writing.current = false;
      if (heard.current) { heard.current = false; refresh(); }
    }
  };
  const comment = (t: Target, text: string) => write(() => shareApi.comment({ ...(preview && { board: preview }), name, scene: t.scene, section: t.section, item: t.item, quote: t.quote, at: t.at, area: t.area, text }));
  const compose = (t: Target | null) => { setTarget(t); if (t) { setFocus(null); setMarking(false); } };
  const mark = (m: FrameMark) => compose({ scene: m.scene, section: 'scene', quote: '', at: m.at, area: m.area });
  const commentScene = (m: { scene: string; at: number }) => compose({ scene: m.scene, section: 'scene', quote: view?.doc.scenes.find(x => x.id === m.scene)?.title ?? '', at: m.at });
  const open = (f: Finding) => {
    const s = view?.doc.scenes.find(x => x.id === f.scenes?.[0]);
    if (s) seek(s.start + (f.anchor?.at ?? 0));
    setFocus(f.anchor?.area ? f.id : null);
  };
  const reply = (id: string, text: string) => write(() => shareApi.reply({ ...(preview && { board: preview }), name, id, text }));
  /** A comment on a lesson: on its step's scene, at the spot clicked, its state line the quote (src/review/LessonReview.tsx). */
  const commentLesson = (t: LessonTarget, text: string) => write(() => shareApi.comment({ ...(preview && { board: preview }), name, scene: t.scene, section: 'scene', quote: t.quote, area: t.area, text }));

  if (failed) return <div className="sb review-page"><div className="review-ended"><h1>{tr('This review is not available')}</h1><p>{failed}</p></div></div>;
  if (!me || !view) return <div className="sb review-page"><p className="review-loading" role="status">{tr('Opening the storyboard…')}</p></div>;
  const doc = view.doc, scene = Math.min(index, doc.scenes.length - 1);

  return <div className="sb review-page" style={frameStyle(doc)}>
    <header className="topbar review-top">
      <div className="review-title"><strong>{doc.title}</strong><span className="hint">{me.role === 'owner' ? tr('Your preview of what reviewers see') : doc.kind === 'lesson' ? tr('Shared with you to try and comment on') : tr('Shared with you to watch and comment on')}{me.label ? ` · ${me.label}` : ''}</span></div>
      <span className="spacer" />
      <button type="button" className="review-name" onClick={() => setAskName(true)} title={tr('Change the name your comments are shown with')}>
        {name ? <><span className="review-avatar" aria-hidden="true">{name[0].toUpperCase()}</span>{name}</> : tr('Set your name')}
      </button>
    </header>
    {(askName || !name) && <NameDialog title={doc.title} name={name} onSave={saveName} onCancel={name ? () => setAskName(false) : undefined} />}
    {doc.kind === 'lesson' ? <main className="review-layout lesson-review">
      <LessonReview board={me.board} doc={doc} comments={comments} busy={busy} error={error} onComment={commentLesson} onReply={reply} />
    </main> : <main className="review-layout">
      <ReviewPlayer view={view} counts={counts} seekTo={seekTo} pauseWhen={!!target} onScene={setIndex}
        marking={marking} onMarking={setMarking} onMark={mark} onSceneComment={commentScene} marks={marks} focus={focus} onFocus={setFocus}
        draft={target?.area ? { scene: target.scene, at: target.at ?? 0, area: target.area } : null} />
      <CommentsPanel doc={doc} index={scene} comments={comments} busy={busy} error={error} target={target} focus={focus} onTarget={compose} onOpen={open}
        onComment={comment} onReply={reply} />
    </main>}
  </div>;
}
