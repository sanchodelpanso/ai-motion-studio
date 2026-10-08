import { tr } from '../i18n/index.ts';
import { useEffect, useState } from 'react';
import type { Compiled } from '../engine/index.ts';
import { BLOCKING_AT, shotApi, type BlenderShotStatus, type ShotEngine } from './api.ts';
import BlenderShot from './BlenderShot.tsx';
import { ENGINE_LABEL, EngineNote, store, useEngine } from './engine.tsx';
import RefStrip from './RefStrip.tsx';
import { RunLog, took, usd, useShotRun } from './run-state.tsx';
import { blockingFrames } from './sketches/index.ts';
import { animaticMuted, durationOf, keyMoments, pad2, shotName, type Shot, type ShotTarget, type StoryboardDoc, type StoryboardPatch } from './types.ts';

const directionKey = (board: string, scene: string) => `cs-motion.storyboard.direction.${board}.${scene}`;
/** What a shot was last worked on as: the newest run's target, or Blender once it has renders. */
const targetOf = (shot: Shot): ShotTarget => shot.runs?.[0]?.target ?? (shot.blender?.takes?.length && !shot.scene ? 'blender' : 'scene');

interface Props {
  doc: StoryboardDoc;
  index: number;
  /** The shot's scene, compiled, when it has been built. */
  compiled: Compiled | null;
  onPatch(patch: StoryboardPatch): Promise<void>;
  /** Reload the storyboard and the shot after a run. */
  onRefresh(): void;
  onSeek(index: number): void;
}

