// The 3D stage: a take of the studio's drawn by its own renderer (src/mg/render3d.ts) and evaluator (src/mg/evaluate.ts),
// unchanged. The lesson sets the take's clock; the channels the learner owns are written over what the take gives them.
// The look and parts arrive as a module (built, never compiled from a string here, so a page that forbids eval runs it).
import * as THREE from 'three';
import { lessonClock } from './clock.ts';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { evaluate, type Env } from '../mg/evaluate.ts';
import { solveTiming } from '../mg/time.ts';
import { KIT_DEFS } from '../mg/kit.ts';
import { MODELS, Renderer3D, type Compiled3D } from '../mg/render3d.ts';
import type { FrameState, LayerState, View3D } from '../mg/types.ts';
import type { Lesson } from './types.ts';

// What a look's code reaches as LINES and ADD: the same as compile3D hands it (render3d.ts keeps its own copies private).
const LINES = { LineMaterial, LineSegments2, LineSegmentsGeometry };
const ADD = { RoundedBoxGeometry, RoomEnvironment, EffectComposer, RenderPass, GTAOPass, OutputPass, UnrealBloomPass, BokehPass, ShaderPass };
export type StageModule = (three: typeof THREE, lines: typeof LINES, models: typeof MODELS, add: typeof ADD) => Compiled3D;

export class Stage {
  readonly renderer: Renderer3D;
  private readonly env: Env;
  private frameState: FrameState | null = null;
  private lastT = NaN;
  private readonly byId = new Map<string, LayerState>();

  constructor(canvas: HTMLCanvasElement, link: StageModule, private readonly lesson: Lesson, root: URL, landed: () => void) {
    const at = (u: string) => new URL(u, root).href;
    // models and pictures by paths relative to the lesson's root, and a draw when one lands; what is still on its way
    // kept by address (the player's loading screen and a step's loading note read it)
    const wait = (u: string) => { this.asked.add(u); this.pending.add(u); }, got = (u: string) => { this.pending.delete(u); landed(); };
    const models = {
      ...MODELS,
      texture: (u: string) => { wait(u); return MODELS.texture(at(u)).then(t => { got(u); return t; }, e => { got(u); throw e; }); },
      hdr: (u: string) => { wait(u); return MODELS.hdr(at(u)).then(t => { got(u); return t; }, e => { got(u); throw e; }); },
      load: (u: string, done?: (m: THREE.Object3D) => void) => { wait(u); return MODELS.load(at(u), m => { done?.(m); got(u); }); },
    } as typeof MODELS;
    this.renderer = new Renderer3D(canvas, link(THREE, LINES, models, ADD), lesson.stage.frame);
    this.renderer.reads = new Map();
    this.env = { timing: solveTiming(lesson.stage.scene.seq), defs: { ...KIT_DEFS, ...lesson.stage.scene.defs } };
  }

  /** Assets asked for, and those still on their way (paths as the parts gave them). */
  readonly asked = new Set<string>();
  readonly pending = new Set<string>();
  /** How much of what matches `part` (a piece of a path) has landed, 0 → 1 (1 when none was asked for). */
  loaded(part: string): number {
    const all = [...this.asked].filter(u => u.includes(part));
    return all.length ? all.filter(u => !this.pending.has(u)).length / all.length : 1;
  }

  /** The picture's frame changed (a card that takes its page's shape): what picks and projects measures against. */
  resize(w: number, h: number) { (this.lesson.stage as { frame: [number, number] }).frame = [w, h]; (this.renderer as unknown as { framePx: [number, number] }).framePx = [w, h]; }

  /** The frame as it was drawn last: the take at its t with the owned channels written over it (the studio's Overlap view reads who shows where). */
  get drawn(): FrameState | null { return this.frameState; }

  /** The camera the last frame was drawn with (a flight starts from it). */
  lastView: { view3d: View3D; up3d?: [number, number, number] } | null = null;

