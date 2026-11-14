// The pictures on the timeline's Frames lane: the board's frame at the start of each run of frames the lane shows
// (every frame, zoomed all the way in), drawn as the exporter draws it (BoardFrames: its scene in the look the video
// plays in, the scene before's last frame in hand for a cut that opens on it). They are drawn between other work, the
// ones in view first, and kept, so scrolling and zooming back costs nothing. A board that changes (an edit, a new
// drawing, its takes or models or pictures arriving after the first pictures were drawn) keeps its pictures on screen
// while they are drawn again.
import { motionGeneration } from '../mg/playback.ts';
import { assetGeneration } from '../storyboard/asset-images.ts';
import { BoardFrames } from '../storyboard/shorts-render.ts';
import type { StoryboardDoc } from '../storyboard/types.ts';

/** Pictures kept at most: about 26 MB at 156 × 88 device px, several screens of them. */
const KEEP = 480;
/** The longest a run of drawing holds the page when there is no idle time to say (ms). */
const SLICE = 8;

export class FrameStrip {
  private frames: BoardFrames | null = null;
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
  private wanted: number[] = [];
  private shown = new Set<number>();
  private pending = 0;
  private idle = false;
  private held = false;

  /**
   * `onDrawn` after each run of pictures drawn (to paint them); `onDone` once every picture asked for is drawn: the
   * scenes' worlds were last posed for a picture, so the player draws its own frame again.
   */
  constructor(private onDrawn: () => void, private onDone?: () => void) {}

  /** Held while the video plays: a 3D picture drawn then would cost the player frames. Let go, it carries on. */
  hold(on: boolean) {
    if (on === this.held) return;
    this.held = on;
    if (!on && this.wanted.length && !this.pending) this.schedule();
  }

  /** The board to draw (null: none), a picture `w` × `h` device px, at `fps` frames a second. */
  set(board: StoryboardDoc | null, w: number, h: number, fps: number) {
    const size = `${w}x${h}@${fps}`;
    if (size !== this.size) { this.pictures.clear(); this.size = size; this.w = w; this.h = h; this.fps = fps; }
    const content = `${motionGeneration()}|${assetGeneration()}`;
    if (board !== this.board || content !== this.content) { this.board = board; this.content = content; this.frames = board && new BoardFrames(board); this.gen++; }
  }

  /** Frame `frame`'s picture, as last drawn (perhaps from the board before a change), if it has been. */
  get(frame: number): HTMLCanvasElement | undefined { return this.pictures.get(frame)?.image; }

  /**
   * The frames to draw, in the order wanted (the ones in view first); each asked for again replaces the last ask.
   * `shown` are the ones in view: never let go to make room.
   */
  want(frames: number[], shown: number[]) {
    this.shown = new Set(shown);
    this.wanted = this.board ? frames.filter(f => this.pictures.get(f)?.gen !== this.gen) : [];
    if (this.wanted.length && !this.pending && !this.held) this.schedule();
  }

  dispose() {
    if (this.pending) (this.idle ? cancelIdleCallback(this.pending) : clearTimeout(this.pending));
    this.pending = 0;
    this.pictures.clear();
    this.wanted = [];
  }

  private schedule() {
    this.idle = typeof requestIdleCallback === 'function';
    this.pending = this.idle ? requestIdleCallback(d => this.work(d)) : window.setTimeout(() => this.work(), 16);
  }

  private work(deadline?: IdleDeadline) {
    this.pending = 0;
    if (this.held) return;
    const started = performance.now();
    let drew = 0;
    // at least one picture a turn, so a busy page still fills the lane, then as many as the idle time allows
    while (this.wanted.length && this.frames && (!drew || (deadline ? deadline.timeRemaining() > 2 : performance.now() - started < SLICE))) {
      const f = this.wanted.shift()!, had = this.pictures.get(f);
      const image = had?.image ?? Object.assign(document.createElement('canvas'), { width: this.w, height: this.h });
      try { this.frames.draw(image.getContext('2d')!, f / this.fps); } catch { /* a scene that cannot draw stays blank here; the player says why */ }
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
