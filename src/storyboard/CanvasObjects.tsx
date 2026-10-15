// Objects of a canvas 2D look (canvas-objects.ts): the library's objects for the look it came from, each drawn on its
// own, with the scenes that call it; lifting more out of the scenes picked; and copying the library's into this board.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { boardApi, objectsApi } from './api.ts';
import { callsOf, objectsIn, type CanvasObject, type ObjectLibrary, type ObjectReview as Review, type ObjectsStatus } from './canvas-objects.ts';
import { EngineNote, useEngine } from './engine.tsx';
import { SidePanel } from './Navigation.tsx';
import { ObjectReviser, Specimen } from './ObjectEdit.tsx';
import { ObjectReview } from './ObjectReview.tsx';
import { LookThings } from './LookThings.tsx';
import { pad2, type Look2D, type StoryboardDoc } from './types.ts';
import { useUIState } from './ui-state.tsx';

export function CanvasObjects({ doc, look, onReplace, picker }: { doc: StoryboardDoc; look: Look2D; onReplace(doc: StoryboardDoc): void; /** The look picker, shown in the toolbar. */ picker?: React.ReactNode }) {
  const choice = useEngine({ tools: false });
  const lib = look.library?.look;
  const [library, setLibrary] = useState<ObjectLibrary | null>(null);
  const [status, setStatus] = useState<ObjectsStatus | null>(null);
  /** The candidates of the last analysis, until they are extracted. */
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState('');
  /** The object being revised, one at a time. */
  const [revising, setRevising] = useState('');
  /** What the screen shows: the scenes as a player, with their objects; or all the look's things, each on its own. */
  const [view, setView] = useUIState<'scenes' | 'things'>(doc.id, `objects.view.${look.id}`, 'scenes', v => v === 'scenes' || v === 'things');
  /** The side panel open beside the review. */
  const [panel, setPanel] = useState<'' | 'find' | 'library'>('');
  // The screen fills the viewport from where it starts down, so nothing but the list scrolls.
  const fit = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = fit.current;
    if (!el) return;
    const size = () => el.style.setProperty('--fit-h', `${Math.max(480, innerHeight - (el.getBoundingClientRect().top + scrollY) - 12)}px`);
    size();
    addEventListener('resize', size);
    return () => removeEventListener('resize', size);
  });
  const drawn = doc.scenes.filter(s => look.scenes[s.id]?.code.trim());
  const [picked, setPicked] = useUIState<string[]>(doc.id, `objects.pick.${look.id}`, [], v => Array.isArray(v));
  const chosen = drawn.filter(s => picked.includes(s.id)).map(s => s.id);

  const loadLibrary = useCallback(() => { if (lib) objectsApi.library(doc.id, lib).then(setLibrary, e => setError((e as Error).message)); }, [doc.id, lib]);
  const loadReview = useCallback(() => { objectsApi.review(doc.id, look.id).then(setReview, e => setError((e as Error).message)); }, [doc.id, look.id]);
  useEffect(() => { loadLibrary(); }, [loadLibrary]);
  useEffect(() => { setReview(null); loadReview(); }, [loadReview]);
  // Followed while a run goes; when it ends, the board and the library are read again.
  const job = status?.job, going = useRef(false);
  useEffect(() => {
    let alive = true, timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const s = await objectsApi.status(doc.id);
        if (!alive) return;
        if (going.current && !s.job) { loadLibrary(); loadReview(); boardApi.read(doc.id).then(onReplace, () => undefined); if (s.last?.ok && s.last.kind === 'analyze') setPanel(p => p === 'find' ? '' : p); }
        going.current = !!s.job;
        setStatus(s);
        timer = setTimeout(tick, s.job ? 1500 : 6000);
      } catch { timer = setTimeout(tick, 6000); }
    };
    tick();
    return () => { alive = false; clearTimeout(timer); };
  }, [doc.id, look.id]);

  if (!lib) return <div className="workspace-empty"><h2>{tr('No library look')}</h2><p>{tr('Objects are kept in the look library under the library look this one was drawn from. This look was not drawn from one, so its objects stay in its scenes.')}</p></div>;

  const objects = library?.objects ?? [], here = new Set(look.objects ?? []);
  const onBoard = objects.filter(o => here.has(o.name)), elsewhere = objects.filter(o => !here.has(o.name));
  const start = async (what: 'analyze' | 'style' | 'extract') => {
    setError('');
    const request = { look: look.id, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };
    try { going.current = true; setStatus({ job: await (what === 'extract' ? objectsApi.extract(doc.id, request) : objectsApi.analyze(doc.id, { ...request, scenes: what === 'style' ? [] : chosen, ...(what === 'style' && { from: 'style' as const }) })), last: null }); }
    catch (e) { going.current = false; setError((e as Error).message); }
  };
  /** Whether a scene calls one of the look's library objects: then the review shows it, with no candidates too. */
  const calling = objectsIn(look.style).some(o => drawn.some(s => new RegExp(`(^|[^\\w.$])${o.name}\\s*\\(`).test(look.scenes[s.id].code)));
  const writeThings = async (things: string[], again: boolean) => {
    if (again && !confirm(tr('Write {n} anew? A model writes each from how the look depicts it, replacing the helper it has. The style before is kept to put back.', { n: things.length }))) return;
    setError('');
    try { going.current = true; setStatus({ job: await objectsApi.writeThings(doc.id, { look: look.id, things, again, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) }), last: null }); }
    catch (e) { going.current = false; setError((e as Error).message); }
  };
  const approved = review?.candidates.filter(c => c.status === 'approved') ?? [];
  const analyze = (from: 'analyze' | 'style' = 'analyze') => {
    if (review?.candidates.length && !confirm(tr('Name the objects again? The {n} candidates being reviewed, and what you decided about them, are replaced.', { n: review.candidates.length }))) return;
    start(from);
  };
  const clear = async () => {
    if (!confirm(tr('Throw away the candidates being reviewed? Nothing has been written to the library.'))) return;
    try { await objectsApi.clearReview(doc.id, look.id); setReview(null); } catch (e) { setError((e as Error).message); }
  };
  const bringIn = async (names?: string[]) => {
    setError('');
    try { onReplace(await objectsApi.sync(doc.id, look.id, names)); } catch (e) { setError((e as Error).message); }
  };
  const scn = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
  const last = status?.last;
  const card = (o: CanvasObject, action?: React.ReactNode) => {
    const uses = callsOf(doc, look, o.name);
    if (revising === o.name && here.has(o.name)) return <div key={o.name} className="look2d object-card revising">
      <div className="look2d-head"><strong className="mono">{o.name}</strong></div>
      <ObjectReviser doc={doc} look={look} object={o} onBoard={onBoard} onReplace={d => { onReplace(d); loadLibrary(); }} onClose={() => setRevising('')} />
    </div>;
    return <div key={o.name} className="look2d object-card">
      {here.has(o.name) ? <Specimen style={look.style} name={o.name} /> : <div className="object-specimen"><p className="hint">{tr('Copy it to this storyboard to see it drawn in its look.')}</p></div>}
      <div className="look2d-head"><strong className="mono">{o.name}</strong>{action}</div>
      <p className="hint">{o.means}</p>
      <p className="hint mono">{o.params}</p>
      {o.note && <p className="hint">{tr('Last revised')}: “{o.note}”</p>}
      <p className="hint">{uses.length ? `${tr('Called in')} ${uses.map(i => `SC ${pad2(i + 1)}`).join(', ')}` : tr('Not called in a scene yet')}{o.from.board !== doc.id ? ` · ${tr('from')} ${o.from.board}` : ''}</p>
    </div>;
  };

  const running = job && <p className="run-line objects-running" role="status">
    {job.kind === 'helpers' ? `${tr('Writing the look\'s things')} · ${job.done.length + job.failed.length} / ${job.scenes.length}` : job.phase === 'analyze' ? tr('Reading the scenes for objects…') : job.phase === 'write' ? tr('Writing the approved objects…') : `${tr('Rewriting scenes to call them')} · ${job.done.length + job.failed.length} / ${job.scenes.length}`}
    {job.log.at(-1) && <span className="hint"> · {job.log.at(-1)!.text}</span>}
  </p>;
  const outcome = !job && last && <p className={last.ok ? 'run-line' : 'run-line error'}>
    {!last.ok ? last.error : last.kind === 'helpers' ? `${tr('Wrote')} ${last.found.length ? last.found.map(n => `${n}()`).join(', ') : tr('nothing')}${last.failed.length ? `; ${last.failed.length} ${tr('could not be written')}` : ''}.` : last.kind === 'analyze' ? `${tr('Named')} ${last.found.length ? last.found.join(', ') : tr('nothing')}.`
      : `${tr('Wrote')} ${last.found.length ? last.found.join(', ') : tr('nothing new')}; ${last.done.length} ${tr('scenes rewritten')}${last.failed.length ? `, ${last.failed.length} ${tr('kept their code')} (${last.failed.map(f => scn(f.scene)).join(', ')})` : ''}.`}
  </p>;
  const toggle = (which: 'find' | 'library') => setPanel(panel === which ? '' : which);

  // The review fills the screen: it is where objects are explored. Finding them and the library open beside it.
  return <div className="objects-fit" ref={fit}>
    <div className="objects-toolbar">
      {picker}
      <span className="review-tabs" role="tablist" aria-label={tr('View')}>
        <button type="button" role="tab" aria-selected={view === 'scenes'} className={view === 'scenes' ? 'on' : ''} onClick={() => setView('scenes')}>{tr('Scenes')}</button>
        <button type="button" role="tab" aria-selected={view === 'things'} className={view === 'things' ? 'on' : ''} onClick={() => setView('things')}>{tr('All objects')}</button>
      </span>
      <button type="button" className={panel === 'find' ? 'quiet on' : 'quiet'} aria-expanded={panel === 'find'} aria-controls="objects-find-panel" onClick={() => toggle('find')}>{tr('Find objects…')}</button>
      <button type="button" className={panel === 'library' ? 'quiet on' : 'quiet'} aria-expanded={panel === 'library'} aria-controls="objects-library-panel" onClick={() => toggle('library')}>{tr('Library')} · {objects.length}</button>
      <span className="objects-toolbar-status">{running || outcome}</span>
      {job && <button type="button" className="go stop" onClick={() => objectsApi.cancel(doc.id).catch(e => setError((e as Error).message))}>{tr('Stop')}</button>}
      {review && !job && view === 'scenes' && <>
        <button type="button" className="quiet" onClick={clear} title={tr('Nothing has been written to the library')}>{tr('Throw away the candidates')}</button>
        <button type="button" className="go" disabled={!approved.length || !choice.ready} onClick={() => start('extract')}
          title={tr('A model writes each approved one as a library object, then rewrites each scene to call them. Each rewrite is checked before it is kept; the code it replaces is kept to put back. The ones not approved stay here.')}>{tr('Lift {n} approved out of the scenes', { n: approved.length })}</button>
      </>}
    </div>
    {error && <p className="error" role="alert">{error}</p>}

    {view === 'things' ? <LookThings doc={doc} look={look} locked={!!job} onReplace={onReplace} onWrite={writeThings} />
      : review || calling
      ? <ObjectReview doc={doc} look={look} review={review ?? { board: doc.id, look: look.id, run: '', at: 0, scenes: [], sceneAt: {}, candidates: [] }} onReview={setReview} locked={!!job}
        library={objects} onReplace={onReplace} onLibrary={loadLibrary} />
      : <div className="workspace-empty objects-empty">
        <h2>{tr('No objects to review')}</h2>
        <p>{tr('A model reads the scenes picked and names the things they draw (a hand, a rack, an envelope) and the code that draws each. Nothing is written yet: the studio runs the scenes to see where each one draws, and you approve, discard or adjust each below.')}</p>
        {panel !== 'find' && <button type="button" className="go" onClick={() => setPanel('find')}>{tr('Find objects…')}</button>}
      </div>}

    <SidePanel id="objects-find-panel" kicker={tr('Objects')} title={tr('Find objects in scenes')} open={panel === 'find'} onClose={() => setPanel('')} closeLabel={tr('Close')}>
      <p className="hint">{tr('A model reads the scenes picked and names the things they draw (a hand, a rack, an envelope) and the code that draws each. Nothing is written yet: the studio runs the scenes to see where each one draws, and you approve, discard or adjust each below.')} {tr('for the library look {look}', { look: lib })}.</p>
      <div className="objects-scenes" role="group" aria-label={tr('Scenes to read')}>
        <label className="check"><input type="checkbox" checked={chosen.length === drawn.length && drawn.length > 0} disabled={!!job}
          onChange={e => setPicked(e.target.checked ? drawn.map(s => s.id) : [])} />{tr('All drawn scenes')} ({drawn.length})</label>
        {drawn.map(s => <label key={s.id} className="check" title={s.title}><input type="checkbox" checked={picked.includes(s.id)} disabled={!!job}
          onChange={e => setPicked(e.target.checked ? [...picked, s.id] : picked.filter(x => x !== s.id))} />{scn(s.id)}</label>)}
      </div>
      <EngineNote choice={choice} />
      <div className="actions">
        {job
          ? <button type="button" className="go stop" onClick={() => objectsApi.cancel(doc.id).catch(e => setError((e as Error).message))}>{tr('Stop')}</button>
          : <button type="button" className="go" disabled={!chosen.length || !choice.ready} onClick={() => analyze()}>{tr('Name the objects in {n} scenes', { n: chosen.length })}</button>}
      </div>
      <div className="field-label">{tr('Or from the style')}</div>
      <p className="hint">{tr('The style has helpers written for this video (an engine, a token, a model card) that scenes call. A model reads them all at once and names those that draw a thing. Lifted, each helper hands its calls to its library object: no scene is rewritten, and every scene calling it is checked to still run.')}</p>
      <div className="actions">
        <button type="button" className="go" disabled={!!job || !choice.ready} onClick={() => analyze('style')}>{tr('Name the objects in the style')}</button>
      </div>
      {job && <ul className="log">{job.log.slice(-12).map((l, i) => <li key={i} className={l.tone ?? ''}>{l.text}</li>)}</ul>}
      {outcome}
    </SidePanel>

    <SidePanel id="objects-library-panel" kicker={`${tr('Library')} · ${lib}`} title={tr('Objects')} open={panel === 'library'} onClose={() => setPanel('')} closeLabel={tr('Close')}>
      <section className="objects-section">
        <div className="field-label">{tr('On this storyboard')}<span>{onBoard.length} · {tr('copied from the library into the look\'s style')}</span></div>
        {onBoard.length ? <div className="objects-cards">{onBoard.map(o => card(o, <button type="button" className="quiet" disabled={!!job || (!!revising && revising !== o.name)} onClick={() => setRevising(o.name)}>{tr('Revise')}</button>))}</div>
          : <p className="hint">{tr('None yet: lift objects out of scenes, or copy them from the library below.')}</p>}
        {!!onBoard.length && <div className="actions"><button type="button" className="quiet" onClick={() => bringIn([])} title={tr('Copy them from the library again, with any change made there')}>{tr('Update from the library')}</button></div>}
      </section>
      {!!elsewhere.length && <section className="objects-section">
        <div className="field-label">{tr('In the library, not on this storyboard')}<span>{elsewhere.length}</span></div>
        <div className="objects-cards">{elsewhere.map(o => card(o, <button type="button" className="quiet" onClick={() => bringIn([o.name])}>{tr('Copy to this storyboard')}</button>))}</div>
        <div className="actions"><button type="button" className="quiet" onClick={() => bringIn()}>{tr('Copy all of them')}</button></div>
      </section>}
    </SidePanel>
  </div>;
}
