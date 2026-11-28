// What the player's checking views share (the Focus view, focus-view.ts; the Overlap view, overlap-view.ts): the picture
// greyed so marks are its only colour, who shows in every cell of a 3D frame (an id pass of the world, own.ts), and the
// lines and name chips drawn over the picture.
import * as THREE from 'three';
import { idPass, type IdPassOpts } from './own.ts';
import type { Renderer3D } from './render3d.ts';
import type { FrameState } from './types.ts';

export const INK = '#0c0d10', WARN = '#ff4a3d';
const FONT = '"DM Mono", ui-monospace, monospace';
export const rgb = (hex: string) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
/** A colour as an ImageData pixel seen as one 32-bit number (its bytes are r, g, b, a). */
export const pack = ([r, g, b]: number[], a: number) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;

/** The picture's colour taken out and its contrast eased, so the marks are the only colour in it. */
export function greyFrame(c: CanvasRenderingContext2D, [FW, FH]: [number, number]) {
  c.save();
  c.globalAlpha = 1; c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, FW, FH);
  c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(128,128,128,.3)'; c.fillRect(0, 0, FW, FH);
  c.restore();
}

/** A mask's size: `long` cells along the frame's longer side. */
export const maskSize = ([FW, FH]: [number, number], long: number): [number, number] => (FW >= FH ? [long, Math.max(8, Math.round(long * FH / FW))] : [Math.max(8, Math.round(long * FW / FH)), long]);

// canvases kept between frames, by what they are for: one to draw a flat layer alone on and read, one to lay marks from
const canvases = new Map<string, CanvasRenderingContext2D>();
export function canvasFor(use: 'alone' | 'marks', w: number, h: number): CanvasRenderingContext2D {
  const had = canvases.get(use);
  if (had && had.canvas.width === w && had.canvas.height === h) return had;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const k = cv.getContext('2d', use === 'alone' ? { willReadFrequently: true } : undefined)!;
  canvases.set(use, k);
  return k;
}
/** Marks (an ImageData of the mask's size) laid over the picture, smoothed up to the frame. */
export function layMarks(c: CanvasRenderingContext2D, [FW, FH]: [number, number], img: ImageData) {
  const f = canvasFor('marks', img.width, img.height);
  f.putImageData(img, 0, 0);
  c.save(); c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(f.canvas, 0, 0, FW, FH); c.restore();
}

/** A world's id passes kept between frames: their targets by size, and each mesh's id materials (compiled once, not every frame). */
const kept = new WeakMap<Renderer3D, { targets: Map<string, { target: THREE.WebGLRenderTarget; px: Uint8Array }>; mats: WeakMap<THREE.Object3D, THREE.ShaderMaterial[]> }>();

/**
 * Who shows in every cell of the frame the renderer drew last (the same frame state): 0 nothing, k the node ids[k - 1];
 * rows from the top, w × h cells. `pad`: the picture is the frame with that share of it added on every side (the world
 * past the frame's edge), the frame in its middle. `behind`: also who shows in each cell with the one in front taken
 * away, the node it hides there (a second pass, whatever the number of nodes). `least`: the alpha from which a node counts.
 * `thing`, `sprites`, `lines`: as idPass takes them (a node told apart into its things, sprites' pictures, no lines).
 */
