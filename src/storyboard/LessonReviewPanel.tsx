// The Lesson workspace's Review panel: the visual review of the lesson's steps (lesson-review.ts), on the engine chosen
// in the top bar. Run it on the step open or on all of them; each step's latest review reads here, and its faults are
// the lesson's comments under "Visual review" (the Comments panel hands them to the agent, answers or resolves them).
import { useEffect, useState } from 'react';
import { lang, tr } from '../i18n/index.ts';
import { lessonReviewApi } from './api.ts';
import { EngineNote, useEngine } from './engine.tsx';
import type { LessonReviewStatus } from './lesson-review.ts';
import type { StoryboardDoc } from './types.ts';

/** What the panel's toggle shows: a review at work, and the faults its latest reviews found. */
export interface LessonReviewSummary { running: boolean; issues: number }
const ENGINE_NAME: Record<string, string> = { claude: 'Claude', codex: 'Codex', gemini: 'Gemini', ollama: 'Local' };

export default function LessonReviewPanel({ doc, steps, step, onOpen, onStatus, onComments }: {
  doc: StoryboardDoc;
  /** The lesson's steps a learner meets, in order. */
  steps: { id: string; title: string }[];
  /** The step the learner is on. */
  step: string;
  /** Open a step with these knobs' stops. */
  onOpen(step: string, knobs: Record<string, string>): void;
  onStatus?(summary: LessonReviewSummary): void;
  /** Open the Comments panel, where the review's faults are handed on. */
  onComments(): void;
}) {
  const choice = useEngine({ tools: false });
  const [status, setStatus] = useState<LessonReviewStatus | null>(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [now, setNow] = useState(Date.now());
  useEffect(() => {
    let active = true, timer: ReturnType<typeof setTimeout>;
    setStatus(null);
    const poll = async () => {
      try { const next = await lessonReviewApi.status(doc.id); if (active) setStatus(next); }
      catch (e) { if (active) setError((e as Error).message); }
      if (active) timer = setTimeout(poll, 2500);
    };
    void poll();
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => { active = false; clearTimeout(timer); clearInterval(clock); };
  }, [doc.id]);
  const job = status?.job, last = status?.last, reviews = (status?.reviews ?? []).filter(r => steps.some(s => s.id === r.step));
  const issues = reviews.reduce((n, r) => n + r.issues.length, 0), running = !!job || busy;
  useEffect(() => { onStatus?.({ running, issues }); }, [running, issues]);

  const run = async (ids: string[]) => {
    setBusy(true); setError('');
    try {
      await lessonReviewApi.start(doc.id, { steps: ids, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });
      setStatus(await lessonReviewApi.status(doc.id));
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const stop = async () => {
    setBusy(true);
    try { await lessonReviewApi.cancel(doc.id); setStatus(await lessonReviewApi.status(doc.id)); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const at = steps.findIndex(s => s.id === step), title = (id: string) => steps.find(s => s.id === id)?.title ?? id;
  return <div className="visual-review sections">
    <p className="hint">{tr('Each step is opened as a learner meets it and photographed, as it opens and with each knob at its far stop, plain and in the Overlap view. A reviewer who sees those pictures and what the view measured says what is broken on screen: words on a thing or across an edge, things cut off or cramped, labels that cannot be read. Each fault becomes a comment on its step and spot.')}</p>
    <EngineNote choice={choice} />
    {choice.engine === 'ollama' && <p className="hint">{tr('The steps are pictures: a local model reviews them only if it reads images.')}</p>}
    <div className="actions">
      {job ? <button className="go stop" disabled={busy} onClick={stop}>{tr('Stop review')}</button> : <>
        <button className="go" disabled={busy || !status || !choice.ready || at < 0} onClick={() => run([step])}>{tr('Review step')} {at + 1}</button>
        <button className="quiet" disabled={busy || !status || !choice.ready || !steps.length} onClick={() => run(steps.map(s => s.id))}>{tr('Review all')} {steps.length} {tr('steps')}</button>
      </>}
    </div>
    {job && <p className="hint" role="status">{ENGINE_NAME[job.engine] ?? job.engine} {job.model} · {job.done} / {job.total} {tr('reviewed ·')} {job.step ? title(job.step) : tr('Starting')} · {job.phase} · {Math.max(0, Math.floor((now - job.started) / 1000))} {tr('s elapsed · last update')} {Math.max(0, Math.floor((now - job.updated) / 1000))} {tr('s ago')}</p>}
    {!job && last && <p className="hint">{last.phase}: {last.done} {tr('of')} {last.total} {tr('steps reviewed.')}</p>}
    {(job ?? last)?.failed.map((f, i) => <p className="error" key={i}>{title(f.step)}: {f.error}</p>)}
    {error && <p className="error" role="alert">{error}</p>}
    <p className="field-label review-count">{reviews.length} {tr('of')} {steps.length} {tr('steps reviewed')}{!!issues && <> · <button type="button" className="link" onClick={onComments}>{tr('their faults are in Comments')}</button></>}</p>
    {steps.flatMap((s, i) => {
      const r = reviews.find(x => x.step === s.id);
      if (!r) return [];
      return [<details key={s.id} className="review-scene" open={s.id === step}>
        <summary><span className="review-scene-title">{tr('Step')} {i + 1} · {s.title}</span>
          <span className={`status-pill ${r.issues.length ? 'warning' : 'ready'}`}>{r.issues.length ? `${r.issues.length} ${r.issues.length === 1 ? tr('issue') : tr('issues')}` : tr('No issues')}</span></summary>
        <p className="hint">{ENGINE_NAME[r.engine] ?? r.engine} · {r.model} · {new Date(r.at).toLocaleString(lang)}</p>
        <p className="review-summary">{r.summary}</p>
        {!!r.issues.length && <ul className="chips">{r.issues.map((issue, k) => <li key={k} className={`chip issue ${issue.severity}`}>
          <button type="button" className="moment-time" title={tr('Open the lesson in the state this was seen in')} onClick={() => onOpen(s.id, r.states[issue.state] ?? {})}>{tr('Open')}</button>
          <span className="chip-text"><span className={`badge ${issue.severity === 'must' ? 'err' : issue.severity === 'should' ? 'warn' : ''}`}>{issue.severity}</span> {issue.problem}
            {issue.fix && <span className="issue-fix"><b>{tr('Suggested fix:')}</b> {issue.fix}</span>}</span>
        </li>)}</ul>}
        {r.measured.some(Boolean) && <details className="review-measured"><summary className="hint">{tr('What the Overlap view measured')}</summary>
          {r.measured.map((m, k) => <p key={k} className="hint" style={{ whiteSpace: 'pre-wrap' }}>{Object.keys(r.states[k] ?? {}).length ? `${Object.entries(r.states[k]).map(([n, v]) => `${n} ${v}`).join(', ')}: ` : ''}{m}</p>)}</details>}
      </details>];
    })}
  </div>;
}
