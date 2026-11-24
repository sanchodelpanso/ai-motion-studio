// Plays a Blender export while it renders: the frames Blender has finished are in a fragmented MP4 that
// render-take.ts streams them into (ffmpeg, one file per take window), and the browser plays that file as it grows
// through Media Source Extensions, one window after another on one timeline. Silent (the sound is the last stage).

/** The H.264 profile and level render-take asks of ffmpeg (High, 5.1). */
const MIME = 'video/mp4; codecs="avc1.640033"';
/** A pull is at most this many bytes, so a long finished window does not arrive as one piece. */
const PULL = 8 << 20;
/** Appended no further ahead of the playhead than this (seconds): the source buffer has a size limit. */
const AHEAD = 60;

export interface LiveWindow { key: string; frames: number; ready: number; done: boolean; live: string | null }
export interface LiveJob { id: string; state: string; fps: number; engine: string; motionBlur: boolean; windows: LiveWindow[] }

/** How many bytes of `b` are whole boxes up to the last init (moov) or media (mdat) box: what can be appended as it is. */
export function wholeBoxes(b: Uint8Array): number {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let at = 0, cut = 0;
  while (at + 8 <= b.length) {
    const size = v.getUint32(at), type = String.fromCharCode(b[at + 4], b[at + 5], b[at + 6], b[at + 7]);
    if (size < 8 || at + size > b.length) break;   // (a 64-bit size is never written by ffmpeg's fragments)
    at += size;
    if (type === 'moov' || type === 'mdat') cut = at;
  }
  return cut;
}

export class LiveFeed {
  readonly url: string;
  private ms = new MediaSource();
  private sb: SourceBuffer | null = null;
  private opened: Promise<void>;
  private off: number[] = [];
  private at = 0;
  private chain: Promise<void> = Promise.resolve();
  private dead = false;
  private frames: number[];

  constructor(private fps: number, windows: LiveWindow[], private now: () => number) {
    this.frames = windows.map(w => w.frames);
    this.url = URL.createObjectURL(this.ms);
    this.opened = new Promise(ok => this.ms.addEventListener('sourceopen', () => {
      if (!MediaSource.isTypeSupported(MIME)) throw new Error('This browser cannot play H.264 as it arrives.');
      this.sb = this.ms.addSourceBuffer(MIME);
      this.ms.duration = windows.reduce((t, w) => t + w.frames, 0) / fps;
      ok();
    }, { once: true }));
  }

  /** The job as it stands now: append what has arrived since. */
  update(job: LiveJob) { this.chain = this.chain.then(() => this.step(job)).catch(() => undefined); }

  dispose() { this.dead = true; URL.revokeObjectURL(this.url); }

  private async step(job: LiveJob) {
    await this.opened;
    while (!this.dead && this.at < job.windows.length) {
      const w = job.windows[this.at];
      if (!w.live) return;
      const buffered = this.sb!.buffered, end = buffered.length ? buffered.end(buffered.length - 1) : 0;
      if (end - this.now() > AHEAD) return;
      const got = await this.pull(w);
      if (got) continue;   // (more may be waiting: a long window comes in pieces)
      if (!w.done) return;
      this.at++;   // a finished window with nothing more to give: the next one
    }
    if (!this.dead && this.at >= job.windows.length && job.state === 'done' && this.ms.readyState === 'open') this.ms.endOfStream();
  }

  /** The next whole fragments of window `w`, appended at its place on the timeline; how many bytes. */
  private async pull(w: LiveWindow): Promise<number> {
    const k = this.at, from = this.off[k] ?? 0;
    const res = await fetch(w.live!, { headers: { Range: `bytes=${from}-${from + PULL - 1}` }, cache: 'no-store' });
    if (res.status === 416 || !res.ok) return 0;
    const bytes = new Uint8Array(await res.arrayBuffer()), cut = wholeBoxes(bytes);
    if (!cut) return 0;
    const sb = this.sb!;
    if (from === 0) sb.timestampOffset = (this.windowsBefore(k)) / this.fps;
    await new Promise<void>((ok, bad) => {
      sb.addEventListener('updateend', () => ok(), { once: true });
      sb.addEventListener('error', () => bad(new Error('The live video could not be appended.')), { once: true });
      sb.appendBuffer(bytes.subarray(0, cut));
    });
    this.off[k] = from + cut;
    return cut;
  }

  /** The frames of the windows before window k (their length on the timeline). */
  private windowsBefore(k: number) { return this.frames.slice(0, k).reduce((t, n) => t + n, 0); }
}
