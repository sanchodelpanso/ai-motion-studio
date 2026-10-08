// The plan's review: the brief it was planned from, the guidance it was written with, what the creator found
// reviewing it, whether it is accepted, and every revision since it was written (storyboards/revisions/<id>.json).
// Scenes are edited beside the player (SceneEditor); this is where the plan as a whole is judged.
import { tr } from '../i18n/index.ts';
import { useEffect, useState } from 'react';
import { planApi, type FindingRequest } from './api.ts';
import { acceptBlockers } from './edit.ts';
import Explanation from './Explanation.tsx';
import { Change } from './ChangeView.tsx';
import Specialists from './Specialists.tsx';
import { usd } from './run-state.tsx';
import { FINDING_KINDS, pad2, pointsOf, type FindingKind, type RevisionLog, type StoryboardDoc } from './types.ts';

const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const KIND_LABEL: Record<FindingKind, string> = { factual: 'Factual', misconception: 'Misconception', note: 'Note' };
const AUTHOR_LABEL: Record<string, string> = { plan: 'Planned', creator: 'Edited', rewrite: 'Rewritten', import: 'Imported', review: 'Reviewed', timing: 'Timed' };

interface Props {
  doc: StoryboardDoc;
  /** The scene in the player, which a new finding can be about. */
  index: number;
  onRefresh(): void;
  onSeek(index: number): void;
}