  /**
   * The take at t, with the owned channels written over it, drawn. Evaluated again only when t moves. `view` puts the
   * camera elsewhere (a flight between two steps' views).
   */
  draw(t: number, owned: [string, string, number][], view?: { view3d: View3D; up3d?: [number, number, number] }, adjust?: (v: View3D) => View3D) {
    if (!this.frameState || t !== this.lastT) {
      this.frameState = evaluate(this.lesson.stage.scene.seq, t, this.env);
      this.lastT = t;
      this.byId.clear();
      const walk = (l: LayerState) => { this.byId.set(l.id, l); l.children.forEach(walk); };
      this.frameState.layers.forEach(walk);
    }
    for (const [node, channel, value] of owned) { const l = this.byId.get(node); if (l) l.ch[channel] = value; }
    const fs = view ? { ...this.frameState, view3d: view.view3d, up3d: view.up3d ?? this.frameState.up3d } : this.frameState;
    this.lastView = fs.view3d ? { view3d: [...fs.view3d] as View3D, up3d: fs.up3d } : null;
    // (a narrow card frames the same view its own way: flights still start from the view as the take has it)
    lessonClock.during(() => this.renderer.frame(adjust && fs.view3d ? { ...fs, view3d: adjust(fs.view3d) } : fs));
  }

