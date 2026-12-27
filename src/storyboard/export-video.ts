// Renders a storyboard to video, frame by frame rather than in real time: each frame is the shot's Blender render
// where it has one, or else the 2D animatic, encoded to H.264 on the GPU with WebCodecs and streamed to the dev server, which
// muxes it with the voice-over into an MP4. Nothing drops, and the tab can sit in the background meanwhile.
import { loadAssetImages } from './asset-images.ts';
import { videoApi, type VideoFile, type VideoRequest } from '../voice/api.ts';
import { loadMotionPlayback, setBlenderPictures, type MotionScene } from '../mg/playback.ts';
import { QUALITY, modelsLoading, modelsReady } from '../mg/render3d.ts';
import { SKETCH_FONTS, drawSketch } from './sketches/index.ts';
import { subtitleCues, type Cue as Line } from '../voice/subtitles.ts';
import { activeTake, durationOf, frameOf, isPause, pad2, sceneAt, shotName, takeFrame, takeFrameUrl, timecode, type BlenderTake, type StoryboardDoc } from './types.ts';
import { shortDuration, stageSize, windowAt, type CameraKey, type ShortSegment } from './shorts.ts';
import { LoopSeam, ShortFrames, drawShortFrame } from './shorts-render.ts';
import { StageFrames } from './stage-frames.ts';

export type VideoQuality = 'low' | 'draft' | 'standard' | 'high';
/** Bits per pixel per frame: flat animatic colours need little, 3D finish and grain more. 'low' is the least that keeps text readable. */
const BPP: Record<VideoQuality, number> = { low: 0.035, draft: 0.05, standard: 0.1, high: 0.18 };
/** The smallest file to send over a network: sound at half the usual rate, and a keyframe every 5 s rather than 2. */
const SMALL_AUDIO_KBPS = 96;

export interface ExportSettings extends Omit<VideoRequest, 'board'> {
  quality: VideoQuality;
  /** Use the Blender renders of the shots; the animatic fills in where a scene has none. Off: the animatic throughout. */
  shots3d: boolean;
  /** Blur what moves, as a film camera's shutter does (a Blender render keeps its own). */
  motionBlur?: boolean;
  /** A copy to review: the scene, its title and the time on every frame, and the narration burned in. */
  review?: boolean;
  /**
   * A vertical Short (shorts.ts): its stretches of the board one after another, drawn 16:9 at a size its window lands
   * sharp at, and a window moving over them by its camera's keys, with the picture blurred behind where the window is
   * taller than the frame. width × height is then the vertical frame, and from–to only spans the stretches.
   */
  short?: { segments: ShortSegment[]; camera: CameraKey[]; /** Its loop: the Short whose it is, and the seconds the opening frame comes in over the end. */ loop?: { id: string; blend: number } };
  /**
   * The 3D takes' picture from Blender (a Blender export): the windows rendered (POST …/motion/blender-export), each a
   * take's stretch on its own clock with its frames under `base` (0001.png …). A 3D scene they cover draws its Blender
   * frame with its labels and overlays over it; the rest draw as ever.
   */
  blender?: { fps: number; windows: BlenderWindow[] };
  /** A sample to check a render: these stretches of the board (seconds) one after another, hard cut, sound and all; from–to only spans them. */
  clips?: ShortSegment[];
}

/** `count` stretches of `seconds` each at random in from–to, in board order and not overlapping; where 3D takes play when `within` names any (from, to). */
export function sampleClips(from: number, to: number, count: number, seconds: number, within: { from: number; to: number }[] = []): ShortSegment[] {
  const spans = (within.length ? within : [{ from, to }]).map(w => ({ from: Math.max(from, w.from), to: Math.min(to, w.to) })).filter(w => w.to - w.from >= seconds);
  const pool = spans.length ? spans : [{ from, to: Math.max(from + seconds, to) }];
  const total = pool.reduce((n, w) => n + w.to - w.from - seconds, 0);
  const out: ShortSegment[] = [];
  for (let k = 0; k < count * 20 && out.length < count; k++) {
    let r = Math.random() * total, w = pool[0];
    for (const x of pool) { w = x; if (r <= x.to - x.from - seconds) break; r -= x.to - x.from - seconds; }
    const a = Math.round((w.from + Math.min(r, w.to - w.from - seconds)) * 100) / 100;
    if (out.every(g => a + seconds <= g.from || a >= g.to)) out.push({ from: a, to: a + seconds });
  }
  return out.sort((x, y) => x.from - y.from);
}

