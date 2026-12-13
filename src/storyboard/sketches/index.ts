import { codeKey, sceneRetime, visualTime } from '../voice-timing.ts';
// 2D animatics: flat blocking drawn per scene, which the 3D shots are built from. A storyboard's scenes draw
// from the animatic a model wrote for it (`animatic`, compiled here with the motion kit), else from the
// hand-made one it names in `sketch`, else as text cards.
import { graphScene, isGraphCode } from '../../sg/look.ts';
import { assetGeneration } from '../asset-images.ts';
import { motionGeneration, playedMotionScene, type MotionScene } from '../../mg/playback.ts';
import { animaticSource, transitionOf, type AnimaticScene } from '../animatic.ts';
import { beatAt, beatsOf, durationOf, frameOf, sceneLookOf, type Look2D, type StoryboardDoc, type StoryScene } from '../types.ts';
import * as arrays from './arrays.ts';
import * as arraysMotion from './arrays-motion.ts';

type Ctx = CanvasRenderingContext2D;

interface Sketch {
  background(c: Ctx): void;
  draw(c: Ctx, id: string, t: number, sec: number): boolean;
}

const SKETCHES: Record<string, Sketch> = { arrays, 'arrays-motion': arraysMotion };

/** Every animatic draws on a 1600 × 900 canvas, scaled to whatever it is shown in. */
export const FRAME_W = 1600, FRAME_H = 900;
/** The faces the animatics use (a style picks among them in LOOK); canvas text falls back silently until these load. */
export const SKETCH_FONTS = [
  '700 40px "Archivo Variable"', '600 28px "Archivo Variable"', '500 20px "JetBrains Mono"', '400 20px "JetBrains Mono"',
  '700 40px "DM Sans Variable"', '400 28px "DM Sans Variable"', '600 40px "Source Serif 4 Variable"', '400 28px "Source Serif 4 Variable"',
  'italic 400 28px "Source Serif 4 Variable"', '700 40px "Roboto Condensed"', '400 20px "DM Mono"', '500 20px "DM Mono"',
];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** The text in the current font, cut at a word with an ellipsis to fit `max` px wide. */
function fit(c: Ctx, text: string, max: number): string {
  if (c.measureText(text).width <= max) return text;
  const words = text.split(' ');
  while (words.length > 1 && c.measureText(`${words.join(' ')}…`).width > max) words.pop();
  return `${words.join(' ').replace(/[,;:.\s]+$/, '')}…`;
}

/**
 * A scene without an animatic: its title and camera, its beats with the current one lit as the scene plays, and
 * its type once each line is due. Agents building shots see these too, so the beat in play is unmistakable.
 */
function textCard(c: Ctx, s: StoryScene, t: number) {
  const sec = t * durationOf(s), beats = beatsOf(s), now = beatAt(s, sec);
  c.fillStyle = '#121417'; c.fillRect(0, 0, FRAME_W, FRAME_H);
  c.fillStyle = '#E7E9EC'; c.font = '700 64px "Archivo Variable", Arial, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillText(fit(c, s.title, FRAME_W - 240), 120, 200);
  c.fillStyle = '#8C939C'; c.font = '500 24px "JetBrains Mono", Menlo, monospace';
  c.fillText(`${s.camera.shot} · ${s.camera.angle} · ${s.camera.move}`.toUpperCase().slice(0, 100), 120, 256);
  if (beats.length) {
    beats.slice(0, 8).forEach(([at, what], i) => {
      const on = now?.[0] === at && now[1] === what, y = 340 + i * 54;
      c.fillStyle = on ? '#52D4E4' : at <= sec ? '#6B737C' : '#454B53';
      c.font = '500 22px "JetBrains Mono", Menlo, monospace';
      c.fillText(`${at.toFixed(1)}s`, 120, y);
      c.fillStyle = on ? '#F2F4F6' : at <= sec ? '#8C939C' : '#5E656E';
      c.font = `${on ? 700 : 400} 30px "Archivo Variable", Arial, sans-serif`;
      c.fillText(fit(c, what, FRAME_W - 230 - 120), 230, y);
    });
  } else {
    c.font = '400 30px "Archivo Variable", Arial, sans-serif'; c.fillStyle = '#C4C9CF';
    s.visuals.slice(0, 5).forEach((v, i) => c.fillText(fit(c, `— ${v}`, FRAME_W - 240), 120, 350 + i * 54));
  }
  const typed = s.type?.length ? s.type.filter(([at]) => at <= sec).at(-1)?.[1] : s.onScreen[Math.min(s.onScreen.length - 1, Math.floor(t * s.onScreen.length))];
  if (typed) { c.fillStyle = '#E7E9EC'; c.font = '700 46px "Archivo Variable", Arial, sans-serif'; c.fillText(fit(c, typed, FRAME_W - 240), 120, 808); }
  c.fillStyle = '#2B3037'; c.fillRect(0, FRAME_H - 6, FRAME_W, 6);
  c.fillStyle = '#52D4E4'; c.fillRect(0, FRAME_H - 6, FRAME_W * t, 6);
}

