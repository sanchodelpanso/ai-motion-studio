// Plays the cut: every voice clip, music cue and sound effect of the Program, from the storyboard's clock
// (docs/editor-implementation-plan.md, ED-09). It replaces the separate voice and sound players: one mixer for Review
// and the Editor. Pieces are scheduled a little ahead of the playhead rather than all at once, so scrubbing, seeking
// and editing never pile up sounds, and each piece's fades and the ducking come from src/editor/envelope.ts.
import { soundUrl } from '../sound/api.ts';
import { voiceUrl } from '../voice/api.ts';
import { duckGain, fadeAt, voiceSpans, type FadeShape } from './envelope.ts';
import { fromDb, type Program } from './program.ts';

export type Bus = 'voice' | 'music' | 'effects';
/** Seconds of the timeline scheduled ahead of the playhead. */
const LOOKAHEAD = 0.15;
/** The playhead and the audio may drift this far apart before the audio starts again from the playhead. */
const DRIFT = 0.15;
/** Automation steps for fades and ducking. */
const STEP = 0.01;
/** Seconds the audio clock may stand still while playing before the picture stops following it. */
const STALLED = 0.3;
/**
 * Seconds of the timeline, ahead of the playhead and behind it, whose files are kept decoded. A whole cut decoded at
 * once is about a quarter of a gigabyte for twenty minutes of voice, and switching to another (a dub) piled another
 * on top each time until the page ran out of memory; around the playhead it is a few megabytes. Files a little
 * further out are kept, so moving about does not decode them again.
 */
const AHEAD = 90, BEHIND = 15, KEPT = 2;
/** How far the playhead moves before the window follows it. */
const SLIDE = 5;
/** Files fetched and decoded at once, nearest the playhead first. */
const FETCHES = 4;

export interface ScheduledPiece {
  key: string; bus: Bus; url: string; start: number; end: number; srcIn: number; loop: boolean;
  /** dB. */
  gain: number; fadeIn: number; fadeOut: number; shape: FadeShape;
  /** Music lowered under the voice. */
  duck: boolean;
}

/** The Program as pieces to play, each with the file it plays from. */
export function playablePieces(board: string, program: Program): ScheduledPiece[] {
  return [
    ...program.voice.map(v => ({ key: `voice:${v.clip}:${v.srcIn}`, bus: 'voice' as const, url: voiceUrl(board, v.file, program.versions.voice), start: v.start, end: v.start + v.srcOut - v.srcIn,
      srcIn: v.srcIn, loop: false, gain: v.gain, fadeIn: v.fadeIn, fadeOut: v.fadeOut, shape: 'linear' as const, duck: false })),
    ...program.music.map(m => ({ key: `music:${m.cue}`, bus: 'music' as const, url: soundUrl(board, m.file, program.versions.sound), start: m.start, end: m.end,
      srcIn: m.srcIn, loop: m.loop, gain: m.gain, fadeIn: m.fadeIn, fadeOut: m.fadeOut, shape: 'power' as const, duck: m.duck })),
    ...program.effects.map(e => ({ key: `effect:${e.id}`, bus: 'effects' as const, url: soundUrl(board, e.file, program.versions.sound), start: e.start, end: e.srcOut === undefined ? Infinity : e.start + e.srcOut - e.srcIn,
      srcIn: e.srcIn, loop: false, gain: e.gain, fadeIn: 0, fadeOut: 0, shape: 'linear' as const, duck: false })),
  ];
}

/** The pieces to start for the stretch [from, to) of the timeline: those sounding in it and not started yet. */
export const piecesDue = (pieces: ScheduledPiece[], from: number, to: number, started: ReadonlySet<string>) =>
  pieces.filter(p => !started.has(p.key) && p.start < to && p.end > from);

/** What makes playing pieces start again when it changes: everything but their levels, which change as they play. */
const layoutKey = (pieces: ScheduledPiece[]) => JSON.stringify(pieces.map(({ gain: _, ...p }) => p));

interface Sounding { key: string; source: AudioBufferSourceNode; level: GainNode; fade: GainNode }

