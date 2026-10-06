// The specialists' reviews, in the Plan tab: the opening (how the video starts and hands over to its second scene)
// and the connections (how the narration moves from each scene into the next). Both run on their own once a plan
// is written, and either can be run again here, on Claude or Codex. Each proposal shows the words as the viewer
// hears them now and as it would have them; keeping one is one revision of the plan, refused once a scene it edits
// has changed since.
import { useCallback, useEffect, useState } from 'react';
import { planApi } from './api.ts';
import { sceneChanges } from './edit.ts';
import { ENGINE_LABEL, EnginePicker, useEngine } from './engine.tsx';
import { usd } from './run-state.tsx';
import { SPECIALISTS, SPECIALIST_LABEL, applyProposal, baseHolds, type JoinRating, type SpecialistKind, type SpecialistProposal, type SpecialistReview, type SpecialistStatus } from './specialists.ts';
import { isPause, pad2, type NarrationItem, type StoryboardDoc, type StoryScene } from './types.ts';

const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const said = (n: NarrationItem) => isPause(n) ? `[${n.pause}]` : n.say;
const ENGINES = ['claude', 'codex'] as const;
const RATING_BADGE: Record<string, string> = { strong: 'solid', adequate: '', weak: 'warn', smooth: '', broken: 'err' };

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

function Proposal({ doc, review, p, name, onSeek, busy, onKeep, onDiscard }: {
  doc: StoryboardDoc; review: SpecialistReview; p: SpecialistProposal; name(id: string): string; onSeek(id: string): void;
  busy: boolean; onKeep(): void; onDiscard(): void;
}) {
  // Shown against the scenes it was proposed for, so a proposal reads the same once they have changed.
  const base: StoryboardDoc = { ...doc, scenes: doc.scenes.map(s => p.before[s.id] ?? s) };
  const result = applyProposal(base, p), next = result.doc;
  const scene = (d: StoryboardDoc, id: string) => d.scenes.find(s => s.id === id) as StoryScene;
  const stale = !p.kept && !p.discarded && !baseHolds(doc, p);
  let before: Line[] = [], after: Line[] = [];
  if (next && review.kind === 'opening') {
    const first = p.scenes[0], second = base.scenes[base.scenes.findIndex(s => s.id === first) + 1];
    const w = around(scene(base, first).narration, scene(next, first).narration, 'start', Infinity);
    const handover: Line[] = second ? [{ text: `— cut to ${name(second.id)} —`, mark: 'context' }, { text: said(second.narration.find(n => !isPause(n)) ?? second.narration[0]), mark: 'context' }] : [];
    before = [...w.before, ...handover];
    after = [...w.after, ...handover];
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
        : <p className="error">It no longer applies: {result.errors.join(' ')}</p>}
      {!!others.length && <p className="hint">Also changes {others.map(c => `${name(c.scene)} ${fieldLine(c.field, c.before, c.after)}`).join(' · ')}</p>}
      {!!result.warnings.length && <p className="hint warn-text">{result.warnings.join(' ')}</p>}
      {!p.kept && !p.discarded && (
        <div className="actions">
          <button className="go" disabled={busy || stale || !next} onClick={onKeep}>Keep it</button>
          <button className="quiet" disabled={busy} onClick={onDiscard}>Discard</button>
          {stale && <span className="hint">Run the review again to propose for the scene as it is now.</span>}
        </div>
      )}
    </div>
  );
}

interface Props {
  doc: StoryboardDoc;
  onRefresh(): void;
  onSeek(index: number): void;
}

