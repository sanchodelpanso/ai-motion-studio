// Objects of a canvas 2D look (canvas-objects.ts): the library's objects for the look it came from, each drawn on its
// own, with the scenes that call it; lifting more out of the scenes picked; and copying the library's into this board.
import { useCallback, useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { boardApi, objectsApi } from './api.ts';
import { callsOf, specimenCode, withObjects, type CanvasObject, type ObjectLibrary, type ObjectProposal, type ObjectReview as Review, type ObjectsStatus } from './canvas-objects.ts';
import { EngineNote, useEngine } from './engine.tsx';
import { ObjectReview } from './ObjectReview.tsx';
import { SKETCH_FONTS } from './sketches/index.ts';
import { compileThumbnail } from './thumbnail.ts';
import { pad2, type Look2D, type StoryboardDoc } from './types.ts';
import { useUIState } from './ui-state.tsx';

/** An object drawn on its own, with its defaults, on a style: a 1600 × 900 frame, or why it does not draw. */
async function drawSpecimen(style: string, name: string): Promise<HTMLCanvasElement | string> {
  await Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined);
  const scene = compileThumbnail(style, specimenCode(name));
  if (!scene) return tr('It does not compile on this look\'s style.');
  const full = document.createElement('canvas');
  full.width = 1600; full.height = 900;
  try { scene.frame(full.getContext('2d')!, 1, 1); return full; } catch (e) { return (e as Error).message; }
}

