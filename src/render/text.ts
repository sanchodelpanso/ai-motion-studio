import * as THREE from 'three';

export const FONT_FAMILY = {
  sans: '"DM Sans Variable", "DM Sans", system-ui, sans-serif',
  mono: '"DM Mono", ui-monospace, Menlo, monospace',
  condensed: '"Roboto Condensed", "DM Sans Variable", sans-serif',
} as const;
export type FontName = keyof typeof FONT_FAMILY;

/** Canvas text must not be drawn with a fallback font, or frames differ between runs. */
export async function loadFonts() {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all([
    document.fonts.load(`400 64px "DM Sans Variable"`),
    document.fonts.load(`700 64px "DM Sans Variable"`),
    document.fonts.load(`400 64px "DM Mono"`),
    document.fonts.load(`500 64px "DM Mono"`),
    document.fonts.load(`700 64px "Roboto Condensed"`),
  ]).catch(() => undefined);
}

const PX = 160;
const LINE = 1.18;

export interface TextStyle {
  text: string;
  color: string;
  font?: FontName;
  weight?: number;
  background?: string;
  /** Wrap lines wider than this many ems. */
  wrap?: number;
}

export interface DrawnText { canvas: HTMLCanvasElement; width: number; height: number }

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxPx?: number) {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    if (!maxPx) { out.push(para); continue; }
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxPx) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}

/** Draws text at PX pixels per em. Width/height are in ems. */
export function drawText(style: TextStyle, maxPx = PX): DrawnText {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const fontAt = (size: number) => `${style.weight ?? 700} ${size}px ${FONT_FAMILY[style.font ?? 'sans']}`;
  // Measure at a reference size, then pick the largest size that fits a GPU-friendly canvas.
  ctx.font = fontAt(100);
  const probe = wrapLines(ctx, style.text || ' ', style.wrap ? style.wrap * 100 : undefined);
  const probeWidest = Math.max(1, ...probe.map(l => ctx.measureText(l).width)) / 100 + 1.2;
  const px = Math.max(8, Math.min(maxPx, Math.floor(4000 / probeWidest), Math.floor(4000 / (probe.length * LINE + 1.2))));
  const font = fontAt(px);
  ctx.font = font;
  const lines = wrapLines(ctx, style.text || ' ', style.wrap ? style.wrap * px : undefined);
  const pad = style.background ? px * 0.55 : px * 0.08;
  const widest = Math.max(1, ...lines.map(l => ctx.measureText(l).width));
  canvas.width = Math.min(4096, Math.ceil(widest + pad * 2));
  canvas.height = Math.ceil(lines.length * px * LINE + (style.background ? pad * 0.9 : pad * 2));
  ctx.font = font;
  if (style.background) {
    ctx.fillStyle = style.background;
    ctx.beginPath();
    ctx.roundRect(0, 0, canvas.width, canvas.height, px * 0.35);
    ctx.fill();
  }
  ctx.fillStyle = style.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const top = (canvas.height - lines.length * px * LINE) / 2;
  lines.forEach((l, i) => ctx.fillText(l, canvas.width / 2, top + (i + 0.5) * px * LINE + px * 0.04));
  return { canvas, width: canvas.width / px, height: canvas.height / px };
}

/**
 * Glyph edges are blended by alpha. Drawn straight to the screen, three.js blends in display (sRGB) space;
 * drawn into the linear target the finish renders through (tools like depth of field), it blends in linear
 * light, and dark text on a light face comes out thinner. Where the output is linear, the edge alpha is
 * remapped to what display-space blending gives, exactly for dark text on a light face and for light text
 * on a dark one, so switching an effect on never changes the weight of the type.
 */
const DISPLAY_SPACE_EDGES = /* glsl */ `
  if (linearToOutputTexel(vec4(0.25)).r < 0.3) {
    float ink = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
    diffuseColor.a = ink < 0.18 ? 1.0 - pow(1.0 - diffuseColor.a, 2.2) : pow(diffuseColor.a, 2.2);
  }
  #include <opaque_fragment>`;
export const displaySpaceEdges = (shader: { fragmentShader: string }) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', DISPLAY_SPACE_EDGES);
};

const GEOMETRY = {
  center: new THREE.PlaneGeometry(1, 1),
  left: new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0),
  right: new THREE.PlaneGeometry(1, 1).translate(-0.5, 0, 0),
};

export interface TextOptions extends TextStyle {
  /** Em size in world units. */
  size: number;
  align?: 'left' | 'center' | 'right';
  /** Shrink to fit this world width. */
  maxWidth?: number;
}

/** A plane showing text. Lit text sits on surfaces; unlit text is for annotations. */
export class TextMesh extends THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial | THREE.MeshBasicMaterial> {
  private key = '';
  private ems: [number, number] = [0, 0];
  worldWidth = 0;
  worldHeight = 0;

  constructor(lit: boolean) {
    super(GEOMETRY.center, lit
      ? new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false })
      : new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false }));
    this.material.userData.alwaysTransparent = true;
    this.material.onBeforeCompile = displaySpaceEdges;
    this.renderOrder = 1;
  }

  set(o: TextOptions) {
    const key = `${o.text}|${o.color}|${o.font}|${o.weight}|${o.background}|${o.wrap}`;
    if (key !== this.key) {
      this.key = key;
      this.material.map?.dispose();
      if (!o.text) { this.material.map = null; this.visible = false; }
      else {
        const drawn = drawText(o);
        const tex = new THREE.CanvasTexture(drawn.canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        this.material.map = tex;
        this.ems = [drawn.width, drawn.height];
      }
      this.material.needsUpdate = true;
    }
    this.visible = !!o.text;
    this.geometry = GEOMETRY[o.align ?? 'center'];
    let w = this.ems[0] * o.size, h = this.ems[1] * o.size;
    if (o.maxWidth && w > o.maxWidth) { h *= o.maxWidth / w; w = o.maxWidth; }
    this.scale.set(Math.max(w, 1e-4), Math.max(h, 1e-4), 1);
    this.worldWidth = w;
    this.worldHeight = h;
  }

  dispose() {
    this.material.map?.dispose();
    this.material.dispose();
  }
}
