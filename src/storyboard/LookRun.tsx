// A 2D look run, as it goes and after it stopped with work left: the steps it goes through and the one it is on,
// each scene's state and what its model call is doing now, what has happened so far, and Pause, Stop and Continue.
// The run is in the API process (tools/look2d-job.ts), which keeps its record on disk: a paused, stopped or cut-off
// run is carried on from what it saved. Shown wherever a look is drawn (Look & style, the 2D animatic).
import { lang, tr } from '../i18n/index.ts';
import { Check, Pause, SquareTerminal } from 'lucide-react';
import { andSpend } from '../agents/spend.ts';
import { useEffect, useState } from 'react';
import type { Look2DJob, Look2DLive, Look2DPaused, ShotEngine } from './api.ts';
import type { Look2DRun } from './Look2D.tsx';
import { took, usd } from './run-state.tsx';
import { pad2, type StoryboardDoc } from './types.ts';
import { RunUse } from './meters.tsx';

type Phase = Look2DJob['phase'];
const STEP: Record<Phase, string> = { setup: 'Setup', direction: 'Direction', style: 'Style', objects: 'Objects', scenes: 'Scenes', connect: 'Cuts' };
const STEP_DOES: Record<Phase, string> = {
  setup: 'One model call decides how the look shows the things these scenes show and how the scenes are framed, and writes helpers for them on the look\'s own style.',
  direction: 'A director decides, from the explanation, how the look shows each thing and each scene. One model call.',
  style: 'The look is written as drawing code for this video. One model call.',
  objects: 'The things this video talks about are made as objects in the look, so every scene places the same ones. One model call.',
  scenes: 'Each scene is drawn in the look: a model call each, a few at once. Each is saved as it lands.',
  connect: 'Cuts that carry something over are connected, one after another.',
};
const WHY: Record<Look2DPaused['why'], string> = { paused: 'Paused', stopped: 'Stopped', limit: 'Paused: usage limit', failed: 'Ended with scenes left', interrupted: 'Cut off' };
const kilo = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
const engineName = (engine: string) => engine === 'claude' ? 'Claude' : engine === 'codex' ? 'Codex' : engine === 'gemini' ? 'Gemini' : engine;

/** What a run does, in a few words. */
export function runTitle(kind: Look2DJob['kind'], name: string) {
  return `${kind === 'try' ? tr('Trying') : kind === 'produce' ? tr('Producing the video in') : kind === 'fix' ? tr('Fixing notes in') : kind === 'connect' ? tr('Connecting cuts in') : kind === 'restyle' ? tr('Changing a thing in') : tr('Drawing scenes in')} “${name}”`;
}

/** What a model call in hand is doing: "thinking · 2.1k chars · try 2 · 48s". */
function liveLine(live: Look2DLive | undefined, now: number) {
  if (!live) return tr('checking and saving');
  const what = live.state === 'thinking' ? tr('thinking') : live.state === 'writing' ? tr('writing') : tr('waiting for the model');
  return [what, live.chars ? `${kilo(live.chars)} ${tr('chars')}` : '', live.attempt > 1 ? `${tr('try')} ${live.attempt}` : '', took(Math.max(0, (now - live.since) / 1000))].filter(Boolean).join(' · ');
}

/** How far a run is, 0 to 1: each one-call step counts as a scene's worth. */
function shareOf(plan: Phase[], phase: Phase, scenes: number, done: number, failed: number) {
  const at = Math.max(0, plan.indexOf(phase));
  const units = plan.reduce((sum, p) => sum + (p === 'scenes' ? Math.max(1, scenes) : 1), 0);
  const past = plan.slice(0, at).reduce((sum, p) => sum + (p === 'scenes' ? Math.max(1, scenes) : 1), 0);
  return Math.min(1, (past + (phase === 'scenes' ? Math.min(scenes, done + failed) : 0)) / Math.max(1, units));
}

function Steps({ plan, phase, ended, scenes, done }: { plan: Phase[]; phase: Phase; ended?: boolean; scenes: number; done: number }) {
  const at = plan.indexOf(phase);
  return <ol className="run-steps" aria-label={tr('The steps of this run')}>
    {plan.map((p, i) => {
      const state = i < at ? 'done' : i === at ? (ended ? 'held' : 'now') : 'waiting';
      return <li key={p} className={state} title={STEP_DOES[p]} aria-current={state === 'now' ? 'step' : undefined}>
        <i aria-hidden="true">{state === 'done' ? <Check className="glyph" /> : i + 1}</i>
        <span>{tr(STEP[p])}{p === 'scenes' && scenes ? ` ${done}/${scenes}` : ''}</span>
      </li>;
    })}
  </ol>;
}

