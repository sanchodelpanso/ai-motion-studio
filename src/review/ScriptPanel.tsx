// What a reviewer reads and comments on: the scene at the playhead, its narration sentence by sentence and what
// viewers see, item by item, each with its comments; and the threads, this scene's or the whole video's, with who
// wrote each comment and reply. Comments are the plan's own (findings anchored to a part of a scene), so the creator
// reads and applies them in the Plan tab.
import { useState } from 'react';
import { tr } from '../i18n/index.ts';
import { authorOf, type GuestSection } from '../storyboard/share.ts';
import { COMMENT_SECTION_LABELS, isPause, pad2, timecode, visualLine, type Finding, type StoryboardDoc } from '../storyboard/types.ts';

export interface Target { scene: string; section: GuestSection; item: number; quote: string }

const when = (at: number) => new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const CommentIcon = () => <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.25 3.75h11.5a1.5 1.5 0 0 1 1.5 1.5v7.25a1.5 1.5 0 0 1-1.5 1.5H9l-4.25 3v-3H4.25a1.5 1.5 0 0 1-1.5-1.5V5.25a1.5 1.5 0 0 1 1.5-1.5Z" /></svg>;

function Thread({ doc, finding: f, showScene, busy, onReply, onOpen }: { doc: StoryboardDoc; finding: Finding; showScene: boolean; busy: boolean; onReply(text: string): Promise<boolean>; onOpen(): void }) {
  const [reply, setReply] = useState('');
  const i = doc.scenes.findIndex(s => s.id === f.scenes?.[0]);
  return <article className={`review-thread${f.resolved ? ' resolved' : ''}`}>
    <header>
      <b>{authorOf(f)}</b>
      <button type="button" className="link" onClick={onOpen} title={tr('Go to it in the video')}>
        {showScene && i >= 0 ? `${tr('SC')} ${pad2(i + 1)} · ` : ''}{tr(COMMENT_SECTION_LABELS[f.anchor!.section])}{f.anchor?.item !== undefined ? ` ${pad2(f.anchor.item + 1)}` : ''}
      </button>
      <time>{when(f.at)}</time>
    </header>
    {f.anchor?.quote && <blockquote>{f.anchor.quote}</blockquote>}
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

export default function ScriptPanel({ doc, index, comments, busy, error, onStep, onSeek, onComment, onReply, onComposing }: {
  doc: StoryboardDoc; index: number; comments: Finding[]; busy: boolean; error: string;
  onStep(by: number): void;
  onSeek(t: number): void;
  /** Saves the comment; false when it was not saved (the composer stays open with its words). */
  onComment(target: Target, text: string): Promise<boolean>;
  onReply(id: string, text: string): Promise<boolean>;
  /** A comment is being written: the video waits. */
  onComposing(on: boolean): void;
}) {
  const scene = doc.scenes[index];
  const [target, setTargetState] = useState<Target | null>(null);
  const [text, setText] = useState('');
  const [all, setAll] = useState(false);
  const setTarget = (t: Target | null) => { setTargetState(t); onComposing(!!t); if (!t) setText(''); };
  const here = comments.filter(f => f.scenes?.includes(scene.id));
  const on = (section: GuestSection, item: number) => here.filter(f => f.anchor?.section === section && f.anchor.item === item).length;
  const shown = (all ? comments : here).slice().sort((a, b) => b.at - a.at);
  const comment = (section: GuestSection, item: number, quote: string) => setTarget({ scene: scene.id, section, item, quote });
  const Count = ({ n }: { n: number }) => n ? <span className="review-item-count" aria-label={tr('{n} comments', { n })}>{n}</span> : null;
  const composing = target && doc.scenes.find(s => s.id === target.scene);

  return <aside className="review-script" aria-label={tr('Script and comments')}>
    <div className="review-scene-head">
      <button type="button" className="quiet" disabled={index === 0} aria-label={tr('Previous scene')} onClick={() => onStep(-1)}>‹</button>
      <div><p className="review-kicker">{tr('Scene')} {pad2(index + 1)} · {timecode(scene.start)}–{timecode(scene.end)}</p><h2>{scene.title}</h2></div>
      <button type="button" className="quiet" disabled={index === doc.scenes.length - 1} aria-label={tr('Next scene')} onClick={() => onStep(1)}>›</button>
    </div>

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
      <p><b>{tr('Comment on')} {tr(COMMENT_SECTION_LABELS[target.section]).toLowerCase()} {pad2(target.item + 1)}</b>{target.scene !== scene.id && ` · ${composing.title}`}</p>
      <blockquote>{target.quote}</blockquote>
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
        ? <div className="review-threads">{shown.map(f => <Thread key={f.id} doc={doc} finding={f} showScene={all} busy={busy} onReply={t => onReply(f.id, t)}
          onOpen={() => { const s = doc.scenes.find(x => x.id === f.scenes?.[0]); if (s) onSeek(s.start); }} />)}</div>
        : <p className="hint">{all ? tr('No comments yet. Use the comment button beside a sentence or a visual.') : tr('No comments on this scene yet.')}</p>}
    </section>
  </aside>;
}
