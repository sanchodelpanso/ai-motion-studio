// The 3D path of the motion graph (docs/motion-graph-plan.md, MG-19): a 3D sequence's frame drawn by Three.js. Each
// node's component builds its object once from its params (build), and sets it from its channels every frame (update),
// so a node stays pure and every timed motion a channel, as in 2D. The 3D look gives the palette, the materials, the
// sun and sky, and helpers its components build with (setup, and whatever its code defines). Deterministic: no
// randomness but the look's seeded one, so a frame is the same whenever it is drawn.
import * as THREE from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { anchorOf } from './evaluate.ts';
import { paintFlat, type CompiledComponents } from './flat.ts';
import { POINTING, SCREEN_KIT } from './kit.ts';
import { cacheShadows } from './shadow-cache.ts';
import type { FrameState, LayerState, Value, View3D } from './types.ts';

/** A 3D component's code: build its object from its params; update it from its channels (and the ambient clock x.t). */
export interface Component3D {
  build(p: Record<string, Value>, x: { t: number }): THREE.Object3D;
  update?(obj: THREE.Object3D, p: Record<string, Value>, ch: Record<string, number>, x: { t: number }): void;
}
export interface Compiled3D {
  components: Record<string, Component3D>;
  /** The look's world: sky, fog, lights, the ground, the renderer's tone (its setup). */
  setup?(scene: THREE.Scene, renderer: THREE.WebGLRenderer): void;
  /** How the look draws a frame when it does more than one plain pass (outlines, an x-ray): in place of renderer.render. */
  render?(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void;
  /** The kit's 2D types (text, tag, flow…) in the look's labels style, drawn over the picture. */
  overlay?: CompiledComponents;
  /** The scene's own canvas code over everything (Sequence.overlay), s seconds into the scene (a span's: the shot). */
  drawOver?: ((c: CanvasRenderingContext2D, s: number) => void) | null;
}

export { look3dSource } from './source3d.ts';
/** Three.js's lines wider than a pixel (WebGL draws its own lines 1 px wide), for a look's code as LINES. */
const LINES = { LineMaterial, LineSegments2, LineSegmentsGeometry };
/**
 * GLB models in a world (an interior's furniture, a mesh from the library), for a look's code as MODELS: load(url) is
 * an empty group at once, filled with the model when its file has loaded (each file fetched once, its meshes shared
 * between worlds). Drawing for a picture waits for them (modelsReady); players draw again when one lands.
 */
const gltf = new GLTFLoader(), images = new THREE.TextureLoader(), hdrs = new HDRLoader();
// files packed with meshopt (EXT_meshopt_compression: Blender's exporter writes it, a decoder with no files of its own)
gltf.setMeshoptDecoder(MeshoptDecoder);
const modelFiles = new Map<string, Promise<THREE.Object3D>>(), textureFiles = new Map<string, Promise<THREE.Texture>>();
const loading = new Set<Promise<void>>();
const landed = new Set<() => void>();
/** Counted as loading until it settles: a picture's frame waits for it. */
function track<T>(p: Promise<T>): Promise<T> {
  const done = p.then(() => undefined, e => { console.warn('A 3D world\'s file did not load:', e); });
  loading.add(done);
  void done.finally(() => loading.delete(done));
  return p;
}
const once = (files: Map<string, Promise<THREE.Texture>>, url: string, load: () => Promise<THREE.Texture>) => {
  let f = files.get(url);
  if (!f) { f = load(); files.set(url, f); const asked = f; void asked.catch(() => { if (files.get(url) === asked) files.delete(url); }); }   // a failed file is asked for again next time
  return track(f);
};
export const MODELS = {
  track,
  /** An image texture, loaded once (a light map: its colour space and UV channel are the caller's to set). */
  texture: (url: string) => once(textureFiles, url, () => images.loadAsync(url)),
  /** An HDR picture (a probe of the room, the sky outside), loaded once, as an equirectangular environment. */
  hdr: (url: string) => once(textureFiles, `hdr:${url}`, () => hdrs.loadAsync(url).then(t => { t.mapping = THREE.EquirectangularReflectionMapping; return t; })),
  load(url: string, onLoaded?: (model: THREE.Object3D) => void): THREE.Group {
    const holder = new THREE.Group();
    let file = modelFiles.get(url);
    if (!file) {
      file = gltf.loadAsync(url).then(g => {
        g.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry) m.geometry.userData.shared = true; });
        return g.scene;
      });
      modelFiles.set(url, file);
      // (2026-11-19: a part pointed at files still being written; the page kept their "not found" for as long as it
      // lived, so half a scene's models never showed until a reload) a file that did not load is asked for again
      // the next time something wants it
      const asked = file; void asked.catch(() => { if (modelFiles.get(url) === asked) modelFiles.delete(url); });
    }
    const done = file.then(scene => {
      const copy = scene.clone(true);
      copy.traverse(o => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      holder.add(copy);
      onLoaded?.(copy);
      landed.forEach(l => l());
    }, e => { console.warn(`The model ${url} did not load:`, e); });
    loading.add(done);
    void done.finally(() => loading.delete(done));
    return holder;
  },
};
/** Settles when every model and file asked for has loaded (or failed), those they started included. */
export async function modelsReady() {
  // what lands can start more (a model's light map loads once the model has), so wait until nothing is left
  while (loading.size) await Promise.all([...loading]);
}
export const modelsLoading = () => loading.size > 0;
/** Told each time a model lands in a world, so a still player draws again. */
export const onModelLanded = (l: () => void) => { landed.add(l); return () => { landed.delete(l); }; };
/**
 * Three.js add-ons a look's code reaches as ADD (rounded boxes, a studio room's reflections, a composer with ambient
 * occlusion, and a photograph's finish: bloom on what glows, depth of field, a pass of its own shader such as a vignette).
 */
