import { lang, tr } from '../i18n/index.ts';
import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { visualReviewApi } from './api.ts';
import { AREA_LABEL, REVIEW_AREAS, reviewMoments, visualSource, type VisualReview, type VisualReviewStatus } from './animatic-review.ts';
import { EngineNote, useEngine } from './engine.tsx';
import { blockingFrames, SKETCH_FONTS, videoInLook } from './sketches/index.ts';
import { durationOf, pad2, sceneLookOf, type StoryboardDoc } from './types.ts';

/** What the review panel's toggle and a scene's header show: a review at work, and the issues its latest reviews found. */
export interface ReviewSummary { running: boolean; issues: number; scenes: Record<string, { issues: number; stale: boolean }> }

const ENGINE_NAME: Record<string, string> = { claude: 'Claude', codex: 'Codex', gemini: 'Gemini', ollama: 'Ollama' };

/** What the first-time viewer took from the scene, before being told what it was for. */
function ColdRead({ review, onSeek }: { review: VisualReview; onSeek(at: number): void }) {
  const c = review.cold;
  if (!c) return null;
  return <div className="review-area review-cold">
    <p className="field-label">{tr('A first-time viewer\'s read')}<span>{tr('before being told what the scene is for')}</span></p>
    <p><b>{tr('Took away:')}</b> {c.understood}</p>
    <p><b>{tr('The problem, as they saw it:')}</b> {c.problem}</p>
    {!!c.questions.length && <><p><b>{tr('Left wondering:')}</b></p><ul>{c.questions.map((q, k) => <li key={k}>{q}</li>)}</ul></>}
    {!!c.lost.length && <><p><b>{tr('Got lost:')}</b></p><ul>{c.lost.map((l, k) => <li key={k}>
      <button type="button" className="moment-time" title={tr('Watch this moment in the player')} onClick={() => onSeek(l.at)}>{l.at.toFixed(1)} s</button> {l.why}
    </li>)}</ul></>}
  </div>;
}

/** One specialist's checklist from a review: each check passed or not, with what was seen. */
function Checks({ review }: { review: VisualReview }) {
  if (!review.checks?.length) return null;
  return <div className="review-checks">
    {REVIEW_AREAS.map(area => {
      const checks = review.checks!.filter(c => c.area === area), failed = checks.filter(c => !c.ok).length;
      return <div key={area} className="review-area">
        <p className="field-label">{tr(AREA_LABEL[area])}<span>{failed ? `${failed} ${tr('of')} ${checks.length} ${tr('checks failed')}` : tr('every check passed')}</span></p>
        <ul className="review-check-list">{checks.map(c => <li key={c.check} className={c.ok ? 'ok' : 'failed'}>
          <span className="review-check-mark" aria-label={c.ok ? tr('Passed') : tr('Failed')}>{c.ok ? <Check className="glyph" /> : <X className="glyph" />}</span>
          <span><b>{tr(c.check)}</b> {c.note}</span>
        </li>)}</ul>
      </div>;
    })}
  </div>;
}

/**
 * The specialists' review of the 2D animatic, in the side panel, on the engine chosen in the top bar: an art director
 * on how each scene looks and an educator on how clearly it explains. Run it on a scene or all of them, and read what
 * they found. Each scene is reviewed in the look it is drawn in.
 */
