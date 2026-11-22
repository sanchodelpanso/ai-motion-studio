// What a motion graph's component or nodes look like drawn on their own (Objects, docs/motion-graph-plan.md MG-07):
// a component through its states (at rest, then each channel from 0 to 1), one of its moves, in one of its poses, with
// channels and params held by hand (the studio's rig), or nodes where they are in their scene over its time, live; and
// measured on request, every frame drawn and timed, with a strip of what it draws, and the same frames through the GPU
// compositor. useBench holds all of it; the bottom drawer (Bench, in the scene context) and the component studio
// (ComponentStudio.tsx) draw it their own ways.
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { tr } from '../i18n/index.ts';
import { benchComponent, benchGL, benchNodes, placeBox, restOf, stats, sweep, W, H, type BenchResult, type GLBenchResult, type Stats } from '../mg/bench.ts';
import { evaluate } from '../mg/evaluate.ts';
import { moveFrames } from '../mg/moves.ts';
import { Compositor, type View3D } from '../mg/compositor.ts';
import { paintFlat, type CompiledComponents } from '../mg/flat.ts';
import { Renderer3D, type Compiled3D } from '../mg/render3d.ts';
import { ORBIT_REST, fitView, layerOf, orbit as orbitView, type Orbit } from './mg3d-view.ts';
import type { Timing } from '../mg/time.ts';
import type { ComponentDef, Instance, MotionSceneView, MotionView, Value } from '../mg/types.ts';
import { typeColour } from '../mg/wireframe.ts';

export interface Use { key: string; node: Instance; params: Record<string, Value>; box: [number, number, number, number] }
/** A component type as the board has it: the board's, or a take's own (`own` its key). */
export interface Entry { type: string; own?: string; def: ComponentDef; coded: boolean; uses: Use[]; sheet?: string }
export type Target =
  /** `ch` and `params`: held by hand (the studio's rig) over its rest and its node's params; `ch` stops the loop through its states. */
  | { kind: 'component'; entry: Entry; use: number; move?: string; pose?: string; ch?: Record<string, number>; params?: Record<string, Value> }
  | { kind: 'nodes'; key: string; ids: string[] };
/** One type drawn with an earlier version of its code (api.ts TypeVersion): its type, the version's id, and the take whose own type it is. */
export interface Version { type: string; id: string; take?: string }
/** The look's components compiled for a scene: its 2D components (made), or a 3D world's (made3d, MG-19); with a version, that one type drawn from it. */
export type CompiledFor = (key: string, version?: Version) => Promise<{ made: CompiledComponents; made3d?: Compiled3D; ms: number }>;
/**
 * A mark the creator put on the picture for the agent: numbered, where it was put (fractions of the picture) and, on a
 * 3D model, the part it landed on and the world point, so it follows the model as the camera turns.
 */
export interface Pin { n: number; fx: number; fy: number; part?: string; path?: string[]; point?: [number, number, number] }

export const sceneName = (s: MotionSceneView) => `${String(s.index + 1).padStart(2, '0')} · ${s.title}${s.key !== s.scene ? ` · ${tr('take')} ${s.key.split('@')[1]}` : ''}`;
const ms = (v: number) => v < 10 ? v.toFixed(2) : v.toFixed(1);
export const timingOf = (s: MotionSceneView): Timing => ({ laid: new Map(s.laid), solved: new Map(s.solved), dropped: s.dropped });

/** The live view's own camera, over the picture: moved (frame px), zoomed and turned about the frame's centre. */
interface Cam { x: number; y: number; zoom: number; rot: number }
const AT_REST: Cam = { x: 0, y: 0, zoom: 1, rot: 0 };
const FLAT3D: View3D = { rx: -.3, ry: .4, spread: 50, zoom: .75, x: 0, y: 0 };
const isRest = (c: Cam) => c.x === 0 && c.y === 0 && c.zoom === 1 && c.rot === 0;

export interface BenchArgs {
  target: Target; data: MotionView; compiledFor: CompiledFor;
  /** The studio's pins, and the layer their markers are in: placed every frame, so a pin on a 3D model follows the camera. */
  pins?: Pin[]; pinLayer?: RefObject<HTMLElement | null>;
  /** A click on the picture that was not a drag: where, as fractions of it, and whether Alt was held. */
  onPoint?(at: { fx: number; fy: number; alt: boolean }): void;
  /** The element the picture may fill: a 3D component on its own is drawn at that element's shape rather than a 16:9 frame. */
  fill?: RefObject<HTMLElement | null>;
}

