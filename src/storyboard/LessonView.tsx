// The Lesson workspace of a lesson board (showcases/PLAN.md): the lesson played by its real player (src/lesson), as a
// learner meets it, with its steps as the scene strip above. C comments on what is under the pointer: the comment is
// saved with the board's others, over its step's scene, with the state it was made in (step, knob stops, the spot), so
// opening it puts the lesson back there. A saved change to any of the board's files builds the lesson again, and it
// reopens on the same step with the same stops (the player keeps where the learner is as they go).
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { Check, ListTree, Maximize2, MessageSquarePlus, MessagesSquare, Minimize2, RotateCcw, Snail, TriangleAlert, Undo2 } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { lessonNoteLine, lessonNoteState, lessonNoteWords } from '../lesson/build.ts';
// (for its side effect too: it defines <lesson-player> and declares the lesson's type face on the page)
import '../lesson/main.ts';
import type { LessonPlayer } from '../lesson/main.ts';
import type { Lesson, LessonEventDetail } from '../lesson/types.ts';
import { onServerEvent } from './dev-server.ts';
import { PanelToggle, SceneStrip, SidePanel, ViewToolbar, type SceneStatus } from './Navigation.tsx';
import { useUIState } from './ui-state.tsx';
import type { EditNote, StoryboardDoc, StoryboardPatch } from './types.ts';
import './lesson.css';