/** A take's stretch rendered in Blender: from (s, the take's clock), frames at the export's fps, and where they are. */
export interface BlenderWindow { key: string; from: number; to: number; frames: number; base: string }

/**
 * The 3D takes a stretch of the video plays (from–to, board seconds), as windows on each take's own clock, joined
 * where one take plays on (a shot with no cuts spans several scenes): what a Blender export renders.
 */
export function blenderWindows(doc: StoryboardDoc, played: Map<string, MotionScene>, from: number, to: number): { key: string; from: number; to: number }[] {
  const out: { key: string; from: number; to: number }[] = [];
  for (const sc of doc.scenes) {
    const a = Math.max(from, sc.start), b = Math.min(to, sc.end), m = played.get(sc.id);
    if (b <= a || !m || m.played.seq.dim !== '3d') continue;
    const off = m.played.span?.offset ?? 0, w = { key: m.played.key, from: a - sc.start + off, to: b - sc.start + off };
    const prev = out[out.length - 1];
    if (prev && prev.key === w.key && Math.abs(prev.to - w.from) < 1e-3) prev.to = w.to; else out.push(w);
  }
  return out;
}

/** Blender frames of the export's windows, decoded a few ahead of the one drawn and closed once passed. */
class BlenderFrames {
  private cache = new Map<string, Promise<ImageBitmap>>();
  private ready = new Map<string, ImageBitmap>();
  private static AHEAD = 6;
  constructor(private fps: number, private windows: BlenderWindow[]) {}
  private url(key: string, t: number, ahead = 0): string | null {
    const w = this.windows.find(x => x.key === key && t >= x.from - .5 / this.fps && t <= x.to + .5 / this.fps);
    if (!w) return null;
    const i = Math.round((t - w.from) * this.fps) + ahead;
    if (ahead && i >= w.frames) return null;
    return `${w.base}${String(Math.max(0, Math.min(w.frames - 1, i)) + 1).padStart(4, '0')}.png`;
  }
  private load(url: string) {
    let hit = this.cache.get(url);
    if (!hit) {
      hit = fetch(url).then(async res => {
        if (!res.ok) throw new Error(`A Blender frame is missing (${res.status}): ${url}. Render the export in Blender again.`);
        const b = await createImageBitmap(await res.blob()); this.ready.set(url, b); return b;
      });
      hit.catch(() => undefined);
      this.cache.set(url, hit);
    }
    return hit;
  }
  /** Has the frame of `key` at `t` in hand (and the next few on the way); false where no window covers it. */
  async ensure(key: string, t: number): Promise<boolean> {
    const url = this.url(key, t);
    if (!url) return false;
    for (let k = 1; k <= BlenderFrames.AHEAD; k++) { const u = this.url(key, t, k); if (u) this.load(u); }
    const keep = new Set([url, ...Array.from({ length: BlenderFrames.AHEAD }, (_, k) => this.url(key, t, k + 1)).filter(Boolean)]);
    for (const [u, b] of this.ready) if (!keep.has(u)) { b.close(); this.ready.delete(u); this.cache.delete(u); }
    await this.load(url);
    return true;
  }
  get(key: string, t: number): ImageBitmap | null { const u = this.url(key, t); return u ? this.ready.get(u) ?? null : null; }
  dispose() { for (const b of this.ready.values()) b.close(); this.ready.clear(); this.cache.clear(); }
}

/**
 * The narration as lines for a review copy, from `from` (0): the voice-over's own cues when the export has them,
 * or else each scene's script shared over the scene's time, which is what the voice-over will be timed to.
 */
