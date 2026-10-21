import { lang, tr } from '../i18n/index.ts';
import { andSpend } from '../agents/spend.ts';
import { useEffect, useState } from 'react';
import { shotApi, type BlenderShotStatus, type ShotEngine } from './api.ts';
import BlenderShot from './BlenderShot.tsx';
import { ENGINE_LABEL, EngineNote, store, useEngine } from './engine.tsx';
import RefStrip from './RefStrip.tsx';
import { RunLog, took, useShotRun } from './run-state.tsx';
import { blockingFrames } from './sketches/index.ts';
import { animaticMuted, keyMoments, pad2, type StoryboardDoc, type StoryboardPatch } from './types.ts';

const directionKey = (board: string, scene: string) => `cs-motion.storyboard.direction.${board}.${scene}`;

interface Props {
  doc: StoryboardDoc;
  index: number;
  onPatch(patch: StoryboardPatch): Promise<void>;
  /** Reload the storyboard after a run. */
  onRefresh(): void;
  onSeek(index: number): void;
}

export default function ShotPanel({ doc, index, onPatch, onRefresh, onSeek }: Props) {
  const scene = doc.scenes[index], shot = scene.shot ?? {};
  // A shot is built with tool calls, so only local models that make them are offered.
  const choice = useEngine({ tools: true });
  const { engine, model, ready } = choice;
  const [direction, setDirection] = useState('');
  const [fresh, setFresh] = useState(false);
  const [blend, setBlend] = useState<BlenderShotStatus | null>(null);
  const run = useShotRun(onRefresh);
  const { job, last, error, setError, elapsed } = run;

  // The direction is a draft per scene, kept until a run takes it.
  useEffect(() => { setDirection(store.get(directionKey(doc.id, scene.id), '')); setFresh(false); setError(''); setBlend(null); }, [doc.id, scene.id]);
  useEffect(() => { store.set(directionKey(doc.id, scene.id), direction); }, [direction]);

  const busyHere = job?.board === doc.id && job.scene === scene.id;
  // A shot is built once a run has built it; a file opened or created by hand is only started.
  const built = !!shot.runs?.some(r => r.target === 'blender' && r.ok);
  const begun = !built && !!blend?.exists;
  const lastHere = last && last.board === doc.id && last.scene === scene.id ? last : null;

  /** Build, revise, or continue the stopped run with this `at`. */
  const build = async (continues?: number) => {
    if (job || !ready) return;
    setError('');
    try {
      const started = await shotApi.build({
        board: doc.id, scene: scene.id, engine, model, direction, fresh: continues === undefined && (built || begun) && fresh,
        ...(continues !== undefined && { continues }),
        ...(choice.effort && { effort: choice.effort }),
        ...(engine === 'ollama' && { vision: choice.vision }),
        // A Blender run reinterprets the animatic, so it sees every beat of it.
        blocking: blockingFrames(doc, index, keyMoments(scene), 960, 'image/png', animaticMuted(doc)), blockingAt: keyMoments(scene),
      });
      run.begin(started);
      setDirection('');
    } catch (e) { setError((e as Error).message); }
  };
  const stop = async () => { try { await shotApi.cancel(); } catch (e) { setError((e as Error).message); } };

  // The latest run stopped (a limit, an error, Stop) and nothing has run on this shot since.
  const stopped = !busyHere && shot.runs?.[0] && !shot.runs[0].ok && shot.runs[0].target === 'blender' ? shot.runs[0] : null;
  const otherIndex = job && !busyHere ? doc.scenes.findIndex(s => s.id === job.scene) : -1;
  const wholeVideo = !!job?.sequence && job.board === doc.id;

  return (
    <section className="shot" aria-label={tr('3D shot')}>
      <div className="shot-head">
        <h3>{tr('Blender shot')} {built ? <span className="badge solid">{tr('Built')}</span> : <span className="badge">{begun ? tr('Started') : tr('Not built')}</span>}</h3>
      </div>
      <p className="hint">{tr('Claude designs the shot in 3D in Blender from the storyboard: every beat of the animatic, the timed narration, sound cues, colour meaning and look. A draft renders when it finishes.')}</p>

      <div>
        <div className="field-label">{built ? tr('What should change') : tr('Direction')}<span>{tr('The beat, timed narration, look and blocking frames are sent for you.')}</span></div>
        <textarea value={direction} onChange={e => setDirection(e.target.value)} disabled={busyHere}
          placeholder={built ? tr('e.g. Make the cells glass on a dark reflective floor; let the pulse throw sparks that settle; push the camera in slower.') : tr('Optional. e.g. A dark stage with one soft key; the cells drop in as rigid bodies and settle; light shafts through haze.')} />
      </div>

      <div>
        <div className="field-label">{tr('Style references for this shot')}<span>{tr('Added to the look references below.')}</span></div>
        <RefStrip label={tr('Style references for this shot')} refs={shot.refs ?? []} onChange={refs => onPatch({ shots: { [scene.id]: { refs } } })} />
      </div>

      <EngineNote choice={choice} />

      <div className="actions">
        {busyHere
          ? <button className="go stop" onClick={stop}>{tr('Stop')}</button>
          : <button className="go" onClick={() => build()} disabled={!!job || !ready || !blend?.blender.ready}>{built && !fresh ? tr('Revise shot') : tr('Build shot')}{tr(' in Blender')}</button>}
        {(built || begun) && !busyHere && <label className="check"><input type="checkbox" checked={fresh} onChange={e => setFresh(e.target.checked)} disabled={!!job} /> {tr('Start over')}</label>}
        {busyHere && <span className="hint">{ENGINE_LABEL[job.engine]} {job.model} · {took(elapsed)}</span>}
        {otherIndex >= 0 && <span className="hint">{tr('Building shot')} {pad2(otherIndex + 1)} · <button className="quiet" onClick={() => onSeek(otherIndex)}>{tr('Go to it')}</button></span>}
        {wholeVideo && <span className="hint">{tr('Building the whole video in Blender (below)')}</span>}
        {job?.look && job.board === doc.id && <span className="hint">{tr('Testing the look (Look, below)')}</span>}
      </div>
      {error && <p className="error">{error}</p>}
      {stopped && (
        <div className="gaps">
          <div className="field-label">{tr('The last run stopped before it finished')}<span>{new Date(stopped.at).toLocaleString(lang)}</span></div>
          <p className="hint">{stopped.error} {tr('Its saved changes are in the')} {tr('shot')}{tr(', which may be half-done. Continue it to finish “')}{stopped.direction.length > 120 ? `${stopped.direction.slice(0, 120)}…` : stopped.direction || tr('the storyboard')}{tr('”; anything you write above is added to it.')}</p>
          <div className="actions" style={{ marginTop: 8 }}><button className="quiet" onClick={() => build(stopped.at)} disabled={!!job || !ready}>{tr('Continue it')}</button></div>
        </div>
      )}

      {busyHere && <RunLog run={run} />}
      {!busyHere && lastHere && (lastHere.ok
        ? <p className="said">{lastHere.summary || tr('Finished.')} <span className="hint">{took(lastHere.seconds)}{andSpend(lastHere.cost)}{lastHere.written ? '' : ' · the shot was not changed'}{lastHere.rendering ? tr(' · rendering a draft') : ''}</span></p>
        : <p className="error">{lastHere.error}</p>)}

      <BlenderShot doc={doc} index={index} refreshKey={`${job?.id}:${last?.id}`} busy={!!busyHere} onSeek={onSeek} onStatus={setBlend} />

      {!!shot.runs?.length && (
        <details className="runs">
          <summary>{tr('Runs (')}{shot.runs.length})</summary>
          <ol>{shot.runs.map(r => (
            <li key={r.at}>
              <div className="when">{new Date(r.at).toLocaleString(lang)} · {r.target === 'blender' ? tr('Blender · ') : ''}{ENGINE_LABEL[r.engine as ShotEngine] ?? r.engine} {r.model} · {took(r.seconds)}{andSpend(r.cost)}{r.fresh ? tr(' · from scratch') : ''}</div>
              {r.direction && <div>“{r.direction}”</div>}
              {r.ok ? <div>{r.summary}</div> : <div className="run-error">{r.error}</div>}
            </li>
          ))}</ol>
        </details>
      )}
    </section>
  );
}
