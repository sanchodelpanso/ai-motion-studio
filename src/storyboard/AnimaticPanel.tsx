// The 2D animatic: motion graphics a model draws in code for every scene, played in the 2D view. A new storyboard
// starts with a plain schematic mock (what is on screen, where, and how it moves); here it is drawn again with a
// direction, scene by scene or whole, or put back as it was. Its look is chosen in Look & style, and the 3D shots
// and the whole video in Blender are built from its frames.
import { useCallback, useEffect, useState } from 'react';
import { animaticApi, type AnimaticRequest, type AnimaticStatus } from './api.ts';
import { ENGINE_LABEL, EnginePicker, store, useEngine } from './engine.tsx';
import { took, usd } from './run-state.tsx';
import { pad2, type StoryboardDoc } from './types.ts';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const directionKey = (board: string) => `cs-motion.storyboard.direction.${board}.~animatic`;

/**
 * The animatic being drawn for `board`, followed until it ends; the storyboard reloads itself as scenes are saved.
 * The board holds it, so the player can say the mock is on its way.
 */
export function useAnimatic(board: string) {
  const [status, setStatus] = useState<AnimaticStatus>({ job: null, last: null });
  const [following, setFollowing] = useState(0);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        for (;;) {
          const s = await animaticApi.status(board);
          if (!alive) return;
          setStatus(s);
          if (!s.job) return;
          await sleep(1500);
        }
      } catch { /* the dev server went away; the next look picks it up */ }
    })();
    return () => { alive = false; };
  }, [board, following]);
  const start = async (request: AnimaticRequest) => {
    const job = await animaticApi.start(request);
    setStatus({ job, last: null });
    setFollowing(n => n + 1);
  };
  const cancel = () => animaticApi.cancel(board).catch(() => undefined);
  return { ...status, start, cancel };
}
export type AnimaticRun = ReturnType<typeof useAnimatic>;

interface Props {
  doc: StoryboardDoc;
  /** The scene in the player, for "Only this scene". */
  index: number;
  /** Its animatic being drawn, from useAnimatic. */
  run: AnimaticRun;
  onRefresh(): void;
  onSeek(index: number): void;
}

