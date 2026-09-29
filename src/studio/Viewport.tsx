import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { PRIMITIVES, round, sample, sampleBase, type Compiled, type Vec3 } from '../engine';
import { SceneRenderer, aspectSize } from '../render/SceneRenderer';
import { clock } from './clock';

export type Mode = 'setup' | 'animate';
export type View = 'scene' | 'free';
export type GizmoMode = 'translate' | 'rotate' | 'scale';
export interface TransformChange { position: Vec3; rotation: Vec3; scale: Vec3 }

export interface ViewportApi {
  /** Current free-camera pose, to copy into the scene camera. */
  freeCamera(): { position: Vec3; lookAt: Vec3; fov: number };
  resetFreeCamera(): void;
  focusSelected(): void;
}

interface Props {
  compiled: Compiled;
  mode: Mode;
  view: View;
  gizmo: GizmoMode;
  selectedId: string | null;
  reference: { src: string; opacity: number; offset?: [number, number]; scale?: number; blend?: React.CSSProperties['mixBlendMode'] } | null;
  guides?: boolean;
  hiddenIds?: Set<string>;
  lockedIds?: Set<string>;
  onSelect(id: string | null, additive?: boolean): void;
  onTransform(id: string, change: TransformChange, phase: 'start' | 'move' | 'end'): void;
  apiRef: React.RefObject<ViewportApi | null>;
}

const r3 = (v: THREE.Vector3 | THREE.Euler, k = 1) => [round(v.x * k, 3), round(v.y * k, 3), round(v.z * k, 3)] as Vec3;

