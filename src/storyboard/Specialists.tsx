// The specialists' reviews, in the Plan tab. Three own a part of the video and propose edits: the opening (how the
// video starts and hands over to its second scene), the connections (how it moves from each scene into the next)
// and the closing (how it ends). Four read the whole plan and write notes: the learning design (what the plan is
// built on), the narration (the words, as heard), the
// visuals (what is seen at each sentence) and the educator (the whole plan, as an educational creator checks it
// before production). None runs until the creator asks, here, on Claude or Codex. Proposals are shown as the viewer
// hears the words now and as they would be; keeping one is one revision of the plan, refused once a scene it edits
// has changed since. Notes are accepted or rejected one by one; the creator then regenerates the plan from the
// accepted ones and keeps the result, or not, once they have seen what it changes. The reviews are shown for every
// scene, or for one: its notes, the edits proposed to it and the cuts either side, the selected scene followed as
// the creator steps through the plan.
import { lang, tr } from '../i18n/index.ts';
import { Check, ChevronLeft, ChevronRight, History, X } from 'lucide-react';
import { andSpend } from '../agents/spend.ts';
import { useCallback, useEffect, useState } from 'react';
import { planApi, type ReviewStatus } from './api.ts';
import { Change } from './ChangeView.tsx';
import { sceneChanges } from './edit.ts';
import { ENGINE_LABEL, EngineNote, useEngine, type EngineChoice } from './engine.tsx';
import { MAX_EXTRA_CHARS, type Regeneration } from './regenerate.ts';
import { fitInstruction, playing, unfitted } from './versions.ts';
import { usd } from './run-state.tsx';
import { ALL_SPECIALISTS, EXPERIMENTAL_SPECIALISTS, SPECIALIST_LABEL, alsoRaised, applyProposal, baseHolds, chapterScope, joinAbout, noteAbout, proposalAbout, proposalOpen, specialistsFor, noteOpen, noteReady, readyNotes, suggestionsByScene, writesNotes, type EducatorVerdict, type JoinRating, type NoteSeverity, type NoteWriter, type ReviewNote, type ReviewNoteKind, type SpecialistKind, type SpecialistProposal, type SpecialistReview } from './specialists.ts';
import { isPause, pad2, type NarrationItem, type StoryboardDoc, type StoryScene } from './types.ts';

const when = (at: number) => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const said = (n: NarrationItem) => isPause(n) ? `[${n.pause}]` : n.say;
const ENGINES = ['claude', 'codex'] as const;
const RATING_BADGE: Record<string, string> = { strong: 'solid', adequate: '', weak: 'warn', smooth: '', broken: 'err' };
const VERDICT_BADGE: Record<EducatorVerdict, string> = { ready: 'solid', revise: 'warn', rethink: 'err' };
const SEVERITY_BADGE: Record<NoteSeverity, string> = { must: 'err', should: 'warn', consider: '' };
const SEVERITY_ORDER: NoteSeverity[] = ['must', 'should', 'consider'];
const NOTE_KIND_LABEL: Record<ReviewNoteKind, string> = {
  factual: 'Factual', misconception: 'Misconception', objective: 'Objective', scope: 'Scope', audience: 'Audience',
  structure: 'Structure', pacing: 'Pacing', continuity: 'Continuity',
  outcome: 'Outcome', spine: 'Causal spine', whatif: 'What-if', parts: 'Parts first', segment: 'Segment', prediction: 'Prediction',
  example: 'Example', whole: 'Whole', transfer: 'Transfer', effort: 'Effort',
  hook: 'Hook', arc: 'Arc', payoff: 'Payoff', monotony: 'Monotony', tone: 'Tone', drama: 'Drama', balance: 'Balance', brief: 'Brief',
  relation: 'Relation', cause: 'Cause', density: 'Density', referent: 'Referent', term: 'Term', claim: 'Claim',
  limit: 'Model limit', question: 'Question', aside: 'Aside', voice: 'Voice',
  purpose: 'Purpose', sync: 'Sync', attention: 'Attention', labels: 'Labels', persistence: 'Persistence', build: 'Build',
  layout: 'Layout', coding: 'Coding', motion: 'Motion', visual: 'Visual',
  order: 'Order', earn: 'Earns its place', gap: 'Open question', plant: 'Plant and payoff', analogy: 'Analogy', number: 'Number',
  ending: 'Ending', line: 'Line',
};
const NO_NOTES: Record<NoteWriter, string> = {
  design: 'No notes: the plan is built so a viewer can use the idea, not only repeat it.',
  story: 'No notes: a viewer of this audience would stay to the end and trust it.',
  craft: 'No notes: the video is shaped the way the strongest explainers are.',
  educator: 'No notes: the educator would send it to production as it is.',
  narration: 'No notes: every sentence says what it means.',
  visuals: 'No notes: at every sentence the picture shows what the words are about.',
};

interface Line { text: string; mark?: 'changed' | 'dropped' | 'context' }

/**
 * The parts around a cut as the viewer hears them, before and after: at least `min` from the edge (the end of the
 * scene before the cut, the start of the one after), widened to take in every part the edit changes or drops.
 */
function around(was: NarrationItem[], now: NarrationItem[], edge: 'end' | 'start', min = 2): { before: Line[]; after: Line[] } {
  const nowIds = new Map(now.map(n => [n.id, said(n)])), wasIds = new Map(was.map(n => [n.id, said(n)]));
  const changed = (n: NarrationItem) => wasIds.get(n.id) !== said(n), dropped = (n: NarrationItem) => nowIds.get(n.id) !== said(n);
  const lines = (list: NarrationItem[], marked: (n: NarrationItem) => boolean, mark: Line['mark']) => {
    const hit = list.flatMap((n, i) => marked(n) ? [i] : []);
    const [from, to] = edge === 'end'
      ? [Math.max(0, Math.min(list.length - min, hit[0] ?? list.length)), list.length]
      : [0, Math.min(list.length, Math.max(min, (hit.at(-1) ?? -1) + 1))];
    return [
      ...(from > 0 ? [{ text: '…', mark: 'context' as const }] : []),
      ...list.slice(from, to).map(n => ({ text: said(n), ...(marked(n) && { mark }) })),
      ...(to < list.length ? [{ text: '…', mark: 'context' as const }] : []),
    ];
  };
  return { before: lines(was, dropped, 'dropped'), after: lines(now, changed, 'changed') };
}

function Heard({ lines, side }: { lines: Line[]; side: 'before' | 'after' }) {
  return <div className={`heard ${side}`}>{lines.map((l, k) => <p key={k} className={l.mark}>{l.text}</p>)}</div>;
}

/** What a field besides the narration changes to, in a line. */
function fieldLine(field: string, before: unknown, after: unknown): string {
  if (Array.isArray(before) || Array.isArray(after)) return `${field}: ${(before as unknown[] | null)?.length ?? 0} → ${(after as unknown[] | null)?.length ?? 0}`;
  return `${field}: “${String(before ?? '—')}” → “${String(after ?? '—')}”`;
}

