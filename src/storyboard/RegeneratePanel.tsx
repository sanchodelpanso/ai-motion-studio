// Regenerating the plan from the creator's instructions (the review notes that once fed it are gone with the
// specialists, MG-20): one change across the storyboard, written by the planner, waiting until the creator keeps it.
import { lang, tr } from '../i18n/index.ts';
import { Check, X } from 'lucide-react';
import { andSpend } from '../agents/spend.ts';
import { useCallback, useEffect, useState } from 'react';
import { planApi } from './api.ts';
import { Change } from './ChangeView.tsx';
import { ENGINE_LABEL, EngineNote, useEngine, type EngineChoice } from './engine.tsx';
import { MAX_EXTRA_CHARS, type Regeneration, type RegenerationStatus } from './regenerate.ts';
import { fitInstruction, playing, unfitted } from './versions.ts';
import { pad2, type StoryboardDoc } from './types.ts';

const when = (at: number) => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const ENGINES = ['claude', 'codex'] as const;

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
          <span className="hint">{stale ? tr('The plan changed since: regenerate it again.') : doc.versions?.length ? tr('Keeping it replaces the plan and keeps the versions playing (the others were written for the plan before); scenes it changes are drawn again; acceptance has to be given again.') : tr('Keeping it replaces the plan; scenes it changes are drawn again; acceptance has to be given again.')}</span>
        </div>
      )}
    </div>
  );
}

/** Regenerating the plan from the creator's instructions, and the plans regenerated so far. */
function Regenerate({ doc, status, choice, busy, onRun, onKeep, onDiscard, initial = '' }: {
  doc: StoryboardDoc; status: RegenerationStatus; choice: EngineChoice; busy: boolean;
  onRun(extra: string): void; onKeep(r: Regeneration): void; onDiscard(r: Regeneration): void;
  /** What to ask when nothing is written yet: the plan to follow from a version now playing. */
  initial?: string;
}) {
  const [extra, setExtra] = useState(initial);
  useEffect(() => { if (initial) setExtra(e => e.trim() ? e : initial); }, [initial]);
  const latest = status.regenerations[0], earlier = status.regenerations.slice(latest && !latest.kept && !latest.discarded ? 1 : 0);
  const fail = status.regenerateFailed;
  const usable = ENGINES.includes(choice.engine as typeof ENGINES[number]) && choice.ready;
  return (
    <div className="specialist">
      <div className="specialist-head">
        <b>{tr('Regenerate the plan')}</b>
        <span className="hint">{tr('Describe a change below')}</span>
      </div>
      <p className="hint">{tr('Describe a change across the storyboard, such as replacing an example company. Unrelated scenes stay the same. The regenerated plan waits here until you keep it.')}</p>
      <textarea rows={2} value={extra} onChange={e => setExtra(e.target.value)} disabled={status.regenerating} aria-label={tr('What to change across the storyboard')} maxLength={MAX_EXTRA_CHARS}
        placeholder={tr('For example: Replace ACME with Apple (AAPL) throughout narration and visuals. Keep prices clearly labeled as illustrative.')} />
      <div className="actions">
        <button className="go" disabled={!usable || !extra.trim() || status.regenerating || busy} onClick={() => onRun(extra)}>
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
 * The Plan toolbar's Regenerate panel: a version playing that the rest of the plan was not written around (its
 * instruction written in), and the regenerated plans to keep or discard.
 */
export function RegeneratePanel({ doc, onRefresh, onStatus }: { doc: StoryboardDoc; onRefresh(): void; onStatus?(waiting: number, running: boolean): void }) {
  const revision = doc.review?.revision ?? 0;
  const [status, setStatus] = useState<RegenerationStatus | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const choice = useEngine({ tools: false });
  const load = useCallback(() => planApi.regenerations(doc.id).then(setStatus).catch(e => setError((e as Error).message)), [doc.id]);
  useEffect(() => { load(); }, [load, revision]);
  useEffect(() => {
    if (!status?.regenerating) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [status?.regenerating, load]);
  const sets = unfitted(doc);
  const pending = status?.regenerations[0] && !status.regenerations[0].kept && !status.regenerations[0].discarded ? 1 : 0;
  useEffect(() => { onStatus?.(sets.length + pending, !!status?.regenerating); }, [sets.length, pending, status?.regenerating]);
  const engine = () => ({ engine: choice.engine as typeof ENGINES[number], model: choice.model, ...(choice.effort && { effort: choice.effort }) });
  const act = async (key: string, work: () => Promise<unknown>, refresh = false) => {
    setBusy(key); setError('');
    try { await work(); if (refresh) onRefresh(); await load(); } catch (e) { setError((e as Error).message); await load(); } finally { setBusy(''); }
  };
  return <div className="specialists">
    {!!sets.length && <p className="hint changed">{sets.map(set => `${set.title} now plays “${playing(set).label}”`).join(' · ')}{tr(': the rest of the plan was written around another version. Regenerate it so later scenes follow from it (the instruction is written in below).')}</p>}
    {!sets.length && !pending && <p className="hint">{tr('Nothing asks for it: every version playing is one the plan was written around.')}</p>}
    <EngineNote choice={choice} engines={ENGINES} />
    {status && <Regenerate doc={doc} status={status} choice={choice} busy={!!busy} initial={fitInstruction(doc)}
      onRun={extra => act('regenerate', () => planApi.regenerate(doc.id, { ...engine(), ...(extra.trim() && { extra }) }))}
      onKeep={r => act(r.id, () => planApi.keepRegeneration(doc.id, r.id, revision), true)}
      onDiscard={r => act(r.id, () => planApi.discardRegeneration(doc.id, r.id))} />}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}
