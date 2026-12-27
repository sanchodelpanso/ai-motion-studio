// A board's HTML stage (doc.stage) as pictures for the video export: a page cannot draw another page into its canvas,
// so the API photographs the stage in its own browser (POST …/stage/frames, tools/stage-frames.ts) a batch at a time,
// and the export draws each picture where the player lays the stage over the frame. The next batch is asked for
// while the one before is drawn and encoded, so the export rarely waits on it.
import { apiFetch, serverError } from '../api-fetch.ts';
import { readUI } from './ui-state.tsx';
import { durationOf, type StoryboardDoc } from './types.ts';

/** Frames per call (the route takes at most 30). */
const BATCH = 15;

/** The stage take the player plays for this board: the one picked in the frame ("Stage take"), else the first. */
export function playedStageTake(doc: StoryboardDoc): string | undefined {
  const takes = doc.stage?.takes ?? [];
  const picked = readUI(doc.id, 'stage-take', takes[0]?.id ?? '');
  return (takes.find(t => t.id === picked) ?? takes[0])?.id;
}

export class StageFrames {
  private frames = new Map<number, Promise<ImageBitmap>>();
  private readonly take: string | undefined;
  /** Where the last scene the stage draws ends: nothing after it is asked for. */
  private readonly end: number;
  constructor(private readonly doc: StoryboardDoc, private readonly width: number, private readonly fps: number, take?: string) {
    this.take = take ?? playedStageTake(doc);
    this.end = Math.max(0, ...doc.scenes.filter(s => this.has(s.id)).map(s => s.start + durationOf(s)));
  }

  /** Whether the stage draws scene `id`. */
  has(id: string) { return !!this.doc.stage?.scenes.includes(id); }

  /** The stage at `t` seconds on the video's clock (the board's time, as the player seeks it). */
  async get(t: number): Promise<ImageBitmap> {
    const k = this.key(t);
    if (!this.frames.has(k)) this.ask(t);
    // the batch after this one, asked for once this one is under way
    const ahead = t + BATCH / this.fps;
    if (!this.frames.has(this.key(ahead))) this.ask(ahead);
    const picture = await this.frames.get(k)!;
    // pictures from before this one are done with
    for (const [j, p] of this.frames) if (j < k) { this.frames.delete(j); void p.then(b => b.close(), () => undefined); }
    return picture;
  }

  dispose() {
    for (const p of this.frames.values()) void p.then(b => b.close(), () => undefined);
    this.frames.clear();
  }

  /** Frame times are keyed to a tenth of a millisecond, so `from + n / fps` and `t + k / fps` meet. */
  private key(t: number) { return Math.round(t * 1e4); }

  private ask(from: number) {
    const times: number[] = [];
    for (let k = 0; k < BATCH; k++) {
      const t = from + k / this.fps;
      if (k > 0 && t >= this.end) break;
      if (!this.frames.has(this.key(t))) times.push(t);
    }
    if (!times.length) return;
    const batch = apiFetch(`/api/storyboards/${encodeURIComponent(this.doc.id)}/stage/frames`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ times, width: this.width, ...(this.take && { take: this.take }) }),
    }).then(async res => {
      if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? serverError(res));
      return (await res.json() as { frames: string[] }).frames;
    });
    times.forEach((t, i) => {
      const picture = batch.then(async frames => createImageBitmap(await (await fetch(frames[i])).blob()));
      picture.catch(() => undefined);
      this.frames.set(this.key(t), picture);
    });
  }
}
