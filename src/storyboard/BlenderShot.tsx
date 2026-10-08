// The Blender side of a shot: its project file (and whether the user's Blender has it open), rendering it to
// frames, and which build the storyboard plays. The agent runs themselves are the shot panel's.
import { tr } from '../i18n/index.ts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { TAKE_PRESETS, blenderShotApi, type BlenderShotStatus, type TakeDone, type TakeJob } from './api.ts';
import ShotVersions from './ShotVersions.tsx';
import { activeTake, pad2, shotName, type StoryboardDoc, type StoryboardPatch, type TakeQuality } from './types.ts';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const clock = (s: number) => s >= 3600 ? `${Math.floor(s / 3600)}h ${pad2(Math.floor(s % 3600 / 60))}m` : `${Math.floor(s / 60)}:${pad2(Math.round(s % 60))}`;
const mb = (bytes: number) => `${Math.max(0.1, bytes / 1e6).toFixed(1)} MB`;

interface Props {
  doc: StoryboardDoc;
  index: number;
  /** The shot also has a CS Motion scene, so the storyboard could play either. */
  hasScene: boolean;
  /** Changes whenever an agent run on any shot ends: the file, and a draft render it started, are worth a fresh look. */
  refreshKey: unknown;
  /** A run is building this shot. */
  busy: boolean;
  onPatch(patch: StoryboardPatch): Promise<void>;
  onSeek(index: number): void;
  /** Tells the shot panel whether the shot has a .blend, which decides "Build" or "Revise". */
  onStatus(status: BlenderShotStatus | null): void;
}

