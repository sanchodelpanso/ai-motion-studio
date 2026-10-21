import { lang, tr } from '../i18n/index.ts';
import { andSpend } from '../agents/spend.ts';
import { Disclosure, Help, useUIState } from './ui-state.tsx';
// The 2D animatic as a sketch: a plain mock of every scene, planned by a cheap model as objects and timed steps and
// compiled into canvas code (src/storyboard/mock-plan.ts), to review the explanation by. Nothing is
// sketched on its own: the creator generates it here, and a scene an edit changed says so until it is sketched
// again. Here the sketch is drawn with a direction, whole or one scene, a scene's mock plan fixed by hand, or the previous one put
// back. Its look is chosen in Look & style; the 3D shots and the whole video in Blender are built from its frames.
import { useEffect, useState } from 'react';
import { animaticApi, mockApi, type MockStatus } from './api.ts';
import { ENGINE_LABEL, EngineNote, useEngine } from './engine.tsx';
import { contentHash, layoutProblems } from './mock-plan.ts';
import { changedSinceDrawn } from './staleness.ts';
import { took, usd } from './run-state.tsx';
import { durationOf, pad2, type StoryboardDoc } from './types.ts';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const when = (at: number) => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/**
 * The sketch being drawn for `board`, followed until it ends; the storyboard reloads itself as scenes are saved.
 * It is checked again when the board changes.
 */
export function useSketch(board: string, revision: number) {
  const [status, setStatus] = useState<MockStatus>({ job: null, last: null });
  const [following, setFollowing] = useState(0);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        for (;;) {
          const s = await mockApi.status(board);
          if (!alive) return;
          setStatus(s);
          if (!s.job) return;
          await sleep(1200);
        }
      } catch { /* the dev server went away; the next look picks it up */ }
    })();
    return () => { alive = false; };
  }, [board, revision, following]);
  const follow = () => setFollowing(n => n + 1);
  const start = async (request: Parameters<typeof mockApi.start>[1]) => {
    const job = await mockApi.start(board, request);
    setStatus({ job, last: null });
    follow();
  };
  const cancel = () => mockApi.cancel(board).catch(() => undefined);
  return { ...status, start, cancel, follow };
}
export type SketchRun = ReturnType<typeof useSketch>;

export function sketchSceneStatuses(doc: StoryboardDoc, run: Pick<SketchRun, 'job' | 'last'>) {
  // What the run says, or else the drafts kept on the board: a scene given up on stays failed through a restart.
  const kept = Object.entries(doc.mockPlan?.drafts ?? {}).filter(([id]) => !doc.mockPlan?.scenes[id]).map(([scene, d]) => ({ scene, error: d.errors.slice(0, 2).join(' ') }));
  const failed = new Map((run.job?.failed ?? run.last?.failed ?? kept).map(f => [f.scene, f.error]));
  return doc.scenes.map(scene => {
    const plan = doc.mockPlan?.scenes[scene.id];
    const overlaps = doc.animatic?.compiled && plan ? layoutProblems(plan.plan, durationOf(scene)) : [];
    const drawn = !!doc.animatic?.scenes[scene.id];
    const stale = !!doc.animatic?.compiled && (!drawn || changedSinceDrawn(scene, plan?.hash, doc.animatic.scenes[scene.id]));
    const state = run.job?.drawing.includes(scene.id) ? 'drawing' : failed.has(scene.id) ? 'failed' : stale && plan ? 'stale' : drawn ? 'ready' : 'empty';
    const label = state === 'drawing' ? 'Sketching' : state === 'failed' ? 'Failed' : state === 'stale' ? 'Needs update' : state === 'ready' ? 'Ready' : doc.sketch ? 'Hand-drawn' : 'Text only';
    return { label: `${label}${plan?.hand ? ' · Edited' : ''}${overlaps.length ? ' · Overlap' : ''}`, tone: state === 'failed' ? 'error' : stale || overlaps.length ? 'warning' : state === 'ready' ? 'ready' : 'muted', detail: [label, failed.get(scene.id), ...overlaps].filter(Boolean).join(' · ') };
  });
}

interface Props {
  scope: 'sequence' | 'scene';
  doc: StoryboardDoc;
  /** The scene in the player, for "Only this scene" and its mock plan. */
  index: number;
  /** Its sketch being drawn, from useSketch. */
  run: SketchRun;
  onRefresh(): void;
  onWatch(): void;
}