/**
 * What is drawn on its own, playing live with each frame's time, and measured on request: every frame drawn and timed
 * (a component through its channels; nodes over their scene, against the same frames with nothing drawn), with a strip.
 */
export function useBench({ target, data, compiledFor, pins, pinLayer, onPoint, fill }: BenchArgs) {
  const key = target.kind === 'component' ? target.entry.uses[target.use].key : target.key;
  const sv = data.scenes.find(s => s.key === key)!;
  const [made, setMade] = useState<Awaited<ReturnType<CompiledFor>> | null>(null);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  const [live, setLive] = useState<{ ms: number; label: string } | null>(null);
  const [result, setResult] = useState<BenchResult | null>(null);
  const [measuring, setMeasuring] = useState<number | null>(null);
  // the same frames through the GPU compositor (MG-17 phase 0.2), optionally with one node tilted in 3D
  const [gl, setGl] = useState<GLBenchResult | null>(null);
  const [tilt, setTilt] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null), glCanvas = useRef<HTMLCanvasElement>(null), comp = useRef<Compositor | null>(null);
  // the live view's camera: free in 2D (pan, zoom, turn), or the frame's layers as cards in 3D (orbit), for nodes
  const [cam, setCam] = useState<Cam>(AT_REST);
  const [mode, setMode] = useState<'2d' | '3d'>('2d');
  const [orbit, setOrbit] = useState<View3D>(FLAT3D);
  // a 3D world (MG-19): drawn by its own renderer, its free camera turning the 3D camera itself
  const [orb, setOrb] = useState<Orbit>(ORBIT_REST);
  const r3 = useRef<Renderer3D | null>(null), fitted = useRef<ReturnType<typeof fitView> | null>(null);
  const view = useRef({ cam, mode, orbit, orb, world3d: false });
  view.current = { cam, mode, orbit, orb, world3d: !!made?.made3d };
  // what is shown of the frame time and its label changes a few times a second, however fast the picture is drawn
  const avg = useRef({ ms: 0, at: 0 });
  const note = (took: number, label: string, force = false) => {
    const a = avg.current, now = performance.now();
    a.ms = a.ms ? a.ms * .9 + took * .1 : took;
    if (force || now - a.at > 250) { a.at = now; setLive({ ms: a.ms, label }); }
  };
  const pinsRef = useRef<Pin[]>([]), pinLayerRef = useRef<RefObject<HTMLElement | null> | undefined>(undefined), onPointRef = useRef(onPoint);
  pinsRef.current = pins ?? []; pinLayerRef.current = pinLayer; onPointRef.current = onPoint;
  useEffect(() => () => { r3.current?.dispose(); r3.current = null; }, []);
  useEffect(() => () => { comp.current?.dispose(); comp.current = null; }, []);
  useEffect(() => { let gone = false; compiledFor(key).then(m => !gone && setMade(m), e => !gone && setError((e as Error).message)); return () => { gone = true; }; }, [key, compiledFor]);
  // code compiled anew (saved elsewhere, or another version): the 3D renderer is built again, fitted to what it builds now
  useEffect(() => { r3.current?.dispose(); r3.current = null; fitted.current = null; }, [made]);

  // a 3D component on its own fills the element it is in; everything else is a 1600 × 900 frame
  const [room, setRoom] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = fill?.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setRoom({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [fill]);
  const filling = !!room && !!made?.made3d && target.kind === 'component';
  const size = useMemo(() => filling && room ? { w: 1600, h: Math.min(2000, Math.max(560, Math.round(1600 * room.h / Math.max(1, room.w) / 20) * 20)) } : { w: W, h: H }, [filling, room]);
  const timing = useMemo(() => timingOf(sv), [sv]);
  const only = useMemo(() => target.kind === 'nodes' && target.ids.length ? new Set(target.ids) : undefined, [target]);
  const use = useMemo(() => {
    if (target.kind !== 'component') return null;
    const u = target.entry.uses[target.use], pose = target.pose ? target.entry.def.poses?.[target.pose] : undefined;
    return pose || target.params ? { ...u, params: { ...u.params, ...pose?.params, ...target.params } } : u;
  }, [target]);
  // nodes in their scene loop over the time their clips play (a breath before and after), not the scene's whole length
  const span = useMemo<[number, number] | null>(() => {
    if (!only) return null;
    // (clips that only set a channel as the scene starts, a hundredth of a second long, do not say when it is shown)
    const windows = sv.seq.clips.flatMap(c => only.has(c.target) && c.length >= .05 ? [timing.solved.get(c.id)] : []).filter((w): w is [number, number] => !!w);
    if (!windows.length) return null;
    return [Math.max(0, Math.min(...windows.map(w => w[0])) - 1), Math.min(sv.duration, Math.max(...windows.map(w => w[1])) + 1.5)];
  }, [only, sv, timing]);
  const from = span ? span[0] : 0;
  const manual = target.kind === 'component' && !!target.ch;
  const frames = useMemo(() => {
    if (target.kind !== 'component') return null;
    // held by hand: one frame, its channels as the rig has them (the clock goes on, for what moves by itself)
    if (target.ch) return [{ label: Object.entries(target.ch).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' · ') || tr('at rest'), ch: { ...restOf(target.entry.def), ...target.ch } }];
    // (a move from a breath at rest, so each loop is seen to start)
    return target.move ? (f => [...Array.from({ length: 12 }, () => ({ ...f[0], label: tr('at rest') })), ...f])(moveFrames(target.entry.def, target.move, use?.params))
      : sweep(target.entry.def);
  }, [target, use]);
  // (a 3D world has no flat components: its renderer draws)
  const draw = target.kind === 'component' && made?.made ? made.made.components[target.entry.type] : undefined;
  const length = manual ? 4 : frames ? frames.length / 30 : span ? Math.max(.5, span[1] - span[0]) : sv.duration;
  useEffect(() => { setT(cur => cur < from || cur > from + length + .001 ? from : cur); }, [from, length]);

  /** Where a pin is in the picture, as fractions of it: on a 3D model it follows the camera. */
  const pinAt = (p: Pin): [number, number] | null => {
    if (p.point && r3.current) { const xy = r3.current.project(p.point), [fw, fh] = r3.current.framePx; return xy ? [xy[0] / fw, xy[1] / fh] : null; }
    return [p.fx, p.fy];
  };
  const placePins = () => {
    const layer = pinLayerRef.current?.current;
    if (!layer) return;
    for (const el of layer.querySelectorAll<HTMLElement>('[data-pin]')) {
      const p = pinsRef.current.find(x => x.n === Number(el.dataset.pin)), at = p && pinAt(p);
      el.style.visibility = at ? 'visible' : 'hidden';
      if (at) { el.style.left = `${at[0] * 100}%`; el.style.top = `${at[1] * 100}%`; }
    }
  };
  useEffect(placePins, [pins]);

  // One frame at a time on screen: drawn and timed, as it plays or where the slider puts it.
  const paint = useCallback((at: number, force = false) => {
    const c = canvas.current?.getContext('2d', { willReadFrequently: true });
    if (!c || !made) return;
    const a = performance.now(), { cam: v, mode: m, orbit: o } = view.current;
    let label = '';
    const missing = (k: CanvasRenderingContext2D, l: { box: [number, number, number, number]; type: string }) => { const [x, y, w, h] = l.box; k.save(); k.setLineDash([8, 6]); k.strokeStyle = typeColour(l.type); k.lineWidth = 2; k.strokeRect(x, y, w, h); k.restore(); };
    try {
      if (made.made3d) {
        // a 3D world: its renderer draws on a canvas of its own, laid into the picture; the free camera orbits
        // (a component on its own fills the room it has, so its renderer is the picture's own size; a scene is a 1600 × 900 frame)
        const FW = c.canvas.width, FH = c.canvas.height;
        if (r3.current && (r3.current.framePx[0] !== FW || r3.current.framePx[1] !== FH)) { r3.current.dispose(); r3.current = null; fitted.current = null; }
        if (!r3.current) { const g = document.createElement('canvas'); g.width = FW; g.height = FH; r3.current = new Renderer3D(g, made.made3d, [FW, FH]); }
        const r = r3.current, ob = view.current.orb;
        if (frames && use && target.kind === 'component') {
          const f = frames[Math.min(frames.length - 1, Math.floor(at * 30))];
          fitted.current ??= fitView(r, target.entry.type, use.params, target.entry.def);
          r.frame({ t: at, view: [FW / 2, FH / 2, 1], view3d: orbitView(fitted.current, ob), layers: [layerOf(target.entry.type, use.params, f.ch)] });
          c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(r.canvas, 0, 0, FW, FH);
          label = f.label;
        } else {
          // the scene's world and its labels over it, the labels following what they name as the camera orbits
          const frame = evaluate(sv.seq, at, { timing, defs: data.defs });
          c.setTransform(W / 1600, 0, 0, H / 900, 0, 0);
          const moved = ob.yaw || ob.pitch || ob.zoom !== 1 || ob.x || ob.z;
          r.draw(c, { ...frame, layers: only ? frame.layers.filter(l => only.has(l.id)) : frame.layers, view3d: orbitView(frame.view3d ?? [0, 60, 80, 0, 0, 0, 35], ob), ...(moved && { up3d: undefined }) });
        }
        note(performance.now() - a, label, force);
        return;
      }
      if (m === '3d' && !frames && glCanvas.current) {
        // the frame's layers as cards in depth, orbited (the GPU compositor)
        comp.current ??= new Compositor(glCanvas.current);
        comp.current.frame(evaluate(sv.seq, at, { timing, defs: data.defs }), made.made, { t: at, duration: sv.duration, only, missing, view3d: o });
        note(performance.now() - a, tr('3D layers'), force);
        return;
      }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
      // what is drawn, under the live view's camera when it has moved (the look's background stays, its finish goes over)
      const content = (k: CanvasRenderingContext2D) => {
        if (frames && use && draw) {
          const f = frames[Math.min(frames.length - 1, Math.floor(at * 30))];
          k.save(); placeBox(k, use.box); draw(k, use.params, f.ch, { t: at, box: use.box }); k.restore();
          label = f.label;
        } else if (!frames) paintFlat(k, evaluate(sv.seq, at, { timing, defs: data.defs }), made.made, { only, missing });
      };
      // (a component on the look's background mid-way through a scene, past its transition in)
      const s = frames ? 30 : at;
      if (isRest(v)) made.made.frame(c, s, frames ? 60 : sv.duration, content);
      else {
        made.made.background(c, s);
        c.save(); c.translate(W / 2 + v.x, H / 2 + v.y); c.rotate(v.rot); c.scale(v.zoom, v.zoom); c.translate(-W / 2, -H / 2);
        content(c);
        c.restore();
        made.made.finish(c, s);
      }
      c.getImageData(0, 0, 1, 1);
      note(performance.now() - a, label, force);
    } catch (e) { setError((e as Error).message); } finally { placePins(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [made, frames, use, draw, sv, timing, data.defs, only]);
  useEffect(() => {
    if (!playing || measuring !== null || !made) return;
    let raf = 0;
    const t0 = performance.now() - (t - from) * 1000;
    let shown = 0;
    const step = () => {
      const now = performance.now(), at = from + ((now - t0) / 1000) % length;
      // the clock shown ticks about fifteen times a second; the picture is drawn every frame
      if (now - shown > 66) { shown = now; setT(at); }
      paint(at); raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // (t is where playing starts, read once)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, measuring, made, paint, length, from]);
  useEffect(() => { if (!playing) paint(t, true); }, [playing, t, paint, cam, mode, orbit, orb, size]);

  // The live view's camera by hand: the wheel zooms about the cursor (pinch too), a drag pans (Shift: turns), a double
  // click puts it back. In 3D a drag orbits the layers and Shift-drag moves them.
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect(), k = W / r.width, f = Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015));
      if (view.current.world3d) { setOrb(o => ({ ...o, zoom: Math.min(8, Math.max(.15, o.zoom * f)) })); return; }
      if (view.current.mode === '3d') { setOrbit(o => ({ ...o, zoom: Math.min(6, Math.max(.2, o.zoom * f)) })); return; }
      const sx = (e.clientX - r.left) * k - W / 2, sy = (e.clientY - r.top) * k - H / 2;
      // the point under the cursor stays under it
      setCam(c => { const z = Math.min(20, Math.max(.1, c.zoom * f)), g = z / c.zoom; return { ...c, zoom: z, x: (1 - g) * sx + g * c.x, y: (1 - g) * sy + g * c.y }; });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);
  const dragView = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect(), k = W / r.width, x0 = e.clientX, y0 = e.clientY, c0 = view.current.cam, o0 = view.current.orbit, b0 = view.current.orb, turn = e.shiftKey, alt = e.altKey;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, a0 = Math.atan2(y0 - cy, x0 - cx);
    let dragged = false;
    const move = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 3) dragged = true;
      const dx = (ev.clientX - x0) * k, dy = (ev.clientY - y0) * k;
      // a 3D world: a drag orbits the camera about what it looks at, Shift-drag moves that across the ground
      if (view.current.world3d) { setOrb(turn ? { ...b0, x: b0.x - dx * .15 / b0.zoom, z: b0.z - dy * .15 / b0.zoom } : { ...b0, yaw: b0.yaw - dx * .004, pitch: b0.pitch - dy * .003 }); return; }
      if (view.current.mode === '3d') setOrbit(turn ? { ...o0, x: o0.x + dx, y: o0.y + dy } : { ...o0, ry: o0.ry + dx * .0018, rx: Math.min(1.4, Math.max(-1.4, o0.rx - dy * .0018)) });
      else if (turn) setCam({ ...c0, rot: c0.rot + Math.atan2(ev.clientY - cy, ev.clientX - cx) - a0 });
      else setCam({ ...c0, x: c0.x + dx, y: c0.y + dy });
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      // a click that moved nothing: where, on the picture (a pin goes there)
      if (!dragged) onPointRef.current?.({ fx: (x0 - r.left) / r.width, fy: (y0 - r.top) / r.height, alt });
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };
  const resetView = () => { setCam(AT_REST); setOrbit(FLAT3D); setOrb(ORBIT_REST); };
  const viewAtRest = mode === '2d' && isRest(cam) && orb === ORBIT_REST;

  /** What a point of the picture lands on, on a 3D model (a pin's part and world point), or null. */
  const pickAt = (fx: number, fy: number) => {
    const id = target.kind === 'component' ? 'it' : target.ids[0];
    const r = r3.current;
    return r && id ? r.pick(id, fx * r.framePx[0], fy * r.framePx[1]) : null;
  };
  /** The picture as it is now, smaller, with the pins drawn on it (a JPEG data: URL), or null before it is drawn. */
  const capture = (marks: Pin[] = []): string | null => {
    const src = view.current.mode === '3d' && !frames ? glCanvas.current : canvas.current;
    if (!src || !made) return null;
    const out = document.createElement('canvas');
    out.width = 1280; out.height = Math.round(1280 * src.height / src.width);
    const c = out.getContext('2d')!;
    c.drawImage(src, 0, 0, out.width, out.height);
    for (const p of marks) {
      const at = pinAt(p);
      if (!at) continue;
      const x = at[0] * out.width, y = at[1] * out.height;
      c.beginPath(); c.arc(x, y, 17, 0, Math.PI * 2); c.fillStyle = '#f2b441'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#1b1d21'; c.stroke();
      c.fillStyle = '#1b1d21'; c.font = '700 20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(p.n), x, y + 1);
    }
    return out.toDataURL('image/jpeg', .88);
  };

  /** A 3D component through its sweep, built and drawn by its world's renderer, every frame timed with the GPU flushed. */
  const measure3D = async () => {
    const m3 = made?.made3d;
    if (!m3 || target.kind !== 'component' || !use) { setError(tr('Measuring a scene of a 3D world is not built yet: measure a component on its own.')); return; }
    setPlaying(false); setMeasuring(0); setResult(null); setError('');
    const g = document.createElement('canvas');
    g.width = W; g.height = H;
    const r = new Renderer3D(g, m3), { type, def } = target.entry;
    try {
      const list = sweep(def), steps = 30, ground = fitView(r, type, use.params, def), glc = (g.getContext('webgl2') ?? g.getContext('webgl')) as WebGL2RenderingContext | null;
      const one = (ch: Record<string, number>, at: number) => { r.frame({ t: at, view: [W / 2, H / 2, 1], view3d: ground, layers: [layerOf(type, use.params, ch)] }); glc?.finish(); };
      const took: number[] = [];
      let first = 0;
      for (const [i, f] of list.entries()) {
        if (i % 8 === 7) await new Promise<void>(done => { setMeasuring(i / list.length); setTimeout(done, 0); });
        const a = performance.now();
        one(f.ch, i / 30);
        const d = performance.now() - a;
        if (i === 0) first = d; else took.push(d);
      }
      // what it draws: at rest, and each channel at its end
      const strip = [list[0], ...Object.keys(def.channels).map((_, k) => list[(k + 2) * steps - 1])].map(f => {
        one(f.ch, 0);
        const k = document.createElement('canvas');
        k.width = 320; k.height = 180;
        k.getContext('2d')!.drawImage(g, 0, 0, k.width, k.height);
        return { label: f.label, url: k.toDataURL('image/jpeg', .82) };
      });
      setResult({ frames: list.length, draw: stats(took), first, strip });
    } catch (e) { setError((e as Error).message); } finally { r.dispose(); setMeasuring(null); }
  };

  const measure = async () => {
    if (made?.made3d) return measure3D();
    if (!made) return;
    setPlaying(false); setMeasuring(0); setResult(null); setError('');
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    c.canvas.width = W; c.canvas.height = H;
    try {
      setResult(target.kind === 'component' && use && draw
        ? await benchComponent(c, { draw, def: target.entry.def, params: use.params, box: use.box, made: made.made, onProgress: setMeasuring })
        : await benchNodes(c, { seq: sv.seq, timing, defs: data.defs, made: made.made, duration: sv.duration, only: only ?? new Set(sv.seq.instances.map(n => n.id)), onProgress: setMeasuring }));
    } catch (e) { setError((e as Error).message); }
    setMeasuring(null);
  };

  const measureGL = async () => {
    if (!made || target.kind !== 'nodes') return;
    setPlaying(false); setMeasuring(0); setGl(null); setError('');
    try {
      // (a group is not a surface: its children are)
      const first = target.ids.find(id => sv.seq.instances.find(n => n.id === id)?.type !== 'group') ?? sv.seq.instances.find(n => n.type !== 'camera' && n.type !== 'group')?.id;
      setGl(await benchGL({ seq: sv.seq, timing, defs: data.defs, made: made.made, duration: sv.duration, only, tilt: tilt && first ? { id: first, angle: .45 } : undefined, onProgress: setMeasuring }));
    } catch (e) { setError((e as Error).message); }
    setMeasuring(null);
  };
  const what = target.kind === 'component'
    ? `${target.move ? `${tr('Move')} ${target.move}` : manual ? tr('Held by hand') : tr('Its states')}: ${target.entry.type}${target.pose ? `, ${target.pose}` : ''}${target.entry.own ? ` (${target.entry.own})` : ''}, ${tr('as')} ${use!.node.id} ${tr('has it')}`
    : `${target.ids.length ? target.ids.join(', ') : tr('The whole scene')}, ${tr('live in')} ${sceneName(sv)}`;
  return {
    sv, made, error, setError, playing, setPlaying, t, setT, live, result, gl, measuring, tilt, setTilt, cam, mode, setMode, orbit, setOrbit, orb,
    canvas, glCanvas, stage, dragView, resetView, viewAtRest, measure, measureGL, frames, use, manual, from, length, size, what, pickAt, capture,
  };
}
export type BenchState = ReturnType<typeof useBench>;

