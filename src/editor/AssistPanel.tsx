// AI assist on the page (docs/editor-implementation-plan.md, ED-11): the tools that propose edits at once, asking a
// model for them ("Sync with AI"), and the proposal under review: each edit with its reason, ticked to keep, heard and
// drawn on the timeline while it is looked at, and accepted together as one step that undo takes back.
import { useState } from 'react';
import { tr } from '../i18n/index.ts';
import { EngineNote, useEngine } from '../storyboard/engine.tsx';
import type { StoryboardDoc } from '../storyboard/types.ts';
import type { SoundAsset } from '../sound/api.ts';
import type { BoardAnalysis } from './analysis.ts';
import { editApi } from './api.ts';
import { autoDuck, musicToChapters, normalizeVoice, tightenPauses, type Proposal } from './assist.ts';
import type { Program } from './program.ts';

export function AssistSection({ board, doc, program, analysis, library, onPropose }: {
  board: string; doc: StoryboardDoc; program: Program; analysis: BoardAnalysis | null; library: SoundAsset[]; onPropose(p: Proposal): void;
}) {
  const choice = useEngine({ tools: false });
  const [ask, setAsk] = useState(''), [asking, setAsking] = useState(false), [error, setError] = useState('');
  const sync = async () => {
    setAsking(true); setError('');
    try { onPropose(await editApi.propose(board, ask.trim(), { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) })); }
    catch (e) { setError((e as Error).message); } finally { setAsking(false); }
  };
  return <>
    <div className="field-label">{tr('Assist')}<span>{tr('proposals to look at before keeping')}</span></div>
    <div className="assist-tools">
      <button type="button" className="quiet" onClick={() => onPropose(tightenPauses(doc, program))} title={tr('Pauses inside sentences over 350 ms, and gaps between words over 120 ms, to those lengths')}>{tr('Tighten pauses')}</button>
      <button type="button" className="quiet" onClick={() => onPropose(normalizeVoice(doc, program, analysis))} title={tr('Each sentence’s level set so it reaches −18 LUFS')}>{tr('Normalize the voice')}</button>
      <button type="button" className="quiet" onClick={() => onPropose(autoDuck(doc, program, analysis))} title={tr('Ducking on, by what keeps the music about 15 dB under the voice')}>{tr('Auto-duck')}</button>
      <button type="button" className="quiet" onClick={() => onPropose(musicToChapters(doc, library))} title={tr('A cue over each chapter, the library’s tracks in turn')}>{tr('Music to chapters')}</button>
    </div>
    <form className="assist-ask" onSubmit={e => { e.preventDefault(); if (ask.trim() && choice.ready && !asking) sync(); }}>
      <textarea rows={2} value={ask} maxLength={2000} onChange={e => setAsk(e.target.value)} aria-label={tr('What the cut needs')}
        placeholder={tr('Make the pauses breathe where the picture needs time to read, and tighten them elsewhere.')} />
      <button type="submit" disabled={!ask.trim() || !choice.ready || asking}>{asking ? tr('Asking…') : tr('Sync with AI')}</button>
    </form>
    <EngineNote choice={choice} quiet={!asking && !ask} />
    {error && <p className="error">{error}</p>}
  </>;
}

/** The proposal under review: what it would change, edit by edit; nothing is saved until it is accepted. */
export function ProposalPanel({ proposal, on, onTick, onAccept, onReject }: { proposal: Proposal; on: boolean[]; onTick(i: number): void; onAccept(): void; onReject(): void }) {
  const kept = on.filter(Boolean).length;
  return <div className="proposal" role="region" aria-label={tr('Proposed edits')}>
    <div className="field-label">{tr(proposal.title)}<span>{proposal.source === 'ai' ? tr('proposed by the model') : tr('worked out from the cut')}</span></div>
    {proposal.note && <p className="hint">{tr(proposal.note)}</p>}
    {!!proposal.edits.length && <>
      <p className="hint">{tr('Heard and shown on the timeline as it would be. Untick what to leave out.')}</p>
      <ul className="proposal-list">{proposal.edits.map((e, i) => <li key={i}>
        <label className="check"><input type="checkbox" checked={on[i]} onChange={() => onTick(i)} />{e.why}</label>
      </li>)}</ul>
    </>}
    {!!proposal.dropped?.length && <details className="hint"><summary>{proposal.dropped.length} {tr(proposal.dropped.length === 1 ? 'proposed edit could not be used' : 'proposed edits could not be used')}</summary>
      <ul>{proposal.dropped.map((d, i) => <li key={i}>{d}</li>)}</ul></details>}
    <div className="actions">
      {!!proposal.edits.length && <button type="button" className="go" disabled={!kept} onClick={onAccept}>{tr('Keep')} {kept} {tr(kept === 1 ? 'edit' : 'edits')}</button>}
      <button type="button" className="quiet" onClick={onReject}>{proposal.edits.length ? tr('Leave them') : tr('Close')}</button>
    </div>
  </div>;
}
