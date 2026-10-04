// Surface paint for the art-directed materials: a solid colour or a gradient, worked out per fragment in encoded sRGB
// (as Canvas does), with Skia's 8 × 8 ordered dither when the look asks for it. The same paint feeds solid bodies and
// screen-wide strokes, so a stroke and a face of one colour role agree.
import * as THREE from 'three';
import { hexToRgb } from './color.ts';
import type { Vec3 } from './camera.ts';
import type { Look, Material } from './schema.ts';
import { MAX_GRADIENT_STOPS } from './registry.ts';

export const MAX_STOPS = MAX_GRADIENT_STOPS;

/** A material resolved against the palette: what one draw needs. */
export type Paint =
  | { kind: 'solid'; rgba: [number, number, number, number] }
  | { kind: 'gradient'; stops: { at: number; rgba: [number, number, number, number] }[]; followView: boolean; dither: boolean };

export function paintOf(look: Look, material: Material | string): Paint {
  const m = typeof material === 'string' ? look.materials[material] : material;
  if (m.model === 'solid') return { kind: 'solid', rgba: [...hexToRgb(look.palette[m.color]), 1] };
  if (m.model === 'gradient') {
    return {
      kind: 'gradient',
      stops: m.stops.map(s => ({ at: s[0], rgba: [...hexToRgb(look.palette[s[1]]), s[2] ?? 1] as [number, number, number, number] })),
      followView: m.follow === 'view',
      dither: m.dither === 'ordered-8x8',
    };
  }
  throw new Error(`a face-palette material is painted face by face, not as one paint`);
}

/**
 * GLSL shared by every painted surface. `paint(world)` returns straight-alpha colour. A view-x gradient runs across
 * the object from uCenterPx.x - uHalfPx to + uHalfPx in device pixels, exactly as the Canvas helpers' horizontal
 * createLinearGradient(x - rx, 0, x + rx, 0) does; following the reference camera, it runs along uRefRight instead.
 */
export const PAINT_GLSL = /* glsl */ `
layout(location = 0) out highp vec4 fragColor;
uniform vec2 uResolution;
uniform bool uIsGradient;
uniform vec4 uSolid;
uniform float uStopAt[${MAX_STOPS}];
uniform vec4 uStopColor[${MAX_STOPS}];
uniform int uStops;
uniform bool uFollowView;
uniform bool uDither;
uniform vec2 uCenterPx;
uniform float uHalfPx;
uniform vec3 uCenterWorld;
uniform vec3 uRefRight;
uniform float uHalfWorld;
uniform float uOpacity;

// Skia's ordered dither as Chrome's GPU Canvas applies it: an 8 x 8 matrix indexed by the device pixel, top-left
// origin, offset in (-0.5, 0.5) of one 8-bit step. Fitted against reference gradients (experiments/webgl-looks):
// the row bits come from y itself, not from y ^ x as in Skia's raster pipeline.
vec3 ditherOrdered(vec3 c, float a) {
  uint x = uint(gl_FragCoord.x);
  uint y = uint(uResolution.y - gl_FragCoord.y);
  uint m = (y & 1u) << 5 | (x & 1u) << 4 | (y & 2u) << 2 | (x & 2u) << 1 | (y & 4u) >> 1 | (x & 4u) >> 2;
  float v = float(m) / 64.0 - 63.0 / 128.0;
  return clamp(c + v / 255.0, 0.0, a);
}

// Interpolates premultiplied, as Canvas gradients do; returns straight alpha.
vec4 gradientAt(float t) {
  t = clamp(t, 0.0, 1.0);
  vec4 c = uStopColor[0];
  if (t > uStopAt[0]) {
    c = uStopColor[uStops - 1];
    for (int i = 1; i < ${MAX_STOPS}; i++) {
      if (i >= uStops) break;
      if (t <= uStopAt[i]) {
        float a = uStopAt[i - 1], b = uStopAt[i];
        float p = b > a ? (t - a) / (b - a) : 1.0;
        vec4 c0 = vec4(uStopColor[i - 1].rgb * uStopColor[i - 1].a, uStopColor[i - 1].a);
        vec4 c1 = vec4(uStopColor[i].rgb * uStopColor[i].a, uStopColor[i].a);
        vec4 pm = mix(c0, c1, p);
        c = pm.a > 0.0 ? vec4(pm.rgb / pm.a, pm.a) : vec4(0.0);
        break;
      }
    }
  }
  return c;
}

vec4 paint(vec3 world) {
  vec4 c = uSolid;
  if (uIsGradient) {
    float t = uFollowView
      ? (gl_FragCoord.x - uCenterPx.x) / uHalfPx * 0.5 + 0.5
      : dot(world - uCenterWorld, uRefRight) / uHalfWorld * 0.5 + 0.5;
    c = gradientAt(t);
    if (uDither) c.rgb = ditherOrdered(c.rgb * c.a, c.a) / max(c.a, 1e-6);
  }
  c.a *= uOpacity;
  return c;
}
`;

