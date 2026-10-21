// A look's showcase in 3D: the version's applications built in Blender from source, guided by their 2D drawings,
// as a still of each and short loops of a few. Built once per version; what is asked of it after (a layer of the
// look restyled, notes on applications) makes the next version, its 2D drawing kept, so versions compare.
import { lang, tr } from '../i18n/index.ts';
import { andSpend } from '../agents/spend.ts';
import { useEffect, useMemo, useState } from 'react';
import { MAX_SEQUENCE_FRAMES, shotApi, type ShotJob } from '../storyboard/api.ts';
import { EngineNote, useEngine } from '../storyboard/engine.tsx';
import { RunLog, took, usd, useShotRun } from '../storyboard/run-state.tsx';
import { blockingFrames } from '../storyboard/sketches/index.ts';
import { RESTYLE_LABEL, type RestyleLayer, type StoryboardDoc } from '../storyboard/types.ts';
import { MAX_LOOPS, libraryApi, showcaseBoard, type LibraryLook, type LookApplication, type LookVersion } from './library.ts';

/** The applications with the most happening: the ones a loop shows best. */
const busiest = (v: LookVersion) => [...v.applications].sort((a, b) => b.beats.length - a.beats.length).slice(0, MAX_LOOPS).map(a => a.id);

export default function Showcase3D({ look, v, doc, busy2d, onChanged, onVersion, onRun }: {
  look: LibraryLook; v: LookVersion; doc: StoryboardDoc; busy2d: boolean;
  /** Reload the look: a run saved something. */
  onChanged(): void;
  /** Show this version: the one a run is making. */
  onVersion(id: string): void;
  /** Told of the run Blender is on, whichever look (or storyboard) it is building, and when it ends. */
  onRun?(job: ShotJob | null): void;
}) {
  const choice = useEngine({ tools: true });
  const run = useShotRun(onChanged);
  const mine = !!run.job && run.job.board === showcaseBoard(look.id);
  const blocked = !!run.job && !mine;
  const built = v.blender;
  const [loops, setLoops] = useState<string[]>(() => built ? Object.keys(built.loops) : busiest(v));
  const [layer, setLayer] = useState<RestyleLayer | null>(null);
  const [ask, setAsk] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  /** The applications the run is building: all of them unless it was asked for some. */
  const inRun = (id: string) => mine && (!run.job!.shots?.length || run.job!.shots.includes(id));
  /** Applications a build was cut off part way through, to finish. */
  const cut = mine ? [] : v.applications.filter(a => v.cut?.includes(a.id));
  /** Applications as a status line names them: all of them, or each by its title. */
  const named = (apps: LookApplication[]) => apps.length === v.applications.length ? 'every application' : apps.map(a => `“${a.title}”`).join(', ');
  useEffect(() => { onRun?.(run.job); }, [run.job?.id]);
  useEffect(() => { setLoops(v.blender ? Object.keys(v.blender.loops) : busiest(v)); setNotes({}); setAsk(''); setLayer(null); }, [v.id]);

  const noted = Object.values(notes).filter(n => n.trim()).length;
  const next = useMemo(() => `v${look.versions.reduce((n, x) => Math.max(n, Number(x.id.slice(1))), 0) + 1}`, [look]);

  /** Each application's 2D drawing at its beats, in the look: what its 3D version is built to. */
  const blocking = (only?: string[]) => Object.fromEntries(v.sketch ? doc.scenes.flatMap((s, i) => {
    if (!v.sketch!.scenes[s.id] || (only && !only.includes(s.id))) return [];
    const d = s.end - s.start;
    const at = (s.beats?.length ? s.beats.map(([t]) => Math.min(0.97, (t + 0.6) / d)) : [0.25, 0.6, 0.9]).slice(0, MAX_SEQUENCE_FRAMES);
    return [[s.id, { at, frames: blockingFrames(doc, i, at, 768, 'image/jpeg', false) }]];
  }) : []);

  const start = async (o: { layer?: RestyleLayer; ask?: string; notes?: Record<string, string>; renderOnly?: boolean; rebuild?: boolean; only?: string[] } = {}) => {
    run.setError('');
    try {
      const job = await libraryApi.build3d(look.id, {
        engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }),
        version: v.id, blocking: o.renderOnly ? {} : blocking(o.only), loops, ...o,
      });
      run.begin(job);
      if (job.version !== v.id) onVersion(job.version);
      onChanged();
    } catch (e) { run.setError((e as Error).message); }
  };
  const toggleLoop = (id: string, on: boolean) => setLoops(l => on ? [...l, id].slice(-MAX_LOOPS) : l.filter(x => x !== id));

  return (
    <section className="looks-3d" aria-labelledby={`looks-3d-${v.id}`}>
      <div className="looks-showcase-head">
        <h2 className="sec" id={`looks-3d-${v.id}`}>3D</h2>
        <span className="hint">{built
          ? built.ok ? `Built ${new Date(built.at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${built.model}${built.seconds ? ` · ${took(built.seconds)}` : ''}${andSpend(built.cost)}${built.layer ? ` · restyled ${RESTYLE_LABEL[built.layer].toLowerCase()}` : ''}` : `The build stopped: ${built.error ?? 'no reason given'}`
          : tr('The applications built in Blender, guided by their 2D drawings: a still of each, and loops of a few.')}</span>
      </div>
      {mine && <p className="looks-status building" role="status">{tr('Building')} {named(v.applications.filter(a => inRun(a.id)))} {tr('in 3D ·')} {took(run.elapsed)}{tr('. What it is doing shows under the applications.')}</p>}
      {blocked && <p className="looks-status" role="status">{tr('Blender is busy with')} {run.job!.name}{tr('. This look can be built in 3D once that run ends.')}</p>}
      {cut.length > 0 && (
        <div className="looks-status cut" role="status">
          <p>{tr('The last build was cut off part way through')} {named(cut)}{tr('. What it wrote is kept, and finishing carries on from there.')}</p>
          <button className="go" disabled={!choice.ready || blocked || busy2d} onClick={() => start({ only: cut.map(a => a.id) })}>{tr('Finish')} {cut.length === 1 ? tr('it') : tr('them')} {tr('in 3D')}</button>
        </div>
      )}

      <div className="looks-grid">
        {v.applications.map(a => {
          const still = built?.stills[a.id], loop = built?.loops[a.id];
          return (
            <figure key={a.id} className={`look-app${cut.includes(a) ? ' cut' : ''}`}>
              {loop
                ? <video className="look-loop" src={`/${loop}`} poster={still ? `/${still}` : undefined} autoPlay loop muted playsInline />
                : still
                  ? <img className="look-loop" src={`/${still}`} alt={`${a.title} in 3D`} />
                  : inRun(a.id)
                    ? <div className="look-loop empty-loop building">{tr('Building in 3D…')}</div>
                    : <div className="look-loop empty-loop">{mine ? tr('Not in this run') : v.cut?.includes(a.id) ? tr('Cut off part way') : !built || built.unbuilt?.includes(a.id) ? tr('Not built yet') : tr('Not rendered')}</div>}
              <figcaption>
                <strong>{a.title}</strong>
                <span className="hint">{a.perspective} · {a.domain}{loop ? tr(' · loop') : ''}{inRun(a.id) ? tr(' · building') : still ? tr(' · built') : ''}</span>
                {!still && !mine && (!built || built.ok) && (
                  <button className="quiet" disabled={!choice.ready || blocked || busy2d}
                    title={v.cut?.includes(a.id) ? tr('Carry on from where the session building it was cut off: what it wrote, and the look set up before it, are kept') : tr('Build only this application in 3D, to try the look on it before the rest')}
                    onClick={() => start({ only: [a.id] })}>{v.cut?.includes(a.id) ? tr('Finish this in 3D') : tr('Build only this in 3D')}</button>
                )}
                <label className="check"><input type="checkbox" checked={loops.includes(a.id)} disabled={mine || (!loops.includes(a.id) && loops.length >= MAX_LOOPS)}
                  onChange={e => toggleLoop(a.id, e.target.checked)} /> {tr('Render a loop')}</label>
                {built?.ok && <input aria-label={`Note on ${a.title} for the next version in 3D`} placeholder={tr('Note for the next version')} value={notes[a.id] ?? ''} disabled={mine}
                  onChange={e => setNotes(n => ({ ...n, [a.id]: e.target.value }))} />}
              </figcaption>
            </figure>
          );
        })}
      </div>

      <div className="looks-run">
        {built?.ok && (
          <>
            <div className="engine">
              <span className="field-label" style={{ margin: 0 }}>{tr('Change')}</span>
              <div className="seg-btns" role="radiogroup" aria-label={tr('The layer of the look to change')}>
                <button role="radio" aria-checked={!layer} onClick={() => setLayer(null)} disabled={mine}>{tr('Only what I write')}</button>
                {(Object.keys(RESTYLE_LABEL) as RestyleLayer[]).map(l => <button key={l} role="radio" aria-checked={layer === l} onClick={() => setLayer(l)} disabled={mine}>{RESTYLE_LABEL[l]}</button>)}
              </div>
            </div>
            <textarea value={ask} onChange={e => setAsk(e.target.value)} rows={3} disabled={mine}
              placeholder={layer === 'surface' ? tr('e.g. Paper should be warmer and rougher; the blue ink less saturated; add a soft paper shadow under every object.')
                : layer === 'form' ? tr('e.g. Chunkier bevels; type set thinner and flatter; objects rounder and toy-like.')
                  : layer === 'motion' ? tr('e.g. Snappier pops with more overshoot; slower, floating camera drifts.')
                    : tr('e.g. Everything reads too small in frame: push in on the subject of every application.')} />
          </>
        )}
        <EngineNote choice={choice} />
        <div className="actions">
          {mine
            ? <button className="go stop" onClick={() => shotApi.cancel().catch(e => run.setError((e as Error).message))}>{tr('Stop')}</button>
            : built?.ok && built.unbuilt?.length
              ? <button className="go" disabled={!choice.ready || blocked || busy2d} onClick={() => start()}>{tr('Build the')} {built.unbuilt.length} {tr('not built yet')}</button>
              : built?.ok
              ? <>
                <button className="go" disabled={!choice.ready || blocked || busy2d || (!layer && !ask.trim() && !noted)} onClick={() => start({ ...(layer && { layer }), ...(ask.trim() && { ask }), ...(noted && { notes }) })}>{tr('Make')} {next} {tr('in 3D')}</button>
                <button className="quiet" disabled={blocked || busy2d} onClick={() => start({ renderOnly: true })} title={tr('Render the stills and the loops picked again, with no model')}>{tr('Render again')}</button>
              </>
              : <button className="go" disabled={!choice.ready || blocked || busy2d || !v.applications.length} onClick={() => start()}>{built ? tr('Carry on building in 3D') : tr('Build in 3D')}</button>}
          {!mine && built && (
            <button className="quiet" disabled={!choice.ready || blocked || busy2d} title={tr('Build it again from nothing as a new version, keeping this one\'s 3D: for a build that went wrong, or with a better model')}
              onClick={() => confirm(`Rebuild ${v.id} in 3D from scratch with ${choice.model}, as a new version? ${v.id} keeps its 3D (source, stills and loops).`) && start({ rebuild: true })}>{tr('Rebuild from scratch')}</button>
          )}
          {blocked && <span className="hint">{tr('Blender is busy with another run (')}{run.job!.name}).</span>}
          {!v.sketch && !built && <span className="hint">{tr('Drawn in 2D first, each application is built to its drawing; without one, from its plan alone.')}</span>}
        </div>
        {run.error && <p className="error">{run.error}</p>}
        {mine && <RunLog run={run} />}
        {built?.summary && !mine && <details><summary className="hint">{tr('What the build said')}</summary><p className="looks-notes">{built.summary}</p></details>}
      </div>
    </section>
  );
}
