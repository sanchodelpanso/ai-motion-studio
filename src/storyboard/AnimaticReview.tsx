import { tr } from '../i18n/index.ts';
import { useEffect, useState } from 'react';
import { CODEX_DEFAULT_MODEL, CODEX_EFFORTS, CodexCliClient, codexModelsOf, type CodexEffort, type CodexModel } from '../agents/codex.ts';
import { visualReviewApi } from './api.ts';
import { reviewMoments, visualSource, type VisualReviewStatus } from './animatic-review.ts';
import { Cell } from './Sections.tsx';
import { blockingFrames, drawnInLook, SKETCH_FONTS } from './sketches/index.ts';
import { durationOf, pad2, type StoryboardDoc } from './types.ts';
import { useUIState } from './ui-state.tsx';

/** What the review panel's toggle and a scene's header show: Codex at work, and the issues its latest reviews found. */
export interface ReviewSummary { running: boolean; issues: number; scenes: Record<string, { issues: number; stale: boolean }> }

/** Codex's review of the 2D animatic, in the side panel: run it on a scene or all of them, and read what it found. */
export default function AnimaticReview({ doc, index, onSeek, onOpenScene, onStatus }: {
  doc: StoryboardDoc; index: number; onSeek(time: number): void;
  /** Open a scene in the workspace's Selected scene. */
  onOpenScene(index: number): void;
  onStatus?(summary: ReviewSummary): void;
}) {
  const [status, setStatus] = useState<VisualReviewStatus | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [model, setModel] = useUIState(doc.id, 'visual-review.model', CODEX_DEFAULT_MODEL);
  const [effort, setEffort] = useUIState<CodexEffort>(doc.id, 'visual-review.effort', 'medium', v => CODEX_EFFORTS.includes(v));
  const [models, setModels] = useState<readonly CodexModel[]>(codexModelsOf());
  const look = doc.looks2d?.find(l => l.id === doc.look2d), scene = doc.scenes[index];
  useEffect(() => {
    let active = true;
    new CodexCliClient().status().then(s => { if (active) setModels(codexModelsOf(s)); }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true, timer: ReturnType<typeof setTimeout>;
    setStatus(null);
    const poll = async () => {
      try { const next = await visualReviewApi.status(doc.id); if (active) setStatus(next); }
      catch (e) { if (active) setError((e as Error).message); }
      if (active) timer = setTimeout(poll, 2500);
    };
    void poll();
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => { active = false; clearTimeout(timer); clearInterval(clock); };
  }, [doc.id]);

  const drawn = look ? doc.scenes.filter(s => look.scenes[s.id]?.code) : [];
  const job = status?.job;
  const reviews = look ? (status?.reviews ?? []).filter(r => r.look === look.id) : [];
  const latest = drawn.flatMap(s => { const r = reviews.find(r => r.scene === s.id); return r ? [{ scene: s, review: r, stale: r.hash !== visualSource(doc, look!.id, s.id).hash }] : []; });
  const summary: ReviewSummary = {
    running: !!job || busy,
    issues: latest.reduce((n, x) => n + (x.stale ? 0 : x.review.issues.length), 0),
    scenes: Object.fromEntries(latest.map(x => [x.scene.id, { issues: x.review.issues.length, stale: x.stale }])),
  };
  const key = JSON.stringify(summary);
  useEffect(() => { onStatus?.(summary); }, [key]);
  if (!look) return null;

  const run = async (ids: string[]) => {
    setBusy(true); setError('');
    try {
      await Promise.all(SKETCH_FONTS.map(font => document.fonts.load(font)));
      const shown = drawnInLook(doc, look);
      const scenes = ids.map(id => {
        const i = doc.scenes.findIndex(s => s.id === id), s = doc.scenes[i], at = reviewMoments(durationOf(s));
        return { id, hash: visualSource(doc, look.id, id).hash, at, frames: blockingFrames(shown, i, at.map(t => t / durationOf(s)), 960, 'image/jpeg', false, true) };
      });
      const request = { look: look.id, scenes, model, effort };
      if (JSON.stringify(request).length > 24_000_000) throw new Error('These frames are too large for one review. Review the selected scenes individually.');
      await visualReviewApi.start(doc.id, request);
      setStatus(await visualReviewApi.status(doc.id));
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  const stop = async () => {
    setBusy(true);
    try { await visualReviewApi.cancel(doc.id); setStatus(await visualReviewApi.status(doc.id)); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  const last = status?.last?.look === look.id ? status.last : null;
  return <div className="visual-review sections">
    <p className="hint">{tr('Review the drawings in')} {look.name} {tr('against their narration and storyboard. Codex checks eight sampled frames and the drawing code per scene; it does not watch continuous motion or listen to audio. Reviews suggest fixes without changing your drawings.')}</p>
    <div className="points-grid">
      <Cell label="Reviewer model" tip="The Codex model that reviews the frames">
        <select aria-label={tr('Visual reviewer model')} value={model} disabled={busy || !!job} onChange={e => setModel(e.target.value)}>
          {!models.some(m => m.id === model) && <option value={model}>{model}</option>}
          {models.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </Cell>
      <Cell label="Effort" tip="How long Codex thinks about each scene">
        <select aria-label={tr('Visual reviewer effort')} value={effort} disabled={busy || !!job} onChange={e => setEffort(e.target.value as CodexEffort)}>
          {CODEX_EFFORTS.map(e => <option key={e}>{e}</option>)}
        </select>
      </Cell>
    </div>
    <div className="actions">
      {job ? <button className="go stop" disabled={busy} onClick={stop}>{tr('Stop review')}</button> : <>
        <button className="go" disabled={busy || !status || !look.scenes[scene.id]?.code} onClick={() => run([scene.id])}>{tr('Review scene')} {pad2(index + 1)}</button>
        <button className="quiet" disabled={busy || !status || !drawn.length} onClick={() => run(drawn.map(s => s.id))}>{tr('Review all')} {drawn.length} {tr('drawn scenes')}</button>
      </>}
    </div>
    {busy && !job && <p className="hint" role="status">{tr('Preparing rendered frames…')}</p>}
    {job && <p className="hint" role="status">{job.done} / {job.total} {tr('reviewed ·')} {doc.scenes.find(s => s.id === job.scene)?.title ?? tr('Starting')} · {job.phase} · {Math.max(0, Math.floor((now - job.started) / 1000))} {tr('s elapsed · last update')} {Math.max(0, Math.floor((now - job.updated) / 1000))} {tr('s ago')}</p>}
    {!job && last && <p className="hint">{last.phase}: {last.done} {tr('of')} {last.total} {tr('scenes reviewed.')}</p>}
    {(job ?? last)?.failed.map((f, i) => <p className="error" key={i}>{doc.scenes.find(s => s.id === f.scene)?.title}: {f.error}</p>)}
    {error && <p className="error" role="alert">{error}</p>}
    <p className="field-label review-count">{latest.length} {tr('of')} {drawn.length} {tr('drawn scenes reviewed')}</p>
    {latest.map(({ scene: s, review: r, stale }) => {
      const i = doc.scenes.indexOf(s);
      return <details key={r.id} className="review-scene" open={s.id === scene.id}>
        <summary><span className="review-scene-title">{tr('SC')} {pad2(i + 1)} · {s.title}</span>
          <span className={`status-pill ${stale ? 'muted' : r.issues.length ? 'warning' : 'ready'}`}>{stale ? tr('Out of date') : r.issues.length ? `${r.issues.length} ${r.issues.length === 1 ? tr('issue') : tr('issues')}` : tr('No issues')}</span></summary>
        <p className="hint">{tr('Codex ·')} {r.model} · {new Date(r.at).toLocaleString()}{stale && tr(' · The drawing or plan changed; review this scene again.')}</p>
        <p className="review-summary">{r.summary}</p>
        {!!r.issues.length && <ul className="chips">{r.issues.map((issue, k) => <li key={k} className={`chip issue ${issue.severity}`}>
          <button type="button" className="moment-time" title={tr('Watch this moment in the player')} onClick={() => onSeek(s.start + Math.min(issue.at, durationOf(s) - .01))}>{issue.at.toFixed(1)} s</button>
          <span className="chip-text"><span className={`badge ${issue.severity === 'must' ? 'err' : issue.severity === 'should' ? 'warn' : ''}`}>{issue.severity}</span> {issue.problem}
            <span className="issue-fix"><b>{tr('Suggested fix:')}</b> {issue.fix}</span></span>
        </li>)}</ul>}
        {s.id !== scene.id && <button type="button" className="link" onClick={() => onOpenScene(i)}>{tr('Open scene')} {pad2(i + 1)}</button>}
      </details>;
    })}
  </div>;
}
