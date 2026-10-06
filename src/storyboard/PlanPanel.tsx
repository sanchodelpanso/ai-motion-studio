// The plan's review: the brief it was planned from, the guidance it was written with, what the creator found
// reviewing it, whether it is accepted, and every revision since it was written (storyboards/revisions/<id>.json).
// Scenes are edited beside the player (SceneEditor); this is where the plan as a whole is judged.
import { useEffect, useState } from 'react';
import { planApi, type FindingRequest } from './api.ts';
import { acceptBlockers } from './edit.ts';
import Explanation from './Explanation.tsx';
import Specialists from './Specialists.tsx';
import { usd } from './run-state.tsx';
import { FINDING_KINDS, isPause, pad2, pointsOf, type Cue, type Entity, type FindingKind, type NarrationItem, type RevisionLog, type SceneChange, type StoryboardDoc } from './types.ts';

const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const KIND_LABEL: Record<FindingKind, string> = { factual: 'Factual', misconception: 'Misconception', note: 'Note' };
const AUTHOR_LABEL: Record<string, string> = { plan: 'Planned', creator: 'Edited', rewrite: 'Rewritten', import: 'Imported', review: 'Reviewed', timing: 'Timed' };

/** A changed field as text: narration as it is read, cues one to a line, anything else as it is. */
function shown(field: string, value: unknown): string {
  if (value === null || value === undefined) return '—';
  // Revisions from before narration parts had ids keep plain strings and pauses with a weight.
  if (field === 'narration' && Array.isArray(value)) return (value as (NarrationItem | string)[]).map(n => typeof n === 'string' ? n : isPause(n) ? `[${n.pause}${n.reason ? ` · ${n.reason}` : ''}${n.seconds ? ` · ${n.seconds} s` : ''}]` : n.say).join('\n\n');
  if (['beats', 'type', 'sfx'].includes(field) && Array.isArray(value)) return (value as Cue[]).map(([t, what, a]) => `${t} ${what}${a ? ` → ${a.part}${a.at === 'end' ? ' (end)' : ''}${a.attend ? ` · ${a.attend}` : ''}${a.inferred ? ' · inferred' : ''}` : ''}`).join('\n') || '—';
  if (field === 'entities' && Array.isArray(value)) return (value as Entity[]).map(e => `${e.name} (${e.id}): ${e.means}${e.states?.length ? ` · ${e.states.join(' → ')}` : ''}`).join('\n') || '—';
  if (['assumes', 'establishes'].includes(field) && Array.isArray(value)) return (value as string[]).join('\n') || '—';
  if (field === 'motion' && Array.isArray(value)) return (value as string[]).join('\n') || '—';
  return typeof value === 'string' ? value || '—' : JSON.stringify(value, null, 1);
}

