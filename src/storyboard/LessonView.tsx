// The Lesson workspace of a lesson board (showcases/PLAN.md): the lesson played by its real player (src/lesson), as a
// learner meets it, with its steps as the scene strip above. C comments on what is clicked or on an area dragged over: the comment is
// saved with the board's others, over its step's scene, with the state it was made in (step, knob stops, the spot), so
// opening it puts the lesson back there. A saved change to any of the board's files builds the lesson again, and it
// reopens on the same step with the same stops (the player keeps where the learner is as they go).
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, Expand, Frame, History, Layers2, ListTree, Maximize2, MessageSquarePlus, MessagesSquare, Minimize2, RotateCcw, SearchCheck, Snail, TriangleAlert, Undo2 } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { lessonNoteLine, lessonNoteState, lessonNoteWords, type LessonArea } from '../lesson/build.ts';
// (for its side effect too: it defines <lesson-player> and declares the lesson's type face on the page)
import '../lesson/main.ts';
import { lessonClock } from '../lesson/clock.ts';
import LessonTransport from './LessonTransport.tsx';
import { RevisionList } from './Revisions.tsx';
import type { LessonPlayer } from '../lesson/main.ts';
import type { Lesson, LessonEventDetail } from '../lesson/types.ts';
import { cardSize, defaultSize, VIEWPORT_MAX, VIEWPORT_MIN, VIEWPORT_PRESETS } from '../lesson/size.ts';
import { onServerEvent } from './dev-server.ts';
import { paintLessonOverlap } from './lesson-overlap.ts';
import LessonReviewPanel, { type LessonReviewSummary } from './LessonReviewPanel.tsx';
import { PanelToggle, SceneStrip, SidePanel, ViewToolbar, type SceneStatus } from './Navigation.tsx';
import { useUIState } from './ui-state.tsx';
import type { EditNote, Finding, StoryboardDoc, StoryboardPatch } from './types.ts';
import { planApi } from './api.ts';
import './lesson.css';

type Played = Lesson & { problems?: string[] };
type Where = NonNullable<LessonPlayer['where']>;
type Panel = '' | 'revisions' | 'comments' | 'review' | 'events' | 'problems' | 'viewport';
/** A comment on the lesson: the note, its words and the state it was made in. */
interface LessonNote { note: EditNote; words: string; state: NonNullable<ReturnType<typeof lessonNoteState>> }
/** A reviewer's comment (an invite's review page, src/review/LessonReview.tsx): the finding and the state it is on. */
interface ReviewerNote { f: Finding; state: NonNullable<ReturnType<typeof lessonNoteState>> }

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
/** Where keys type text (the lesson's slider is a range input: C still comments from it). */
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || !!t.closest('textarea, select, input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"])'));
/** An event as a line of the panel: what happened and what it carried. */
function eventLine(d: LessonEventDetail): string {
  const { type: _t, lesson: _l, step: _s, at: _a, ...rest } = d;
  return Object.entries(rest).map(([k, v]) => `${k} ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`).join(' · ');
}

/**
 * An area dragged over the lesson, for a comment: its middle as the spot, its box as fractions of the card, and what it
 * covers, named at a grid of points across it (the picture's empty parts only when nothing else is there).
 */
function describeArea(p: LessonPlayer, card: DOMRect, d: { x0: number; y0: number; x1: number; y1: number }): { x: number; y: number; on: string; area: LessonArea } | null {
  const within = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const [left, right] = [d.x0, d.x1].map(v => within(v, card.left, card.right)).sort((a, b) => a - b);
  const [top, bottom] = [d.y0, d.y1].map(v => within(v, card.top, card.bottom)).sort((a, b) => a - b);
  const w = right - left, h = bottom - top;
  if (w < 1 || h < 1) return null;
  const found = new Map<string, number>(), N = 7;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const on = p.describeAt(left + w * (i + .5) / N, top + h * (j + .5) / N)?.on;
    if (on) found.set(on, (found.get(on) ?? 0) + 1);
  }
  const all = [...found].sort((a, b) => b[1] - a[1]).map(([on]) => on), things = all.filter(on => !/on nothing|^the card's edge$/.test(on));
  const area = { x: (left - card.left) / card.width, y: (top - card.top) / card.height, w: w / card.width, h: h / card.height };
  return { x: area.x + area.w / 2, y: area.y + area.h / 2, on: (things.length ? things : all).slice(0, 6).join(' + ') || 'the lesson', area };
}
const areaStyle = (a: LessonArea): CSSProperties => ({ left: `${a.x * 100}%`, top: `${a.y * 100}%`, width: `${a.w * 100}%`, height: `${a.h * 100}%` });

