// The 3D path of the motion graph (docs/motion-graph-plan.md, MG-19): a 3D sequence's frame drawn by Three.js. Each
// node's component builds its object once from its params (build), and sets it from its channels every frame (update),
// so a node stays pure and every timed motion a channel, as in 2D. The 3D look gives the palette, the materials, the
// sun and sky, and helpers its components build with (setup, and whatever its code defines). Deterministic: no
// randomness but the look's seeded one, so a frame is the same whenever it is drawn.
import * as THREE from 'three';
import type { ComponentCode, FrameState, LayerState, Value } from './types.ts';

/** A 3D component's code: build its object from its params; update it from its channels (and the ambient clock x.t). */
export interface Component3D {
  build(p: Record<string, Value>, x: { t: number }): THREE.Object3D;
  update?(obj: THREE.Object3D, p: Record<string, Value>, ch: Record<string, number>, x: { t: number }): void;
}
export interface Compiled3D {
  components: Record<string, Component3D>;
  /** The look's world: sky, fog, lights, the ground, the renderer's tone (its setup). */
  setup?(scene: THREE.Scene, renderer: THREE.WebGLRenderer): void;
}

/** A 3D look's style, then each component in a scope of its own, as one function of THREE that returns them. */
export function look3dSource(style: string, codes: ComponentCode[]): string {
  const one = (k: ComponentCode) => `__components[${JSON.stringify(k.type)}] = (function () {\n${k.code}\n;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };\n})();\n`
    + `if (!__components[${JSON.stringify(k.type)}].build) throw new Error(${JSON.stringify(`3D component "${k.type}" defines no function build(p, x).`)});\n`;
  return `"use strict";\n${style}\n;const __components = { group: { build: function () { return new THREE.Group(); }, update: null } };\n${codes.filter(k => k.type !== 'group').map(one).join('')}`
    + `return { components: __components, setup: typeof setup === 'function' ? setup : null };`;
}
export const compile3D = (source: string) => new Function('THREE', source)(THREE) as Compiled3D;

interface Built { obj: THREE.Object3D; key: string; alpha: number }

export class Renderer3D {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(35, 16 / 9, 1, 6000);
  private built = new Map<string, Built>();

  constructor(readonly canvas: HTMLCanvasElement, private compiled: Compiled3D) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setSize(canvas.width, canvas.height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    compiled.setup?.(this.scene, this.renderer);
  }

  /** The frame at its moment: every node built (once) and set, the camera where the sequence has it, drawn. */
  frame(frame: FrameState) {
    const seen = new Set<string>(), x = { t: frame.t };
    const place = (l: LayerState, parent: THREE.Object3D) => {
      seen.add(l.id);
      const c = this.compiled.components[l.type];
      if (!c) return;
      const key = `${l.type}|${JSON.stringify(l.params)}`;
      let b = this.built.get(l.id);
      if (!b || b.key !== key) {
        if (b) { b.obj.removeFromParent(); dispose(b.obj); }
        const obj = c.build(l.params, x);
        // every mesh casts and takes shadows, unless its component says not (a flat decal on the ground)
        obj.traverse(o => { if ((o as THREE.Mesh).isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } else if ((o as THREE.Mesh).isMesh) o.receiveShadow = true; });
        b = { obj, key, alpha: 1 };
        this.built.set(l.id, b);
      }
      if (b.obj.parent !== parent) parent.add(b.obj);
      const o = b.obj, at = l.at;
      o.position.set(at.x, at.y, at.z);
      o.rotation.set(at.rx, at.rot, at.rz);
      o.scale.setScalar(at.sc);
      o.visible = at.a > 0;
      if (at.a !== b.alpha) { fade(o, at.a); b.alpha = at.a; }
      c.update?.(o, l.params, l.ch, x);
      for (const k of l.children) place(k, o);
    };
    for (const l of frame.layers) place(l, this.scene);
    for (const [id, b] of this.built) if (!seen.has(id)) { b.obj.removeFromParent(); dispose(b.obj); this.built.delete(id); }
    const v = frame.view3d ?? [0, 60, 80, 0, 0, 0, 35];
    this.camera.position.set(v[0], v[1], v[2]);
    this.camera.fov = v[6]; this.camera.aspect = this.canvas.width / this.canvas.height; this.camera.updateProjectionMatrix();
    this.camera.lookAt(v[3], v[4], v[5]);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    for (const b of this.built.values()) dispose(b.obj);
    this.built.clear();
    this.renderer.dispose();
  }
}

/** A node's opacity, on every material under it (a material shared between nodes is cloned first, so only it fades). */
function fade(o: THREE.Object3D, a: number) {
  o.traverse(m => {
    const mesh = m as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map(mat => {
      const own = mat.userData.owner === mesh.uuid ? mat : Object.assign(mat.clone(), { userData: { owner: mesh.uuid, base: mat.opacity } });
      own.transparent = a < 1 || own.userData.base < 1; own.opacity = (own.userData.base ?? 1) * a;
      return own;
    });
    mesh.material = Array.isArray(mesh.material) ? mats : mats[0];
  });
}
function dispose(o: THREE.Object3D) {
  o.traverse(m => {
    const mesh = m as THREE.Mesh;
    if (mesh.isMesh) { if (!mesh.geometry?.userData.shared) mesh.geometry?.dispose(); if (mesh.material && !Array.isArray(mesh.material) && mesh.material.userData.owner) mesh.material.dispose(); }
  });
}