export default function BlenderShot({ doc, index, hasScene, refreshKey, busy, onPatch, onSeek, onStatus }: Props) {
  const scene = doc.scenes[index], name = shotName(doc, index), shot = scene.shot ?? {};
  const [status, setStatus] = useState<BlenderShotStatus | null>(null);
  const [render, setRender] = useState<TakeJob | null>(null);
  const [rendered, setRendered] = useState<TakeDone | null>(null);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);
  const [now, setNow] = useState(Date.now());
  const following = useRef(false);

  const refresh = useCallback(async () => {
    try { const s = await blenderShotApi.status(name); setStatus(s); onStatus(s); return s; }
    catch (e) { setError((e as Error).message); onStatus(null); return null; }
  }, [name, onStatus]);
  useEffect(() => { setStatus(null); setError(''); refresh(); }, [refresh, refreshKey]);

  /** Follow the render in the dev server until it ends; it carries on if the page closes. */
  const follow = useCallback(async () => {
    if (following.current) return;
    following.current = true;
    try {
      for (;;) {
        const s = await blenderShotApi.renderStatus();
        setRender(s.job);
        if (!s.job) { setRendered(s.last); refresh(); return; }
        await sleep(1000);
      }
    } catch (e) { setError((e as Error).message); }
    finally { following.current = false; }
  }, [refresh]);
  useEffect(() => { follow(); }, [follow, refreshKey]);
  useEffect(() => {
    if (!render) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [render?.id]);

  const start = async (quality: TakeQuality) => {
    setError(''); setRendered(null);
    try { setRender(await blenderShotApi.render(doc.id, scene.id, quality)); follow(); }
    catch (e) { setError((e as Error).message); }
  };
  const cancel = async () => { try { await blenderShotApi.cancelRender(); } catch (e) { setError((e as Error).message); } };
  const open = async () => {
    setError(''); setOpening(true);
    try {
      const r = await blenderShotApi.open(doc.id, scene.id);
      // Blender takes a few seconds to come up and start its MCP add-on.
      for (let i = 0; i < 15 && !r.already; i++) { await sleep(2000); if ((await refresh())?.live === 'open') break; }
      await refresh();
    } catch (e) { setError((e as Error).message); }
    finally { setOpening(false); }
  };

  const takes = shot.blender?.takes ?? [];
  // Rendering only shows what is in the file: before a run has built it, building comes first.
  const builtByRun = !!shot.runs?.some(r => r.target === 'blender' && r.ok);
  const renderHere = render && render.board === doc.id && render.scene === scene.id ? render : null;
  const renderOther = render && !renderHere ? doc.scenes.findIndex(s => s.id === render.scene) : -1;
  const lastHere = rendered && rendered.board === doc.id && rendered.scene === scene.id ? rendered : null;
  const elapsed = renderHere ? (now - renderHere.started) / 1000 : 0;
  const eta = renderHere && renderHere.frame > 0 ? elapsed / renderHere.frame * (renderHere.frames - renderHere.frame) : null;
  const blender = status?.blender;

  return (
    <div className="blender-shot">
      <div className="shot-file">
        <span>{tr('blender/shots/')}{name}{tr('/shot.blend')}{status?.exists && status.bytes !== undefined ? ` · ${mb(status.bytes)} · saved ${new Date(status.modified!).toLocaleString()}` : ''}</span>
        <button className="quiet" onClick={open} disabled={opening || !blender?.ready || status?.live === 'open'}>
          {status?.live === 'open' ? tr('Open in your Blender') : opening ? tr('Opening Blender…') : status?.exists ? tr('Open in Blender ↗') : tr('Create and open in Blender ↗')}
        </button>
      </div>
      {activeTake(shot)?.from === 'sequence' && <p className="hint">{tr('The storyboard plays this scene\'s frames of the whole-video sequence (Whole video in Blender, below). Building here makes a separate .blend for this shot alone.')}</p>}
      {blender && !blender.ready && <p className="error">{blender.problems.map(p => `${p.message}${p.fix ? ` Fix: ${p.fix}` : ''}`).join(' ')}</p>}
      <p className="hint">{status?.live === 'open'
        ? tr('Your open Blender has this shot: runs build in it, so you can watch, and renders save it first.')
        : status?.live === 'other'
          ? tr('Your open Blender has another file, so runs use a background Blender. Open this shot in it to build live.')
          : tr('Runs open this file in a background Blender and save it after every change. Open it in Blender to watch or edit by hand; save there before the next run.')}</p>

      <div className="takes">
        <div className="field-label">{tr('Render')}<span>{tr('Frames for the storyboard and the video export')}</span></div>
        <div className="actions">
          {renderHere
            ? <button className="go stop" onClick={cancel}>{tr('Cancel render')}</button>
            : (['draft', 'final'] as const).map(q => (
              <button key={q} className="quiet" onClick={() => start(q)} disabled={!status?.exists || !!render} title={TAKE_PRESETS[q].note}>
                {tr('Render')} {TAKE_PRESETS[q].label.toLowerCase()}
              </button>
            ))}
          {!renderHere && !render && <span className="hint">{builtByRun || takes.length
            ? <>{tr('Draft:')} {TAKE_PRESETS.draft.note}{tr('. Final:')} {TAKE_PRESETS.final.note}.</>
            : <>{tr('Renders show what is in the shot\'s file. Build it first (above); a draft renders when the build finishes.')}</>}</span>}
          {renderOther >= 0 && <span className="hint">{tr('Rendering shot')} {pad2(renderOther + 1)} · <button className="quiet" onClick={() => onSeek(renderOther)}>{tr('Go to it')}</button></span>}
        </div>
        {renderHere && (
          <div className="progress" role="status">
            <div className="bar"><i style={{ width: `${renderHere.frame / renderHere.frames * 100}%` }} /></div>
            <span className="hint">{renderHere.phase === 'encoding' ? tr('Encoding the preview…') : `${TAKE_PRESETS[renderHere.quality].label} · frame ${renderHere.frame} of ${renderHere.frames} · ${clock(elapsed)}${eta !== null ? ` · about ${clock(eta)} left` : ''}`}</span>
          </div>
        )}
        {lastHere && !lastHere.ok && <p className="error">{lastHere.error}</p>}
      </div>

      <ShotVersions board={doc.id} scene={scene.id} name={name} shot={shot} status={status} busy={!!renderHere || busy} onChanged={refresh} onError={setError} />

      {hasScene && !!takes.length && (
        <div className="engine">
          <span className="field-label" style={{ margin: 0 }}>{tr('Storyboard plays')}</span>
          <div className="seg-btns" role="radiogroup" aria-label={tr('Storyboard plays')}>
            <button role="radio" aria-checked={shot.use !== 'scene'} onClick={() => onPatch({ shots: { [scene.id]: { use: 'blender' } } })}>{tr('Blender render')}</button>
            <button role="radio" aria-checked={shot.use === 'scene'} onClick={() => onPatch({ shots: { [scene.id]: { use: 'scene' } } })}>{tr('CS Motion scene')}</button>
          </div>
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
