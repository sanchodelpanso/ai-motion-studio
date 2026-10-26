// The comments under the video: the one being written (on the scene, or on a part of its picture marked on the player)
// and the threads, this scene's or the whole video's, with who wrote each comment and reply. A reviewer only watches
// and listens: the plan stays with the creator. Comments are the plan's own (findings anchored to a scene), so the
// creator reads them in the studio and hands them on to the agent from there.
import { useEffect, useRef, useState } from 'react';
import { lang, tr } from '../i18n/index.ts';
import { authorOf, type GuestSection } from '../storyboard/share.ts';
import { COMMENT_SECTION_LABELS, pad2, timecode, type Finding, type FrameArea, type StoryboardDoc } from '../storyboard/types.ts';

/** What a comment being written is on: the scene at a moment, or a part of its picture then. */
export interface Target { scene: string; section: GuestSection; item?: number; quote: string; at?: number; area?: FrameArea }

const when = (at: number) => new Date(at).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });

/** Where a comment points, as its link says: the picture or the scene at a moment, or (older ones) a line of the plan. */
export function whereOf(doc: StoryboardDoc, f: Finding): string {
  const a = f.anchor!, s = doc.scenes.find(x => x.id === f.scenes?.[0]);
  if (a.at !== undefined) return `${a.area ? tr('Picture') : tr('Scene')} · ${timecode((s?.start ?? 0) + a.at)}`;
  return `${tr(COMMENT_SECTION_LABELS[a.section])}${a.item !== undefined ? ` ${pad2(a.item + 1)}` : ''}`;
}

function Thread({ doc, finding: f, showScene, focused, busy, onReply, onOpen }: { doc: StoryboardDoc; finding: Finding; showScene: boolean; focused: boolean; busy: boolean; onReply(text: string): Promise<boolean>; onOpen(): void }) {
  const [reply, setReply] = useState('');
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (focused) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [focused]);
  const i = doc.scenes.findIndex(s => s.id === f.scenes?.[0]), a = f.anchor!;
  return <article ref={ref} className={`review-thread${f.resolved ? ' resolved' : ''}${focused ? ' focus' : ''}`}>
    <header>
      <b>{authorOf(f)}</b>
      <button type="button" className="link" onClick={onOpen} title={tr('Go to it in the video')}>
        {showScene && i >= 0 ? `${tr('SC')} ${pad2(i + 1)} · ` : ''}{whereOf(doc, f)}
      </button>
      <time>{when(f.at)}</time>
    </header>
    {/* A part of the picture shows on the frame, and a scene's title is the scene: only a line of the plan is quoted. */}
    {a.quote && a.at === undefined && a.section !== 'scene' && <blockquote>{a.quote}</blockquote>}
    <p>{f.text}</p>
    {f.replies?.map(r => <p key={r.id} className="review-reply"><b>{authorOf(r)}</b> {r.text}</p>)}
    {f.resolved
      ? <p className="hint">{tr('Resolved by the creator')}</p>
      : <form className="review-reply-form" onSubmit={async e => { e.preventDefault(); if (reply.trim() && await onReply(reply.trim())) setReply(''); }}>
        <input value={reply} disabled={busy} maxLength={2000} onChange={e => setReply(e.target.value)} placeholder={tr('Reply…')} aria-label={tr('Reply to {name}', { name: authorOf(f) })} />
        <button type="submit" className="quiet" disabled={busy || !reply.trim()}>{tr('Reply')}</button>
      </form>}
  </article>;
}

export default function CommentsPanel({ doc, index, comments, busy, error, target, focus, onTarget, onOpen, onComment, onReply }: {
  doc: StoryboardDoc; index: number; comments: Finding[]; busy: boolean; error: string;
  /** The comment being written (the video waits while there is one), and the comment opened on the frame. */
  target: Target | null;
  focus: string | null;
  onTarget(target: Target | null): void;
  /** Goes to a comment in the video: its moment, and the part of the picture it marks. */
  onOpen(comment: Finding): void;
  /** Saves the comment; false when it was not saved (the composer stays open with its words). */
  onComment(target: Target, text: string): Promise<boolean>;
  onReply(id: string, text: string): Promise<boolean>;
}) {
  const scene = doc.scenes[index];
  const [text, setText] = useState('');
  const [all, setAll] = useState(false);
  const close = () => { onTarget(null); setText(''); };
  const here = comments.filter(f => f.scenes?.includes(scene.id));
  const shown = (all ? comments : here).slice().sort((a, b) => b.at - a.at);
  const on = target && doc.scenes.find(s => s.id === target.scene);
  const about = !target || !on ? '' : `${target.area ? tr('Comment on the picture at') : tr('Comment on the scene at')} ${timecode(on.start + (target.at ?? 0))}`;

  return <section className="review-comments" aria-labelledby="review-comments-h">
    {target && on && <form className="review-compose" onSubmit={async e => { e.preventDefault(); if (text.trim() && await onComment(target, text.trim())) close(); }}>
      <p><b>{about}</b> · {tr('SC')} {pad2(doc.scenes.indexOf(on) + 1)} {on.title}</p>
      {target.area && <p className="hint">{tr('The part you marked is shown on the picture.')}</p>}
      <textarea autoFocus rows={3} maxLength={2000} value={text} disabled={busy} onChange={e => setText(e.target.value)} placeholder={tr('What should the creator know?')}
        onKeyDown={e => { if (e.key === 'Escape') close(); if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit(); }} />
      <div className="review-compose-actions">
        <button type="button" className="quiet" onClick={close}>{tr('Cancel')}</button>
        <button type="submit" className="go" disabled={busy || !text.trim()}>{busy ? tr('Saving…') : tr('Comment')}</button>
      </div>
    </form>}
    {error && <p className="error" role="alert">{error}</p>}

    <h3 id="review-comments-h">{tr('Comments')}
      <span className="review-scope" role="radiogroup" aria-label={tr('Comments shown')}>
        <button type="button" role="radio" aria-checked={!all} onClick={() => setAll(false)}>{tr('This scene')} {here.length}</button>
        <button type="button" role="radio" aria-checked={all} onClick={() => setAll(true)}>{tr('All')} {comments.length}</button>
      </span>
    </h3>
    {shown.length
      ? <div className="review-threads">{shown.map(f => <Thread key={f.id} doc={doc} finding={f} showScene={all} focused={f.id === focus} busy={busy} onReply={t => onReply(f.id, t)} onOpen={() => onOpen(f)} />)}</div>
      : <p className="hint">{all ? tr('No comments yet. Pause where something should change and comment on the scene or on a part of the picture.') : tr('No comments on this scene yet.')}</p>}
  </section>;
}