export function paintUniforms(paint: Paint): Record<string, THREE.IUniform> {
  const at = new Array<number>(MAX_STOPS).fill(1), colors = Array.from({ length: MAX_STOPS }, () => new THREE.Vector4(0, 0, 0, 1));
  if (paint.kind === 'gradient') {
    if (paint.stops.length > MAX_STOPS) throw new Error(`a gradient takes at most ${MAX_STOPS} stops`);
    paint.stops.forEach((s, i) => { at[i] = s.at; colors[i].set(...s.rgba); });
  }
  return {
    uResolution: { value: new THREE.Vector2(1, 1) },
    uIsGradient: { value: paint.kind === 'gradient' },
    uSolid: { value: new THREE.Vector4(...(paint.kind === 'solid' ? paint.rgba : [0, 0, 0, 1])) },
    uStopAt: { value: at },
    uStopColor: { value: colors },
    uStops: { value: paint.kind === 'gradient' ? paint.stops.length : 0 },
    uFollowView: { value: paint.kind === 'gradient' && paint.followView },
    uDither: { value: paint.kind === 'gradient' && paint.dither },
    uCenterPx: { value: new THREE.Vector2() },
    uHalfPx: { value: 1 },
    uCenterWorld: { value: new THREE.Vector3() },
    uRefRight: { value: new THREE.Vector3(1, 0, 0) },
    uHalfWorld: { value: 1 },
    uOpacity: { value: 1 },
  };
}

/** Where a painted object sits this frame: its centre in world and on the device, and its half-extent in each. */
export interface PaintPlacement { centerWorld: Vec3; centerPx: [number, number]; halfWorld: number; halfPx: number; refRight: Vec3; resolution: [number, number]; opacity: number }

export function placePaint(u: Record<string, THREE.IUniform>, p: PaintPlacement) {
  (u.uResolution.value as THREE.Vector2).set(...p.resolution);
  (u.uCenterPx.value as THREE.Vector2).set(...p.centerPx);
  u.uHalfPx.value = p.halfPx;
  (u.uCenterWorld.value as THREE.Vector3).set(...p.centerWorld);
  (u.uRefRight.value as THREE.Vector3).set(...p.refRight);
  u.uHalfWorld.value = p.halfWorld;
  u.uOpacity.value = p.opacity;
}

const SURFACE_VERTEX = /* glsl */ `
out vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const SURFACE_FRAGMENT = /* glsl */ `
in vec3 vWorld;
${PAINT_GLSL}
void main() { fragColor = paint(vWorld); }`;

/** A body's face: depth-tested; opaque ones write depth, translucent ones blend in display space. */
export function surfaceMaterial(paint: Paint, transparent: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: paintUniforms(paint),
    vertexShader: SURFACE_VERTEX,
    fragmentShader: SURFACE_FRAGMENT,
    transparent,
    depthWrite: !transparent,
    blending: transparent ? THREE.NormalBlending : THREE.NoBlending,
    side: THREE.FrontSide,
  });
}