const ADD = { RoundedBoxGeometry, RoomEnvironment, EffectComposer, RenderPass, GTAOPass, OutputPass, UnrealBloomPass, BokehPass, ShaderPass };
export const compile3D = (source: string) => new Function('THREE', 'LINES', 'MODELS', 'ADD', source)(THREE, LINES, MODELS, ADD) as Compiled3D;

interface Built { obj: THREE.Object3D; key: string; alpha: number; hidSince?: number }
/** How long a built node may sit hidden (faded to 0, still in the take) before it is let go and rebuilt when it shows. */
const HIDDEN_KEEP_MS = 3000;

/**
 * The 'dispose' listeners a renderer hung on what it drew. Three.js hangs one on every geometry, material, texture and
 * render target a renderer draws, and the listener holds the whole renderer: its context, its canvas, the objects of
 * its last frame. What is shared is never disposed (three's own DFG_LUT that every standard material samples, a look's
 * shared materials and geometries, the texture files), so renderer.dispose() let nothing go: every world built since
 * the page opened stayed, one more for each 3D take fetched again after a save, until the page counted ~10 GB of
 * canvases and spent seven cores collecting garbage that never freed. Each renderer notes the listeners added while it
 * draws, and takes them off when it is let go.
 */
type Held = [WeakRef<THREE.EventDispatcher>, (e: unknown) => void][];
type Listening = (type: string, listener: (e: unknown) => void) => void;
const noting: { into: Held | null } = ((globalThis as { __disposeListeners?: { into: Held | null } }).__disposeListeners ??= (() => {
  // installed once a page, not again on each hot update of this module
  const h: { into: Held | null } = { into: null }, proto = THREE.EventDispatcher.prototype as unknown as { addEventListener: Listening };
  const add = proto.addEventListener;
  proto.addEventListener = function (this: THREE.EventDispatcher, type, listener) {
    if (h.into && type === 'dispose') h.into.push([new WeakRef(this), listener]);
    return add.call(this, type, listener);
  };
  return h;
})());
function noteListeners(renderer: THREE.WebGLRenderer, held: Held) {
  let prune = 512;
  const r = renderer as unknown as Record<string, (...a: unknown[]) => unknown>;
  for (const k of ['render', 'compile', 'setRenderTarget', 'initTexture', 'initRenderTarget']) {
    const f = r[k];
    if (typeof f !== 'function') continue;
    r[k] = function (this: unknown, ...a: unknown[]) {
      const was = noting.into;
      noting.into = held;
      try { return f.apply(this, a); }
      finally {
        noting.into = was;
        // parts built and let go while the world plays leave notes of things gone
        if (held.length > prune) { const alive = held.filter(([t]) => t.deref()); held.length = 0; held.push(...alive); prune = Math.max(512, held.length * 2); }
      }
    };
  }
}
const takeOff = (held: Held) => { for (const [t, fn] of held) t.deref()?.removeEventListener('dispose', fn); held.length = 0; };
/** A world dropped without dispose() (a still renderer of a look no longer used) lets go of its listeners and context. */
const dropped = new FinalizationRegistry<{ renderer: THREE.WebGLRenderer; held: Held }>(({ renderer, held }) => { takeOff(held); renderer.dispose(); renderer.forceContextLoss(); });