export default function PlanPanel({ doc, index, onRefresh, onSeek }: Props) {
  const b = doc.brief, review = doc.review, g = doc.guidance, revision = review?.revision ?? 0;
  const [log, setLog] = useState<RevisionLog | null>(null);
  const [kind, setKind] = useState<FindingKind>('factual');
  const [text, setText] = useState('');
  const [misconception, setMisconception] = useState(0);
  const [addressed, setAddressed] = useState(true);
  const [here, setHere] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => { planApi.revisions(doc.id).then(setLog).catch(() => setLog(null)); }, [doc.id, revision]);

  const scene = doc.scenes[index];
  const name = (id: string) => { if (id === '$board') return 'Board'; const i = doc.scenes.findIndex(s => s.id === id); return i < 0 ? id : `SC ${pad2(i + 1)}`; };
  const change = async (request: FindingRequest) => {
    setError('');
    try { await planApi.findings(doc.id, request); onRefresh(); return true; } catch (e) { setError((e as Error).message); return false; }
  };
  const add = async () => {
    const ok = await change({ add: { kind, text, ...(kind === 'misconception' && { misconception, addressed }), ...(here && { scenes: [scene.id] }) } });
    if (ok) setText('');
  };
  const resolve = (id: string) => {
    const why = prompt('Settled. Say why no change was needed, or leave this empty if the plan was changed to fix it:');
    if (why !== null) change({ resolve: { id, ...(why.trim() && { why }) } });
  };
  const accept = async () => {
    setError('');
    try { await planApi.accept(doc.id, revision); onRefresh(); } catch (e) { setError((e as Error).message); }
  };
  const blockers = acceptBlockers(doc), accepted = blockers.length ? undefined : review?.accepted, findings = review?.findings ?? [];
  const misconceptions = b?.misconceptions ?? [];

  return (
    <section aria-labelledby="plan-h" className="plan">
      <div className="sec-head">
        <h2 className="sec" id="plan-h">{tr('Plan')}</h2>
        <p>{tr('The brief this storyboard was planned from, what you found reviewing it, and every change since. Edit or rewrite a scene in Edit scene, beside the player. For a change across the storyboard, use Regenerate the plan below and describe what to change.')}</p>
      </div>
      {!b && <p className="hint">{tr('This storyboard was not planned from a brief. Its scenes can still be edited by hand, and each edit is kept below.')}</p>}

      {b && (
        <div className="plan-grid">
          <div className="shot">
            <div className="shot-head"><h3>{tr('Brief')}</h3><span className="state">{b.minutes} {tr('min ·')} {b.language ?? tr('English')}</span></div>
            <p className="plan-topic">{b.topic}</p>
            <dl className="plan-dl">
              <div><dt>{tr('Audience')}</dt><dd>{b.audience.name}</dd></div>
              {!!pointsOf(b.audience.notes).length && <div><dt>{tr('About them')}</dt><dd><ul>{pointsOf(b.audience.notes).map(k => <li key={k}>{k}</li>)}</ul></dd></div>}
              {!!b.audience.knows.length && <div><dt>{tr('They know')}</dt><dd><ul>{b.audience.knows.map(k => <li key={k}>{k}</li>)}</ul></dd></div>}
              {!!b.audience.newTo.length && <div><dt>{tr('New to them')}</dt><dd><ul>{b.audience.newTo.map(k => <li key={k}>{k}</li>)}</ul></dd></div>}
              {!!b.buildsOn?.length && <div><dt>{tr('Builds on')}</dt><dd>{b.buildsOn.join(', ')}</dd></div>}
              <div><dt>{tr('Objective')}</dt><dd>{pointsOf(b.objective).length > 1 ? <ul>{pointsOf(b.objective).map(k => <li key={k}>{k}</li>)}</ul> : b.objective ?? tr('Left to the plan: see the lede.')}</dd></div>
              {!!misconceptions.length && <div><dt>{tr('Misconceptions')}</dt><dd><ol>{misconceptions.map(m => <li key={m}>{m}</li>)}</ol></dd></div>}
              {!!b.facts?.length && <div><dt>{tr('Facts')}</dt><dd><ul>{b.facts.map(f => <li key={f.statement}>{f.statement}{f.source && <span className="hint"> · {f.source}</span>}{f.status === 'supplied' && <span className="badge">{tr('supplied')}</span>}</li>)}</ul></dd></div>}
              {!!b.leaveOut?.length && <div><dt>{tr('Leave out')}</dt><dd>{b.leaveOut.join('; ')}</dd></div>}
              <div><dt>{tr('Hook')}</dt><dd>{b.hook?.mode === 'none' ? tr('None') : b.hook?.mode === 'supplied' ? b.hook.text : tr('If it helps')}</dd></div>
            </dl>
            {doc.lede && <p className="hint">{tr('Lede:')} {doc.lede}</p>}
          </div>

          <div className="plan-side">
            {b.check && (
              <div className="shot">
                <div className="shot-head"><h3>{tr('Check question')}</h3></div>
                <p>{b.check.question}</p>
                {b.check.reasoning && <details><summary className="hint">{tr('Expected reasoning')}</summary><p className="hint">{b.check.reasoning}</p></details>}
                <p className="hint">{tr('Watch the sketch: could a viewer of this audience answer it from what the video shows?')}</p>
              </div>
            )}
            {g && (
              <div className="shot">
                <div className="shot-head"><h3>{tr('Written with')}</h3><span className="state">{when(g.at)}</span></div>
                <p className="hint">{tr('Planning prompt v')}{g.prompt} {tr('· guidance')} <span className="mono">{g.hash}</span> · {g.engine} {g.model}{g.effort ? ` (${g.effort} effort)` : ''}{g.cost ? ` · ≈ ${usd(g.cost)} at API prices` : ''}</p>
                <p className="hint">{tr('Evidence cards:')} {g.cards.join(', ') || tr('none')}{tr('. Cards live in library/learning/principles; editing one changes the next plan, not this one.')}</p>
              </div>
            )}
          </div>
        </div>
      )}

      <Explanation doc={doc} onRefresh={onRefresh} onSeek={onSeek} />
      <Specialists doc={doc} onRefresh={onRefresh} onSeek={onSeek} />

      {b && (
        <div className="shot">
          <div className="shot-head"><h3>{tr('Findings')}</h3><span className="state">{findings.filter(f => !f.resolved).length} {tr('open of')} {findings.length}</span></div>
          {!!findings.length && (
            <ul className="findings">
              {findings.map(f => (
                <li key={f.id} className={`finding ${f.kind}${f.resolved ? ' resolved' : ''}`}>
                  <span className="badge">{KIND_LABEL[f.kind]}</span>
                  <div>
                    <p>{f.kind === 'misconception' && <b>{`“${misconceptions[f.misconception ?? -1] ?? '?'}”: ${f.addressed ? 'addressed' : 'not addressed'}. `}</b>}{f.text}</p>
                    <p className="hint">
                      {(f.scenes ?? []).map(id => <button key={id} className="link" onClick={() => onSeek(doc.scenes.findIndex(s => s.id === id))}>{name(id)}</button>)}
                      {when(f.at)}{f.resolved ? ` · settled ${f.resolved.why ? `: ${f.resolved.why}` : `at revision ${f.resolved.revision}`}` : ''}
                    </p>
                  </div>
                  <div className="finding-actions">
                    {f.resolved ? <button className="quiet" onClick={() => change({ reopen: f.id })}>{tr('Reopen')}</button> : <button className="quiet" onClick={() => resolve(f.id)}>{tr('Settle')}</button>}
                    <button className="quiet" onClick={() => { if (confirm('Remove this finding?')) change({ remove: f.id }); }}>{tr('Remove')}</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="finding-new">
            <div className="new-board-row">
              <div className="seg-btns" role="radiogroup" aria-label={tr('Kind of finding')}>
                {FINDING_KINDS.filter(k => k !== 'misconception' || misconceptions.length).map(k => <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>)}
              </div>
              {kind === 'misconception' && <>
                <select aria-label={tr('Which misconception')} value={misconception} onChange={e => setMisconception(Number(e.target.value))}>
                  {misconceptions.map((m, i) => <option key={m} value={i}>{m}</option>)}
                </select>
                <label className="check"><input type="checkbox" checked={addressed} onChange={e => setAddressed(e.target.checked)} /> {tr('The plan addresses it')}</label>
              </>}
              <label className="check"><input type="checkbox" checked={here} onChange={e => setHere(e.target.checked)} /> {tr('About scene')} {pad2(index + 1)}</label>
            </div>
            <textarea rows={2} value={text} onChange={e => setText(e.target.value)} aria-label={tr('The finding')}
              placeholder={kind === 'factual' ? tr('What is wrong, e.g. 1000 + 3 × 4 is 1012, not 1016.') : kind === 'misconception' ? tr('Where and how the plan corrects it, or why it does not.') : tr('Anything else worth keeping.')} />
            <div className="actions"><button className="quiet" disabled={!text.trim()} onClick={add}>{tr('Add the finding')}</button><span className="hint">{tr('An open factual finding blocks acceptance; each misconception in the brief needs a finding.')}</span></div>
          </div>
        </div>
      )}

      {b && (
        <div className="shot">
          <div className="shot-head">
            <h3>{tr('Acceptance')}</h3>
            <span className="state">{accepted ? accepted.revision === revision ? `Accepted at revision ${revision}, ${when(accepted.at)}` : `Accepted at revision ${accepted.revision}; the plan has changed since (revision ${revision})` : `Not accepted · revision ${revision}`}</span>
          </div>
          {!!blockers.length && <ul className="blockers">{blockers.map(x => <li key={x}>{x}</li>)}</ul>}
          <div className="actions">
            <button className="go" disabled={!!blockers.length || accepted?.revision === revision} onClick={accept}>{accepted && accepted.revision !== revision ? tr('Accept it again') : tr('Accept the plan')}</button>
            <span className="hint">{tr('Accepting says the explanation is right as it is; Look & style and production can start without it, with a warning.')}</span>
          </div>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      <div className="shot">
        <div className="shot-head"><h3>{tr('Revisions')}</h3><span className="state">{log ? `${log.revisions.length} kept` : '…'}</span></div>
        {log && !log.revisions.length && <p className="hint">{tr('No revisions yet: the first edit keeps the plan as it was, then itself.')}</p>}
        {log && (
          <ol className="revisions" reversed>
            {[...log.revisions].reverse().map(r => (
              <li key={r.n}>
                <details>
                  <summary>
                    <span className="mono">r{r.n}</span> {AUTHOR_LABEL[r.author] ?? r.author}{r.scenes.length ? ` · ${r.scenes.map(name).join(', ')}` : ''} · {when(r.at)}{r.note ? ` · “${r.note}”` : ''}
                    {r.changes.length ? <span className="hint"> · {r.changes.map(c => c.field).filter((f, i, all) => all.indexOf(f) === i).join(', ')}</span> : null}
                  </summary>
                  {r.guidance && <p className="hint">{tr('Guidance')} {r.guidance.hash} · {r.guidance.engine} / {r.guidance.model}{r.guidance.effort ? ` / ${r.guidance.effort}` : ''}</p>}
                  {r.rewrite && <p className="hint">{tr('Rewrite requested at r')}{r.rewrite.revision}: “{r.rewrite.note}”</p>}
                  {r.plan
                    ? <p className="hint">{tr('The plan as')} {r.author === 'plan' ? tr('it was written') : tr('it was before the first edit')}: {r.plan.length} {tr('scenes,')} {Math.round(r.plan.reduce((n, s) => n + s.end - s.start, 0))} s.</p>
                    : <div className="proposal">{r.changes.map((c, k) => <Change key={k} c={c} scene={name(c.scene)} />)}</div>}
                </details>
              </li>
            ))}
          </ol>
        )}
      </div>
      {!!doc.mockPlan?.corrections?.length && <div className="shot">
        <div className="shot-head"><h3>{tr('Sketch corrections')}</h3><span className="state">{doc.mockPlan.corrections.length} {tr('kept')}</span></div>
        <p className="hint">{tr('Hand fixes are kept here even after a scene is sketched again. A new fix clears acceptance so you can review its effect.')}</p>
        {[...doc.mockPlan.corrections].reverse().map((c, i) => <details key={`${c.at}-${i}`}>
          <summary>{name(c.scene)} {tr('· plan r')}{c.revision} · {when(c.at)}</summary>
          <Change scene={name(c.scene)} c={{ scene: c.scene, field: 'mock plan', before: c.before, after: c.after }} />
        </details>)}
      </div>}
    </section>
  );
}
