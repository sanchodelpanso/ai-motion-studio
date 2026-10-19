import { tr } from '../i18n/index.ts';
import { readUI, useUIState } from './ui-state.tsx';
import { andSpend } from '../agents/spend.ts';
import { EngineNote, useEngine } from './engine.tsx';
// The sketch as stills: one picture per beat in the board's look, drawn by a local image model (tools/stills-job.ts),
// to read the flow of the video before anything is animated. The other way to sketch is the animated mock.
import { useEffect, useState } from 'react';
import { stillsApi, type StillsStatus } from './api.ts';
import { DEFAULT_IMAGE_MODEL, IMAGE_MODELS, type ImageModelId } from './image-models.ts';
import { FRAME_H, FRAME_W, SKETCH_FONTS, drawSketch } from './sketches/index.ts';
import { contentHash } from './mock-plan.ts';
import { took } from './run-state.tsx';
import { pad2, type StillFrame, type StillsVersion, type StoryboardDoc, type StoryScene } from './types.ts';
import { shownVersion, stillsCount } from './stills-versions.ts';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** The stills being drawn for `board`, followed until they end. */
export function useStills(board: string, revision: number) {
  const [status, setStatus] = useState<StillsStatus>({ job: null, last: null, available: { ok: true } });
  const [following, setFollowing] = useState(0);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        for (;;) {
          const s = await stillsApi.status(board);
          if (!alive) return;
          setStatus(s);
          if (!s.job) return;
          await sleep(1500);
        }
      } catch { /* the dev server went away; the next look picks it up */ }
    })();
    return () => { alive = false; };
  }, [board, revision, following]);
  const start = async (request: Parameters<typeof stillsApi.start>[1]) => {
    const job = await stillsApi.start(board, request);
    setStatus(s => ({ ...s, job, last: null }));
    setFollowing(n => n + 1);
  };
  const cancel = () => stillsApi.cancel(board).catch(() => undefined);
  /** Ask again, as when another image model is chosen: what is set up may have changed since. */
  const refresh = () => setFollowing(n => n + 1);
  return { ...status, start, cancel, refresh };
}
export type StillsRun = ReturnType<typeof useStills>;

/** The still showing `local` seconds into a scene: the last one whose beat has come, else the first. */
export function stillAt(doc: StoryboardDoc, scene: StoryScene, local: number): StillFrame | undefined {
  const frames = doc.stills?.scenes[scene.id]?.frames ?? [];
  return frames.filter(f => f.t <= local + 0.05).at(-1) ?? frames[0];
}

const jpeg = (c: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => c.toBlob(b => b ? resolve(b) : reject(new Error('The frame could not be read.')), 'image/jpeg', 0.9));

/**
 * Frames of a few scenes drawn in the board's 2D look, uploaded as pictures of its style for a look that has no
 * reference pictures of its own. Only the style is taken from them: what a still shows comes from the plan.
 */
async function uploadStyleFrames(doc: StoryboardDoc, shown: StoryboardDoc, inLook: string[]) {
  await Promise.all(SKETCH_FONTS.map(font => document.fonts.load(font))).catch(() => undefined);
  const c = document.createElement('canvas');
  c.width = FRAME_W; c.height = FRAME_H;
  const ctx = c.getContext('2d')!;
  const picked = inLook.length <= 2 ? inLook : [inLook[0], inLook[Math.floor(inLook.length / 2)]];
  for (const [n, id] of picked.entries()) {
    const i = doc.scenes.findIndex(s => s.id === id);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    drawSketch(ctx, shown, i, doc.scenes[i].thumb);
    await stillsApi.guide(doc.id, `style-${n}.jpg`, await jpeg(c));
  }
}

const staleStill = (doc: StoryboardDoc, s: StoryScene) => { const k = doc.stills?.scenes[s.id]; return !!k && k.hash !== contentHash(s); };

export function stillsSceneStatuses(doc: StoryboardDoc, run: Pick<StillsRun, 'job' | 'last'>) {
  const failed = new Map((run.job?.failed ?? run.last?.failed ?? []).map(f => [f.scene, f.error]));
  return doc.scenes.map(scene => {
    const has = !!doc.stills?.scenes[scene.id]?.frames.length, stale = staleStill(doc, scene);
    const state = run.job?.drawing.includes(scene.id) ? 'Drawing' : failed.has(scene.id) ? 'Failed' : stale ? 'Needs update' : has ? 'Ready' : 'No stills';
    return { label: state, tone: state === 'Failed' ? 'error' : stale ? 'warning' : has ? 'ready' : 'muted', detail: [state, failed.get(scene.id)].filter(Boolean).join(' · ') };
  });
}