const row = (name: string, s: Stats) => <tr><th>{name}</th><td>{ms(s.median)}</td><td>{ms(s.p95)}</td><td>{ms(s.max)}</td><td>{ms(s.mean)}</td></tr>;

/** What measuring found: the look compiled, each frame's time, and how many frames a second that allows. */
export function BenchNumbers({ B, target }: { B: BenchState; target: Target }) {
  const { made, result } = B;
  return <div className="mgc-bench-numbers">
    {made && <p className="mg-kv"><span>{tr('compiled')}</span> {ms(made.ms)} ms · {tr('the look and every component of the scene')}</p>}
    {result ? <>
      <table className="mgc-stats">
        <thead><tr><th>ms {tr('a frame')}</th><th>{tr('median')}</th><th>p95</th><th>{tr('max')}</th><th>{tr('mean')}</th></tr></thead>
        <tbody>
          {row(target.kind === 'component' ? tr('its draw') : tr('drawn'), result.draw)}
          {result.base && row(tr('nothing drawn'), result.base)}
          {result.evaluate && row(tr('evaluating the graph'), result.evaluate)}
        </tbody>
      </table>
      <p className="mg-kv"><span>{tr('frames')}</span> {result.frames} · {tr('the first')} {ms(result.first)} ms</p>
      {result.base && <p className="mg-kv"><span>{tr('its own cost')}</span> ≈ {ms(Math.max(0, result.draw.median - result.base.median))} ms {tr('a frame, over the background')}</p>}
      <p className="mg-kv"><span>{tr('at most')}</span> ≈ {Math.floor(1000 / Math.max(.01, result.draw.p95 + (result.evaluate?.p95 ?? 0)))} fps {tr('at p95, drawn alone in this browser')}</p>
    </> : <p className="hint">{tr('Measure every frame draws it at 30 frames a second over its time (a component: at rest, then each channel from 0 to 1), each frame timed with its pixels flushed.')}</p>}
  </div>;
}