export default function AnimaticPanel({ doc, index, run, onRefresh, onWatch, scope }: Props) {
  const { job, last, start, cancel } = run;
  const [direction, setDirection] = useUIState(doc.id, scope === 'sequence' ? 'sketch-direction' : `sketch-scene-direction.${doc.scenes[index].id}`, '');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const a = doc.animatic, scene = doc.scenes[index], plans = doc.mockPlan?.scenes ?? {};
  const sketch = !a?.style || !!a.compiled, sketched = !!a?.compiled;
  const plan = plans[scene.id];
  // A scene the model gave up on keeps its last plan and what was wrong, to be fixed here by hand.
  const draft = plan ? undefined : doc.mockPlan?.drafts?.[scene.id];
  const startText = plan ? JSON.stringify(plan.plan, null, 1) : JSON.stringify(draft?.plan ?? { objects: [], steps: [] }, null, 1);
  const [text, setText] = useUIState(doc.id, `plan-draft.${scene.id}.${plan?.at ?? draft?.at ?? 0}`, startText);
  const choice = useEngine({ tools: false });
  const engine = { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };
  const [planError, setPlanError] = useState('');
  useEffect(() => { setPlanError(''); }, [scene.id, plan?.at]);
  useEffect(() => {
    if (!job) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);

  const drawn = doc.scenes.filter(s => a?.scenes[s.id]).length;
  // What overlaps in each scene's plan, checked as the scene plays (the same check a sketch is sent back for).
  const crowded = new Map(sketched ? doc.scenes.flatMap(s => { const p = plans[s.id]; const found = p ? layoutProblems(p.plan, durationOf(s)) : []; return found.length ? [[s.id, found] as const] : []; }) : []);
  const stale = sketched ? doc.scenes.filter(s => !a?.scenes[s.id] || changedSinceDrawn(s, plans[s.id]?.hash, a.scenes[s.id])) : [];
  const failed = new Map((job?.failed ?? last?.failed ?? []).map(f => [f.scene, f.error]));
  const name = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;

  const draw = async (request: Parameters<typeof start>[0]) => {
    setError('');
    try { await start({ ...request, ...engine, ...(direction.trim() && { direction }) }); } catch (e) { setError((e as Error).message); }
  };
  const restore = async () => {
    if (!a?.previous) return;
    if (!confirm(`Put back the animatic from ${when(a.previous.at)}? The one playing now becomes the one to go back to. The scenes' mock plans stay as they are.`)) return;
    setError('');
    try { await animaticApi.restore(doc.id); onRefresh(); } catch (e) { setError((e as Error).message); }
  };
  const savePlan = async () => {
    setPlanError('');
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch (e) { setPlanError(`Not JSON: ${(e as Error).message}`); return; }
    // A first plan by hand has nothing to replace: it is checked against the scene as it is now.
    const expected = plan ? { at: plan.at, hash: plan.hash } : { at: 0, hash: contentHash(scene) };
    try { await mockApi.savePlan(doc.id, scene.id, parsed, { revision: doc.review?.revision ?? 0, ...expected }); onRefresh(); } catch (e) { setPlanError((e as Error).message); }
  };

  const progress = job && `Sketching · ${job.done.length} of ${job.scenes.length} done${job.drawing.length ? ` · now ${job.drawing.map(name).join(', ')}` : ''}${job.failed.length ? ` · ${job.failed.length} failed` : ''}${job.repairs ? ` · ${job.repairs} sent back` : ''}`;
  const engineLine = sketched ? `Sketched by ${ENGINE_LABEL[a.engine as keyof typeof ENGINE_LABEL] ?? a.engine} ${a.model} · ${when(a.at)}` : a?.style ? (a.kind === 'look' ? 'Produced in its look' : 'Drawn in code (an older mock)') : doc.sketch ? 'Hand-drawn animatic' : 'Not sketched yet';

  return (
    <div className="sketch-controls">
        {scope === 'sequence' ? <>
        <div className="sketch-summary">
          <span className="badge">{a?.style || sketched ? `${drawn} of ${doc.scenes.length} generated` : doc.sketch ? tr('Hand-drawn') : tr('Not drawn')}</span>
          <span className="hint">{engineLine}</span>
        </div>
        {!sketch && <p className="hint">{tr('This animatic was')} {a?.kind === 'look' ? tr('produced in its look') : tr('drawn in code before sketches')}{tr('. Sketching the whole board replaces it (it stays as the one to put back); single scenes can be sketched once the board is.')}</p>}

        </> : <div className="actions"><button className="quiet" onClick={onWatch}>{tr('Watch sketch')}</button></div>}
        {scope === 'sequence' || sketched ? <>
          <div className="field-label"><span>{tr('Direction')}<Help label={scope === 'sequence' ? tr('sketch direction') : tr('scene sketch direction')}>{tr('Describe changes to layout or timing. These instructions apply only to')} {scope === 'sequence' ? tr('the whole sequence') : tr('this scene')}{tr('; the storyboard is included automatically.')}</Help></span><span>{tr('Optional · saved as a draft')}</span></div>
          <textarea aria-label={scope === 'sequence' ? tr('Sketch direction') : tr('Scene sketch direction')} value={direction} onChange={e => setDirection(e.target.value)} disabled={!!job} rows={2} placeholder={tr('e.g. Keep the formula on screen from 6 s to the end.')} />
          <EngineNote choice={choice} quiet={scope === 'scene'} />
          <div className="actions">
            {job ? <button className="go stop" onClick={cancel}>{tr('Stop')}</button> : <button className="go" disabled={!choice.ready} onClick={() => draw(scope === 'scene' ? { scenes: [scene.id] } : {})}>{scope === 'scene' ? `Sketch scene ${pad2(index + 1)} again` : sketched ? tr('Sketch every scene again') : tr('Generate sketch')}</button>}
          </div>
        </> : <p className="hint">{tr('Generate the sequence sketch first to redraw an individual scene.')}</p>}
        {scope === 'sequence' && <div className="actions">
          {!job && sketched && !!stale.length && <button className="quiet" disabled={!choice.ready} onClick={() => draw({ stale: true })}>{tr('Sketch the')} {stale.length} {stale.every(s => plans[s.id]) ? tr('changed') : stale.some(s => plans[s.id]) ? tr('missing or changed') : tr('missing')} {tr('scene')}{stale.length === 1 ? '' : 's'}</button>}
          {!job && !!crowded.size && <button className="quiet" disabled={!choice.ready} onClick={() => draw({ scenes: [...crowded.keys()] })} title={tr('Sketched again with what overlaps sent back to be fixed')}>{tr('Sketch the')} {crowded.size} {tr('scene')}{crowded.size === 1 ? '' : 's'} {tr('with overlaps again')}</button>}
          {!job && a?.previous && <button className="quiet" onClick={restore} title={`Drawn ${when(a.previous.at)} by ${a.previous.model}`}>{tr('Put back the previous sketch')}</button>}
        </div>}
        <div className="actions">
          {scope === 'sequence' && job && <span className="hint" role="status">{progress} · {ENGINE_LABEL[job.engine]} {job.model} · {took((now - job.started) / 1000)}</span>}
          {scope === 'sequence' && !job && last?.ok && <span className="hint">{tr('Sketched')} {last.drawn} {tr('scene')}{last.drawn === 1 ? '' : 's'} {tr('in')} {took(last.seconds)}{andSpend(last.cost)}{last.failed.length ? ` · ${last.failed.length} could not be sketched: ${last.failed.map(f => name(f.scene)).join(', ')}` : ''}.</span>}
        </div>
        {error && <p className="error">{error}</p>}
        {scope === 'sequence' && !job && last && !last.ok && <p className="error">{last.error}{last.failed.length ? ` ${last.failed.map(f => `${name(f.scene)}: ${f.error}`).join(' ')}` : ''}</p>}
        {scope === 'sequence' && !job && !!last?.failed.length && last.ok && <p className="hint">{last.failed.map(f => `${name(f.scene)}: ${f.error}`).join(' · ')}</p>}

        {scope === 'scene' && <>
        {failed.has(scene.id) ? <p className="error">{failed.get(scene.id)}</p> : draft && <p className="error">{tr('Could not be sketched:')} {draft.errors.slice(0, 2).join(' ')}</p>}
        {sketched && (
          <Disclosure board={doc.id} name="mock-plan" title={tr('Advanced: layout & timing')} description={tr('Edit the objects and timed steps as JSON.')} className="mock-plan">
            <>
              {plan
                ? <p className="hint">{tr('This plan defines the objects and timed steps used to draw this scene. Fix a label, a position or a time here; a fix by hand stays until the scene itself changes, when the scene is sketched again.')}</p>
                : draft
                  ? <p className="hint">{tr('The model could not sketch this scene. Its last plan is below with what was wrong: fix it here and save, sketch the scene again with a direction, or change the scene in the storyboard.')}</p>
                  : <p className="hint">{tr('This scene has no mock plan yet: sketch it, or write one here.')}</p>}
              {draft && <ul className="blockers">{draft.errors.map(p => <li key={p}>{p}</li>)}</ul>}
              {crowded.has(scene.id) && <ul className="blockers">{crowded.get(scene.id)!.map(p => <li key={p}>{p}</li>)}</ul>}
              {!!plan?.fixed?.length && <><p className="hint">{tr('Put right without asking:')}</p><ul className="hint">{plan.fixed.map(p => <li key={p}>{p}</li>)}</ul></>}
              <textarea className="code" rows={14} value={text} onChange={e => setText(e.target.value)} spellCheck={false} aria-label={`Mock plan of scene ${pad2(index + 1)}`} />
              <div className="actions">
                <button className="quiet" onClick={savePlan} disabled={!!job || (!!plan && text === startText)}>{tr('Save the plan')}</button>
                <button className="quiet" onClick={() => { setText(startText); setPlanError(''); }} disabled={text === startText}>{tr('Undo changes')}</button>
              </div>
              {planError && <p className="error">{planError}</p>}
            </>
          </Disclosure>
        )}
        </>}
    </div>
  );
}
