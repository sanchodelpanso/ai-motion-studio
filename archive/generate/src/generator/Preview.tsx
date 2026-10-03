import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { compile, sample, sampleBase, type SceneDoc } from '../engine/index.ts';
import { SceneRenderer, aspectSize } from '../render/SceneRenderer.ts';

interface Props {
  doc: SceneDoc | null;
  /** While a model streams in, show its parts in their resting pose instead of playing. */
  building: boolean;
  /** Changes whenever a new result should start playing from the beginning. */
  playKey: string;
}

export default function Preview({ doc, building, playKey }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const frameEl = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const compiled = useMemo(() => doc ? compile(doc) : null, [doc]);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [view, setView] = useState<'scene' | 'orbit'>('scene');
  const [time, setTime] = useState(0);
  const state = useRef({ time: 0, playing: false, loop: true, view: 'scene' as 'scene' | 'orbit', building, compiled, resetOrbit: () => {} });
  state.current = { ...state.current, playing, loop, view, building, compiled };
  // Drawn on demand: any change on the React side (a new result, play, seek, the view) asks for a frame.
  const wake = useRef<() => void>(() => undefined);
  useEffect(() => { wake.current(); });

  useEffect(() => {
    const renderer = new SceneRenderer(canvas.current!);
    const orbitCam = new THREE.PerspectiveCamera(34, 16 / 9, 0.05, 2000);
    const orbit = new OrbitControls(orbitCam, canvas.current!);
    orbit.enableDamping = true;
    let loaded: typeof state.current.compiled = null;
    let last = 0, raf = 0, shown = -1, disposed = false;
    // One frame when something changed; frames keep coming only while it plays or the orbit is still moving.
    const invalidate = () => { if (!raf && !disposed) raf = requestAnimationFrame(tick); };
    wake.current = invalidate;
    orbit.addEventListener('change', invalidate);

    state.current.resetOrbit = () => {
      const c = state.current.compiled;
      if (!c) return;
      orbitCam.position.set(...c.cameraBase.position);
      orbit.target.set(...c.cameraBase.lookAt);
      orbitCam.fov = c.cameraBase.fov;
      orbitCam.updateProjectionMatrix();
      orbit.update();
    };

    const layout = () => {
      const c = state.current.compiled, el = wrap.current, f = frameEl.current;
      if (!el || !f) return;
      const [vw, vh] = c ? aspectSize(c.stage) : [16, 9];
      const w = Math.max(1, Math.floor(Math.min(el.clientWidth, el.clientHeight * vw / vh))), h = Math.max(1, Math.floor(w * vh / vw));
      f.style.width = `${w}px`;
      f.style.height = `${h}px`;
      renderer.setSize(w, h, Math.min(2, window.devicePixelRatio));
      orbitCam.aspect = w / h;
      orbitCam.updateProjectionMatrix();
      invalidate();
    };
    const ro = new ResizeObserver(layout);
    ro.observe(wrap.current!);

    const tick = (now: number) => {
      raf = 0;
      const s = state.current, c = s.compiled;
      if (!c) { last = 0; return; }
      const fresh = c !== loaded, moving = s.playing && !s.building;
      // Time only runs between frames of the same playback, never across an idle gap.
      const dt = moving && last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = moving ? now : 0;
      if (fresh) {
        renderer.load(c);
        const first = !loaded;
        loaded = c;
        layout();
        if (first || s.building) s.resetOrbit();
      }
      if (moving) {
        s.time += dt;
        if (s.time >= c.duration) { if (s.loop) s.time = 0; else { s.time = c.duration; setPlaying(false); } }
      }
      const frame = s.building ? sampleBase(c) : sample(c, s.time);
      renderer.apply(frame, { sceneCamera: true });
      orbit.enabled = s.view === 'orbit';
      const orbiting = s.view === 'orbit' && orbit.update();
      renderer.render(s.view === 'orbit' ? orbitCam : renderer.camera);
      // Model files load in the background: draw again when they have arrived.
      if (fresh) renderer.whenLoaded().then(invalidate);
      const rounded = Math.round(s.time * 20) / 20;
      if (rounded !== shown) { shown = rounded; setTime(s.time); }
      if (moving || orbiting) invalidate();
    };
    invalidate();
    return () => { disposed = true; cancelAnimationFrame(raf); ro.disconnect(); orbit.removeEventListener('change', invalidate); orbit.dispose(); renderer.dispose(); };
  }, []);

  // A finished result plays from the start and resets the orbit view onto it.
  useEffect(() => {
    if (building || !compiled) return;
    state.current.time = 0;
    state.current.resetOrbit();
    setPlaying(true);
  }, [playKey, building]);

  const duration = compiled?.duration ?? 0;
  const seek = (t: number) => { state.current.time = t; setTime(t); setPlaying(false); };

  return (
    <div className="gen-preview">
      <div className="gen-stage" ref={wrap}>
        <div className="viewport-frame" ref={frameEl}>
          <canvas ref={canvas} aria-label="3D preview" />
          {!doc && <div className="gen-empty"><strong>Your model appears here</strong><span>Parts show up as the model writes them.</span></div>}
        </div>
      </div>
      <div className="gen-transport">
        <button className="icon-btn primary" disabled={!compiled || building} onClick={() => { if (state.current.time >= duration - 1e-3) state.current.time = 0; setPlaying(p => !p); }} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <svg viewBox="0 0 16 16"><rect x="3" y="2" width="3.5" height="12" rx="1" /><rect x="9.5" y="2" width="3.5" height="12" rx="1" /></svg>
            : <svg viewBox="0 0 16 16"><path d="M4 2.5v11a.8.8 0 0 0 1.2.7l9-5.5a.8.8 0 0 0 0-1.4l-9-5.5A.8.8 0 0 0 4 2.5z" /></svg>}
        </button>
        <input type="range" aria-label="Playhead" min={0} max={duration || 1} step={0.01} value={Math.min(time, duration)} disabled={!compiled || building} onChange={e => seek(Number(e.target.value))} />
        <output className="time-readout"><b>{time.toFixed(1)}</b> / {duration.toFixed(1)}s</output>
        <label className="check"><input type="checkbox" checked={loop} onChange={e => setLoop(e.target.checked)} /> Loop</label>
        <div className="segmented" role="radiogroup" aria-label="Camera">
          <button role="radio" aria-checked={view === 'scene'} className={view === 'scene' ? 'on' : ''} onClick={() => setView('scene')} title="The framed, animated camera">Scene cam</button>
          <button role="radio" aria-checked={view === 'orbit'} className={view === 'orbit' ? 'on' : ''} onClick={() => { state.current.resetOrbit(); setView('orbit'); }} title="Drag to orbit, scroll to zoom">Orbit</button>
        </div>
      </div>
    </div>
  );
}
