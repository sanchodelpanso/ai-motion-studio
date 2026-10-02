import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ASPECTS, type CameraDef, type CaptionState, type Compiled, type FrameState, type StageDef, type Vec3 } from '../engine';
import { Finish, finishActive, type FinishSettings } from './finish';
import { Model } from './model';
import { ImagePlane, Mosaic } from './picture';
import { PRIMITIVE_CLASSES, type Primitive, type UpdateContext } from './primitives';
import { drawText } from './text';

const CLASSES: Record<string, new (id: string) => Primitive> = { ...PRIMITIVE_CLASSES, model: Model, image: ImagePlane, mosaic: Mosaic };

export interface ApplyOptions {
  /** Drive the render camera from the scene's animated camera. */
  sceneCamera?: boolean;
  /** Show hidden objects as faint ghosts so they can be selected (studio setup view). */
  ghostHidden?: boolean;
  /** Draw editing aids that belong in the studio and not in a render, such as bone markers. */
  helpers?: boolean;
}

/**
 * World matrices of the setup pose. A skin binds in this pose, so it has to come from the scene as
 * written rather than from whatever frame happens to be on screen.
 */
function restPose(compiled: Compiled) {
  const world = new Map<string, THREE.Matrix4>();
  const local = (id: string) => {
    const p = compiled.base[id] ?? {};
    if (!p.position) return new THREE.Matrix4();
    const [rx, ry, rz] = p.rotation as Vec3;
    return new THREE.Matrix4().compose(
      new THREE.Vector3(...(p.position as Vec3)),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(rx), THREE.MathUtils.degToRad(ry), THREE.MathUtils.degToRad(rz))),
      new THREE.Vector3(...(p.scale as Vec3)),
    );
  };
  const resolve = (id: string, seen: Set<string>): THREE.Matrix4 => {
    const done = world.get(id);
    if (done) return done;
    const parent = compiled.parents[id];
    seen.add(id);
    const matrix = parent && compiled.base[parent] && !seen.has(parent)
      ? resolve(parent, seen).clone().multiply(local(id))
      : local(id);
    world.set(id, matrix);
    return matrix;
  };
  for (const id of compiled.order) resolve(id, new Set());
  return world;
}

const LIGHTING = {
  studio: { env: 0.5, hemi: 0.35, key: 2.4, keyPos: [5, 10, 8], fill: 0.45, shadow: 0.34, exposure: 1.0 },
  soft: { env: 0.85, hemi: 0.7, key: 1.1, keyPos: [2, 12, 6], fill: 0.5, shadow: 0.22, exposure: 1.0 },
  dramatic: { env: 0.18, hemi: 0.12, key: 3.6, keyPos: [8, 9, 3], fill: 0.12, shadow: 0.55, exposure: 1.05 },
} as const;

export function aspectSize(stage: StageDef): [number, number] {
  return ASPECTS[stage.aspect] ?? ASPECTS['16:9'];
}

class CaptionLayer {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-640, 640, 360, -360, -10, 10);
  private cache = new Map<string, { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; used: boolean }>();
  private size: [number, number] = [1280, 720];

  setSize(w: number, h: number) {
    this.size = [w, h];
    Object.assign(this.camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    this.camera.updateProjectionMatrix();
  }

  update(captions: CaptionState[]) {
    for (const entry of this.cache.values()) entry.used = false;
    const [w, h] = this.size;
    for (const c of captions) {
      const key = `${c.style}|${c.text}|${w}`;
      let entry = this.cache.get(key);
      if (!entry) {
        const title = c.style === 'title';
        const em = title ? 54 : 30;
        const drawn = drawText({ text: c.text, color: '#f7f5ef', weight: title ? 750 : 560, background: title ? undefined : 'rgba(18,20,24,0.74)', wrap: (w * (title ? 0.9 : 0.78)) / em });
        const tex = new THREE.CanvasTexture(drawn.canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(drawn.width * em, drawn.height * em), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthTest: false }));
        entry = { mesh, used: true };
        this.cache.set(key, entry);
        this.scene.add(mesh);
      }
      entry.used = true;
      const mh = entry.mesh.geometry.parameters.height;
      const y = c.position === 'top' ? h / 2 - 48 - mh / 2 : c.position === 'bottom' ? -h / 2 + 44 + mh / 2 : 0;
      entry.mesh.position.set(0, y, 0);
      entry.mesh.material.opacity = c.opacity;
      entry.mesh.visible = c.opacity > 0.001;
    }
    for (const [key, entry] of this.cache) {
      if (entry.used) continue;
      entry.mesh.visible = false;
      if (this.cache.size > 24) { entry.mesh.geometry.dispose(); entry.mesh.material.map?.dispose(); entry.mesh.material.dispose(); this.scene.remove(entry.mesh); this.cache.delete(key); }
    }
  }
}

