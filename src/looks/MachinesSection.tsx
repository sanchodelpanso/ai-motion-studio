// The machine library on the Looks page (docs/machine-plan.md, M-08): machines that explain an idea by being a
// working object, made from a line saying the idea. A run writes the model of what happens and three machines to
// choose from; the creator picks one, and the run builds it, checked by the audit and by eye, then draws it in a few
// looks. A built machine is changed by a note, as its next version.
import { useCallback, useEffect, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { boardApi, type StoryboardSummary } from '../storyboard/api.ts';
import type { EngineChoice } from '../storyboard/engine.tsx';
import { MAX_NOTE, MAX_REQUEST, machineApi, shownVersion, type MachineRun, type MachineSummary } from '../machine/run.ts';
import type { Machine } from '../machine/types.ts';

const ENDED = new Set(['choosing', 'done', 'failed', 'stopped']);
const PHASE: Record<string, string> = {
  starting: 'Starting', truth: 'Writing what happens in it', invent: 'Proposing machines', choosing: 'Waiting for you to pick one', parts: 'Building its parts',
  audit: 'Checking it', look: 'Looking at it', skins: 'Drawing it in a few looks', done: 'Done', failed: 'Failed', stopped: 'Stopped',
};
const usd = (n: number) => `$${n.toFixed(2)}`;
const picture = (p: string, at: number) => `/${p}?t=${at}`;

function RunStatus({ run, onStop }: { run: MachineRun; onStop: () => void }) {
  const going = !ENDED.has(run.phase);
  return <div className={`looks-status${going ? ' building' : ''}`} role="status">
    <strong>{tr(PHASE[run.phase] ?? run.phase)}</strong>
    <span className="hint">{run.stage === 'invent' ? tr('Proposing') : tr('Building')} · {usd(run.cost)} {tr('of')} {usd(run.cap)} · {run.rounds.length} {tr('calls')}</span>
    {run.left && <span className="hint">{Object.keys(run.left).length ? Object.entries(run.left).map(([k, n]) => `${n} ${k}`).join(', ') : tr('passes every check')}</span>}
    {run.error && <span className="error">{run.error}</span>}
    {going && <button type="button" className="quiet" onClick={onStop}>{tr('Stop')}</button>}
    {!!run.tail.length && <details className="machine-log"><summary>{tr('Log')}</summary><pre>{run.tail.slice(-12).join('\n')}</pre></details>}
  </div>;
}

function MachineDetail({ id, choice, onClose, onChanged }: { id: string; choice: EngineChoice; onClose: () => void; onChanged: () => void }) {
  const [state, setState] = useState<{ machine: Machine; run: MachineRun | null } | null>(null);
  const [note, setNote] = useState(''), [error, setError] = useState('');
  const load = useCallback(() => machineApi.get(id).then(setState, e => setError((e as Error).message)), [id]);
  useEffect(() => { load(); }, [load]);
  const going = !!state?.run && !ENDED.has(state.run.phase);
  useEffect(() => { if (!going) return; const t = setInterval(load, 2500); return () => clearInterval(t); }, [going, load]);
  const act = (f: () => Promise<unknown>) => { setError(''); f().then(() => { load(); onChanged(); }, e => setError((e as Error).message)); };
  const engine = { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };
  if (!state) return <p className="hint">{error || tr('Loading…')}</p>;
  const { machine, run } = state, v = shownVersion(machine), built = !!v?.parts.length, at = run?.finished ?? v?.at ?? 0;
  const draft = machine.versions[machine.versions.length - 1];
  return <div className="machine-detail">
    <div className="looks-head">
      <button type="button" className="quiet looks-back" onClick={onClose}>← {tr('All machines')}</button>
      <h3>{machine.name}</h3>
      <span className="hint">{machine.versions.length} {tr('version')}{machine.versions.length === 1 ? '' : 's'}{machine.current ? ` · ${machine.current} ${tr('current')}` : ''}</span>
    </div>
    {v?.request && <p className="machine-request">{v.request}</p>}
    {run && <RunStatus run={run} onStop={() => act(() => machineApi.stop(id))} />}
    {error && <p className="error" role="alert">{error}</p>}
    {!draft.parts.length && !!draft.proposals?.length && <section className="machine-proposals" aria-label={tr('Machines to choose from')}>
      <div className="field-label">{tr('Pick the machine to build')}<span>{tr('Each is a real object whose working maps onto the idea.')}</span></div>
      {!!draft.problems?.length && <div className="looks-status" role="status">
        <span className="error">{tr('Its model fails its tests:')} {draft.problems.slice(0, 3).join(' · ')}</span>
        <button type="button" className="quiet" disabled={going || !choice.ready} onClick={() => act(() => machineApi.truth(id, engine))}>{tr('Write its model again')}</button>
      </div>}
      <div className="machine-cards">{draft.proposals.map(p => <article key={p.id} className={`machine-card${draft.picked === p.id ? ' picked' : ''}`}>
        <h4>{p.name}</h4>
        <p>{p.silhouette}</p>
        <ul>{p.maps.map((m, i) => <li key={i}><b>{m.concept}</b> → {m.part}: {m.how}</li>)}</ul>
        <button type="button" className="go" disabled={going || !choice.ready || !!draft.problems?.length} onClick={() => act(() => machineApi.pick(id, { proposal: p.id, ...engine }))}>{tr('Build this')}</button>
      </article>)}</div>
    </section>}
    {built && v && <>
      {v.sheets?.skins && <figure className="machine-sheet"><img src={picture(v.sheets.skins, at)} alt={tr('The machine in a few looks')} /><figcaption>{tr('In a few looks')}</figcaption></figure>}
      {v.sheets?.review && <figure className="machine-sheet"><img src={picture(v.sheets.review, at)} alt={tr('The machine from several cameras')} /><figcaption>{tr('Drawn plainly, from several cameras')}</figcaption></figure>}
      <section className="machine-audit" aria-label={tr('The audit')}>
        <div className="field-label">{tr('The audit')}<span>{v.audit ? `${v.audit.parts} ${tr('parts')} · ${v.audit.views} ${tr('cameras')} · ${v.audit.moments.length} ${tr('moments')}` : ''}</span></div>
        {v.audit?.ok ? <p className="hint">{tr('It passes every check.')}</p> : <ul>{(v.audit?.findings ?? []).slice(0, 12).map((f, i) => <li key={i}><b>{f.check}</b> {f.parts?.join(', ')}: {f.detail}</li>)}</ul>}
      </section>
      <details className="machine-parts"><summary>{v.parts.length} {tr('parts')}</summary>
        <table><thead><tr><th>{tr('Part')}</th><th>{tr('Group')}</th><th>{tr('Tone')}</th><th>{tr('Stands on')}</th><th>{tr('Stands for')}</th></tr></thead>
          <tbody>{v.parts.map(p => <tr key={p.id}><td>{p.id}{p.repeat ? ' ×' : ''}{p.pieces?.length ? ` (+${p.pieces.length})` : ''}</td><td>{p.group}</td><td>{p.tone}</td><td>{p.on}</td><td>{p.means}</td></tr>)}</tbody></table>
      </details>
      <form className="machine-revise" onSubmit={e => { e.preventDefault(); if (note.trim()) act(() => machineApi.revise(id, { note, ...engine }).then(() => setNote(''))); }}>
        <textarea rows={2} value={note} maxLength={MAX_NOTE} onChange={e => setNote(e.target.value)} aria-label={tr('What to change')} placeholder={tr('What to change, e.g. Make the gate a turnstile; lift the experts off the bed.')} />
        <button className="go" disabled={going || !note.trim() || !choice.ready}>{tr('Make the next version')}</button>
      </form>
    </>}
    {!going && <button type="button" className="quiet machine-delete" onClick={() => { if (confirm(tr('Delete this machine and its pictures?'))) act(() => machineApi.remove(id).then(onClose)); }}>{tr('Delete machine')}</button>}
  </div>;
}

export default function MachinesSection({ choice }: { choice: EngineChoice }) {
  const [machines, setMachines] = useState<MachineSummary[] | null>(null), [open, setOpen] = useState('');
  const [request, setRequest] = useState(''), [board, setBoard] = useState(''), [scenes, setScenes] = useState('');
  const [boards, setBoards] = useState<StoryboardSummary[]>([]), [error, setError] = useState('');
  const load = useCallback(() => machineApi.list().then(setMachines, e => setError((e as Error).message)), []);
  useEffect(() => { load(); boardApi.list().then(setBoards, () => undefined); }, [load]);
  const create = () => {
    setError('');
    machineApi.create({ request, ...(board && { board }), ...(scenes.trim() && { scenes: scenes.split(/[\s,]+/).filter(Boolean) }), engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) })
      .then(made => { setRequest(''); load(); setOpen(made.machine.id); }, e => setError((e as Error).message));
  };
  return <section className="machines" aria-labelledby="machines-h">
    <div className="looks-intro">
      <h2 id="machines-h">{tr('Machines')}</h2>
      <p>{tr('An idea explained by a working object: a machine whose parts map onto it, driven by a model of what happens, so its numbers agree from scene to scene. It belongs to no look; any scene graph look draws it, and the camera can turn about it.')}</p>
    </div>
    {open ? <MachineDetail id={open} choice={choice} onClose={() => setOpen('')} onChanged={load} /> : <>
      <form className="machine-new" onSubmit={e => { e.preventDefault(); if (request.trim()) create(); }}>
        <textarea rows={2} value={request} maxLength={MAX_REQUEST} onChange={e => setRequest(e.target.value)} aria-label={tr('The idea the machine explains')}
          placeholder={tr('The idea, in a line: e.g. Mixture of Experts: a gate switches on only a few expert blocks of weights for each token.')} />
        <div className="machine-for">
          <select value={board} onChange={e => setBoard(e.target.value)} aria-label={tr('For a storyboard')}>
            <option value="">{tr('For no storyboard')}</option>
            {boards.map(b => <option key={b.name} value={b.name}>{b.title}</option>)}
          </select>
          {board && <input value={scenes} onChange={e => setScenes(e.target.value)} aria-label={tr('Its scenes')} placeholder={tr('Scene ids, e.g. moe, eighteen-tiles')} />}
          <button className="go" disabled={!request.trim() || !choice.ready}>{tr('Propose machines')}</button>
        </div>
        <p className="hint">{tr('A run writes what happens in it and proposes three machines; you pick one, and it is built and checked.')}</p>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="looks-gallery">
        {machines?.map(m => <button key={m.id} type="button" className="looks-item" onClick={() => setOpen(m.id)}>
          {m.sheet ? <img className="machine-thumb" src={picture(m.sheet, m.at)} alt="" /> : <span className="machine-thumb empty">{m.built ? '' : tr('Not built yet')}</span>}
          <span className="looks-name">{m.name}</span>
          <span className="hint">{m.run && !ENDED.has(m.run.phase) ? tr(PHASE[m.run.phase] ?? m.run.phase) : m.run?.phase === 'choosing' ? tr('Pick a machine') : `${m.versions} ${tr('version')}${m.versions === 1 ? '' : 's'}`}</span>
        </button>)}
      </div>
      {machines && !machines.length && <p className="hint">{tr('No machines yet.')}</p>}
    </>}
  </section>;
}
