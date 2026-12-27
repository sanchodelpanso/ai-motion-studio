// The lesson's own clock: the time, timers and animation frames its modules run on. As a learner plays a lesson (and in
// an export or a recording) each call goes straight to the page's. The studio's Lesson workspace takes it over
// (`manage`) to pause the lesson, play it slower and move it on by a given time: then the lesson's time passes only as
// this clock lets it, its timers and frames fire by that time, and its CSS animations are moved along with it, while the
// rest of the page keeps its own. The clock's own ids are negative, so a timer is cleared wherever it was made.

type Timer = { at: number; fn: (...a: unknown[]) => void; args: unknown[]; every?: number };
const page = globalThis;
const timers = new Map<number, Timer>(), frames = new Map<number, FrameRequestCallback>();
let ids = -1, managed = false, now = 0, last = 0, paused = false, rate = 1, seeking = false, pump = 0;
let roots: () => (Document | ShadowRoot | null | undefined)[] = () => [];
const held = new WeakSet<Animation>(), owed = new WeakMap<Animation, number>(), heard = new Set<() => void>();
const tell = () => heard.forEach(f => f());

export const performance = { now: () => (managed ? now : page.performance.now()) };
const later = (fn: () => void, ms = 0, args: unknown[] = [], every?: number) => {
  const id = ids--;
  timers.set(id, { at: now + Math.max(0, ms), fn, args, ...(every !== undefined && { every }) });
  return id;
};
export function setTimeout(fn: (...a: any[]) => void, ms?: number, ...args: unknown[]): number {
  return managed ? later(fn, ms, args) : page.setTimeout(fn, ms, ...args) as unknown as number;
}
export function setInterval(fn: (...a: any[]) => void, ms?: number, ...args: unknown[]): number {
  return managed ? later(fn, ms, args, Math.max(4, ms ?? 0)) : page.setInterval(fn, ms, ...args) as unknown as number;
}
export function clearTimeout(id?: number) { if (id !== undefined && id < 0) timers.delete(id); else page.clearTimeout(id); }
export const clearInterval = clearTimeout;
export function requestAnimationFrame(f: FrameRequestCallback): number {
  if (!managed) return page.requestAnimationFrame(f);
  const id = ids--; frames.set(id, f); return id;
}
export function cancelAnimationFrame(id: number) { if (id < 0) frames.delete(id); else page.cancelAnimationFrame(id); }

/** The time moved on by `dt` ms: each timer due fires at its time, then the frame's callbacks, then the CSS animations. */
function advance(dt: number) {
  const end = now + dt;
  for (let n = 0; n < 500; n++) {
    let due: [number, Timer] | null = null;
    for (const e of timers) if (e[1].at <= end && (!due || e[1].at < due[1].at)) due = e;
    if (!due) break;
    const [id, t] = due;
    now = Math.max(now, t.at);
    if (t.every !== undefined) t.at += t.every; else timers.delete(id);
    try { t.fn(...t.args); } catch (e) { console.error(e); }
  }
  now = end;
  const run = [...frames.values()];
  frames.clear();
  for (const f of run) { try { f(now); } catch (e) { console.error(e); } }
  for (const a of roots().flatMap(r => r?.getAnimations() ?? [])) {
    if (!held.has(a)) {
      held.add(a);
      if (a.playState === 'finished' || a.playState === 'idle') continue;
      a.pause(); a.currentTime = 0;
      continue;
    }
    if (a.playState !== 'paused') continue;
    const speed = a.playbackRate || 1, total = a.effect?.getComputedTiming().endTime;
    // one that never ends (a pulse on a pin) moves 30 times a second: each move has the whole card composited again, its
    // blurred glass with it, and paused it does not move at all
    let by = dt;
    if (total === Infinity && !seeking) { by += owed.get(a) ?? 0; if (by < 30) { owed.set(a, by); continue; } owed.set(a, 0); }
    if (!by) continue;
    const t = (Number(a.currentTime) || 0) + by * speed;
    if (speed > 0 && typeof total === 'number' && t >= total) a.finish(); else a.currentTime = t;
  }
}
/** Each of the page's frames while managed; paused, the frames asked for are still drawn, at the same moment. */
function follow(at: number) {
  pump = page.requestAnimationFrame(follow);
  const passed = Math.min(100, Math.max(0, at - last));
  last = at;
  if (!seeking) advance(paused ? 0 : passed * rate);
}

export const lessonClock = {
  get paused() { return paused; },
  get rate() { return rate; },
  get seeking() { return seeking; },
  /** Whether the lesson's time is passing as it is watched: sound plays only then. */
  get running() { return !managed || (!paused && !seeking); },
  /** Taken over: `within` are the roots whose CSS animations move with the clock. */
  manage(within: () => (Document | ShadowRoot | null | undefined)[]) {
    roots = within;
    if (managed) return;
    now = last = page.performance.now(); managed = true; paused = false;
    pump = page.requestAnimationFrame(follow);
  },
  /**
   * `draw` run with the page's clock reading the lesson's, while managed: a part's own code (an idle breath, a fade as
   * a model changes) reads performance.now, so it holds and seeks with the rest.
   */
  during(draw: () => void) {
    if (!managed) { draw(); return; }
    const real = page.performance.now;
    page.performance.now = () => now;
    try { draw(); } finally { page.performance.now = real; }
  },
  /** Given back to the page (the player it ran is gone). */
  release() {
    if (!managed) return;
    page.cancelAnimationFrame(pump);
    managed = false; paused = false; rate = 1; seeking = false; timers.clear(); frames.clear();
  },
  pause() { if (!paused) { paused = true; tell(); } },
  play() { if (paused) { paused = false; tell(); } },
  setRate(r: number) { rate = r; tell(); },
  /** `ms` of the lesson's time played at once, in steps of a frame or so, `each` called before every step; left paused. */
  async skip(ms: number, each?: () => void) {
    if (!managed || seeking) return;
    seeking = true; paused = true; tell();
    const channel = new MessageChannel();
    /** A real turn of the loop: what the last step started runs on before the next. */
    const turn = () => new Promise<void>(r => { channel.port1.onmessage = () => r(); channel.port2.postMessage(0); });
    try {
      for (let left = ms; left > .5 && managed;) { const dt = Math.min(40, left); left -= dt; each?.(); advance(dt); await turn(); }
      each?.();
    } finally { seeking = false; channel.port1.close(); tell(); }
  },
  /** Told when it is paused, played, sped up or has finished a seek. */
  listen(f: () => void) { heard.add(f); return () => { heard.delete(f); }; },
};
