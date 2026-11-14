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
//   screen while they are drawn again.
import { motionGeneration } from '../mg/playback.ts';
import { assetGeneration } from '../storyboard/asset-images.ts';
import { drawSketch } from '../storyboard/sketches/index.ts';
import { durationOf, sceneAt, type StoryboardDoc } from '../storyboard/types.ts';

/** Pictures kept at most: about 37 MB at 117 × 66 device px, every frame of a minute at the closest zoom and more. */
const KEEP = 1200;
/** The longest a run of drawing holds the page when there is no idle time to say (ms). */
const SLICE = 8;
/** How long the view must rest before pictures are drawn (ms). */
const SETTLE = 140;
/** Seconds into a scene a picture is drawn with the scene before's last frame in hand (a transition in runs this long at most). */
const HELD_FOR = 3;

const canvas = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export class FrameStrip {
  private board: StoryboardDoc | null = null;
  /** What else the pictures show: the chosen takes and their models, and the pictures pic() draws. */
  private content = '';
  /** Which board the pictures were drawn from: bumped when the board changes, so they are drawn again. */
  private gen = 0;
  private size = '';
  private w = 0;
  private h = 0;
  private fps = 24;
  private pictures = new Map<number, { image: HTMLCanvasElement; gen: number }>();
  /** Each scene's last frame, at the pictures' size, for the cut into the scene after it. */
  private held = new Map<number, HTMLCanvasElement>();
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
    const content = `${motionGeneration()}|${assetGeneration()}`;
    if (board !== this.board || content !== this.content) { this.board = board; this.content = content; this.held.clear(); this.gen++; }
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
    this.wanted = this.board ? frames.filter(f => this.pictures.get(f)?.gen !== this.gen) : [];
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

  private schedule() {
    const wait = this.movedAt + SETTLE - performance.now();
    if (wait > 0) { this.pendingKind = 'timer'; this.pending = window.setTimeout(() => { this.pending = 0; this.schedule(); }, wait); return; }
    if (typeof requestIdleCallback === 'function') { this.pendingKind = 'idle'; this.pending = requestIdleCallback(d => this.work(d)); }
    else { this.pendingKind = 'timer'; this.pending = window.setTimeout(() => this.work(), 16); }
  }

  /** Frame `f` drawn into `image`: its scene at that moment, with the scene before's last frame near the scene's start. */
  private draw(image: HTMLCanvasElement, f: number) {
    const doc = this.board!, t = Math.min(Math.max(0, f / this.fps), doc.duration - 0.001), i = sceneAt(doc, t), scene = doc.scenes[i];
    const local = t - scene.start;
    let before: HTMLCanvasElement | false = false;
    if (i > 0 && local < HELD_FOR) {
      before = this.held.get(i - 1) ?? false;
      if (!before) { before = canvas(this.w, this.h); drawSketch(before.getContext('2d')!, doc, i - 1, 1); this.held.set(i - 1, before); }
    }
    drawSketch(image.getContext('2d')!, doc, i, local / durationOf(scene), false, undefined, before);
  }

  private work(deadline?: IdleDeadline) {
    this.pending = 0;
    if (this.holding || !this.board) return;
    // the view moved again since this was asked for: wait for it to rest
    if (performance.now() - this.movedAt < SETTLE) { this.schedule(); return; }
    const started = performance.now();
    let drew = 0;
    // at least one picture a turn, so a busy page still fills the lane, then as many as the idle time allows
    while (this.wanted.length && (!drew || (deadline ? deadline.timeRemaining() > 2 : performance.now() - started < SLICE))) {
      const f = this.wanted.shift()!, had = this.pictures.get(f);
      const image = had?.image ?? canvas(this.w, this.h);
      try { this.draw(image, f); } catch { /* a scene that cannot draw stays blank here; the player says why */ }
      this.pictures.delete(f);
      this.pictures.set(f, { image, gen: this.gen });
      drew++;
    }
    // the oldest drawn first, out of view
    for (const f of this.pictures.keys()) {
      if (this.pictures.size <= KEEP) break;
      if (!this.shown.has(f)) this.pictures.delete(f);
    }
    if (drew) this.onDrawn();
    if (this.wanted.length) this.schedule();
    else if (drew) this.onDone?.();
  }
}
