import * as THREE from 'three';
import { PictureSlot, pictureTexture } from './pictures';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE, type Props, type Vec3 } from '../engine';
import { extrudeGeometry, latheGeometry, meshGeometry, tubeGeometry, type Built, type Caps, type P2 } from './geometry';
import { bindSkin, type RestBone } from './skin';
import { TextMesh, type FontName } from './text';

export interface UpdateContext {
  camera: THREE.Camera;
  resolveAnchor(anchor: unknown): THREE.Vector3 | null;
  /** World matrix an object has in the scene's setup pose, which is the pose a skin binds in. */
  restWorld(id: string): THREE.Matrix4 | null;
  /** The bones named by a part's `skin`, in their rest pose, or null when none of them is a bone. */
  rig(ids: string[]): { bones: RestBone[]; objects: THREE.Object3D[] } | null;
  /** Changes whenever the scene is rebuilt, so bindings made against the rest pose are redone. */
  restVersion: number;
  /** Editing aids the studio draws and renders leave out, such as bone markers. */
  helpers: boolean;
  /** Soft shadow maps are on, which point lights cannot cast into. */
  softShadows: boolean;
}

const v3 = (v: unknown) => v as Vec3;
const n = (v: unknown) => v as number;
const s = (v: unknown) => String(v ?? '');
const keyOf = (...parts: unknown[]) => JSON.stringify(parts);

export abstract class Primitive {
  readonly root = new THREE.Group();
  /** World-space primitives (arrows) ignore transforms and parents. */
  readonly worldSpace: boolean = false;
  /** Needs up-to-date world matrices of other objects (arrows, billboards). */
  readonly late: boolean = false;
  private materials: { m: THREE.Material; base: number }[] = [];
  private meshes: THREE.Mesh[] = [];
  private opacity = 1;
  /** Settles once any file this object shows (a model, a picture) has loaded or failed. Captures wait for it. */
  loading: Promise<unknown> = Promise.resolve();

  constructor(readonly id: string) {
    this.root.userData.primId = id;
    this.root.name = id;
  }

  protected track<T extends THREE.Material>(m: T, base = 1): T {
    this.materials.push({ m, base });
    return m;
  }

  protected mesh<G extends THREE.BufferGeometry, M extends THREE.Material>(g: G, m: M, parent: THREE.Object3D = this.root, shadow = true) {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.userData.shadow = shadow;
    mesh.userData.primId = this.id;
    parent.add(mesh);
    this.meshes.push(mesh);
    return mesh;
  }

  /** Puts another kind of mesh (a skinned one) in place of this one, keeping its role in the primitive. */
  protected swapMesh<T extends THREE.Mesh>(old: THREE.Mesh, next: T): T {
    next.castShadow = old.castShadow;
    next.receiveShadow = old.receiveShadow;
    next.userData = { ...old.userData };
    old.parent?.add(next);
    old.removeFromParent();
    this.meshes[this.meshes.indexOf(old)] = next;
    return next;
  }

  protected text(lit: boolean, parent: THREE.Object3D = this.root) {
    const t = new TextMesh(lit);
    t.userData.primId = this.id;
    this.track(t.material);
    parent.add(t);
    return t;
  }

  abstract update(p: Props, ctx: UpdateContext): void;
  lateUpdate?(p: Props, ctx: UpdateContext): void;

  setOpacity(opacity: number) {
    this.opacity = opacity;
    for (const { m, base } of this.materials) {
      m.opacity = base * opacity;
      const transparent = opacity < 0.999 || base < 1 || !!m.userData.alwaysTransparent;
      if (m.transparent !== transparent) { m.transparent = transparent; m.needsUpdate = true; }
      if (!m.userData.alwaysTransparent) m.depthWrite = opacity > 0.5;
    }
    for (const mesh of this.meshes) mesh.castShadow = opacity > 0.5 && mesh.userData.shadow !== false;
  }

  get currentOpacity() { return this.opacity; }

  dispose() {
    this.root.traverse(o => {
      if (o instanceof TextMesh) o.dispose();
      else if (o instanceof THREE.Mesh) { if (!o.geometry.userData.shared) o.geometry.dispose(); }
    });
    for (const { m } of this.materials) m.dispose();
    this.root.removeFromParent();
  }
}