export function owners3d(r: Renderer3D, state: FrameState, w: number, h: number, o: { pad?: number; behind?: boolean; least?: number } & Pick<IdPassOpts, 'thing' | 'sprites' | 'lines'> = {}): { owner: Uint16Array; behind: Uint16Array | null; ids: string[] } {
  let k = kept.get(r);
  if (!k) { k = { targets: new Map(), mats: new WeakMap() }; kept.set(r, k); }
  const targetOf = (name: string) => {
    const had = k!.targets.get(name);
    if (had && had.target.width === w && had.target.height === h) return had;
    had?.target.dispose();
    const made = { target: new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), px: new Uint8Array(w * h * 4) };
    k!.targets.set(name, made);
    return made;
  };
  const gl = r.renderer, scene = r.scene, cam = r.camera, pad = o.pad ?? 0;
  const back = { bg: scene.background, fog: scene.fog, over: scene.overrideMaterial, clear: gl.getClearColor(new THREE.Color()), alpha: gl.getClearAlpha(), rt: gl.getRenderTarget(), auto: gl.shadowMap.autoUpdate };
  const pass = idPass(r, state, { least: o.least ?? 0.5, keep: k.mats, ...(o.thing && { thing: o.thing }), ...(o.sprites && { sprites: o.sprites }), ...(o.lines === false && { lines: false }) });
  const read = (t: { target: THREE.WebGLRenderTarget; px: Uint8Array }) => {
    gl.setRenderTarget(t.target); gl.setClearColor(0x000000, 0); gl.clear(); gl.render(scene, cam);
    gl.readRenderTargetPixels(t.target, 0, 0, w, h, t.px);
    const out = new Uint16Array(w * h), px = t.px;
    for (let y = 0; y < h; y++) { const row = (h - 1 - y) * w; for (let x = 0; x < w; x++) { const i = (row + x) * 4; out[y * w + x] = px[i + 3] ? px[i] | (px[i + 1] << 8) : 0; } }
    return out;
  };
  // the pass's own materials (a node's lines draw in a copy of their own, which cannot leave the front out)
  const each = (fn: (m: THREE.ShaderMaterial) => void) => { for (const ms of pass.meshesOf.values()) for (const mesh of ms) for (const m of (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.ShaderMaterial[]) if (m.uniforms?.peel) fn(m); };
  let owner: Uint16Array, behind: Uint16Array | null = null;
  try {
    scene.background = null; scene.fog = null; scene.overrideMaterial = null; gl.shadowMap.autoUpdate = false;
    // (a view offset counts in shares of the frame: the same margin whatever the size drawn at)
    if (pad) { cam.setViewOffset(1, 1, -pad, -pad, 1 + 2 * pad, 1 + 2 * pad); cam.updateProjectionMatrix(); }
    const first = targetOf('front');
    owner = read(first);
    if (o.behind) {
      each(m => { m.uniforms.peel.value = 1; m.uniforms.front.value = first.target.texture; (m.uniforms.fres.value as THREE.Vector2).set(w, h); });
      try { behind = read(targetOf('behind')); } finally { each(m => { m.uniforms.peel.value = 0; m.uniforms.front.value = null; }); }
      for (let i = 0; i < behind.length; i++) if (behind[i] === owner[i]) behind[i] = 0;
    }
  } finally {
    pass.restore();
    if (pad) { cam.clearViewOffset(); cam.updateProjectionMatrix(); }
    scene.background = back.bg; scene.fog = back.fog; scene.overrideMaterial = back.over;
    gl.setRenderTarget(back.rt); gl.setClearColor(back.clear, back.alpha); gl.shadowMap.autoUpdate = back.auto;
  }
  return { owner, behind, ids: pass.nodes.map(n => n.id) };
}

/** A line that reads on light paper and on a dark world: dark under, colour over. */
export function strokeOver(c: CanvasRenderingContext2D, trace: () => void, colour: string, width: number, dash: number[] = []) {
  c.setLineDash(dash);
  c.beginPath(); trace(); c.lineWidth = width + 3; c.strokeStyle = 'rgba(12,13,16,.5)'; c.stroke();
  c.beginPath(); trace(); c.lineWidth = width; c.strokeStyle = colour; c.stroke();
  c.setLineDash([]);
}

/**
 * Name chips for one frame: chip(text, x, y, background, ink, size) draws one with its top left near (x, y), kept
 * inside the frame, and never over another: it moves up (then down) until it is clear. It gives back the chip's height.
 */
export function chipper(c: CanvasRenderingContext2D, [FW, FH]: [number, number]) {
  const placed: [number, number, number, number][] = [];
  return (text: string, x: number, y: number, bg: string, fg: string, size: number) => {
    c.font = `600 ${size}px ${FONT}`; c.textBaseline = 'middle';
    const tw = c.measureText(text).width, hh = Math.round(size * 1.5), px = Math.max(4, Math.min(FW - tw - 18, x));
    const clear = (v: number) => !placed.some(([qx, qy, qw, qh]) => px < qx + qw && px + tw + 14 > qx && v < qy + qh && v + hh > qy);
    const at = (v: number) => Math.max(4, Math.min(FH - hh - 4, v));
    const py = [0, -1, -2, 1, 2, -3, 3].map(k => at(y + k * (hh + 3))).find(clear) ?? at(y);
    placed.push([px, py, tw + 14, hh]);
    c.fillStyle = bg; c.fillRect(px, py, tw + 14, hh);
    c.fillStyle = fg; c.fillText(text, px + 7, py + hh / 2 + 1);
    return hh;
  };
}