export class ProgramPlayer {
  /** `context` makes the audio context: the page's own by default, or an offline one to render the cut to a buffer. */
  constructor(private readonly context0: () => AudioContext = () => new AudioContext()) {}
  private ctx: AudioContext | null = null;
  private out: { master: GainNode; voice: GainNode; music: GainNode; duck: GainNode; effects: GainNode } | null = null;
  private program: Program | null = null;
  private pieces: ScheduledPiece[] = [];
  private spans: [number, number][] = [];
  private buffers = new Map<string, AudioBuffer>();
  private fetching = new Map<string, Promise<void>>();
  /** Files waiting to be fetched, nearest first; the playhead the window is around; every file, once ready() asks. */
  private queue: string[] = [];
  private near = 0;
  private whole = false;
  private sounding: Sounding[] = [];
  private started = new Set<string>();
  /** Timeline time `time` is audio-clock time `at`; the timeline runs `rate` times as fast. */
  private anchor: { time: number; at: number; rate: number } | null = null;
  private version = 0;
  private anchoredVersion = -1;
  private layout = '';
  private ducking = '';
  /** How far the ducking is written, and its last value, so a steady stretch adds no automation. */
  private duckLast = { t: 0, v: 1, held: false };
  /** When the audio clock last moved, to tell a stalled output from a running one. */
  private moved = { ctx: -1, at: 0 };
  private on: Record<Bus, boolean> = { voice: true, music: true, effects: true };
  private analyser: AnalyserNode | null = null;
  private samples = new Float32Array(2048);

  /** Call from a click: browsers only let audio start from a user gesture. */
  unlock() {
    const ctx = this.context();
    if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
  }

  private context() {
    if (!this.ctx) {
      const ctx = this.ctx = this.context0();
      const gain = () => ctx.createGain();
      const out = this.out = { master: gain(), voice: gain(), music: gain(), duck: gain(), effects: gain() };
      out.master.connect(ctx.destination);
      // The meter reads what leaves the master.
      if ('createAnalyser' in ctx) { this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 2048; out.master.connect(this.analyser); }
      out.voice.connect(out.master); out.music.connect(out.master); out.effects.connect(out.master);
      out.duck.connect(out.music);
      this.levels();
    }
    return this.ctx;
  }

  /**
   * The cut to play from now on. Its files are fetched and decoded once each. A cut changed while playing is heard
   * at once: levels and ducking change under the sounds already playing; anything else starts them again.
   */
  load(board: string, program: Program, at = this.near) {
    const pieces = playablePieces(board, program), layout = layoutKey(pieces), ducking = JSON.stringify(program.duck);
    this.program = program;
    const levels = new Map(pieces.map(p => [p.key, p.gain]));
    this.pieces = pieces;
    this.levels();
    if (layout !== this.layout) {
      this.layout = layout;
      this.ducking = ducking;
      this.spans = voiceSpans(program);
      this.version++;
      this.near = at;
      this.refill();
      return;
    }
    // The same pieces: only their levels may have changed.
    if (this.ctx) for (const s of this.sounding) if (levels.has(s.key)) s.level.gain.setTargetAtTime(fromDb(levels.get(s.key)!), this.ctx.currentTime, 0.01);
    if (ducking !== this.ducking) { this.ducking = ducking; this.spans = voiceSpans(program); this.reduck(); }
  }

  /** Once every file of the cut is fetched and decoded (to render it whole: nothing is let go from then on). */
  async ready() {
    this.whole = true;
    this.refill();
    while (this.fetching.size || this.queue.length) await Promise.all([...this.fetching.values()]);
  }

  /** The files around the playhead: those kept are decoded or queued nearest first, and the rest let go. */
  private refill() {
    const near = this.near, within = (p: ScheduledPiece, behind: number, ahead: number) => this.whole || (p.end > near - behind && p.start < near + ahead);
    const kept = new Set(this.pieces.filter(p => within(p, BEHIND * KEPT, AHEAD * KEPT)).map(p => p.url));
    for (const url of this.buffers.keys()) if (!kept.has(url)) this.buffers.delete(url);
    const away = (p: ScheduledPiece) => p.start <= near && p.end >= near ? 0 : Math.min(Math.abs(p.start - near), Math.abs(p.end - near));
    this.queue = [...new Set(this.pieces.filter(p => within(p, BEHIND, AHEAD)).sort((a, b) => away(a) - away(b)).map(p => p.url))]
      .filter(url => !this.buffers.has(url) && !this.fetching.has(url));
    this.pump();
  }

  private pump() {
    while (this.fetching.size < FETCHES && this.queue.length) this.fetch(this.queue.shift()!);
  }