function standard(color = '#ffffff', roughness = 0.55, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function paint(m: THREE.MeshStandardMaterial, color: unknown, glow: unknown) {
  m.color.set(s(color));
  m.emissive.set(s(color));
  m.emissiveIntensity = n(glow ?? 0) * 0.9;
}

function modelMaterial(m: THREE.MeshStandardMaterial, p: Props, forceDoubleSided = false) {
  paint(m, p.color, p.glow);
  m.roughness = n(p.roughness);
  m.metalness = n(p.metalness);
  m.wireframe = !!p.wireframe;
  const flatShading = !!p.flatShading;
  const side = forceDoubleSided || p.doubleSided ? THREE.DoubleSide : THREE.FrontSide;
  if (m.flatShading !== flatShading || m.side !== side) {
    m.flatShading = flatShading;
    m.side = side;
    m.needsUpdate = true;
  }
}

/** A part's `texture`: its picture as the material's map, repeated as `textureRepeat` asks. */
class PartTexture {
  private map: THREE.Texture | null = null;
  readonly slot: PictureSlot;

  constructor(private mat: THREE.MeshStandardMaterial, label: string) {
    this.slot = new PictureSlot(img => {
      this.map?.dispose();
      this.map = img ? pictureTexture(img) : null;
      this.mat.map = this.map;
      this.mat.needsUpdate = true;
    }, label);
  }

  update(p: Props) {
    this.slot.set(s(p.texture ?? ''));
    const [u, v] = Array.isArray(p.textureRepeat) ? p.textureRepeat as number[] : [1, 1];
    this.map?.repeat.set(u || 1, v || 1);
    return this.slot.loading;
  }

  dispose() { this.map?.dispose(); }
}

function setGeometry(mesh: THREE.Mesh, key: string, current: { key: string }, build: () => THREE.BufferGeometry) {
  if (current.key === key) return;
  current.key = key;
  mesh.geometry.dispose();
  mesh.geometry = build();
}

// ---------- block ----------

class Block extends Primitive {
  private body = this.mesh(new THREE.BufferGeometry(), this.track(standard()));
  private face = this.text(true);
  private label = this.text(false);
  private sublabel = this.text(false);
  private geo = { key: '' };

  update(p: Props) {
    const [w, h, d] = v3(p.size);
    setGeometry(this.body, keyOf(p.size, p.radius), this.geo, () => new RoundedBoxGeometry(w, h, d, 4, Math.min(n(p.radius), w / 2, h / 2, d / 2)));
    paint(this.body.material as THREE.MeshStandardMaterial, p.color, p.glow);
    const font = p.font as FontName;
    this.face.set({ text: s(p.text), color: s(p.textColor), font, size: n(p.textSize) * h, maxWidth: w * 0.84 });
    this.face.position.set(0, 0, d / 2 + 0.002);
    const small = Math.min(0.4, Math.max(0.18, h * 0.3));
    this.label.set({ text: s(p.label), color: s(p.labelColor), font, weight: 600, size: small, maxWidth: w * 1.1 });
    this.label.position.set(0, h / 2 + 0.1 + this.label.worldHeight / 2, 0);
    this.sublabel.set({ text: s(p.sublabel), color: s(p.labelColor), font, weight: 500, size: small * 0.9, maxWidth: w * 1.1 });
    this.sublabel.position.set(0, -h / 2 - 0.1 - this.sublabel.worldHeight / 2, 0);
  }
}

// ---------- locker ----------

class Locker extends Primitive {
  private paint = this.track(standard('#3a3f47', 0.42, 0.35));
  private inside = this.track(standard('#1b1e23', 0.8, 0.1));
  private trim = this.track(standard('#23262b', 0.5, 0.4));
  private carcass: THREE.Mesh[] = [];
  private hinge = new THREE.Group();
  private door: THREE.Mesh;
  private panel: THREE.Mesh;
  private handle: THREE.Mesh;
  private vents: THREE.Mesh[] = [];
  private number: TextMesh;
  private item: THREE.Mesh;
  private itemMat = this.track(standard());
  private itemText: TextMesh;
  private geo = { key: '' };

  constructor(id: string) {
    super(id);
    for (let i = 0; i < 6; i++) this.carcass.push(this.mesh(new THREE.BufferGeometry(), i === 0 ? this.inside : i === 5 ? this.trim : this.paint));
    this.root.add(this.hinge);
    this.door = this.mesh(new THREE.BufferGeometry(), this.paint, this.hinge);
    this.panel = this.mesh(new THREE.BufferGeometry(), this.paint, this.hinge);
    this.handle = this.mesh(new THREE.BufferGeometry(), this.trim, this.hinge);
    for (let i = 0; i < 3; i++) this.vents.push(this.mesh(new THREE.BufferGeometry(), this.trim, this.hinge));
    this.number = this.text(true, this.hinge);
    this.item = this.mesh(new THREE.BufferGeometry(), this.itemMat);
    this.itemText = this.text(true, this.item);
  }

  private build(w: number, h: number, d: number) {
    const t = 0.04, box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
    const [back, left, right, top, bottom, plinth] = this.carcass;
    back.geometry = box(w, h, t); back.position.set(0, 0, -d / 2 + t / 2);
    left.geometry = box(t, h, d); left.position.set(-w / 2 + t / 2, 0, 0);
    right.geometry = box(t, h, d); right.position.set(w / 2 - t / 2, 0, 0);
    top.geometry = box(w, t, d); top.position.set(0, h / 2 - t / 2, 0);
    bottom.geometry = box(w, t, d); bottom.position.set(0, -h / 2 + t / 2, 0);
    plinth.geometry = box(w * 0.96, 0.14, d * 0.9); plinth.position.set(0, -h / 2 - 0.07, -0.02);
    const dw = w - 0.03, dh = h - 0.03;
    this.hinge.position.set(-w / 2 + 0.015, 0, d / 2);
    this.door.geometry = new RoundedBoxGeometry(dw, dh, 0.035, 2, 0.012); this.door.position.set(dw / 2, 0, 0.018);
    this.panel.geometry = new RoundedBoxGeometry(dw * 0.78, dh * 0.86, 0.02, 2, 0.008); this.panel.position.set(dw / 2 - 0.02, 0, 0.04);
    this.handle.geometry = new RoundedBoxGeometry(0.05, Math.min(0.32, h * 0.14), 0.07, 2, 0.02); this.handle.position.set(dw - 0.13, h * 0.02, 0.07);
    this.vents.forEach((v, i) => {
      v.geometry = new RoundedBoxGeometry(dw * 0.42, 0.045, 0.03, 2, 0.015);
      v.position.set(dw / 2 - 0.02, -dh / 2 + 0.22 + i * 0.09, 0.055);
    });
    const size = Math.min(w, h) * 0.5;
    this.item.geometry = new RoundedBoxGeometry(size, size, size, 3, 0.04);
    this.item.position.set(0, -h / 2 + 0.04 + size / 2, -d * 0.05);
  }

  update(p: Props) {
    const [w, h, d] = v3(p.size);
    const key = keyOf(p.size);
    if (key !== this.geo.key) { this.geo.key = key; this.root.traverse(o => { if (o instanceof THREE.Mesh && !(o instanceof TextMesh)) o.geometry.dispose(); }); this.build(w, h, d); }
    paint(this.paint, p.color, p.glow);
    const c = new THREE.Color(s(p.color));
    this.trim.color.copy(c).multiplyScalar(0.62);
    this.inside.color.copy(c).multiplyScalar(0.4);
    this.hinge.rotation.y = -n(p.open) * THREE.MathUtils.degToRad(108);
    this.number.set({ text: s(p.number), color: s(p.numberColor), size: Math.min(0.5, w * 0.44), align: 'left', font: 'condensed' });
    this.number.position.set(0.1, h / 2 - 0.3, 0.055);
    const hasItem = s(p.contents) !== '';
    this.item.visible = hasItem;
    const size = Math.min(w, h) * 0.5;
    paint(this.itemMat, p.contentsColor, 0);
    this.itemText.set({ text: s(p.contents), color: '#262a31', size: size * 0.5, maxWidth: size * 0.85 });
    this.itemText.position.set(0, 0, size / 2 + 0.002);
  }
}

// ---------- frame ----------

function roundedPath(w: number, h: number, r: number, gapStart: number, gapEnd: number) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  const V = (x: number, y: number) => new THREE.Vector3(x, y, 0);
  const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
  const line = (a: THREE.Vector3, b: THREE.Vector3) => { if (a.distanceTo(b) > 1e-4) path.add(new THREE.LineCurve3(a, b)); };
  const corner = (a: THREE.Vector3, c: THREE.Vector3, b: THREE.Vector3) => { if (r > 1e-4) path.add(new THREE.QuadraticBezierCurve3(a, c, b)); };
  line(V(gapEnd, y1), V(x1 - r, y1)); corner(V(x1 - r, y1), V(x1, y1), V(x1, y1 - r));
  line(V(x1, y1 - r), V(x1, y0 + r)); corner(V(x1, y0 + r), V(x1, y0), V(x1 - r, y0));
  line(V(x1 - r, y0), V(x0 + r, y0)); corner(V(x0 + r, y0), V(x0, y0), V(x0, y0 + r));
  line(V(x0, y0 + r), V(x0, y1 - r)); corner(V(x0, y1 - r), V(x0, y1), V(x0 + r, y1));
  line(V(x0 + r, y1), V(gapStart, y1));
  return path;
}

