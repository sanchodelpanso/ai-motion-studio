// The lesson's sounds, made on the spot with Web Audio (no files): a lens detent's click for each stop crossed, and a
// soft two-note chime when a task is passed. Nothing plays before the learner's first press or key (the browser's rule
// too), and a mute is kept for the next visit. A recording of the lesson (lesson-record-page.ts) hears of each sound
// asked for (`tap`, muted or not) and makes them again offline, on its own clock, with `Sound.schedule`.
import { performance, requestAnimationFrame, lessonClock } from './clock.ts';
const MUTE_KEY = 'lesson-player:muted';

export type SoundKind = 'clicks' | 'chime' | 'shutter' | 'beep' | 'toggle' | 'tick' | 'thud' | 'print' | 'flap' | 'stamp' | 'zip';
/** A sound asked for: when (s, on the recording's clock), which, and for clicks how many stops were crossed. */
export interface SoundCue { t: number; kind: SoundKind; count?: number }

function noiseOf(c: BaseAudioContext): AudioBuffer {
  const n = Math.round(c.sampleRate * .03), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  return b;
}
/** One detent click at `at` (s of the context's clock). */
function clickAt(c: BaseAudioContext, noise: AudioBuffer, at: number) {
  const src = c.createBufferSource(); src.buffer = noise;
  const band = c.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 3200; band.Q.value = 1.4;
  const g = c.createGain(); g.gain.setValueAtTime(.32, at); g.gain.exponentialRampToValueAtTime(.001, at + .03);
  const tick = c.createOscillator(); tick.frequency.value = 1850; const tg = c.createGain();
  tg.gain.setValueAtTime(.05, at); tg.gain.exponentialRampToValueAtTime(.0008, at + .018);
  src.connect(band).connect(g).connect(c.destination); tick.connect(tg).connect(c.destination);
  src.start(at); src.stop(at + .035); tick.start(at); tick.stop(at + .02);
}
function chimeAt(c: BaseAudioContext, t: number) {
  [[659.3, 0], [987.8, .11]].forEach(([f, d]) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.09, t + d + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d + .42);
    o.connect(g).connect(c.destination); o.start(t + d); o.stop(t + d + .45);
  });
}
function shutterAt(c: BaseAudioContext, noise: AudioBuffer, t: number) {
  [[t, 900, .5, .05], [t + .085, 2400, .38, .035]].forEach(([at, f, v, len]) => {
    const src = c.createBufferSource(); src.buffer = noise;
    const band = c.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = f; band.Q.value = .9;
    const g = c.createGain(); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.001, at + len);
    src.connect(band).connect(g).connect(c.destination); src.start(at); src.stop(at + len + .01);
  });
}
function beepAt(c: BaseAudioContext, t: number) {
  [0, .085].forEach(d => {
    const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 2730;
    g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.035, t + d + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d + .055);
    o.connect(g).connect(c.destination); o.start(t + d); o.stop(t + d + .06);
  });
}

/** A soft mechanical click: a switch's two contacts, low and damped (a chip or a toggle pressed). */
function toggleAt(c: BaseAudioContext, noise: AudioBuffer, t: number) {
  [[t, 1400, .2, .022], [t + .045, 900, .12, .03]].forEach(([at, f, v, len]) => {
    const src = c.createBufferSource(); src.buffer = noise;
    const band = c.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = f; band.Q.value = 2.2;
    const g = c.createGain(); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.001, at + len);
    src.connect(band).connect(g).connect(c.destination); src.start(at); src.stop(at + len + .01);
  });
}
/** A drafting pencil's tick on paper: a short dry scratch, high and quiet. */
function tickAt(c: BaseAudioContext, noise: AudioBuffer, t: number) {
  const src = c.createBufferSource(); src.buffer = noise; src.playbackRate.value = 1.6;
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4200;
  const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + .028);
  src.connect(hp).connect(g).connect(c.destination); src.start(t); src.stop(t + .035);
}
/** A low, muted pneumatic thud: a module's weight settling on its pins (a sinking low tone and a breath of air). */
function thudAt(c: BaseAudioContext, noise: AudioBuffer, t: number) {
  const o = c.createOscillator(), g = c.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(46, t + .22);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.32, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .42);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + .45);
  const src = c.createBufferSource(); src.buffer = noise; src.playbackRate.value = .35;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
  const ng = c.createGain(); ng.gain.setValueAtTime(.0001, t); ng.gain.exponentialRampToValueAtTime(.14, t + .02); ng.gain.exponentialRampToValueAtTime(.001, t + .09);
  src.connect(lp).connect(ng).connect(c.destination); src.start(t); src.stop(t + .1);
}

