// What a reviewer reads and comments on: the scene at the playhead as a whole, its narration sentence by sentence and
// what viewers see, item by item, each with its comments (a part of the picture is marked on the player); and the threads, this scene's or the whole video's, with who
// wrote each comment and reply. Comments are the plan's own (findings anchored to a part of a scene), so the creator
// reads and applies them in the Plan tab.
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, MessageSquare, MessageSquarePlus } from 'lucide-react';
import { lang, tr } from '../i18n/index.ts';
import { authorOf, type GuestSection } from '../storyboard/share.ts';
import { COMMENT_SECTION_LABELS, isPause, pad2, timecode, visualLine, type Finding, type FrameArea, type StoryboardDoc } from '../storyboard/types.ts';

/** What a comment being written is on: a sentence or a visual (`item`), the scene, or a part of its picture. */
export interface Target { scene: string; section: GuestSection; item?: number; quote: string; at?: number; area?: FrameArea }

const when = (at: number) => new Date(at).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });
const CommentIcon = () => <MessageSquare />;

function Thread({ doc, finding: f, showScene, focused, busy, onReply, onOpen }: { doc: StoryboardDoc; finding: Finding; showScene: boolean; focused: boolean; busy: boolean; onReply(text: string): Promise<boolean>; onOpen(): void }) {
  const [reply, setReply] = useState('');
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (focused) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [focused]);
  const i = doc.scenes.findIndex(s => s.id === f.scenes?.[0]), a = f.anchor!;
  // A part of the picture shows on the frame, so its quote (the same in words, for the creator) is left out here.
  const where = a.area ? `${tr('Picture')} · ${timecode((doc.scenes[i]?.start ?? 0) + (a.at ?? 0))}` : `${tr(COMMENT_SECTION_LABELS[a.section])}${a.item !== undefined ? ` ${pad2(a.item + 1)}` : ''}`;
  return <article ref={ref} className={`review-thread${f.resolved ? ' resolved' : ''}${focused ? ' focus' : ''}`}>
    <header>
      <b>{authorOf(f)}</b>
      <button type="button" className="link" onClick={onOpen} title={tr('Go to it in the video')}>
        {showScene && i >= 0 ? `${tr('SC')} ${pad2(i + 1)} · ` : ''}{where}
      </button>
      <time>{when(f.at)}</time>
    </header>
    {a.quote && !a.area && <blockquote>{a.quote}</blockquote>}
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

