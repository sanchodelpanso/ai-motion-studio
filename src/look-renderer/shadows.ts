// The library's soft swept shadow (castShadow in the white/blue style): a caster's footprint on its base plane, swept
// along a world vector, filled as one convex hull and blurred. The hull is world geometry (it turns with the camera);
// the blur is in output pixels, as Canvas's filter: blur() is, whatever the zoom. Each shadow is drawn into a small
// target around its projected hull: supersampled coverage, then a separable Gaussian, then laid on the base plane as
// a decal that the depth buffer can hide, so a body in front still covers it and a body behind does not. The decals
// are handed back to the renderer, which composites them among the strokes in authoring order.
import * as THREE from 'three';
import type { RGB } from './color.ts';
import { MAX_SHADOW_BLUR_RADIUS, MAX_SHADOW_HULL_POINTS } from './registry.ts';

/** Most hull points a shadow carries (a footprint of up to 32 points, swept). */
export const MAX_HULL = MAX_SHADOW_HULL_POINTS;

/** Andrew's monotone chain, as the style's _hull: points in order around the hull. */
export function convexHull(points: [number, number][]): [number, number][] {
  const pts = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [], up: [number, number][] = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop();
  return lo.concat(up);
}

const QUAD_VERTEX = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Coverage of the hull at each target pixel, from 4 x 4 samples. The hull is in device pixels, origin bottom-left. */
const COVERAGE_FRAGMENT = /* glsl */ `
layout(location = 0) out highp vec4 fragColor;
uniform vec2 uHull[${MAX_HULL}];
uniform int uCount;
uniform vec2 uOrigin;
float inside(vec2 p) {
  float s = 0.0;
  for (int i = 0; i < ${MAX_HULL}; i++) {
    if (i >= uCount) break;
    vec2 a = uHull[i], b = uHull[(i + 1) % uCount];
    float c = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    if (s == 0.0) s = sign(c); else if (c * s < 0.0) return 0.0;
  }
  return 1.0;
}
void main() {
  vec2 base = uOrigin + floor(gl_FragCoord.xy);
  float cov = 0.0;
  for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) cov += inside(base + (vec2(i, j) + 0.5) / 4.0);
  fragColor = vec4(cov / 16.0, 0.0, 0.0, 1.0);
}`;

/** One direction of a separable Gaussian, sigma in pixels, out to 3 sigma; outside the target counts as empty. */
const BLUR_FRAGMENT = /* glsl */ `
layout(location = 0) out highp vec4 fragColor;
uniform sampler2D uSource;
uniform vec2 uDirection;
uniform float uSigma;
void main() {
  ivec2 size = textureSize(uSource, 0);
  ivec2 p = ivec2(gl_FragCoord.xy);
  int radius = int(ceil(uSigma * 3.0));
  float sum = 0.0, weight = 0.0;
  for (int i = -${MAX_SHADOW_BLUR_RADIUS}; i <= ${MAX_SHADOW_BLUR_RADIUS}; i++) {
    if (i < -radius || i > radius) continue;
    float w = exp(-float(i * i) / (2.0 * uSigma * uSigma));
    ivec2 q = p + ivec2(uDirection) * i;
    float v = (q.x < 0 || q.y < 0 || q.x >= size.x || q.y >= size.y) ? 0.0 : texelFetch(uSource, q, 0).r;
    sum += v * w; weight += w;
  }
  fragColor = vec4(uSigma > 0.0 ? sum / weight : texelFetch(uSource, p, 0).r, 0.0, 0.0, 1.0);
}`;

/** The decal on the base plane: the blurred coverage at this device pixel, in the shadow's colour and opacity. */
const DECAL_VERTEX = /* glsl */ `
uniform vec3 uToward;
void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position + uToward, 1.0); }`;
const DECAL_FRAGMENT = /* glsl */ `
layout(location = 0) out highp vec4 fragColor;
uniform sampler2D uCoverage;
uniform vec2 uOrigin;
uniform vec3 uColor;
uniform float uOpacity;
void main() {
  ivec2 size = textureSize(uCoverage, 0);
  ivec2 q = ivec2(floor(gl_FragCoord.xy - uOrigin));
  float cov = (q.x < 0 || q.y < 0 || q.x >= size.x || q.y >= size.y) ? 0.0 : texelFetch(uCoverage, q, 0).r;
  // Canvas renders the filtered shape into an 8-bit premultiplied layer, the paint's alpha already in it, and then
  // composites that layer: quantise the same way, then blend premultiplied.
  float a = uOpacity * cov;
  fragColor = vec4(floor(uColor * a * 255.0 + 0.5), floor(a * 255.0 + 0.5)) / 255.0;
}`;

export interface ShadowDraw {
  /** Hull in device pixels, origin top-left. */
  hull: [number, number][];
  /** World corners of the decal on the base plane, covering the blurred region; null when the plane is edge-on. */
  decal: [number, number, number][] | null;
  /** Device-pixel rectangle of the blurred region, origin top-left. */
  region: { x: number; y: number; w: number; h: number };
  sigma: number;
  color: RGB;
  opacity: number;
  /** Where the caster stands in authoring order: the decal composites at that point among the strokes. */
  order: number;
}