export default function AnimaticReview({ doc, index, onSeek, onOpenScene, onStatus }: {
  doc: StoryboardDoc; index: number; onSeek(time: number): void;
  /** Open a scene in the workspace's Selected scene. */
  onOpenScene(index: number): void;
  onStatus?(summary: ReviewSummary): void;
}) {
  const choice = useEngine({ tools: false });
  const [status, setStatus] = useState<VisualReviewStatus | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const look = doc.looks2d?.find(l => l.id === doc.look2d), scene = doc.scenes[index];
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

  // Each scene in the look it is drawn in: its own, or the video's.
  const lookOf = (id: string) => sceneLookOf(doc, id);
  const drawn = look ? doc.scenes.filter(s => lookOf(s.id)?.scenes[s.id]?.code) : [];
  const job = status?.job;
  const latest = drawn.flatMap(s => {
    const l = lookOf(s.id)!, r = (status?.reviews ?? []).find(r => r.scene === s.id && r.look === l.id);
    return r ? [{ scene: s, review: r, stale: r.hash !== visualSource(doc, l.id, s.id).hash }] : [];
  });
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
      const shown = videoInLook(doc)!;
      const scenes = ids.map(id => {
        const i = doc.scenes.findIndex(s => s.id === id), s = doc.scenes[i], at = reviewMoments(durationOf(s)), l = lookOf(id)!;
        return { id, ...(l.id !== look.id && { look: l.id }), hash: visualSource(doc, l.id, id).hash, at, frames: blockingFrames(shown, i, at.map(t => t / durationOf(s)), 960, 'image/jpeg', false, true) };
      });
      const request = { look: look.id, scenes, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };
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
  const here = lookOf(scene.id);
  return <div className="visual-review sections">
    <p className="hint">{tr('Each drawn scene is first watched cold: a first-time viewer of this audience sees eight sampled frames with the timed narration, and nothing of the plan, and says what it told them, what problem it posed and where they got lost. Then, told what the scene was for, an art director judges how it looks and an educator judges the gap. They see frames, not continuous motion, and read the narration rather than hear it. Reviews suggest fixes without changing your drawings.')}</p>
    <EngineNote choice={choice} />
    {choice.engine === 'ollama' && <p className="hint">{tr('The frames are pictures: an Ollama model reviews them only if it reads images.')}</p>}
    <div className="actions">
      {job ? <button className="go stop" disabled={busy} onClick={stop}>{tr('Stop review')}</button> : <>
        <button className="go" disabled={busy || !status || !choice.ready || !here?.scenes[scene.id]?.code} onClick={() => run([scene.id])}>{tr('Review scene')} {pad2(index + 1)}</button>
        <button className="quiet" disabled={busy || !status || !choice.ready || !drawn.length} onClick={() => run(drawn.map(s => s.id))}>{tr('Review all')} {drawn.length} {tr('drawn scenes')}</button>
      </>}
    </div>
    {busy && !job && <p className="hint" role="status">{tr('Preparing rendered frames…')}</p>}
    {job && <p className="hint" role="status">{job.engine ? `${ENGINE_NAME[job.engine] ?? job.engine} ${job.model} · ` : ''}{job.done} / {job.total} {tr('reviewed ·')} {doc.scenes.find(s => s.id === job.scene)?.title ?? tr('Starting')} · {job.phase} · {Math.max(0, Math.floor((now - job.started) / 1000))} {tr('s elapsed · last update')} {Math.max(0, Math.floor((now - job.updated) / 1000))} {tr('s ago')}</p>}
    {!job && last && <p className="hint">{last.phase}: {last.done} {tr('of')} {last.total} {tr('scenes reviewed.')}</p>}
    {(job ?? last)?.failed.map((f, i) => <p className="error" key={i}>{doc.scenes.find(s => s.id === f.scene)?.title}: {f.error}</p>)}
    {error && <p className="error" role="alert">{error}</p>}
    <p className="field-label review-count">{latest.length} {tr('of')} {drawn.length} {tr('drawn scenes reviewed')}</p>
    {latest.map(({ scene: s, review: r, stale }) => {
      const i = doc.scenes.indexOf(s), own = lookOf(s.id)!;
      return <details key={r.id} className="review-scene" open={s.id === scene.id}>
        <summary><span className="review-scene-title">{tr('SC')} {pad2(i + 1)} · {s.title}</span>
          <span className={`status-pill ${stale ? 'muted' : r.issues.length ? 'warning' : 'ready'}`}>{stale ? tr('Out of date') : r.issues.length ? `${r.issues.length} ${r.issues.length === 1 ? tr('issue') : tr('issues')}` : tr('No issues')}</span></summary>
        <p className="hint">{ENGINE_NAME[r.engine ?? 'codex'] ?? r.engine} · {r.model} · {new Date(r.at).toLocaleString(lang)}{own.id !== look.id ? ` · ${tr('in')} ${own.name}` : ''}{stale && tr(' · The drawing or plan changed; review this scene again.')}</p>
        <p className="review-summary">{r.summary}</p>
        <ColdRead review={r} onSeek={at => onSeek(s.start + Math.min(at, durationOf(s) - .01))} />
        <Checks review={r} />
        {!!r.issues.length && <ul className="chips">{r.issues.map((issue, k) => <li key={k} className={`chip issue ${issue.severity}`}>
          <button type="button" className="moment-time" title={tr('Watch this moment in the player')} onClick={() => onSeek(s.start + Math.min(issue.at, durationOf(s) - .01))}>{issue.at.toFixed(1)} s</button>
          <span className="chip-text"><span className={`badge ${issue.severity === 'must' ? 'err' : issue.severity === 'should' ? 'warn' : ''}`}>{issue.severity}</span>{issue.area && <span className="badge">{tr(issue.area === 'visuals' ? 'looks' : 'explains')}</span>} {issue.problem}
            <span className="issue-fix"><b>{tr('Suggested fix:')}</b> {issue.fix}</span></span>
        </li>)}</ul>}
        {s.id !== scene.id && <button type="button" className="link" onClick={() => onOpenScene(i)}>{tr('Open scene')} {pad2(i + 1)}</button>}
      </details>;
    })}
  </div>;
}
