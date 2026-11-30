// A Short drawn from the board itself: the board at any moment as the exporter draws it (its scene, in the look the
// video is produced in, the scene before's last frame in hand for a cut that opens on it), the Short's stretches one
// after another (blended across a crossfade), and one vertical frame of it through the camera: the window, and where
// the window is taller than the frame, the same picture blurred behind. The Shorts workspace plays it live, the
// exporter encodes it, and the agents' frames are drawn with it in the render page (tools/shorts.ts), so all of them
// show the same picture.
import { loadAssetImages } from './asset-images.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import { SKETCH_FONTS, drawSketch, drawnInLook } from './sketches/index.ts';
import { durationOf, frameOf, sceneAt, type StoryboardDoc } from './types.ts';
import { SHORT_ASPECT, measureFrame, momentAt, segmentStarts, shortDuration, windowAt, type CameraKey, type CameraWindow, type FrameSample, type ShortSegment } from './shorts.ts';

/** The board as the video plays it: in the 2D look it is produced in where it has one, with its fonts, pictures and motion graphs in hand. */
export async function prepareBoard(doc: StoryboardDoc): Promise<StoryboardDoc> {
  await Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined);
  await loadAssetImages(doc).catch(() => undefined);
  await loadMotionPlayback(doc.id, { fresh: true }).catch(() => undefined);
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  return look ? drawnInLook(doc, look, { video: true }) : doc;
}

/** The board drawn at any moment, as the exporter draws it. */
export class BoardFrames {
  private held = document.createElement('canvas');
  private heldFor = '';
  constructor(private doc: StoryboardDoc) {}

  draw(c: CanvasRenderingContext2D, t: number) {
    const doc = this.doc, i = sceneAt(doc, Math.min(Math.max(0, t), doc.duration - 0.001)), scene = doc.scenes[i];
    // A cut that opens on the scene before's last frame: that frame, drawn once per scene and size.
    const key = `${i}:${c.canvas.width}x${c.canvas.height}`;
    if (i > 0 && this.heldFor !== key) {
      Object.assign(this.held, { width: c.canvas.width, height: c.canvas.height });
      drawSketch(this.held.getContext('2d')!, doc, i - 1, 1);
      this.heldFor = key;
    }
    drawSketch(c, doc, i, (t - scene.start) / durationOf(scene), false, undefined, i > 0 ? this.held : false);
  }
}

/** A Short's picture at a moment of its own timeline, before its camera: the board where it plays, two stretches blended across a crossfade. */
export class ShortFrames {
  private a: BoardFrames;
  private b: BoardFrames;
  private other = document.createElement('canvas');
  constructor(doc: StoryboardDoc, private segments: ShortSegment[]) { this.a = new BoardFrames(doc); this.b = new BoardFrames(doc); }

  draw(c: CanvasRenderingContext2D, t: number) {
    const m = momentAt(this.segments, t);
    this.a.draw(c, m.at);
    if (m.with === undefined || !m.mix) return;
    if (this.other.width !== c.canvas.width || this.other.height !== c.canvas.height) Object.assign(this.other, { width: c.canvas.width, height: c.canvas.height });
    this.b.draw(this.other.getContext('2d')!, m.with);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = m.mix;
    c.drawImage(this.other, 0, 0);
    c.restore();
  }
}

/**
 * One vertical frame into `out`: the window of `stage` (in its pixels), over a full-height slice of the same picture
 * around it, blurred and a touch darker, which shows only where the window is taller than the frame.
 */