/**
 * How sharp a world is drawn. Its canvas is the size of the canvas it is laid into (the player's pixels, an export's
 * frame), never wider than `max`; when `supersample` times that still fits in `max`, it is drawn that many times larger
 * and laid in smaller, which smooths its edges. The players keep the default; an export raises both, so a 4K export is
 * drawn at 3840 × 2160 and a 1080p one at twice its size.
 */
export const QUALITY = { supersample: 1, max: 2400 };
/**
 * A canvas narrower than this is a picture (a timeline frame, a thumbnail). It is drawn at the size the world's canvas has
 * and laid in smaller: resized to each picture and back to the player's frame, a world let go of every target its look
 * draws through and made them again twice a picture (66 buffers on the porcelain look).
 */
export const PICTURE = 480;
/** The width a world no player has drawn yet draws its pictures at. */
const PICTURE_WORLD = 640;
/** A frame's layers of the kit's 2D types, drawn over the picture (null when it has none). */
export const overlaid = (frame: FrameState) => { const l = frame.layers.filter(x => SCREEN_KIT.has(x.type)); return l.length ? l : null; };

export class Renderer3D {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  private readonly perspective = new THREE.PerspectiveCamera(35, 16 / 9, 1, 6000);
  // an orthographic camera sees what is behind its eye too (near below 0), so an eye placed as for the perspective
  // one shows the same world, its fog measured from the same place
  private readonly orthographic = new THREE.OrthographicCamera(-1, 1, 1, -1, -4000, 8000);
  /** The narrowest picture a view keeps whole (width ÷ height; 0: none): a taller canvas shows more above and below instead of cutting the sides. */
  minAspect = 0;
  /** The camera the last frame was drawn with. */
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera = this.perspective;
  private built = new Map<string, Built>();
  /** The 'dispose' listeners its renderer hung on what it drew, taken off when it is let go (see noteListeners). */
  private readonly held: Held = [];

  /** The frame in frame px, [width, height] (StoryboardDoc.frame): what draw lays the world into and rectOf measures in. */
  readonly framePx: [number, number];

