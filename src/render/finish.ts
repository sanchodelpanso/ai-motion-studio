// The finish: effects applied to the rendered frame, the part of a look that geometry and lights cannot give.
// Ambient occlusion darkens where surfaces meet, depth of field keeps only the focus sharp, and a vignette and
// film grain soften the frame. A scene that asks for none of them never builds this chain.
import * as THREE from 'three';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export interface FinishSettings {
  /** Ambient occlusion, 0-1. */
  ao: number;
  /** Depth of field, 0-1. */
  aperture: number;
  /** How far in front of the camera the focus is, in world units along its view. */
  focusDistance: number;
  vignette: number;
  grain: number;
  /** Scene time, so the grain moves from frame to frame but a render at one time always looks the same. */
  time: number;
}

export const finishActive = (s: FinishSettings) => s.ao > 0 || s.aperture > 0 || s.vignette > 0 || s.grain > 0;

/** Vignette and grain, in display space after tone mapping, as a photograph gets them. */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, vignette: { value: 0 }, grain: { value: 0 }, time: { value: 0 }, resolution: { value: new THREE.Vector2(1, 1) } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float vignette, grain, time;
    uniform vec2 resolution;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5;
      d.x *= resolution.x / resolution.y;
      color.rgb *= 1.0 - vignette * 0.8 * smoothstep(0.3, 1.05, length(d) * 1.2);
      // Grain is strongest in the midtones, as on film, and lands on whole pixels whatever the size.
      float n = hash(floor(vUv * resolution) + fract(time * 7.13) * 97.0) - 0.5;
      float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
      color.rgb += n * grain * 0.14 * (0.35 + 0.65 * (1.0 - abs(luma * 2.0 - 1.0)));
      gl_FragColor = color;
    }`,
};

/**
 * Depth of field in one pass, replacing the stock bokeh shader, whose few fixed taps show as ghosted rings
 * at the blur a shallow shot needs. Each pixel gathers a jittered spiral as wide as its own blur. Samples
 * only count where their own blur reaches this pixel, so a sharp object in front never smears over the soft
 * background, and background samples are held back from nearer pixels, so the background never bleeds
 * onto what is in front of it. The uniforms are the stock pass's, so it keeps rendering the depth.
 */
const DOF_FRAGMENT = /* glsl */ `
  #include <common>
  #include <packing>
  #define SAMPLES 64
  varying vec2 vUv;
  uniform sampler2D tColor, tDepth;
  uniform float focus;     // focus distance, world units along the view
  uniform float aperture;  // blur radius at infinity, as a share of the frame height
  uniform float maxblur;   // largest blur radius, as a share of the frame height
  uniform float nearClip, farClip, aspect;
  float distanceAt(vec2 uv) { return -perspectiveDepthToViewZ(unpackRGBAToDepth(texture2D(tDepth, uv)), nearClip, farClip); }
  // A thin lens: blur grows with the distance from the focus, relative to the distance itself.
  float blurAt(float z) { return min(maxblur, aperture * abs(z - focus) / max(z, 1e-3)); }
  void main() {
    vec4 center = texture2D(tColor, vUv);
    float z = distanceAt(vUv), c = blurAt(z);
    if (c < 0.0007) { gl_FragColor = center; return; }
    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
    float band = max(0.0015, c * 0.12);
    vec4 sum = center;
    float total = 1.0;
    for (int i = 0; i < SAMPLES; i++) {
      float f = float(i), r = sqrt((f + 0.5) / float(SAMPLES)) * c, a = f * 2.39996323 + turn;
      vec2 uv = vUv + vec2(cos(a) / aspect, sin(a)) * r;
      float sz = distanceAt(uv), sc = blurAt(sz);
      if (sz > z) sc = min(sc, c * 2.0);
      float w = smoothstep(r - band, r + band, sc);
      sum += texture2D(tColor, uv) * w;
      total += w;
    }
    gl_FragColor = sum / total;
  }`;

export class Finish {
  private composer: EffectComposer;
  private render: RenderPass;
  private ao: GTAOPass;
  private bokeh: BokehPass;
  private grade: ShaderPass;

  constructor(private renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    // Rendering into a target loses the canvas's antialiasing, so the target multisamples itself.
    const target = new THREE.WebGLRenderTarget(Math.max(1, size.x), Math.max(1, size.y), { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(renderer, target);
    this.render = new RenderPass(scene, camera);
    this.ao = new GTAOPass(scene, camera, size.x, size.y);
    // A block is one unit: occlusion reaches about half a block, so tiles darken where they meet, not across.
    this.ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 16 });
    this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 });
    this.bokeh = new BokehPass(scene, camera, { focus: 10, aperture: 0, maxblur: 0.01 });
    this.bokeh.materialBokeh.fragmentShader = DOF_FRAGMENT;
    this.bokeh.materialBokeh.needsUpdate = true;
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.render);
    this.composer.addPass(this.ao);
    this.composer.addPass(this.bokeh);
    this.composer.addPass(new OutputPass());
    this.composer.addPass(this.grade);
  }

  setSize(width: number, height: number, pixelRatio: number) {
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    (this.grade.uniforms.resolution.value as THREE.Vector2).set(width * pixelRatio, height * pixelRatio);
  }

  draw(camera: THREE.PerspectiveCamera, s: FinishSettings) {
    this.render.camera = camera;
    this.ao.camera = camera;
    this.bokeh.camera = camera;
    this.ao.enabled = s.ao > 0;
    this.ao.blendIntensity = s.ao;
    this.bokeh.enabled = s.aperture > 0;
    if (this.bokeh.enabled) {
      // Blur depends on distances relative to the focus, so a shot looks the same at any scale: at aperture 1
      // the far background blurs by 12% of the frame height and something twice as far as the focus by half that.
      const u = this.bokeh.uniforms as Record<string, THREE.IUniform>;
      u.focus.value = Math.max(0.05, s.focusDistance);
      u.aspect.value = camera.aspect;
      u.aperture.value = 0.12 * s.aperture;
      u.maxblur.value = 0.08;
    }
    this.grade.enabled = s.vignette > 0 || s.grain > 0;
    Object.assign(this.grade.uniforms.vignette, { value: s.vignette });
    Object.assign(this.grade.uniforms.grain, { value: s.grain });
    Object.assign(this.grade.uniforms.time, { value: s.time });
    this.renderer.autoClear = true;
    this.composer.render();
  }

  dispose() {
    this.ao.dispose();
    this.bokeh.dispose();
    this.composer.dispose();
  }
}