/** A second of plain noise: what a motor's whir or a zip's rasp is cut from. */
function hissOf(c: BaseAudioContext): AudioBuffer {
  const n = Math.round(c.sampleRate * 1.2), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
/** A thermal printer: a second of whir, stepping as the paper feeds, over a small motor's hum. */
function printAt(c: BaseAudioContext, t: number) {
  const src = c.createBufferSource(); src.buffer = hissOf(c);
  const band = c.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 2600; band.Q.value = 1.8;
  const g = c.createGain(), len = .95;
  g.gain.setValueAtTime(.0001, t);
  for (let i = 0; i < 26; i++) { const a = t + .03 + i * (len - .08) / 26; g.gain.setValueAtTime(.085, a); g.gain.setValueAtTime(.02, a + .018); }
  g.gain.setValueAtTime(.02, t + len - .05); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  src.connect(band).connect(g).connect(c.destination); src.start(t); src.stop(t + len + .02);
  const o = c.createOscillator(), og = c.createGain(); o.type = 'triangle'; o.frequency.value = 168;
  og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.022, t + .05); og.gain.setValueAtTime(.022, t + len - .1); og.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(og).connect(c.destination); o.start(t); o.stop(t + len + .02);
}
/** A split-flap board turning: a run of dry clicks that slows to a stop. */
function flapAt(c: BaseAudioContext, noise: AudioBuffer, t: number) {
  let at = t;
  for (let i = 0; i < 14; i++) {
    const src = c.createBufferSource(); src.buffer = noise; src.playbackRate.value = .8 + (i % 3) * .12;
    const band = c.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1900 + (i % 4) * 260; band.Q.value = 2.4;
    const g = c.createGain(); g.gain.setValueAtTime(.2, at); g.gain.exponentialRampToValueAtTime(.001, at + .035);
    src.connect(band).connect(g).connect(c.destination); src.start(at); src.stop(at + .045);
    at += .045 + i * .0065;
  }
}
/** A rubber stamp: the pad's thump, and the hand's knock on the desk under it. */
function stampAt(c: BaseAudioContext, noise: AudioBuffer, t: number) {
  const o = c.createOscillator(), g = c.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(128, t); o.frequency.exponentialRampToValueAtTime(52, t + .12);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .26);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + .3);
  const src = c.createBufferSource(); src.buffer = noise; src.playbackRate.value = .5;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
  const ng = c.createGain(); ng.gain.setValueAtTime(.3, t); ng.gain.exponentialRampToValueAtTime(.001, t + .06);
  src.connect(lp).connect(ng).connect(c.destination); src.start(t); src.stop(t + .07);
}
/** A zip pulled: a short rasp rising in pitch. */
function zipAt(c: BaseAudioContext, t: number) {
  const src = c.createBufferSource(); src.buffer = hissOf(c);
  const band = c.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 5;
  band.frequency.setValueAtTime(1300, t); band.frequency.exponentialRampToValueAtTime(4200, t + .34);
  const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .03); g.gain.setValueAtTime(.12, t + .26); g.gain.exponentialRampToValueAtTime(.0001, t + .36);
  src.connect(band).connect(g).connect(c.destination); src.start(t); src.stop(t + .38);
}

export class Sound {
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private nextClick = 0;
  /** How many clicks and chimes have been scheduled (for the spike's checks). */
  played: { clicks: number; chimes: number; shutters?: number; beeps?: number } = { clicks: 0, chimes: 0 };
  muted: boolean;
  /** Told of every sound asked for, heard or not (a recording of the lesson). */
  tap: ((kind: SoundKind, count?: number) => void) | null = null;

  constructor() {
    let m = false;
    try { m = localStorage.getItem(MUTE_KEY) === '1'; } catch { /* storage off */ }
    this.muted = m;
    // the studio's clock held: the room's tone stops with it
    this.unheard = lessonClock.listen(() => { if (!lessonClock.running) this.bed?.el.pause(); else if (this.bed?.el.paused) this.bedPlay(); });
  }
  private readonly unheard: () => void;

  /** Called on a press or key inside the lesson: the first one makes the audio context. */
  unlock() {
    if (this.bed?.el.paused) this.bedPlay();
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.noise = noiseOf(this.ctx);
  }

  get state() { return this.ctx?.state ?? 'locked'; }