  constructor(readonly canvas: HTMLCanvasElement, private compiled: Compiled3D, frame: [number, number] = [1600, 900]) {
    this.framePx = frame;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    noteListeners(this.renderer, this.held);
    cacheShadows(this.renderer);
    dropped.register(this, { renderer: this.renderer, held: this.held }, this);
    this.renderer.setSize(canvas.width, canvas.height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;   // soft already (PCFSoftShadowMap is deprecated since r182)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    compiled.setup?.(this.scene, this.renderer);
  }

  /** The frame at its moment: every node built (once) and set, the camera where the sequence has it, drawn (unless
   *  `render` is false: the picture comes from elsewhere, a Blender render, and only the camera and nodes are wanted). */
  frame(frame: FrameState, render = true) {
    const seen = new Set<string>(), x = { t: frame.t };
    const place = (l: LayerState, parent: THREE.Object3D) => {
      seen.add(l.id);
      const c = this.compiled.components[l.type];
      if (!c) return;
      const key = `${l.type}|${JSON.stringify(l.params)}`;
      let b = this.built.get(l.id);
      // a node not shown yet is built when it first shows: a shot's world has every part of all its scenes
      if (!b && l.at.a <= 0) return;
      if (!b || b.key !== key) {
        if (b) { b.obj.removeFromParent(); dispose(b.obj); }
        const obj = c.build(l.params, x);
        // every mesh casts and takes shadows, unless its component says not: a flat decal on the ground takes them only,
        // and a part marked noShadow (a layer lifted off a chip in an exploded view) casts none on what is below it
        const quiet = !!obj.userData.noShadow;
        obj.traverse(o => { if ((o as THREE.Mesh).isMesh && !o.userData.flat && !quiet) { o.castShadow = true; o.receiveShadow = true; } else if ((o as THREE.Mesh).isMesh) o.receiveShadow = true; });
        b = { obj, key, alpha: 1 };
        this.built.set(l.id, b);
      }
      if (b.obj.parent !== parent) parent.add(b.obj);
      const o = b.obj, at = l.at;
      o.position.set(at.x, at.y, at.z);
      o.rotation.set(at.rx, at.rot, at.rz);
      o.scale.setScalar(at.sc);
      o.visible = at.a > 0;
      b.hidSince = at.a > 0 ? undefined : (b.hidSince ?? performance.now());
      if (at.a !== b.alpha) { fade(o, at.a); b.alpha = at.a; }
      c.update?.(o, l.params, this.reads ? this.noted(l.id, l.ch) : l.ch, x);
      for (const k of l.children) place(k, o);
    };
    for (const l of frame.layers) place(l, this.scene);
    // a node gone from the frame goes; so does one faded out a while: a long take keeps every part it has shown in its
    // layers at a = 0, and their prints' canvases piled up to ~1.7 GB over six worlds (2026-11-16)
    const now = performance.now();
    for (const [id, b] of this.built) {
      if (seen.has(id) && !(b.hidSince !== undefined && now - b.hidSince > HIDDEN_KEEP_MS)) continue;
      b.obj.removeFromParent(); dispose(b.obj); this.built.delete(id);
    }
    this.aim(frame.view3d ?? [0, 60, 80, 0, 0, 0, 35], frame.up3d);
    if (!render) return;
    if (this.compiled.render) this.compiled.render(this.renderer, this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);
  }

  /**
   * The channels each node's component has read, when asked for (a lesson's player: a channel that moves all the time
   * needs no frame drawn for a node that never looks at it); '*' for one that took them all at once.
   */
  reads: Map<string, Set<string>> | null = null;
  private noted(id: string, ch: Record<string, number>): Record<string, number> {
    let set = this.reads!.get(id);
    if (!set) this.reads!.set(id, set = new Set());
    const seen = set;
    return new Proxy(ch, {
      get: (o, k) => { if (typeof k === 'string') seen.add(k); return (o as Record<string | symbol, number>)[k]; },
      has: (o, k) => { if (typeof k === 'string') seen.add(k); return k in o; },
      ownKeys: o => { seen.add('*'); return Reflect.ownKeys(o); },
    });
  }

  /** The camera set as the view has it: perspective, or orthographic (isometric) when it gives how much it shows. */
  private aim(v: View3D, up?: [number, number, number]) {
    const aspect = this.canvas.width / this.canvas.height, ortho = (v[7] ?? 0) * (this.minAspect && aspect < this.minAspect ? this.minAspect / aspect : 1);
    if (ortho > 0) {
      const o = this.orthographic;
      o.top = ortho / 2; o.bottom = -ortho / 2; o.left = -ortho * aspect / 2; o.right = ortho * aspect / 2;
      // what it sees in depth grows with what it shows: a whole coast seen at 30° lies deeper than 4,000 behind and
      // 8,000 in front of the eye, and was cut off along a straight line across the picture (the logistics map)
      o.near = -Math.max(4000, ortho * 2.2); o.far = Math.max(8000, ortho * 2.6);
      this.camera = o;
    } else {
      this.perspective.fov = v[6]; this.perspective.aspect = aspect;
      // the near plane follows how far the camera stands from what it looks at: at 1 unit, a camera 2,000–5,000 away had
      // depth steps of 0.25–1.3 units, coarser than the 0.3–0.8 a trace lies above its board or the paper, so thin parts
      // z-fought with what they lie on and broke into crawling dashes (Programming Languages v3, comment 1060)
      const reach = Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]);
      this.perspective.near = Math.max(1, Math.min(120, reach * .02));
      // and the far plane with it: a wide shot standing 7,000+ away (a whole road at once) lost its far half at 6,000
      this.perspective.far = Math.max(6000, reach * 2.2);
      this.camera = this.perspective;
    }
    this.camera.position.set(v[0], v[1], v[2]);
    // which way is up in the picture: as the camera says, or the sky's (a camera looking nearly straight down with no
    // up of its own turns to face away from the world's far side, so it never spins on the spot)
    const f = new THREE.Vector3(v[3] - v[0], v[4] - v[1], v[5] - v[2]).normalize();
    if (up) this.camera.up.set(up[0], up[1], up[2]);
    else if (Math.abs(f.y) > .9999) this.camera.up.set(0, 0, -1);
    else this.camera.up.set(0, 1, 0);
    this.camera.lookAt(v[3], v[4], v[5]);
    // what it looks at, for a look's render to focus on (a depth of field sharp on the subject)
    this.camera.userData.target = [v[3], v[4], v[5]];
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  /**
   * The frame drawn whole into a 2D canvas of the frame's size (framePx): the world, then the kit's 2D types over
   * it, where the camera sees what they point at and ride on. With `picture` (the same frame rendered in Blender), that
   * is the world drawn, and the kit's 2D types go over it the same way.
   */
  draw(c: CanvasRenderingContext2D, frame: FrameState, picture?: CanvasImageSource | null) {
    this.fit(c.canvas.width);
    this.frame(frame, !picture);
    const smooth = c.imageSmoothingQuality;
    c.imageSmoothingQuality = 'high';
    const [FW, FH] = this.framePx;
    c.drawImage(picture ?? this.canvas, 0, 0, FW, FH);
    c.imageSmoothingQuality = smooth;
    this.drawFlat(c, frame);
    if (this.compiled.drawOver) {
      c.save();
      try { this.compiled.drawOver(c, frame.t); } catch (e) { console.warn(`[overlay] ${(e as Error).message}`); }
      c.restore();
    }
  }