export default function AnimaticPanel({ doc, index, run, onRefresh, onSeek }: Props) {
  const choice = useEngine({ tools: false });
  const { job, last, start, cancel } = run;
  const [direction, setDirection] = useState(() => store.get(directionKey(doc.id), ''));
  const [only, setOnly] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => { store.set(directionKey(doc.id), direction); }, [direction]);
  useEffect(() => {
    if (!job) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);

  const a = doc.animatic, scene = doc.scenes[index], ours = !!a?.style;
  const drawn = doc.scenes.filter(s => a?.scenes[s.id]).length;
  const failed = new Map((job?.failed ?? last?.failed ?? []).map(f => [f.scene, f.error]));
  const name = (id: string) => { const i = doc.scenes.findIndex(s => s.id === id); return `SC ${pad2(i + 1)}`; };

  const draw = useCallback(async () => {
    setError('');
    try {
      await start({
        board: doc.id, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }),
        ...(direction.trim() && { direction }), ...(only && ours && { scenes: [scene.id] }),
      });
    } catch (e) { setError((e as Error).message); }
  }, [doc.id, choice.engine, choice.model, choice.effort, direction, only, ours, scene.id]);

  const restore = async () => {
    if (!a?.previous) return;
    if (!confirm(`Put back the animatic from ${when(a.previous.at)}? The one playing now becomes the one to go back to.`)) return;
    setError('');
    try { await animaticApi.restore(doc.id); onRefresh(); } catch (e) { setError((e as Error).message); }
  };

  const progress = job && (job.phase === 'style'
    ? 'Writing the mock\'s style: plain greys, the colour language, and the things that recur…'
    : `Drawing scenes · ${job.done.length} of ${job.scenes.length} done${job.drawing.length ? ` · now ${job.drawing.map(name).join(', ')}` : ''}${job.failed.length ? ` · ${job.failed.length} failed` : ''}`);
  const action = !ours ? 'Draw the mock' : only ? `Redraw scene ${pad2(index + 1)}` : 'Redraw the whole mock';

  return (
    <section aria-labelledby="anim-h">
      <div className="sec-head">
        <h2 className="sec" id="anim-h">2D animatic</h2>
        <p>A plain schematic mock drawn in code, scene by scene: what is on screen, where, and how it moves. Its look is chosen in Look &amp; style; the 3D shots are built from its frames.</p>
      </div>
      <div className="shot animatic">
        <div className="shot-head">
          <h3>{a?.kind === 'look' ? 'In its look' : 'Mock'} {ours ? <span className={`badge${drawn === doc.scenes.length ? ' solid' : ''}`}>{drawn} of {doc.scenes.length} scenes</span> : <span className="badge">{doc.sketch ? 'Hand-drawn' : 'Not drawn'}</span>}</h3>
          <span className="state">{ours
            ? `${ENGINE_LABEL[a.engine as keyof typeof ENGINE_LABEL] ?? a.engine} ${a.model} · ${when(a.at)}`
            : doc.sketch ? `from the ${doc.sketch} sketch` : 'scenes show as text cards'}</span>
        </div>

        <div className="seq-shots" role="group" aria-label="Scenes of the animatic">
          {doc.scenes.map((s, i) => {
            const state = job?.drawing.includes(s.id) ? 'rendering' : failed.has(s.id) ? 'failed' : a?.scenes[s.id] ? 'rendered' : '';
            return (
              <button key={s.id} type="button" className={`chip ${state}${i === index ? ' here' : ''}`} onClick={() => onSeek(i)}
                title={`${pad2(i + 1)} ${s.title} · ${state === 'rendering' ? 'being drawn' : state === 'failed' ? `could not be drawn: ${failed.get(s.id)}` : state === 'rendered' ? 'animated' : 'a text card'}`}>
                <span className="n">{pad2(i + 1)}</span>{s.short}
              </button>
            );
          })}
        </div>
        {doc.sketch && !ours && <p className="hint">This storyboard has a hand-made animatic. Drawing the mock replaces it scene by scene as each lands; the hand-made one stays in the code.</p>}

        <div>
          <div className="field-label">{ours ? 'What should change' : 'Direction'}<span>The storyboard and its colour language are sent for you. The art direction is not: the mock stays plain.</span></div>
          <textarea value={direction} onChange={e => setDirection(e.target.value)} disabled={!!job}
            placeholder={ours
              ? 'e.g. Make the hook punchier: push in on the reveal; stagger the cells; hold longer on the answer.'
              : 'Optional. e.g. Show memory as a long row of numbered lockers; everything enters from below; one camera push-in per scene at most.'} />
        </div>
        {ours && (
          <div className="actions">
            <label className="check"><input type="radio" name="anim-scope" checked={!only} onChange={() => setOnly(false)} disabled={!!job} /> The whole video (style and every scene)</label>
            <label className="check"><input type="radio" name="anim-scope" checked={only} onChange={() => setOnly(true)} disabled={!!job} /> Only scene {pad2(index + 1)}, {scene.short}</label>
          </div>
        )}

        <EnginePicker choice={choice} disabled={!!job} />

        <div className="actions">
          {job
            ? <button className="go stop" onClick={cancel}>Stop</button>
            : <button className="go" onClick={draw} disabled={!choice.ready}>{action}</button>}
          {!job && a?.previous && <button className="quiet" onClick={restore} title={`Drawn ${when(a.previous.at)} by ${a.previous.model}`}>Put back the previous one</button>}
          {job && <span className="hint" role="status">{progress} · {ENGINE_LABEL[job.engine]} {job.model} · {took((now - job.started) / 1000)}</span>}
          {!job && last?.ok && <span className="hint">Drew {last.drawn} scene{last.drawn === 1 ? '' : 's'} in {took(last.seconds)}{last.cost ? ` · ${usd(last.cost)}` : ''}{last.failed.length ? ` · ${last.failed.length} could not be drawn: ${last.failed.map(f => name(f.scene)).join(', ')}` : ''}.</span>}
        </div>
        {error && <p className="error">{error}</p>}
        {!job && last && !last.ok && <p className="error">{last.error}{last.failed.length ? ` ${last.failed.map(f => `${name(f.scene)}: ${f.error}`).join(' ')}` : ''}</p>}
        {!job && !!last?.failed.length && last.ok && <p className="hint">{last.failed.map(f => `${name(f.scene)}: ${f.error}`).join(' · ')}</p>}
        <p className="hint">Next, try looks on its keyframes in Look &amp; style. Recreate it in 3D from the panel under the player, or the whole video at once in the 3D sequence tab: both see this animatic as their blocking.</p>
      </div>
    </section>
  );
}
