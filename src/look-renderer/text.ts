// Screen text, rasterised by Canvas with the source's own font strings and copied onto the frame pixel for pixel. The
// doc's first step for type: keep Canvas glyph rasterisation, cache it, repaint only when the text changes.
import * as THREE from 'three';
import type { Graphic, Look } from './schema.ts';

const VERTEX = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAGMENT = /* glsl */ `
layout(location = 0) out highp vec4 fragColor;
uniform sampler2D uText;
uniform float uHeight;
void main() {
  // The canvas is stored top row first; gl_FragCoord counts from the bottom.
  ivec2 q = ivec2(int(gl_FragCoord.x), int(uHeight - gl_FragCoord.y));
  fragColor = texelFetch(uText, q, 0);
}`;

/** The CSS font shorthand a style draws with, as the Canvas helpers build it. */
export const fontOf = (s: Look['textStyles'][string], scale: number) => `${s.fontWeight} ${s.fontSize * scale}px ${s.fontFamily}`;

export class TextLayer {
  readonly canvas = document.createElement('canvas');
  private texture = new THREE.CanvasTexture(this.canvas);
  private material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT,
    uniforms: { uText: { value: this.texture }, uHeight: { value: 1 } },
    transparent: true, depthTest: false, depthWrite: false,
    // The texture holds premultiplied colour, as the canvas does.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  readonly scene = new THREE.Scene();
  private key = '';

  constructor() {
    this.texture.colorSpace = THREE.NoColorSpace;
    this.texture.premultiplyAlpha = true;
    this.texture.flipY = false;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = this.texture.magFilter = THREE.NearestFilter;
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  get empty() { return this.key === '' || this.key.endsWith('|[]'); }

  /** Repaints when the text, its styles or the size change. `scale` is device pixels per logical pixel. */
  update(look: Look, graphics: Graphic[], width: number, height: number, scale: number) {
    const styles = graphics.map(g => {
      const style = look.textStyles[g.style];
      return { ...style, color: look.palette[style.color] };
    });
    const key = `${width}x${height}@${scale}|${JSON.stringify(styles)}|${JSON.stringify(graphics)}`;
    if (key === this.key) return;
    this.key = key;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width; this.canvas.height = height;
      // A canvas texture is sized once on the GPU; a new size needs a new texture.
      this.texture.dispose();
      this.texture = new THREE.CanvasTexture(this.canvas);
      this.texture.colorSpace = THREE.NoColorSpace; this.texture.premultiplyAlpha = true; this.texture.flipY = false;
      this.texture.generateMipmaps = false; this.texture.minFilter = this.texture.magFilter = THREE.NearestFilter;
      this.material.uniforms.uText.value = this.texture;
    }
    const c = this.canvas.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, width, height);
    c.setTransform(scale, 0, 0, scale, 0, 0);
    for (const g of graphics) {
      const s = look.textStyles[g.style];
      c.font = fontOf(s, 1);
      c.fillStyle = look.palette[s.color];
      c.textAlign = s.align;
      c.textBaseline = s.baseline;
      c.letterSpacing = `${s.letterSpacing}px`;
      c.fillText(g.text, g.position[0], g.position[1]);
    }
    this.material.uniforms.uHeight.value = height;
    this.texture.needsUpdate = true;
  }

  dispose() { this.texture.dispose(); this.material.dispose(); }
}
