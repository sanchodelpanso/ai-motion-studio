// The lesson's spoken lines (Lesson.audio): loaded with the lesson, played one at a time. A line plays on a clock of its
// own, so its words light up on time whether it is heard or not: muted, or before the browser lets sound play, it runs
// silently and its subtitles still say it. The sound itself is an <audio> element (its pitch kept when played slow);
// the file is decoded once too, for its waveform. Word times come from the line (forced-aligned when it was spoken),
// or are estimated from where the speech is in the file. A recording of the lesson (lesson-record-page.ts) is told of each
// line as it starts and as it is cut (`tap`), and mixes the files into a track of its own.
import { performance, requestAnimationFrame, cancelAnimationFrame, lessonClock } from './clock.ts';
import type { Line } from './types.ts';

export interface Playing { id: string; rate: number; stop(): void }
type Tick = (t: number, seconds: number) => void;
type Current = { id: string; el: HTMLAudioElement | null; raf: number; t0: number; rate: number; done: boolean; tick?: Tick; end?: () => void };

export class Voice {
  private readonly els = new Map<string, HTMLAudioElement>();
  private readonly bufs = new Map<string, AudioBuffer>();
  private readonly times = new Map<string, [number, number][]>();
  private current: Current | null = null;
  /** How many lines were started, heard or silent (for checks). */
  readonly played: Record<string, number> = {};
  /** Told of each line as it starts (its rate) and as it is cut short (a recording of the lesson). */
  tap: ((e: { id: string; rate: number } | { stop: string }) => void) | null = null;

  constructor(readonly lines: Record<string, Line>, private readonly root: URL, private readonly muted: () => boolean) {
    this.unheard = lessonClock.listen(() => this.sync());
  }
  private readonly unheard: () => void;

  /** The line's sound held to the lesson's clock (the studio's pause, speed and seek): stopped, or on from its moment. */
  private sync() {
    const c = this.current;
    if (!c?.el) return;
    if (!lessonClock.running) { c.el.pause(); return; }
    c.el.playbackRate = c.rate * lessonClock.rate;
    c.el.currentTime = Math.max(0, (performance.now() - c.t0) / 1000 * c.rate);
    if (c.el.paused) void c.el.play().catch(() => { if (this.current === c) c.el = null; });
  }

