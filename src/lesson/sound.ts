// The lesson's sounds, made on the spot with Web Audio (no files): a lens detent's click for each stop crossed, and a
// soft two-note chime when a task is passed. Nothing plays before the learner's first press or key (the browser's rule
// too), and a mute is kept for the next visit.
const MUTE_KEY = 'lesson-player:muted';

export class Sound {
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private nextClick = 0;
  /** How many clicks and chimes have been scheduled (for the spike's checks). */
  played: { clicks: number; chimes: number; shutters?: number; beeps?: number } = { clicks: 0, chimes: 0 };
  muted: boolean;

  constructor() {
    let m = false;
    try { m = localStorage.getItem(MUTE_KEY) === '1'; } catch { /* storage off */ }
    this.muted = m;
  }

  /** Called on a press or key inside the lesson: the first one makes the audio context. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const n = Math.round(this.ctx.sampleRate * .03), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    this.noise = b;
  }

  get state() { return this.ctx?.state ?? 'locked'; }

  setMuted(m: boolean) {
    this.muted = m;
    try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* storage off */ }
  }

  /** One detent click for each stop crossed, spaced so a fast drag still clicks each once and never late. */
  clicks(count: number) {
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running' || !this.noise || count <= 0) return;
    const now = c.currentTime;
    if (this.nextClick < now) this.nextClick = now;
    // a drag far ahead of the sound drops what is behind, rather than ticking on after the hand stopped
    if (this.nextClick > now + .12) this.nextClick = now + .12;
    for (let i = 0; i < Math.min(count, 4); i++) {
      const at = this.nextClick;
      const src = c.createBufferSource(); src.buffer = this.noise;
      const band = c.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 3200; band.Q.value = 1.4;
      const g = c.createGain(); g.gain.setValueAtTime(.32, at); g.gain.exponentialRampToValueAtTime(.001, at + .03);
      const tick = c.createOscillator(); tick.frequency.value = 1850; const tg = c.createGain();
      tg.gain.setValueAtTime(.05, at); tg.gain.exponentialRampToValueAtTime(.0008, at + .018);
      src.connect(band).connect(g).connect(c.destination); tick.connect(tg).connect(c.destination);
      src.start(at); src.stop(at + .035); tick.start(at); tick.stop(at + .02);
      this.nextClick = at + .028;
      this.played.clicks++;
    }
  }

  /** A task passed: two soft notes rising. */
  chime() {
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running') return;
    const t = c.currentTime + .02;
    [[659.3, 0], [987.8, .11]].forEach(([f, d]) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.09, t + d + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d + .42);
      o.connect(g).connect(c.destination); o.start(t + d); o.stop(t + d + .45);
    });
    this.played.chimes++;
  }

  /** A camera's shutter: the mirror's slap and the curtain's snap, two short bursts of filtered noise. */
  shutter() {
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running' || !this.noise) return;
    const t = c.currentTime + .01;
    [[t, 900, .5, .05], [t + .085, 2400, .38, .035]].forEach(([at, f, v, len]) => {
      const src = c.createBufferSource(); src.buffer = this.noise;
      const band = c.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = f; band.Q.value = .9;
      const g = c.createGain(); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.001, at + len);
      src.connect(band).connect(g).connect(c.destination); src.start(at); src.stop(at + len + .01);
    });
    this.played.shutters = (this.played.shutters ?? 0) + 1;
  }

  /** A camera's focus confirmed: two short high beeps, quiet. */
  beep() {
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running') return;
    const t = c.currentTime + .01;
    [0, .085].forEach(d => {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 2730;
      g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.035, t + d + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d + .055);
      o.connect(g).connect(c.destination); o.start(t + d); o.stop(t + d + .06);
    });
    this.played.beeps = (this.played.beeps ?? 0) + 1;
  }

  dispose() { void this.ctx?.close(); this.ctx = null; }
}
