// The `model` primitive: a GLB file from scenes/ (for example a TRELLIS.2 mesh), fitted into its `size` box.
// A file built in Blender can also carry baked clips; `clip` and `clipTime` pose it, so a rigged walk is
// sampled from scene time like every other property and scrubbing backward stays exact.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneRigged } from 'three/addons/utils/SkeletonUtils.js';
import type { Props, Vec3 } from '../engine';
import { Primitive } from './primitives';

/** Model paths are relative to scenes/, which the dev server serves as /scenes/. */
export const modelUrl = (src: string) => `/scenes/${src.replace(/^\.?\/+/, '')}`;

interface Template { scene: THREE.Object3D; box: THREE.Box3; clips: THREE.AnimationClip[] }

// One decoded copy per file, shared by every renderer on the page (viewport, exporter, previews).
// File names are unique per generation, so a cached copy never goes stale.
const templates = new Map<string, Promise<Template>>();
const loader = new GLTFLoader();

export function loadModel(src: string): Promise<Template> {
  const url = modelUrl(src);
  let template = templates.get(url);
  if (!template) {
    template = loader.loadAsync(url).then(gltf => {
      const scene = gltf.scene;
      scene.updateMatrixWorld(true);
      // Clones share geometry with the template, so disposing one model must not free it.
      scene.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.userData.shared = true; });
      // The rest pose is what `size` is fitted to, so a clip that lunges out of it does not resize the model.
      return { scene, box: new THREE.Box3().setFromObject(scene), clips: gltf.animations ?? [] };
    });
    // A missing file may be generated later; let the next request try again.
    template.catch(() => templates.delete(url));
    templates.set(url, template);
  }
  return template;
}

interface Part {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  color: THREE.Color;
  emissive: THREE.Color;
  emissiveIntensity: number;
  opacity: number;
  transparent: boolean;
}