function Proposal({ doc, review, p, by, name, onSeek, busy, onKeep, onDiscard, onVersion }: {
  doc: StoryboardDoc; review: SpecialistReview; p: SpecialistProposal; name(id: string): string; onSeek(id: string): void;
  /** The reviewer it is from, named on it where it is listed apart from their review. */
  by?: SpecialistKind;
  busy: boolean; onKeep(): void; onDiscard(): void;
  /** Opening and closing: try it as a version of its scene, to play in the whole video before keeping one. */
  onVersion?(): void;
}) {
  // Shown against the scenes it was proposed for, so a proposal reads the same once they have changed.
  const base: StoryboardDoc = { ...doc, scenes: doc.scenes.map(s => p.before[s.id] ?? s) };
  // A scene it edits can be gone from the plan (another version of its stretch is playing): nothing to show it against.
  const gone = [...p.scenes, ...(p.join ?? [])].some(id => !base.scenes.some(s => s.id === id));
  const result = gone ? { doc: undefined, errors: ['A scene it edits is not in the plan now: another version of it is playing.'], warnings: [] as string[] } : applyProposal(base, p), next = result.doc;
  const scene = (d: StoryboardDoc, id: string) => d.scenes.find(s => s.id === id) as StoryScene;
  const stale = !p.kept && !p.discarded && (gone || !baseHolds(doc, p));
  let before: Line[] = [], after: Line[] = [];
  if (next && review.kind === 'opening') {
    const first = p.scenes[0], second = base.scenes[base.scenes.findIndex(s => s.id === first) + 1];
    const w = around(scene(base, first).narration, scene(next, first).narration, 'start', Infinity);
    const handover: Line[] = second ? [{ text: `— cut to ${name(second.id)} —`, mark: 'context' }, { text: said(second.narration.find(n => !isPause(n)) ?? second.narration[0]), mark: 'context' }] : [];
    before = [...w.before, ...handover];
    after = [...w.after, ...handover];
  } else if (next && review.kind === 'closing') {
    const last = p.scenes[0], prev = base.scenes[base.scenes.findIndex(s => s.id === last) - 1];
    const w = around(scene(base, last).narration, scene(next, last).narration, 'start', Infinity);
    const lead = prev && ([...prev.narration].reverse().find(n => !isPause(n)) ?? prev.narration.at(-1));
    const entry: Line[] = lead ? [{ text: said(lead), mark: 'context' }, { text: `— cut to ${name(last)} —`, mark: 'context' }] : [];
    before = [...entry, ...w.before];
    after = [...entry, ...w.after];
  } else if (next && p.join) {
    const [a, b] = p.join, cut: Line = { text: `— cut to ${name(b)} —`, mark: 'context' };
    const end = around(scene(base, a).narration, scene(next, a).narration, 'end'), start = around(scene(base, b).narration, scene(next, b).narration, 'start');
    before = [...end.before, cut, ...start.before];
    after = [...end.after, cut, ...start.after];
  }
  const others = next ? sceneChanges(base.scenes, next.scenes).filter(c => !['narration', 'duration', 'visuals', 'onScreen'].includes(c.field)) : [];
  const state = p.kept ? `kept as revision ${p.kept.revision}` : p.discarded ? 'discarded' : stale ? 'a scene changed since' : '';
  return (
    <div className={`proposal${p.kept || p.discarded ? ' settled' : ''}`}>
      <div className="field-label">
        <span className="proposal-where">
          {by && <span className="by">{tr(SPECIALIST_LABEL[by])}</span>}
          {p.join ? <><button className="link" onClick={() => onSeek(p.join![0])}>{name(p.join[0])}</button> → <button className="link" onClick={() => onSeek(p.join![1])}>{name(p.join[1])}</button></>
            : <button className="link" onClick={() => onSeek(p.scenes[0])}>{name(p.scenes[0])}</button>}
          {p.approach && <> · {p.approach}</>}
        </span>
        {state && <span>{state}</span>}
      </div>
      <p><b>{p.problem}</b></p>
      {!!p.evidence.length && <p className="hint">{p.evidence.map(e => `“${e}”`).join(' · ')}</p>}
      {p.why && <p className="hint">{p.why}</p>}
      {next ? <div className="proposal-pair"><Heard lines={before} side="before" /><Heard lines={after} side="after" /></div>
        : <p className="error">{tr('It no longer applies:')} {result.errors.join(' ')}</p>}
      {!!others.length && <p className="hint">{tr('Also changes')} {others.map(c => `${name(c.scene)} ${fieldLine(c.field, c.before, c.after)}`).join(' · ')}</p>}
      {!!result.warnings.length && <p className="hint warn-text">{result.warnings.join(' ')}</p>}
      {!p.kept && !p.discarded && (
        <div className="actions">
          <button className="go" disabled={busy || stale || !next} onClick={onKeep}>{tr('Keep it')}</button>
          {onVersion && <button className="quiet" disabled={busy || stale || !next} onClick={onVersion} title={tr('It waits beside the scene as it is: play either in the whole video, then keep one')}>{tr('Try it as a version')}</button>}
          <button className="quiet" disabled={busy} onClick={onDiscard}>{tr('Discard')}</button>
          {stale && <span className="hint">{tr('Run the review again to propose for the scene as it is now.')}</span>}
        </div>
      )}
    </div>
  );
}

/**
 * One note: what is wrong, the words that show it, the fix, and the creator's decision. Written on an older revision
 * (`made`, the plan now at `now`) and still to be decided or applied, it is marked: its scenes may have changed since.
 */