  /**
   * The frame drawn with a margin round it into a 2D canvas of the frame's size: `pad` of the frame added on every side,
   * so the world past the frame's edge shows and the frame itself lies in the middle, 1 / (1 + 2 pad) of the picture
   * (the Overlap view: what the edge cuts). The kit's 2D layers and the scene's own canvas code go inside the frame.
   */
  drawWide(c: CanvasRenderingContext2D, frame: FrameState, pad: number) {
    this.fit(c.canvas.width);
    this.frame(frame, false);
    const cam = this.camera, [FW, FH] = this.framePx, k = 1 / (1 + 2 * pad);
    // (a view offset counts in shares of the frame: the same margin whatever the size drawn at)
    cam.setViewOffset(1, 1, -pad, -pad, 1 + 2 * pad, 1 + 2 * pad); cam.updateProjectionMatrix();
    try {
      if (this.compiled.render) this.compiled.render(this.renderer, this.scene, cam);
      else this.renderer.render(this.scene, cam);
    } finally { cam.clearViewOffset(); cam.updateProjectionMatrix(); }
    const smooth = c.imageSmoothingQuality;
    c.imageSmoothingQuality = 'high';
    c.drawImage(this.canvas, 0, 0, FW, FH);
    c.imageSmoothingQuality = smooth;
    c.save();
    c.translate(FW * pad * k, FH * pad * k); c.scale(k, k);
    this.drawFlat(c, frame);
    if (this.compiled.drawOver) { c.save(); try { this.compiled.drawOver(c, frame.t); } catch (e) { console.warn(`[overlay] ${(e as Error).message}`); } c.restore(); }
    c.restore();
  }

  /**
   * The frame's kit 2D layers laid where the camera sees what they point at and ride on (frame px), all of them or
   * `only` those (the Focus view fills one at a time). After frame(), which places the world. False when it has none.
   */
  drawFlat(c: CanvasRenderingContext2D, frame: FrameState, only?: Set<string>): boolean {
    const over = this.compiled.overlay, flat = over && overlaid(frame), [FW, FH] = this.framePx;
    if (!over || !flat) return false;
    c.save();
    paintFlat(c, { ...frame, view: [FW / 2, FH / 2, 1], layers: this.screenLayers(flat) }, over, { placed: true, ...(only && { only }) });
    c.restore();
    return true;
  }

  /**
   * Every node the last frame showed, with where it is in the picture (frame px), for picking by area or point. A node
   * faded out (its alpha, times its parents', under 0.05) is not shown, though its object stays built (2026-11-18: the
   * review loop's lists named Altman's name card in a scene it had not come into yet).
   */
  nodes(frame: FrameState): { id: string; type: string; rect: [number, number, number, number]; off?: true }[] {
    const out: { id: string; type: string; rect: [number, number, number, number]; off?: true }[] = [], [FW, FH] = this.framePx, grids = new Map<object, { w: number; h: number; a: Uint8ClampedArray } | null>();
    const walk = (l: LayerState, up: number) => {
      const b = this.built.get(l.id), a = up * (l.at?.a ?? 1);
      if (a < 0.05) return;
      // (nor one not drawn yet or wiped: its reveal channel at 0, or erased whole)
      const reveal = l.ch?.write ?? l.ch?.draw;
      if (!l.children.length && ((reveal !== undefined && reveal <= 0.001) || (l.ch?.erase ?? 0) >= 0.999)) return;
      // (off: part of it runs past the frame's edge, its rect cut there; a node covered wherever it is looked at, by
      // something solid in front of it, a dark sheet over a board, is not shown)
      if (b && b.obj.visible && l.type !== 'camera' && l.type !== 'group') { const r = this.rectOf(l.id); if (r) { const x0 = Math.max(0, r[0]), y0 = Math.max(0, r[1]), x1 = Math.min(FW, r[0] + r[2]), y1 = Math.min(FH, r[1] + r[3]); if (x1 > x0 && y1 > y0 && !this.covered(b.obj, [x0, y0, x1, y1], grids)) out.push({ id: l.id, type: l.type, rect: [Math.round(x0), Math.round(y0), Math.round(x1 - x0), Math.round(y1 - y0)], ...((r[0] < -2 || r[1] < -2 || r[0] + r[2] > FW + 2 || r[1] + r[3] > FH + 2) && { off: true as const }) }); } }
      for (const k of l.children) walk(k, a);
    };
    for (const l of frame.layers) walk(l, 1);
    return out;
  }

