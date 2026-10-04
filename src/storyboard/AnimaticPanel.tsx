// The 2D animatic as a sketch: a plain mock of every scene, planned by a cheap model as objects and timed steps and
// compiled into canvas code (src/storyboard/mock-plan.ts), to review the explanation by. A new storyboard is
// sketched as soon as it is saved, and a scene is sketched again whenever an edit changes it; here the sketch is
// drawn again with a direction, whole or one scene, a scene's mock plan fixed by hand, or the previous one put
// back. Its look is chosen in Look & style; the 3D shots and the whole video in Blender are built from its frames.
import { useEffect, useState } from 'react';
import { animaticApi, mockApi, type MockStatus } from './api.ts';
import { contentHash, layoutProblems } from './mock-plan.ts';
import { took, usd } from './run-state.tsx';
import { durationOf, pad2, type StoryboardDoc } from './types.ts';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/**
 * The sketch being drawn for `board`, followed until it ends; the storyboard reloads itself as scenes are saved.
 * It is checked again when the board changes, since an edit starts a sketch of its own.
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

interface Props {
  doc: StoryboardDoc;
  /** The scene in the player, for "Only this scene" and its mock plan. */
  index: number;
  /** Its sketch being drawn, from useSketch. */
  run: SketchRun;
  onRefresh(): void;
  /** Select a scene, staying in this workspace. */
  onSeek(index: number): void;
}

