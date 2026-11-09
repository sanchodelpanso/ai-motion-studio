// The whole video produced from its reference pictures in one action (tools/motion/produce.ts), on the Motion graph
// tab: how many review rounds, then the run followed step by step (the look, the scenes, the lift into the look, the
// review), and how it ended.
import { useEffect, useRef, useState } from 'react';
import { openChat } from '../chat/context.ts';
import { LOOP_ROUNDS } from '../chat/types.ts';
import { tr } from '../i18n/index.ts';
import { motionApi } from './api.ts';
import { EngineNote, useEngine } from './engine.tsx';
import { took } from './run-state.tsx';
import type { StoryboardDoc } from './types.ts';
import type { ProduceState, ProduceStep } from '../../tools/motion/produce.ts';

const STEPS: { id: ProduceStep; label: string }[] = [
  { id: 'look', label: 'The look from the pictures' },
  { id: 'scenes', label: 'Every scene and its components' },
  { id: 'lift', label: 'Shared code lifted into the look' },
  { id: 'review', label: 'Review against the pictures' },
];

/** `compact`: only while it runs, as a line over the workspace once scenes are graphs. */
export default function ProducePanel({ doc, onProgress, compact = false }: { doc: StoryboardDoc; onProgress(): void; compact?: boolean }) {
  const choice = useEngine({ tools: false });
  const [state, setState] = useState<ProduceState | null>(null);
  const [rounds, setRounds] = useState(2);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const written = useRef(-1);
  const running = state?.status === 'running';
  useEffect(() => {
    let gone = false;
    const read = () => motionApi.produce(doc.id).then(r => {
      if (gone) return;
      setState(r.state);
      // a scene written, or the run ended: the workspace reads the motion graph again
      const n = Object.keys(r.state?.written ?? {}).length + (r.state?.status === 'running' ? 0 : 1000);
      if (written.current >= 0 && n !== written.current) onProgress();
      written.current = n;
    }).catch(() => undefined);
    void read();
    const id = setInterval(() => { setNow(Date.now()); if (running) void read(); }, running ? 3000 : 1000);
    return () => { gone = true; clearInterval(id); };
  }, [doc.id, running]);

  const start = async () => {
    setError('');
    try {
      await motionApi.startProduce(doc.id, { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }), rounds });
      setState(s => ({ ...(s ?? { written: {}, coded: [], failed: [], started: Date.now() }), engine: choice.engine, model: choice.model, rounds, status: 'running', step: 'look', doing: tr('Starting'), started: Date.now() } as ProduceState));
    } catch (e) { setError((e as Error).message); }
  };
  const stop = async () => { setError(''); try { await motionApi.stopProduce(doc.id); } catch (e) { setError((e as Error).message); } };

  // over the workspace: while it runs, and when it stopped or failed part way, to carry it on
  if (compact && !running && !(state && (state.status === 'stopped' || state.status === 'failed'))) return null;
  const drafted = doc.scenes.filter(s => s.draft).length, done = Object.keys(state?.written ?? {}).length;
  const at = STEPS.findIndex(s => s.id === state?.step);
  const lifted = state?.lifted && ('kept' in state.lifted ? `${tr('Code kept as it was')}: ${state.lifted.kept}` : `${state.lifted.helpers.length} ${tr('helpers lifted into the look')}, ${state.lifted.types.length} ${tr('components call them')}`);
  const why = !choice.ready ? tr('Pick an engine that is connected first') : !choice.vision ? tr('The engine picked cannot look at pictures') : '';

  if (running) return (
    <section className={`run-panel produce${compact ? ' compact' : ''}`} aria-label={tr('Producing the video from the reference pictures')}>
      <div className="run-head">
        <i className="dot" aria-hidden="true" /><b>{tr('Producing from the reference pictures')}</b><span className="badge">{tr('Running')}</span>
        <span className="mono run-meta" role="status">{done}/{drafted} {tr('scenes')} · {took((now - state!.started) / 1000)}</span>
        <span className="run-buttons"><button type="button" className="go stop" onClick={stop} title={tr('Stops it now. What it wrote stays; starting it again carries on from there.')}>{tr('Stop')}</button></span>
      </div>
      {!compact && <ol className="run-steps">
        {STEPS.filter(s => s.id !== 'review' || state!.rounds > 0).map((s, i) => <li key={s.id} className={i < at ? 'done' : i === at ? 'now' : 'waiting'}><i aria-hidden="true">{i + 1}</i><span>{tr(s.label)}</span></li>)}
      </ol>}
      <p className="hint">{state!.doing}{state!.look ? ` · ${tr('look')}: ${state!.look.name}` : ''}{state!.chat ? <> · <button type="button" className="link" onClick={() => openChat(state!.chat!)}>{tr('Watch the review')}</button></> : null}</p>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );

  return (
    <section className="produce-start" aria-labelledby="produce-h">
      <h3 id="produce-h">{tr('Produce the whole video from the reference pictures')}</h3>
      <p className="hint">{tr('One action: the look is written from the pictures, every scene is written as a graph and its things\' code in the look, the code they repeat is lifted into the look (saved in the look library for the next video), then a reviewer compares the frames with the pictures and a fixer carries out its comments, for the rounds you pick.')}
        {' '}{tr('About')} {Math.round(drafted * 3.5)} {tr('minutes before the review, a model call or more a minute.')}</p>
      <div className="vfield">
        <span className="field-label">{tr('Review rounds')}<span>{tr('Each round: the reviewer comments, the fixer fixes, the reviewer checks')}</span></span>
        <div className="seg-btns" role="radiogroup" aria-label={tr('Review rounds')}>
          {Array.from({ length: LOOP_ROUNDS + 1 }, (_, n) => <button key={n} type="button" role="radio" aria-checked={rounds === n} onClick={() => setRounds(n)}>{n === 0 ? tr('No review') : n}</button>)}
        </div>
      </div>
      <div className="actions">
        <button type="button" className="go" disabled={!!why} title={why || undefined} onClick={start}>{state ? tr('Produce again (carries on)') : tr('Produce the video')}</button>
      </div>
      <EngineNote choice={choice} quiet />
      {state && state.status !== 'running' && <div className={`produce-last ${state.status}`}>
        <p className={state.status === 'failed' ? 'error' : 'hint'}>{state.doing}{state.ended ? ` · ${took((state.ended - state.started) / 1000)}` : ''}</p>
        {lifted && <p className="hint">{lifted}</p>}
        {!!state.failed.length && <details className="hint"><summary>{state.failed.length} {tr('left to look at')}</summary><ul>{state.failed.map((f, i) => <li key={i}><b>{f.what}</b>: {f.error}</li>)}</ul></details>}
        {state.chat && <button type="button" className="link" onClick={() => openChat(state.chat!)}>{tr('Open the review chat')}</button>}
      </div>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