function Note({ n, by, also, name, onSeek, busy, onDecide, made, now }: {
  n: ReviewNote; by?: NoteWriter; also?: { kind: NoteWriter; severity: NoteSeverity }[]; name(id: string): string; onSeek(id: string): void; busy: boolean; onDecide(decision: 'accept' | 'reject' | 'reopen'): void;
  made?: number; now?: number;
}) {
  const state = n.applied ? `applied in revision ${n.applied.revision}` : n.accepted ? `accepted${n.accepted.finding ? ' · opened a factual finding' : ''}` : n.rejected ? 'rejected' : '';
  const older = made !== undefined && now !== undefined && made !== now && !n.applied && !n.rejected;
  return (
    <div className={`proposal${n.rejected || n.applied ? ' settled' : ''}`}>
      <div className="field-label">
        <span className="proposal-where">
          {by && <span className="by">{tr(SPECIALIST_LABEL[by])}</span>}
          <span className={`badge ${SEVERITY_BADGE[n.severity]}`}>{n.severity}</span> {NOTE_KIND_LABEL[n.kind]}
          {n.scenes.length ? <> · {n.scenes.map((id, k) => <span key={id}>{k ? ', ' : ''}<button className="link" onClick={() => onSeek(id)}>{name(id)}</button></span>)}</> : tr(' · the whole plan')}
          {older && <span className="older-note" title={tr('Written on revision {old}; the plan is at {now}. Its scenes may have changed since: check it against the scene as it is now, or run the reviewer again.', { old: made, now })}>
            <History className="glyph" aria-hidden="true" />{tr('rev {n}', { n: made })}
          </span>}
        </span>
        {state && <span>{state}</span>}
      </div>
      <p><b>{n.problem}</b></p>
      {!!n.evidence.length && <p className="hint">{n.evidence.map(e => `“${e}”`).join(' · ')}</p>}
      <p>{tr('Fix:')} {n.fix}</p>
      {!!also?.length && <p className="hint">{tr('Also raised by')} {also.map(a => `${SPECIALIST_LABEL[a.kind]} (${a.severity})`).join(', ')}</p>}
      {!n.applied && (
        <div className="actions">
          {noteOpen(n)
            ? <>
              <button className="go" disabled={busy} onClick={() => onDecide('accept')}>{tr('Accept')}</button>
              <button className="quiet" disabled={busy} onClick={() => onDecide('reject')}>{tr('Reject')}</button>
            </>
            : <button className="quiet" disabled={busy} onClick={() => onDecide('reopen')}>{tr('Take back')}</button>}
        </div>
      )}
    </div>
  );
}

/** A note writer's review: the craft checked area by area, the educator's word on each misconception, and the notes. */
function NotesReview({ doc, review, writer, also, name, onSeek, busy, onDecide, onRecord, onAcceptAll, accepting }: {
  doc: StoryboardDoc; review: SpecialistReview; writer: NoteWriter; also: ReturnType<typeof alsoRaised>; name(id: string): string; onSeek(id: string): void; busy: boolean;
  onDecide(n: ReviewNote, decision: 'accept' | 'reject' | 'reopen'): void; onRecord(): void; onAcceptAll(): void; accepting: boolean;
}) {
  const findings = doc.review?.findings ?? [], misconceptions = doc.brief?.misconceptions ?? [];
  const unrecorded = (review.misconceptions ?? []).filter(m => !findings.some(f => f.kind === 'misconception' && f.misconception === m.misconception));
  const notes = [...review.notes ?? []].sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));
  return <>
    <p>{review.summary}</p>
    {!!review.checks?.length && (
      <ul className="checks">{review.checks.map(c => <li key={c.check} className={c.ok ? 'ok' : 'no'}>{c.ok ? <Check className="glyph" /> : <X className="glyph" />} {c.check}{c.note && <span className="hint"> · {c.note}</span>}</li>)}</ul>
    )}
    {!!review.misconceptions?.length && <>
      <div className="field-label">{tr('Misconceptions')}<span>{review.misconceptions.filter(m => m.addressed).length} {tr('of')} {review.misconceptions.length} {tr('addressed')}</span></div>
      <ul className="checks">{review.misconceptions.map(m => (
        <li key={m.misconception} className={m.addressed ? 'ok' : 'no'}>
          {m.addressed ? <Check className="glyph" /> : <X className="glyph" />} {misconceptions[m.misconception] ?? `Misconception ${m.misconception + 1}`}
          {!!m.scenes.length && <> · {m.scenes.map((id, k) => <span key={id}>{k ? ', ' : ''}<button className="link" onClick={() => onSeek(id)}>{name(id)}</button></span>)}</>}
          {m.note && <span className="hint"> · {m.note}</span>}
        </li>
      ))}</ul>
      <div className="actions">
        <button className="quiet" disabled={busy || !unrecorded.length} onClick={onRecord}>{unrecorded.length ? `Record ${unrecorded.length === review.misconceptions.length ? 'them' : `the ${unrecorded.length} without one`} as findings` : tr('Recorded as findings')}</button>
        <span className="hint">{tr('Accepting the plan needs a finding on each misconception.')}</span>
      </div>
    </>}
    {notes.filter(noteOpen).length > 1 && (
      <div className="actions">
        <button className="quiet" disabled={busy} onClick={onAcceptAll}>{accepting ? tr('Accepting…') : tr('Accept all {n}', { n: notes.filter(noteOpen).length })}</button>
      </div>
    )}
    {notes.map(n => <Note key={n.id} n={n} also={also.get(`${review.id}/${n.id}`)} name={name} onSeek={onSeek} busy={busy} onDecide={d => onDecide(n, d)} made={review.revision} now={doc.review?.revision ?? 0} />)}
    {!notes.length && <p className="hint">{tr(NO_NOTES[writer])}</p>}
  </>;
}

/**
 * The selected scene's review: what the reviewers suggest about it as one list to work through, by what the creator
 * does with each (edits to keep, notes to accept, cuts as they rate), each named for its reviewer; what still waits,
 * unless they ask for all. The scenes before and after it with something waiting are a click away.
 */
