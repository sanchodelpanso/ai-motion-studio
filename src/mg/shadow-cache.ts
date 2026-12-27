// Shadow maps drawn only when what they show has changed. Three.js draws every shadow map again in every render() call:
// a frame of a look with ambient occlusion drew its 4096² map twice (the occlusion's normals pass is a render() of its
// own, which takes no light), and a still camera over a still world drew the same map again each frame. Measured
// 2026-12-01 on the porcelain look: 5.4 of a frame's 9.3 ms, whatever the picture's size, so a 234 px timeline picture
// cost as much as the player's frame.
//
// Each map drawn is kept with what went into it: every caster's transform, geometry, instances and cut-out material, and
// the light with its shadow camera. The same again: the map is kept. What cannot be read that way (skinning, morphs, a
// depth shader with uniforms of its own) is drawn every time, as before.
import * as THREE from 'three';

type Lit = THREE.Light & { shadow: THREE.LightShadow & { camera: THREE.Camera & Record<string, unknown> }; target?: THREE.Object3D; distance?: number; angle?: number };
type ShadowMap = THREE.WebGLShadowMap & { render(lights: THREE.Light[], scene: THREE.Scene, camera: THREE.Camera): void };
const NO_HOOK = THREE.Object3D.prototype.onBeforeShadow;
/** A depth material that can draw a different shape from one frame to the next, with nothing else changed. */
const moves = (m: THREE.Material) => {
  const s = m as THREE.ShaderMaterial;
  return (!!s.isShaderMaterial && Object.keys(s.uniforms ?? {}).length > 0) || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || m.onBeforeRender !== THREE.Material.prototype.onBeforeRender;
};

const idOf = (m: THREE.Material) => (m as unknown as { id: number }).id;
/** Attributes told apart: a part that swaps one for a new one starts its version at 0 again. */
const attributes = new WeakMap<object, number>();
let attributeIds = 0;
type Attribute = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

/** The numbers a drawing of the maps depends on, compared with the last drawing's as they are written. */
class Signature {
  private was = new Float64Array(4096);
  private length = 0;
  private i = 0;
  same = true;
  begin() { this.i = 0; this.same = true; }
  add(v: number) {
    const i = this.i++;
    if (i >= this.was.length) { const more = new Float64Array(this.was.length * 2); more.set(this.was); this.was = more; }
    if (this.was[i] !== v) { this.was[i] = v; this.same = false; }
  }
  attribute(a: Attribute | null | undefined) {
    if (!a) { this.add(-1); return; }
    const data = (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data : a as THREE.BufferAttribute;
    let id = attributes.get(data);
    if (id === undefined) attributes.set(data, id = ++attributeIds);
    this.add(id); this.add(data.version);
  }
  matrix(m: THREE.Matrix4) { const e = m.elements; for (let k = 0; k < 16; k++) this.add(e[k]); }
  /** Whether what was written is what was written before (its length too). */
  end() { if (this.i !== this.length) { this.length = this.i; this.same = false; } return this.same; }
}

/** Off: every map is drawn in every render() call, as three.js does (to compare a picture with and without). */
export const SHADOWS = { cache: true };

/** The renderer's shadow maps drawn only when they would come out different. */
export function cacheShadows(renderer: THREE.WebGLRenderer) {
  const sm = renderer.shadowMap as ShadowMap, draw = sm.render.bind(sm), sig = new Signature();

  /** Everything the maps show, written into the signature; false when something in it cannot be. */
  const read = (lights: THREE.Light[], scene: THREE.Scene, camera: THREE.Camera): boolean => {
    const vsm = sm.type === THREE.VSMShadowMap;
    let plain = !renderer.localClippingEnabled;
    sig.add(sm.type); sig.add(camera.layers.mask);
    for (const light of lights as Lit[]) {
      const sh = light.shadow, c = sh?.camera;
      if (!sh || !c || !sh.map || sh.needsUpdate || (sh.map.width !== sh.mapSize.x * sh.getFrameExtents().x && !(light as unknown as THREE.PointLight).isPointLight)) { plain = false; continue; }
      sig.add(light.id); sig.matrix(light.matrixWorld);
      if (light.target) sig.matrix(light.target.matrixWorld);
      for (const k of ['left', 'right', 'top', 'bottom', 'near', 'far', 'zoom', 'fov', 'aspect']) sig.add(typeof c[k] === 'number' ? c[k] as number : 0);
      sig.add(light.distance ?? 0); sig.add(light.angle ?? 0);
      sig.add(sh.mapSize.x); sig.add(sh.mapSize.y); sig.add(sh.radius); sig.add(sh.blurSamples);
      // (one whose maps follow the viewer's camera, a cascade, is drawn every time)
      if (sh.getViewportCount() > 1) plain = false;
    }
    const walk = (o: THREE.Object3D) => {
      if (!o.visible) return;
      const m = o as THREE.Mesh;
      if ((m.isMesh || (o as THREE.Line).isLine || (o as THREE.Points).isPoints) && (o.castShadow || (vsm && o.receiveShadow)) && o.layers.test(camera.layers)) {
        const g = m.geometry, im = o as THREE.InstancedMesh, mats = Array.isArray(m.material) ? m.material : [m.material];
        sig.add(o.id); sig.matrix(o.matrixWorld);
        sig.add(g.id); sig.attribute(g.attributes.position); sig.attribute(g.index); sig.add(g.drawRange.start); sig.add(g.drawRange.count); sig.add(o.castShadow ? 1 : 0);
        if (im.isInstancedMesh) { sig.attribute(im.instanceMatrix); sig.add(im.count); }
        if ((g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry) sig.add((g as THREE.InstancedBufferGeometry).instanceCount);
        for (const mat of mats) {
          if (!mat) continue;
          const s = mat as THREE.MeshStandardMaterial;
          sig.add(idOf(mat)); sig.add(mat.version); sig.add(mat.visible ? 1 : 0); sig.add(mat.side); sig.add(mat.shadowSide ?? -1); sig.add(mat.alphaTest);
          if (mat.alphaTest > 0 || mat.alphaToCoverage) { sig.add(s.map?.id ?? -1); sig.add(s.map?.version ?? -1); sig.add(s.alphaMap?.id ?? -1); sig.add(s.alphaMap?.version ?? -1); }
          if (s.displacementMap && s.displacementScale !== 0) { sig.add(s.displacementMap.id); sig.add(s.displacementMap.version); sig.add(s.displacementScale); sig.add(s.displacementBias); }
        }
        const depth = o.customDepthMaterial ?? o.customDistanceMaterial;
        if (depth) { sig.add(idOf(depth)); sig.add(depth.version); if (moves(depth)) plain = false; }
        if ((o as THREE.SkinnedMesh).isSkinnedMesh || (o as THREE.BatchedMesh).isBatchedMesh || m.morphTargetInfluences?.length || o.onBeforeShadow !== NO_HOOK) plain = false;
      }
      for (const k of o.children) walk(k);
    };
    walk(scene);
    return plain;
  };

  sm.render = (lights, scene, camera) => {
    if (!SHADOWS.cache || !sm.enabled || (!sm.autoUpdate && !sm.needsUpdate) || !lights.length) { draw(lights, scene, camera); return; }
    // asked for outright: drawn, and what is kept counts as not known
    const asked = sm.needsUpdate;
    // a pass of normals, depth or a mask takes no light, and shows only some of the world: the maps stay as they are
    if (!asked && scene.overrideMaterial) return;
    sig.begin();
    const plain = read(lights, scene, camera), same = sig.end();
    if (plain && same && !asked) return;
    draw(lights, scene, camera);
  };
}