export class Model extends Primitive {
  private holder = new THREE.Group();
  private box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), this.track(new THREE.LineBasicMaterial({ color: '#9aa3b0', transparent: true }), 0.7));
  private parts: Part[] = [];
  private template: Template | null = null;
  private src = '';
  private fitKey = '';
  private tint = new THREE.Color();
  private disposed = false;
  private mixer: THREE.AnimationMixer | null = null;
  private action: THREE.AnimationAction | null = null;
  /** What the timeline asks for, kept even while the file is still loading so it applies on arrival. */
  private clipName = '';
  private clipTime = 0;
  private posedAt = NaN;
  private missingClip = '';
  /** Settles once the current file has loaded or failed. Renderers await it before capturing frames. */
  loading: Promise<void> = Promise.resolve();

  constructor(id: string) {
    super(id);
    this.box.material.userData.alwaysTransparent = true;
    this.root.add(this.holder, this.box);
  }

  update(p: Props) {
    const src = String(p.src ?? '');
    if (src !== this.src) this.load(src);
    const size = (p.size as Vec3).map(v => Math.max(1e-4, Math.abs(v))) as Vec3;
    this.box.scale.set(...size);
    this.box.visible = !this.template;
    this.fit(size);
    this.clipName = String(p.clip ?? '');
    this.clipTime = Number(p.clipTime ?? 0) || 0;
    this.pose();
    this.tint.set(String(p.color ?? '#ffffff'));
    const glow = Number(p.glow ?? 0);
    for (const part of this.parts) {
      part.material.color.copy(part.color).multiply(this.tint);
      part.material.emissive.copy(glow > 0 ? this.tint : part.emissive);
      part.material.emissiveIntensity = glow > 0 ? glow * 0.9 : part.emissiveIntensity;
    }
  }

  private load(src: string) {
    this.src = src;
    this.clear();
    this.box.material.color.set('#9aa3b0');
    if (!src) { this.loading = Promise.resolve(); return; }
    this.loading = loadModel(src).then(template => {
      if (this.disposed || this.src !== src) return;
      this.attach(template);
    }, error => {
      if (this.disposed || this.src !== src) return;
      this.box.material.color.set('#e8603c');
      console.warn(`Model "${this.id}": could not load ${modelUrl(src)}: ${(error as Error).message ?? error}`);
    });
  }

  private attach(template: Template) {
    // A plain clone leaves every skinned mesh bound to the template's skeleton, so two copies of a rigged
    // model would animate as one. SkeletonUtils rebinds each clone to its own bones.
    const copy = cloneRigged(template.scene);
    copy.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      const materials = (Array.isArray(o.material) ? o.material : [o.material]).map(m => {
        const source = m instanceof THREE.MeshStandardMaterial ? m : new THREE.MeshStandardMaterial({ color: '#b0b4bb' });
        const material = source.clone();
        this.parts.push({
          mesh: o, material, color: material.color.clone(), emissive: material.emissive.clone(), emissiveIntensity: material.emissiveIntensity,
          opacity: material.opacity, transparent: material.transparent,
        });
        return material;
      });
      o.material = Array.isArray(o.material) ? materials : materials[0];
      o.castShadow = true;
      o.receiveShadow = true;
      o.userData.primId = this.id;
    });
    this.template = template;
    this.fitKey = '';
    this.holder.add(copy);
    if (template.clips.length) this.mixer = new THREE.AnimationMixer(copy);
    this.posedAt = NaN;
    this.pose();
    this.setOpacity(this.currentOpacity);
  }

  /**
   * Pose the model at `clipTime` of `clip`. `setTime` is absolute, not a delta, which is what keeps a
   * scrubbed or re-rendered frame identical to a played one; past the clip's end it wraps, so a walk cycle
   * loops by animating clipTime straight through.
   */
  private pose() {
    if (!this.mixer || !this.template) return;
    const wanted = this.clipName ? this.template.clips.find(c => c.name === this.clipName) ?? null : null;
    if (this.clipName && !wanted && this.missingClip !== this.clipName) {
      this.missingClip = this.clipName;
      console.warn(`Model "${this.id}": ${this.src} has no clip "${this.clipName}". It carries ${this.template.clips.map(c => `"${c.name}"`).join(', ') || 'none'}.`);
    }
    if ((this.action?.getClip() ?? null) !== wanted) {
      this.action?.stop();
      this.action = wanted && this.mixer.clipAction(wanted);
      this.action?.reset().play();
      this.posedAt = NaN;
    }
    // No clip named, or a name the file does not carry: the model holds its rest pose.
    if (!this.action) return;
    if (this.clipTime === this.posedAt) return;
    this.posedAt = this.clipTime;
    this.mixer.setTime(this.clipTime);
  }

  /** Scale and center the file's own bounding box onto `size`, like a shape's size. */
  private fit(size: Vec3) {
    if (!this.template) return;
    const key = size.join(',');
    if (key === this.fitKey) return;
    this.fitKey = key;
    const native = this.template.box.getSize(new THREE.Vector3()).toArray();
    const center = this.template.box.getCenter(new THREE.Vector3()).toArray();
    const scales = native.map((n, i) => n > 1e-6 ? size[i] / n : NaN);
    const known = scales.filter(Number.isFinite);
    const fallback = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1;
    const s = scales.map(v => Number.isFinite(v) ? v : fallback) as Vec3;
    this.holder.scale.set(...s);
    this.holder.position.set(-center[0] * s[0], -center[1] * s[1], -center[2] * s[2]);
  }

  setOpacity(opacity: number) {
    super.setOpacity(opacity);
    for (const part of this.parts) {
      const m = part.material;
      m.opacity = part.opacity * opacity;
      const transparent = part.transparent || opacity < 0.999;
      if (m.transparent !== transparent) { m.transparent = transparent; m.needsUpdate = true; }
      if (!part.transparent) m.depthWrite = opacity > 0.5;
      part.mesh.castShadow = opacity > 0.5;
    }
  }

  private clear() {
    for (const part of this.parts) part.material.dispose();
    this.parts = [];
    this.action?.stop();
    this.mixer?.stopAllAction();
    this.action = null;
    this.mixer = null;
    this.posedAt = NaN;
    this.holder.clear();
    this.template = null;
    this.fitKey = '';
  }

  dispose() {
    this.disposed = true;
    this.clear();
    this.box.geometry.dispose();
    super.dispose();
  }
}