class Frame extends Primitive {
  private mat = this.track(standard('#d9d4c7', 0.5));
  private tube = this.mesh(new THREE.BufferGeometry(), this.mat, this.root, false);
  private label = this.text(false);
  private geo = { key: '' };

  update(p: Props) {
    const [w, h] = p.size as [number, number];
    const r = Math.min(n(p.radius), w / 2, h / 2);
    this.label.set({ text: s(p.label), color: s(p.color), size: n(p.labelSize), align: 'left', weight: 700 });
    const gapStart = -w / 2 + r + Math.min(0.25, w * 0.05);
    const gapEnd = p.label ? gapStart + this.label.worldWidth + 0.24 : gapStart;
    setGeometry(this.tube, keyOf(p.size, r, p.thickness, gapEnd), this.geo, () => new THREE.TubeGeometry(roundedPath(w, h, r, gapStart, gapEnd), 240, n(p.thickness), 8, false));
    this.mat.color.set(s(p.color));
    this.label.position.set(gapStart + 0.12, h / 2, 0);
  }
}

// ---------- text ----------

class Text extends Primitive {
  readonly late = true;
  private label = this.text(false);
  private billboard = false;

  update(p: Props) {
    this.label.set({ text: s(p.text), color: s(p.color), size: n(p.size), weight: n(p.weight), font: p.font as FontName, align: p.align as 'left' });
    this.billboard = !!p.billboard;
    if (!this.billboard) this.label.quaternion.identity();
  }

