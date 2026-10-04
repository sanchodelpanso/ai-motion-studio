// Circle strokes a fixed width across the screen, as Canvas strokes an ellipse: the circle is projected and offset
// sideways on the screen by half the width, so the band keeps its width at any angle. Its depth is not the depth of
// the widened quad but of the surface the stroke lies on (its own plane, or the wall of its cylinder), found by casting
// the fragment's view ray at that surface. That keeps a rim stroke on its cap and lets the next drum up hide it.
import * as THREE from 'three';
import { PAINT_GLSL, paintUniforms, type Paint } from './materials.ts';

/** Segments a full circle is drawn with; a half circle gets half. Far finer than a pixel at the frame's sizes. */
export const CIRCLE_SEGMENTS = 512;

const STROKE_VERTEX = /* glsl */ `
in float aU;
in float aSide;
uniform vec3 uCircle;
uniform float uRadius;
uniform float uStart;
uniform float uSpan;
uniform float uStep;
uniform bool uClosed;
uniform float uHalfWidthPx;
uniform vec2 uViewport;
out vec3 vPath;

vec3 circlePoint(float a) { return uCircle + uRadius * vec3(cos(a), 0.0, sin(a)); }
vec2 toPx(vec3 p) { vec4 c = projectionMatrix * viewMatrix * vec4(p, 1.0); return (c.xy / c.w * 0.5 + 0.5) * uViewport; }

void main() {
  float a = uStart + aU * uSpan;
  vec3 p = circlePoint(a);
  // Butt ends: an open arc's end vertices take their tangent from one side only.
  float back = (!uClosed && aU <= 0.0) ? 0.0 : uStep;
  float ahead = (!uClosed && aU >= 1.0) ? 0.0 : uStep;
  float dir = sign(uSpan);
  vec2 t = toPx(circlePoint(a + dir * ahead)) - toPx(circlePoint(a - dir * back));
  vec2 n = length(t) > 0.0 ? normalize(vec2(-t.y, t.x)) : vec2(0.0);
  vec4 c = projectionMatrix * viewMatrix * vec4(p, 1.0);
  c.xy += n * uHalfWidthPx * aSide / uViewport * 2.0 * c.w;
  vPath = p;
  gl_Position = c;
}`;

const STROKE_FRAGMENT = /* glsl */ `
in vec3 vPath;
uniform vec3 uCircle;
uniform float uRadius;
uniform int uSurface;
uniform mat4 uViewProj;
uniform mat4 uInvViewProj;
uniform float uDepthEpsilon;
${PAINT_GLSL}

void main() {
  vec2 ndc = gl_FragCoord.xy / uResolution * 2.0 - 1.0;
  vec4 n4 = uInvViewProj * vec4(ndc, -1.0, 1.0), f4 = uInvViewProj * vec4(ndc, 1.0, 1.0);
  vec3 ro = n4.xyz / n4.w, rd = normalize(f4.xyz / f4.w - ro);
  vec3 hit = vPath;
  if (uSurface == 0) {
    if (abs(rd.y) > 1e-6) hit = ro + rd * ((uCircle.y - ro.y) / rd.y);
  } else {
    vec2 o = ro.xz - uCircle.xz, d = rd.xz;
    float A = dot(d, d), B = 2.0 * dot(o, d), C = dot(o, o) - uRadius * uRadius, D = B * B - 4.0 * A * C;
    // Outside the wall's silhouette (the stroke's half-width past its edge) the path point stands in.
    if (A > 1e-9 && D >= 0.0) hit = ro + rd * ((-B - sqrt(D)) / (2.0 * A));
  }
  vec4 clip = uViewProj * vec4(hit, 1.0);
  // One depth serves all the pixel's MSAA samples, while the surface under them slopes: pull it forward by the
  // depth's change across a pixel too, or the samples on the far side of the slope fail and the stroke turns pale.
  float depth = clip.z / clip.w * 0.5 + 0.5;
  gl_FragDepth = clamp(depth - uDepthEpsilon - fwidth(depth), 0.0, 1.0);
  fragColor = paint(hit);
}`;

/** A ribbon of (CIRCLE_SEGMENTS or half) + 1 vertex pairs; the shader places them, so one geometry serves any view. */
export function strokeGeometry(segments: number): THREE.BufferGeometry {
  const u: number[] = [], side: number[] = [], index: number[] = [];
  for (let i = 0; i <= segments; i++) {
    u.push(i / segments, i / segments); side.push(-1, 1);
    if (i < segments) { const k = i * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  // Three needs a position attribute to draw; the vertex shader ignores it.
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Array(u.length * 3).fill(0), 3));
  g.setAttribute('aU', new THREE.Float32BufferAttribute(u, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setIndex(index);
  return g;
}

export function strokeMaterial(paint: Paint, surface: 'plane' | 'cylinder'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: {
      ...paintUniforms(paint),
      uCircle: { value: new THREE.Vector3() },
      uRadius: { value: 1 },
      uStart: { value: 0 },
      uSpan: { value: Math.PI * 2 },
      uStep: { value: 0 },
      uClosed: { value: true },
      uHalfWidthPx: { value: 1 },
      uViewport: { value: new THREE.Vector2(1, 1) },
      uSurface: { value: surface === 'plane' ? 0 : 1 },
      uViewProj: { value: new THREE.Matrix4() },
      uInvViewProj: { value: new THREE.Matrix4() },
      uDepthEpsilon: { value: 0 },
    },
    vertexShader: STROKE_VERTEX,
    fragmentShader: STROKE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    depthFunc: THREE.LessEqualDepth,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });
}