function Specimen({ style, name }: { style: string; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState('');
  useEffect(() => {
    let alive = true;
    drawSpecimen(style, name).then(drawn => {
      const cv = ref.current, c = cv?.getContext('2d');
      if (!alive || !cv || !c) return;
      if (typeof drawn === 'string') { setFailed(drawn); return; }
      c.clearRect(0, 0, cv.width, cv.height); c.drawImage(drawn, 0, 0, cv.width, cv.height); setFailed('');
    });
    return () => { alive = false; };
  }, [style, name]);
  return <div className="object-specimen">
    <canvas ref={ref} width={480} height={270} aria-label={tr('{name} drawn in the look', { name })} />
    {failed && <p className="hint">{tr('Does not draw on its own')}: {failed}</p>}
  </div>;
}

/**
 * Revising one object from a note: the model sees it drawn and how scenes call it, and proposes a version that every
 * scene calling it still runs with. It shows beside the one now; kept, it goes to the library and this board.
 */
function ObjectReviser({ doc, look, object, onBoard, onReplace, onClose }: { doc: StoryboardDoc; look: Look2D; object: CanvasObject; onBoard: CanvasObject[]; onReplace(doc: StoryboardDoc): void; onClose(): void }) {
  const choice = useEngine({ tools: false });
  const [note, setNote] = useUIState(doc.id, `object-note.${look.id}.${object.name}`, '');
  const [proposal, setProposal] = useState<ObjectProposal | null>(null);
  const [busy, setBusy] = useState(''), [error, setError] = useState('');
  const act = async (what: string, work: () => Promise<void>) => {
    setBusy(what); setError('');
    try { await work(); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  const revise = () => act('revise', async () => {
    const drawn = await drawSpecimen(look.style, object.name);
    let picture: string | undefined;
    if (typeof drawn !== 'string') { const small = document.createElement('canvas'); small.width = 800; small.height = 450; small.getContext('2d')!.drawImage(drawn, 0, 0, 800, 450); picture = small.toDataURL('image/png'); }
    setProposal(await objectsApi.revise(doc.id, { look: look.id, name: object.name, note, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }), ...(picture && { picture }) }));
  });
  const keep = () => act('keep', async () => { onReplace(await objectsApi.keep(doc.id, look.id, proposal!)); setNote(''); setProposal(null); onClose(); });
  const putBack = () => act('put-back', async () => {
    if (!confirm(tr('Put back the version of {name} before this one? Every scene calling it changes.', { name: object.name }))) return;
    onReplace(await objectsApi.putBack(doc.id, look.id, object.name)); onClose();
  });
  const proposed = proposal && withObjects(look.style, onBoard.map(o => o.name === proposal.name ? { ...o, code: proposal.code, params: proposal.params } : o));
  const uses = callsOf(doc, look, object.name);
  return <div className="object-reviser" role="group" aria-label={`${tr('Revise')} ${object.name}`}>
    {proposal && proposed ? <>
      <div className="object-compare">
        <div><p className="field-label">{tr('Now')}</p><Specimen style={look.style} name={object.name} /></div>
        <div><p className="field-label">{tr('Revised')}</p><Specimen style={proposed} name={object.name} /></div>
      </div>
      <p className="hint">{tr('Kept, it changes every scene that calls it')}{uses.length ? `: ${uses.map(i => `SC ${pad2(i + 1)}`).join(', ')}` : ''}. {tr('Each was checked to still run with it.')}</p>
      <div className="actions">
        <button type="button" className="go" disabled={!!busy} onClick={keep}>{busy === 'keep' ? tr('Keeping…') : tr('Keep it')}</button>
        <button type="button" className="quiet" disabled={!!busy} onClick={revise}>{busy === 'revise' ? tr('Revising…') : tr('Try again')}</button>
        <button type="button" className="quiet" disabled={!!busy} onClick={() => setProposal(null)}>{tr('Discard')}</button>
      </div>
    </> : <>
      <textarea rows={3} value={note} onChange={e => setNote(e.target.value)} disabled={!!busy} aria-label={tr('What to change in {name}', { name: object.name })}
        placeholder={tr('e.g. Thicker outline, hatch the grille diagonally, and give it an option for the label colour.')} />
      <EngineNote choice={choice} />
      <div className="actions">
        <button type="button" className="go" disabled={!!busy || !note.trim() || !choice.ready} onClick={revise}>{busy === 'revise' ? tr('Revising…') : tr('Revise')}</button>
        {!!object.earlier?.length && <button type="button" className="quiet" disabled={!!busy} onClick={putBack} title={object.earlier[0].note ? `${tr('Before')}: ${object.earlier[0].note}` : undefined}>{tr('Put back the version before')}</button>}
        <button type="button" className="quiet" disabled={!!busy} onClick={onClose}>{tr('Close')}</button>
      </div>
    </>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}

export function CanvasObjects({ doc, look, onReplace }: { doc: StoryboardDoc; look: Look2D; onReplace(doc: StoryboardDoc): void }) {
  const choice = useEngine({ tools: false });
  const lib = look.library?.look;
  const [library, setLibrary] = useState<ObjectLibrary | null>(null);
  const [status, setStatus] = useState<ObjectsStatus | null>(null);
  /** The candidates of the last analysis, until they are extracted. */
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState('');
  /** The object being revised, one at a time. */
  const [revising, setRevising] = useState('');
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
        if (going.current && !s.job) { loadLibrary(); loadReview(); boardApi.read(doc.id).then(onReplace, () => undefined); }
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
  const start = async (what: 'analyze' | 'extract') => {
    setError('');
    const request = { look: look.id, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };
    try { going.current = true; setStatus({ job: await (what === 'analyze' ? objectsApi.analyze(doc.id, { ...request, scenes: chosen }) : objectsApi.extract(doc.id, request)), last: null }); }
    catch (e) { going.current = false; setError((e as Error).message); }
  };
  const approved = review?.candidates.filter(c => c.status === 'approved') ?? [];
  const analyze = () => {
    if (review?.candidates.length && !confirm(tr('Name the objects again? The {n} candidates being reviewed, and what you decided about them, are replaced.', { n: review.candidates.length }))) return;
    start('analyze');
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

  return <div className="objects-panel">
    {error && <p className="error" role="alert">{error}</p>}
    <section className="objects-section objects-extract">
      <div className="field-label">{tr('Find objects in scenes')}<span>{tr('for the library look {look}', { look: lib })}</span></div>
      <p className="hint">{tr('A model reads the scenes picked and names the things they draw (a hand, a rack, an envelope) and the code that draws each. Nothing is written yet: the studio runs the scenes to see where each one draws, and you approve, discard or adjust each below.')}</p>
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
          : <button type="button" className="go" disabled={!chosen.length || !choice.ready} onClick={analyze}>{tr('Name the objects in {n} scenes', { n: chosen.length })}</button>}
      </div>
      {job && <div className="objects-run" role="status">
        <p className="run-line">{job.phase === 'analyze' ? tr('Reading the scenes for objects…') : job.phase === 'write' ? tr('Writing the approved objects…') : `${tr('Rewriting scenes to call them')} · ${job.done.length + job.failed.length} / ${job.scenes.length}`}</p>
        <ul className="log">{job.log.slice(-8).map((l, i) => <li key={i} className={l.tone ?? ''}>{l.text}</li>)}</ul>
      </div>}
      {!job && last && <p className={last.ok ? 'run-line' : 'run-line error'}>
        {!last.ok ? last.error : last.kind === 'analyze' ? `${tr('Named')} ${last.found.length ? last.found.join(', ') : tr('nothing')}.`
          : `${tr('Wrote')} ${last.found.length ? last.found.join(', ') : tr('nothing new')}; ${last.done.length} ${tr('scenes rewritten')}${last.failed.length ? `, ${last.failed.length} ${tr('kept their code')} (${last.failed.map(f => scn(f.scene)).join(', ')})` : ''}.`}
      </p>}
    </section>

    {review && <section className="objects-section">
      <div className="field-label">{tr('Review')}<span>{review.candidates.length} {tr('candidates')} · {tr('nothing is in the library until you lift the approved ones')}</span></div>
      <ObjectReview doc={doc} look={look} review={review} onReview={setReview} locked={!!job} />
      <div className="actions">
        <button type="button" className="go" disabled={!!job || !approved.length || !choice.ready} onClick={() => start('extract')}>{tr('Lift {n} approved out of the scenes', { n: approved.length })}</button>
        <button type="button" className="quiet" disabled={!!job} onClick={clear}>{tr('Throw away the candidates')}</button>
      </div>
      <p className="hint">{tr('A model writes each approved one as a library object, then rewrites each scene to call them. Each rewrite is checked before it is kept; the code it replaces is kept to put back. The ones not approved stay here.')}</p>
    </section>}

    <section className="objects-section">
      <div className="field-label">{tr('On this storyboard')}<span>{onBoard.length} · {tr('copied from the library into the look\'s style')}</span></div>
      {onBoard.length ? <div className="looks2d-grid">{onBoard.map(o => card(o, <button type="button" className="quiet" disabled={!!job || (!!revising && revising !== o.name)} onClick={() => setRevising(o.name)}>{tr('Revise')}</button>))}</div>
        : <p className="hint">{tr('None yet: lift objects out of scenes, or copy them from the library below.')}</p>}
      {!!onBoard.length && <div className="actions"><button type="button" className="quiet" onClick={() => bringIn([])} title={tr('Copy them from the library again, with any change made there')}>{tr('Update from the library')}</button></div>}
    </section>

    {!!elsewhere.length && <section className="objects-section">
      <div className="field-label">{tr('In the library, not on this storyboard')}<span>{elsewhere.length} · {lib}</span></div>
      <div className="looks2d-grid">{elsewhere.map(o => card(o, <button type="button" className="quiet" onClick={() => bringIn([o.name])}>{tr('Copy to this storyboard')}</button>))}</div>
      <div className="actions"><button type="button" className="quiet" onClick={() => bringIn()}>{tr('Copy all of them')}</button></div>
    </section>}
  </div>;
}