export default function ShotPanel({ doc, index, compiled, onPatch, onRefresh, onSeek }: Props) {
  const scene = doc.scenes[index], name = shotName(doc, index), shot = scene.shot ?? {};
  // A shot is built with tool calls, so only local models that make them are offered.
  const choice = useEngine({ tools: true });
  const { engine, model, ready } = choice;
  const [direction, setDirection] = useState('');
  const [fresh, setFresh] = useState(false);
  const [target, setTarget] = useState<ShotTarget>(() => targetOf(shot));
  const [blend, setBlend] = useState<BlenderShotStatus | null>(null);
  const run = useShotRun(onRefresh);
  const { job, last, error, setError, elapsed } = run;

  // The direction is a draft per scene, kept until a run takes it.
  useEffect(() => { setDirection(store.get(directionKey(doc.id, scene.id), '')); setFresh(false); setError(''); setTarget(targetOf(doc.scenes[index].shot ?? {})); setBlend(null); }, [doc.id, scene.id]);
  useEffect(() => { store.set(directionKey(doc.id, scene.id), direction); }, [direction]);

  const busyHere = job?.board === doc.id && job.scene === scene.id;
  const blender = target === 'blender';
  // A Blender shot is built once a run has built it; a file opened or created by hand is only started.
  const built = blender ? !!shot.runs?.some(r => r.target === 'blender' && r.ok) : !!compiled;
  const begun = blender && !built && !!blend?.exists;
  const lastHere = last && last.board === doc.id && last.scene === scene.id ? last : null;

  /** Build, revise, or continue the stopped run with this `at`. */
  const build = async (continues?: number) => {
    if (job || !ready) return;
    setError('');
    try {
      const started = await shotApi.build({
        board: doc.id, scene: scene.id, engine, model, direction, fresh: continues === undefined && (built || begun) && fresh, ...(blender && { target }),
        ...(continues !== undefined && { continues }),
        ...(choice.effort && { effort: choice.effort }),
        ...(engine === 'ollama' && { vision: choice.vision }),
        // A Blender run reinterprets the animatic, so it sees every beat of it; a scene run blocks against four frames.
        ...(blender ? { blocking: blockingFrames(doc, index, keyMoments(scene), 960, 'image/png', animaticMuted(doc)), blockingAt: keyMoments(scene) } : { blocking: blockingFrames(doc, index, BLOCKING_AT) }),
      });
      run.begin(started);
      setDirection('');
    } catch (e) { setError((e as Error).message); }
  };
  const stop = async () => { try { await shotApi.cancel(); } catch (e) { setError((e as Error).message); } };

  const dur = durationOf(scene);
  // The latest run stopped (a limit, an error, Stop) and nothing has run on this shot since.
  const stopped = !busyHere && shot.runs?.[0] && !shot.runs[0].ok && (shot.runs[0].target ?? 'scene') === target ? shot.runs[0] : null;
  const off = compiled && Math.abs(compiled.duration - dur) > 0.5;
  const otherIndex = job && !busyHere ? doc.scenes.findIndex(s => s.id === job.scene) : -1;
  const wholeVideo = !!job?.sequence && job.board === doc.id;

  return (
    <section className="shot" aria-label={tr('3D shot')}>
      <div className="shot-head">
        <h3>{blender ? tr('Blender shot') : tr('3D shot')} {built ? <span className="badge solid">{tr('Built')}</span> : <span className="badge">{begun ? tr('Started') : tr('Not built')}</span>}</h3>
        <div className="seg-btns" role="radiogroup" aria-label={tr('Build as')}>
          <button role="radio" aria-checked={!blender} disabled={busyHere} onClick={() => setTarget('scene')} title={tr('A CS Motion scene, rendered live in the page')}>{tr('CS Motion scene')}</button>
          <button role="radio" aria-checked={blender} disabled={busyHere} onClick={() => setTarget('blender')} title={tr('A Blender project, rendered to frames: real lighting, VFX and physics')}>{tr('Blender shot')}</button>
        </div>
      </div>
      {blender
        ? <p className="hint">{tr('Claude designs the shot in 3D in Blender from the storyboard: every beat of the animatic, the timed narration, sound cues, colour meaning and look. A draft renders when it finishes.')}</p>
        : <>
          <div className="shot-file">
            <span>{tr('scenes/')}{name}{tr('.json')}</span>
            <span className="state">
              {compiled ? <>{compiled.duration.toFixed(1)} s{off && <span style={{ color: 'var(--amber)' }}> {tr('(board')} {dur} s)</span>} · {compiled.doc.objects.length} {tr('objects ·')} {compiled.doc.timeline.length} {tr('step')}{compiled.doc.timeline.length === 1 ? '' : 's'}</> : `${dur} s to fill`}
            </span>
            {built && <a href={`/?scene=${encodeURIComponent(name)}`} target="_blank" rel="noreferrer">{tr('Open in Studio ↗')}</a>}
          </div>
        </>}

      <div>
        <div className="field-label">{built ? tr('What should change') : tr('Direction')}<span>{tr('The beat, timed narration, look and blocking frames are sent for you.')}</span></div>
        <textarea value={direction} onChange={e => setDirection(e.target.value)} disabled={busyHere}
          placeholder={blender
            ? built ? tr('e.g. Make the cells glass on a dark reflective floor; let the pulse throw sparks that settle; push the camera in slower.') : tr('Optional. e.g. A dark stage with one soft key; the cells drop in as rigid bodies and settle; light shafts through haze.')
            : built ? tr('e.g. Make the volumes matte clay with soft rim light; slow the cyan jump and hold on slot 4 for a beat longer.') : tr('Optional. e.g. Tactile, matte materials; a shallow three-quarter angle; the pulse should feel like light, not a line.')} />
      </div>

      <div>
        <div className="field-label">{tr('Style references for this shot')}<span>{tr('Added to the look references below.')}</span></div>
        <RefStrip label={tr('Style references for this shot')} refs={shot.refs ?? []} onChange={refs => onPatch({ shots: { [scene.id]: { refs } } })} />
      </div>

      <EngineNote choice={choice} />

      <div className="actions">
        {busyHere
          ? <button className="go stop" onClick={stop}>{tr('Stop')}</button>
          : <button className="go" onClick={() => build()} disabled={!!job || !ready || (blender && !blend?.blender.ready)}>{built && !fresh ? tr('Revise shot') : tr('Build shot')}{blender ? tr(' in Blender') : ''}</button>}
        {(built || begun) && !busyHere && <label className="check"><input type="checkbox" checked={fresh} onChange={e => setFresh(e.target.checked)} disabled={!!job} /> {tr('Start over')}</label>}
        {busyHere && <span className="hint">{ENGINE_LABEL[job.engine]} {job.model} · {took(elapsed)}</span>}
        {otherIndex >= 0 && <span className="hint">{tr('Building shot')} {pad2(otherIndex + 1)} · <button className="quiet" onClick={() => onSeek(otherIndex)}>{tr('Go to it')}</button></span>}
        {wholeVideo && <span className="hint">{tr('Building the whole video in Blender (below)')}</span>}
        {job?.look && job.board === doc.id && <span className="hint">{tr('Testing the look (Look, below)')}</span>}
      </div>
      {error && <p className="error">{error}</p>}
      {stopped && (
        <div className="gaps">
          <div className="field-label">{tr('The last run stopped before it finished')}<span>{new Date(stopped.at).toLocaleString()}</span></div>
          <p className="hint">{stopped.error} {tr('Its saved changes are in the')} {blender ? tr('shot') : tr('scene')}{tr(', which may be half-done. Continue it to finish “')}{stopped.direction.length > 120 ? `${stopped.direction.slice(0, 120)}…` : stopped.direction || tr('the storyboard')}{tr('”; anything you write above is added to it.')}</p>
          <div className="actions" style={{ marginTop: 8 }}><button className="quiet" onClick={() => build(stopped.at)} disabled={!!job || !ready}>{tr('Continue it')}</button></div>
        </div>
      )}

      {busyHere && <RunLog run={run} />}
      {!busyHere && lastHere && (lastHere.ok
        ? <p className="said">{lastHere.summary || tr('Finished.')} <span className="hint">{took(lastHere.seconds)}{lastHere.cost !== undefined ? ` · ${usd(lastHere.cost)}` : ''}{lastHere.written ? '' : ` · the ${lastHere.target === 'blender' ? 'shot' : 'scene'} was not changed`}{lastHere.rendering ? tr(' · rendering a draft') : ''}</span></p>
        : <p className="error">{lastHere.error}</p>)}

      {blender && <BlenderShot doc={doc} index={index} hasScene={!!compiled} refreshKey={`${job?.id}:${last?.id}`} busy={!!busyHere} onPatch={onPatch} onSeek={onSeek} onStatus={setBlend} />}

      {!blender && !!shot.gaps?.length && (
        <div className="gaps">
          <div className="field-label">{tr('Missing from the renderer')}<span>{tr('What the last run needed and could not express.')}</span></div>
          <ul>{shot.gaps.map(g => <li key={g}>{g}</li>)}</ul>
        </div>
      )}

      {!!shot.runs?.length && (
        <details className="runs">
          <summary>{tr('Runs (')}{shot.runs.length})</summary>
          <ol>{shot.runs.map(r => (
            <li key={r.at}>
              <div className="when">{new Date(r.at).toLocaleString()} · {r.target === 'blender' ? tr('Blender · ') : ''}{ENGINE_LABEL[r.engine as ShotEngine] ?? r.engine} {r.model} · {took(r.seconds)}{r.cost !== undefined ? ` · ${usd(r.cost)}` : ''}{r.fresh ? tr(' · from scratch') : ''}</div>
              {r.direction && <div>“{r.direction}”</div>}
              {r.ok ? <div>{r.summary}</div> : <div className="run-error">{r.error}</div>}
            </li>
          ))}</ol>
        </details>
      )}
    </section>
  );
}