  /**
   * The world's canvas sized for a canvas `target` px wide that it is laid into, in the frame's shape (QUALITY: `max`
   * is its longer side), changed only when it must: never for a picture (PICTURE) of a world a player has drawn.
   */
  private sized = false;
  private fit(target: number) {
    const [FW, FH] = this.framePx, long = Math.max(FW, FH) / FW;
    const small = !!target && target < PICTURE;
    if (small && this.sized) return;
    if (!small) this.sized = true;
    const fits = Math.min(QUALITY.max / long, small ? PICTURE_WORLD : target || FW), ss = fits * long * QUALITY.supersample <= QUALITY.max ? QUALITY.supersample : 1;
    const w = Math.round(fits * ss / 2) * 2, h = Math.round(w * FH / FW / 2) * 2;
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w; this.canvas.height = h;
    this.renderer.setSize(w, h, false);
  }

  /**
   * The world with no node in it, under the last frame's camera, drawn into a 2D canvas whose transform is in frame px:
   * what the picture is before anything is put in it (the attention map's ground, attention.ts). Every node's object is
   * hidden for the draw and shown again after; their shadows go with them.
   */
  plate(c: CanvasRenderingContext2D) {
    const hid: THREE.Object3D[] = [];
    for (const b of this.built.values()) if (b.obj.visible && b.obj.parent === this.scene) { b.obj.visible = false; hid.push(b.obj); }
    try {
      if (this.compiled.render) this.compiled.render(this.renderer, this.scene, this.camera);
      else this.renderer.render(this.scene, this.camera);
      const [FW, FH] = this.framePx;
      c.drawImage(this.canvas, 0, 0, FW, FH);
    } finally { for (const o of hid) o.visible = true; }
  }

