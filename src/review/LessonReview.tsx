// The review page of a lesson board (an interactive piece): the lesson played by its real player, as a learner meets it,
// and the comments under it. C (or Comment) and a click on the lesson starts a comment on what is there: it keeps the
// step, the controls' stops and the spot, so the creator (and the other reviewers) open the lesson where it was made.
// Comments are the board's review findings like a video's, anchored to the step's scene, their state line the quote.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react';
import { MessageSquarePlus, RotateCcw } from 'lucide-react';
import { lang, tr } from '../i18n/index.ts';
import { lessonNoteLine, lessonNoteState, lessonNoteWords } from '../lesson/build.ts';
// (for its side effect too: it defines <lesson-player> and declares the lesson's type face on the page)
import '../lesson/main.ts';
import type { LessonPlayer } from '../lesson/main.ts';
import type { Lesson } from '../lesson/types.ts';
import { cardSize } from '../lesson/size.ts';
import { authorOf } from '../storyboard/share.ts';
import type { Finding, FrameArea, StoryboardDoc } from '../storyboard/types.ts';

type Where = NonNullable<LessonPlayer['where']>;
/** A comment being written: the spot clicked (fractions of the card), what is there, and the lesson's state then. */
export interface LessonTarget { scene: string; quote: string; area: FrameArea; where: Where; on: string }
interface Placed { f: Finding; step: string; knobs: Record<string, string>; x: number; y: number }

const when = (at: number) => new Date(at).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });
/** Where keys type text (the lesson's sliders are range inputs: C still comments from them). */
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || !!t.closest('textarea, select, input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"])'));

export default function LessonReview({ board, doc, comments, busy, error, onComment, onReply }: {
  /** The board whose lesson is played (the invite's, or the one the owner previews). */
  board: string;
  doc: StoryboardDoc;
  comments: Finding[];
  busy: boolean;
  error: string;
  /** Saves the comment; false when it was not saved (the composer stays open with its words). */
  onComment(target: LessonTarget, text: string): Promise<boolean>;
  onReply(id: string, text: string): Promise<boolean>;
}) {
  const host = useRef<HTMLDivElement>(null), player = useRef<LessonPlayer | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [failed, setFailed] = useState('');
  const [step, setStep] = useState('');
  const [commenting, setCommenting] = useState(false);
  const [target, setTarget] = useState<LessonTarget | null>(null);
  const [text, setText] = useState('');
  const [focus, setFocus] = useState<string | null>(null);
  const [all, setAll] = useState(true);

  // the lesson, built by the studio from the board's files, played once
  useEffect(() => {
    let gone = false;
    (async () => {
      try {
        const res = await fetch(`/api/storyboards/${encodeURIComponent(board)}/lesson`);
        const body = await res.json() as Lesson & { problems?: string[]; error?: string };
        if (!res.ok) throw new Error(body.error ?? res.statusText);
        if (gone || !host.current) return;
        const { problems: _p, ...played } = body;
        const el = document.createElement('lesson-player') as LessonPlayer;
        el.given = { lesson: played, base: location.href };
        host.current.replaceChildren(el);
        player.current = el;
        el.addEventListener('lesson-event', () => { const w = el.where; if (w) setStep(w.step); });
        setLesson(played);
      } catch (e) { if (!gone) setFailed((e as Error).message); }
    })();
    return () => { gone = true; player.current?.remove(); player.current = null; };
  }, [board]);

  const knobNames = useMemo(() => Object.keys(lesson?.knobs ?? {}), [lesson]);
  const placed = useMemo(() => comments.flatMap((f): Placed[] => {
    const s = lessonNoteState(f.anchor?.quote ?? '', knobNames);
    return s ? [{ f, ...s }] : [];
  }), [comments, knobNames]);
  const numbered = useMemo(() => new Map([...placed].sort((a, b) => a.f.at - b.f.at).map((p, i) => [p.f.id, i + 1])), [placed]);
  const here = placed.filter(p => p.step === step);
  const shown = (all ? placed : here).slice().sort((a, b) => b.f.at - a.f.at);
  const stepOf = (id: string) => lesson?.steps.findIndex(s => s.id === id) ?? -1;

  // C comments on what is under the pointer, Esc stops
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.composedPath()[0] ?? e.target)) return;
      if ((e.key === 'c' || e.key === 'C') && !target && lesson) { e.preventDefault(); setCommenting(v => !v); }
      else if (e.key === 'Escape' && commenting) setCommenting(false);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [commenting, target, lesson]);

  const catchClick = (e: ReactMouseEvent) => {
    const p = player.current, at = p?.describeAt(e.clientX, e.clientY), where = p?.where;
    if (!at || !where) return;
    setTarget({ scene: where.step, quote: lessonNoteLine(where, at), area: { x: at.x, y: at.y, w: 0, h: 0 }, where, on: at.on });
    setCommenting(false); setFocus(null);
  };
  const open = (p: Placed) => { player.current?.jump(p.step, p.knobs); setFocus(p.f.id); };
  const close = () => { setTarget(null); setText(''); };
  const size = lesson ? cardSize(lesson) : [960, 600];

  return <>
    <figure className="review-player lesson-review-player">
      <div className="lesson-review-frame" style={{ '--aspect': size[0] / size[1] } as CSSProperties}>
        <div ref={host} className="lesson-review-host" />
        {lesson && <div className="review-pins">
          {here.map(p => <span key={p.f.id} className={`lesson-review-pin${focus === p.f.id ? ' focus' : ''}`} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }} title={`${authorOf(p.f)}: ${p.f.text}`}>{numbered.get(p.f.id)}</span>)}
          {target && target.scene === step && <span className="lesson-review-pin draft" style={{ left: `${target.area.x * 100}%`, top: `${target.area.y * 100}%` }} />}
        </div>}
        {commenting && <div className="review-pin-layer" onClick={catchClick}><span className="review-pin-hint">{tr('Click what the comment is about · Esc stops')}</span></div>}
        {failed && <div className="review-ended"><h1>{tr('The lesson does not play')}</h1><p>{failed}</p></div>}
      </div>
      <figcaption className="review-controls">
        <button type="button" className={`quiet review-pin-btn${commenting ? ' on' : ''}`} aria-pressed={commenting} disabled={!lesson || !!target} onClick={() => setCommenting(v => !v)} title={tr('Comment (C): click what the comment is about')}>
          <MessageSquarePlus size={16} aria-hidden="true" />{tr('Comment')}</button>
        <button type="button" className="quiet review-pin-btn" disabled={!lesson} onClick={() => player.current?.reset()} title={tr('Start again as a new learner')}><RotateCcw size={16} aria-hidden="true" />{tr('Start again')}</button>
        <span className="spacer" />
        {lesson && step && <span className="tc">{tr('Step')} {stepOf(step) + 1} / {lesson.steps.length}</span>}
      </figcaption>
    </figure>

    <section className="review-comments" aria-labelledby="review-comments-h">
      {target && <form className="review-compose" onSubmit={async e => { e.preventDefault(); if (text.trim() && await onComment(target, text.trim())) close(); }}>
        <p><b>{tr('Comment on step {n}', { n: target.where.index + 1 })}</b> · {target.where.title}{Object.entries(target.where.knobs).map(([k, v]) => ` · ${k} ${v}`).join('')}</p>
        <p className="hint">{tr('On {what}. The spot is marked on the lesson.', { what: target.on })}</p>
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
          <button type="button" role="radio" aria-checked={!all} onClick={() => setAll(false)}>{tr('This step')} {here.length}</button>
          <button type="button" role="radio" aria-checked={all} onClick={() => setAll(true)}>{tr('All')} {placed.length}</button>
        </span>
      </h3>
      {shown.length
        ? <div className="review-threads">{shown.map(p => <Thread key={p.f.id} p={p} n={numbered.get(p.f.id) ?? 0} index={stepOf(p.step)} title={lesson?.steps.find(s => s.id === p.step)?.title ?? doc.scenes.find(s => s.id === p.step)?.title ?? p.step}
          focused={focus === p.f.id} busy={busy} onOpen={() => open(p)} onReply={t => onReply(p.f.id, t)} />)}</div>
        : <p className="hint">{all ? tr('No comments yet. Press C (or Comment) and click what should change.') : tr('No comments on this step yet.')}</p>}
    </section>
  </>;
}