  setMuted(m: boolean) {
    this.muted = m;
    try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* storage off */ }
    this.bedPlay();
  }

  /** One detent click for each stop crossed, spaced so a fast drag still clicks each once and never late. */
  clicks(count: number) {
    if (count > 0) this.tap?.('clicks', count);
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running' || !lessonClock.running || !this.noise || count <= 0) return;
    const now = c.currentTime;
    if (this.nextClick < now) this.nextClick = now;
    // a drag far ahead of the sound drops what is behind, rather than ticking on after the hand stopped
    if (this.nextClick > now + .12) this.nextClick = now + .12;
    for (let i = 0; i < Math.min(count, 4); i++) {
      clickAt(c, this.noise, this.nextClick);
      this.nextClick += .028;
      this.played.clicks++;
    }
  }

  /** A task passed: two soft notes rising. */
  chime() {
    this.tap?.('chime');
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running' || !lessonClock.running) return;
    chimeAt(c, c.currentTime + .02);
    this.played.chimes++;
  }

  /** A camera's shutter: the mirror's slap and the curtain's snap, two short bursts of filtered noise. */
  shutter() {
    this.tap?.('shutter');
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running' || !lessonClock.running || !this.noise) return;
    shutterAt(c, this.noise, c.currentTime + .01);
    this.played.shutters = (this.played.shutters ?? 0) + 1;
  }

  /** A camera's focus confirmed: two short high beeps, quiet. */
  beep() {
    this.tap?.('beep');
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running' || !lessonClock.running) return;
    beepAt(c, c.currentTime + .01);
    this.played.beeps = (this.played.beeps ?? 0) + 1;
  }

  /** A chip or a switch pressed: a soft mechanical click. */
  toggle() {
    this.tap?.('toggle');
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running' || !lessonClock.running || !this.noise) return;
    toggleAt(c, this.noise, c.currentTime + .005);
  }

  /** A pencil's tick for each stop crossed on a scrubbed line (a fast drag ticks each once, never late). */
  ticks(count: number) {
    if (count > 0) this.tap?.('tick', count);
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running' || !lessonClock.running || !this.noise || count <= 0) return;
    const now = c.currentTime;
    if (this.nextClick < now) this.nextClick = now;
    if (this.nextClick > now + .12) this.nextClick = now + .12;
    for (let i = 0; i < Math.min(count, 4); i++) { tickAt(c, this.noise, this.nextClick); this.nextClick += .034; }
  }

  /** A module seated on its foundation: a low pneumatic thud. */
  thud() {
    this.tap?.('thud');
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running' || !lessonClock.running || !this.noise) return;
    thudAt(c, this.noise, c.currentTime + .01);
  }

  /** A sound of the lesson's world: a ticket printing, split flaps turning, a stamp, a bag set down, a zip, a switch. */
  sfx(kind: 'print' | 'flap' | 'stamp' | 'thud' | 'zip' | 'toggle') {
    if (kind === 'thud') { this.thud(); return; }
    if (kind === 'toggle') { this.toggle(); return; }
    this.tap?.(kind);
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running' || !lessonClock.running || !this.noise) return;
    const t = c.currentTime + .01;
    if (kind === 'print') printAt(c, t); else if (kind === 'flap') flapAt(c, this.noise, t); else if (kind === 'stamp') stampAt(c, this.noise, t); else zipAt(c, t);
  }

  /**
   * The room's tone under the lesson (a looping file: a terminal's murmur): started on the first press, quiet, and
   * silent while the lesson is muted. Faded in, so it never starts with a click.
   */
  private bed: { el: HTMLAudioElement; volume: number } | null = null;
  ambience(url: string | null, volume = .28) {
    if (!url) { this.bed?.el.pause(); this.bed = null; return; }
    if (this.bed?.el.src === url) return;
    this.bed?.el.pause();
    const el = new Audio(url); el.loop = true; el.volume = 0; el.preload = 'auto';
    this.bed = { el, volume };
    this.bedPlay();
  }
  private bedPlay() {
    const b = this.bed;
    if (!b) return;
    if (this.muted || !lessonClock.running) { b.el.pause(); return; }
    void b.el.play().then(() => { const t0 = performance.now(), up = () => { if (this.bed !== b || this.muted) return; const k = Math.min(1, (performance.now() - t0) / 1800); b.el.volume = b.volume * k; if (k < 1) requestAnimationFrame(up); }; up(); }).catch(() => { /* not before a press: unlock() tries again */ });
  }

  /** Sounds asked for, put on a context at their times (s of its clock), as they would have sounded: a recording's offline track. */
  static schedule(c: BaseAudioContext, cues: SoundCue[]) {
    const noise = noiseOf(c);
    let nextClick = 0;
    for (const q of cues) {
      if (q.kind === 'clicks') {
        if (nextClick < q.t) nextClick = q.t;
        if (nextClick > q.t + .12) nextClick = q.t + .12;
        for (let i = 0; i < Math.min(q.count ?? 1, 4); i++) { clickAt(c, noise, nextClick); nextClick += .028; }
      } else if (q.kind === 'chime') chimeAt(c, q.t + .02);
      else if (q.kind === 'shutter') shutterAt(c, noise, q.t + .01);
      else if (q.kind === 'beep') beepAt(c, q.t + .01);
      else if (q.kind === 'toggle') toggleAt(c, noise, q.t + .005);
      else if (q.kind === 'thud') thudAt(c, noise, q.t + .01);
      else if (q.kind === 'print') printAt(c, q.t + .01);
      else if (q.kind === 'flap') flapAt(c, noise, q.t + .01);
      else if (q.kind === 'stamp') stampAt(c, noise, q.t + .01);
      else if (q.kind === 'zip') zipAt(c, q.t + .01);
      else if (q.kind === 'tick') {
        if (nextClick < q.t) nextClick = q.t;
        if (nextClick > q.t + .12) nextClick = q.t + .12;
        for (let i = 0; i < Math.min(q.count ?? 1, 4); i++) { tickAt(c, noise, nextClick); nextClick += .034; }
      }
    }
  }

  dispose() { this.unheard(); void this.ctx?.close(); this.ctx = null; this.bed?.el.pause(); this.bed = null; }
}