  lateUpdate(_: Props, ctx: UpdateContext) {
    if (this.billboard) faceCamera(this.label, ctx.camera);
  }
}

// ---------- code and variables ----------

class CodePanel extends Primitive {
  private panelMat = this.track(standard('#171a1f', 0.7));
  private highlightMat = this.track(new THREE.MeshBasicMaterial({ color: '#e8603c', transparent: true, opacity: 0.28 }), 0.28);
  private panel = this.mesh(new THREE.BufferGeometry(), this.panelMat);
  private highlight = this.mesh(new THREE.BufferGeometry(), this.highlightMat, this.root, false);
  private lines: TextMesh[] = [];
  private variables = this.text(false);
  private geo = { panel: '', highlight: '' };

  update(p: Props) {
    const [w, h] = p.size as [number, number], fontSize = n(p.fontSize), lineHeight = fontSize * 1.45;
    const panelKey = keyOf(p.size);
    if (panelKey !== this.geo.panel) { this.geo.panel = panelKey; this.panel.geometry.dispose(); this.panel.geometry = new RoundedBoxGeometry(w, h, 0.12, 4, 0.08); }
    paint(this.panelMat, p.color, 0);
    const codeLines = s(p.code).split('\n');
    while (this.lines.length < codeLines.length) this.lines.push(this.text(true));
    this.lines.forEach((line, index) => {
      line.visible = index < codeLines.length;
      if (!line.visible) return;
      line.set({ text: codeLines[index], color: s(p.textColor), font: 'mono', size: fontSize, align: 'left', weight: index === Math.round(n(p.activeLine)) ? 650 : 450, maxWidth: w - 0.45 });
      line.position.set(-w / 2 + 0.22, h / 2 - 0.25 - fontSize / 2 - index * lineHeight, 0.065);
    });
    const active = Math.round(n(p.activeLine));
    this.highlight.visible = active >= 0 && active < codeLines.length;
    if (this.highlight.visible) {
      const key = keyOf(w, lineHeight);
      if (key !== this.geo.highlight) { this.geo.highlight = key; this.highlight.geometry.dispose(); this.highlight.geometry = new THREE.PlaneGeometry(w - 0.24, lineHeight); }
      this.highlight.position.set(0, h / 2 - 0.25 - fontSize / 2 - active * lineHeight, 0.064);
      this.highlightMat.color.set(s(p.highlightColor));
    }
    this.variables.set({ text: s(p.variables), color: s(p.variableColor), font: 'mono', size: fontSize * 0.92, align: 'left', weight: 600, maxWidth: w - 0.44 });
    this.variables.position.set(-w / 2 + 0.22, -h / 2 + 0.24, 0.066);
  }
}