export class ShadowPass {
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private quadScene = new THREE.Scene();
  private quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private coverage = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD_VERTEX, fragmentShader: COVERAGE_FRAGMENT,
    uniforms: { uHull: { value: Array.from({ length: MAX_HULL }, () => new THREE.Vector2()) }, uCount: { value: 0 }, uOrigin: { value: new THREE.Vector2() } } });
  private blur = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD_VERTEX, fragmentShader: BLUR_FRAGMENT,
    uniforms: { uSource: { value: null }, uDirection: { value: new THREE.Vector2() }, uSigma: { value: 0 } } });
  private targets: THREE.WebGLRenderTarget[] = [];
  private decals: THREE.Mesh[] = [];

  constructor() {
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  private target(i: number, w: number, h: number) {
    let t = this.targets[i];
    if (!t) {
      t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      this.targets[i] = t;
    }
    if (t.width !== w || t.height !== h) t.setSize(w, h);
    return t;
  }

  private decal(i: number) {
    let m = this.decals[i];
    if (!m) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3));
      geometry.setIndex([0, 1, 2, 0, 2, 3]);
      m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, vertexShader: DECAL_VERTEX, fragmentShader: DECAL_FRAGMENT,
        uniforms: { uCoverage: { value: null }, uOrigin: { value: new THREE.Vector2() }, uColor: { value: new THREE.Vector3() }, uOpacity: { value: 1 }, uToward: { value: new THREE.Vector3() } },
        transparent: true, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, side: THREE.DoubleSide,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      }));
      m.frustumCulled = false;
      this.decals[i] = m;
    }
    return m;
  }

  /**
   * Blurs each shadow into its own target and returns its decal, ready to draw with renderOrder = its caster's order.
   * `toward` lifts a decal off its plane toward the camera, so it wins over the cap it lies on without z-fighting.
   */
  prepare(renderer: THREE.WebGLRenderer, shadows: ShadowDraw[], viewport: { width: number; height: number }, toward: [number, number, number]): THREE.Mesh[] {
    const previous = renderer.getRenderTarget();
    const out: THREE.Mesh[] = [];
    shadows.forEach((s, i) => {
      if (!s.decal || s.hull.length < 3 || s.region.w <= 0 || s.region.h <= 0) return;
      const { x, y, w, h } = s.region;
      // Targets are bottom-up, as gl_FragCoord is: target row 0 is device row viewport.height - (y + h).
      const originGl = new THREE.Vector2(x, viewport.height - (y + h));
      const a = this.target(i * 2, w, h), b = this.target(i * 2 + 1, w, h);
      const hull = this.coverage.uniforms.uHull.value as THREE.Vector2[];
      if (s.hull.length > MAX_HULL) throw new Error(`a shadow hull takes at most ${MAX_HULL} points`);
      s.hull.forEach((p, k) => hull[k].set(p[0], viewport.height - p[1]));
      this.coverage.uniforms.uCount.value = s.hull.length;
      (this.coverage.uniforms.uOrigin.value as THREE.Vector2).copy(originGl);
      this.draw(renderer, this.coverage, a);
      this.blur.uniforms.uSigma.value = s.sigma;
      this.blur.uniforms.uSource.value = a.texture; (this.blur.uniforms.uDirection.value as THREE.Vector2).set(1, 0);
      this.draw(renderer, this.blur, b);
      this.blur.uniforms.uSource.value = b.texture; (this.blur.uniforms.uDirection.value as THREE.Vector2).set(0, 1);
      this.draw(renderer, this.blur, a);

      const m = this.decal(i), mat = m.material as THREE.ShaderMaterial;
      const pos = m.geometry.getAttribute('position') as THREE.BufferAttribute;
      s.decal.forEach((p, k) => pos.setXYZ(k, p[0], p[1], p[2]));
      pos.needsUpdate = true;
      mat.uniforms.uCoverage.value = a.texture;
      (mat.uniforms.uOrigin.value as THREE.Vector2).copy(originGl);
      (mat.uniforms.uColor.value as THREE.Vector3).set(...s.color);
      mat.uniforms.uOpacity.value = s.opacity;
      (mat.uniforms.uToward.value as THREE.Vector3).set(...toward);
      m.renderOrder = s.order;
      out.push(m);
    });
    renderer.setRenderTarget(previous);
    return out;
  }

  private draw(renderer: THREE.WebGLRenderer, material: THREE.Material, target: THREE.WebGLRenderTarget) {
    this.quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(this.quadScene, this.quadCamera);
  }

  dispose() {
    this.targets.forEach(t => t.dispose());
    this.decals.forEach(m => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); });
    this.coverage.dispose(); this.blur.dispose(); this.quad.geometry.dispose();
  }
}
