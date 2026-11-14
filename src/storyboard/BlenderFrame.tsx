// One frame of a 3D take rendered in Blender (Cycles or EEVEE) from wherever the video is paused, and shown over the
// player: the render (POST …/motion/<key>/blender-frame, the round trip's render-take one frame long), which engine is
// drawing, and the frame once drawn in a view that Esc or a click outside closes. The main player and the motion graph
// both use it.
import { useEffect, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { motionApi } from './api.ts';

export type BlenderEngine = 'cycles' | 'eevee';
export const ENGINE_NAME: Record<BlenderEngine, string> = { cycles: 'Cycles', eevee: 'EEVEE' };

/** onError: where a failure is said (left out, it is said in the same view as a frame). */
export function useBlenderFrame(onError?: (message: string) => void) {
  const [busy, setBusy] = useState<BlenderEngine | null>(null);
  const [shown, setShown] = useState<{ url: string; engine: string; t: number; seconds: number } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (!shown && !failed) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setShown(null); setFailed(null); } };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [shown, failed]);
  /** The take's frame at t (seconds on its own clock) drawn by one engine: a whole Blender, seconds to a minute. */
  const render = async (board: string, key: string, t: number, engine: BlenderEngine) => {
    if (busy) return;
    setBusy(engine);
    try { setShown(await motionApi.blenderFrame(board, key, t, engine)); } catch (e) { const m = (e as Error).message; if (onError) onError(m); else setFailed(m); } finally { setBusy(null); }
  };
  const close = () => { setShown(null); setFailed(null); };
  const view = failed ? <div className="modal-backdrop" onPointerDown={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="modal" role="alertdialog" aria-label={tr('Blender could not render the frame')}>
      <header><h2>{tr('Blender could not render the frame')}</h2><button type="button" className="btn ghost" onClick={close} title={tr('Close (Esc)')}>{tr('Close')}</button></header>
      <p className="error">{failed}</p>
    </div>
  </div> : shown && <div className="modal-backdrop" onPointerDown={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="modal mg-blender-frame" role="dialog" aria-label={tr('The frame rendered in Blender')}>
      <header>
        <h2>{ENGINE_NAME[shown.engine as BlenderEngine] ?? shown.engine} · {shown.t.toFixed(2)} s</h2>
        <span className="mg-meta">{tr('rendered in')} {shown.seconds} s · <a href={shown.url} target="_blank" rel="noreferrer">{tr('Open full size')}</a></span>
        <button type="button" className="btn ghost" onClick={close} title={tr('Close (Esc)')}>{tr('Close')}</button>
      </header>
      <img src={shown.url} alt={tr('The frame at the playhead, rendered in Blender')} />
    </div>
  </div>;
  return { busy, render, view };
}

/** A button's tooltip: what it renders and roughly how long it takes. */
export const engineTip = (engine: BlenderEngine, busy: BlenderEngine | null) => busy === engine ? tr('Rendering this frame in Blender…')
  : `${tr('Render the paused frame in Blender')}: ${engine === 'cycles' ? tr('Cycles, path traced (about 10 s)') : tr('EEVEE, fast (about 5 s)')}`;