const tmpQ = new THREE.Quaternion();
function faceCamera(obj: THREE.Object3D, camera: THREE.Camera) {
  obj.parent!.getWorldQuaternion(tmpQ);
  obj.quaternion.copy(tmpQ.invert().multiply(camera.quaternion));
}

// ---------- arrow ----------

class SubCurve extends THREE.Curve<THREE.Vector3> {
  constructor(private curve: THREE.Curve<THREE.Vector3>, private u: number) { super(); }
  getPoint(t: number, target = new THREE.Vector3()) { return this.curve.getPointAt(t * this.u, target); }
}

class Arrow extends Primitive {
  readonly worldSpace = true;
  readonly late = true;
  private mat = this.track(standard('#e8603c', 0.45));
  private shaft = this.mesh(new THREE.BufferGeometry(), this.mat);
  private head = this.mesh(new THREE.ConeGeometry(0.5, 1, 20), this.mat);
  private geo = { key: '' };

  update(p: Props) { paint(this.mat, p.color, 0); }

  lateUpdate(p: Props, ctx: UpdateContext) {
    const a = ctx.resolveAnchor(p.from), b = ctx.resolveAnchor(p.to);
    const progress = n(p.progress);
    if (!a || !b || a.distanceTo(b) < 1e-3 || progress <= 0.001) { this.shaft.visible = this.head.visible = false; return; }
    this.shaft.visible = this.head.visible = true;
    const dir = b.clone().sub(a).normalize();
    const gap = Math.min(n(p.gap), a.distanceTo(b) * 0.45);
    const start = a.clone().addScaledVector(dir, gap), end = b.clone().addScaledVector(dir, -gap);
    const up = Math.abs(dir.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    const control = start.clone().lerp(end, 0.5).addScaledVector(up, 2 * n(p.bend));
    const curve = new THREE.QuadraticBezierCurve3(start, control, end);
    const length = curve.getLength();
    const head = Math.min(n(p.headSize), length * 0.5);
    const shaftU = Math.max(0.001, (length - head * 0.85) / length) * progress;
    setGeometry(this.shaft, keyOf(start.toArray(), end.toArray(), p.bend, p.thickness, shaftU), this.geo,
      () => new THREE.TubeGeometry(new SubCurve(curve, shaftU), 48, n(p.thickness), 8, false));
    const tipU = Math.min(1, shaftU + head / length);
    const tip = curve.getPointAt(tipU);
    const tangent = curve.getTangentAt(Math.min(1, tipU)).normalize();
    this.head.position.copy(tip).addScaledVector(tangent, -head / 2);
    this.head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    this.head.scale.set(head * 0.9, head, head * 0.9);
  }
}

// ---------- bracket ----------

function bracePath(w: number, h: number, dir: 1 | -1) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  const V = (x: number, y: number) => new THREE.Vector3(x, y * dir, 0);
  const q = Math.min(h / 2, w / 4);
  const Q = (a: THREE.Vector3, c: THREE.Vector3, b: THREE.Vector3) => path.add(new THREE.QuadraticBezierCurve3(a, c, b));
  const L = (a: THREE.Vector3, b: THREE.Vector3) => { if (a.distanceTo(b) > 1e-4) path.add(new THREE.LineCurve3(a, b)); };
  Q(V(-w / 2, -h / 2), V(-w / 2, 0), V(-w / 2 + q, 0)); L(V(-w / 2 + q, 0), V(-q, 0)); Q(V(-q, 0), V(0, 0), V(0, h / 2));
  Q(V(0, h / 2), V(0, 0), V(q, 0)); L(V(q, 0), V(w / 2 - q, 0)); Q(V(w / 2 - q, 0), V(w / 2, 0), V(w / 2, -h / 2));
  return path;
}

class Bracket extends Primitive {
  private mat = this.track(standard('#e8603c', 0.45));
  private tube = this.mesh(new THREE.BufferGeometry(), this.mat);
  private label = this.text(false);
  private geo = { key: '' };

  update(p: Props) {
    const w = n(p.width), h = n(p.height), dir = p.direction === 'down' ? -1 : 1;
    setGeometry(this.tube, keyOf(w, h, dir, p.thickness), this.geo, () => new THREE.TubeGeometry(bracePath(w, h, dir), 160, n(p.thickness), 8, false));
    paint(this.mat, p.color, 0);
    this.label.set({ text: s(p.label), color: s(p.labelColor), size: n(p.labelSize), weight: 700 });
    this.label.position.set(0, dir * (h / 2 + 0.12 + this.label.worldHeight / 2), 0);
  }
}