function Change({ c, scene }: { c: SceneChange; scene: string }) {
  return (
    <div className="proposal-field">
      <div className="field-label">{scene} · {c.field}</div>
      <div className="proposal-pair"><pre className="before">{shown(c.field, c.before)}</pre><pre className="after">{shown(c.field, c.after)}</pre></div>
    </div>
  );
}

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
        <h2 className="sec" id="plan-h">Plan</h2>
        <p>The brief this storyboard was planned from, what you found reviewing it, and every change since. Edit or rewrite a scene in Edit scene, beside the player.</p>
      </div>
      {!b && <p className="hint">This storyboard was not planned from a brief. Its scenes can still be edited by hand, and each edit is kept below.</p>}

      {b && (
        <div className="plan-grid">
          <div className="shot">
            <div className="shot-head"><h3>Brief</h3><span className="state">{b.minutes} min · {b.language ?? 'English'}</span></div>
            <p className="plan-topic">{b.topic}</p>
            <dl className="plan-dl">
              <div><dt>Audience</dt><dd>{b.audience.name}</dd></div>
              {!!pointsOf(b.audience.notes).length && <div><dt>About them</dt><dd><ul>{pointsOf(b.audience.notes).map(k => <li key={k}>{k}</li>)}</ul></dd></div>}
              {!!b.audience.knows.length && <div><dt>They know</dt><dd><ul>{b.audience.knows.map(k => <li key={k}>{k}</li>)}</ul></dd></div>}
              {!!b.audience.newTo.length && <div><dt>New to them</dt><dd><ul>{b.audience.newTo.map(k => <li key={k}>{k}</li>)}</ul></dd></div>}
              {!!b.buildsOn?.length && <div><dt>Builds on</dt><dd>{b.buildsOn.join(', ')}</dd></div>}
              <div><dt>Objective</dt><dd>{pointsOf(b.objective).length > 1 ? <ul>{pointsOf(b.objective).map(k => <li key={k}>{k}</li>)}</ul> : b.objective ?? 'Left to the plan: see the lede.'}</dd></div>
              {!!misconceptions.length && <div><dt>Misconceptions</dt><dd><ol>{misconceptions.map(m => <li key={m}>{m}</li>)}</ol></dd></div>}
              {!!b.facts?.length && <div><dt>Facts</dt><dd><ul>{b.facts.map(f => <li key={f.statement}>{f.statement}{f.source && <span className="hint"> · {f.source}</span>}{f.status === 'supplied' && <span className="badge">supplied</span>}</li>)}</ul></dd></div>}
              {!!b.leaveOut?.length && <div><dt>Leave out</dt><dd>{b.leaveOut.join('; ')}</dd></div>}
              <div><dt>Hook</dt><dd>{b.hook?.mode === 'none' ? 'None' : b.hook?.mode === 'supplied' ? b.hook.text : 'If it helps'}</dd></div>
            </dl>
            {doc.lede && <p className="hint">Lede: {doc.lede}</p>}
          </div>

          <div className="plan-side">
            {b.check && (
              <div className="shot">
                <div className="shot-head"><h3>Check question</h3></div>
                <p>{b.check.question}</p>
                {b.check.reasoning && <details><summary className="hint">Expected reasoning</summary><p className="hint">{b.check.reasoning}</p></details>}
                <p className="hint">Watch the sketch: could a viewer of this audience answer it from what the video shows?</p>
              </div>
            )}
            {g && (
              <div className="shot">
                <div className="shot-head"><h3>Written with</h3><span className="state">{when(g.at)}</span></div>
                <p className="hint">Planning prompt v{g.prompt} · guidance <span className="mono">{g.hash}</span> · {g.engine} {g.model}{g.effort ? ` (${g.effort} effort)` : ''}{g.cost ? ` · ≈ ${usd(g.cost)} at API prices` : ''}</p>
                <p className="hint">Evidence cards: {g.cards.join(', ') || 'none'}. Cards live in library/learning/principles; editing one changes the next plan, not this one.</p>
              </div>
            )}
          </div>
        </div>
      )}

      <Explanation doc={doc} onRefresh={onRefresh} onSeek={onSeek} />
      <Specialists doc={doc} onRefresh={onRefresh} onSeek={onSeek} />

      {b && (
        <div className="shot">
          <div className="shot-head"><h3>Findings</h3><span className="state">{findings.filter(f => !f.resolved).length} open of {findings.length}</span></div>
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
                    {f.resolved ? <button className="quiet" onClick={() => change({ reopen: f.id })}>Reopen</button> : <button className="quiet" onClick={() => resolve(f.id)}>Settle</button>}
                    <button className="quiet" onClick={() => { if (confirm('Remove this finding?')) change({ remove: f.id }); }}>Remove</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="finding-new">
            <div className="new-board-row">
              <div className="seg-btns" role="radiogroup" aria-label="Kind of finding">
                {FINDING_KINDS.filter(k => k !== 'misconception' || misconceptions.length).map(k => <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>)}
              </div>
              {kind === 'misconception' && <>
                <select aria-label="Which misconception" value={misconception} onChange={e => setMisconception(Number(e.target.value))}>
                  {misconceptions.map((m, i) => <option key={m} value={i}>{m}</option>)}
                </select>
                <label className="check"><input type="checkbox" checked={addressed} onChange={e => setAddressed(e.target.checked)} /> The plan addresses it</label>
              </>}
              <label className="check"><input type="checkbox" checked={here} onChange={e => setHere(e.target.checked)} /> About scene {pad2(index + 1)}</label>
            </div>
            <textarea rows={2} value={text} onChange={e => setText(e.target.value)} aria-label="The finding"
              placeholder={kind === 'factual' ? 'What is wrong, e.g. 1000 + 3 × 4 is 1012, not 1016.' : kind === 'misconception' ? 'Where and how the plan corrects it, or why it does not.' : 'Anything else worth keeping.'} />
            <div className="actions"><button className="quiet" disabled={!text.trim()} onClick={add}>Add the finding</button><span className="hint">An open factual finding blocks acceptance; each misconception in the brief needs a finding.</span></div>
          </div>
        </div>
      )}

      {b && (
        <div className="shot">
          <div className="shot-head">
            <h3>Acceptance</h3>
            <span className="state">{accepted ? accepted.revision === revision ? `Accepted at revision ${revision}, ${when(accepted.at)}` : `Accepted at revision ${accepted.revision}; the plan has changed since (revision ${revision})` : `Not accepted · revision ${revision}`}</span>
          </div>
          {!!blockers.length && <ul className="blockers">{blockers.map(x => <li key={x}>{x}</li>)}</ul>}
          <div className="actions">
            <button className="go" disabled={!!blockers.length || accepted?.revision === revision} onClick={accept}>{accepted && accepted.revision !== revision ? 'Accept it again' : 'Accept the plan'}</button>
            <span className="hint">Accepting says the explanation is right as it is; Look &amp; style and production can start without it, with a warning.</span>
          </div>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      <div className="shot">
        <div className="shot-head"><h3>Revisions</h3><span className="state">{log ? `${log.revisions.length} kept` : '…'}</span></div>
        {log && !log.revisions.length && <p className="hint">No revisions yet: the first edit keeps the plan as it was, then itself.</p>}
        {log && (
          <ol className="revisions" reversed>
            {[...log.revisions].reverse().map(r => (
              <li key={r.n}>
                <details>
                  <summary>
                    <span className="mono">r{r.n}</span> {AUTHOR_LABEL[r.author] ?? r.author}{r.scenes.length ? ` · ${r.scenes.map(name).join(', ')}` : ''} · {when(r.at)}{r.note ? ` · “${r.note}”` : ''}
                    {r.changes.length ? <span className="hint"> · {r.changes.map(c => c.field).filter((f, i, all) => all.indexOf(f) === i).join(', ')}</span> : null}
                  </summary>
                  {r.guidance && <p className="hint">Guidance {r.guidance.hash} · {r.guidance.engine} / {r.guidance.model}{r.guidance.effort ? ` / ${r.guidance.effort}` : ''}</p>}
                  {r.rewrite && <p className="hint">Rewrite requested at r{r.rewrite.revision}: “{r.rewrite.note}”</p>}
                  {r.plan
                    ? <p className="hint">The plan as {r.author === 'plan' ? 'it was written' : 'it was before the first edit'}: {r.plan.length} scenes, {Math.round(r.plan.reduce((n, s) => n + s.end - s.start, 0))} s.</p>
                    : <div className="proposal">{r.changes.map((c, k) => <Change key={k} c={c} scene={name(c.scene)} />)}</div>}
                </details>
              </li>
            ))}
          </ol>
        )}
      </div>
      {!!doc.mockPlan?.corrections?.length && <div className="shot">
        <div className="shot-head"><h3>Sketch corrections</h3><span className="state">{doc.mockPlan.corrections.length} kept</span></div>
        <p className="hint">Hand fixes are kept here even after a scene is sketched again. A new fix clears acceptance so you can review its effect.</p>
        {[...doc.mockPlan.corrections].reverse().map((c, i) => <details key={`${c.at}-${i}`}>
          <summary>{name(c.scene)} · plan r{c.revision} · {when(c.at)}</summary>
          <Change scene={name(c.scene)} c={{ scene: c.scene, field: 'mock plan', before: c.before, after: c.after }} />
        </details>)}
      </div>}
    </section>
  );
}
