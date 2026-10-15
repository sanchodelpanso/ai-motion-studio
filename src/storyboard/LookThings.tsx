// All of a canvas look's things, each drawn on its own by its helper in the style: no scene needs to draw it to be
// seen. One not good enough is deleted (its helper, and what only it used, leave the style); a thing with no helper is
// written from how the look depicts it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { objectsApi } from './api.ts';
import type { ObjectsDone, ObjectsJob } from './canvas-objects.ts';
import { EngineNote, useEngine } from './engine.tsx';
import { callsHelper } from './look-helpers.ts';
import { demoLength, lookThings, thingDemo, thingSpecimen, type LookThing } from './look-things.ts';
import { SoloPreview } from './ObjectEdit.tsx';
import { pad2, type Look2D, type StoryboardDoc } from './types.ts';

/** Seconds a thing is played for on its own, as `t`: enough for what it animates to show. */
const SPAN = 4;

export function LookThings({ doc, look, locked, onReplace, onWrite }: {
  doc: StoryboardDoc; look: Look2D; locked: boolean; onReplace(doc: StoryboardDoc): void;
  /** Write these things' helpers from their depictions (again: anew, replacing the ones they have). */
  onWrite(things: string[], again: boolean): void;
}) {
  const things = useMemo(() => lookThings(doc, look), [doc, look.style, look.direction]);
  const [open, setOpen] = useState(''), [error, setError] = useState('');
  /** The thing a state is being added to. */
  const [adding, setAdding] = useState('');
  const sc = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
  /** The drawn scenes that call a helper, and the cleared ones that did. */
  const usage = (t: LookThing) => t.helper ? {
    drawn: doc.scenes.filter(s => look.scenes[s.id] && callsHelper(look.scenes[s.id].code, t.helper!)).map(s => s.id),
    cleared: doc.scenes.filter(s => look.cleared?.[s.id] && callsHelper(look.cleared[s.id].code, t.helper!)).map(s => s.id),
  } : { drawn: [], cleared: [] };
  const missing = things.filter(t => !t.helper);
  const remove = async (t: LookThing) => {
    const u = usage(t);
    if (!confirm(tr('Delete how the look draws {name}? Its helper {helper}() and whatever only it used leave the style, and {name} is then missing, to be written again. The style before is kept to put back.', { name: t.name, helper: t.helper! })
      + (u.cleared.length ? `\n\n${tr('Cleared scenes used it')}: ${u.cleared.map(sc).join(', ')}.` : ''))) return;
    setError('');
    try { onReplace(await objectsApi.removeThings(doc.id, look.id, [t.entity])); } catch (e) { setError((e as Error).message); }
  };
  if (!look.direction?.vocabulary?.length) return <div className="workspace-empty"><h2>{tr('No things in this look')}</h2><p>{tr('A look staged anew has a director\'s vocabulary: each thing the video shows and how the look depicts it. This one has none, so its things are whatever its scenes draw.')}</p></div>;
  const shown = things.find(t => t.entity === open);
  return <div className="things-view">
    <div className="things-bar">
      <span className="hint">{things.length} {tr('things')} · {missing.length ? `${missing.length} ${tr('missing')}` : tr('each drawn by a helper of the style')}</span>
      {!!missing.length && <button type="button" className="go" disabled={locked} onClick={() => onWrite(missing.map(t => t.entity), false)}>{tr('Write the {n} missing', { n: missing.length })}</button>}
      {error && <span className="error" role="alert">{error}</span>}
    </div>
    <div className="things-main">
      <div className="things-grid">
        {things.map(t => {
          const u = usage(t);
          return <div key={t.entity} role="button" tabIndex={0} className={`thing-card${t.helper ? '' : ' missing'}${open === t.entity ? ' selected' : ''}`}
            onClick={() => setOpen(open === t.entity ? '' : t.entity)} onKeyDown={e => { if (e.key === 'Enter') setOpen(open === t.entity ? '' : t.entity); }}>
            {t.helper ? <SoloPreview style={look.style} code={thingSpecimen(t.helper)} d={SPAN} name={t.helper} from={SPAN / 2} to={SPAN / 2} still empty={tr('Draws nothing on its own')} />
              : <div className="thing-missing">{tr('Missing')}</div>}
            <strong>{t.name}</strong>
            <span className="hint mono">{t.helper ? `${t.helper}()${t.handsTo ? ` → ◆ ${t.handsTo}` : ''}` : tr('no helper')}</span>
            <span className="hint">{u.drawn.length ? `${tr('Drawn in')} ${u.drawn.map(sc).join(', ')}` : tr('No drawn scene calls it')}{u.cleared.length ? ` · ${u.cleared.length} ${tr('cleared')}` : ''}</span>
          </div>;
        })}
      </div>
      {shown && <aside className="thing-detail">
        <div className="object-editor-head"><strong>{shown.name}</strong><button type="button" className="quiet" onClick={() => setOpen('')}>{tr('Close')}</button></div>
        {shown.helper ? <>
          <SoloPreview key={shown.helper + look.style.length} style={look.style} code={thingDemo(shown.helper, Object.keys(shown.states))} d={demoLength(Object.keys(shown.states))} name={shown.helper}
            from={0} to={demoLength(Object.keys(shown.states))} empty={tr('Draws nothing on its own')} />
          <p className="hint">{tr('Plays its entrance (o.in)')}{Object.keys(shown.states).length > 1 ? `, ${tr('then each change of state (o.from → o.state)')}: ${Object.keys(shown.states).join(' → ')}` : ''}. {tr('A helper written before these options draws it whole throughout.')}</p>
        </> : <div className="thing-missing big">{tr('Missing: no helper draws it')}</div>}
        <p className="hint mono">{shown.helper ? `${shown.helper}(c, x, y, sc = 1, o = {})${shown.handsTo ? ` · ${tr('hands every call to the library object')} ${shown.handsTo}` : ''}` : ''}</p>
        <p>{shown.depiction}</p>
        {!!Object.keys(shown.states).length && <ul className="thing-states">{Object.entries(shown.states).map(([k, v]) => <li key={k}><b>{k}</b> {v}</li>)}</ul>}
        {(() => { const u = usage(shown); return <p className="hint">{u.drawn.length ? `${tr('Drawn in')} ${u.drawn.map(sc).join(', ')}` : tr('No drawn scene calls it')}{u.cleared.length ? ` · ${tr('cleared scenes used it')}: ${u.cleared.map(sc).join(', ')}` : ''}</p>; })()}
        <div className="actions">
          {shown.helper
            ? <>
              <button type="button" className="quiet" disabled={locked} onClick={() => onWrite([shown.entity], true)} title={tr('A model writes its helper anew from how the look depicts it; every drawn scene calling it is checked to still run')}>{tr('Write it again')}</button>
              <button type="button" className="quiet" disabled={locked} onClick={() => setAdding(shown.entity)} title={tr('Show it another way where a scene asks for it, every other scene unchanged')}>{tr('Add a state…')}</button>
              <button type="button" className="quiet danger" disabled={locked} onClick={() => remove(shown)}>{tr('Delete')}</button>
            </>
            : <button type="button" className="go" disabled={locked} onClick={() => onWrite([shown.entity], false)}>{tr('Write it')}</button>}
        </div>
      </aside>}
    </div>
    {adding && <AddStateDialog doc={doc} look={look} thing={adding} onClose={() => setAdding('')} />}
  </div>;
}