// ---------- pointer ----------

class Pointer extends Primitive {
  private mat = this.track(standard('#e8603c', 0.4));
  private cone = this.mesh(new THREE.ConeGeometry(0.45, 1, 32), this.mat);
  private label = this.text(false);

  constructor(id: string) {
    super(id);
    this.cone.rotation.x = Math.PI;
  }

  update(p: Props) {
    const size = n(p.size);
    paint(this.mat, p.color, p.glow);
    this.cone.scale.setScalar(size);
    this.cone.position.set(0, size / 2, 0);
    this.label.set({ text: s(p.text), color: s(p.textColor), size: size * 1.1, weight: 700, font: 'mono' });
    this.label.position.set(0, size + 0.08 + this.label.worldHeight / 2, 0);
  }
}

// ---------- node ----------

const SPHERE = new THREE.SphereGeometry(1, 48, 32);
SPHERE.userData.shared = true;

class Node extends Primitive {
  readonly late = true;
  private mat = this.track(standard('#ebe7dc', 0.45));
  private ball = this.mesh(SPHERE, this.mat);
  private label = this.text(false);
  private radius = 0.5;

  update(p: Props) {
    this.radius = n(p.radius);
    this.ball.scale.setScalar(this.radius);
    paint(this.mat, p.color, p.glow);
    this.label.set({ text: s(p.text), color: s(p.textColor), size: this.radius * 0.8, maxWidth: this.radius * 1.5 });
  }

  lateUpdate(_: Props, ctx: UpdateContext) {
    const center = this.root.getWorldPosition(new THREE.Vector3());
    const toCamera = ctx.camera.getWorldPosition(new THREE.Vector3()).sub(center).normalize();
    const scale = this.root.getWorldScale(new THREE.Vector3()).x;
    this.label.position.copy(this.root.worldToLocal(center.addScaledVector(toCamera, this.radius * scale * 1.02)));
    faceCamera(this.label, ctx.camera);
  }
}

// ---------- shape ----------

class Shape extends Primitive {
  private mat = this.track(standard());
  private body = this.mesh(new THREE.BufferGeometry(), this.mat);
  private geo = { key: '' };
  private picture = new PartTexture(this.mat, `Shape "${this.id}"`);

  update(p: Props) {
    const [x, y, z] = v3(p.size);
    setGeometry(this.body, keyOf(p.shape, p.size, p.roundness, p.innerRadius, p.tubeRadius, p.detail), this.geo, () => {
      switch (p.shape) {
        case 'roundedBox': return new RoundedBoxGeometry(x, y, z, 4, Math.min(n(p.roundness), x / 2, y / 2, z / 2));
        case 'sphere': return new THREE.SphereGeometry(0.5, 48, 32).scale(x, y, z);
        case 'cylinder': return new THREE.CylinderGeometry(0.5, 0.5, 1, 48).scale(x, y, z);
        case 'cone': return new THREE.ConeGeometry(0.5, 1, 48).scale(x, y, z);
        case 'capsule': {
          // True capsule proportions: rounded ends keep their shape instead of stretching.
          const r = Math.max(1e-3, Math.min(x, z) / 2);
          return new THREE.CapsuleGeometry(r, Math.max(0, y - 2 * r), 12, 32).scale(x / (2 * r), 1, z / (2 * r));
        }
        case 'torus': { const tube = n(p.tubeRadius); return new THREE.TorusGeometry(0.5 - tube, tube, 24, 64).scale(x, y, z); }
        case 'ring': return new THREE.RingGeometry(n(p.innerRadius) * 0.5, 0.5, 64).scale(x, y, 1);
        case 'plane': return new THREE.PlaneGeometry(1, 1).scale(x, y, 1);
        case 'tetrahedron': return new THREE.TetrahedronGeometry(0.5, Math.round(n(p.detail))).scale(x, y, z);
        case 'octahedron': return new THREE.OctahedronGeometry(0.5, Math.round(n(p.detail))).scale(x, y, z);
        case 'dodecahedron': return new THREE.DodecahedronGeometry(0.5, Math.round(n(p.detail))).scale(x, y, z);
        case 'icosahedron': return new THREE.IcosahedronGeometry(0.5, Math.round(n(p.detail))).scale(x, y, z);
        default: return new THREE.BoxGeometry(x, y, z);
      }
    });
    modelMaterial(this.mat, p, p.shape === 'plane' || p.shape === 'ring');
    this.loading = this.picture.update(p);
  }

