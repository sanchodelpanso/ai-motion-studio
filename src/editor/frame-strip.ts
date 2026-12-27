// The pictures on the timeline's Frames lane: the board's frame at the start of each run of frames the lane shows
// (every frame, zoomed all the way in), drawn as the exporter draws it (drawSketch: its scene in the look the video
// plays in, the scene before's last frame in hand for a cut that opens on it).
//
// Zooming must stay quick, so the pictures are cached and drawn as little as possible:
// - runs are powers of two frames (timeline-math stripStep), so every zoom level's frames are among a closer level's:
//   zoomed out, every picture is one already drawn; zoomed in, a picture not drawn yet shows the nearest one drawn at
//   a level further out (get) until its own is in;
// - nothing is drawn while the view is still moving (a pinch, a wheel run): only once it has rested SETTLE ms;
// - the scene before's last frame, which a cut into a scene opens on, is drawn once per scene and only for pictures
//   near a scene's start (HELD_FOR), not for every picture of the scene;
// - up to KEEP pictures are kept, the ones in view never let go;
// - a board that changes (an edit, a new drawing, its takes or models or pictures arriving) keeps its pictures on
//   screen while they are drawn again, and only those of the scenes that changed (each is kept with what it shows:
//   contentOf): a take saved by a run had every scene's world built again for pictures that came out the same;
// - one picture at a time, PAUSE apart: the idle time the page reports is its own, not the GPU's, which was handed a
//   frame with all its shadows for each and fell behind (2026-12-01).
import { motionContent, motionGeneration } from '../mg/playback.ts';
import { modelsLoading } from '../mg/render3d.ts';
import { assetGeneration } from '../storyboard/asset-images.ts';
import { drawSketch } from '../storyboard/sketches/index.ts';
import { durationOf, frameOf, sceneAt, type StoryboardDoc } from '../storyboard/types.ts';

/** Pictures kept at most: about 37 MB at 117 × 66 device px, every frame of a minute at the closest zoom and more. */
const KEEP = 1200;
/** How long the view must rest before pictures are drawn (ms). */
const SETTLE = 200;
/** Between two pictures (ms), and before looking again whether the models a picture is missing have come. */
const PAUSE = 40, MODELS = 300;
/** Seconds into a scene a picture is drawn with the scene before's last frame in hand (a transition in runs this long at most). */
const HELD_FOR = 3;

/** What a picture drawn before its models had come shows. */
const LOADING = '(loading)';