/**
 * Show a thing another way in some scenes, without changing it in the others: a new state of it, added to its
 * function as edits (every state it has keeps its code). A scene then shows it by asking for that state.
 */
export function AddStateDialog({ doc, look, thing, means = '', onClose }: { doc: StoryboardDoc; look: Look2D; thing: string; means?: string; onClose(done: boolean): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const choice = useEngine({ tools: false });
  const t = lookThings(doc, look).find(x => x.entity === thing);
  const [name, setName] = useState(''), [text, setText] = useState(means);
  const [job, setJob] = useState<ObjectsJob | null>(null), [last, setLast] = useState<ObjectsDone | null>(null), [error, setError] = useState('');
  useEffect(() => { dialog.current?.showModal(); }, []);
  // Followed while it runs.
  useEffect(() => {
    if (!job) return;
    const timer = setInterval(() => objectsApi.status(doc.id).then(s => { if (s.job) setJob(s.job); else { setJob(null); setLast(s.last); } }, () => undefined), 1500);
    return () => clearInterval(timer);
  }, [!!job]);
  const start = async () => {
    setError('');
    try { setJob(await objectsApi.writeThings(doc.id, { look: look.id, things: [thing], state: { name: name.trim(), means: text.trim() }, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) })); }
    catch (e) { setError((e as Error).message); }
  };
  const taken = !!t && Object.keys(t.states).some(k => k.toLowerCase() === name.trim().toLowerCase());
  return <dialog ref={dialog} className="modal add-state" onClose={() => onClose(!!last?.ok)}>
    <h3>{tr('A new state of {name}', { name: t?.name ?? thing })}</h3>
    <p className="hint">{tr('Shown this way only where a scene asks for it: every state it has keeps its drawing, so every other scene stays as it is. A model adds it to its helper as edits; it is checked to draw, and every drawn scene calling it to still run.')}{t?.handsTo ? ` ${tr('It is drawn by the library object {name}, which gets the state for every video in this look.', { name: t.handsTo })}` : ''}</p>
    {t && !!Object.keys(t.states).length && <p className="hint">{tr('Its states now')}: {Object.keys(t.states).join(' · ')}</p>}
    <label className="vfield"><span className="field-label">{tr('State')}</span>
      <input value={name} onChange={e => setName(e.target.value)} disabled={!!job} placeholder={tr('e.g. being trained')} aria-invalid={taken} /></label>
    {taken && <p className="error">{tr('It has a state by that name already.')}</p>}
    <label className="vfield"><span className="field-label">{tr('How it looks and moves in it')}</span>
      <textarea rows={5} value={text} onChange={e => setText(e.target.value)} disabled={!!job} placeholder={tr('e.g. An open machine fed one by one with text, images and sound; inside, its knobs turn as it is tuned.')} /></label>
    <EngineNote choice={choice} />
    {job && <p className="run-line" role="status">{job.log.at(-1)?.text ?? tr('Starting…')}</p>}
    {!job && last && <p className={last.ok && !last.failed.length ? 'run-line' : 'run-line error'}>{last.ok ? last.failed.length ? last.failed[0].error : tr('Added. Apply the scene\'s comment again: it can now ask for “{name}”.', { name: name.trim() }) : last.error}</p>}
    {error && <p className="error" role="alert">{error}</p>}
    <div className="actions">
      {last?.ok && !last.failed.length ? <button type="button" className="go" onClick={() => dialog.current?.close()}>{tr('Done')}</button> : <>
        <button type="button" className="go" disabled={!!job || !name.trim() || !text.trim() || taken || !choice.ready || !t?.helper} onClick={start}>{job ? tr('Adding…') : tr('Add the state')}</button>
        <button type="button" className="quiet" onClick={() => dialog.current?.close()}>{job ? tr('Close (it carries on)') : tr('Cancel')}</button>
      </>}
    </div>
  </dialog>;
}