export default function Specialists({ doc, onRefresh, onSeek }: Props) {
  const revision = doc.review?.revision ?? 0;
  const [status, setStatus] = useState<SpecialistStatus | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const choice = useEngine({ tools: false });

  const load = useCallback(() => planApi.specialists(doc.id).then(setStatus).catch(e => setError((e as Error).message)), [doc.id]);
  useEffect(() => { load(); }, [load, revision]);
  const running = status?.running ?? [];
  // A review takes minutes and runs in the API process: look again until it is done.
  useEffect(() => {
    if (!running.length) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [running.length, load]);

  const name = (id: string) => { const i = doc.scenes.findIndex(s => s.id === id); return i < 0 ? id : `SC ${pad2(i + 1)}`; };
  const seek = (id: string) => { const i = doc.scenes.findIndex(s => s.id === id); if (i >= 0) onSeek(i); };
  const usable = ENGINES.includes(choice.engine as typeof ENGINES[number]) && choice.ready;
  const run = async (kind?: SpecialistKind) => {
    setError('');
    try {
      await planApi.runSpecialists(doc.id, { ...(kind && { kind }), engine: choice.engine as typeof ENGINES[number], model: choice.model, ...(choice.effort && { effort: choice.effort }) });
      await load();
    } catch (e) { setError((e as Error).message); }
  };
  const settle = async (review: SpecialistReview, p: SpecialistProposal, keep: boolean) => {
    setBusy(`${review.id}/${p.id}`); setError('');
    try {
      if (keep) { await planApi.keepSpecialist(doc.id, review.id, p.id); onRefresh(); }
      else await planApi.discardSpecialist(doc.id, review.id, p.id);
      await load();
    } catch (e) { setError((e as Error).message); await load(); } finally { setBusy(''); }
  };

  const latest = (kind: SpecialistKind) => status?.reviews.find(r => r.kind === kind);
  const waiting = SPECIALISTS.flatMap(k => latest(k)?.proposals.filter(p => !p.kept && !p.discarded && baseHolds(doc, p)) ?? []).length;

  return (
    <div className="shot">
      <div className="shot-head">
        <h3>Specialist review</h3>
        <span className="state">{running.length ? `${running.map(k => SPECIALIST_LABEL[k]).join(' and ')} reviewing…` : waiting ? `${waiting} proposal${waiting === 1 ? '' : 's'} waiting` : status?.reviews.length ? 'Nothing waiting' : 'Not reviewed yet'}</span>
      </div>
      <p className="hint">Two reviewers read the whole plan once it is written: one judges the opening, the other how the narration moves from each scene into the next, as the viewer hears it. Each proposes the smallest edit; nothing changes until you keep one, as one revision. Their craft is in library/learning/skills (opening-review, connection-review).</p>
      <EnginePicker choice={choice} engines={ENGINES} disabled={running.length === SPECIALISTS.length} />
      <div className="actions">
        <button className="go" disabled={!usable || running.length === SPECIALISTS.length} onClick={() => run()}>{status?.reviews.length ? 'Review both again' : 'Review both'}</button>
        <span className="hint">{usable ? `${ENGINE_LABEL[choice.engine]} ${choice.model}; each reads the whole plan, a few minutes.` : 'Specialists run on Claude or Codex.'}</span>
      </div>

      {SPECIALISTS.map(kind => {
        const review = latest(kind), earlier = status?.reviews.filter(r => r.kind === kind).slice(1) ?? [], fail = status?.failed[kind];
        const counts = (review?.joins ?? []).reduce((n, j) => ({ ...n, [j.rating]: (n[j.rating] ?? 0) + 1 }), {} as Partial<Record<JoinRating, number>>);
        const rough = (review?.joins ?? []).filter(j => j.rating !== 'smooth');
        return (
          <div className="specialist" key={kind}>
            <div className="specialist-head">
              <b>{SPECIALIST_LABEL[kind]}</b>
              {review?.rating && <span className={`badge ${RATING_BADGE[review.rating]}`}>{review.rating}</span>}
              {review?.joins && <span className="hint">{counts.smooth ?? 0} of {review.joins.length} joins smooth{counts.weak ? ` · ${counts.weak} weak` : ''}{counts.broken ? ` · ${counts.broken} broken` : ''}</span>}
              {review && <span className="hint">{when(review.at)} · {review.guidance.engine} {review.guidance.model}{review.cost ? ` · ≈ ${usd(review.cost)} at API prices` : ''}</span>}
              <button className="quiet" disabled={!usable || running.includes(kind)} onClick={() => run(kind)}>{running.includes(kind) ? 'Reviewing…' : 'Review again'}</button>
            </div>
            {running.includes(kind) && <p className="hint">Reading the whole plan{review ? '; the review below is the last one' : ''}.</p>}
            {fail && !running.includes(kind) && (!review || fail.at > review.at) && <p className="error">The last review failed: {fail.error}</p>}
            {!review && !running.includes(kind) && !fail && <p className="hint">Not reviewed yet.</p>}
            {review && <>
              <p>{review.summary}</p>
              {review.revision !== revision && <p className="hint">It read revision {review.revision}; the plan is at {revision}. A proposal whose scenes changed since cannot be kept.</p>}
              {!!review.checks?.length && (
                <ul className="checks">{review.checks.map(c => <li key={c.check} className={c.ok ? 'ok' : 'no'}>{c.ok ? '✓' : '✗'} {c.check}{c.note && <span className="hint"> · {c.note}</span>}</li>)}</ul>
              )}
              {!!rough.length && (
                <ul className="joins">{rough.map(j => (
                  <li key={`${j.from}>${j.to}`} className={j.rating}>
                    <button className="link" onClick={() => seek(j.from)}>{name(j.from)}</button> → <button className="link" onClick={() => seek(j.to)}>{name(j.to)}</button>
                    {' '}<span className={`badge ${RATING_BADGE[j.rating]}`}>{j.rating}</span>{j.note && <span className="hint"> {j.note}</span>}
                  </li>
                ))}</ul>
              )}
              {review.proposals.map(p => (
                <Proposal key={p.id} doc={doc} review={review} p={p} name={name} onSeek={seek} busy={!!busy}
                  onKeep={() => settle(review, p, true)} onDiscard={() => settle(review, p, false)} />
              ))}
              {!review.proposals.length && <p className="hint">No changes proposed.</p>}
              {!!review.unusable?.length && <details><summary className="hint">{review.unusable.length} thing{review.unusable.length === 1 ? '' : 's'} it proposed could not be used</summary><ul className="hint">{review.unusable.map(u => <li key={u}>{u}</li>)}</ul></details>}
            </>}
            {!!earlier.length && <p className="hint">Earlier: {earlier.map(r => `${when(r.at)} (${r.proposals.filter(p => p.kept).length} of ${r.proposals.length} kept)`).join(' · ')}</p>}
          </div>
        );
      })}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
