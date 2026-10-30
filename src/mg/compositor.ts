// The compositor spike (docs/motion-graph-plan.md, MG-10 and MG-17 phase 0.2): each top-level node of a frame drawn
// once into a surface of its own (a canvas), at the scale it is seen at, and the surfaces laid down by the GPU
// (WebGL2) under their transforms and the camera, so a node that moves, scales, fades or is panned past is not drawn
// again; only one whose own content changes (its params, channels, or what is inside it) is. One node can be tilted
// in 3D, to show what the 2D path cannot do. Raw WebGL2: textured quads and one matrix each.
//
// A group draws nothing of its own, so its children are the surfaces, placed through its transform and opacity. The
// look's background goes under everything and its finish over it, each a surface of the whole frame, drawn again each
// frame only when it changes with time (tried once at two moments). Not yet: transitions in, and components that run
// on the ambient clock are drawn again only when something else of theirs changes. For measuring, not for the video.
import type { CompiledComponents } from './flat.ts';
import { paintFlat } from './flat.ts';
import type { FrameState, LayerState } from './types.ts';

const W = 1600, H = 900;
/** How far into its perspective a 3D tilt looks, in frame px: the distance of the eye. */
const FOCAL = 1400;
/** Surfaces are drawn at scales of this step, so a slow zoom draws a node again only every 25%. */
const STEP = 1.25;
const MARGIN = .25;

const VS = `#version 300 es
in vec2 corner;
uniform mat4 m;
uniform vec4 rect;
out vec2 uv;
void main() { uv = corner; gl_Position = m * vec4(rect.xy + corner * rect.zw, 0.0, 1.0); }`;
const FS = `#version 300 es
precision mediump float;
in vec2 uv;
uniform sampler2D tex;
uniform float alpha;
out vec4 o;
void main() { o = texture(tex, uv) * alpha; }`;