/** Thirds, title safe and the scene's focus point, on a transparent canvas laid over the frame. */
export function drawGuides(c: Ctx, s: StoryScene) {
  const scale = c.canvas.width / FRAME_W;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, FRAME_W, FRAME_H);
  c.save(); c.strokeStyle = 'rgba(255,255,255,.24)'; c.lineWidth = 1.5; c.setLineDash([10, 8]);
  [FRAME_W / 3, 2 * FRAME_W / 3].forEach(x => { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, FRAME_H); c.stroke(); });
  [FRAME_H / 3, 2 * FRAME_H / 3].forEach(y => { c.beginPath(); c.moveTo(0, y); c.lineTo(FRAME_W, y); c.stroke(); });
  c.setLineDash([4, 6]); c.strokeStyle = 'rgba(242,163,60,.55)'; c.strokeRect(80, 45, 1440, 810);
  c.setLineDash([]); c.font = '500 16px "JetBrains Mono", Menlo, monospace'; c.fillStyle = 'rgba(242,163,60,.85)'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('TITLE SAFE', 92, 56);
  if (!s.focus) { c.restore(); return; }
  const fx = s.focus[0] * FRAME_W, fy = s.focus[1] * FRAME_H;
  c.strokeStyle = '#52D4E4'; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.arc(fx, fy, 34, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.moveTo(fx - 50, fy); c.lineTo(fx - 18, fy); c.moveTo(fx + 18, fy); c.lineTo(fx + 50, fy); c.moveTo(fx, fy - 50); c.lineTo(fx, fy - 18); c.moveTo(fx, fy + 18); c.lineTo(fx, fy + 50); c.stroke();
  c.fillStyle = '#52D4E4'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('FOCUS', fx + 44, fy - 40);
  c.restore();
}

/** Compiled animatic scenes by their source, so a scene compiles once however often it is drawn. */
const compiled = new Map<string, AnimaticScene | null>();
const warned = new Set<string>();
const warnOnce = (what: string, e: unknown) => {
  const message = `${what}: ${(e as Error)?.message ?? e}`;
  if (!warned.has(message)) { warned.add(message); console.warn(`[animatic] ${message}`); }
};

/** The animatic's scene `index`, compiled, or null when it has none or it does not compile. */
function animaticScene(doc: StoryboardDoc, index: number): AnimaticScene | null {
  const s = doc.scenes[index], code = doc.animatic?.scenes[s.id], graph = doc.animatic?.graph;
  // As the video plays (or on a board with no look of its own), a scene whose motion graph take is chosen is its graph.
  if (doc.animatic?.video || !doc.look2d) {
    const played = playedMotionScene(doc.id, s.id);
    if (played) return played;
  }
  // A scene drawn in a scene graph look is its graph; the rest of the look's scenes are the mock's canvas code.
  if (code && graph && isGraphCode(code)) {
    const key = `graph:${graph.from}:${graph.at}:${Object.keys(graph.objects).length}:${code}`;
    if (!compiled.has(key)) {
      let made: AnimaticScene | null = null;
      try { made = graphScene(graph, code); } catch (e) { warnOnce(`scene "${s.id}" is not a scene graph`, e); }
      if (compiled.size > 400) compiled.delete(compiled.keys().next().value!);
      compiled.set(key, made);
    }
    return compiled.get(key)!;
  }
  // A scene in a look of its own runs on that look's style.
  const style = doc.animatic?.styles?.[s.id]?.style ?? doc.animatic?.style;
  if (!code || !style) return null;
  const { source } = animaticSource(style, code, transitionOf(s));
  if (!compiled.has(source)) {
    let made: AnimaticScene | null = null;
    // Code a model wrote for this storyboard, checked in a sandbox before it was saved.
    try { made = new Function(source)() as AnimaticScene; } catch (e) { warnOnce(`scene "${s.id}" does not compile`, e); }
    if (compiled.size > 400) compiled.delete(compiled.keys().next().value!);
    compiled.set(source, made);
  }
  return compiled.get(source)!;
}