type Played = Lesson & { problems?: string[] };
type Where = NonNullable<LessonPlayer['where']>;
type Panel = '' | 'comments' | 'events' | 'problems';
/** A comment on the lesson: the note, its words and the state it was made in. */
interface LessonNote { note: EditNote; words: string; state: NonNullable<ReturnType<typeof lessonNoteState>> }

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
/** Where keys type text (the lesson's slider is a range input: C still comments from it). */
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || !!t.closest('textarea, select, input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"])'));
/** An event as a line of the panel: what happened and what it carried. */
function eventLine(d: LessonEventDetail): string {
  const { type: _t, lesson: _l, step: _s, at: _a, ...rest } = d;
  return Object.entries(rest).map(([k, v]) => `${k} ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`).join(' · ');
}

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
  const [draft, setDraft] = useState<{ x: number; y: number; on: string; where: Where; words: string } | null>(null);
  const [saving, setSaving] = useState(false), [saveError, setSaveError] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [reduced, setReduced] = useUIState(doc.id, 'lesson.reduced', false, v => typeof v === 'boolean');
  const [actual, setActual] = useUIState(doc.id, 'lesson.actual', false, v => typeof v === 'boolean');
  const live = useRef({ doc, index, onPick, reduced });
  live.current = { doc, index, onPick, reduced };

  // what was saved, by whoever saved it: the board's files (a part, the look, the take, lesson.json) or the board
  useEffect(() => {
    const again = ({ name }: { name: string }) => { if (name === doc.id) setRev(r => r + 1); };
    const offs = [onServerEvent('cs-motion:motion-changed', again), onServerEvent('cs-motion:storyboard-changed', again)];
    return () => offs.forEach(off => off());
  }, [doc.id]);

  const unmount = () => { player.current?.remove(); player.current = null; mounted.current = ''; };
  useEffect(() => unmount, []);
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

  // what the lesson reports: kept for the events panel; the step the learner is on picks its scene on the board
  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const heard = (e: Event) => {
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

  // C comments on what is under the pointer, Esc stops; nowhere but here (this workspace is mounted only while shown)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.composedPath()[0] ?? e.target)) return;
      if ((e.key === 'c' || e.key === 'C') && !e.shiftKey && !draft) { e.preventDefault(); setCommenting(v => !v); }
      else if (e.key === 'Escape' && commenting && !draft) setCommenting(false);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [commenting, draft]);

  const catchClick = (e: ReactMouseEvent) => {
    const p = player.current, at = p?.describeAt(e.clientX, e.clientY), where = p?.where;
    if (!at || !where) return;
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
    player.current?.jump(n.state.step, n.state.knobs);
  };
  const markDone = (n: LessonNote, done: boolean) => onPatch({ notes: { change: { [n.note.id]: { done: done ? { at: Date.now() } : null } } } });
  const openStep = (i: number) => { onPick(i); player.current?.jump(doc.scenes[i].id); };
  const togglePanel = (p: Panel) => setPanel(was => (was === p ? '' : p));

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
  const counts = doc.scenes.map(s => { const n = open.filter(x => x.state.step === s.id).length; return n ? { n, label: `${n} ${n === 1 ? tr('open comment') : tr('open comments')}` } : undefined; });
  const marks = open.filter(n => n.state.step === step);

  return <>
    <ViewToolbar lead={<span className="lesson-lead">{lesson ? `${shown} ${shown === 1 ? tr('step') : tr('steps')}${hidden ? ` · ${hidden} ${tr('hidden')}` : ''}` : error ? tr('Does not play') : tr('Loading…')}</span>}
      helpLabel={tr('About the Lesson workspace')}
      help={tr('The lesson as a learner meets it, played by the same player the export ships. A chip above opens its step as if the ones before were done. C (or the speech-bubble button) comments on what you click: the comment keeps the step, the stops and the spot, and opening it puts the lesson back there. Saving any of the board\'s files (a part, the look, the take, lesson.json) plays the lesson again where it was.')}>
      <button type="button" className={`panel-toggle head-icon${commenting ? ' on' : ''}`} aria-pressed={commenting} aria-label={tr('Comment (C)')} data-tooltip={tr('Comment (C): click what the comment is about')}
        disabled={!lesson} onClick={() => setCommenting(v => !v)}><MessageSquarePlus /></button>
      <PanelToggle panel="lesson-comments-panel" open={panel === 'comments'} onToggle={() => togglePanel('comments')} icon={<MessagesSquare />} label={tr('Comments')} iconOnly count={open.length} countTitle={tr('Open comments')} />
      <PanelToggle panel="lesson-events-panel" open={panel === 'events'} onToggle={() => togglePanel('events')} icon={<ListTree />} label={tr('Events: what an LMS would record')} iconOnly />
      <PanelToggle panel="lesson-problems-panel" open={panel === 'problems'} onToggle={() => togglePanel('problems')} icon={<TriangleAlert />} label={problems.length ? tr('Problems') : tr('No problems')} iconOnly count={problems.length} countTitle={tr('Problems')} />
      <button type="button" className="panel-toggle head-icon" aria-label={tr('Start again as a new learner')} data-tooltip={tr('Start again as a new learner')} disabled={!lesson}
        onClick={() => { player.current?.reset(); setEvents(list => list.filter(d => d.type === 'reset')); }}><RotateCcw /></button>
      <button type="button" className={`panel-toggle head-icon${reduced ? ' on' : ''}`} aria-pressed={reduced} aria-label={tr('Reduced motion')} data-tooltip={reduced ? tr('Reduced motion: on (dissolves, no springs)') : tr('Reduced motion: off')}
        onClick={() => setReduced(!reduced)}><Snail /></button>
      <button type="button" className={`panel-toggle head-icon${actual ? ' on' : ''}`} aria-pressed={actual} aria-label={tr('Actual size')} data-tooltip={actual ? tr('Actual size: 960 px wide, as a page shows it') : tr('Fit to the workspace')}
        onClick={() => setActual(!actual)}>{actual ? <Minimize2 /> : <Maximize2 />}</button>
    </ViewToolbar>
    <div className="lesson-view">
    <SceneStrip doc={doc} index={index} onSelect={openStep} statuses={statuses} counts={counts} onCount={i => { openStep(i); setPanel('comments'); }} />
    <div className="lesson-stage">
      <div className={`lesson-fit${actual ? ' actual' : ''}`}>
        <div ref={host} className="lesson-host" />
        {!error && <div className="lesson-marks" aria-hidden={commenting}>
          {marks.map(n => <button key={n.note.id} type="button" className={`lesson-mark${picked === n.note.id ? ' picked' : ''}`} style={{ left: `${n.state.x * 100}%`, top: `${n.state.y * 100}%` }}
            data-tooltip={n.words} aria-label={`${tr('Comment')} ${n.note.n}: ${n.words}`} onClick={() => { openNote(n); setPanel('comments'); }}>{n.note.n}</button>)}
        </div>}
        {commenting && lesson && <div className="lesson-catch" onClick={catchClick} />}
        {commenting && !draft && <div className="lesson-commenting">{tr('Click what the comment is about · Esc stops')}</div>}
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
    </div>

    <SidePanel id="lesson-comments-panel" kicker={tr('Lesson')} title={tr('Comments')} open={panel === 'comments'} onClose={() => setPanel('')} closeLabel={tr('Close comments')}>
      {!notes.length ? <p className="hint">{tr('No comments on the lesson yet. Press C and click what a comment is about.')}</p>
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
    </SidePanel>
    <SidePanel id="lesson-events-panel" kicker={tr('Lesson')} title={tr('What an LMS would record')} open={panel === 'events'} onClose={() => setPanel('')} closeLabel={tr('Close events')}>
      {!events.length ? <p className="hint">{tr('Nothing yet: events show here as the lesson sends them.')}</p>
        : <ol className="lesson-events">{[...events].reverse().map((d, k) => <li key={events.length - k}>
          <span className="lesson-event-t">{(d.at / 1000).toFixed(1)} s</span><b>{d.type}</b> <span className="lesson-event-step">{d.step}</span>
          <span className="lesson-event-more">{eventLine(d)}</span></li>)}</ol>}
    </SidePanel>
    <SidePanel id="lesson-problems-panel" kicker={tr('Lesson')} title={tr('Problems')} open={panel === 'problems'} onClose={() => setPanel('')} closeLabel={tr('Close problems')} anchored>
      {problems.length ? <ul className="lesson-problems">{problems.map((p, i) => <li key={i}>{p}</li>)}</ul> : <p className="hint">{tr('None: the lesson builds as it is.')}</p>}
    </SidePanel>
  </>;
}