/** 4×4 matrices, column-major as WebGL takes them. */
type M4 = Float32Array;
const mul = (a: M4, b: M4): M4 => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; }
  return o;
};
const m4 = (rows: number[][]): M4 => { const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = rows[r][c]; return o; };
const translate = (x: number, y: number) => m4([[1, 0, 0, x], [0, 1, 0, y], [0, 0, 1, 0], [0, 0, 0, 1]]);
const scale = (s: number) => m4([[s, 0, 0, 0], [0, s, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]);
const rotateZ = (a: number) => m4([[Math.cos(a), -Math.sin(a), 0, 0], [Math.sin(a), Math.cos(a), 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]);
const rotateX = (a: number) => m4([[1, 0, 0, 0], [0, Math.cos(a), -Math.sin(a), 0], [0, Math.sin(a), Math.cos(a), 0], [0, 0, 0, 1]]);
const translate3 = (x: number, y: number, z: number) => m4([[1, 0, 0, x], [0, 1, 0, y], [0, 0, 1, z], [0, 0, 0, 1]]);
const rotateY = (a: number) => m4([[Math.cos(a), 0, Math.sin(a), 0], [0, 1, 0, 0], [-Math.sin(a), 0, Math.cos(a), 0], [0, 0, 0, 1]]);
/** Frame px to clip space, with a perspective about the frame's centre (flat where z is 0: the same as the 2D path). */
const PROJECT = m4([[1 / 800, 0, 0, -1], [0, -1 / 450, 0, 1], [0, 0, 0, 0], [0, 0, -1 / FOCAL, 1]]);

interface Surface { canvas: HTMLCanvasElement; tex: WebGLTexture; key: string; rect: [number, number, number, number] }
/**
 * The frame seen in 3D (Objects' live view): the surfaces as cards pulled apart in depth, `spread` px apart in the
 * order they are laid down, the whole stack turned (rx, ry, radians) and zoomed and moved about the frame's centre.
 */
export interface View3D { rx: number; ry: number; spread: number; zoom: number; x: number; y: number }
export interface CompositeStats {
  /** Surfaces drawn again this frame (of all), and the time each step took, in ms. */
  redrawn: number; surfaces: number; keyMs: number; redrawMs: number; uploadMs: number; compositeMs: number;
}

export class Compositor {
  readonly gl: WebGL2RenderingContext;
  private prog: WebGLProgram;
  private loc: { m: WebGLUniformLocation; rect: WebGLUniformLocation; alpha: WebGLUniformLocation };
  private surfaces = new Map<string, Surface>();
  private base: Surface;
  private top: Surface;
  /** Whether the look's background and finish change with time, once tried. */
  private moving: { base: boolean; top: boolean } | null = null;

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('No WebGL2 here.');
    this.gl = gl;
    const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'program');
    this.prog = prog;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'corner');
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    this.loc = { m: gl.getUniformLocation(prog, 'm')!, rect: gl.getUniformLocation(prog, 'rect')!, alpha: gl.getUniformLocation(prog, 'alpha')! };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.base = this.surface();
    this.top = this.surface();
    for (const s of [this.base, this.top]) { s.canvas.width = W; s.canvas.height = H; s.rect = [0, 0, W, H]; }
  }
  /** A whole-frame surface (the background or the finish) drawn at `t`, unless it is the same at every moment and drawn. */
  private whole(s: Surface, draw: (c: CanvasRenderingContext2D, t: number) => void, t: number, moving: boolean, stats: CompositeStats) {
    if (!moving && s.key) return;
    let a = performance.now();
    const c = s.canvas.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); draw(c, t);
    stats.redrawMs += performance.now() - a;
    a = performance.now(); this.upload(s); stats.uploadMs += performance.now() - a;
    s.key = 'drawn';
  }
  /** Whether a whole-frame drawing changes with time: drawn at two moments and compared. */
  private changes(draw: (c: CanvasRenderingContext2D, t: number) => void) {
    const one = (t: number) => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!; c.canvas.width = 400; c.canvas.height = 225; c.scale(.25, .25); draw(c, t); return c.getImageData(0, 0, 400, 225).data; };
    const x = one(3.1), y = one(7.7);
    for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) return true;
    return false;
  }

  private surface(): Surface {
    const gl = this.gl, tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { canvas: document.createElement('canvas'), tex, key: '', rect: [0, 0, 0, 0] };
  }
  private upload(s: Surface) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.canvas);
  }
  private quad(s: Surface, m: M4, alpha: number) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.uniformMatrix4fv(this.loc.m, false, m); gl.uniform4fv(this.loc.rect, s.rect); gl.uniform1f(this.loc.alpha, alpha);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /**
   * One frame composited: the look's background (drawn again each frame, it may move), then each top-level node's
   * surface, drawn again only when its content or its scale step changed. `tilt` turns one node in 3D about its origin.
   */
  frame(frame: FrameState, made: CompiledComponents, { t, duration, start, only, tilt, missing, view3d }: {
    t: number; duration: number; start?: number; only?: Set<string>; tilt?: { id: string; angle: number }; missing?: (c: CanvasRenderingContext2D, l: LayerState) => void; view3d?: View3D;
  }): CompositeStats {
    const gl = this.gl, stats: CompositeStats = { redrawn: 0, surfaces: 0, keyMs: 0, redrawMs: 0, uploadMs: 0, compositeMs: 0 };
    const [vx, vy, zoom] = frame.view, camera = mul(translate(800, 450), mul(scale(zoom), translate(-vx, -vy)));
    /** What is laid down, in order: each surface, its matrix in frame px (projected when drawn), its opacity. */
    const draws: { s: Surface; m: M4; a: number }[] = [];
    void duration;
    // the look's background under everything, drawn again only if it changes with time
    this.moving ??= { base: this.changes((c, s) => made.background(c, s)), top: this.changes((c, s) => made.finish(c, s)) };
    this.whole(this.base, (c, s) => made.background(c, s), t, this.moving.base, stats);
    draws.push({ s: this.base, m: translate(0, 0), a: 1 });
    let a = 0;

    // the surfaces: each top-level node, or a group's children through its transform and opacity
    const items: { l: LayerState; m: M4; alpha: number; sc: number }[] = [];
    const place = (l: LayerState, parent: M4, alpha: number, sc: number) => {
      if (!(l.at.a > 0)) return;
      const m = mul(parent, mul(translate(l.at.x, l.at.y), mul(rotateZ(l.at.rot), scale(l.at.sc))));
      if (l.type === 'group' && l.children.length) { for (const k of l.children) place(k, m, alpha * l.at.a, sc * l.at.sc); return; }
      items.push({ l, m, alpha: alpha * l.at.a, sc: sc * l.at.sc });
    };
    for (const l of frame.layers) {
      if (only && !only.has(l.id) && !has(l, only)) continue;
      place(l, l.space === 'world' ? camera : translate(0, 0), 1, l.space === 'world' ? zoom : 1);
    }
    for (const { l, m: placedM, alpha, sc } of items) {
      stats.surfaces++;
      // the scale it is seen at, to the nearest step, so it is drawn sharp
      const seen = Math.abs(sc), step = Math.min(4, Math.max(.25, STEP ** Math.round(Math.log(Math.max(seen, .01)) / Math.log(STEP))));
      a = performance.now();
      const key = `${step}|${content(l)}`;
      stats.keyMs += performance.now() - a;
      let s = this.surfaces.get(l.id);
      if (!s) { s = this.surface(); this.surfaces.set(l.id, s); }
      if (s.key !== key) {
        a = performance.now();
        const [bx, by, bw, bh] = l.box, mx = Math.max(24, bw * MARGIN), my = Math.max(24, bh * MARGIN);
        const rw = Math.max(1, bw + 2 * mx), rh = Math.max(1, bh + 2 * my), k = Math.min(step, 4096 / rw, 4096 / rh);
        s.rect = [bx - mx, by - my, rw, rh];
        const cw = Math.ceil(rw * k), chh = Math.ceil(rh * k);
        if (s.canvas.width !== cw || s.canvas.height !== chh) { s.canvas.width = cw; s.canvas.height = chh; }
        const c = s.canvas.getContext('2d')!;
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, chh);
        c.setTransform(k, 0, 0, k, -(bx - mx) * k, -(by - my) * k);
        paintFlat(c, { t: frame.t, view: [800, 450, 1], layers: [{ ...l, at: { x: 0, y: 0, z: 0, sc: 1, rot: 0, rx: 0, rz: 0, a: 1 } }] }, made, { start, missing, placed: true });
        stats.redrawMs += performance.now() - a;
        a = performance.now(); this.upload(s); stats.uploadMs += performance.now() - a;
        s.key = key; stats.redrawn++;
      }
      let m = placedM;
      if (tilt?.id === l.id) m = mul(m, rotateY(tilt.angle));
      draws.push({ s, m, a: alpha });
    }
    // the look's finish over everything
    this.whole(this.top, (c, s) => made.finish(c, s), t, this.moving.top, stats);
    draws.push({ s: this.top, m: translate(0, 0), a: 1 });
    a = performance.now();
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    // seen in 3D: each card its own depth, the stack turned about the frame's centre (the finish, a film, stays flat)
    const turned = view3d && mul(translate3(800 + view3d.x, 450 + view3d.y, 0), mul(scale(view3d.zoom), mul(rotateX(view3d.rx), mul(rotateY(view3d.ry), translate3(-800, -450, 0)))));
    if (turned) {
      gl.clearColor(.04, .05, .07, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      draws.forEach((d, i) => { if (d.s !== this.top) this.quad(d.s, mul(PROJECT, mul(turned, mul(translate3(0, 0, i * view3d!.spread), d.m))), d.a); });
    } else for (const d of draws) this.quad(d.s, mul(PROJECT, d.m), d.a);
    // waits for the GPU, so the time is what compositing costs
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    stats.compositeMs = performance.now() - a;
    return stats;
  }

  /** The composited frame's pixels, top row first, as a 2D canvas has them. */
  pixels(): Uint8ClampedArray {
    const gl = this.gl, w = this.canvas.width, h = this.canvas.height, raw = new Uint8Array(w * h * 4), out = new Uint8ClampedArray(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    for (let y = 0; y < h; y++) out.set(raw.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    return out;
  }

  dispose() {
    for (const s of [...this.surfaces.values(), this.base, this.top]) this.gl.deleteTexture(s.tex);
    this.surfaces.clear();
  }
}

const has = (l: LayerState, only: Set<string>): boolean => l.children.some(k => only.has(k.id) || has(k, only));
/** What a node's surface shows: everything about it but its own transform and opacity, which the GPU applies. */
function content(l: LayerState): string {
  const inner = (k: LayerState): unknown => [k.type, k.params, k.ch, k.box, k.at, k.children.map(inner)];
  return JSON.stringify([l.type, l.params, l.ch, l.box, l.children.map(inner)]);
}