export function drawShortFrame(out: CanvasRenderingContext2D, stage: CanvasImageSource & { width: number; height: number }, win: CameraWindow, scratch: HTMLCanvasElement) {
  const W = stage.width, H = stage.height, ow = out.canvas.width, oh = out.canvas.height;
  out.setTransform(1, 0, 0, 1, 0, 0);
  out.imageSmoothingEnabled = true;
  out.imageSmoothingQuality = 'high';
  if (win.top < -0.5 || win.top + win.height > H + 0.5) {
    // Drawn tiny then large, a cheap blur, then softened again so its pixels never show.
    const slice = Math.min(W, H * ow / oh), sx = Math.min(W - slice, Math.max(0, win.left + win.width / 2 - slice / 2));
    if (scratch.width !== 36) Object.assign(scratch, { width: 36, height: 64 });
    const s = scratch.getContext('2d')!;
    s.imageSmoothingQuality = 'high';
    s.drawImage(stage, sx, 0, slice, H, 0, 0, 36, 64);
    out.save();
    out.filter = `blur(${Math.round(ow / 120)}px) brightness(0.94)`;
    out.drawImage(scratch, -ow * 0.06, -oh * 0.06, ow * 1.12, oh * 1.12);
    out.restore();
  }
  const k = ow / win.width, x0 = Math.max(0, win.left), y0 = Math.max(0, win.top), x1 = Math.min(W, win.left + win.width), y1 = Math.min(H, win.top + win.height);
  out.drawImage(stage, x0, y0, x1 - x0, y1 - y0, (x0 - win.left) * k, (y0 - win.top) * k, (x1 - x0) * k, (y1 - y0) * k);
}

/** The end of a looped Short: its opening frame comes in over its last `blend` seconds, so the replay starts on the picture already there. */
export class LoopSeam {
  private first: HTMLCanvasElement | null = null;
  constructor(private frames: ShortFrames, private camera: CameraKey[], private duration: number, private blend: number) {}

  /** Over `out`, the frame at `t` already on it; `stage` says how large the 16:9 picture is drawn. */
  over(out: CanvasRenderingContext2D, stage: { width: number; height: number }, scratch: HTMLCanvasElement, t: number) {
    const u = (t - this.duration + this.blend) / this.blend;
    if (!(u > 0)) return;
    const { width, height } = out.canvas;
    if (this.first?.width !== width || this.first.height !== height) {
      const whole = make(stage.width, stage.height);
      this.frames.draw(whole.getContext('2d')!, 0);
      this.first = make(width, height);
      drawShortFrame(this.first.getContext('2d')!, whole, windowAt(this.camera, 0, whole), scratch);
    }
    out.save();
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.globalAlpha = Math.min(1, u * u * (3 - 2 * u));
    out.drawImage(this.first, 0, 0);
    out.restore();
  }
}

// ---- What the agents look at, drawn in the render page ----

let cached: { key: string; doc: StoryboardDoc } | null = null;
const yieldTask = () => new Promise(resolve => setTimeout(resolve, 0));
const make = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });

async function boardFor(board: string, key: string) {
  if (cached?.key !== `${board}|${key}`) {
    const body = await (await fetch(`/api/storyboards/${encodeURIComponent(board)}`)).json() as { doc?: StoryboardDoc } & StoryboardDoc;
    cached = { key: `${board}|${key}`, doc: await prepareBoard(body.doc ?? body) };
  }
  return cached.doc;
}

/** A frame every 1 to 3 s, so a Short fits on one or two sheets of 16. */
const sheetStep = (duration: number) => duration <= 32 ? 1 : duration <= 64 ? 2 : 3;

/** A tile's time in its corner, and which stretch it is in when the Short is cut from several. */
function label(c: CanvasRenderingContext2D, x: number, y: number, t: number, segment: number | null) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.font = '600 20px system-ui, sans-serif';
  const text = `${Math.round(t * 10) / 10} s${segment === null ? '' : ` · ${segment + 1}`}`, w = c.measureText(text).width + 14;
  c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(x + 6, y + 6, w, 28);
  c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(text, x + 13, y + 20);
}

/**
 * The Short before its camera, for the camera to be written from: twice a second, each frame measured (where its ink
 * and its motion are), and sheets of a frame every 1 to 3 s, 4 × 4 to a sheet, under lines every 10% of width and
 * height, each frame's time on the Short's timeline (and its stretch, when there are several) in its corner (JPEG, base64).
 */
