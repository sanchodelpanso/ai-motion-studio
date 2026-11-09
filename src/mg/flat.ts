// The flat path (MG-10): every layer drawn straight into one Canvas 2D by its component's code, under the camera for
// world layers. It is the reference the WebGL compositor is checked against, and the fallback where there is no GPU.
// The components run in the motion kit and the look's style, as scenes do (ANIMATIC_KIT, animaticSource).
import { ANIMATIC_KIT, type SceneTransition } from '../storyboard/animatic.ts';
import { ambient } from './evaluate.ts';
import type { ComponentCode, FrameState, LayerState, Value } from './types.ts';

/** What a component's code is handed besides its params and channels (MG-07): the ambient clock, for now. */
/** What a draw is given besides its params and channels: the ambient clock, and its node's box (its own px). */
export interface DrawExtras { t: number; box?: [number, number, number, number] }
export type ComponentDraw = (c: CanvasRenderingContext2D, p: Record<string, Value>, ch: Record<string, number>, x: DrawExtras) => void;

/** What compiling a look's components gives: each component's draw, and the frame with the look's background and finish. */
export interface CompiledComponents {
  components: Record<string, ComponentDraw>;
  /** The kit's __frame: the background, the transition in from `prev`, `paint` for the scene, then the look's finish. */
  frame(c: CanvasRenderingContext2D, s: number, d: number, paint: (c: CanvasRenderingContext2D) => void, prev?: CanvasImageSource | null): void;
  /** The look's background alone, and its finish alone (what goes over everything), for a compositor that lays them apart. */
  background(c: CanvasRenderingContext2D, s: number): void;
  finish(c: CanvasRenderingContext2D, s: number): void;
}

/**
 * The look's components as the body of a function that returns CompiledComponents: the kit and the style once, then
 * each component in a scope of its own (after the shared kits it uses), so their helpers' names never meet.
 */
export function componentsSource(style: string, codes: ComponentCode[], shared: Record<string, string>, transition: SceneTransition): string {
  const one = (k: ComponentCode) => {
    const missing = (k.uses ?? []).filter(id => !(id in shared));
    if (missing.length) throw new Error(`Component "${k.type}" uses shared code the look does not have: ${missing.join(', ')}.`);
    const base = k.base ? `const base = __components[${JSON.stringify(k.base)}] || function () {};\n` : '';
    return `__components[${JSON.stringify(k.type)}] = (function () {\n${base}${(k.uses ?? []).map(id => shared[id]).join('\n')}\n${k.code}\n;return typeof draw === 'function' ? draw : null;\n})();\n`
      + `if (!__components[${JSON.stringify(k.type)}]) throw new Error(${JSON.stringify(`Component "${k.type}" defines no function draw(c, p, ch, x).`)});\n`;
  };
  // A variant's base first, so its code finds it.
  const byType = new Map(codes.map(k => [k.type, k])), ordered: ComponentCode[] = [], seen = new Set<string>();
  const visit = (k: ComponentCode) => { if (seen.has(k.type)) return; seen.add(k.type); const b = k.base && byType.get(k.base); if (b) visit(b); ordered.push(k); };
  codes.forEach(visit);
  // the board's traced vectors ("__vec:<name>") that a component's code names, for the kit's vec()
  const named = (id: string) => codes.some(k => new RegExp(`['"\`]${id.replace(/[-]/g, '\\-')}['"\`]`).test(k.code));
  const vectors = Object.entries(shared).filter(([id]) => id.startsWith('__vec:') && named(id.slice(6))).map(([, code]) => code).join('\n');
  return `"use strict";\n${ANIMATIC_KIT}\n${style}\n;const __VEC = {};\n${vectors}\nconst __components = {};\n${ordered.map(one).join('')}`
    + `return { components: __components, frame: function (c, s, d, paint, prev) { __now = s; __frame(c, s, d, ${JSON.stringify(transition)}, paint, prev); },`
    + ` background: function (c, s) { __now = s; c.fillStyle = P.deep; c.fillRect(0, 0, W, H); c.save(); background(c, s); c.restore(); },`
    + ` finish: function (c, s) { __now = s; if (typeof overlay === 'function') { c.save(); overlay(c, s); c.restore(); } } };`;
}

export const compileComponents = (source: string) => new Function(source)() as CompiledComponents;

// Canvases to draw a fading layer on before it is laid down, one per depth of fading layers inside each other.
const scratch: (OffscreenCanvas | HTMLCanvasElement)[] = [];
function scratchAt(depth: number, w: number, h: number) {
  let cv = scratch[depth];
  if (!cv || cv.width !== w || cv.height !== h) {
    cv = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
    scratch[depth] = cv;
  }
  return cv;
}

/**
 * A frame drawn by its components, the camera applied as the kit's camera() applies it. A layer's opacity (at.a) is
 * the opacity of its whole picture, as a surface's is in the compositor: it is drawn on a canvas of its own and laid
 * down at that opacity, so it fades as one, whatever alpha its component's code sets. A component made of parts is
 * drawn by them; one with no code yet is drawn by `missing` (the wireframe's box), or, without it, is an error.
 * `only` draws just those layers (and what is inside them), each where it is in the scene. `placed` leaves the camera
 * out: each layer is drawn where its own transform puts it, for a compositor that places it (compositor.ts). `frame` is
 * the board's frame in frame px (1600 × 900 when left out): the camera's view is the point at its centre.
 */
export function paintFlat(c: CanvasRenderingContext2D, frame: FrameState, compiled: CompiledComponents,
  env: { start?: number; missing?: (c: CanvasRenderingContext2D, l: LayerState) => void; only?: Set<string>; placed?: boolean; frame?: [number, number] } = {}) {
  const x: DrawExtras = { t: ambient(frame, env) };
  const [vx, vy, zoom] = frame.view, [cw, ch] = env.frame ?? [1600, 900];
  const shown = (l: LayerState): boolean => !env.only || env.only.has(l.id) || l.children.some(shown);
  const paint = (c: CanvasRenderingContext2D, l: LayerState, top: boolean, depth: number, inside = false) => {
    const draw = compiled.components[l.type] ?? (l.composite ? () => {} : env.missing ? (k: CanvasRenderingContext2D) => env.missing!(k, l) : undefined);
    if (!draw) throw new Error(`No code draws a "${l.type}" (layer "${l.id}").`);
    if (!(l.at.a > 0) || !(inside || shown(l))) return;
    const whole = inside || !env.only || env.only.has(l.id);
    c.save();
    if (top && l.space === 'world' && !env.placed) { c.translate(cw / 2, ch / 2); c.scale(zoom, zoom); c.translate(-vx, -vy); }
    c.translate(l.at.x, l.at.y);
    if (l.at.rot) c.rotate(l.at.rot);
    if (l.at.sc !== 1) c.scale(l.at.sc, l.at.sc);
    let into = c;
    if (l.at.a < 1) {
      const cv = scratchAt(depth, c.canvas.width, c.canvas.height), k = cv.getContext('2d') as CanvasRenderingContext2D;
      k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, cv.width, cv.height);
      k.setTransform(c.getTransform());
      into = k;
    }
    if (whole) draw(into, l.params, l.ch, { ...x, box: l.box });
    for (const k of l.children) paint(into, k, false, depth + 1, whole);
    if (into !== c) {
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha *= l.at.a;
      c.drawImage(into.canvas, 0, 0);
    }
    c.restore();
  };
  for (const l of frame.layers) paint(c, l, true, 0);
}