  dispose() {
    this.picture.dispose();
    super.dispose();
  }
}

// ---------- modeling parts ----------

/**
 * One mesh whose geometry is built from coordinates in the scene file. Geometry with edges you can
 * see through (an open lathe, an uncapped tube, a mesh with gaps) is drawn two-sided, so a part is
 * never invisible from one side.
 */
abstract class Part extends Primitive {
  private mat = this.track(standard());
  private body: THREE.Mesh = this.mesh(new THREE.BufferGeometry(), this.mat);
  private key = '';
  private open = false;
  private skeleton: THREE.Skeleton | null = null;
  private picture = new PartTexture(this.mat, `Part "${this.id}"`);

  protected abstract build(p: Props): Built;
  protected abstract shapeOf(p: Props): unknown[];

  update(p: Props, ctx: UpdateContext) {
    const skin = (p.skin ?? []) as string[];
    // The rest pose decides the skin, so a reloaded scene rebinds even when the geometry is the same.
    const key = keyOf(...this.shapeOf(p), skin, skin.length ? ctx.restVersion : 0);
    if (key !== this.key) {
      this.key = key;
      const built = this.build(p);
      this.open = built.open;
      this.rebuild(built.geometry, skin, ctx);
    }
    modelMaterial(this.mat, p, this.open);
    this.loading = this.picture.update(p);
  }

  /** Hangs the new geometry on a plain mesh, or on a skinned one bound to the part's bones. */
  private rebuild(geometry: THREE.BufferGeometry, skin: string[], ctx: UpdateContext) {
    const rig = skin.length ? ctx.rig(skin) : null;
    const skeleton = rig ? bindSkin(geometry, ctx.restWorld(this.id) ?? new THREE.Matrix4(), rig.bones, rig.objects) : null;
    const old = this.body;
    if (!!skeleton !== ((old as THREE.SkinnedMesh).isSkinnedMesh === true)) {
      this.body = this.swapMesh(old, skeleton ? new THREE.SkinnedMesh(geometry, this.mat) : new THREE.Mesh(geometry, this.mat));
    } else {
      this.body.geometry = geometry;
    }
    if (old.geometry !== geometry) old.geometry.dispose();
    this.skeleton?.dispose();
    this.skeleton = skeleton;
    if (skeleton) {
      const skinned = this.body as THREE.SkinnedMesh;
      skinned.bind(skeleton, ctx.restWorld(this.id) ?? new THREE.Matrix4());
      // Bones move vertices outside the bounds computed at rest, so let the part always be drawn.
      skinned.frustumCulled = false;
    }
  }

  dispose() {
    this.skeleton?.dispose();
    this.picture.dispose();
    super.dispose();
  }
}

class Extrude extends Part {
  protected shapeOf = (p: Props) => [p.points, p.holes, p.depth, p.bevel, p.bevelSegments, p.smooth, p.curveSegments];
  protected build = (p: Props) => extrudeGeometry({
    points: p.points as P2[], holes: (p.holes ?? []) as P2[][], depth: n(p.depth), bevel: n(p.bevel),
    bevelSegments: n(p.bevelSegments), smooth: !!p.smooth, curveSegments: n(p.curveSegments),
  });
}

class Lathe extends Part {
  protected shapeOf = (p: Props) => [p.profile, p.segments, p.sweep, p.smooth, p.curveSegments];
  protected build = (p: Props) => latheGeometry({
    profile: p.profile as P2[], segments: n(p.segments), sweep: n(p.sweep), smooth: !!p.smooth, curveSegments: n(p.curveSegments),
  });
}

class Tube extends Part {
  protected shapeOf = (p: Props) => [p.path, p.radius, p.segments, p.radialSegments, p.closed, p.caps];
  protected build = (p: Props) => tubeGeometry({
    path: p.path as Vec3[], radius: n(p.radius), segments: n(p.segments), radialSegments: n(p.radialSegments),
    closed: !!p.closed, caps: p.caps as Caps,
  });
}

class Mesh extends Part {
  protected shapeOf = (p: Props) => [p.vertices, p.faces];
  protected build = (p: Props) => meshGeometry({ vertices: p.vertices as Vec3[], faces: p.faces as number[][] });
}

/**
 * A joint of a skeleton. It draws nothing in a render: the parts skinned to it follow its transform.
 * In the studio it shows as a marker with a line to everything hanging off it, so a rig can be seen
 * and dragged.
 */