  /** Every line's file fetched and decoded (for waveforms), and an element made ready to play it. */
  async load() {
    const AC = typeof OfflineAudioContext === 'function' ? OfflineAudioContext : null;
    await Promise.all(Object.entries(this.lines).map(async ([id, line]) => {
      const url = new URL(line.file, this.root).href, el = new Audio();
      el.preload = 'auto'; el.src = url;
      (el as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
      this.els.set(id, el);
      if (!AC) return;
      try {
        const bytes = await (await fetch(url)).arrayBuffer();
        this.bufs.set(id, await new AC(1, 1, 24000).decodeAudioData(bytes));
      } catch { console.warn(`[lesson] line "${id}" did not load (${url})`); }
    }));
  }

  /** The line's loudness in `n` bars (0 … 1, its own loudest 1): a waveform to draw. Flat when the file is not decoded. */
  peaks(id: string, n: number): number[] {
    const b = this.bufs.get(id);
    if (!b) return Array.from({ length: n }, (_, i) => .25 + .2 * Math.abs(Math.sin(i * 1.7)));
    const d = b.getChannelData(0), per = Math.max(1, Math.floor(d.length / n)), out: number[] = [];
    for (let i = 0; i < n; i++) {
      let s = 0; const a = i * per;
      for (let k = 0; k < per; k++) { const v = d[a + k] ?? 0; s += v * v; }
      out.push(Math.sqrt(s / per));
    }
    const max = Math.max(1e-6, ...out);
    return out.map(v => Math.pow(v / max, .7));
  }

  /** When each of the line's words is said ([start, end] s): its aligned times, else spread over where the speech is by length. */
  wordTimes(id: string): [number, number][] {
    const cached = this.times.get(id);
    if (cached) return cached;
    const line = this.lines[id], words = line?.text.split(/\s+/).filter(Boolean) ?? [];
    let out: [number, number][];
    if (line?.words?.length === words.length && line.words.every(Boolean)) out = line.words as [number, number][];
    else {
      const [a, b] = this.speech(id), weight = words.map(w => w.replace(/[^\p{L}\p{N}]/gu, '').length + (/[,.!?;:]$/.test(w) ? 3 : 1));
      const total = weight.reduce((x, y) => x + y, 0) || 1;
      let at = a; out = [];
      for (const w of weight) { const len = (b - a) * w / total; out.push([at, at + len * .9]); at += len; }
      // a word aligned keeps its time
      line?.words?.forEach((t, i) => { if (t && out[i]) out[i] = t; });
    }
    this.times.set(id, out);
    return out;
  }
  /** Where the speech starts and ends in the line's file (s): the first and last 10 ms louder than a tenth of its loudest. */
  private speech(id: string): [number, number] {
    const b = this.bufs.get(id), len = this.lines[id]?.seconds ?? 1;
    if (!b) return [len * .05, len * .95];
    const d = b.getChannelData(0), win = Math.round(b.sampleRate * .01), rms: number[] = [];
    for (let i = 0; i + win <= d.length; i += win) { let s = 0; for (let k = 0; k < win; k++) s += d[i + k] * d[i + k]; rms.push(Math.sqrt(s / win)); }
    const top = Math.max(...rms), on = rms.map(v => v > top * .1), first = on.indexOf(true), last = on.lastIndexOf(true);
    return first < 0 ? [0, len] : [first * .01, (last + 1) * .01];
  }

  /**
   * A line played from its start (any other stops): `tick` is told where it is each frame (s of the file), `end` once it
   * is over. `rate` .75 is slow, its pitch kept. Silent when muted or when the browser does not let it play yet.
   */
  play(id: string, { rate = 1, tick, end, from = 0, to }: { rate?: number; tick?: Tick; end?: () => void; /** where in the file to start and stop (s): a word alone, a scrubbed announcement */ from?: number; to?: number } = {}): Playing | null {
    const line = this.lines[id];
    if (!line) return null;
    this.stop();
    this.played[id] = (this.played[id] ?? 0) + 1;
    this.tap?.({ id, rate });
    const el = this.muted() ? null : this.els.get(id) ?? null;
    const stopAt = Math.min(line.seconds, to ?? line.seconds);
    const cur: Current = { id, el, raf: 0, t0: performance.now() - from / rate * 1000, rate, done: false, tick, end };
    this.current = cur;
    if (el) {
      el.playbackRate = rate * lessonClock.rate; el.currentTime = from;
      // a refused play (no press yet) leaves the clock to say it silently
      if (lessonClock.running) el.play().catch(() => { if (this.current === cur) cur.el = null; });
    }
    const step = () => {
      if (this.current !== cur || cur.done) return;
      // the element's own time while it plays (it may start late), the clock's otherwise
      const t = cur.el && !cur.el.paused && cur.el.currentTime > from ? cur.el.currentTime : (performance.now() - cur.t0) / 1000 * rate;
      cur.tick?.(Math.min(t, stopAt), line.seconds);
      if (t >= stopAt || (cur.el?.ended ?? false)) { cur.done = true; this.current = null; cur.el?.pause(); cur.tick?.(stopAt, line.seconds); cur.end?.(); return; }
      cur.raf = requestAnimationFrame(step);
    };
    cur.raf = requestAnimationFrame(step);
    return { id, rate, stop: () => { if (this.current === cur) this.stop(); } };
  }

  /** What plays now stops (its `end` is not called). */
  stop() {
    const c = this.current;
    if (!c) return;
    this.current = null; c.done = true;
    this.tap?.({ stop: c.id });
    cancelAnimationFrame(c.raf);
    if (c.el) { c.el.pause(); }
  }
  /** How long the line playing has left (s; 0 when none plays). */
  remaining(): number {
    const c = this.current;
    if (!c) return 0;
    const len = this.lines[c.id]?.seconds ?? 0, t = c.el && !c.el.paused && c.el.currentTime > 0 ? c.el.currentTime : (performance.now() - c.t0) / 1000 * c.rate;
    return Math.max(0, (len - t) / c.rate);
  }
  /** Muted while a line plays: it goes on silently. */
  setMuted(m: boolean) { const c = this.current; if (c?.el && m) { c.el.pause(); c.el = null; } }
  get playing(): string | null { return this.current?.id ?? null; }

  dispose() { this.unheard(); this.stop(); this.els.forEach(e => { e.removeAttribute('src'); e.load(); }); this.els.clear(); }
}
