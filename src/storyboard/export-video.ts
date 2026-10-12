// Renders a storyboard to video, frame by frame rather than in real time: each frame is the shot's Blender render
// where it has one, its 3D scene where one is built, or else the 2D animatic, encoded to H.264 on the GPU with WebCodecs and streamed to the dev server, which
// muxes it with the voice-over into an MP4. Nothing drops, and the tab can sit in the background meanwhile.
import { sample, type Compiled } from '../engine/index.ts';
import { SceneRenderer } from '../render/SceneRenderer.ts';
import { videoApi, type VideoFile, type VideoRequest } from '../voice/api.ts';
import { SKETCH_FONTS, drawSketch } from './sketches/index.ts';
import { activeTake, durationOf, sceneAt, shotName, takeFrame, takeFrameUrl, type BlenderTake, type StoryboardDoc } from './types.ts';

export type VideoQuality = 'draft' | 'standard' | 'high';
/** Bits per pixel per frame: flat animatic colours need little, 3D finish and grain more. */
const BPP: Record<VideoQuality, number> = { draft: 0.05, standard: 0.1, high: 0.18 };

export interface ExportSettings extends Omit<VideoRequest, 'board'> {
  quality: VideoQuality;
  /** Use the built 3D shots; the animatic fills in where a scene has none. Off: the animatic throughout. */
  shots3d: boolean;
  /** Draw each shot's own captions into the picture. */
  captions: boolean;
  /** Blur what moves, as a film camera's shutter does: the 2D and the 3D scenes (a Blender render keeps its own). */
  motionBlur?: boolean;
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

export interface ExportProgress { frame: number; frames: number; fps: number; phase: 'rendering' | 'muxing' }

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

export async function exportVideo(doc: StoryboardDoc, compiled: (Compiled | null)[], settings: ExportSettings, { signal, onProgress }: { signal?: AbortSignal; onProgress?(p: ExportProgress): void } = {}): Promise<VideoFile> {
  const { width, height, fps, from, to, quality, shots3d, captions } = settings;
  const config = await encoderConfig(width, height, fps, Math.round(width * height * fps * BPP[quality]));
  await Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined);
  const { id } = await videoApi.start({ board: doc.id, width, height, fps, from, to, subtitles: settings.subtitles, label: settings.label,
    ...(settings.volume !== undefined && { volume: settings.volume }), music: settings.music, effects: settings.effects });

  const sketchCanvas = Object.assign(document.createElement('canvas'), { width, height });
  const sketch = sketchCanvas.getContext('2d')!;
  const glCanvas = document.createElement('canvas');
  let renderer: SceneRenderer | null = null, loaded: Compiled | null = null;
  const takeCanvas = Object.assign(document.createElement('canvas'), { width, height });
  const takePainter = takeCanvas.getContext('2d')!;
  const takeFrames = new TakeFrames();
  const blurCanvas = Object.assign(document.createElement('canvas'), { width, height });
  const blurPainter = blurCanvas.getContext('2d')!;
  // The last frame encoded of the scene before, which the transition into the next scene shows.
  const heldCanvas = Object.assign(document.createElement('canvas'), { width, height });
  const heldPainter = heldCanvas.getContext('2d')!;
  let held = -1, last: { scene: number; source: HTMLCanvasElement } | null = null;

  /** Scene `i` at `local` seconds into it: its Blender take, its 3D scene, or its 2D. */
  const render = async (i: number, local: number): Promise<HTMLCanvasElement> => {
    const scene = doc.scenes[i], take = shots3d ? activeTake(scene.shot) : null, c = shots3d && !take ? compiled[i] : null;
    if (take) {
      const image = await takeFrames.get(shotName(doc, i), take, takeFrame(take, local));
      takePainter.imageSmoothingQuality = 'high';
      takePainter.drawImage(image, 0, 0, width, height);
      return takeCanvas;
    }
    if (c) {
      if (!renderer) {
        renderer = new SceneRenderer(glCanvas, { preserveDrawingBuffer: true });
        renderer.setSize(width, height, 1);
      }
      if (c !== loaded) { renderer.load(c); loaded = c; renderer.apply(sample(c, Math.min(local, c.duration)), { sceneCamera: true }); await renderer.whenLoaded(); }
      renderer.apply(sample(c, Math.min(local, c.duration)), { sceneCamera: true });
      renderer.render(undefined, { captions });
      return glCanvas;
    }
    drawSketch(sketch, doc, i, local / durationOf(scene), false, undefined, held === i ? heldCanvas : false);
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

  const frames = Math.max(1, Math.round((to - from) * fps));
  const started = performance.now();
  try {
    for (let n = 0; n < frames; n++) {
      if (signal?.aborted) throw new DOMException('Export cancelled.', 'AbortError');
      if (failed) throw failed;
      const t = Math.min(from + n / fps, doc.duration - 0.001);
      const i = sceneAt(doc, t), scene = doc.scenes[i], local = t - scene.start;
      if (last && last.scene !== i) { heldPainter.drawImage(last.source, 0, 0, width, height); held = i; }
      let source: HTMLCanvasElement;
      if (settings.motionBlur && !(shots3d && activeTake(scene.shot))) {
        // A running mean: each sample over the ones before at 1/(k+1). Samples stay inside the scene.
        blurPainter.clearRect(0, 0, width, height);
        for (let k = 0; k < BLUR_SAMPLES; k++) {
          blurPainter.globalAlpha = 1 / (k + 1);
          blurPainter.drawImage(await render(i, Math.max(0, local - SHUTTER / fps * k / BLUR_SAMPLES)), 0, 0, width, height);
        }
        blurPainter.globalAlpha = 1;
        source = blurCanvas;
      } else source = await render(i, local);
      last = { scene: i, source };
      const frame = new VideoFrame(source, { timestamp: Math.round(n * 1e6 / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(frame, { keyFrame: n % (fps * 2) === 0 });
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
    // Made inside render(), which the compiler does not follow.
    (renderer as SceneRenderer | null)?.dispose();
    takeFrames.dispose();
  }
}