export async function shortFrames(board: string, segments: ShortSegment[], key: string): Promise<{ samples: FrameSample[]; sheets: string[]; step: number; frame: { width: number; height: number } }> {
  const doc = await boardFor(board, key), frames = new ShortFrames(doc, segments), [FW, FH] = frameOf(doc);
  const TW = 480, TH = Math.round(TW * FH / FW), MW = 192, MH = Math.round(MW * FH / FW), PAD = 4, RATE = 2;
  const stage = make(TW, TH), small = make(MW, MH), sc = stage.getContext('2d')!, mc = small.getContext('2d', { willReadFrequently: true })!;
  const duration = shortDuration(segments), step = sheetStep(duration), starts = segmentStarts(segments), several = segments.length > 1;
  const tiles = Math.floor(duration / step + 1e-6) + 1, sheets = Array.from({ length: Math.ceil(tiles / 16) }, () => make(4 * TW + 5 * PAD, 4 * TH + 5 * PAD));
  sheets.forEach(s => { const c = s.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, s.width, s.height); });
  const samples: FrameSample[] = [];
  let previous: Uint8ClampedArray | null = null;
  for (let n = 0; n / RATE <= duration + 1e-6; n++) {
    const t = Math.min(n / RATE, duration - 0.001);
    frames.draw(sc, t);
    mc.drawImage(stage, 0, 0, MW, MH);
    const pixels = mc.getImageData(0, 0, MW, MH).data;
    // Across a cut nothing moved: the picture changed.
    const cut = starts.some(s => s > 0 && s > t - 1 / RATE && s <= t);
    samples.push({ t: n / RATE, ...measureFrame(pixels, MW, MH, cut ? null : previous) });
    previous = pixels;
    const tile = n / RATE / step;
    if (Math.abs(tile - Math.round(tile)) < 1e-6) {
      const at = Math.round(tile), c = sheets[Math.floor(at / 16)].getContext('2d')!, x = PAD + (at % 4) * (TW + PAD), y = PAD + (Math.floor(at / 4) % 4) * (TH + PAD);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(stage, x, y);
      c.strokeStyle = 'rgba(229, 72, 77, 0.3)'; c.lineWidth = 1;
      c.beginPath();
      for (let g = 1; g < 10; g++) { c.moveTo(x + TW * g / 10 + 0.5, y); c.lineTo(x + TW * g / 10 + 0.5, y + TH); c.moveTo(x, y + TH * g / 10 + 0.5); c.lineTo(x + TW, y + TH * g / 10 + 0.5); }
      c.stroke();
      label(c, x, y, n / RATE, several ? momentAt(segments, t).segment : null);
    }
    if (n % 4 === 3) await yieldTask();
  }
  return { samples, sheets: sheets.map(s => s.toDataURL('image/jpeg', 0.82).split(',')[1]), step, frame: { width: FW, height: FH } };
}

/**
 * The Short as a viewer sees it, for the reviewer: vertical frames through its camera every 1 to 3 s, 8 × 2 to a sheet,
 * each frame's time (and stretch) in its corner (JPEG, base64).
 */
export async function shortSheets(board: string, segments: ShortSegment[], camera: CameraKey[], key: string): Promise<{ sheets: string[]; step: number }> {
  const doc = await boardFor(board, key), frames = new ShortFrames(doc, segments), [FW, FH] = frameOf(doc);
  const VW = 270, VH = Math.round(VW / SHORT_ASPECT), PAD = 4, SW = Math.round(VH * FW / FH);
  const stage = make(SW, VH), tile = make(VW, VH), scratch = document.createElement('canvas'), sc = stage.getContext('2d')!, tc = tile.getContext('2d')!;
  const duration = shortDuration(segments), step = sheetStep(duration), several = segments.length > 1;
  const count = Math.floor(duration / step + 1e-6) + 1, sheets = Array.from({ length: Math.ceil(count / 16) }, () => make(8 * VW + 9 * PAD, 2 * VH + 3 * PAD));
  sheets.forEach(s => { const c = s.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, s.width, s.height); });
  for (let n = 0; n < count; n++) {
    const t = Math.min(n * step, duration - 0.001);
    frames.draw(sc, t);
    drawShortFrame(tc, stage, windowAt(camera, t, stage), scratch);
    const c = sheets[Math.floor(n / 16)].getContext('2d')!, x = PAD + (n % 8) * (VW + PAD), y = PAD + (Math.floor(n / 8) % 2) * (VH + PAD);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(tile, x, y);
    label(c, x, y, n * step, several ? momentAt(segments, t).segment : null);
    if (n % 3 === 2) await yieldTask();
  }
  return { sheets: sheets.map(s => s.toDataURL('image/jpeg', 0.82).split(',')[1]), step };
}