  /**
   * Whether a node is covered at every point of its box looked at (its middle and four points round it): the first
   * thing a ray from the camera meets there that shows (opaque, or a print or picture whose pixel there is not clear:
   * chalk on a board is a mostly clear print over it) is something else's, or the ray meets nothing of it that shows.
   */
  private covered(obj: THREE.Object3D, [x0, y0, x1, y1]: [number, number, number, number], grids: Map<object, { w: number; h: number; a: Uint8ClampedArray } | null>): boolean {
    const [FW, FH] = this.framePx, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const mine = (o: THREE.Object3D | null) => { for (let p = o; p; p = p.parent) if (p === obj) return true; return false; };
    const seen = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };
    // a printed or pictured surface's alpha where the ray meets it, from a small copy of its picture made once a frame
    const shows = (h: THREE.Intersection, least: number) => {
      const m = h.object as THREE.Mesh; if (!m.isMesh || !seen(m)) return false;
      const mt = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshBasicMaterial | undefined;
      if (!mt || mt.visible === false || (mt.transparent && mt.opacity < 0.1)) return false;
      if (!mt.transparent || !h.uv) return true;
      const img = mt.map?.image as (CanvasImageSource & { width?: number }) | undefined; if (!img || !img.width) return mt.opacity >= 0.6;
      let g = grids.get(img);
      if (g === undefined) {
        try { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, 64, 64); g = { w: 64, h: 64, a: x.getImageData(0, 0, 64, 64).data }; } catch { g = null; }
        grids.set(img, g);
      }
      if (!g) return mt.opacity >= 0.6;
      const u = h.uv.x, v = mt.map!.flipY !== false ? 1 - h.uv.y : h.uv.y;
      return g.a[(Math.min(g.h - 1, Math.max(0, Math.floor(v * g.h))) * g.w + Math.min(g.w - 1, Math.max(0, Math.floor(u * g.w)))) * 4 + 3] * mt.opacity > least;
    };
    for (const [u, v] of [[0.5, 0.5], [0.25, 0.3], [0.75, 0.3], [0.25, 0.7], [0.75, 0.7]]) {
      ndc.set((x0 + (x1 - x0) * u) / FW * 2 - 1, 1 - (y0 + (y1 - y0) * v) / FH * 2); ray.setFromCamera(ndc, this.camera);
      const first = ray.intersectObject(this.scene, true).find(h => (mine(h.object) ? shows(h, 20) : shows(h, 140)));
      if (first && mine(first.object)) return false;
    }
    return true;
  }

  /** Where a node is in the picture, in frame px: the bounds of what it built as the camera sees them. */
  rectOf(id: string): [number, number, number, number] | null {
    const o = this.built.get(id)?.obj;
    if (!o) return null;
    const b = new THREE.Box3().setFromObject(o);
    const corners = b.isEmpty() ? [o.getWorldPosition(new THREE.Vector3())]
      : [0, 1, 2, 3, 4, 5, 6, 7].map(i => new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
    const [FW, FH] = this.framePx;
    const pts = corners.map(p => p.project(this.camera)).filter(p => p.z <= 1).map(p => [(p.x + 1) / 2 * FW, (1 - p.y) / 2 * FH] as const);
    if (!pts.length) return null;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
    return [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0];
  }

  /**
   * The frame's 2D layers placed on the picture: each pinned one where its node is (its x, y px from there), then
   * what tag, flow and focus point at found where it shows, a 3D node by its bounds in the picture, a 2D one by its box.
   */
  private screenLayers(flat: LayerState[]): LayerState[] {
    const ids = new Map<string, LayerState>(), boxOf = (l: LayerState): [number, number, number, number] => {
      const [x, y, w, h] = l.box, c = Math.cos(l.at.rot) * l.at.sc, s = Math.sin(l.at.rot) * l.at.sc;
      const pts = ([[x, y], [x + w, y], [x, y + h], [x + w, y + h]] as const).map(([u, v]) => [l.at.x + c * u - s * v, l.at.y + s * u + c * v]);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    };
    const where = (ref: Value | undefined) => {
      if (typeof ref !== 'string') return null;
      const dot = ref.indexOf('.'), id = dot < 0 ? ref : ref.slice(0, dot), l = ids.get(id), r = l ? boxOf(l) : this.rectOf(id);
      return r ? { r, anchor: dot < 0 ? 'center' : ref.slice(dot + 1) } : null;
    };
    const out = flat.map(l => {
      const pin = where(l.params.pin), [px, py] = pin ? anchorOf(pin.r, pin.anchor) : [0, 0];
      const placed = pin ? { ...l, at: { ...l.at, x: px + l.at.x, y: py + l.at.y } } : l;
      ids.set(l.id, placed);
      return placed;
    });
    return out.map(l => {
      if (!POINTING.has(l.type)) return l;
      // a point in frame px, in the layer's own px (its transform undone)
      const c = Math.cos(-l.at.rot) / (l.at.sc || 1), s = Math.sin(-l.at.rot) / (l.at.sc || 1);
      const local = ([x, y]: [number, number]): [number, number] => { const dx = x - l.at.x, dy = y - l.at.y; return [c * dx - s * dy, s * dx + c * dy]; };
      const { _to, _from, _rect, ...params } = l.params;
      void _to; void _from; void _rect;
      if (l.type === 'focus') {
        const g = where(l.params.to);
        if (g) { const [x, y] = local([g.r[0], g.r[1]]); params._rect = [x, y, g.r[2] / (l.at.sc || 1), g.r[3] / (l.at.sc || 1)]; }
      } else {
        const to = where(l.params.to), from = where(l.params.from);
        if (to) params._to = local(anchorOf(to.r, to.anchor));
        if (from) params._from = local(anchorOf(from.r, from.anchor));
      }
      return { ...l, params };
    });
  }

  /** Where a point of the picture (frame px) meets the level ground at height y, under the last frame's camera: [x, z], or null. */
  groundPoint(px: number, py: number, y = 0): [number, number] | null {
    const ray = new THREE.Raycaster(), hit = new THREE.Vector3(), [FW, FH] = this.framePx;
    ray.setFromCamera(new THREE.Vector2(px / FW * 2 - 1, 1 - py / FH * 2), this.camera);
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), hit) ? [hit.x, hit.z] : null;
  }

  /**
   * What a point of the picture (frame px) lands on in a node: the part the ray meets first (the nearest named object up
   * its chain, with the path from the node's root) and where, in world units. Null where it meets nothing of the node's.
   * The component studio's pins hold this, so a note says "the engraving" and not only "there".
   */
  pick(id: string, px: number, py: number): { part: string; path: string[]; point: [number, number, number] } | null {
    const root = this.built.get(id)?.obj;
    if (!root) return null;
    const ray = new THREE.Raycaster(), [FW, FH] = this.framePx;
    ray.setFromCamera(new THREE.Vector2(px / FW * 2 - 1, 1 - py / FH * 2), this.camera);
    const shown = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const hit = ray.intersectObject(root, true).find(h => shown(h.object) && (h.object as THREE.Mesh).isMesh);
    if (!hit) return null;
    const path: string[] = [];
    for (let o: THREE.Object3D | null = hit.object; o && o !== root.parent; o = o.parent) {
      const name = (o.userData.part as string | undefined) || o.name;
      if (name && name !== path[0]) path.unshift(name);
    }
    return { part: path.at(-1) ?? '', path, point: [hit.point.x, hit.point.y, hit.point.z] };
  }

  /** Where a world point is in the picture (frame px) under the last frame's camera, or null when it is behind the camera. */
  project(point: [number, number, number]): [number, number] | null {
    const p = new THREE.Vector3(...point).project(this.camera), [FW, FH] = this.framePx;
    return p.z > 1 ? null : [(p.x + 1) / 2 * FW, (1 - p.y) / 2 * FH];
  }

  /** Each node the last frame placed and shows, with what it built: for the plan from above (plan3d.ts). */
  shown(): { id: string; type: string; obj: THREE.Object3D }[] {
    const out: { id: string; type: string; obj: THREE.Object3D }[] = [];
    for (const [id, b] of this.built) {
      let seen = !!b.obj.parent;
      for (let o: THREE.Object3D | null = b.obj; o && seen; o = o.parent) seen = o.visible;
      if (seen) out.push({ id, type: b.key.slice(0, b.key.indexOf('|')), obj: b.obj });
    }
    return out;
  }

  /** The object built for a node, once a frame has placed it. */
  objectOf(id: string): THREE.Object3D | undefined { return this.built.get(id)?.obj; }

  dispose() {
    for (const b of this.built.values()) dispose(b.obj);
    this.built.clear();
    this.renderer.dispose();
    takeOff(this.held);
    dropped.unregister(this);
  }
}

