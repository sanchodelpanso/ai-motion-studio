// Objects of a canvas 2D look (canvas-objects.ts): the library's objects for the look it came from, each drawn on its
// own, with the scenes that call it; lifting more out of the scenes picked; and copying the library's into this board.
import { useCallback, useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { boardApi, objectsApi } from './api.ts';
import { callsOf, specimenCode, type CanvasObject, type ObjectLibrary, type ObjectsStatus } from './canvas-objects.ts';
import { EngineNote, useEngine } from './engine.tsx';
import { SKETCH_FONTS } from './sketches/index.ts';
import { compileThumbnail } from './thumbnail.ts';
import { pad2, type Look2D, type StoryboardDoc } from './types.ts';
import { useUIState } from './ui-state.tsx';

/** One object on its own, with its defaults, on the board look's style. */
function Specimen({ style, name }: { style: string; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState('');
  useEffect(() => {
    let alive = true;
    Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(() => {
      const cv = ref.current, c = cv?.getContext('2d'), scene = compileThumbnail(style, specimenCode(name));
      if (!alive || !cv || !c) return;
      if (!scene) { setFailed(tr('It does not compile on this look\'s style.')); return; }
      const full = document.createElement('canvas');
      full.width = 1600; full.height = 900;
      try { scene.frame(full.getContext('2d')!, 1, 1); c.drawImage(full, 0, 0, cv.width, cv.height); setFailed(''); } catch (e) { setFailed((e as Error).message); }
    });
    return () => { alive = false; };
  }, [style, name]);
  return <div className="object-specimen">
    <canvas ref={ref} width={480} height={270} aria-label={tr('{name} drawn in the look', { name })} />
    {failed && <p className="hint">{tr('Does not draw on its own')}: {failed}</p>}
  </div>;
}

export function CanvasObjects({ doc, look, onReplace }: { doc: StoryboardDoc; look: Look2D; onReplace(doc: StoryboardDoc): void }) {
  const choice = useEngine({ tools: false });
  const lib = look.library?.look;
  const [library, setLibrary] = useState<ObjectLibrary | null>(null);
  const [status, setStatus] = useState<ObjectsStatus | null>(null);
  const [error, setError] = useState('');
  const drawn = doc.scenes.filter(s => look.scenes[s.id]?.code.trim());
  const [picked, setPicked] = useUIState<string[]>(doc.id, `objects.pick.${look.id}`, [], v => Array.isArray(v));
  const chosen = drawn.filter(s => picked.includes(s.id)).map(s => s.id);

  const loadLibrary = useCallback(() => { if (lib) objectsApi.library(doc.id, lib).then(setLibrary, e => setError((e as Error).message)); }, [doc.id, lib]);
  useEffect(() => { loadLibrary(); }, [loadLibrary]);
  // Followed while a run goes; when it ends, the board and the library are read again.
  const job = status?.job, going = useRef(false);
  useEffect(() => {
    let alive = true, timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const s = await objectsApi.status(doc.id);
        if (!alive) return;
        if (going.current && !s.job) { loadLibrary(); boardApi.read(doc.id).then(onReplace, () => undefined); }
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
  const run = async () => {
    setError('');
    try { going.current = true; setStatus({ job: await objectsApi.extract(doc.id, { look: look.id, scenes: chosen, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) }), last: null }); }
    catch (e) { setError((e as Error).message); }
  };
  const bringIn = async (names?: string[]) => {
    setError('');
    try { onReplace(await objectsApi.sync(doc.id, look.id, names)); } catch (e) { setError((e as Error).message); }
  };
  const scn = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
  const last = status?.last;
  const card = (o: CanvasObject, action?: React.ReactNode) => {
    const uses = callsOf(doc, look, o.name);
    return <div key={o.name} className="look2d object-card">
      {here.has(o.name) ? <Specimen style={look.style} name={o.name} /> : <div className="object-specimen"><p className="hint">{tr('Copy it to this storyboard to see it drawn in its look.')}</p></div>}
      <div className="look2d-head"><strong className="mono">{o.name}</strong>{action}</div>
      <p className="hint">{o.means}</p>
      <p className="hint mono">{o.params}</p>
      <p className="hint">{uses.length ? `${tr('Called in')} ${uses.map(i => `SC ${pad2(i + 1)}`).join(', ')}` : tr('Not called in a scene yet')}{o.from.board !== doc.id ? ` · ${tr('from')} ${o.from.board}` : ''}</p>
    </div>;
  };

  return <div className="objects-panel">
    {error && <p className="error" role="alert">{error}</p>}
    <section className="objects-section objects-extract">
      <div className="field-label">{tr('Lift objects out of scenes')}<span>{tr('into the library look {look}', { look: lib })}</span></div>
      <p className="hint">{tr('A model reads the scenes picked, writes the things they draw (a hand, a rack, an envelope) as objects in the library, then rewrites each scene to call them. Each rewrite is checked before it is kept; the code it replaces is kept to put back.')}</p>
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
          : <button type="button" className="go" disabled={!chosen.length || !choice.ready} onClick={run}>{tr('Lift objects out of {n} scenes', { n: chosen.length })}</button>}
      </div>
      {job && <div className="objects-run" role="status">
        <p className="run-line">{job.phase === 'find' ? tr('Reading the scenes for objects…') : `${tr('Rewriting scenes to call them')} · ${job.done.length + job.failed.length} / ${job.scenes.length}`}</p>
        <ul className="log">{job.log.slice(-8).map((l, i) => <li key={i} className={l.tone ?? ''}>{l.text}</li>)}</ul>
      </div>}
      {!job && last && <p className={last.ok ? 'run-line' : 'run-line error'}>
        {last.ok ? `${tr('Found')} ${last.found.length ? last.found.join(', ') : tr('nothing new')}; ${last.done.length} ${tr('scenes rewritten')}${last.failed.length ? `, ${last.failed.length} ${tr('kept their code')} (${last.failed.map(f => scn(f.scene)).join(', ')})` : ''}.` : last.error}
      </p>}
    </section>

    <section className="objects-section">
      <div className="field-label">{tr('On this storyboard')}<span>{onBoard.length} · {tr('copied from the library into the look\'s style')}</span></div>
      {onBoard.length ? <div className="looks2d-grid">{onBoard.map(o => card(o))}</div>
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