  /**
   * Whether a channel's moving can change the picture now: its node's component reads it, and something of the node
   * shows where the last frame's camera looks. (What sits in many places at once, instances, counts as showing.)
   */
  shows(node: string, channel: string): boolean {
    const reads = this.renderer.reads?.get(node), root = this.renderer.objectOf(node);
    if (!root || (reads && !reads.has(channel) && !reads.has('*'))) return false;
    for (let p: THREE.Object3D | null = root.parent; p; p = p.parent) if (!p.visible) return false;
    const cam = this.renderer.camera, frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), ball = new THREE.Sphere();
    const seen = (o: THREE.Object3D): boolean => {
      if (!o.visible) return false;
      const m = o as THREE.Mesh;
      if ((m.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine || (o as THREE.Sprite).isSprite) && m.geometry) {
        if ((o as THREE.InstancedMesh).isInstancedMesh || !o.frustumCulled) return true;
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
        if (m.geometry.boundingSphere && frustum.intersectsSphere(ball.copy(m.geometry.boundingSphere).applyMatrix4(o.matrixWorld))) return true;
      }
      return o.children.some(seen);
    };
    return seen(root);
  }

  /** The camera as the take has it at t (a step's resting view, where a flight lands). */
  viewAt(t: number): { view3d: View3D; up3d?: [number, number, number] } | null {
    const f = evaluate(this.lesson.stage.scene.seq, t, this.env);
    return f.view3d ? { view3d: [...f.view3d] as View3D, up3d: f.up3d } : null;
  }

  /** Where a part's named point is in the frame (frame px), under the last frame's camera; null while it is hidden. */
  anchor(node: string, name: string): [number, number] | null {
    const o = this.renderer.objectOf(node), a = o?.userData.anchors?.[name] as [number, number, number] | undefined;
    if (!o || !a) return null;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return null;
    const p = o.localToWorld(new THREE.Vector3(...a));
    return this.renderer.project([p.x, p.y, p.z]);
  }

  /** A drawing a part makes (its userData.drawings[name]: a key that changes when it would, and its SVG). */
  drawing(node: string, name: string): { key: () => string; svg: () => string } | null {
    return (this.renderer.objectOf(node)?.userData.drawings as Record<string, { key: () => string; svg: () => string }> | undefined)?.[name] ?? null;
  }

  /** A node's channel as the last frame had it (the take's value, or the lesson's written over it). */
  channel(node: string, channel: string): number | undefined { const v = this.byId.get(node)?.ch[channel]; return typeof v === 'number' ? v : undefined; }

  /** How far in front of the camera a part's named point is (along its view, in the world's units), under the last frame's camera. */
  depthOf(node: string, name: string): number | null {
    const o = this.renderer.objectOf(node), a = o?.userData.anchors?.[name] as [number, number, number] | undefined;
    if (!o || !a) return null;
    const cam = this.renderer.camera;
    return -o.localToWorld(new THREE.Vector3(...a)).applyMatrix4(cam.matrixWorldInverse).z;
  }

  /**
   * What a point of the frame (frame px) meets first in a node, and how far in front of the camera that is (along its
   * view): where a camera would focus when the picture is tapped there. Null on nothing (the sky). What is marked noPick
   * (grass by the ten thousand) is not tried at all.
   */
  depthAt(node: string, px: number, py: number): { z: number; path: string[] } | null {
    const root = this.renderer.objectOf(node);
    if (!root) return null;
    const [FW, FH] = this.lesson.stage.frame, ray = new THREE.Raycaster(), cam = this.renderer.camera;
    ray.setFromCamera(new THREE.Vector2(px / FW * 2 - 1, 1 - py / FH * 2), cam);
    const list: THREE.Object3D[] = [];
    const walk = (o: THREE.Object3D) => { if (!o.visible || o.userData.noPick) return; if ((o as THREE.Mesh).isMesh) list.push(o); o.children.forEach(walk); };
    for (let p: THREE.Object3D | null = root.parent; p; p = p.parent) if (!p.visible) return null;
    walk(root);
    const hit = ray.intersectObjects(list, false)[0];
    if (!hit) return null;
    const path: string[] = [];
    for (let o: THREE.Object3D | null = hit.object; o && o !== root.parent; o = o.parent) { const n = (o.userData.part as string | undefined) || o.name; if (n && n !== path[0]) path.unshift(n); }
    return { z: -hit.point.clone().applyMatrix4(cam.matrixWorldInverse).z, path };
  }

  /**
   * The names on the way down to what a point of the frame meets first in a node, skipping what is marked noPick (a
   * lens's front glass lies over its blades): render3d's pick() takes the glass.
   */
  pick(node: string, px: number, py: number): string[] | null {
    const root = this.renderer.objectOf(node);
    if (!root) return null;
    const [FW, FH] = this.lesson.stage.frame, ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(px / FW * 2 - 1, 1 - py / FH * 2), this.renderer.camera);
    const shown = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible || p.userData.noPick) return false; return true; };
    const hit = ray.intersectObject(root, true).find(h => (h.object as THREE.Mesh).isMesh && shown(h.object));
    if (!hit) return null;
    const path: string[] = [];
    for (let o: THREE.Object3D | null = hit.object; o && o !== root.parent; o = o.parent) { const n = (o.userData.part as string | undefined) || o.name; if (n && n !== path[0]) path.unshift(n); }
    return path;
  }

  /**
   * Which way round, on the picture, a turn of a node about its own z axis through a named point goes: -1 when its
   * +x → +y quarter turn runs anticlockwise as the picture shows it (seen from its +z side), 1 when it runs clockwise.
   */
  turnSign(node: string, name: string): number {
    const o = this.renderer.objectOf(node), a = o?.userData.anchors?.[name] as [number, number, number] | undefined;
    if (!o || !a) return -1;
    const at = (dx: number, dy: number) => { const p = o.localToWorld(new THREE.Vector3(a[0] + dx, a[1] + dy, a[2])); return this.renderer.project([p.x, p.y, p.z]); };
    const c = at(0, 0), px = at(30, 0), py = at(0, 30);
    if (!c || !px || !py) return -1;
    let d = Math.atan2(py[1] - c[1], py[0] - c[0]) - Math.atan2(px[1] - c[1], px[0] - c[0]);
    if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
    return d < 0 ? -1 : 1;
  }

  /** What a point of the frame (frame px) meets first among the nodes shown: the node, and the names down to the piece. */
  pickAny(px: number, py: number): { node: string; path: string[] } | null {
    const nodes = this.renderer.shown(), roots = new Map(nodes.map(n => [n.obj, n.id]));
    const [FW, FH] = this.lesson.stage.frame, ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(px / FW * 2 - 1, 1 - py / FH * 2), this.renderer.camera);
    const shown = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible || p.userData.noPick) return false; return true; };
    const hit = ray.intersectObjects(nodes.map(n => n.obj), true).find(h => (h.object as THREE.Mesh).isMesh && shown(h.object));
    if (!hit) return null;
    let o: THREE.Object3D | null = hit.object;
    while (o && !roots.has(o)) o = o.parent;
    if (!o) return null;
    const node = roots.get(o)!;
    return { node, path: this.pick(node, px, py) ?? [] };
  }

  /** Milliseconds one evaluation of the take takes, over n (check B3). */
  timeEvaluate(n: number): number {
    const seq = this.lesson.stage.scene.seq, t0 = performance.now();
    for (let i = 0; i < n; i++) evaluate(seq, (i % 100) / 100 * (seq.length || 1), this.env);
    return (performance.now() - t0) / n;
  }

  dispose() {
    this.renderer.dispose();
    this.renderer.renderer.forceContextLoss();
  }
}