function SceneReview({ doc, id, reviews, also, waiting, busy, name, onSeek, onWhole, onDecide, onSettle, onVersion, onAcceptAll }: {
  doc: StoryboardDoc; id: string;
  /** The newest review of each specialist. */
  reviews: SpecialistReview[];
  also: ReturnType<typeof alsoRaised>;
  /** What waits for the creator about each scene, by its id. */
  waiting: Record<string, number>;
  busy: string; name(id: string): string; onSeek(id: string): void;
  /** Show the whole plan's review, where the reviewers are run. */
  onWhole(): void;
  onDecide(review: SpecialistReview, n: ReviewNote, decision: 'accept' | 'reject' | 'reopen'): void;
  onSettle(review: SpecialistReview, p: SpecialistProposal, keep: boolean): void;
  onVersion(review: SpecialistReview, p: SpecialistProposal): void;
  onAcceptAll(notes: [SpecialistReview, ReviewNote][]): void;
}) {
  const [all, setAll] = useState(false);
  const index = doc.scenes.findIndex(s => s.id === id), scene = doc.scenes[index], revision = doc.review?.revision ?? 0;
  const edits = reviews.filter(r => !writesNotes(r.kind)).flatMap(r => r.proposals.filter(p => proposalAbout(p, id)).map(p => ({ r, p, open: proposalOpen(doc, p) })));
  const notes = reviews.filter(r => writesNotes(r.kind)).flatMap(r => (r.notes ?? []).filter(n => noteAbout(n, id)).map(n => ({ r, n, open: noteOpen(n) })))
    .sort((a, b) => Number(b.open) - Number(a.open) || SEVERITY_ORDER.indexOf(a.n.severity) - SEVERITY_ORDER.indexOf(b.n.severity));
  const cuts = reviews.flatMap(r => (r.joins ?? []).filter(j => joinAbout(j, id))).sort((a, b) => Number(b.to === id) - Number(a.to === id));
  const open = edits.filter(e => e.open).length + notes.filter(n => n.open).length, total = edits.length + notes.length;
  const shownEdits = edits.filter(e => all || e.open), shownNotes = notes.filter(n => all || n.open);
  const openNotes = notes.filter(n => n.open).map(({ r, n }) => [r, n] as [SpecialistReview, ReviewNote]);
  const accepted = notes.filter(({ n }) => noteReady(n)).length;
  // Read on an older plan: a proposal whose scenes changed since cannot be kept, and a note may no longer hold.
  const older = [...new Set([...shownEdits, ...shownNotes].map(x => x.r.revision).filter(v => v !== revision))].sort((a, b) => a - b);
  const waitingAt = (i: number) => (waiting[doc.scenes[i]?.id] ?? 0) > 0;
  const prev = doc.scenes.findLastIndex((_, i) => i < index && waitingAt(i)), next = doc.scenes.findIndex((_, i) => i > index && waitingAt(i));
  const step = (i: number, label: string) => i < 0
    ? <button type="button" className="icon-btn" disabled aria-label={tr(label)}>{label === 'Previous' ? <ChevronLeft className="glyph" /> : <ChevronRight className="glyph" />}</button>
    : <button type="button" className="icon-btn" onClick={() => onSeek(doc.scenes[i].id)} aria-label={`${tr(label)}: ${name(doc.scenes[i].id)}`}
      title={tr('{scene}: {n} waiting', { scene: `${name(doc.scenes[i].id)} ${doc.scenes[i].title}`, n: waiting[doc.scenes[i].id] })}>{label === 'Previous' ? <ChevronLeft className="glyph" /> : <ChevronRight className="glyph" />}</button>;
  if (!scene) return null;
  return (
    <div className="spec-scene">
      <div className="spec-scene-head">
        {step(prev, 'Previous')}
        <div>
          <p className="scene-block-label">{name(id)} · {open ? tr('{n} waiting', { n: open }) : tr('nothing waiting')}</p>
          <h3>{scene.title}</h3>
        </div>
        {step(next, 'Next')}
      </div>
      {!reviews.length ? (
        <div className="spec-empty">
          <p>{tr('Not reviewed yet.')}</p>
          <button type="button" className="quiet" onClick={onWhole}>{tr('Run the reviewers')}</button>
        </div>
      ) : <>
        <div className="seg-btns" role="radiogroup" aria-label={tr('Which suggestions')}>
          <button type="button" role="radio" aria-checked={!all} onClick={() => setAll(false)}>{tr('Waiting')} <span className="count">{open}</span></button>
          <button type="button" role="radio" aria-checked={all} onClick={() => setAll(true)}>{tr('All')} <span className="count">{total}</span></button>
        </div>
        {!!shownEdits.length && <section className="spec-group" aria-label={tr('Edits proposed')}>
          <div className="spec-group-head"><h4>{tr('Edits proposed')}</h4><span className="hint">{tr('kept as a revision of the plan')}</span></div>
          {shownEdits.map(({ r, p }) => <Proposal key={`${r.id}/${p.id}`} doc={doc} review={r} p={p} by={r.kind} name={name} onSeek={onSeek} busy={!!busy}
            onKeep={() => onSettle(r, p, true)} onDiscard={() => onSettle(r, p, false)} {...((r.kind === 'opening' || r.kind === 'closing') && { onVersion: () => onVersion(r, p) })} />)}
        </section>}
        {!!shownNotes.length && <section className="spec-group" aria-label={tr('Notes')}>
          <div className="spec-group-head"><h4>{tr('Notes')}</h4><span className="hint">{tr('applied when the plan is regenerated')}</span>
            {openNotes.length > 1 && <button type="button" className="quiet" disabled={!!busy} onClick={() => onAcceptAll(openNotes)}>{busy === 'accept-scene' ? tr('Accepting…') : tr('Accept all {n}', { n: openNotes.length })}</button>}</div>
          {shownNotes.map(({ r, n }) => <Note key={`${r.id}/${n.id}`} n={n} by={r.kind as NoteWriter} also={also.get(`${r.id}/${n.id}`)} name={name} onSeek={onSeek} busy={!!busy} onDecide={d => onDecide(r, n, d)} made={r.revision} now={revision} />)}
        </section>}
        {!shownEdits.length && !shownNotes.length && (
          <div className="spec-empty">
            <p>{all || !total ? tr('The reviewers suggest nothing about this scene.') : tr('Nothing waits on this scene.')}</p>
            {!all && total > 0 && <button type="button" className="link" onClick={() => setAll(true)}>{tr('Show the {n} settled', { n: total })}</button>}
            {next >= 0 && <button type="button" className="quiet" onClick={() => onSeek(doc.scenes[next].id)}>{tr('Next with suggestions: {scene}', { scene: name(doc.scenes[next].id) })} <ChevronRight className="glyph" /></button>}
          </div>
        )}
        {!!cuts.length && <section className="spec-group" aria-label={tr('Cuts')}>
          <div className="spec-group-head"><h4>{tr('Cuts')}</h4><span className="hint">{tr('how the narration moves in and out')}</span></div>
          <ul className="joins">{cuts.map(j => (
            <li key={`${j.from}>${j.to}`} className={j.rating}>
              {j.to === id ? <>{tr('In from')} <button type="button" className="link" onClick={() => onSeek(j.from)}>{name(j.from)}</button></> : <>{tr('Out to')} <button type="button" className="link" onClick={() => onSeek(j.to)}>{name(j.to)}</button></>}
              {' '}<span className={`badge ${RATING_BADGE[j.rating]}`}>{j.rating}</span>{j.note && j.rating !== 'smooth' && <span className="hint"> {j.note}</span>}
            </li>
          ))}</ul>
        </section>}
        {accepted > 0 && <p className="hint changed">{tr('{n} accepted here: they change nothing until the plan is regenerated (Regenerate, in the toolbar).', { n: accepted })}</p>}
        {!!older.length && <p className="hint">{tr('Made on revision {old}; the plan is at {now}. An edit whose scenes changed since cannot be kept: run the reviewers again from Whole plan.', { old: older.join(', '), now: revision })}</p>}
      </>}
    </div>
  );
}