class Joint extends Primitive {
  private marker = this.mesh(new THREE.OctahedronGeometry(0.07), this.track(new THREE.MeshBasicMaterial({ color: PALETTE.accentSoft, transparent: true, depthTest: false }), 0.9), this.root, false);
  private links = new THREE.LineSegments(new THREE.BufferGeometry(), this.track(new THREE.LineBasicMaterial({ color: PALETTE.accentSoft, transparent: true, depthTest: false }), 0.5));

  constructor(id: string) {
    super(id);
    this.marker.renderOrder = 10;
    this.links.renderOrder = 10;
    this.links.userData.primId = id;
    this.root.add(this.links);
  }

  update(_: Props, ctx: UpdateContext) {
    this.marker.visible = this.links.visible = ctx.helpers;
    if (!ctx.helpers) return;
    const ends: number[] = [];
    for (const child of this.root.children) {
      if (!child.userData.primId || child.userData.primId === this.id) continue;
      ends.push(0, 0, 0, child.position.x, child.position.y, child.position.z);
    }
    this.links.geometry.setAttribute('position', new THREE.Float32BufferAttribute(ends, 3));
  }

  dispose() {
    this.links.geometry.dispose();
    super.dispose();
  }
}

class Group extends Primitive {
  update() { /* transform only */ }
}

/**
 * A light in the scene graph. Three.js lights are ordinary objects, so parenting, transforms, visibility and
 * animated properties all come for free: a spot on a turning group sweeps, and a `to` on `intensity` is a
 * switch. Its own opacity dims it, so a light can fade in with the thing it belongs to.
 */
class Light extends Primitive {
  private light: THREE.Light | null = null;
  private target = new THREE.Object3D();
  private marker = this.mesh(new THREE.OctahedronGeometry(0.09), this.track(new THREE.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, depthTest: false }), 0.9), this.root, false);
  private kind = '';
  private brightness = 0;

  constructor(id: string) {
    super(id);
    this.marker.renderOrder = 10;
    // Spot and directional lights aim at a target object; putting it one unit down makes -y the aim axis,
    // so the light is pointed by rotating it like any other part.
    this.target.position.set(0, -1, 0);
    this.root.add(this.target);
  }

  private build(kind: string) {
    if (this.light) { this.light.dispose(); this.root.remove(this.light); }
    const light = kind === 'spot' ? new THREE.SpotLight('#ffffff', 1)
      : kind === 'directional' ? new THREE.DirectionalLight('#ffffff', 1)
      : new THREE.PointLight('#ffffff', 1);
    if (light instanceof THREE.SpotLight || light instanceof THREE.DirectionalLight) light.target = this.target;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0005;
    light.shadow.normalBias = 0.02;
    if (light instanceof THREE.DirectionalLight) {
      Object.assign(light.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.5, far: 60 });
    }
    this.root.add(light);
    this.light = light;
    this.kind = kind;
  }

  update(p: Props, ctx: UpdateContext) {
    const kind = s(p.kind) || 'point';
    if (kind !== this.kind) this.build(kind);
    const light = this.light!;
    light.color.set(s(p.color) || '#ffffff');
    this.brightness = Math.max(0, n(p.intensity ?? 12));
    light.intensity = this.brightness * this.currentOpacity;
    // Soft (variance) shadow maps have no point-light variant, so a point light casts none while they are on.
    light.castShadow = p.castShadow === true && !(ctx.softShadows && light instanceof THREE.PointLight);
    if (light instanceof THREE.PointLight || light instanceof THREE.SpotLight) light.distance = Math.max(0, n(p.distance ?? 0));
    if (light instanceof THREE.SpotLight) {
      light.angle = THREE.MathUtils.degToRad(Math.min(89, Math.max(1, n(p.angle ?? 40))));
      light.penumbra = Math.min(1, Math.max(0, n(p.penumbra ?? 0.5)));
    }
    this.marker.visible = ctx.helpers;
  }

  /** Dimming a light means turning it down, not making it see-through. */
  setOpacity(opacity: number) {
    super.setOpacity(opacity);
    if (this.light) this.light.intensity = this.brightness * opacity;
  }

  dispose() {
    this.light?.dispose();
    super.dispose();
  }
}

export const PRIMITIVE_CLASSES: Record<string, new (id: string) => Primitive> = {
  block: Block, locker: Locker, frame: Frame, text: Text, code: CodePanel, arrow: Arrow, bracket: Bracket, pointer: Pointer, node: Node,
  shape: Shape, extrude: Extrude, lathe: Lathe, tube: Tube, mesh: Mesh, bone: Joint, light: Light, group: Group,
};