/** The strips of what it drew, and the GPU compositor's numbers. */
export function BenchExtras({ B }: { B: BenchState }) {
  const { result, gl } = B;
  return <>
    {result && <div className="mgc-strip">{result.strip.map((s, i) => <figure key={i}><img src={s.url} alt="" /><figcaption>{s.label}</figcaption></figure>)}</div>}
    {gl && <div className="mgc-gl">
      <h4>{tr('GPU compositor')} · {gl.renderer}</h4>
      <table className="mgc-stats">
        <thead><tr><th>ms {tr('a frame')}</th><th>{tr('median')}</th><th>p95</th><th>{tr('max')}</th><th>{tr('mean')}</th></tr></thead>
        <tbody>
          {result?.draw && row(tr('2D canvas, as now'), result.draw)}
          {row(tr('GPU compositor, all of it'), gl.total)}
          {row(tr('… repainting surfaces'), gl.repaint)}
          {row(tr('… uploading them to the GPU'), gl.upload)}
          {row(tr('… compositing'), gl.composite)}
        </tbody>
      </table>
      <p className="mg-kv"><span>{tr('repainted')}</span> {gl.repainted.toFixed(2)} {tr('of')} {gl.surfaces} {tr('surfaces a frame on average (a group\'s children are surfaces; the background and finish only when they change with time)')} · {tr('the first frame')} {ms(gl.first)} ms</p>
      <p className="mg-kv"><span>{tr('differs')}</span> {gl.differ.map(d => `${(d.share * 100).toFixed(2)}% ${tr('at')} ${d.t.toFixed(1)} s`).join(' · ')} {tr('from the 2D canvas (filtering at edges, and drawing past a node\'s box is cut at its margin)')}</p>
      {!result && <p className="hint">{tr('Measure every frame too, to compare with the 2D canvas.')}</p>}
      <div className="mgc-strip">{gl.strip.map((s, i) => <figure key={i}><img src={s.url} alt="" /><figcaption>{s.label}</figcaption></figure>)}</div>
    </div>}
  </>;
}