/** A regenerated plan: what each note became, what changes, and keeping it or not. */
function RegenerationView({ doc, r, busy, onKeep, onDiscard }: { doc: StoryboardDoc; r: Regeneration; busy: boolean; onKeep(): void; onDiscard(): void }) {
  const revision = doc.review?.revision ?? 0, stale = !r.kept && !r.discarded && r.revision !== revision;
  const label = (id: string) => {
    if (id === '$board') return 'Plan';
    const now = doc.scenes.findIndex(s => s.id === id), then = r.plan.scenes.findIndex(s => s.id === id);
    return now >= 0 ? `SC ${pad2(now + 1)}` : then >= 0 ? `new SC ${pad2(then + 1)} “${id}”` : `“${id}”`;
  };
  const scenes = [...new Set(r.changes.filter(c => c.scene !== '$board').map(c => c.scene))];
  const added = scenes.filter(id => !doc.scenes.some(s => s.id === id)), dropped = scenes.filter(id => !r.plan.scenes.some(s => s.id === id));
  const changed = scenes.filter(id => !added.includes(id) && !dropped.includes(id));
  const board = r.changes.filter(c => c.scene === '$board' && c.field !== 'timeline').map(c => c.field);
  // Visuals and on-screen words repeat the beats and type cues; the timeline repeats the lengths.
  const detail = r.changes.filter(c => !['visuals', 'onScreen', 'timeline'].includes(c.field));
  const state = r.kept ? `kept as revision ${r.kept.revision}` : r.discarded ? 'discarded' : stale ? `made on revision ${r.revision}; the plan is at ${revision}` : '';
  return (
    <div className={`proposal${r.kept || r.discarded ? ' settled' : ''}`}>
      <div className="field-label">
        <span className="proposal-where">{r.notes.length ? <>{tr('Regenerated from')} {r.notes.length} {tr('note')}{r.notes.length === 1 ? '' : 's'}</> : tr('Revised from your instructions')} · {when(r.at)} · {r.guidance.engine} {r.guidance.model}{andSpend(r.cost)}</span>
        {state && <span>{state}</span>}
      </div>
      <ul className="checks">{r.notes.map((n, k) => (
        <li key={`${n.review}/${n.note}`} className={r.applied[k]?.done ? 'ok' : 'no'}>{r.applied[k]?.done ? <Check className="glyph" /> : <X className="glyph" />} {n.problem}{r.applied[k]?.how && <span className="hint"> · {r.applied[k].how}</span>}</li>
      ))}</ul>
      {r.extra && <p className="hint">{tr('Your instructions: “')}{r.extra}”</p>}
      <p>
        {changed.length ? `Changes ${changed.map(label).join(', ')}` : tr('Changes no scene')}
        {added.length ? ` · adds ${added.map(label).join(', ')}` : ''}{dropped.length ? ` · drops ${dropped.map(label).join(', ')}` : ''}
        {board.length ? ` · also ${board.join(', ')}` : ''}
        {` · ${Math.floor(r.plan.duration / 60)}:${pad2(Math.round(r.plan.duration % 60))} long (now ${Math.floor(doc.duration / 60)}:${pad2(Math.round(doc.duration % 60))})`}
      </p>
      <details><summary className="hint">{tr('Every change, before and after (')}{detail.length})</summary>
        <div className="proposal">{detail.map((c, k) => <Change key={k} c={c} scene={label(c.scene)} />)}</div>
      </details>
      {!r.kept && !r.discarded && (
        <div className="actions">
          <button className="go" disabled={busy || stale} onClick={onKeep}>{tr('Keep it as revision')} {revision + 1}</button>
          <button className="quiet" disabled={busy} onClick={onDiscard}>{tr('Discard')}</button>
          <span className="hint">{stale ? tr('The plan changed since: regenerate it again.') : doc.versions?.length ? tr('Keeping it replaces the plan and keeps the versions playing (the others were written for the plan before); scenes it changes are sketched and drawn again; acceptance has to be given again.') : tr('Keeping it replaces the plan; scenes it changes are sketched and drawn again; acceptance has to be given again.')}</span>
        </div>
      )}
    </div>
  );
}

/** Regenerating the plan from the accepted notes, and the plans regenerated so far. */
function Regenerate({ doc, status, choice, busy, onRun, onKeep, onDiscard, initial = '' }: {
  doc: StoryboardDoc; status: ReviewStatus; choice: EngineChoice; busy: boolean;
  onRun(extra: string): void; onKeep(r: Regeneration): void; onDiscard(r: Regeneration): void;
  /** What to ask when nothing is written yet: the plan to follow from a version now playing. */
  initial?: string;
}) {
  const [extra, setExtra] = useState(initial);
  useEffect(() => { if (initial) setExtra(e => e.trim() ? e : initial); }, [initial]);
  const count = readyNotes(status.reviews).reduce((n, ready) => n + ready.notes.length, 0);
  const latest = status.regenerations[0], earlier = status.regenerations.slice(latest && !latest.kept && !latest.discarded ? 1 : 0);
  const fail = status.regenerateFailed;
  const usable = ENGINES.includes(choice.engine as typeof ENGINES[number]) && choice.ready;
  return (
    <div className="specialist">
      <div className="specialist-head">
        <b>{tr('Regenerate the plan')}</b>
        <span className="hint">{count ? `${count} accepted note${count === 1 ? '' : 's'} to apply` : tr('Describe a change below; no review required')}</span>
      </div>
      <p className="hint">{tr('Describe a change across the storyboard, such as replacing an example company. Your instructions and any accepted review notes are applied together; unrelated scenes stay the same. The regenerated plan waits here until you keep it.')}</p>
      <textarea rows={2} value={extra} onChange={e => setExtra(e.target.value)} disabled={status.regenerating} aria-label={tr('What to change across the storyboard')} maxLength={MAX_EXTRA_CHARS}
        placeholder={tr('For example: Replace ACME with Apple (AAPL) throughout narration and visuals. Keep prices clearly labeled as illustrative.')} />
      <div className="actions">
        <button className="go" disabled={!usable || (!count && !extra.trim()) || status.regenerating || busy} onClick={() => onRun(extra)}>
          {status.regenerating ? tr('Regenerating…') : tr('Preview storyboard changes')}
        </button>
        <span className="hint">{usable ? `${ENGINE_LABEL[choice.engine]} ${choice.model}; a few minutes.` : tr('It runs on Claude or Codex.')}</span>
      </div>
      {fail && !status.regenerating && (!latest || fail.at > latest.at) && <p className="error">{tr('The last regeneration failed:')} {fail.error}</p>}
      {latest && !latest.kept && !latest.discarded && <RegenerationView doc={doc} r={latest} busy={busy} onKeep={() => onKeep(latest)} onDiscard={() => onDiscard(latest)} />}
      {!!earlier.length && (
        <details><summary className="hint">{tr('Earlier regenerations (')}{earlier.length})</summary>
          {earlier.map(r => <RegenerationView key={r.id} doc={doc} r={r} busy={busy} onKeep={() => onKeep(r)} onDiscard={() => onDiscard(r)} />)}
        </details>
      )}
    </div>
  );
}

/**
 * The Plan toolbar's Regenerate panel: the accepted notes not applied yet, a version playing that the rest of the plan
 * was not written around (its instruction written in), and the regenerated plans to keep or discard.
 */