export default function Viewport(props: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const invalidateRef = useRef<() => void>(() => undefined);
  useEffect(() => { invalidateRef.current(); });

  useEffect(() => {
    const renderer = new SceneRenderer(canvas.current!);
    const freeCam = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 400);
    const orbit = new OrbitControls(freeCam, canvas.current!);
    orbit.enableDamping = true;
    const gizmo = new TransformControls(renderer.camera, canvas.current!);
    gizmo.setSize(0.8);
    const helper = gizmo.getHelper();
    renderer.scene.add(helper);
    const box = new THREE.BoxHelper(new THREE.Object3D(), '#ffb08f');
    box.visible = false;
    const grid = new THREE.GridHelper(40, 40, '#4a505a', '#343840');
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.5;
    renderer.scene.add(box, grid);

    let loaded: Compiled | null = null;
    let drag: { id: string; snapshot: TransformChange } | null = null;
    let raf = 0, disposed = false;
    const invalidate = () => { if (!raf && !disposed) raf = requestAnimationFrame(tick); };
    invalidateRef.current = invalidate;

    const resetFree = () => {
      const cam = latest.current.compiled.cameraBase;
      freeCam.position.set(...cam.position);
      orbit.target.set(...cam.lookAt);
      freeCam.fov = cam.fov;
      freeCam.updateProjectionMatrix();
      orbit.update();
    };
    resetFree();

    const snapshot = (o: THREE.Object3D): TransformChange => ({ position: r3(o.position), rotation: r3(o.rotation, 180 / Math.PI), scale: r3(o.scale) });
    gizmo.addEventListener('dragging-changed', e => {
      orbit.enabled = !e.value && latest.current.view === 'free';
      const id = latest.current.selectedId, obj = gizmo.object;
      if (!id || !obj) return;
      if (e.value) { drag = { id, snapshot: snapshot(obj) }; latest.current.onTransform(id, drag.snapshot, 'start'); }
      else if (drag) { latest.current.onTransform(drag.id, snapshot(obj), 'end'); drag = null; }
    });
    gizmo.addEventListener('objectChange', () => {
      if (!drag || !gizmo.object) return;
      drag.snapshot = snapshot(gizmo.object);
      latest.current.onTransform(drag.id, drag.snapshot, 'move');
    });

    // Drawn on demand: something invalidates the view (the clock, a prop, the orbit, a resize, a model file
    // arriving) and one frame is drawn. An idle viewport costs nothing.
    const tick = () => {
      raf = 0;
      const p = latest.current;
      const fresh = p.compiled !== loaded;
      if (fresh) { renderer.load(p.compiled); loaded = p.compiled; layout(); }
      const state = p.mode === 'setup' ? sampleBase(p.compiled) : sample(p.compiled, clock.get());
      renderer.apply(state, { ghostHidden: p.mode === 'setup', helpers: true });
      // Model files load in the background: draw again when they have arrived.
      if (fresh) renderer.whenLoaded().then(invalidate);
      for (const id of p.hiddenIds ?? []) { const object = renderer.object3d(id); if (object) object.visible = false; }
      const target = p.selectedId ? renderer.object3d(p.selectedId) : undefined;
      // The gizmo owns the dragged transform until the edit round-trips through the document.
      if (drag && target) {
        target.position.set(...drag.snapshot.position);
        target.rotation.set(...(drag.snapshot.rotation.map(d => d * Math.PI / 180) as Vec3));
        target.scale.set(...drag.snapshot.scale);
      }
      const movable = !!target && p.selectedId !== null && !p.lockedIds?.has(p.selectedId) && PRIMITIVES[p.compiled.types[p.selectedId]]?.transform;
      if (movable && gizmo.object !== target) gizmo.attach(target!);
      if (!movable && gizmo.object) gizmo.detach();
      gizmo.setMode(p.gizmo);
      const camera = p.view === 'free' ? freeCam : renderer.camera;
      gizmo.camera = camera;
      helper.visible = !!movable;
      orbit.enabled = p.view === 'free' && !gizmo.dragging;
      const orbitMoving = p.view === 'free' ? orbit.update() : false;
      grid.visible = p.view === 'free';
      grid.position.y = p.compiled.stage.floorY;
      box.visible = !!target && target.visible;
      if (target) box.setFromObject(target);
      // The finish (depth of field, ambient occlusion, grain) is the shot's look: the scene camera shows it, and
      // the free view stays plain and fast for editing.
      renderer.render(camera, { captions: p.view === 'scene' && p.mode === 'animate', effects: p.view === 'scene' });
      if (orbitMoving || drag) invalidate();
    };

    const layout = () => {
      const el = wrap.current, f = frame.current;
      if (!el || !f) return;
      const [vw, vh] = aspectSize(latest.current.compiled.stage);
      const { clientWidth: W, clientHeight: H } = el;
      const w = Math.max(1, Math.floor(Math.min(W, H * vw / vh))), h = Math.max(1, Math.floor(w * vh / vw));
      f.style.width = `${w}px`;
      f.style.height = `${h}px`;
      renderer.setSize(w, h, Math.min(2, window.devicePixelRatio));
      freeCam.aspect = w / h;
      freeCam.updateProjectionMatrix();
      invalidate();
    };
    const observer = new ResizeObserver(layout);
    observer.observe(wrap.current!);
    const unsubscribeClock = clock.subscribe(invalidate);
    orbit.addEventListener('change', invalidate);

    let down: { x: number; y: number } | null = null;
    const el = canvas.current!;
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4 || gizmo.dragging || (gizmo as unknown as { axis: string | null }).axis) { down = null; return; }
      down = null;
      const rect = el.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      latest.current.onSelect(renderer.pick(ndc, latest.current.view === 'free' ? freeCam : renderer.camera), e.shiftKey || e.metaKey || e.ctrlKey);
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);

    props.apiRef.current = {
      freeCamera: () => ({ position: r3(freeCam.position), lookAt: r3(orbit.target), fov: round(freeCam.fov, 1) }),
      resetFreeCamera: resetFree,
      focusSelected: () => {
        const id = latest.current.selectedId, o = id ? renderer.object3d(id) : undefined;
        if (!o) return;
        const center = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
        freeCam.position.add(center.clone().sub(orbit.target));
        orbit.target.copy(center);
      },
    };

    invalidate();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      unsubscribeClock();
      orbit.removeEventListener('change', invalidate);
      invalidateRef.current = () => undefined;
      observer.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      gizmo.dispose();
      orbit.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="viewport" ref={wrap}>
      <div className="viewport-frame" ref={frame}>
        <canvas ref={canvas} aria-label="Scene preview" />
        {props.reference && <img className="reference" src={props.reference.src} alt="" style={{ opacity: props.reference.opacity, transform: `translate(${props.reference.offset?.[0] ?? 0}%, ${props.reference.offset?.[1] ?? 0}%) scale(${props.reference.scale ?? 1})`, mixBlendMode: props.reference.blend ?? 'screen' }} />}
        {props.guides && <div className="safe-guides" aria-hidden="true"><span className="guide-title" /><span className="guide-action" /><i className="guide-v" /><i className="guide-h" /></div>}
        {props.mode === 'setup' && <div className="viewport-badge">Setup · editing starting positions</div>}
      </div>
    </div>
  );
}