export class SceneRenderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 400);
  readonly captions = new CaptionLayer();
  private prims = new Map<string, Primitive>();
  private types = new Map<string, string>();
  private compiled?: Compiled;
  private envTexture: THREE.Texture;
  private key = new THREE.DirectionalLight('#ffffff', 2);
  private fill = new THREE.DirectionalLight('#dfe8ff', 0.4);
  private hemi = new THREE.HemisphereLight('#ffffff', '#3a3f47', 0.4);
  private floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.3 }));
  private stageKey = '';
  private rest = new Map<string, THREE.Matrix4>();
  private restVersion = 0;
  private showHelpers = false;
  private keyDirection = new THREE.Vector3(5, 10, 8).normalize();
  /** Built the first time a scene asks for an effect, so renderers that never need one never pay for it. */
  private finish?: Finish;
  private size = { width: 1, height: 1, pixelRatio: 1 };
  private softShadows = false;

  constructor(canvas: HTMLCanvasElement | OffscreenCanvas, opts: { preserveDrawingBuffer?: boolean } = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!opts.preserveDrawingBuffer, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.envTexture;

    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    Object.assign(this.key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 0.5, far: 60 });
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.03;
    this.key.shadow.radius = 6;
    this.fill.position.set(-8, 4, 6);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.floor.userData.helper = true;
    this.scene.add(this.key, this.key.target, this.fill, this.hemi, this.floor);
  }

  setSize(width: number, height: number, pixelRatio = 1) {
    this.size = { width, height, pixelRatio };
    this.finish?.setSize(width, height, pixelRatio);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const stage = this.compiled?.stage;
    const [vw, vh] = stage ? aspectSize(stage) : [1280, 720];
    this.captions.setSize(vw, vh);
  }

  private applyStage(stage: StageDef) {
    const key = JSON.stringify(stage);
    if (key === this.stageKey) return;
    this.stageKey = key;
    const bg = new THREE.Color(stage.background);
    this.scene.background = bg;
    this.scene.fog = new THREE.Fog(bg, 40, 110);
    const light = LIGHTING[stage.lighting] ?? LIGHTING.studio;
    // The preset is the starting point; the stage multipliers tune it. Lifting ambient and dropping the key
    // flattens the scene into the evenly lit look a low-poly interior wants.
    const ambient = stage.ambient ?? 1, keyLight = stage.keyLight ?? 1;
    this.scene.environmentIntensity = light.env * ambient;
    this.hemi.intensity = light.hemi * ambient;
    this.key.intensity = light.key * keyLight;
    this.keyDirection.fromArray(light.keyPos as unknown as number[]).normalize();
    this.fill.intensity = light.fill * ambient;
    this.renderer.toneMappingExposure = light.exposure * (stage.exposure ?? 1);
    // Soft shadows blur the shadow map itself (variance shadow maps), so a wide blur stays smooth instead of
    // turning to grain as a wide filter over a few samples does.
    const soft = stage.shadowSoftness ?? 0;
    this.softShadows = soft > 0;
    this.renderer.shadowMap.type = soft > 0 ? THREE.VSMShadowMap : THREE.PCFShadowMap;
    this.key.shadow.radius = soft > 0 ? 2 + 22 * soft : 6;
    this.key.shadow.blurSamples = Math.round(8 + 16 * soft);
    this.floor.visible = stage.floor;
    this.floor.position.y = stage.floorY;
    (this.floor.material as THREE.ShadowMaterial).opacity = Math.min(1, light.shadow * (stage.shadowStrength ?? 1));
  }

  /** Create, reuse or remove primitives to match the compiled scene. */
  load(compiled: Compiled) {
    this.compiled = compiled;
    this.rest = restPose(compiled);
    this.restVersion++;
    this.applyStage(compiled.stage);
    const [vw, vh] = aspectSize(compiled.stage);
    this.captions.setSize(vw, vh);
    for (const [id, prim] of this.prims) {
      if (this.types.get(id) !== compiled.types[id]) { prim.dispose(); this.prims.delete(id); this.types.delete(id); }
    }
    for (const id of compiled.order) {
      if (this.prims.has(id)) continue;
      const Cls = CLASSES[compiled.types[id]];
      if (!Cls) continue;
      this.prims.set(id, new Cls(id));
      this.types.set(id, compiled.types[id]);
    }
    for (const [id, prim] of this.prims) {
      const parent = compiled.parents[id];
      const target = !prim.worldSpace && parent && this.prims.has(parent) ? this.prims.get(parent)!.root : this.scene;
      if (prim.root.parent !== target) target.add(prim.root);
    }
  }

  private effective(frame: FrameState, id: string, ghost: boolean) {
    let opacity = 1, visible = true;
    const seen = new Set<string>();
    for (let cur: string | undefined = id; cur && !seen.has(cur) && frame.objects[cur]; cur = this.compiled!.parents[cur]) {
      seen.add(cur);
      const p = frame.objects[cur];
      opacity *= p.opacity as number;
      visible &&= p.visible as boolean;
    }
    if (ghost && (!visible || opacity < 0.15)) return { visible: true, opacity: 0.18 };
    return { visible: visible && opacity > 0.002, opacity };
  }

  apply(frame: FrameState, opts: ApplyOptions = {}) {
    if (!this.compiled) return;
    this.showHelpers = !!opts.helpers;
    if (opts.sceneCamera !== false) this.setCamera(frame.camera.position, frame.camera.lookAt, frame.camera.fov);
    const ctx = this.context(this.camera);
    for (const [id, prim] of this.prims) {
      const p = frame.objects[id];
      if (!p) continue;
      if (!prim.worldSpace) {
        const [px, py, pz] = p.position as Vec3, [rx, ry, rz] = p.rotation as Vec3, [sx, sy, sz] = p.scale as Vec3;
        prim.root.position.set(px, py, pz);
        prim.root.rotation.set(THREE.MathUtils.degToRad(rx), THREE.MathUtils.degToRad(ry), THREE.MathUtils.degToRad(rz));
        prim.root.scale.set(sx || 1e-4, sy || 1e-4, sz || 1e-4);
      }
      const e = this.effective(frame, id, !!opts.ghostHidden);
      prim.update(p, ctx);
      prim.setOpacity(e.opacity);
      // three.js hides children of hidden parents itself; world-space primitives sit outside the hierarchy.
      prim.root.visible = prim.worldSpace || opts.ghostHidden ? e.visible : (p.visible as boolean) && (p.opacity as number) > 0.002;
    }
    this.captions.update(frame.captions);
    this.lastFrame = frame;
  }

  private lastFrame?: FrameState;

  setCamera(position: Vec3, target: Vec3, fov: number) {
    this.camera.position.set(...position);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(...target);
    this.fitRig(new THREE.Vector3(...target), this.camera.position.distanceTo(new THREE.Vector3(...target)));
  }

  /** Scale fog, the key light and its shadow volume to what the camera frames, so tiny and huge models both light well. */
  private fitRig(center: THREE.Vector3, distance: number) {
    const reach = Math.max(4, distance);
    this.key.target.position.copy(center);
    this.key.position.copy(center).addScaledVector(this.keyDirection, reach * 1.6);
    const cam = this.key.shadow.camera;
    const extent = reach * 1.1;
    if (Math.abs(cam.right - extent) > 1e-3) {
      Object.assign(cam, { left: -extent, right: extent, top: extent, bottom: -extent, near: 0.1, far: reach * 4 });
      cam.updateProjectionMatrix();
    }
    const fog = this.scene.fog as THREE.Fog | null;
    if (fog) { fog.near = reach * 3.5; fog.far = reach * 9; }
  }

  /** The bones a part names in `skin`, with the rest pose each one binds in. */
  private rig(ids: string[]) {
    const compiled = this.compiled;
    if (!compiled) return null;
    const bones = ids.filter(id => compiled.types[id] === 'bone' && this.prims.has(id) && this.rest.has(id));
    if (!bones.length) return null;
    const below = (parent: string) => compiled.order.filter(id => compiled.parents[id] === parent && compiled.types[id] === 'bone');
    return {
      bones: bones.map(id => ({
        id,
        matrix: this.rest.get(id)!,
        children: below(id).map(child => new THREE.Vector3().setFromMatrixPosition(this.rest.get(child)!)),
        length: Number(compiled.base[id].length ?? 0),
      })),
      objects: bones.map(id => this.prims.get(id)!.root),
    };
  }

  private context(camera: THREE.Camera): UpdateContext {
    const tmp = new THREE.Vector3();
    const resolveAnchor = (a: unknown): THREE.Vector3 | null => {
      if (Array.isArray(a) && a.length === 3) return new THREE.Vector3(...(a as Vec3));
      if (typeof a === 'string') return this.prims.get(a)?.root.getWorldPosition(tmp).clone() ?? null;
      if (a && typeof a === 'object' && 'mix' in a) {
        const { mix: [x, y], t } = a as { mix: [unknown, unknown]; t: number };
        const p = resolveAnchor(x), q = resolveAnchor(y);
        return p && q ? p.lerp(q, t) : p ?? q;
      }
      if (a && typeof a === 'object' && 'id' in a) {
        const { id, offset } = a as { id: string; offset?: Vec3 };
        const base = resolveAnchor(id);
        return base && offset ? base.add(new THREE.Vector3(...offset)) : base;
      }
      return null;
    };
    return {
      camera, resolveAnchor,
      restWorld: (id: string) => this.rest.get(id) ?? null,
      rig: (ids: string[]) => this.rig(ids),
      restVersion: this.restVersion,
      helpers: this.showHelpers,
      softShadows: this.softShadows,
    };
  }

  /** Arrows and billboards need final world matrices of everything else, and the camera that will draw them. */
  private late(camera: THREE.Camera) {
    if (!this.lastFrame) return;
    this.scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const ctx = this.context(camera);
    for (const [id, prim] of this.prims) {
      const p = this.lastFrame.objects[id];
      if (p && prim.late && prim.lateUpdate) prim.lateUpdate(p, ctx);
    }
  }

  /** Where the camera focuses: its focus anchor, or the point it looks at when it has none. */
  private focusPoint(cam: CameraDef): THREE.Vector3 {
    const lookAt = new THREE.Vector3(...cam.lookAt);
    const resolve = this.context(this.camera).resolveAnchor;
    const point = (a: unknown): THREE.Vector3 => {
      if (a === null || a === undefined) return lookAt.clone();
      if (typeof a === 'object' && 'mix' in a) {
        const { mix: [x, y], t } = a as { mix: [unknown, unknown]; t: number };
        return point(x).lerp(point(y), t);
      }
      return resolve(a) ?? lookAt.clone();
    };
    return point(cam.focus);
  }

  /** The finish this frame asks for. Depth of field belongs to the scene camera, so another view stays sharp. */
  private finishSettings(camera: THREE.Camera): FinishSettings | null {
    const stage = this.compiled?.stage, frame = this.lastFrame;
    if (!stage || !frame) return null;
    const own = camera === this.camera, aperture = own ? frame.camera.aperture ?? 0 : 0;
    const focusDistance = aperture > 0
      ? this.focusPoint(frame.camera).sub(this.camera.position).dot(this.camera.getWorldDirection(new THREE.Vector3()))
      : 0;
    return { ao: stage.ao ?? 0, aperture, focusDistance, vignette: stage.vignette ?? 0, grain: stage.grain ?? 0, time: frame.time };
  }

  /**
   * Draw the frame. `effects: false` leaves out the finish (ambient occlusion, depth of field, vignette, grain),
   * for an editing view that should stay fast and plain.
   */
  render(camera: THREE.Camera = this.camera, { captions = true, effects = true } = {}) {
    this.late(camera);
    const finish = effects && camera instanceof THREE.PerspectiveCamera ? this.finishSettings(camera) : null;
    if (finish && finishActive(finish)) {
      if (!this.finish) {
        this.finish = new Finish(this.renderer, this.scene, this.camera);
        this.finish.setSize(this.size.width, this.size.height, this.size.pixelRatio);
      }
      this.finish.draw(camera as THREE.PerspectiveCamera, finish);
    } else {
      this.renderer.autoClear = true;
      this.renderer.render(this.scene, camera);
    }
    if (captions) {
      this.renderer.autoClear = false;
      this.renderer.clearDepth();
      this.renderer.render(this.captions.scene, this.captions.camera);
      this.renderer.autoClear = true;
    }
  }

  pick(ndc: THREE.Vector2, camera: THREE.Camera = this.camera): string | null {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, camera);
    const roots = [...this.prims.values()].map(p => p.root).filter(r => r.visible);
    for (const hit of ray.intersectObjects(roots, true)) {
      if (!hit.object.visible) continue;
      let o: THREE.Object3D | null = hit.object;
      while (o && !o.userData.primId) o = o.parent;
      if (o) return o.userData.primId as string;
    }
    return null;
  }

  object3d(id: string) { return this.prims.get(id)?.root; }

  /** Resolves once the model files of the last applied frame have loaded (or failed), so a capture shows them. */
  async whenLoaded() {
    await Promise.all([...this.prims.values()].map(p => p.loading));
  }

  dispose() {
    for (const prim of this.prims.values()) prim.dispose();
    this.prims.clear();
    this.envTexture.dispose();
    this.finish?.dispose();
    this.renderer.dispose();
  }
}
