// 2D animatics: flat blocking drawn per scene, which the 3D shots are built from. A storyboard names its
// animatic in `sketch`; one without an animatic draws each scene as a text card instead.
import { durationOf, type StoryboardDoc, type StoryScene } from '../types.ts';
import * as arrays from './arrays.ts';

type Ctx = CanvasRenderingContext2D;

interface Sketch {
  background(c: Ctx): void;
  draw(c: Ctx, id: string, t: number, sec: number): boolean;
}

const SKETCHES: Record<string, Sketch> = { arrays };

/** Every animatic draws on a 1600 × 900 canvas, scaled to whatever it is shown in. */
export const FRAME_W = 1600, FRAME_H = 900;
/** The faces the animatics use; canvas text falls back silently until these load. */
export const SKETCH_FONTS = ['700 40px "Archivo Variable"', '600 28px "Archivo Variable"', '500 20px "JetBrains Mono"'];

const clamp = (v: number) => Math.min(1, Math.max(0, v));

function textCard(c: Ctx, s: StoryScene, t: number) {
  c.fillStyle = '#121417'; c.fillRect(0, 0, FRAME_W, FRAME_H);
  c.fillStyle = '#E7E9EC'; c.font = '700 64px "Archivo Variable", Arial, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillText(s.title, 120, 220);
  c.fillStyle = '#8C939C'; c.font = '500 24px "JetBrains Mono", Menlo, monospace';
  c.fillText(`${s.camera.shot} · ${s.camera.angle} · ${s.camera.move}`.toUpperCase(), 120, 280);
  c.font = '400 30px "Archivo Variable", Arial, sans-serif'; c.fillStyle = '#C4C9CF';
  s.visuals.slice(0, 5).forEach((v, i) => c.fillText(`— ${v}`.slice(0, 90), 120, 370 + i * 54));
  const text = s.onScreen[Math.min(s.onScreen.length - 1, Math.floor(t * s.onScreen.length))];
  if (text) { c.fillStyle = '#E7E9EC'; c.font = '700 46px "Archivo Variable", Arial, sans-serif'; c.fillText(text, 120, 808); }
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
  const fx = s.focus[0] * FRAME_W, fy = s.focus[1] * FRAME_H;
  c.strokeStyle = '#52D4E4'; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.arc(fx, fy, 34, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.moveTo(fx - 50, fy); c.lineTo(fx - 18, fy); c.moveTo(fx + 18, fy); c.lineTo(fx + 50, fy); c.moveTo(fx, fy - 50); c.lineTo(fx, fy - 18); c.moveTo(fx, fy + 18); c.lineTo(fx, fy + 50); c.stroke();
  c.fillStyle = '#52D4E4'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('FOCUS', fx + 44, fy - 40);
  c.restore();
}

/** Draw scene `index` at t (a fraction of the scene) onto a canvas of any size. */
export function drawSketch(c: Ctx, doc: StoryboardDoc, index: number, t: number) {
  const s = doc.scenes[index], sketch = doc.sketch ? SKETCHES[doc.sketch] : undefined;
  const scale = c.canvas.width / FRAME_W;
  t = clamp(t);
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, FRAME_W, FRAME_H);
  c.save();
  if (sketch) sketch.background(c);
  if (!sketch?.draw(c, s.id, t, t * durationOf(s))) textCard(c, s, t);
  c.restore();
}

/** Blocking frames for an agent: the scene drawn at each fraction, as PNG data URLs. */
export function blockingFrames(doc: StoryboardDoc, index: number, at: number[], width = 960): string[] {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = Math.round(width * FRAME_H / FRAME_W);
  const c = canvas.getContext('2d')!;
  return at.map(t => { drawSketch(c, doc, index, t); return canvas.toDataURL('image/png'); });
}