export default function ScriptPanel({ doc, index, comments, busy, error, target, focus, onTarget, onOpen, onStep, onSeek, onComment, onReply }: {
  doc: StoryboardDoc; index: number; comments: Finding[]; busy: boolean; error: string;
  /** The comment being written (the video waits while there is one), and the comment opened on the frame. */
  target: Target | null;
  focus: string | null;
  onTarget(target: Target | null): void;
  /** Goes to a comment in the video: its scene, or the moment and part of the picture it marks. */
  onOpen(comment: Finding): void;
  onStep(by: number): void;
  onSeek(t: number): void;
  /** Saves the comment; false when it was not saved (the composer stays open with its words). */
  onComment(target: Target, text: string): Promise<boolean>;
  onReply(id: string, text: string): Promise<boolean>;
}) {
  const scene = doc.scenes[index];
  const [text, setText] = useState('');
  const [all, setAll] = useState(false);
  const setTarget = (t: Target | null) => { onTarget(t); if (!t) setText(''); };
  const here = comments.filter(f => f.scenes?.includes(scene.id));
  const on = (section: GuestSection, item: number) => here.filter(f => f.anchor?.section === section && f.anchor.item === item).length;
  const shown = (all ? comments : here).slice().sort((a, b) => b.at - a.at);
  const comment = (section: GuestSection, item: number, quote: string) => setTarget({ scene: scene.id, section, item, quote });
  const Count = ({ n }: { n: number }) => n ? <span className="review-item-count" aria-label={tr('{n} comments', { n })}>{n}</span> : null;
  const composing = target && doc.scenes.find(s => s.id === target.scene);
  const about = !target ? '' : target.area ? `${tr('Comment on the picture at')} ${timecode((composing?.start ?? 0) + (target.at ?? 0))}`
    : target.item === undefined ? tr('Comment on the whole scene') : `${tr('Comment on')} ${tr(COMMENT_SECTION_LABELS[target.section]).toLowerCase()} ${pad2(target.item + 1)}`;

  return <aside className="review-script" aria-label={tr('Script and comments')}>
    <div className="review-scene-head">
      <button type="button" className="quiet" disabled={index === 0} aria-label={tr('Previous scene')} onClick={() => onStep(-1)}><ChevronLeft className="glyph" /></button>
      <div><p className="review-kicker">{tr('Scene')} {pad2(index + 1)} · {timecode(scene.start)}–{timecode(scene.end)}</p><h2>{scene.title}</h2></div>
      <button type="button" className="quiet" disabled={index === doc.scenes.length - 1} aria-label={tr('Next scene')} onClick={() => onStep(1)}><ChevronRight className="glyph" /></button>
    </div>
    <button type="button" className="quiet review-scene-comment" onClick={() => setTarget({ scene: scene.id, section: 'scene', quote: scene.title })}>
      <MessageSquarePlus className="glyph" />{tr('Comment on the whole scene')}
    </button>

    <section className="review-part" aria-labelledby="review-narration-h">
      <h3 id="review-narration-h">{tr('Narration')}<span>{tr('what the viewer hears')}</span></h3>
      <ol className="review-lines">{scene.narration.map((n, item) => isPause(n)
        ? <li key={n.id} className="review-pause">{tr('Pause')} · {n.pause}</li>
        : <li key={n.id} className={target?.scene === scene.id && target.section === 'narration' && target.item === item ? 'on' : ''}>
          <span>{n.say}</span><Count n={on('narration', item)} />
          <button type="button" className="review-comment-btn" aria-label={tr('Comment on this sentence')} title={tr('Comment on this sentence')} onClick={() => comment('narration', item, n.say)}><CommentIcon /></button>
        </li>)}</ol>
    </section>

    {!!scene.visuals.length && <section className="review-part" aria-labelledby="review-visuals-h">
      <h3 id="review-visuals-h">{tr('What viewers see')}<span>{tr('in order')}</span></h3>
      <ol className="review-lines">{scene.visuals.map((value, item) => {
        const line = visualLine(value);
        return <li key={`${item}-${value}`} className={target?.scene === scene.id && target.section === 'visuals' && target.item === item ? 'on' : ''}>
          {line.at !== undefined && <button type="button" className="review-at" title={tr('Go to this moment')} onClick={() => onSeek(scene.start + line.at!)}>{line.at.toFixed(1)} s</button>}
          <span>{line.text}</span><Count n={on('visuals', item)} />
          <button type="button" className="review-comment-btn" aria-label={tr('Comment on what viewers see here')} title={tr('Comment on what viewers see here')} onClick={() => comment('visuals', item, line.text)}><CommentIcon /></button>
        </li>;
      })}</ol>
    </section>}

    {target && composing && <form className="review-compose" onSubmit={async e => { e.preventDefault(); if (text.trim() && await onComment(target, text.trim())) setTarget(null); }}>
      <p><b>{about}</b>{target.scene !== scene.id && ` · ${composing.title}`}</p>
      {target.area ? <p className="hint">{tr('The part you marked is shown on the picture.')}</p> : <blockquote>{target.quote}</blockquote>}
      <textarea autoFocus rows={3} maxLength={2000} value={text} disabled={busy} onChange={e => setText(e.target.value)} placeholder={tr('What should the creator know?')}
        onKeyDown={e => { if (e.key === 'Escape') setTarget(null); if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit(); }} />
      <div className="review-compose-actions">
        <button type="button" className="quiet" onClick={() => setTarget(null)}>{tr('Cancel')}</button>
        <button type="submit" className="go" disabled={busy || !text.trim()}>{busy ? tr('Saving…') : tr('Comment')}</button>
      </div>
    </form>}
    {error && <p className="error" role="alert">{error}</p>}

    <section className="review-part" aria-labelledby="review-comments-h">
      <h3 id="review-comments-h">{tr('Comments')}
        <span className="review-scope" role="radiogroup" aria-label={tr('Comments shown')}>
          <button type="button" role="radio" aria-checked={!all} onClick={() => setAll(false)}>{tr('This scene')} {here.length}</button>
          <button type="button" role="radio" aria-checked={all} onClick={() => setAll(true)}>{tr('All')} {comments.length}</button>
        </span>
      </h3>
      {shown.length
        ? <div className="review-threads">{shown.map(f => <Thread key={f.id} doc={doc} finding={f} showScene={all} focused={f.id === focus} busy={busy} onReply={t => onReply(f.id, t)} onOpen={() => onOpen(f)} />)}</div>
        : <p className="hint">{all ? tr('No comments yet. Comment on the whole scene, on a part of the picture, or beside a sentence or a visual.') : tr('No comments on this scene yet.')}</p>}
    </section>
  </aside>;
}