export default function AnimaticPanel({ doc, index, run, onRefresh, onSeek }: Props) {
  const { job, last, start, cancel } = run;
  const [direction, setDirection] = useState('');
  const [only, setOnly] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const a = doc.animatic, scene = doc.scenes[index], plans = doc.mockPlan?.scenes ?? {};
  const sketch = !a?.style || !!a.compiled, sketched = !!a?.compiled;
  const plan = plans[scene.id];
  const [text, setText] = useState('');
  const [planError, setPlanError] = useState('');
  useEffect(() => { setText(plan ? JSON.stringify(plan.plan, null, 1) : ''); setPlanError(''); }, [scene.id, plan?.at]);
  useEffect(() => {
    if (!job) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);

  const drawn = doc.scenes.filter(s => a?.scenes[s.id]).length;
  // What overlaps in each scene's plan, checked as the scene plays (the same check a sketch is sent back for).
  const crowded = new Map(sketched ? doc.scenes.flatMap(s => { const p = plans[s.id]; const found = p ? layoutProblems(p.plan, durationOf(s)) : []; return found.length ? [[s.id, found] as const] : []; }) : []);
  const stale = sketched ? doc.scenes.filter(s => plans[s.id]?.hash !== contentHash(s) || !a?.scenes[s.id]) : [];
  const failed = new Map((job?.failed ?? last?.failed ?? []).map(f => [f.scene, f.error]));
  const name = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;

  const draw = async (request: Parameters<typeof start>[0]) => {
    setError('');
    try { await start({ ...request, ...(direction.trim() && { direction }) }); } catch (e) { setError((e as Error).message); }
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
    if (!plan) return;
    try { await mockApi.savePlan(doc.id, scene.id, parsed, { revision: doc.review?.revision ?? 0, at: plan.at, hash: plan.hash }); onRefresh(); } catch (e) { setPlanError((e as Error).message); }
  };

  const progress = job && `Sketching · ${job.done.length} of ${job.scenes.length} done${job.drawing.length ? ` · now ${job.drawing.map(name).join(', ')}` : ''}${job.failed.length ? ` · ${job.failed.length} failed` : ''}${job.repairs ? ` · ${job.repairs} sent back` : ''}`;
  const engineLine = sketched ? `Sketched by ${a.engine === 'claude' ? 'Claude' : a.engine} ${a.model} · ${when(a.at)}` : a?.style ? (a.kind === 'look' ? 'Produced in its look' : 'Drawn in code (an older mock)') : 'Not sketched yet';

  return (
    <section aria-labelledby="anim-h">
      <div className="sec-head">
        <h2 className="sec" id="anim-h">2D animatic</h2>
        <p>A plain sketch of every scene, to review the explanation by: what is on screen, where, and when it changes. A cheap model plans it as objects and timed steps, and it is compiled into the animatic; an edit to a scene sketches that scene again. Its look is chosen in Look &amp; style; the 3D shots are built from its frames.</p>
      </div>
      <div className="shot animatic">
        <div className="shot-head">
          <h3>{a?.kind === 'look' ? 'In its look' : 'Sketch'} {a?.style ? <span className={`badge${drawn === doc.scenes.length ? ' solid' : ''}`}>{drawn} of {doc.scenes.length} scenes</span> : <span className="badge">{doc.sketch ? 'Hand-drawn' : 'Not drawn'}</span>}</h3>
          <span className="state">{engineLine}</span>
        </div>

        <div className="seq-shots" role="group" aria-label="Scenes of the sketch">
          {doc.scenes.map((s, i) => {
            const state = job?.drawing.includes(s.id) ? 'rendering' : failed.has(s.id) ? 'failed' : stale.includes(s) && plans[s.id] ? 'stale' : a?.scenes[s.id] ? 'rendered' : '';
            const says = state === 'rendering' ? 'being sketched' : failed.has(s.id) ? `could not be sketched: ${failed.get(s.id)}` : stale.includes(s) && plans[s.id] ? 'changed since it was sketched' : a?.scenes[s.id] ? `${plans[s.id]?.hand ? 'sketched, its plan fixed by hand' : 'sketched'}${crowded.has(s.id) ? `; things overlap: ${crowded.get(s.id)![0]}` : ''}` : 'a text card';
            return (
              <button key={s.id} type="button" className={`chip ${state}${i === index ? ' here' : ''}`} onClick={() => onSeek(i)} title={`${pad2(i + 1)} ${s.title} · ${says}`}>
                <span className="n">{pad2(i + 1)}</span>{s.short}{plans[s.id]?.hand ? ' ✎' : ''}{crowded.has(s.id) ? ' ⚠' : ''}
              </button>
            );
          })}
        </div>
        {!sketch && <p className="hint">This animatic was {a?.kind === 'look' ? 'produced in its look' : 'drawn in code before sketches'}. Sketching the whole board replaces it (it stays as the one to put back); single scenes can be sketched once the board is.</p>}

        <div>
          <div className="field-label">{a?.style ? 'What should change' : 'Direction'}<span>Optional · the storyboard and its colour language are sent for you</span></div>
          <textarea value={direction} onChange={e => setDirection(e.target.value)} disabled={!!job} rows={2}
            placeholder="e.g. Show memory as one long row of numbered cells; keep the formula on screen from 6 s to the end." />
        </div>
        {sketched && (
          <div className="actions">
            <label className="check"><input type="radio" name="sketch-scope" checked={!only} onChange={() => setOnly(false)} disabled={!!job} /> Every scene</label>
            <label className="check"><input type="radio" name="sketch-scope" checked={only} onChange={() => setOnly(true)} disabled={!!job} /> Only scene {pad2(index + 1)}, {scene.short}</label>
          </div>
        )}

        <div className="actions">
          {job
            ? <button className="go stop" onClick={cancel}>Stop</button>
            : <button className="go" onClick={() => draw(only && sketched ? { scenes: [scene.id] } : {})}>{!sketched ? 'Sketch the mock' : only ? `Sketch scene ${pad2(index + 1)} again` : 'Sketch every scene again'}</button>}
          {!job && sketched && !!stale.length && <button className="quiet" onClick={() => draw({ stale: true })}>Sketch the {stale.length} {stale.every(s => plans[s.id]) ? 'changed' : stale.some(s => plans[s.id]) ? 'missing or changed' : 'missing'} scene{stale.length === 1 ? '' : 's'}</button>}
          {!job && !!crowded.size && <button className="quiet" onClick={() => draw({ scenes: [...crowded.keys()] })} title="Sketched again with what overlaps sent back to be fixed">Sketch the {crowded.size} scene{crowded.size === 1 ? '' : 's'} with overlaps again</button>}
          {!job && a?.previous && <button className="quiet" onClick={restore} title={`Drawn ${when(a.previous.at)} by ${a.previous.model}`}>Put back the previous one</button>}
          {job && <span className="hint" role="status">{progress} · Claude {job.model} · {took((now - job.started) / 1000)}</span>}
          {!job && last?.ok && <span className="hint">Sketched {last.drawn} scene{last.drawn === 1 ? '' : 's'} in {took(last.seconds)}{last.cost ? ` · ≈ ${usd(last.cost)} at API prices` : ''}{last.failed.length ? ` · ${last.failed.length} could not be sketched: ${last.failed.map(f => name(f.scene)).join(', ')}` : ''}.</span>}
        </div>
        {error && <p className="error">{error}</p>}
        {!job && last && !last.ok && <p className="error">{last.error}{last.failed.length ? ` ${last.failed.map(f => `${name(f.scene)}: ${f.error}`).join(' ')}` : ''}</p>}
        {!job && !!last?.failed.length && last.ok && <p className="hint">{last.failed.map(f => `${name(f.scene)}: ${f.error}`).join(' · ')}</p>}

        {sketched && (
          <details className="mock-plan">
            <summary>Mock plan of scene {pad2(index + 1)}{plan?.hand ? ' · fixed by hand' : ''}</summary>
            {plan
              ? <>
                <p className="hint">Objects and timed steps, as the sketch is drawn from them (see MOCK_SYSTEM in src/storyboard/mock-plan.ts). Fix a label, a position or a time here; a fix by hand stays until the scene itself changes, when the scene is sketched again.</p>
                {crowded.has(scene.id) && <ul className="blockers">{crowded.get(scene.id)!.map(p => <li key={p}>{p}</li>)}</ul>}
                <textarea className="code" rows={14} value={text} onChange={e => setText(e.target.value)} spellCheck={false} aria-label={`Mock plan of scene ${pad2(index + 1)}`} />
                <div className="actions">
                  <button className="quiet" onClick={savePlan} disabled={!!job || text === JSON.stringify(plan.plan, null, 1)}>Save the plan</button>
                  <button className="quiet" onClick={() => { setText(JSON.stringify(plan.plan, null, 1)); setPlanError(''); }} disabled={text === JSON.stringify(plan.plan, null, 1)}>Undo changes</button>
                </div>
                {planError && <p className="error">{planError}</p>}
              </>
              : <p className="hint">This scene has no mock plan yet: sketch it first.</p>}
          </details>
        )}
        <p className="hint">Next, review the plan in the Plan tab, and edit or rewrite a scene in Edit scene beside the player. Then try looks on its keyframes in Look &amp; style.</p>
      </div>
    </section>
  );
}
