// One frame of a 3D take rendered in Blender (Cycles or EEVEE) from wherever the video is paused, and shown over the
// player: the render (POST …/motion/<key>/blender-frame, the round trip's render-take one frame long), which engine is
// drawing, and the frame once drawn in a view that Esc or a click outside closes. The main player and the motion graph
// both use it.
import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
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

/** The Blender mark, drawn in the head row's icon size and colour. */
export const BlenderLogo = () => <svg viewBox="0 0 24 24" aria-hidden="true" className="blender-logo">
  <g fill="currentColor" stroke="none">
    <path fillRule="evenodd" d="M14.5 5.5a7.5 7.5 0 1 1 0 15a7.5 7.5 0 0 1 0-15zM14.5 8.6a4.4 4.4 0 1 0 0 8.8a4.4 4.4 0 0 0 0-8.8z" />
    <circle cx="14.5" cy="13" r="2.3" />
    <path d="M2.2 5.5h11.2l-4.2 3.6H3.4a1.8 1.8 0 0 1-1.2-3.6z" />
    <path d="M4.6 10.4h4.6l-1.6 2.4H4.9a1.2 1.2 0 0 1-.3-2.4z" />
  </g>
</svg>;

/** One head-row icon for rendering the paused frame in Blender: the logo opens a menu of the two engines, and picking
 *  one renders. With nothing to render it stays in place, disabled, and says why. */
export function BlenderMenu({ busy, disabledWhy, onRender }: { busy: BlenderEngine | null; disabledWhy?: string; onRender(engine: BlenderEngine): void }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const tip = busy ? tr('Rendering this frame in Blender…') : tr('Render the paused frame in Blender');
  const face = <><BlenderLogo />{busy ? <span className="panel-toggle-busy" /> : <ChevronDown className="chev" />}</>;
  if (disabledWhy) return <button type="button" className="panel-toggle head-icon blender-menu-off" disabled aria-label={tr('Render in Blender')} data-tooltip={disabledWhy}>{face}</button>;
  return <details className="dropdown direction-menu" ref={menu}>
    <summary className="panel-toggle head-icon" aria-label={tip} aria-busy={!!busy} data-tooltip={tip}>{face}</summary>
    <div className="direction-menu-panel" role="menu" aria-label={tr('Render in Blender')}>
      {(['cycles', 'eevee'] as const).map(e => <button key={e} type="button" role="menuitem" className="direction-tool" disabled={!!busy} title={engineTip(e, busy)}
        onClick={() => { menu.current?.removeAttribute('open'); onRender(e); }}>
        {ENGINE_NAME[e]}<small>{e === 'cycles' ? tr('path traced · about 10 s') : tr('fast · about 5 s')}</small>
      </button>)}
    </div>
  </details>;
}
