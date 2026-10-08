import { tr } from '../i18n/index.ts';
import { useEffect, useState } from 'react';
import { CODEX_DEFAULT_MODEL, CODEX_EFFORTS, CodexCliClient, codexModelsOf, type CodexEffort, type CodexModel } from '../agents/codex.ts';
import { visualReviewApi } from './api.ts';
import { reviewMoments, visualSource, type VisualReviewStatus } from './animatic-review.ts';
import { blockingFrames, drawnInLook, SKETCH_FONTS } from './sketches/index.ts';
import { durationOf, type StoryboardDoc } from './types.ts';
import { useUIState } from './ui-state.tsx';

export default function AnimaticReview({ doc, index, onSeek }: { doc: StoryboardDoc; index: number; onSeek(time: number): void }) {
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
  if (!look) return null;
  const drawn = doc.scenes.filter(s => look.scenes[s.id]?.code);
  const job = status?.job;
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
  const reviews = (status?.reviews ?? []).filter(r => r.look === look.id);
  const latest = drawn.flatMap(s => { const r = reviews.find(r => r.scene === s.id); return r ? [{ scene: s, review: r }] : []; });
  const last = status?.last?.look === look.id ? status.last : null;
  return <section className="shot visual-review" aria-label={tr('Codex animatic review')}>
    <div className="shot-head"><h3>{tr('Review 2D animatics with Codex')}</h3><span className="state">{latest.length} / {drawn.length} {tr('scenes reviewed')}</span></div>
    <p className="hint">{tr('Review the drawings in')} {look.name} {tr('against their narration and storyboard. Codex checks eight sampled frames and the drawing code per scene; it does not watch continuous motion or listen to audio. Reviews suggest fixes without changing your drawings.')}</p>
    <div className="actions">
      <label>{tr('Reviewer model')} <select aria-label={tr('Visual reviewer model')} value={model} disabled={busy || !!job} onChange={e => setModel(e.target.value)}>
        {!models.some(m => m.id === model) && <option value={model}>{model}</option>}
        {models.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
      </select></label>
      <label>{tr('Effort')} <select aria-label={tr('Visual reviewer effort')} value={effort} disabled={busy || !!job} onChange={e => setEffort(e.target.value as CodexEffort)}>
        {CODEX_EFFORTS.map(e => <option key={e}>{e}</option>)}
      </select></label>
      <button className="go" disabled={busy || !!job || !status || !look.scenes[scene.id]?.code} onClick={() => run([scene.id])}>{tr('Review selected scene')}</button>
      <button disabled={busy || !!job || !status || !drawn.length} onClick={() => run(drawn.map(s => s.id))}>{tr('Review all')} {drawn.length} {tr('rendered scenes')}</button>
      {job && <button disabled={busy} onClick={stop}>{tr('Stop review')}</button>}
    </div>
    {busy && !job && <p role="status">{tr('Preparing rendered frames…')}</p>}
    {job && <p role="status">{job.done} / {job.total} {tr('reviewed ·')} {doc.scenes.find(s => s.id === job.scene)?.title ?? tr('Starting')} · {job.phase} · {Math.max(0, Math.floor((now - job.started) / 1000))} {tr('s elapsed · last update')} {Math.max(0, Math.floor((now - job.updated) / 1000))} {tr('s ago')}</p>}
    {!job && last && <p className="hint">{last.phase}: {last.done} {tr('of')} {last.total} {tr('scenes reviewed.')}</p>}
    {(job ?? last)?.failed.map((f, i) => <p className="error" key={i}>{doc.scenes.find(s => s.id === f.scene)?.title}: {f.error}</p>)}
    {error && <p className="error" role="alert">{error}</p>}
    {latest.map(({ scene: s, review: r }) => {
      const stale = r.hash !== visualSource(doc, look.id, s.id).hash;
      return <details key={r.id} open={s.id === scene.id}>
        <summary>{s.title} · {r.issues.length ? `${r.issues.length} issue${r.issues.length === 1 ? '' : 's'}` : tr('No issues found in sampled frames')}{stale ? tr(' · Out of date') : ''}</summary>
        <p className="hint">{tr('Codex ·')} {r.model} · {new Date(r.at).toLocaleString()}{stale && tr(' · The drawing or plan changed; review this scene again.')}</p>
        <p>{r.summary}</p>
        <ul>{r.issues.map((issue, i) => <li key={i}>
          <button className="link" onClick={() => onSeek(s.start + Math.min(issue.at, durationOf(s) - .01))}>{issue.at.toFixed(1)} s</button>{' '}<span className="badge">{issue.severity}</span>{' '}{issue.problem}
          <p><b>{tr('Suggested fix:')}</b> {issue.fix}</p>
        </li>)}</ul>
      </details>;
    })}
  </section>;
}