export function LessonView({ doc, index, onPick, onPatch }: { doc: StoryboardDoc; index: number; onPick(index: number): void; onPatch(patch: StoryboardPatch): Promise<void> }) {
  const host = useRef<HTMLDivElement>(null), player = useRef<LessonPlayer | null>(null), mounted = useRef('');
  const [rev, setRev] = useState(0);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [step, setStep] = useState('');
  const [events, setEvents] = useState<LessonEventDetail[]>([]);
  const [panel, setPanel] = useState<Panel>('');
  const [commenting, setCommenting] = useState(false);
  const [draft, setDraft] = useState<{ x: number; y: number; on: string; area?: LessonArea; where: Where; words: string } | null>(null);
  // an area being dragged over, in the page's px, with the catch layer's own corner to draw it from
  const [drag, setDrag] = useState<{ x0: number; y0: number; x1: number; y1: number; left: number; top: number } | null>(null);
  const [saving, setSaving] = useState(false), [saveError, setSaveError] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [reduced, setReduced] = useUIState(doc.id, 'lesson.reduced', false, v => typeof v === 'boolean');
  const [actual, setActual] = useUIState(doc.id, 'lesson.actual', false, v => typeof v === 'boolean');
  // the Overlap view (O): the lesson greyed and what does not fit marked over it, while it stays live
  const [overlap, setOverlap] = useUIState(doc.id, 'lesson.overlap', false, v => typeof v === 'boolean');
  const marksCanvas = useRef<HTMLCanvasElement>(null);
  const [reviewing, setReviewing] = useState<LessonReviewSummary>({ running: false, issues: 0 });
  const live = useRef({ doc, index, onPick, reduced });
  // full screen: the stage alone on the screen (F, or the toolbar's button; Esc leaves)
  const stageBox = useRef<HTMLDivElement>(null);
  const fullScreen = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void stageBox.current?.requestFullscreen(); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (e.key !== 'f' && e.key !== 'F' || e.metaKey || e.ctrlKey || e.altKey || t.closest?.('input, textarea, [contenteditable="true"]')) return; e.preventDefault(); fullScreen(); };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);
  live.current = { doc, index, onPick, reduced };
  // The marks follow the lesson as it is used: measured a few times a second (lesson-overlap.ts), on a canvas laid
  // exactly over the card, which may be smaller than its host (a window-filling lesson on a taller screen).
  useEffect(() => {
    if (!overlap) return;
    let frame = 0, last = 0, gone = false;
    const tick = (now: number) => {
      if (gone) return;
      frame = requestAnimationFrame(tick);
      if (now - last < 350 || document.hidden) return;
      last = now;
      const cv = marksCanvas.current, p = player.current, card = p?.ui?.stage, box = cv?.parentElement;
      if (!cv || !box) return;
      const c = cv.getContext('2d')!;
      if (!p || !card) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); return; }
      const r = card.getBoundingClientRect(), b = box.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k);
      Object.assign(cv.style, { left: `${r.left - b.left}px`, top: `${r.top - b.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(k, 0, 0, k, 0, 0);
      try { paintLessonOverlap(c, p); } catch (e) { console.warn(`[lesson overlap] ${(e as Error).message}`); }
    };
    frame = requestAnimationFrame(tick);
    return () => { gone = true; cancelAnimationFrame(frame); };
  }, [overlap]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.key !== 'o' && e.key !== 'O') || e.metaKey || e.ctrlKey || e.altKey || typing(e.composedPath()[0] ?? e.target)) return; e.preventDefault(); setOverlap(!overlap); };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [overlap, setOverlap]);

  // what was saved, by whoever saved it: the board's files (a part, the look, the take, lesson.json) or the board
  useEffect(() => {
    const again = ({ name }: { name: string }) => { if (name === doc.id) setRev(r => r + 1); };
    const offs = [onServerEvent('cs-motion:motion-changed', again), onServerEvent('cs-motion:storyboard-changed', again)];
    return () => offs.forEach(off => off());
  }, [doc.id]);

  const unmount = () => { player.current?.remove(); player.current = null; mounted.current = ''; };
  useEffect(() => () => { unmount(); lessonClock.release(); }, []);
  // The lesson built from the files; played anew only when what the player reads changed (a comment saved changes the
  // board, not the lesson). The new player opens where the last one was: it keeps that as the learner goes.
  useEffect(() => {
    let gone = false;
    (async () => {
      try {
        const res = await fetch(`/api/storyboards/${encodeURIComponent(doc.id)}/lesson`);
        const body = await res.json() as Played & { error?: string };
        if (gone) return;
        if (!res.ok) { unmount(); setLesson(null); setProblems(body.problems ?? []); setError(body.error ?? res.statusText); return; }
        const { problems: found = [], ...played } = body;
        setProblems(found); setError('');
        const key = JSON.stringify(played);
        if (key === mounted.current && player.current) return;
        const box = host.current;
        if (!box) return;
        unmount();
        mounted.current = key;
        // the lesson on a clock of its own, so it can be paused, slowed and scrubbed (LessonTransport.tsx)
        lessonClock.manage(() => [player.current?.shadowRoot]);
        const el = document.createElement('lesson-player') as LessonPlayer;
        el.given = { lesson: played, base: location.href };
        if (live.current.reduced) el.setAttribute('reduced-motion', '');
        box.append(el);
        player.current = el;
        setLesson(played);
        setEvents([]);
      } catch (e) { if (!gone) setError((e as Error).message); }
    })();
    return () => { gone = true; };
  }, [doc.id, rev]);
  useEffect(() => { player.current?.toggleAttribute('reduced-motion', reduced); }, [reduced]);
  // What only loops in the lesson (traffic, a drift) is held still while the window is not the one in use, or nothing has
  // been touched for a minute: an open lesson otherwise kept the GPU drawing a full frame 30 times a second all day.
  useEffect(() => {
    let touched = performance.now();
    const look = () => player.current?.rest(!document.hasFocus() || performance.now() - touched > 60_000);
    const touch = () => { touched = performance.now(); look(); };
    const every = window.setInterval(look, 1000), kinds = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focus'] as const;
    kinds.forEach(k => window.addEventListener(k, touch, { capture: true, passive: true }));
    window.addEventListener('blur', look);
    return () => { window.clearInterval(every); kinds.forEach(k => window.removeEventListener(k, touch, { capture: true })); window.removeEventListener('blur', look); };
  }, []);

  // what the lesson reports: kept for the events panel; the step the learner is on picks its scene on the board
  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const heard = (e: Event) => {
      if (player.current?.replaying) return;   // a seek back playing the step again
      const d = (e as CustomEvent<LessonEventDetail>).detail;
      setEvents(list => [...list.slice(-199), d]);
      if (d.type !== 'step-started' && d.type !== 'ready' && d.type !== 'reset') return;
      const w = player.current?.where;
      if (!w) return;
      setStep(w.step);
      const { doc: board, index: at, onPick: pick } = live.current, i = board.scenes.findIndex(s => s.id === w.step);
      if (i >= 0 && i !== at) pick(i);
    };
    box.addEventListener('lesson-event', heard);
    return () => box.removeEventListener('lesson-event', heard);
  }, []);

  const knobNames = useMemo(() => Object.keys(lesson?.knobs ?? {}), [lesson]);
  const notes = useMemo<LessonNote[]>(() => (doc.sequence?.notes ?? []).flatMap(note => {
    const state = lessonNoteState(note.text, knobNames);
    return state ? [{ note, words: lessonNoteWords(note.text), state }] : [];
  }).sort((a, b) => a.note.n - b.note.n), [doc.sequence?.notes, knobNames]);
  const open = notes.filter(n => !n.note.done);
  const reviewers = useMemo<ReviewerNote[]>(() => (doc.review?.findings ?? []).flatMap(f => {
    const state = f.by && f.anchor?.quote ? lessonNoteState(f.anchor.quote, knobNames) : null;
    return state ? [{ f, state }] : [];
  }).sort((a, b) => b.f.at - a.f.at), [doc.review?.findings, knobNames]);
  const reviewersOpen = reviewers.filter(r => !r.f.resolved);
  const [replying, setReplying] = useState<{ id: string; text: string } | null>(null);
  const [acting, setActing] = useState(''), [actError, setActError] = useState('');
  const act = async (id: string, work: () => Promise<unknown>) => {
    setActing(id); setActError('');
    try { await work(); } catch (e) { setActError((e as Error).message); } finally { setActing(''); }
  };
  /** A reviewer's comment as one of the lesson's own comments, which the agent works from; the reviewer's is settled. */
  const handOn = (r: ReviewerNote) => act(r.f.id, async () => {
    const scene = doc.scenes.find(s => s.id === r.state.step) ?? doc.scenes[0];
    await onPatch({ notes: { add: [{ id: newId(), start: scene.start, end: scene.end, text: `${r.f.text.trim()} (from ${r.f.by})\n${r.f.anchor!.quote}`, at: Date.now() }] } });
    await planApi.findings(doc.id, { resolve: { id: r.f.id, why: 'Handed to the agent as a lesson comment.' } });
  });
  /**
   * A step opened in a state a reviewer saw: its knobs at those stops and, when one is off where the step opens, the
   * step's idle move let go as a learner's touch lets it (a day that plays by itself would play over the state).
   */
  const openState = (id: string, knobs: Record<string, string>) => {
    lessonClock.play();
    const p = player.current, opens = p?.lesson?.steps.find(s => s.id === id)?.set ?? {};
    if (!p?.jump(id, knobs)) return;
    if (Object.entries(knobs).some(([n, v]) => n in opens && opens[n] !== v)) (p as unknown as { touch(): void }).touch();
  };
  const openReviewer = (r: ReviewerNote) => { setPicked(r.f.id); openState(r.state.step, r.state.knobs); };

  // C comments on what is under the pointer, Esc stops; nowhere but here (this workspace is mounted only while shown)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.composedPath()[0] ?? e.target)) return;
      if ((e.key === 'c' || e.key === 'C') && !e.shiftKey && !draft) { e.preventDefault(); setCommenting(v => !v); }
      else if (e.key === 'Escape' && commenting && !draft) { setDrag(null); setCommenting(false); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [commenting, draft]);

  const catchDown = (e: ReactPointerEvent) => {
    if (draft || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    setDrag({ x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, left: r.left, top: r.top });
  };
  const catchMove = (e: ReactPointerEvent) => { if (drag) setDrag({ ...drag, x1: e.clientX, y1: e.clientY }); };
  // A press let go where it began is a spot; one dragged is the area it covers, kept to the card.
  const catchUp = (e: ReactPointerEvent) => {
    if (!drag) return;
    setDrag(null);
    const p = player.current, where = p?.where, card = p?.ui?.stage.getBoundingClientRect();
    if (!p || !where || !card) return;
    const dragged = Math.abs(e.clientX - drag.x0) > 6 || Math.abs(e.clientY - drag.y0) > 6;
    const at = dragged ? describeArea(p, card, { ...drag, x1: e.clientX, y1: e.clientY }) : p.describeAt(e.clientX, e.clientY);
    if (!at) return;
    setDraft({ ...at, where, words: '' });
    setSaveError('');
  };
  const send = async () => {
    if (!draft || !draft.words.trim()) return;
    const scene = doc.scenes.find(s => s.id === draft.where.step) ?? doc.scenes[0];
    setSaving(true);
    try {
      await onPatch({ notes: { add: [{ id: newId(), start: scene.start, end: scene.end, text: `${draft.words.trim()}\n${lessonNoteLine(draft.where, draft)}`, at: Date.now() }] } });
      setDraft(null); setCommenting(false);
    } catch (e) { setSaveError((e as Error).message); } finally { setSaving(false); }
  };
  /** A comment's state put back: its step opened with its knobs' stops, and the comment shown as picked. */
  const openNote = (n: LessonNote) => {
    setPicked(n.note.id);
    lessonClock.play();
    player.current?.jump(n.state.step, n.state.knobs);
  };
  const markDone = (n: LessonNote, done: boolean) => onPatch({ notes: { change: { [n.note.id]: { done: done ? { at: Date.now() } : null } } } });
  const openStep = (i: number) => { onPick(i); lessonClock.play(); player.current?.jump(doc.scenes[i].id); };
  // commenting holds the moment commented on
  useEffect(() => { if (commenting) lessonClock.pause(); }, [commenting]);
  const togglePanel = (p: Panel) => setPanel(was => (was === p ? '' : p));

  /** The card's size: the lesson's own (lesson.json's viewport), else its chrome's. */
  const size = lesson ? cardSize(lesson) : null, ownSize = lesson ? defaultSize(lesson.chrome) : null;
  const [custom, setCustom] = useState<{ w: string; h: string } | null>(null);
  const [sizing, setSizing] = useState(''), [sizeError, setSizeError] = useState('');
  /** A new size written to lesson.json (null: the chrome's own); the lesson is built again at it. */
  const setViewport = async (v: [number, number] | null) => {
    setSizing(v ? v.join('x') : 'own'); setSizeError('');
    try {
      const res = await fetch(`/api/storyboards/${encodeURIComponent(doc.id)}/lesson/settings`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ viewport: v }) });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? res.statusText);
      setRev(r => r + 1); setCustom(null);
    } catch (e) { setSizeError((e as Error).message); } finally { setSizing(''); }
  };
  const customSize = custom && [Math.round(+custom.w), Math.round(+custom.h)] as [number, number];
  const customOk = !!customSize && customSize.every((n, i) => n >= VIEWPORT_MIN[i] && n <= VIEWPORT_MAX[i]);

  const steps = lesson?.steps ?? [], shown = steps.filter(s => !s.hidden).length, hidden = steps.length - shown;
  const statuses = doc.scenes.map((s): SceneStatus | undefined => {
    const st = steps.find(x => x.id === s.id);
    if (!st) return lesson ? { label: tr('No step'), detail: tr('lesson.json has no step for this scene'), tone: 'warning' } : undefined;
    const g = st.goal, label = st.hidden ? tr('Sandbox')
      : g?.kind === 'visited' ? `${tr('Task')}: ${g.stops?.join(' & ') ?? `${g.count ?? 3} ${tr('stops')}`}`
      : g?.kind === 'equals' ? `${tr('Task')}: ${g.value}` : g?.kind === 'range' ? `${tr('Task')}: ${g.from}–${g.to}${g.capture ? ` · ${tr('capture')}` : ''}`
      : g?.kind === 'clicked' ? `${tr('Task')}: ${tr('click')} ${g.on}` : g?.kind === 'choice' ? tr('Quiz') : st.end ? tr('End') : tr('Reading');
    return { label, detail: [st.layout, st.prompt ?? st.card?.title ?? ''].filter(Boolean).join(' · '), tone: problems.some(p => p.includes(`("${s.id}")`)) ? 'warning' : 'ready' };
  });
  const counts = doc.scenes.map(s => { const n = open.filter(x => x.state.step === s.id).length + reviewersOpen.filter(x => x.state.step === s.id).length; return n ? { n, label: `${n} ${n === 1 ? tr('open comment') : tr('open comments')}` } : undefined; });
  const marks = open.filter(n => n.state.step === step), reviewerMarks = reviewersOpen.filter(r => r.state.step === step);

  return <>
    <ViewToolbar lead={<span className="lesson-lead">{lesson ? `${shown} ${shown === 1 ? tr('step') : tr('steps')}${hidden ? ` · ${hidden} ${tr('hidden')}` : ''}${size ? ` · ${size[0]} × ${size[1]}` : ''}` : error ? tr('Does not play') : tr('Loading…')}</span>}
      helpLabel={tr('About the Lesson workspace')}
      help={tr('The lesson as a learner meets it, played by the same player the export ships. A chip above opens its step as if the ones before were done. C (or the speech-bubble button) comments on what you click or drag over: the comment keeps the step, the stops and the spot or area, and opening it puts the lesson back there. Saving any of the board\'s files (a part, the look, the take, lesson.json) plays the lesson again where it was.')}>
      <button type="button" className={`panel-toggle head-icon${commenting ? ' on' : ''}`} aria-pressed={commenting} aria-label={tr('Comment (C)')} data-tooltip={tr('Comment (C): click or drag over what the comment is about')}
        disabled={!lesson} onClick={() => setCommenting(v => !v)}><MessageSquarePlus /></button>
      <PanelToggle panel="lesson-comments-panel" open={panel === 'comments'} onToggle={() => togglePanel('comments')} icon={<MessagesSquare />} label={tr('Comments')} iconOnly count={open.length + reviewersOpen.length} countTitle={tr('Open comments, yours and reviewers\'')} />
      <PanelToggle panel="lesson-revisions-panel" open={panel === 'revisions'} onToggle={() => togglePanel('revisions')} icon={<History />} label={tr('Revisions: what this step and the lesson drew before')} iconOnly />
      <PanelToggle panel="lesson-review-panel" open={panel === 'review'} onToggle={() => togglePanel('review')} icon={<SearchCheck />} label={tr('Review: a visual reviewer looks at each step')} iconOnly
        busy={reviewing.running} busyTitle={tr('Reviewing…')} count={reviewing.issues} countTitle={tr('Faults in the latest reviews')} />
      <PanelToggle panel="lesson-events-panel" open={panel === 'events'} onToggle={() => togglePanel('events')} icon={<ListTree />} label={lesson?.mode === 'explore' ? tr('Events: what your analytics would record') : tr('Events: what an LMS would record')} iconOnly />
      <PanelToggle panel="lesson-problems-panel" open={panel === 'problems'} onToggle={() => togglePanel('problems')} icon={<TriangleAlert />} label={problems.length ? tr('Problems') : tr('No problems')} iconOnly count={problems.length} countTitle={tr('Problems')} />
      <button type="button" className={`panel-toggle head-icon${overlap ? ' on' : ''}`} aria-pressed={overlap} aria-label={tr('Overlap view (O)')} disabled={!lesson}
        data-tooltip={tr('Overlap view (O): the lesson greyed and only what does not fit marked, while it stays live. Pink, cross-hatched: the part of a thing another hides (a thing behind a thing, a label on a thing, two labels on each other). Orange: a thing the card\'s edge cuts. Floors and lines are not judged, nor anything while the lesson moves.')}
        onClick={() => setOverlap(!overlap)}><Layers2 /></button>
      <button type="button" className="panel-toggle head-icon" aria-label={tr('Start again as a new learner')} data-tooltip={tr('Start again as a new learner')} disabled={!lesson}
        onClick={() => { lessonClock.play(); player.current?.reset(); setEvents(list => list.filter(d => d.type === 'reset')); }}><RotateCcw /></button>
      <button type="button" className={`panel-toggle head-icon${reduced ? ' on' : ''}`} aria-pressed={reduced} aria-label={tr('Reduced motion')} data-tooltip={reduced ? tr('Reduced motion: on (dissolves, no springs)') : tr('Reduced motion: off')}
        onClick={() => setReduced(!reduced)}><Snail /></button>
      <PanelToggle panel="lesson-viewport-panel" open={panel === 'viewport'} onToggle={() => togglePanel('viewport')} icon={<Frame />} label={tr('Viewport: the card\'s size')} iconOnly />
      <button type="button" className={`panel-toggle head-icon${actual ? ' on' : ''}`} aria-pressed={actual} aria-label={tr('Actual size')} data-tooltip={actual ? tr('Actual size: {w} px wide, as a page shows it', { w: size?.[0] ?? 960 }) : tr('Fit to the workspace')}
        onClick={() => setActual(!actual)}>{actual ? <Minimize2 /> : <Maximize2 />}</button>
      <button type="button" className="panel-toggle head-icon" aria-label={tr('Full screen (F)')} data-tooltip={tr('Full screen (F): the lesson alone on the screen, Esc leaves')}
        disabled={!lesson} onClick={fullScreen}><Expand /></button>
    </ViewToolbar>
    <div className="lesson-view">
    <SceneStrip doc={doc} index={index} onSelect={openStep} statuses={statuses} counts={counts} onCount={i => { openStep(i); setPanel('comments'); }} />
    <div ref={stageBox} className="lesson-stage">
      <div className={`lesson-fit${actual ? ' actual' : ''}${lesson?.fill ? ' fills' : ''}${overlap ? ' overlap' : ''}`} style={size ? { '--aspect': size[0] / size[1], '--card-w': `${size[0]}px` } as CSSProperties : undefined}>
        <div ref={host} className="lesson-host" />
        {overlap && !error && <canvas ref={marksCanvas} className="lesson-overlap" aria-hidden="true" />}
        {!error && <div className="lesson-marks" aria-hidden={commenting}>
          {[...marks.map(n => ({ id: n.note.id, area: n.state.area, reviewer: false })), ...reviewerMarks.map(r => ({ id: r.f.id, area: r.state.area, reviewer: true }))].map(m => m.area
            && <div key={`area-${m.id}`} className={`lesson-area${m.reviewer ? ' reviewer' : ''}${picked === m.id ? ' picked' : ''}`} style={areaStyle(m.area)} />)}
          {marks.map(n => <button key={n.note.id} type="button" className={`lesson-mark${picked === n.note.id ? ' picked' : ''}`} style={{ left: `${n.state.x * 100}%`, top: `${n.state.y * 100}%` }}
            data-tooltip={n.words} aria-label={`${tr('Comment')} ${n.note.n}: ${n.words}`} onClick={() => { openNote(n); setPanel('comments'); }}>{n.note.n}</button>)}
          {reviewerMarks.map(r => <button key={r.f.id} type="button" className={`lesson-mark reviewer${picked === r.f.id ? ' picked' : ''}`} style={{ left: `${r.state.x * 100}%`, top: `${r.state.y * 100}%` }}
            data-tooltip={`${r.f.by}: ${r.f.text}`} aria-label={`${tr('Reviewer comment')}: ${r.f.by}: ${r.f.text}`} onClick={() => { openReviewer(r); setPanel('comments'); }}>{(r.f.by ?? '?').charAt(0).toUpperCase()}</button>)}
        </div>}
        {commenting && lesson && <div className="lesson-catch" onPointerDown={catchDown} onPointerMove={catchMove} onPointerUp={catchUp} onPointerCancel={() => setDrag(null)} />}
        {drag && <div className="lesson-dragging" style={{ left: Math.min(drag.x0, drag.x1) - drag.left, top: Math.min(drag.y0, drag.y1) - drag.top, width: Math.abs(drag.x1 - drag.x0), height: Math.abs(drag.y1 - drag.y0) }} />}
        {draft?.area && <div className="lesson-marks"><div className="lesson-area picked" style={areaStyle(draft.area)} /></div>}
        {commenting && !draft && <div className="lesson-commenting">{tr('Click or drag over what the comment is about · Esc stops')}</div>}
        {draft && <div className="inspect-dialog lesson-dialog" role="dialog" aria-label={tr('Comment on the lesson')} onClick={e => e.stopPropagation()}>
          <h3>{tr('Comment on the lesson')}</h3>
          <p className="hint">{tr('Step')} {draft.where.index + 1} “{draft.where.title}”{Object.entries(draft.where.knobs).map(([k, v]) => ` · ${k} ${v}`).join('')} · {draft.on}</p>
          <textarea autoFocus placeholder={tr('What should change here?')} value={draft.words} onChange={e => setDraft({ ...draft, words: e.target.value })} onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); }
            if (e.key === 'Escape') { e.stopPropagation(); setDraft(null); }
          }} />
          {saveError && <p className="error" role="alert">{saveError}</p>}
          <div className="inspect-actions">
            <button type="button" className="quiet" onClick={() => setDraft(null)}>{tr('Cancel')}</button>
            <button type="button" className="go" disabled={!draft.words.trim() || saving} onClick={() => void send()}>{saving ? tr('Saving…') : tr('Send note')}</button>
          </div>
        </div>}
      </div>
      {error && <div className="lesson-broken" role="alert">
        <h3>{tr('The lesson does not play')}</h3>
        <ul>{(problems.length ? problems : [error]).map((p, i) => <li key={i}>{p}</li>)}</ul>
      </div>}
    </div>
    <LessonTransport player={player} ready={!!lesson && !error} />
    </div>

    <SidePanel id="lesson-comments-panel" kicker={tr('Lesson')} title={tr('Comments')} open={panel === 'comments'} onClose={() => setPanel('')} closeLabel={tr('Close comments')}>
      {!notes.length ? <p className="hint">{reviewers.length ? tr('None of yours yet: press C, then click or drag over what a comment is about.') : tr('No comments on the lesson yet. Press C, then click or drag over what a comment is about; reviewers comment through a Share link.')}</p>
        : <ol className="lesson-notes">{notes.map(n => {
          const i = doc.scenes.findIndex(s => s.id === n.state.step), knobs = Object.entries(n.state.knobs).map(([k, v]) => `${k} ${v}`).join(', ');
          return <li key={n.note.id} className={`lesson-note${n.note.done ? ' done' : ''}${picked === n.note.id ? ' picked' : ''}`}>
            <button type="button" className="lesson-note-open" onClick={() => openNote(n)} title={tr('Open the lesson where this comment was made')}>
              <span className="lesson-note-n">{n.note.n}</span>
              <span className="lesson-note-text"><span className="lesson-note-where">{tr('Step')} {i + 1}{knobs ? ` · ${knobs}` : ''}{n.note.by ? ` · ${n.note.by}` : ''}</span>{n.words}
                {n.note.done?.reply && <span className="lesson-note-reply">{n.note.done.reply}</span>}
                {n.note.replies?.map((r, k) => <span key={k} className="lesson-note-reply">{r.by}: {r.text}</span>)}</span>
            </button>
            <button type="button" className="panel-toggle head-icon" aria-label={n.note.done ? tr('Open again') : tr('Mark done')} data-tooltip={n.note.done ? tr('Open again') : tr('Mark done')}
              onClick={() => void markDone(n, !n.note.done)}>{n.note.done ? <Undo2 /> : <Check />}</button>
          </li>;
        })}</ol>}
      {!!reviewers.length && <>
        <h4 className="lesson-notes-h">{tr('From reviewers')} <span>{tr('Share links and the visual review')}</span></h4>
        {actError && <p className="error" role="alert">{actError}</p>}
        <ol className="lesson-notes">{reviewers.map(r => {
          const i = doc.scenes.findIndex(s => s.id === r.state.step), knobs = Object.entries(r.state.knobs).map(([k, v]) => `${k} ${v}`).join(', ');
          return <li key={r.f.id} className={`lesson-note reviewer${r.f.resolved ? ' done' : ''}${picked === r.f.id ? ' picked' : ''}`}>
            <div className="lesson-note-body">
              <button type="button" className="lesson-note-open" onClick={() => openReviewer(r)} title={tr('Open the lesson where this comment was made')}>
                <span className="lesson-note-n">{(r.f.by ?? '?').charAt(0).toUpperCase()}</span>
                <span className="lesson-note-text"><span className="lesson-note-where">{r.f.by} · {tr('Step')} {i + 1}{knobs ? ` · ${knobs}` : ''}</span>{r.f.text}
                  {r.f.replies?.map((x, k) => <span key={k} className="lesson-note-reply">{x.by ?? tr('You')}: {x.text}</span>)}
                  {r.f.resolved && <span className="lesson-note-reply">{r.f.resolved.why ?? tr('Resolved')}</span>}</span>
              </button>
              {replying?.id === r.f.id && <form className="lesson-note-replyform" onSubmit={e => { e.preventDefault(); const text = replying.text.trim(); if (text) void act(r.f.id, async () => { await planApi.findings(doc.id, { reply: { id: r.f.id, text } }); setReplying(null); }); }}>
                <textarea autoFocus rows={2} value={replying.text} onChange={e => setReplying({ id: r.f.id, text: e.target.value })} aria-label={tr('Your reply')} placeholder={tr('The reviewer sees it on their page.')}
                  onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setReplying(null); } }} />
                <span><button type="button" className="quiet" onClick={() => setReplying(null)}>{tr('Cancel')}</button> <button type="submit" className="go" disabled={acting === r.f.id || !replying.text.trim()}>{tr('Reply')}</button></span>
              </form>}
              <div className="lesson-note-actions">
                {r.f.resolved
                  ? <button type="button" className="quiet" disabled={acting === r.f.id} onClick={() => void act(r.f.id, () => planApi.findings(doc.id, { reopen: r.f.id }))}>{tr('Reopen')}</button>
                  : <>
                    <button type="button" className="go" disabled={acting === r.f.id} onClick={() => void handOn(r)} title={tr('Add it to the lesson\'s comments for the agent, with the same step, stops and spot, and mark it resolved here')}>{tr('Hand to the agent')}</button>
                    {replying?.id !== r.f.id && <button type="button" className="quiet" onClick={() => setReplying({ id: r.f.id, text: '' })}>{tr('Reply')}</button>}
                    <button type="button" className="quiet" disabled={acting === r.f.id} onClick={() => void act(r.f.id, () => planApi.findings(doc.id, { resolve: { id: r.f.id, why: 'Resolved with no change.' } }))} title={tr('Settle it with no change')}>{tr('Resolve')}</button>
                  </>}
              </div>
            </div>
          </li>;
        })}</ol>
      </>}
    </SidePanel>
    <SidePanel id="lesson-revisions-panel" kicker={tr('Lesson')} title={tr('Revisions')} open={panel === 'revisions'} onClose={() => setPanel('')} closeLabel={tr('Close revisions')}>
      {panel === 'revisions' && doc.scenes[index] && <RevisionList board={doc.id} scene={doc.scenes[index].id} />}
    </SidePanel>
    <SidePanel id="lesson-review-panel" kicker={tr('Lesson')} title={tr('Visual review')} open={panel === 'review'} onClose={() => setPanel('')} closeLabel={tr('Close the review')}>
      <LessonReviewPanel doc={doc} steps={steps.filter(s => !s.hidden).map(s => ({ id: s.id, title: s.title ?? s.card?.title ?? s.id }))} step={step}
        onOpen={openState} onStatus={setReviewing} onComments={() => setPanel('comments')} />
    </SidePanel>
    <SidePanel id="lesson-events-panel" kicker={tr('Lesson')} title={lesson?.mode === 'explore' ? tr('What your analytics would record') : tr('What an LMS would record')} open={panel === 'events'} onClose={() => setPanel('')} closeLabel={tr('Close events')}>
      {!events.length ? <p className="hint">{tr('Nothing yet: events show here as the lesson sends them.')}</p>
        : <ol className="lesson-events">{[...events].reverse().map((d, k) => <li key={events.length - k}>
          <span className="lesson-event-t">{(d.at / 1000).toFixed(1)} s</span><b>{d.type}</b> <span className="lesson-event-step">{d.step}</span>
          <span className="lesson-event-more">{eventLine(d)}</span></li>)}</ol>}
    </SidePanel>
    <SidePanel id="lesson-viewport-panel" kicker={tr('Lesson')} title={tr('Viewport')} open={panel === 'viewport'} onClose={() => setPanel('')} closeLabel={tr('Close viewport')} anchored>
      <p className="hint">{tr('The card\'s size in CSS px. A page scales it to the width it gives it; panels keep their size and the picture takes the rest.')}</p>
      <ul className="lesson-sizes" role="list">
        {ownSize && <li><button type="button" className={`lesson-size${lesson && !lesson.viewport ? ' on' : ''}`} disabled={!!sizing || !lesson} aria-pressed={!!lesson && !lesson.viewport} onClick={() => void setViewport(null)}>
          <span>{ownSize[0]} × {ownSize[1]}</span><small>{tr('The chrome\'s own')}</small></button></li>}
        {VIEWPORT_PRESETS.filter(p => !ownSize || p.size.join() !== ownSize.join()).map(p => {
          const on = !!lesson?.viewport && lesson.viewport.join() === p.size.join();
          return <li key={p.size.join()}><button type="button" className={`lesson-size${on ? ' on' : ''}`} disabled={!!sizing || !lesson} aria-pressed={on} onClick={() => void setViewport(p.size)}>
            <span>{p.size[0]} × {p.size[1]}</span><small>{p.label}</small></button></li>;
        })}
      </ul>
      <form className="lesson-size-custom" onSubmit={e => { e.preventDefault(); if (customOk) void setViewport(customSize!); }}>
        <label>{tr('Width')}<input type="number" inputMode="numeric" min={VIEWPORT_MIN[0]} max={VIEWPORT_MAX[0]} value={custom?.w ?? String(size?.[0] ?? '')} onChange={e => setCustom({ w: e.target.value, h: custom?.h ?? String(size?.[1] ?? '') })} /></label>
        <span aria-hidden="true">×</span>
        <label>{tr('Height')}<input type="number" inputMode="numeric" min={VIEWPORT_MIN[1]} max={VIEWPORT_MAX[1]} value={custom?.h ?? String(size?.[1] ?? '')} onChange={e => setCustom({ w: custom?.w ?? String(size?.[0] ?? ''), h: e.target.value })} /></label>
        <button type="submit" className="go" disabled={!customOk || !!sizing} title={tr('From {min} to {max}', { min: VIEWPORT_MIN.join(' × '), max: VIEWPORT_MAX.join(' × ') })}>{sizing ? tr('Saving…') : tr('Use')}</button>
      </form>
      {sizeError && <p className="error" role="alert">{sizeError}</p>}
    </SidePanel>
    <SidePanel id="lesson-problems-panel" kicker={tr('Lesson')} title={tr('Problems')} open={panel === 'problems'} onClose={() => setPanel('')} closeLabel={tr('Close problems')} anchored>
      {problems.length ? <ul className="lesson-problems">{problems.map((p, i) => <li key={i}>{p}</li>)}</ul> : <p className="hint">{tr('None: the lesson builds as it is.')}</p>}
    </SidePanel>
  </>;
}