/**
 * The storyboard as it draws in a 2D look: the look's style, the scenes drawn in it, and the mock's scenes for the
 * rest, which run on the look's style until they are drawn in it.
 */
export function drawnInLook(doc: StoryboardDoc, look: Look2D, o: { video?: boolean } = {}): StoryboardDoc {
  const mock = doc.animatic, scenes = { ...mock?.scenes, ...Object.fromEntries(Object.entries(look.scenes).map(([id, s]) => [id, s.code])) };
  // As the video plays it: a scene in a look of its own (sceneLooks) is that look's drawing, on that look's style,
  // once drawn in it; until then it plays as the video's look has it.
  const styles: Record<string, { look: string; style: string }> = {}, owners: Record<string, Look2D> = {};
  if (o.video && look.id === doc.look2d) for (const s of doc.scenes) {
    const own = sceneLookOf(doc, s.id), drawn = own && own.id !== look.id ? own.scenes[s.id] : undefined;
    if (!own || !drawn) continue;
    scenes[s.id] = drawn.code;
    styles[s.id] = { look: own.id, style: own.style };
    owners[s.id] = own;
  }
  // Staged anew, each scene opens on the transition its visual direction chose, where it chose one.
  const shotOf = (id: string) => { const l = owners[id] ?? look; return l.staging === 'free' ? l.direction?.scenes[id] : undefined; };
  const directed = doc.scenes.some(s => shotOf(s.id)?.transition) ? { scenes: doc.scenes.map(s => shotOf(s.id)?.transition ? { ...s, camera: { ...s.camera, transition: shotOf(s.id)!.transition! } } : s) } : {};
  const own = Object.keys(styles).length ? { styles } : {};
  // A scene graph look has no style: the scenes it has not drawn yet run on the mock's own.
  const video = o.video ? { video: true } : {};
  if (look.graph) return { ...doc, ...directed, animatic: { style: mock?.style ?? '', scenes, kind: 'look', at: look.at, engine: look.engine, model: look.model, graph: look.graph, ...own, ...video } };
  return { ...doc, ...directed, animatic: { style: look.style, scenes, kind: 'look', at: look.at, engine: look.engine, model: look.model, ...own, ...video } };
}

/** The video as it plays in 2D: in the look it is produced in, each scene with a look of its own in that look. */
export function videoInLook(doc: StoryboardDoc): StoryboardDoc | null {
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  return look ? drawnInLook(doc, look, { video: true }) : null;
}

/** A part a generated scene drew, for Inspect: bounds are [x, y, w, h] as fractions of the frame. */
export interface FrameNode { type: string; label: string; bounds: [number, number, number, number] }

/** The last frames of scenes, as the transition into the next shows them, by what drew them. */
const lastFrames = new Map<string, HTMLCanvasElement | OffscreenCanvas>();

/**
 * Scene `index`'s last frame at `width`, drawn once and kept: what a transition into the next scene shows of it.
 * Null where nothing can be drawn off screen.
 */
function lastFrame(doc: StoryboardDoc, index: number, width: number): HTMLCanvasElement | OffscreenCanvas | null {
  const s = doc.scenes[index], code = doc.animatic?.scenes[s.id] ?? '';
  const key = [width, index, s.id, durationOf(s), doc.sketch ?? '', codeKey(doc.animatic?.styles?.[s.id]?.style ?? doc.animatic?.style ?? ''), codeKey(code), doc.animatic?.graph?.at ?? '', s.title, assetGeneration(), motionGeneration()].join('|');
  const hit = lastFrames.get(key);
  if (hit) return hit;
  const [FW, FH] = frameOf(doc), height = Math.round(width * FH / FW);
  const canvas = typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width, height }) : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(width, height) : null;
  const c = canvas?.getContext('2d') as Ctx | null | undefined;
  if (!canvas || !c) return null;
  drawSketch(c, doc, index, 1);
  // Drawn before the faces have loaded, it would keep the fallback type: drawn again next time instead.
  if (typeof document === 'undefined' || document.fonts?.status === 'loaded') {
    // Full-size canvases: a few are enough, since playing on only ever needs the scene just before.
    if (lastFrames.size >= 4) lastFrames.delete(lastFrames.keys().next().value!);
    lastFrames.set(key, canvas);
  }
  return canvas;
}