function reviewLines(doc: StoryboardDoc, from: number, to: number, voiced?: Line[]): Line[] {
  if (voiced?.length) return voiced;
  return subtitleCues(doc.scenes.map(s => ({ start: s.start, seconds: durationOf(s), text: s.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' ') })), from, to);
}

/** Wrap `text` to lines no wider than `max` px in the context's font. */
function wrap(c: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** How much of a review frame the picture takes: the rest is the bands the review marks sit in, over nothing. */
const REVIEW_SCALE = 0.8;

/**
 * A review frame: the picture whole, a little smaller, with what a reviewer refers to around it rather than over
 * it: above, the scene's number and title and where in the video it is; below, the narration. So a note can say
 * "SC 12 at 4:07" and be found again, and nothing in the picture is hidden.
 */
function drawReview(c: CanvasRenderingContext2D, picture: CanvasImageSource, doc: StoryboardDoc, i: number, t: number, line: string | undefined) {
  const { width: w, height: h } = c.canvas, u = h / 1080, pw = w * REVIEW_SCALE, ph = h * REVIEW_SCALE, top = h * 0.075, pad = (w - pw) / 2;
  const scene = doc.scenes[i];
  c.save();
  c.fillStyle = '#16171a'; c.fillRect(0, 0, w, h);
  c.drawImage(picture, pad, top, pw, ph);
  c.fillStyle = '#fff'; c.textBaseline = 'middle';
  c.font = `600 ${30 * u}px Inter, system-ui, sans-serif`;
  const title = scene.title.length > 70 ? `${scene.title.slice(0, 69)}…` : scene.title;
  c.textAlign = 'left'; c.fillText(`SC ${pad2(i + 1)} · ${title}`, pad, top / 2);
  c.textAlign = 'right'; c.fillText(`${timecode(t)} / ${timecode(doc.duration)}`, pad + pw, top / 2);
  if (line) {
    c.font = `500 ${32 * u}px Inter, system-ui, sans-serif`;
    const lines = wrap(c, line, pw).slice(0, 2), lh = 42 * u, band = h - top - ph;
    c.textAlign = 'center';
    lines.forEach((l, k) => c.fillText(l, w / 2, top + ph + band / 2 + lh * (k - (lines.length - 1) / 2)));
  }
  c.restore();
}

/**
 * Motion blur: samples averaged per frame, spread back over a 180° shutter (half a frame), as Remotion's
 * CameraMotionBlur does. Every frame is a pure function of its time, so a sample is the same frame drawn earlier.
 */
const BLUR_SAMPLES = 8, SHUTTER = 0.5;

/**
 * Frames of Blender takes, fetched a few ahead of the one being encoded so the network and decoding overlap
 * with the encoder, and closed once passed so memory stays flat over a long video.
 */
class TakeFrames {
  private cache = new Map<string, { frame: number; image: Promise<ImageBitmap> }>();
  private static AHEAD = 8;

  private load(url: string, frame: number) {
    let hit = this.cache.get(url);
    if (!hit) {
      hit = {
        frame,
        image: fetch(url).then(async res => {
          if (!res.ok) throw new Error(`A frame of a Blender render is missing (${res.status}). Render the shot again.`);
          return createImageBitmap(await res.blob());
        }),
      };
      hit.image.catch(() => undefined);
      this.cache.set(url, hit);
    }
    return hit.image;
  }

  async get(shot: string, take: BlenderTake, frame: number) {
    for (const [url, hit] of this.cache) {
      if (url.includes(`/${encodeURIComponent(shot)}/`) && hit.frame >= frame - 1) continue;
      this.cache.delete(url);
      hit.image.then(b => b.close(), () => undefined);
    }
    for (let f = frame + 1; f <= Math.min(take.frames, frame + TakeFrames.AHEAD); f++) this.load(takeFrameUrl(shot, take, f), f);
    return this.load(takeFrameUrl(shot, take, frame), frame);
  }

  dispose() {
    for (const hit of this.cache.values()) hit.image.then(b => b.close(), () => undefined);
    this.cache.clear();
  }
}

export interface ExportProgress { frame: number; frames: number; fps: number; phase: 'rendering' | 'muxing' | 'recording' | 'building' | 'blender' }

/** High profile at the lowest level that fits, then Main and Baseline for encoders without High. */
const CODECS = ['avc1.640034', 'avc1.640033', 'avc1.64002a', 'avc1.4d0034', 'avc1.4d0033', 'avc1.42e034', 'avc1.42e033'];

export async function encoderConfig(width: number, height: number, fps: number, bitrate: number): Promise<VideoEncoderConfig> {
  if (typeof VideoEncoder === 'undefined') throw new Error('This browser cannot encode video (WebCodecs). Use Chrome or Edge.');
  for (const codec of CODECS) {
    for (const hardwareAcceleration of ['prefer-hardware', 'no-preference'] as const) {
      const config: VideoEncoderConfig = { codec, width, height, bitrate, framerate: fps, hardwareAcceleration, latencyMode: 'quality', bitrateMode: 'variable', avc: { format: 'annexb' } };
      if ((await VideoEncoder.isConfigSupported(config).catch(() => null))?.supported) return config;
    }
  }
  throw new Error(`This browser cannot encode H.264 at ${width}×${height}. Try a smaller size.`);
}

/** Yield to the event loop without timers, which background tabs throttle to once a second. */
export const yieldTask = () => new Promise<void>(resolve => { const ch = new MessageChannel(); ch.port1.onmessage = () => resolve(); ch.port2.postMessage(0); });

export async function exportVideo(doc: StoryboardDoc, settings: ExportSettings, { signal, onProgress }: { signal?: AbortSignal; onProgress?(p: ExportProgress): void } = {}): Promise<VideoFile> {
  const { width, height, fps, from, to, quality, shots3d } = settings;
  const config = await encoderConfig(width, height, fps, Math.round(width * height * fps * BPP[quality]));
  await Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined);
  // The pictures pic() draws (the video's logos and photos) must be in hand before the first frame.
  await loadAssetImages(doc).catch(() => undefined);
  // scenes played from their motion graph: fetched before the first frame, so none is drawn the old way
  const played = await loadMotionPlayback(doc.id, { fresh: true }).catch(() => new Map<string, MotionScene>());
  const blender = settings.blender ? new BlenderFrames(settings.blender.fps, settings.blender.windows) : null;
  if (blender) setBlenderPictures((key, t) => blender.get(key, t));
  /** Scene i's frame at `local` from Blender in hand (false: the scene has none, and draws as ever). */
  const fromBlender = async (i: number, local: number) => {
    const m = blender && played.get(doc.scenes[i].id);
    return !!m && m.played.seq.dim === '3d' && blender!.ensure(m.played.key, local + (m.played.span?.offset ?? 0));
  };
  const { id, cues } = await videoApi.start({ board: doc.id, width, height, fps, from, to, subtitles: settings.subtitles, label: settings.label, ...((settings.short || settings.clips) && { segments: settings.short?.segments ?? settings.clips }), ...(settings.short?.loop && { loop: settings.short.loop.id }),
    ...(settings.volume !== undefined && { volume: settings.volume }), music: settings.music, effects: settings.effects, ...(settings.review && { review: true }), ...(quality === 'low' && { audioKbps: SMALL_AUDIO_KBPS }), ...(settings.dub && { dub: settings.dub }) });
  const lines = settings.review ? reviewLines(doc, from, to, cues) : [];
  const reviewCanvas = Object.assign(document.createElement('canvas'), { width, height });
  const reviewPainter = reviewCanvas.getContext('2d')!;

  // What each frame is drawn on: the frame itself, or for a Short the 16:9 stage its camera moves over.
  const [FW, FH] = frameOf(doc), stage = settings.short ? stageSize(settings.short.camera, { width, height }, { width: FW, height: FH }) : { width, height };
  const { width: sw, height: sh } = stage;
  const shortCanvas = Object.assign(document.createElement('canvas'), { width, height }), shortPainter = shortCanvas.getContext('2d')!, shortScratch = document.createElement('canvas');
  const sketchCanvas = Object.assign(document.createElement('canvas'), { width: sw, height: sh });
  const sketch = sketchCanvas.getContext('2d')!;
  const takeCanvas = Object.assign(document.createElement('canvas'), { width: sw, height: sh });
  const takePainter = takeCanvas.getContext('2d')!;
  const takeFrames = new TakeFrames();
  // the scenes a board's HTML stage draws (doc.stage), photographed by the API, as the player lays the stage over them
  const stageFrames = !settings.short && doc.stage?.takes.length ? new StageFrames(doc, Math.min(3840, Math.max(640, sw)), fps) : null;
  // 3D scenes drawn at the export's own size, not the players': a 4K export at 3840 × 2160, a 1080p one at twice its
  // size and laid in smaller (QUALITY); put back as it was when the export ends
  const quality3d = { ...QUALITY };
  Object.assign(QUALITY, { supersample: 2, max: 4096 });
  const blurCanvas = Object.assign(document.createElement('canvas'), { width: sw, height: sh });
  const blurPainter = blurCanvas.getContext('2d')!;
  // The last frame encoded of the scene before, which the transition into the next scene shows.
  const heldCanvas = Object.assign(document.createElement('canvas'), { width: sw, height: sh });
  const heldPainter = heldCanvas.getContext('2d')!;
  let held = -1, last: { scene: number; source: HTMLCanvasElement } | null = null;

  /** Scene `i` at `local` seconds into it: its Blender take, or its 2D. */
  const render = async (i: number, local: number): Promise<HTMLCanvasElement> => {
    const scene = doc.scenes[i], take = shots3d ? activeTake(scene.shot) : null;
    if (take) {
      const image = await takeFrames.get(shotName(doc, i), take, takeFrame(take, local));
      takePainter.imageSmoothingQuality = 'high';
      takePainter.drawImage(image, 0, 0, sw, sh);
      return takeCanvas;
    }
    if (stageFrames?.has(scene.id)) {
      const picture = await stageFrames.get(scene.start + local);
      sketch.save();
      sketch.setTransform(1, 0, 0, 1, 0, 0);
      Object.assign(sketch, { globalAlpha: 1, globalCompositeOperation: 'source-over', filter: 'none', imageSmoothingQuality: 'high' });
      sketch.drawImage(picture, 0, 0, sw, sh);
      sketch.restore();
      return sketchCanvas;
    }
    drawSketch(sketch, doc, i, local / durationOf(scene), false, undefined, held === i ? heldCanvas : false);
    if (modelsLoading()) {
      await modelsReady();
      drawSketch(sketch, doc, i, local / durationOf(scene), false, undefined, held === i ? heldCanvas : false);
    }
    return sketchCanvas;
  };

  // Encoded bytes are sent in ~4 MB pieces, one request at a time so they arrive in order.
  let pending: Uint8Array[] = [], pendingBytes = 0, upload: Promise<unknown> = Promise.resolve(), failed: Error | null = null;
  const flush = () => {
    if (!pendingBytes) return upload;
    const body = new Uint8Array(pendingBytes);
    let at = 0;
    for (const p of pending) { body.set(p, at); at += p.length; }
    pending = []; pendingBytes = 0;
    upload = upload.then(() => failed ? undefined : videoApi.chunk(id, body)).catch(e => { failed ??= e as Error; });
    return upload;
  };
  const encoder = new VideoEncoder({
    output: chunk => {
      const bytes = new Uint8Array(chunk.byteLength);
      chunk.copyTo(bytes);
      pending.push(bytes); pendingBytes += bytes.length;
      if (pendingBytes > 4 * 1024 * 1024) flush();
    },
    error: e => { failed ??= e; },
  });
  encoder.configure(config);

  const clips = !settings.short && settings.clips?.length ? settings.clips : null;
  const frames = Math.max(1, Math.round((settings.short ? shortDuration(settings.short.segments) : clips ? shortDuration(clips) : to - from) * fps));
  /** Board time of the export's n-th frame: from on, or for a sample through its clips one after another. */
  const boardTime = (n: number) => {
    if (!clips) return from + n / fps;
    let rest = n / fps;
    for (const g of clips) { if (rest < g.to - g.from) return g.from + rest; rest -= g.to - g.from; }
    return clips[clips.length - 1].to - .5 / fps;
  };
  // A Short is drawn as its preview draws it: its stretches, through its camera.
  const shortFrames = settings.short && new ShortFrames(doc, settings.short.segments);
  const loopSeam = shortFrames && settings.short?.loop?.blend ? new LoopSeam(shortFrames, settings.short.camera, shortDuration(settings.short.segments), settings.short.loop.blend) : null;
  const started = performance.now();
  try {
    for (let n = 0; n < frames; n++) {
      if (signal?.aborted) throw new DOMException('Export cancelled.', 'AbortError');
      if (failed) throw failed;
      let source: HTMLCanvasElement;
      if (shortFrames) {
        shortFrames.draw(sketch, n / fps);
        drawShortFrame(shortPainter, sketchCanvas, windowAt(settings.short!.camera, n / fps, stage), shortScratch);
        loopSeam?.over(shortPainter, sketchCanvas, shortScratch, n / fps);
        source = shortCanvas;
      } else {
        const t = Math.min(boardTime(n), doc.duration - 0.001);
        const i = sceneAt(doc, t), scene = doc.scenes[i], local = t - scene.start;
        if (last && last.scene !== i) { heldPainter.drawImage(last.source, 0, 0, sw, sh); held = i; }
        const rendered = await fromBlender(i, local);
        // a stage scene is photographed once a frame: the stage page moves as it was drawn to
        if (settings.motionBlur && !rendered && !(shots3d && activeTake(scene.shot)) && !stageFrames?.has(scene.id)) {
          // A running mean: each sample over the ones before at 1/(k+1). Samples stay inside the scene.
          blurPainter.clearRect(0, 0, sw, sh);
          for (let k = 0; k < BLUR_SAMPLES; k++) {
            blurPainter.globalAlpha = 1 / (k + 1);
            blurPainter.drawImage(await render(i, Math.max(0, local - SHUTTER / fps * k / BLUR_SAMPLES)), 0, 0, sw, sh);
          }
          blurPainter.globalAlpha = 1;
          source = blurCanvas;
        } else source = await render(i, local);
        // The transition into the next scene holds the picture, never the review marks drawn over it.
        last = { scene: i, source };
        if (settings.review) {
          const at = n / fps;
          drawReview(reviewPainter, source, doc, i, t, lines.find(l => at >= l.start && at < l.end)?.text);
          source = reviewCanvas;
        }
      }
      const frame = new VideoFrame(source, { timestamp: Math.round(n * 1e6 / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(frame, { keyFrame: n % (fps * (quality === 'low' ? 5 : 2)) === 0 });
      frame.close();
      // Keep a few frames in flight: the encoder runs alongside the next render, but memory stays flat.
      while (encoder.encodeQueueSize > 6) await new Promise(resolve => encoder.addEventListener('dequeue', resolve, { once: true }));
      if (n % 8 === 0) {
        onProgress?.({ frame: n, frames, fps: n / Math.max(0.001, (performance.now() - started) / 1000), phase: 'rendering' });
        await yieldTask();
      }
    }
    await encoder.flush();
    await flush();
    if (failed) throw failed;
    onProgress?.({ frame: frames, frames, fps: frames / ((performance.now() - started) / 1000), phase: 'muxing' });
    return await videoApi.finish(id);
  } catch (e) {
    await videoApi.cancel(id).catch(() => undefined);
    throw e;
  } finally {
    if (encoder.state !== 'closed') encoder.close();
    takeFrames.dispose();
    stageFrames?.dispose();
    if (blender) { setBlenderPictures(null); blender.dispose(); }
    Object.assign(QUALITY, quality3d);
  }
}