function SceneChips({ doc, scenes, done, drawing, failed }: { doc: StoryboardDoc; scenes: string[]; done: string[]; drawing: string[]; failed: string[] }) {
  if (scenes.length < 2) return null;
  const n = (id: string) => pad2(doc.scenes.findIndex(s => s.id === id) + 1);
  return <ol className="activity-scenes" aria-label={tr('Its scenes')}>
    {scenes.map(id => {
      const state = failed.includes(id) ? 'failed' : done.includes(id) ? 'ok' : drawing.includes(id) ? 'running' : 'waiting';
      const title = doc.scenes.find(s => s.id === id)?.title ?? id;
      return <li key={id} className={state} title={`SC ${n(id)} ${title}: ${state === 'ok' ? tr('drawn') : state === 'running' ? tr('being drawn now') : state === 'failed' ? tr('could not be drawn') : tr('waiting')}`}>SC {n(id)}</li>;
    })}
  </ol>;
}

/** Opens this storyboard's own Dev view (its Technical details tab): the run's log and each model call's input, thinking and output. */
function DevLink() {
  // The tab is the page's own control for it; outside a storyboard page there is only the Dev page for everything.
  const open = () => { const tab = document.getElementById('workspace-tab-technical'); if (tab) tab.click(); else window.open('/dev.html', '_blank'); };
  return <button type="button" className="icon-link" onClick={open} aria-label={tr('Details in this storyboard\'s Technical details tab')}
    title={tr('Details for this storyboard (Technical details tab): what the run has done so far, and each model call\'s input, thinking and output')}>
    <SquareTerminal />
  </button>;
}

interface Props {
  doc: StoryboardDoc;
  run: Look2DRun;
  /** The engine chosen on the page now: a run that stopped can be carried on with it instead of its own. */
  engine?: { engine: ShotEngine; model: string; effort?: string; ready: boolean };
  /** Only a run on this look (a Look2D id). */
  look?: string;
}

/** The look runs on this storyboard: each going (tries side by side), or the one stopped with work left. Nothing when there is neither. */
export function LookRunPanel({ doc, run, engine, look }: Props) {
  const going = run.jobs.filter(j => !look || j.look === look);
  // Pausing (to carry on later) is for the run that started alone: one started beside it is stopped instead.
  if (going.length) return <>{going.map(job => <RunningPanel key={job.id} doc={doc} run={run} job={job} pausable={job.resumable} />)}</>;
  return <HeldPanel doc={doc} run={run} engine={engine} look={look} />;
}