interface Props {
  scope: 'sequence' | 'scene'; doc: StoryboardDoc; index: number; run: StillsRun;
  /** The board as the 2D-look view plays it (its look's scenes over the mock), and the scenes drawn in that look. */
  shown: StoryboardDoc; inLook: string[];
}

/** How stills are drawn, chosen under Whole sequence and used by both panels. */
function useStillsSettings(board: string) {
  const [model, setModel] = useUIState<ImageModelId>(board, 'stills-model', DEFAULT_IMAGE_MODEL, v => IMAGE_MODELS.some(m => m.id === v));
  const [match, setMatch] = useUIState(board, 'stills-match', true);
  const [briefed, setBriefed] = useUIState(board, 'stills-briefed', true);
  const [variants, setVariants] = useUIState(board, 'stills-variants', 2, v => [1, 2, 3, 4].includes(v));
  return { model, setModel, match, setMatch, briefed, setBriefed, variants, setVariants };
}

export default function StillsPanel({ scope, doc, index, run, shown, inLook }: Props) {
  const { job, last, available, start, cancel } = run;
  const settings = useStillsSettings(doc.id), { model, match, briefed, variants } = settings;
  const scene = doc.scenes[index], spec = IMAGE_MODELS.find(m => m.id === model)!;
  const [direction, setDirection] = useUIState(doc.id, scope === 'sequence' ? 'stills-direction' : `stills-direction.${scene.id}`, '');
  const choice = useEngine({ tools: false });
  const [error, setError] = useState('');
  const [preparing, setPreparing] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!job) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);
  const drawn = doc.scenes.filter(s => doc.stills?.scenes[s.id]?.frames.length).length;
  const stale = doc.scenes.filter(s => !doc.stills?.scenes[s.id] || staleStill(doc, s));
  const name = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
  const label = (id: string) => IMAGE_MODELS.find(m => m.id === id)?.label ?? id;
  // A run shows where it was started: one scene's under Selected scene (while it is selected), the rest under Whole sequence.
  const single = (j: { scenes: string[] }) => j.scenes.length === 1;
  const ours = (j: { scenes: string[] }) => scope === 'sequence' ? !single(j) : single(j) && j.scenes[0] === scene.id;
  const mine = !!job && ours(job), lastMine = !!last && ours(last);
  const writerReady = !briefed || choice.ready;
  // A cloud model needs its key, not the local Python.
  // Not known yet (a status from before the API had the field) is not "missing": the run itself says why it cannot start.
  const ready = spec.via === 'gemini' ? run.gemini !== false : spec.via === 'agy' ? run.agy !== false : available.ok;
  /** Start a run: the look's style pictures first when they come from its drawn scenes, then the job. */
  const draw = async (request: { scenes?: string[]; stale?: boolean; frame?: { k: number; brief: string } }) => {
    setError('');
    try {
      if (match && spec.refs && !doc.look?.refs.length && inLook.length) {
        setPreparing(tr('Taking the look\'s style from its drawn scenes…'));
        await uploadStyleFrames(doc, shown, inLook);
      }
      // A scene's own direction, else the board's; a beat drawn from its brief needs neither.
      const boardDirection = readUI(doc.id, 'stills-direction', ''), asked = request.frame ? '' : (direction.trim() || (scope === 'scene' ? boardDirection : ''));
      await start({
        model, ...request, variants, ...(!match && { match: false }), ...(asked.trim() && { direction: asked }),
        ...(briefed && !request.frame && { writer: { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) } }),
      });
    } catch (e) { setError((e as Error).message); } finally { setPreparing(''); }
  };
  const lookName = doc.look?.library?.name ?? (doc.look?.notes ? tr('this board\'s art direction') : '');
  const busy = !!job || !!preparing;

  return (
    <div className="sketch-controls">
      {scope === 'sequence' && <>
        <div className="sketch-summary">
          <span className="badge">{drawn} {tr('of')} {doc.scenes.length} {tr('drawn as stills')}</span>
          <span className="hint">{doc.stills ? `${label(doc.stills.model)} · ${new Date(doc.stills.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : tr('Not drawn yet')}</span>
        </div>
        <p className="hint">{tr('Stills to explore ideas from the plan, before anything is animated: each beat is described as a picture, then drawn on this Mac')}{lookName ? <> {tr('in')} <b>{lookName}</b></> : ''}.</p>
      </>}
      {spec.via === 'local' && !available.ok && <p className="error">{available.why}</p>}
      {spec.via === 'gemini' && run.gemini === false && <p className="error">{tr('Add a Gemini API key under Settings → API keys to draw with Gemini.')}</p>}
      {spec.via === 'gemini' && run.gemini && scope === 'sequence' && <p className="hint">{tr('Gemini is paid per picture and sends the briefs and the look\'s pictures to Google.')}</p>}
      {spec.via === 'agy' && run.agy === false && <p className="error">{tr('The Antigravity CLI (agy) is not installed.')}</p>}
      {spec.via === 'agy' && run.agy && scope === 'sequence' && <p className="hint">{tr('Drawn by Gemini through Antigravity on its Google sign-in, within its usage limits; the briefs and the look\'s pictures go to Google.')}</p>}
      <div className="field-label"><span>{scope === 'sequence' ? tr('Idea to explore') : tr('Idea to explore in this scene')}</span><span>{scope === 'scene' ? tr('Left empty: the whole sequence\'s') : tr('Optional · saved as a draft')}</span></div>
      <textarea aria-label={tr('Idea to explore')} value={direction} onChange={e => setDirection(e.target.value)} disabled={busy} rows={2}
        placeholder={scope === 'sequence' ? tr('e.g. Show every model as a vehicle: the car is the app, the engine is the model.') : tr('e.g. Try it as a library: tokens are books on a shelf.')} />
      {scope === 'sequence' && <>
        <label className="hint"><input type="checkbox" checked={briefed} onChange={e => settings.setBriefed(e.target.checked)} disabled={busy} /> {tr('Describe each beat as a picture with a language model first (follows the plan much more closely; costs a little)')}</label>
        {briefed && <EngineNote choice={choice} />}
        <div className="field-label"><span>{tr('Image model')}</span><span>{spec.note}</span></div>
        <select aria-label={tr('Image model')} value={model} onChange={e => { settings.setModel(e.target.value as ImageModelId); run.refresh(); }} disabled={busy}>
          {IMAGE_MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
        <div className="field-label"><span>{tr('Variations of each beat')}</span><span>{tr('To pick from; each one is another frame to draw')}</span></div>
        <select aria-label={tr('Variations of each beat')} value={variants} onChange={e => settings.setVariants(Number(e.target.value))} disabled={busy}>
          {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
        {spec.refs && <label className="hint"><input type="checkbox" checked={match} onChange={e => settings.setMatch(e.target.checked)} disabled={busy} /> {doc.look?.refs.length ? tr('Match the look\'s reference pictures') : inLook.length ? `${tr('Match the look\'s style, taken from')} ${Math.min(2, inLook.length)} ${tr('scenes drawn in it (style only, not their content)')}` : tr('Match the look\'s pictures (this look has none yet)')}</label>}
      </>}
      {scope === 'scene' && <p className="hint">{label(model)} · {variants} {variants === 1 ? tr('variation') : tr('variations')} {tr('a beat')} · {briefed ? `${tr('briefs by')} ${choice.model}` : tr('briefs from the plan\'s words')} · {tr('change these under Whole sequence')}</p>}
      <div className="actions">
        {mine ? <button className="go stop" onClick={cancel}>{tr('Stop')}</button>
          : <button className="go" disabled={!ready || busy || !writerReady} onClick={() => draw(scope === 'scene' ? { scenes: [scene.id] } : {})}>
            {scope === 'scene' ? `${doc.stills?.scenes[scene.id] ? tr('Draw scene') : tr('Draw scene')} ${pad2(index + 1)} ${tr('as stills')}` : drawn ? tr('Draw every scene again') : tr('Draw stills')}</button>}
        {scope === 'sequence' && !job && !!drawn && !!stale.length && <button className="quiet" disabled={!ready || busy || !writerReady} onClick={() => draw({ stale: true })}>{tr('Draw the')} {stale.length} {tr('missing or changed')} {stale.length === 1 ? tr('scene') : tr('scenes')}</button>}
      </div>
      {job && !mine && <span className="hint">{single(job) ? `${tr('Drawing')} ${name(job.scenes[0])} ${tr('as stills')} (${job.drawn}/${job.frames})` : `${tr('Drawing the sequence as stills')} (${job.drawn}/${job.frames})`}{scope === 'sequence' ? '' : ` · ${tr('see Whole sequence')}`}</span>}
      {mine && <span className="hint" role="status">{job.phase === 'drawing' && !job.drawn ? tr('Loading the image model (the first run downloads it)') : job.phase} · {job.drawn} {tr('of')} {job.frames} {tr('frames')}{job.drawing.length && !single(job) ? ` · ${tr('now')} ${job.drawing.map(name).join(', ')}` : ''}{job.failed.length ? ` · ${job.failed.length} ${tr('failed')}` : ''} · {label(job.model)} · {took((now - job.started) / 1000)}{andSpend(job.cost)}</span>}
      {!job && last && lastMine && (last.ok
        ? <span className="hint">{tr('Drew')} {last.drawn} {last.drawn === 1 ? tr('scene') : tr('scenes')} {tr('in')} {took(last.seconds)}{andSpend(last.cost)}{last.failed.length ? ` · ${last.failed.map(f => `${name(f.scene)}: ${f.error}`).join(' · ')}` : ''}.</span>
        : <p className="error">{last.error}</p>)}
      {preparing && <span className="hint" role="status">{preparing}</span>}
      {error && <p className="error">{error}</p>}
      {scope === 'scene' && <SceneStills doc={doc} scene={scene} busy={busy} onRedraw={(k, brief) => draw({ scenes: [scene.id], frame: { k, brief } })} onError={setError} />}
      {scope === 'sequence' && <StillsVersions doc={doc} busy={busy} />}
    </div>
  );
}

/**
 * Versions of the stills: the set shown now saved before trying another, to go back to. Each keeps copies of its
 * pictures; showing one again saves what was shown first, unless it is saved already.
 */
function StillsVersions({ doc, busy }: { doc: StoryboardDoc; busy: boolean }) {
  const versions = doc.stillsVersions ?? [], now = stillsCount(doc.stills), shown = shownVersion(doc.stills, versions);
  const [name, setName] = useState(''), [working, setWorking] = useState(''), [error, setError] = useState(''), [said, setSaid] = useState('');
  const act = async (key: string, work: () => Promise<string | void>) => {
    setWorking(key); setError(''); setSaid('');
    try { const done = await work(); if (done) setSaid(done); } catch (e) { setError((e as Error).message); } finally { setWorking(''); }
  };
  const first = (v: StillsVersion) => { const s = doc.scenes.map(x => v.stills.scenes[x.id]).find(x => x?.frames.length); return s?.frames[0]?.file; };
  const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const locked = busy || !!working;
  return <div className="stills-versions">
    <div className="field-label"><span>{tr('Versions')}</span><span>{shown ? `${tr('Showing')} “${shown.name}”` : now.frames ? tr('The stills shown now are not saved as a version') : tr('Save the stills as a version before trying another set')}</span></div>
    {!!now.frames && !shown && <form className="stills-version-save" onSubmit={e => { e.preventDefault(); void act('save', async () => { await stillsApi.saveVersion(doc.id, name.trim() || undefined); setName(''); return tr('Saved. Draw another set; this one stays here to go back to.'); }); }}>
      <input value={name} maxLength={80} onChange={e => setName(e.target.value)} placeholder={`${tr('Version')} ${versions.length + 1}`} aria-label={tr('Name of the version')} disabled={locked} />
      <button type="submit" className="go" disabled={locked}>{working === 'save' ? tr('Saving…') : `${tr('Save the')} ${now.scenes} ${now.scenes === 1 ? tr('scene') : tr('scenes')}`}</button>
    </form>}
    {!!versions.length && <ul className="stills-version-list">{versions.map(v => {
      const count = stillsCount(v.stills), thumb = first(v), on = shown?.id === v.id;
      return <li key={v.id} className={on ? 'on' : ''}>
        <span className="stills-version-thumb">{thumb ? <img src={stillsApi.url(doc.id, thumb)} alt="" loading="lazy" /> : null}</span>
        <span className="stills-version-text"><b>{v.name}</b><small>{when(v.at)} · {count.scenes} {count.scenes === 1 ? tr('scene') : tr('scenes')} · {count.frames} {count.frames === 1 ? tr('picture') : tr('pictures')}</small></span>
        <span className="stills-version-actions">
          {on ? <span className="badge">{tr('Shown')}</span>
            : <button type="button" className="quiet" disabled={locked} title={tr('Show these stills again: the ones shown now are saved as a version first, unless they are one')}
              onClick={() => void act(`use:${v.id}`, async () => { const r = await stillsApi.useVersion(doc.id, v.id); return r.kept ? `${tr('Showing')} “${v.name}”. ${tr('The stills shown before are saved as')} “${r.kept.name}”.` : `${tr('Showing')} “${v.name}”.`; })}>
              {working === `use:${v.id}` ? tr('Putting back…') : tr('Show')}</button>}
          <button type="button" className="quiet" disabled={locked} onClick={() => { const next = prompt(tr('Name of the version'), v.name); if (next?.trim() && next.trim() !== v.name) void act(`rename:${v.id}`, async () => { await stillsApi.renameVersion(doc.id, v.id, next); }); }}>{tr('Rename')}</button>
          <button type="button" className="quiet danger" disabled={locked} onClick={() => { if (confirm(tr('Delete the version “{name}” and its copies of the pictures? The stills shown now are not touched.', { name: v.name }))) void act(`remove:${v.id}`, async () => { await stillsApi.removeVersion(doc.id, v.id); }); }}>{tr('Delete')}</button>
        </span>
      </li>;
    })}</ul>}
    {said && <p className="hint" role="status">{said}</p>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}

/** The selected scene's beats: each one's variations to pick from, and its brief to read, rewrite and draw again. */
function SceneStills({ doc, scene, busy, onRedraw, onError }: { doc: StoryboardDoc; scene: StoryScene; busy: boolean; onRedraw(k: number, brief: string): void; onError(message: string): void }) {
  const kept = doc.stills?.scenes[scene.id];
  if (!kept?.frames.length) return <p className="hint">{tr('This scene has no stills yet.')}</p>;
  return <div className="still-beats">
    {kept.direction && <p className="hint">{tr('Explored:')} {kept.direction}</p>}
    {kept.frames.map((f, k) => <StillBeat key={`${k}-${f.prompt.length}-${f.file}`} doc={doc} scene={scene} frame={f} k={k} busy={busy} onRedraw={onRedraw} onError={onError} />)}
  </div>;
}

function StillBeat({ doc, scene, frame, k, busy, onRedraw, onError }: { doc: StoryboardDoc; scene: StoryScene; frame: StillFrame; k: number; busy: boolean; onRedraw(k: number, brief: string): void; onError(message: string): void }) {
  const [brief, setBrief] = useUIState(doc.id, `still-brief.${scene.id}.${k}.${frame.file}`, frame.prompt);
  const pick = (file: string) => stillsApi.pick(doc.id, scene.id, k, file).catch(e => onError((e as Error).message));
  return <div className="still-beat">
    <div className="field-label"><span>{tr('Beat')} {k + 1} · {frame.t.toFixed(1)} s</span><span>{(frame.options?.length ?? 1) > 1 ? tr('Click the one to keep') : ''}</span></div>
    <div className="still-strip">
      {(frame.options ?? [frame.file]).map(file => <button key={file} type="button" className={`still-option${file === frame.file ? ' on' : ''}`} aria-pressed={file === frame.file} onClick={() => pick(file)} disabled={busy}>
        <img src={stillsApi.url(doc.id, file)} alt="" loading="lazy" />
      </button>)}
    </div>
    <textarea aria-label={`${tr('Brief of beat')} ${k + 1}`} value={brief} onChange={e => setBrief(e.target.value)} rows={4} disabled={busy} />
    <div className="actions">
      <button className="quiet" disabled={busy || !brief.trim()} onClick={() => onRedraw(k, brief)}>{brief.trim() === frame.prompt.trim() ? tr('Draw this beat again') : tr('Draw this beat from my brief')}</button>
      {brief !== frame.prompt && <button className="quiet" disabled={busy} onClick={() => setBrief(frame.prompt)}>{tr('Undo changes')}</button>}
    </div>
  </div>;
}