  /**
   * The whole cut scheduled at once from its start, on an offline context, to render it to a buffer (a test compares
   * that with the export's mixdown). It starts 30 ms into the buffer, as playing does.
   */
  scheduleAll() {
    if (!this.program) return;
    this.context();
    this.restart(0, 1);
    for (let t = 0; t < this.program.duration; t += LOOKAHEAD) this.schedule(t);
  }

  /** The loudest sample heard just now (0…1, above 1 when it clips), for the level meter. */
  peak(): number {
    if (!this.analyser || !this.anchor) return 0;
    this.analyser.getFloatTimeDomainData(this.samples);
    let p = 0;
    for (const v of this.samples) { const a = v < 0 ? -v : v; if (a > p) p = a; }
    return p;
  }

  /** Whether the cut has any of this bus to play. */
  has(bus: Bus) { return this.pieces.some(p => p.bus === bus); }

  /** Which buses are heard (the Audio menu of the preview). */
  setOn(on: Record<Bus, boolean>) { this.on = { ...on }; this.levels(); }

  private fetch(url: string) {
    if (this.buffers.has(url) || this.fetching.has(url)) return;
    const ctx = this.context();
    const job = fetch(url).then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); })
      .then(data => ctx.decodeAudioData(data))
      .then(buffer => { if (this.pieces.some(p => p.url === url)) this.buffers.set(url, buffer); }, () => undefined)
      .finally(() => { this.fetching.delete(url); this.pump(); });
    this.fetching.set(url, job);
  }

  /** Every bus level from the Program, and off where the preview turns it off. */
  private levels() {
    const { ctx, out, program } = this;
    if (!ctx || !out || !program) return;
    const set = (node: GainNode, value: number) => node.gain.setTargetAtTime(value, ctx.currentTime, 0.01);
    set(out.master, fromDb(program.buses.master));
    for (const bus of ['voice', 'music', 'effects'] as const) set(out[bus], this.on[bus] ? fromDb(program.buses[bus]) : 0);
  }

  /** The timeline time the audio clock is at while playing. */
  private heard() { const a = this.anchor!; return a.time + (this.ctx!.currentTime - a.at) * a.rate; }

  /**
   * Where the playhead is by the sound while the cut plays, or null when no sound is running. The page moves its
   * playhead by this rather than by its frame clock, so a slow frame never pulls picture and sound apart.
   */
  clock(): number | null {
    const ctx = this.ctx;
    if (!this.anchor || !ctx || ctx.state !== 'running') return null;
    const wall = performance.now() / 1000;
    if (ctx.currentTime !== this.moved.ctx) this.moved = { ctx: ctx.currentTime, at: wall };
    else if (wall - this.moved.at > STALLED) return null;
    return this.heard();
  }

  /** The playhead was moved (a seek or a scrub): the sound starts again from wherever it is next. */
  jump() { if (this.anchor) this.stop(); }

  /** Called every frame with the storyboard's clock: plays from there, or stops. */
  sync(time: number, playing: boolean, rate: number) {
    if (Math.abs(time - this.near) > SLIDE) { this.near = time; this.refill(); }
    if (!playing || rate <= 0 || !this.ctx || !this.program) { if (this.anchor) this.stop(); return; }
    const a = this.anchor;
    if (!a || a.rate !== rate || this.anchoredVersion !== this.version || Math.abs(this.heard() - time) > DRIFT) this.restart(time, rate);
    else this.schedule(this.heard());
  }

  private restart(time: number, rate: number) {
    this.stop();
    const ctx = this.ctx!;
    this.anchor = { time, at: ctx.currentTime + 0.03, rate };
    this.anchoredVersion = this.version;
    this.moved = { ctx: ctx.currentTime, at: performance.now() / 1000 };
    this.reduck(time);
    this.schedule(time);
  }

  /** The audio-clock time of timeline time `t`. */
  private when(t: number) { const a = this.anchor!; return a.at + (t - a.time) / a.rate; }

  /** Starts the ducking over from timeline time `t` (now, when not given): its settings or the voice changed. */
  private reduck(t?: number) {
    if (!this.ctx || !this.out || !this.anchor || !this.program) return;
    const ctx = this.ctx, duck = this.out.duck.gain, at = t ?? Math.max(this.anchor.time, this.heard());
    const v = duckGain(this.spans, this.program.duck, at);
    duck.cancelScheduledValues(ctx.currentTime);
    duck.setValueAtTime(v, ctx.currentTime);
    this.duckLast = { t: at, v, held: false };
  }

  private schedule(now: number) {
    const ctx = this.ctx!, out = this.out!, a = this.anchor!, to = now + LOOKAHEAD * a.rate;
    for (const p of piecesDue(this.pieces, now, to, this.started)) {
      const buffer = this.buffers.get(p.url);
      if (!buffer) continue;
      const from = Math.max(p.start, now), end = Math.min(p.end, p.loop ? p.end : p.start + buffer.duration - p.srcIn);
      if (end <= from) { this.started.add(p.key); continue; }
      const source = ctx.createBufferSource(), fade = ctx.createGain(), level = ctx.createGain();
      source.buffer = buffer;
      source.loop = p.loop;
      source.playbackRate.value = a.rate;
      let offset = p.srcIn + (from - p.start);
      if (p.loop) offset %= buffer.duration;
      // The piece's fades, drawn as automation in small straight steps; its level is a node of its own, so a
      // level changed while it plays needs no new automation.
      level.gain.value = fromDb(p.gain);
      const at = (t: number) => fadeAt(t, p.start, p.end, p.fadeIn, p.fadeOut, p.shape);
      fade.gain.setValueAtTime(at(from), Math.max(ctx.currentTime, this.when(from)));
      const ramp = (a0: number, a1: number) => {
        if (a1 <= from || a0 >= end) return;
        const step = Math.min(STEP, Math.max(0.001, (a1 - a0) / 8)), first = Math.max(from, a0);
        // Held until the fade begins, then down (or up) in small straight steps.
        fade.gain.setValueAtTime(at(first), Math.max(ctx.currentTime, this.when(first)));
        for (let t = first + step; t < Math.min(end, a1) + step / 2; t += step) fade.gain.linearRampToValueAtTime(at(Math.min(t, a1)), this.when(Math.min(t, a1)));
      };
      if (p.fadeIn > 0) ramp(p.start, p.start + p.fadeIn);
      if (p.fadeOut > 0 && Number.isFinite(p.end)) ramp(p.end - p.fadeOut, p.end);
      source.connect(fade).connect(level).connect(p.bus === 'music' && p.duck ? out.duck : out[p.bus]);
      const startAt = Math.max(ctx.currentTime, this.when(from));
      if (p.loop || !Number.isFinite(end)) source.start(startAt, offset);
      else source.start(startAt, offset, end - from);
      if (p.loop) source.stop(this.when(end));
      const entry: Sounding = { key: p.key, source, level, fade };
      this.sounding.push(entry);
      source.onended = () => { this.sounding = this.sounding.filter(x => x !== entry); fade.disconnect(); level.disconnect(); };
      this.started.add(p.key);
    }
    // Ducking for the stretch ahead, in the same small steps, written only where it changes.
    if (this.program!.duck.on && this.spans.length) {
      let last = this.duckLast;
      // Behind the playhead (a slow frame): carry on from where it is, not from the past.
      if (last.t < now - STEP) {
        last = this.duckLast = { t: now, v: duckGain(this.spans, this.program!.duck, now), held: false };
        out.duck.gain.setValueAtTime(last.v, Math.max(ctx.currentTime, this.when(now)));
      }
      for (let t = last.t + STEP; t <= to; t += STEP) {
        const v = duckGain(this.spans, this.program!.duck, t);
        if (Math.abs(v - last.v) < 1e-4) { last.t = t; last.held = true; continue; }
        if (last.held) out.duck.gain.setValueAtTime(last.v, Math.max(ctx.currentTime, this.when(last.t)));
        out.duck.gain.linearRampToValueAtTime(v, Math.max(ctx.currentTime, this.when(t)));
        last.t = t; last.v = v; last.held = false;
      }
    }
  }

  stop() {
    for (const { source, level, fade } of this.sounding) { try { source.stop(); } catch { /* already ended */ } source.disconnect(); fade.disconnect(); level.disconnect(); }
    this.sounding = [];
    this.started.clear();
    this.anchor = null;
    if (this.ctx && this.out) { this.out.duck.gain.cancelScheduledValues(0); this.out.duck.gain.setValueAtTime(1, this.ctx.currentTime); }
  }

  dispose() {
    this.stop();
    this.ctx?.close?.().catch(() => undefined);
    this.ctx = null;
    this.out = null;
    this.buffers.clear();
    this.queue = [];
  }
}