/** One run going: its steps, what is in hand, and stopping it (pausing too, for the run that started alone). */
function RunningPanel({ doc, run, job, pausable }: { doc: StoryboardDoc; run: Look2DRun; job: Look2DJob; pausable: boolean }) {
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  const [asking, setAsking] = useState('');
  useEffect(() => {
    if (!job) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);
  const act = async (name: string, work: () => Promise<unknown>) => {
    setError(''); setAsking(name);
    try { await work(); } catch (e) { setError((e as Error).message); } finally { setAsking(''); }
  };
  {
    const failed = job.failed.map(f => f.scene), part = shareOf(job.plan, job.phase, job.scenes.length, job.done.length, failed.length);
    const sc = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
    // What is in hand: the phase's one call (direction, style, objects), or each scene being drawn.
    const inHand = job.phase === 'scenes' || job.phase === 'connect'
      ? job.drawing.map(id => ({ key: id, label: `${sc(id)} ${doc.scenes.find(s => s.id === id)?.title ?? ''}`.trim(), live: job.live[id] }))
      : [{ key: job.phase, label: tr(STEP[job.phase]), live: job.live[job.phase] }];
    return <section className={`run-panel${job.pausing ? ' pausing' : ''}`} aria-label={tr('The run going now')}>
      <div className="run-head">
        <i className="dot" aria-hidden="true" />
        <b>{runTitle(job.kind, job.name)}</b>
        <span className="badge">{job.pausing ? tr('Pausing…') : tr('Running')}</span>
        <span className="mono run-meta" role="status">{Math.round(part * 100)}% · {took((now - job.started) / 1000)} · {engineName(job.engine)} {job.model}{andSpend(job.cost, job.usage)}<RunUse from={job.started} />{job.repairs ? ` · ${job.repairs} ${tr('sent back to fix')}` : ''}</span>
        <span className="run-buttons">
          <DevLink />
          {pausable && <button className="quiet" disabled={!!job.pausing || !!asking} onClick={() => act('pause', run.pause)}
            title={tr('The scenes being drawn now finish and are saved; nothing new starts. Continue it whenever you like.')}>{job.pausing ? tr('Pausing…') : tr('Pause')}</button>}
          <button className="go stop" disabled={!!asking} onClick={() => act('stop', () => run.cancel(job.id))}
            title={pausable ? tr('Ends the calls in hand now: what they were drawing is lost, everything saved is kept. It can still be continued.') : tr('Ends it now. What was saved is kept.')}>{tr('Stop')}</button>
        </span>
      </div>
      <Steps plan={job.plan} phase={job.phase} scenes={job.scenes.length} done={job.done.length} />
      <div className="activity-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}><i style={{ width: `${part * 100}%` }} /></div>
      <p className="hint">{STEP_DOES[job.phase]}{job.queued ? ` ${tr('Then')} ${job.queued} ${tr('more looks are tried.')}` : ''}</p>
      {!!inHand.length && <ul className="run-hand" aria-label={tr('In hand now')}>
        {inHand.map(h => <li key={h.key}><i className="dot" aria-hidden="true" /><b>{h.label}</b><span className="mono">{liveLine(h.live, now)}</span></li>)}
      </ul>}
      {job.pausing && <p className="hint" role="status">{job.drawing.length ? `${tr('Finishing')} ${job.drawing.map(sc).join(', ')}, ${tr('then it pauses. Nothing new is started.')}` : tr('It pauses when the call in hand ends.')}</p>}
      <SceneChips doc={doc} scenes={job.scenes} done={job.done} drawing={job.drawing} failed={failed} />
      {!!job.failed.length && <ul className="activity-failures">{job.failed.slice(0, 4).map(f => <li key={f.scene}><b>{sc(f.scene)}</b> {f.error}</li>)}</ul>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>;
  }
}

/** The run that ended with work left: carried on, with its engine or the one chosen now, or dismissed. */
function HeldPanel({ doc, run, engine, look }: Props) {
  const { paused } = run;
  const [error, setError] = useState('');
  const [asking, setAsking] = useState('');
  useEffect(() => { setError(''); setAsking(''); }, [paused?.id, paused?.at]);
  const act = async (name: string, work: () => Promise<unknown>) => {
    setError(''); setAsking(name);
    try { await work(); } catch (e) { setError((e as Error).message); } finally { setAsking(''); }
  };
  if (paused && (!look || paused.look === look)) {
    const left = paused.scenes.filter(id => !paused.done.includes(id)).length, failed = paused.failed.map(f => f.scene);
    const other = engine && engine.ready && (engine.engine !== paused.engine || engine.model !== paused.model) ? engine : null;
    const leftLine = left ? `${left} ${left === 1 ? tr('scene left') : tr('scenes left')}` : paused.plan.includes('connect') ? tr('the cuts left to connect') : tr('nothing left to draw');
    return <section className={`run-panel held ${paused.why}`} aria-label={tr('A run waiting to be continued')}>
      <div className="run-head">
        <i className="mark" aria-hidden="true"><Pause className="glyph" /></i>
        <b>{runTitle(paused.kind, paused.name)}</b>
        <span className="badge warn">{tr(WHY[paused.why])}</span>
        <span className="mono run-meta">{paused.done.length}/{paused.scenes.length} {tr('scenes drawn')} · {leftLine} · {new Date(paused.at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}{andSpend(paused.cost, paused.usage)}</span>
        <span className="run-buttons"><DevLink /></span>
      </div>
      <Steps plan={paused.plan} phase={paused.phase} ended scenes={paused.scenes.length} done={paused.done.length} />
      <div className="activity-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(shareOf(paused.plan, paused.phase, paused.scenes.length, paused.done.length, 0) * 100)}><i style={{ width: `${shareOf(paused.plan, paused.phase, paused.scenes.length, paused.done.length, 0) * 100}%` }} /></div>
      {paused.reason && <p className={paused.why === 'failed' ? 'error' : 'hint'}>{paused.reason}</p>}
      <SceneChips doc={doc} scenes={paused.scenes} done={paused.done} drawing={[]} failed={failed} />
      <div className="actions">
        <button className="go" disabled={!!asking} onClick={() => act('resume', () => run.resume())}
          title={tr('Carries on from what was saved: the direction, the style and every scene drawn are kept; only what is left is done.')}>
          {paused.why === 'failed' ? tr('Try what is left again') : tr('Continue')} · {engineName(paused.engine)} {paused.model}</button>
        {other && <button className="quiet" disabled={!!asking} onClick={() => act('resume', () => run.resume({ engine: other.engine, model: other.model, ...(other.effort && { effort: other.effort }) }))}
          title={tr('Carries on with the engine chosen on this page now.')}>{tr('Continue with')} {engineName(other.engine)} {other.model}</button>}
        <button className="quiet" disabled={!!asking} onClick={() => act('discard', run.discard)} title={tr('Forgets this run. Everything it drew stays on the storyboard.')}>{tr('Dismiss')}</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </section>;
  }
  return null;
}