/**
 * Draw scene `index` at t (a fraction of the scene) onto a canvas of any size; `outTree` collects what it drew.
 * `joined` plays the scene on from the one before it: its transition in shows that scene's last frame (`true`: as
 * the 2D draws it; an image: that picture of it, such as the frame a video export just encoded). Without it, a
 * scene opens on its own, over the deep colour.
 */
export function drawSketch(c: Ctx, doc: StoryboardDoc, index: number, t: number, strict = false, outTree?: FrameNode[], joined: boolean | CanvasImageSource = false) {
  const s = doc.scenes[index], sketch = doc.sketch ? SKETCHES[doc.sketch] : undefined, d = durationOf(s);
  // in the board's frame: 1600 × 900 frame px, or a vertical video's 900 × 1600
  const [FW, FH] = frameOf(doc), scale = c.canvas.width / FW;
  t = clamp(t);
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, FW, FH);
  c.save();
  const generated = animaticScene(doc, index);
  if (strict && !generated) { c.restore(); throw new Error(`Scene "${s.id}" could not compile for review.`); }
  let drawn = false;
  if (generated) {
    try {
      // a graph is solved on the voice: it plays on the scene's own seconds, with none of a drawing's clocks, except a dub's
      // (its sentences start where the board's do, the picture slowed evenly between them, so a word still lands on its moment)
      const code = doc.animatic?.scenes[s.id] ?? '', clock = (generated as MotionScene).motion ? (s.dubClock ? visualTime(s, '', t * d) : { seconds: t * d, duration: d }) : visualTime(s, code, t * d, sceneRetime(doc, s, code));
      // Only the opening needs the scene before (every transition in is over within its first 0.6 s). It is drawn
      // before Inspect starts listing, so none of its parts are listed as this scene's.
      const prev = joined && index > 0 && clock.seconds < ((generated as MotionScene).motion ? Math.max(.6, (generated as MotionScene).inFor) : 0.6) ? joined === true ? lastFrame(doc, index - 1, c.canvas.width) : joined : null;
      if (outTree) (globalThis as any).__TREE = outTree;
      generated.frame(c, clock.seconds, clock.duration, prev);
      drawn = true;
    } catch (e) {
      if (strict) { c.restore(); delete (globalThis as any).__TREE; throw e; }
      warnOnce(`scene "${s.id}" failed at ${(t * d).toFixed(2)} s`, e);
      // It may have stopped inside its own save()s: unwind them all, then draw it the other way.
      for (let k = 0; k < 64; k++) c.restore();
      c.setTransform(scale, 0, 0, scale, 0, 0);
      c.clearRect(0, 0, FW, FH);
      c.save();
    }
    if (outTree) delete (globalThis as any).__TREE;
  }
  if (!drawn && sketch) sketch.background(c);
  if (!drawn && !sketch?.draw(c, s.id, t, t * d)) textCard(c, s, t);
  c.restore();
}

/** How much colour a muted blocking frame keeps: enough to tell which thing carries which meaning, not a palette. */
const MUTED = 0.3;

/** Take most of the colour out of a frame, keeping its lightness. */
function mute(c: CanvasRenderingContext2D, width: number, height: number) {
  const img = c.getImageData(0, 0, width, height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    d[i] = y + (d[i] - y) * MUTED; d[i + 1] = y + (d[i + 1] - y) * MUTED; d[i + 2] = y + (d[i + 2] - y) * MUTED;
  }
  c.putImageData(img, 0, 0);
}

/**
 * Blocking frames for an agent: the scene drawn at each fraction, as PNG (or, for many at once, JPEG) data URLs.
 * Muted, they keep only a little of their colour, for a video with a look of its own: a run copies the colours it
 * sees, and the animatic's are meanings there, not the palette.
 */
export function blockingFrames(doc: StoryboardDoc, index: number, at: number[], width = 960, type: 'image/png' | 'image/jpeg' = 'image/png', muted = false, strict = false): string[] {
  const canvas = document.createElement('canvas');
  const [FW, FH] = frameOf(doc);
  canvas.width = width; canvas.height = Math.round(width * FH / FW);
  const c = canvas.getContext('2d', { willReadFrequently: muted })!;
  return at.map(t => {
    drawSketch(c, doc, index, t, strict);
    if (muted) mute(c, canvas.width, canvas.height);
    return canvas.toDataURL(type, 0.86);
  });
}