export function RegeneratePanel({ doc, onRefresh, onStatus }: { doc: StoryboardDoc; onRefresh(): void; onStatus?(waiting: number, running: boolean): void }) {
  const revision = doc.review?.revision ?? 0;
  const [status, setStatus] = useState<ReviewStatus | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const choice = useEngine({ tools: false });
  const load = useCallback(() => planApi.specialists(doc.id).then(setStatus).catch(e => setError((e as Error).message)), [doc.id]);
  useEffect(() => { load(); }, [load, revision]);
  useEffect(() => {
    if (!status?.regenerating) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [status?.regenerating, load]);
  const notes = status ? readyNotes(status.reviews).reduce((n, ready) => n + ready.notes.length, 0) : 0, sets = unfitted(doc);
  const pending = status?.regenerations[0] && !status.regenerations[0].kept && !status.regenerations[0].discarded ? 1 : 0;
  useEffect(() => { onStatus?.(notes + sets.length + pending, !!status?.regenerating); }, [notes, sets.length, pending, status?.regenerating]);
  const engine = () => ({ engine: choice.engine as typeof ENGINES[number], model: choice.model, ...(choice.effort && { effort: choice.effort }) });
  const act = async (key: string, work: () => Promise<unknown>, refresh = false) => {
    setBusy(key); setError('');
    try { await work(); if (refresh) onRefresh(); await load(); } catch (e) { setError((e as Error).message); await load(); } finally { setBusy(''); }
  };
  return <div className="specialists">
    {!!sets.length && <p className="hint changed">{sets.map(set => `${set.title} now plays “${playing(set).label}”`).join(' · ')}{tr(': the rest of the plan was written around another version. Regenerate it so later scenes follow from it (the instruction is written in below).')}</p>}
    {notes > 0 && <p className="hint changed">{tr('{n} accepted notes are not in the plan yet: they change nothing, the voice-over included, until the plan is regenerated from them and the result is kept.', { n: notes })}</p>}
    {!sets.length && !notes && !pending && <p className="hint">{tr('Nothing asks for it: no accepted notes waiting, and every version playing is one the plan was written around.')}</p>}
    <EngineNote choice={choice} engines={ENGINES} />
    {status && <Regenerate doc={doc} status={status} choice={choice} busy={!!busy} initial={fitInstruction(doc)}
      onRun={extra => act('regenerate', () => planApi.regenerate(doc.id, { ...engine(), ...(extra.trim() && { extra }) }))}
      onKeep={r => act(r.id, () => planApi.keepRegeneration(doc.id, r.id, revision), true)}
      onDiscard={r => act(r.id, () => planApi.discardRegeneration(doc.id, r.id))} />}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}

interface Props {
  doc: StoryboardDoc;
  onRefresh(): void;
  onSeek(index: number): void;
  /** The scene selected in the Plan, which the panel's "Selected scene" follows. */
  selected?: string;
  /** What the reviews are shown for: '' every scene, SELECTED the scene selected in the Plan, or a scene's id. */
  focus: string;
  onFocus(focus: string): void;
  /**
   * What the panel's toggle shows while it is closed, reviewers at work and items waiting for the creator, and
   * what waits for the creator about each scene (by scene id), for the Plan's scene strip.
   */
  onStatus?(status: SpecialistsStatus): void;
}

export interface SpecialistsStatus { running: number; waiting: number; perScene: Record<string, number> }

/** The scene filter's value that follows the scene selected in the Plan. */
export const SELECTED = '$selected';

export default function Specialists({ doc, onRefresh, onSeek, selected, focus, onFocus, onStatus }: Props) {
  const revision = doc.review?.revision ?? 0;
  const [status, setStatus] = useState<ReviewStatus | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const choice = useEngine({ tools: false });
  // The educator and the story editor may check facts on the web: as the brief asks, or for this run.
  const [research, setResearch] = useState(!!doc.brief?.research);
  // What a run reviews: the whole plan, or one chapter alone (its id), the rest read for context.
  const [chapter, setChapter] = useState('');
  const scope = chapter ? chapterScope(doc, chapter) : null, all = specialistsFor(doc, scope ? chapter : undefined);
  const chapterName = (id: string) => { const k = doc.chapters.findIndex(c => c.id === id); return k < 0 ? id : `${tr('chapter')} ${k + 1}: ${doc.chapters[k].title}`; };
  // The opening reviews only the first scene and the closing only the last: a chapter without it has nothing for them.
  const outside = (kind: SpecialistKind) => !!scope && !all.includes(kind) && !EXPERIMENTAL_SPECIALISTS.includes(kind);
  // Shown for the scene selected in the Plan (followed as it changes), or for the whole plan, where reviewers are run.
  const sceneMode = focus === SELECTED && !!selected && doc.scenes.some(s => s.id === selected);

  const load = useCallback(() => planApi.specialists(doc.id).then(setStatus).catch(e => setError((e as Error).message)), [doc.id]);
  useEffect(() => { load(); }, [load, revision]);
  const running = status?.running ?? [], regenerating = !!status?.regenerating;
  // A review or a regeneration takes minutes and runs in the API process: look again until it is done.
  useEffect(() => {
    if (!running.length && !regenerating) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [running.length, regenerating, load]);

  const name = (id: string) => { const i = doc.scenes.findIndex(s => s.id === id); return i < 0 ? id : `SC ${pad2(i + 1)}`; };
  const seek = (id: string) => { const i = doc.scenes.findIndex(s => s.id === id); if (i >= 0) onSeek(i); };
  const usable = ENGINES.includes(choice.engine as typeof ENGINES[number]) && choice.ready;
  const run = async (kind?: SpecialistKind) => {
    setError('');
    try {
      await planApi.runSpecialists(doc.id, { ...(kind && { kind }), ...(scope && { chapter }), engine: choice.engine as typeof ENGINES[number], model: choice.model, ...(choice.effort && { effort: choice.effort }), ...(research && choice.engine === 'claude' && { research: true }) });
      await load();
    } catch (e) { setError((e as Error).message); }
  };
  const tryAsVersion = async (review: SpecialistReview, p: SpecialistProposal) => {
    setBusy(`${review.id}/${p.id}`); setError('');
    try { await planApi.proposalAsVersion(doc.id, review.id, p.id); onRefresh(); await load(); }
    catch (e) { setError((e as Error).message); await load(); } finally { setBusy(''); }
  };
  const settle = async (review: SpecialistReview, p: SpecialistProposal, keep: boolean) => {
    setBusy(`${review.id}/${p.id}`); setError('');
    try {
      if (keep) { await planApi.keepSpecialist(doc.id, review.id, p.id); onRefresh(); }
      else await planApi.discardSpecialist(doc.id, review.id, p.id);
      await load();
    } catch (e) { setError((e as Error).message); await load(); } finally { setBusy(''); }
  };

  const act = async (key: string, work: () => Promise<unknown>, refresh = false) => {
    setBusy(key); setError('');
    try { await work(); if (refresh) onRefresh(); } catch (e) { setError((e as Error).message); } finally { await load(); setBusy(''); }
  };
  /** These notes accepted, one after another: each accept writes the board. */
  const acceptNotes = (key: string, open: (readonly [SpecialistReview, ReviewNote])[]) =>
    act(key, async () => { for (const [r, n] of open) await planApi.decideNote(doc.id, r.id, n.id, 'accept'); }, open.some(([, n]) => n.kind === 'factual'));
  /** Every open note of these reviews accepted. */
  const acceptAll = (key: string, reviews: SpecialistReview[]) => acceptNotes(key, reviews.flatMap(r => (r.notes ?? []).filter(noteOpen).map(n => [r, n] as const)));
  const engine = () => ({ engine: choice.engine as typeof ENGINES[number], model: choice.model, ...(choice.effort && { effort: choice.effort }) });

  const latest = (kind: SpecialistKind) => status?.reviews.find(r => r.kind === kind);
  const also = alsoRaised(status?.reviews ?? []);
  const waiting = ALL_SPECIALISTS.reduce((n, k) => n + (latest(k)?.proposals.filter(p => !p.kept && !p.discarded && baseHolds(doc, p)).length ?? 0)
    + (latest(k)?.notes?.filter(noteOpen).length ?? 0), 0);

  const noteReviews = ALL_SPECIALISTS.filter(writesNotes).flatMap(k => latest(k) ?? []);
  const openNotes = noteReviews.reduce((n, r) => n + (r.notes?.filter(noteOpen).length ?? 0), 0);
  const perScene = suggestionsByScene(doc, status?.reviews ?? []);
  const waitingAbout = Object.fromEntries([...perScene].flatMap(([id, c]) => c.open ? [[id, c.open]] : []));
  const waitingKey = JSON.stringify(waitingAbout), here = selected ? waitingAbout[selected] ?? 0 : 0;
  // Accepted is not applied: until the plan is regenerated from them, accepted notes change nothing, voice included.
  const unapplied = status ? readyNotes(status.reviews).reduce((n, ready) => n + ready.notes.length, 0) : 0;

  useEffect(() => { onStatus?.({ running: running.length + (regenerating ? 1 : 0), waiting, perScene: waitingAbout }); }, [running.length, regenerating, waiting, waitingKey]);

  return (
    <div className="specialists">
      <div className="specialists-top">
        <div className="seg-btns" role="radiogroup" aria-label={tr('Review of')}>
          <button type="button" role="radio" aria-checked={sceneMode} disabled={!selected} onClick={() => onFocus(SELECTED)}
            title={tr('What the reviewers suggest about the scene selected in the Plan: click a scene in the strip to see its own')}>{tr('This scene')}{!!here && <span className="count">{here}</span>}</button>
          <button type="button" role="radio" aria-checked={!sceneMode} onClick={() => onFocus('')}
            title={tr('Every review in full, and where the reviewers are run')}>{tr('Whole plan')}{!!waiting && <span className="count">{waiting}</span>}</button>
        </div>
        {!!running.length && <span className="state">{tr('{who} reviewing…', { who: running.map(k => tr(SPECIALIST_LABEL[k])).join(', ') })}</span>}
      </div>
      {sceneMode ? <SceneReview doc={doc} id={selected!} reviews={ALL_SPECIALISTS.flatMap(k => latest(k) ?? [])} also={also} waiting={waitingAbout} busy={busy} name={name} onSeek={seek}
        onWhole={() => onFocus('')}
        onDecide={(r, n, decision) => act(`${r.id}/${n.id}`, () => planApi.decideNote(doc.id, r.id, n.id, decision), n.kind === 'factual')}
        onSettle={settle} onVersion={tryAsVersion} onAcceptAll={notes => acceptNotes('accept-scene', notes)} /> : <>
      <div className="specialists-state">
        <span className="state">{waiting ? `${waiting} waiting for you` : status?.reviews.length ? tr('Nothing waiting') : tr('Not reviewed yet')}</span>
      </div>
      <details><summary className="hint">{tr('About the reviewers')}</summary><p className="hint">{tr('Eight reviewers, each run only when you ask. Three own a part of the video and propose the smallest edit, kept only when you keep it, as one revision: the opening (the first scene), the connections (each cut between scenes) and the closing (the last scene). Five read the whole plan, each through one lens, and write notes with a fix: the learning design (what the viewer will be able to do, and what in the plan builds it), the story editor (whether a viewer stays and trusts it: the hook, the build and its payoff, a voice that sounds like a person, fairness, the brief\'s shape), the narration (the words, as heard), the visuals (what is seen at each sentence) and the educator (facts, misconceptions, objectives, scope and pacing). Accept the notes you agree with, then regenerate the plan from them and keep the result once you have seen it: accepted notes change nothing until then. Their craft is in library/learning/skills.')}</p></details>
      <EngineNote choice={choice} engines={ENGINES} />
      <div className="actions">
        <select value={scope ? chapter : ''} onChange={e => setChapter(e.target.value)} title={tr('Review the whole plan, or one chapter alone: the rest of the plan is read for context, and nothing outside the chapter is noted or edited')}>
          <option value="">{tr('Whole video')}</option>
          {doc.chapters.map(c => <option key={c.id} value={c.id}>{chapterName(c.id)}</option>)}
        </select>
        <button className="go" disabled={!usable || all.every(k => running.includes(k))} onClick={() => run()}>{scope
          ? tr('Review the chapter with all {n}', { n: all.length })
          : status?.reviews.length ? tr('Review with all eight again') : tr('Review with all eight')}</button>
        <span className="hint">{usable ? `${ENGINE_LABEL[choice.engine]} ${choice.model}; ${scope ? tr('each reads the chapter, the rest of the plan in outline') : tr('each reads the whole plan')}, a few minutes.` : tr('Specialists run on Claude or Codex.')}</span>
        {choice.engine === 'claude' && <label className="check" title={tr('The educator and the story editor search and read sources for every fact that can change or be disputed, and cite them in their notes. Slower, and a little more expensive.')}>
          <input type="checkbox" checked={research} onChange={e => setResearch(e.target.checked)} /> {tr('Check facts on the web')}</label>}
      </div>
      {unapplied > 0 && <p className="hint changed">{tr('{n} accepted notes are not in the plan yet: they change nothing, the voice-over included, until the plan is regenerated from them (Regenerate the plan, below) and the result is kept.', { n: unapplied })}</p>}
      {openNotes > 0 && <div className="actions"><button className="quiet" disabled={!!busy} onClick={() => acceptAll('accept-all', noteReviews)}
        title={tr('Accept every note no one has decided on yet, from the latest review of each reviewer')}>{busy === 'accept-all' ? tr('Accepting…') : tr('Accept all {n} open notes', { n: openNotes })}</button></div>}

      {ALL_SPECIALISTS.map(kind => {
        const review = latest(kind), earlier = status?.reviews.filter(r => r.kind === kind).slice(1) ?? [], fail = status?.failed[kind];
        const counts = (review?.joins ?? []).reduce((n, j) => ({ ...n, [j.rating]: (n[j.rating] ?? 0) + 1 }), {} as Partial<Record<JoinRating, number>>);
        const rough = (review?.joins ?? []).filter(j => j.rating !== 'smooth');
        const proposals = review?.proposals ?? [];
        return (
          <div className="specialist" key={kind}>
            <div className="specialist-head">
              <b>{SPECIALIST_LABEL[kind]}</b>
              {EXPERIMENTAL_SPECIALISTS.includes(kind) && <span className="badge" title={tr('On trial: run on its own, never part of "Review with all eight". Its craft is measured from about 225 analysed pop-science videos (library/learning/skills/craft-review).')}>{tr('experimental')}</span>}
              {review?.rating && <span className={`badge ${RATING_BADGE[review.rating]}`}>{review.rating}</span>}
              {review?.verdict && <span className={`badge ${VERDICT_BADGE[review.verdict]}`}>{review.verdict}</span>}
              {review?.notes && <span className="hint">{review.notes.length} {tr('note')}{review.notes.length === 1 ? '' : 's'}{review.notes.some(n => n.severity === 'must') ? ` · ${review.notes.filter(n => n.severity === 'must').length} must` : ''}{review.notes.some(n => n.accepted) ? ` · ${review.notes.filter(n => n.accepted).length} accepted` : ''}</span>}
              {review?.joins && <span className="hint">{counts.smooth ?? 0} {tr('of')} {review.joins.length} {tr('joins smooth')}{counts.weak ? ` · ${counts.weak} weak` : ''}{counts.broken ? ` · ${counts.broken} broken` : ''}</span>}
              {review?.chapter && <span className="badge" title={tr('This review read only this chapter; the rest of the plan was context')}>{chapterName(review.chapter)}</span>}
              {review && <span className="hint">{when(review.at)} · {review.guidance.engine} {review.guidance.model}{andSpend(review.cost)}</span>}
              <button className="quiet" disabled={!usable || running.includes(kind) || outside(kind)} onClick={() => run(kind)}
                title={outside(kind) ? kind === 'opening' ? tr('This chapter does not hold the first scene, which is all this specialist reviews') : tr('This chapter does not hold the last scene, which is all this specialist reviews') : undefined}>{running.includes(kind) ? tr('Reviewing…') : review ? tr('Review again') : tr('Review')}</button>
            </div>
            {running.includes(kind) && <p className="hint">{scope ? tr('Reading {chapter}', { chapter: chapterName(chapter) }) : tr('Reading the whole plan')}{review ? tr('; the review below is the last one') : ''}.</p>}
            {fail && !running.includes(kind) && (!review || fail.at > review.at) && <p className="error">{tr('The last review failed:')} {fail.error}</p>}
            {!review && !running.includes(kind) && !fail && <p className="hint">{kind === 'craft'
              ? tr('Not reviewed yet. Judges the whole video the way the strongest pop-science explainers are built: the hook, when the question is asked, the order of chapters and scenes, whether each scene earns its place, open questions and payoffs, then the lines.')
              : tr('Not reviewed yet.')}</p>}
            {review && writesNotes(kind) && <NotesReview doc={doc} review={review} writer={kind} also={also} name={name} onSeek={seek} busy={!!busy}
              onDecide={(n, decision) => act(`${review.id}/${n.id}`, () => planApi.decideNote(doc.id, review.id, n.id, decision), n.kind === 'factual')}
              onRecord={() => act(review.id, () => planApi.recordMisconceptions(doc.id, review.id), true)}
              onAcceptAll={() => acceptAll(`${review.id}/all`, [review])} accepting={busy === `${review.id}/all`} />}
            {review && writesNotes(kind) && review.revision !== revision && <p className="hint">{tr('It read revision')} {review.revision}{tr('; the plan is at')} {revision}{tr('. Review again to judge the plan as it is now.')}</p>}
            {review && writesNotes(kind) && !!earlier.length && <p className="hint">{tr('Earlier:')} {earlier.map(r => `${when(r.at)} (${r.verdict ? `${r.verdict}, ` : ''}${r.notes?.filter(n => n.applied).length ?? 0} of ${r.notes?.length ?? 0} applied)`).join(' · ')}</p>}
            {review && !writesNotes(kind) && <>
              <p>{review.summary}</p>
              {review.revision !== revision && <p className="hint">{tr('It read revision')} {review.revision}{tr('; the plan is at')} {revision}{tr('. A proposal whose scenes changed since cannot be kept.')}</p>}
              {!!review.checks?.length && (
                <ul className="checks">{review.checks.map(c => <li key={c.check} className={c.ok ? 'ok' : 'no'}>{c.ok ? <Check className="glyph" /> : <X className="glyph" />} {c.check}{c.note && <span className="hint"> · {c.note}</span>}</li>)}</ul>
              )}
              {!!rough.length && (
                <ul className="joins">{rough.map(j => (
                  <li key={`${j.from}>${j.to}`} className={j.rating}>
                    <button className="link" onClick={() => seek(j.from)}>{name(j.from)}</button> → <button className="link" onClick={() => seek(j.to)}>{name(j.to)}</button>
                    {' '}<span className={`badge ${RATING_BADGE[j.rating]}`}>{j.rating}</span>{j.note && <span className="hint"> {j.note}</span>}
                  </li>
                ))}</ul>
              )}
              {proposals.map(p => (
                <Proposal key={p.id} doc={doc} review={review} p={p} name={name} onSeek={seek} busy={!!busy}
                  onKeep={() => settle(review, p, true)} onDiscard={() => settle(review, p, false)}
                  {...((review.kind === 'opening' || review.kind === 'closing') && { onVersion: () => tryAsVersion(review, p) })} />
              ))}
              {!proposals.length && <p className="hint">{tr('No changes proposed.')}</p>}
              {!!review.unusable?.length && <details><summary className="hint">{review.unusable.length} {tr('thing')}{review.unusable.length === 1 ? '' : 's'} {tr('it proposed could not be used')}</summary><ul className="hint">{review.unusable.map(u => <li key={u}>{u}</li>)}</ul></details>}
            </>}
            {!writesNotes(kind) && !!earlier.length && <p className="hint">{tr('Earlier:')} {earlier.map(r => `${when(r.at)} (${r.proposals.filter(p => p.kept).length} of ${r.proposals.length} kept)`).join(' · ')}</p>}
          </div>
        );
      })}
      {status && (
        <Regenerate doc={doc} status={status} choice={choice} busy={!!busy}
          onRun={extra => act('regenerate', () => planApi.regenerate(doc.id, { ...engine(), ...(extra.trim() && { extra }) }))}
          onKeep={r => act(r.id, () => planApi.keepRegeneration(doc.id, r.id, revision), true)}
          onDiscard={r => act(r.id, () => planApi.discardRegeneration(doc.id, r.id))} />
      )}
      </>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