const canvas = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export class FrameStrip {
  private board: StoryboardDoc | null = null;
  /** What else the pictures show: the pictures pic() draws, and for scenes that play no graph the board itself. */
  private content = '';
  /** Which board the scenes that play no graph were drawn from: bumped when the board changes. */
  private gen = 0;
  /** Each scene's content, worked out once for each state of the board and its takes. */
  private contents = new Map<number, string>();
  private contentsAt = '';
  private size = '';
  private w = 0;
  private h = 0;
  private fps = 24;
  private pictures = new Map<number, { image: HTMLCanvasElement; of: string }>();
  /** Each scene's last frame, at the pictures' size, for the cut into the scene after it. */
  private held = new Map<number, { image: HTMLCanvasElement; of: string }>();
  private wanted: number[] = [];
  private shown = new Set<number>();
  private shownKey = '';
  private movedAt = 0;
  private pending = 0;
  private pendingKind: 'idle' | 'timer' = 'timer';
  private holding = false;

  /**
   * `onDrawn` after each run of pictures drawn (to paint them); `onDone` once every picture asked for is drawn: the
   * scenes' worlds were last posed for a picture, so the player draws its own frame again.
   */
  constructor(private onDrawn: () => void, private onDone?: () => void) {}

  /** The board to draw (null: none), a picture `w` × `h` device px, at `fps` frames a second. */
  set(board: StoryboardDoc | null, w: number, h: number, fps: number) {
    const size = `${w}x${h}@${fps}`;
    if (size !== this.size) { this.pictures.clear(); this.held.clear(); this.size = size; this.w = w; this.h = h; this.fps = fps; }
    const content = `${assetGeneration()}`;
    if (board !== this.board || content !== this.content) { this.board = board; this.content = content; this.gen++; }
  }

  /** What scene `i`'s pictures show: its take, or for a scene that plays no graph, the board as it is. */
  private contentOf(i: number): string {
    const now = `${this.gen}|${motionGeneration()}`;
    if (now !== this.contentsAt) { this.contentsAt = now; this.contents.clear(); }
    let c = this.contents.get(i);
    if (c === undefined) {
      const doc = this.board!, s = doc.scenes[i], motion = motionContent(doc.id, s.id);
      c = motion === null ? `${s.id}|${this.gen}` : `${s.id}|${motion}|${this.content}|${durationOf(s).toFixed(3)}|${s.dubClock ? JSON.stringify(s.dubClock) : ''}|${frameOf(doc).join('x')}`;
      this.contents.set(i, c);
    }
    return c;
  }
  /** What frame `f`'s picture shows: its scene at that moment, and near its start the scene before (a transition in). */
  private of(f: number): string {
    const { i, local } = this.at(f);
    return `${local.toFixed(3)}|${this.contentOf(i)}${i > 0 && local < HELD_FOR ? `|${this.contentOf(i - 1)}` : ''}`;
  }
  private at(f: number) {
    const doc = this.board!, t = Math.min(Math.max(0, f / this.fps), doc.duration - 0.001), i = sceneAt(doc, t);
    return { i, local: t - doc.scenes[i].start };
  }

  /**
   * Frame `frame`'s picture as last drawn (perhaps from the board before a change); not drawn yet, the nearest picture
   * drawn at a level further out (the frame at or before it on runs of 2n, 4n… frames), so zooming in shows something
   * at once. `n` is the run it stands for.
   */
  get(frame: number, n = 1): HTMLCanvasElement | undefined {
    const own = this.pictures.get(frame);
    if (own) return own.image;
    for (let k = n * 2; k <= 1 << 15; k *= 2) { const near = this.pictures.get(Math.floor(frame / k) * k); if (near) return near.image; }
    return undefined;
  }

  /**
   * The frames to draw, in the order wanted (the ones in view first); each asked for again replaces the last ask.
   * `shown` are the ones in view: never let go to make room. A view that changed waits SETTLE ms to be drawn.
   */
  want(frames: number[], shown: number[]) {
    const key = `${shown[0]}:${shown.length}:${shown[1] ?? ''}`;
    if (key !== this.shownKey) { this.shownKey = key; this.movedAt = performance.now(); }
    this.shown = new Set(shown);
    this.wanted = this.board ? frames.filter(f => this.pictures.get(f)?.of !== this.of(f)) : [];
    if (this.wanted.length && !this.pending && !this.holding) this.schedule();
  }

  /** Held while the video plays: a 3D picture drawn then would cost the player frames. Let go, it carries on. */
  hold(on: boolean) {
    if (on === this.holding) return;
    this.holding = on;
    if (!on && this.wanted.length && !this.pending) this.schedule();
  }

  dispose() {
    this.cancel();
    this.pictures.clear();
    this.held.clear();
    this.wanted = [];
  }

  private cancel() {
    if (this.pending) (this.pendingKind === 'idle' ? cancelIdleCallback(this.pending) : clearTimeout(this.pending));
    this.pending = 0;
  }

  private schedule(after = 0) {
    const wait = Math.max(after, this.movedAt + SETTLE - performance.now());
    if (wait > 0) { this.pendingKind = 'timer'; this.pending = window.setTimeout(() => { this.pending = 0; this.schedule(); }, wait); return; }
    if (typeof requestIdleCallback === 'function') { this.pendingKind = 'idle'; this.pending = requestIdleCallback(() => this.work()); }
    else { this.pendingKind = 'timer'; this.pending = window.setTimeout(() => this.work(), 16); }
  }

  /** Frame `f` drawn into `image`: its scene at that moment, with the scene before's last frame near the scene's start. */
  private draw(image: HTMLCanvasElement, f: number) {
    const doc = this.board!, { i, local } = this.at(f), scene = doc.scenes[i];
    let before: HTMLCanvasElement | false = false;
    if (i > 0 && local < HELD_FOR) {
      const of = this.contentOf(i - 1), had = this.held.get(i - 1);
      if (had?.of === of) before = had.image;
      else {
        before = canvas(this.w, this.h); drawSketch(before.getContext('2d')!, doc, i - 1, 1);
        if (!modelsLoading()) this.held.set(i - 1, { image: before, of });
      }
    }
    drawSketch(image.getContext('2d')!, doc, i, local / durationOf(scene), false, undefined, before);
  }

  private work() {
    this.pending = 0;
    if (this.holding || !this.board) return;
    // the view moved again since this was asked for: wait for it to rest
    if (performance.now() - this.movedAt < SETTLE) { this.schedule(); return; }
    const f = this.wanted[0];
    if (f === undefined) return;
    const had = this.pictures.get(f);
    // drawn while its models were on their way: again once they have come, not over and over until then
    if (had?.of === LOADING && modelsLoading()) { this.schedule(MODELS); return; }
    this.wanted.shift();
    const of = this.of(f), image = had?.image ?? canvas(this.w, this.h);
    try { this.draw(image, f); } catch { /* a scene that cannot draw stays blank here; the player says why */ }
    const missing = modelsLoading();
    this.pictures.delete(f);
    this.pictures.set(f, { image, of: missing ? LOADING : of });
    if (missing) this.wanted.unshift(f);
    // the oldest drawn first, out of view
    for (const k of this.pictures.keys()) {
      if (this.pictures.size <= KEEP) break;
      if (!this.shown.has(k)) this.pictures.delete(k);
    }
    this.onDrawn();
    if (this.wanted.length) this.schedule(PAUSE);
    else this.onDone?.();
  }
}