/** A node's opacity, on every material under it (a material shared between nodes is cloned first, so only it fades). */
function fade(o: THREE.Object3D, a: number) {
  o.traverse(m => {
    const mesh = m as THREE.Mesh;
    if (!mesh.isMesh) return;
    // a shadow map has no half shadows: a thing fading out kept its whole shadow on the paper under next to nothing
    // (2026-11-15), so it casts only while more than a third of it shows; and takes none then either, since a VSM shadow
    // map draws what takes shadows into it as well
    if (mesh.userData.castBase === undefined) { mesh.userData.castBase = mesh.castShadow; mesh.userData.takeBase = mesh.receiveShadow; }
    mesh.castShadow = mesh.userData.castBase && a > 0.35;
    mesh.receiveShadow = mesh.userData.takeBase && a > 0.35;
    const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map(mat => {
      const own = mat.userData.owner === mesh.uuid ? mat : Object.assign(mat.clone(), { userData: { ...mat.userData, owner: mesh.uuid } });
      // its own opacity and see-through as they were before any fade, so a print's clear background stays clear at a = 1
      if (own.userData.base === undefined) own.userData.base = own.opacity;
      if (own.userData.seeThrough === undefined) own.userData.seeThrough = own.transparent;
      own.transparent = a < 1 || own.userData.base < 1 || own.userData.seeThrough; own.opacity = own.userData.base * a;
      return own;
    });
    mesh.material = Array.isArray(mesh.material) ? mats : mats[0];
  });
}
function dispose(o: THREE.Object3D) {
  o.traverse(m => {
    const mesh = m as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (!mesh.geometry?.userData.shared) mesh.geometry?.dispose();
    // a canvas texture (a print, a label) is the node's own: its GPU copy stayed until the context went. Disposing is
    // undone by the next draw that uses it, so one a look keeps and reuses only uploads again.
    for (const mat of Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []) {
      for (const v of Object.values(mat)) if ((v as THREE.Texture)?.isTexture && (v as THREE.CanvasTexture).isCanvasTexture && !(v as THREE.Texture).userData?.shared) (v as THREE.Texture).dispose();
      if (mat.userData.owner) mat.dispose();
    }
  });
}