/** The scene context's drawer: the live view, with its measuring beside it. */
export function Bench({ target, data, compiledFor, onClose, onUse, onScene }: {
  target: Target; data: MotionView; compiledFor: CompiledFor; onClose(): void; onUse(use: number): void;
  /** A component's node played in its scene instead (its node alone, over the scene's time). */
  onScene(key: string, node: string): void;
}) {
  const B = useBench({ target, data, compiledFor });
  const { made, error, playing, setPlaying, t, setT, live, measuring, tilt, setTilt, cam, mode, setMode, orbit, setOrbit, orb, canvas, glCanvas, stage, dragView, resetView, frames, use, from, length, what } = B;
  return <div className="mgc-bench" aria-label={what}>
    <div className="mgc-bench-head">
      <h3>{what}</h3>
      {target.kind === 'component' && target.entry.uses.length > 1 && <label className="mg-scene">{tr('as the node')}
        <select value={target.use} onChange={e => onUse(Number(e.target.value))}>{target.entry.uses.map((u, i) => <option key={i} value={i}>{u.node.id} · {u.key}</option>)}</select>
      </label>}
      {use && <button type="button" className="btn" onClick={() => onScene(use.key, use.node.id)} title={tr('Its node alone, where it is in its scene, over the scene\'s time with its clips')}>{tr('Play it in its scene')}</button>}
      <button type="button" className="btn ghost" onClick={() => setPlaying(p => !p)} disabled={measuring !== null}>{playing ? tr('Pause') : tr('Play')}</button>
      <button type="button" className="btn" onClick={() => void B.measure()} disabled={!made || measuring !== null}>{measuring !== null ? `${tr('Measuring')}… ${Math.round(measuring * 100)}%` : tr('Measure every frame')}</button>
      {target.kind === 'nodes' && <>
        <button type="button" className="btn ghost" onClick={() => void B.measureGL()} disabled={!made || measuring !== null} title={tr('The same frames through the GPU compositor: each node drawn once into a surface and laid down by WebGL, drawn again only when its content changes')}>{tr('Measure with the GPU compositor')}</button>
        <label className="mg-check" title={tr('Tilts the first ticked node (or the scene\'s first) 25° in 3D in the compositor\'s strip')}><input type="checkbox" checked={tilt} onChange={e => setTilt(e.target.checked)} /> {tr('tilt one node in 3D')}</label>
      </>}
      <button type="button" className="btn ghost" onClick={onClose}>{tr('Close')}</button>
    </div>
    {error && <p className="mg-note err">{error}</p>}
    {target.kind === 'component' && (target.move
      ? <p className="hint mgc-bench-why">{target.entry.def.moves?.[target.move]?.about} ({tr('looping')}; {Object.keys(target.entry.def.moves?.[target.move]?.keys ?? {}).join(', ')})</p>
      : <p className="hint mgc-bench-why">{tr('A test loop of what it can do, not its scene: a second at rest, then each channel from 0 to 1 in turn')} ({Object.keys(target.entry.def.channels).join(', ') || tr('none')}). {tr('The label under the picture says where it is.')}</p>)}
    <div className="mgc-bench-main">
      <div className="mgc-bench-stage">
        <div ref={stage} className={`mgc-bench-view${mode === '3d' ? ' in-3d' : ''}`} onPointerDown={dragView} onDoubleClick={resetView}
          title={mode === '3d' ? tr('Drag to orbit the layers, Shift-drag to move them, the wheel to zoom; double-click puts it back') : tr('Drag to pan, Shift-drag to turn, the wheel (or a pinch) to zoom; double-click puts it back')}>
          <canvas ref={canvas} width={W} height={H} aria-label={what} hidden={mode === '3d'} />
          <canvas ref={glCanvas} width={W} height={H} aria-label={`${what}: ${tr('its layers in 3D')}`} hidden={mode !== '3d'} />
        </div>
        <div className="mgc-cam">
          <div className="mg-seg" role="group" aria-label={tr('View')}>
            <button type="button" className={`btn ghost${mode === '2d' ? ' on' : ''}`} aria-pressed={mode === '2d'} onClick={() => setMode('2d')}>{tr('Free camera')}</button>
            <button type="button" className={`btn ghost${mode === '3d' ? ' on' : ''}`} aria-pressed={mode === '3d'} disabled={!!frames || !!made?.made3d} onClick={() => setMode('3d')}
              title={frames ? tr('For nodes and scenes: a component on its own is one layer') : tr('The frame\'s layers as cards pulled apart in depth, to orbit: what is over what, not a 3D model (the drawings are flat)')}>{tr('3D layers')}</button>
          </div>
          {made?.made3d
            ? <span className="mg-time">{tr('3D camera')} · {Math.round(orb.yaw * 180 / Math.PI)}° · {Math.round(orb.zoom * 100)}%</span>
            : mode === '2d'
            ? <span className="mg-time">{Math.round(cam.zoom * 100)}% · {Math.round(cam.rot * 180 / Math.PI)}°</span>
            : <label className="mg-check">{tr('apart')} <input type="range" min={0} max={240} step={5} value={orbit.spread} onChange={e => setOrbit(o => ({ ...o, spread: Number(e.target.value) }))} aria-label={tr('How far apart the layers are')} /></label>}
          <button type="button" className="btn ghost" onClick={resetView} disabled={B.viewAtRest}>{tr('Reset view')}</button>
          <span className="hint">{made?.made3d ? tr('a 3D world: drag orbits the camera · Shift-drag moves it · wheel goes closer') : mode === '3d' ? tr('drag orbits · Shift-drag moves · wheel zooms') : tr('drag pans · Shift-drag turns · wheel zooms')}</span>
        </div>
        <div className="mg-transport">
          <span className="mg-time">{t.toFixed(2)} / {(from + length).toFixed(2)} s{live?.label ? ` · ${live.label}` : ''}</span>
          <input type="range" min={from} max={from + length} step={1 / 30} value={t} onChange={e => { setPlaying(false); setT(Number(e.target.value)); }} aria-label={tr('Playhead')} />
          <span className="mg-time" title={tr('Each frame shown here, the look\'s background and finish with it')}>{live ? `${ms(live.ms)} ms ${tr('a frame shown')}` : ''}</span>
        </div>
      </div>
      <BenchNumbers B={B} target={target} />
    </div>
    <BenchExtras B={B} />
  </div>;
}