function Thread({ p, n, index, title, focused, busy, onOpen, onReply }: { p: Placed; n: number; index: number; title: string; focused: boolean; busy: boolean; onOpen(): void; onReply(text: string): Promise<boolean> }) {
  const [reply, setReply] = useState('');
  const ref = useRef<HTMLElement>(null), f = p.f;
  useEffect(() => { if (focused) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [focused]);
  const knobs = Object.entries(p.knobs).map(([k, v]) => `${k} ${v}`).join(', ');
  return <article ref={ref} className={`review-thread${f.resolved ? ' resolved' : ''}${focused ? ' focus' : ''}`}>
    <header>
      <span className="lesson-review-n" aria-hidden="true">{n}</span>
      <b>{authorOf(f)}</b>
      <button type="button" className="link" onClick={onOpen} title={tr('Open the lesson where this comment was made')}>
        {tr('Step')} {index + 1} · {title}{knobs ? ` · ${knobs}` : ''}
      </button>
      <time>{when(f.at)}</time>
    </header>
    <p>{lessonNoteWords(f.text)}</p>
    {f.replies?.map(r => <p key={r.id} className="review-reply"><b>{authorOf(r)}</b> {r.text}</p>)}
    {f.resolved
      ? <p className="hint">{tr('Resolved by the creator')}</p>
      : <form className="review-reply-form" onSubmit={async e => { e.preventDefault(); if (reply.trim() && await onReply(reply.trim())) setReply(''); }}>
        <input value={reply} disabled={busy} maxLength={2000} onChange={e => setReply(e.target.value)} placeholder={tr('Reply…')} aria-label={tr('Reply to {name}', { name: authorOf(f) })} />
        <button type="submit" className="quiet" disabled={busy || !reply.trim()}>{tr('Reply')}</button>
      </form>}
  </article>;
}
