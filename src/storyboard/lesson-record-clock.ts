// The recording's own clock, for a page photographed a frame at a time (lesson-record-page.ts): the page's time
// (performance.now, Date.now, timers, animation frames, CSS animations and transitions) moves only when the recorder
// says, by one frame, however long that frame takes to draw and photograph, so the video plays at the speed the lesson
// does. Until `manual()` it follows the wall clock, so the page loads as any page does. Imported before anything else
// on the page, it puts itself in place of the browser's own.
type Timer = { at: number; fn: (...a: unknown[]) => void; args: unknown[]; every?: number };

const real = {
  now: performance.now.bind(performance),
  setTimeout: window.setTimeout.bind(window),
  raf: window.requestAnimationFrame.bind(window),
};
const dateOffset = Date.now() - real.now();
const timers = new Map<number, Timer>();
let frames = new Map<number, FrameRequestCallback>();
let ids = 1, now = real.now(), manual = false;

/** A real turn of the event loop: every promise the last timer started runs on before the next one fires. */
const channel = new MessageChannel(), turns: (() => void)[] = [];
channel.port1.onmessage = () => turns.shift()?.();
const turn = () => new Promise<void>(r => { turns.push(r); channel.port2.postMessage(0); });

function fire(id: number, t: Timer) {
  if (t.every !== undefined) t.at += Math.max(1, t.every); else timers.delete(id);
  try { t.fn(...t.args); } catch (e) { console.error(e); }
}
const due = (until: number) => {
  let best: [number, Timer] | null = null;
  for (const e of timers) if (e[1].at <= until && (!best || e[1].at < best[1].at)) best = e;
  return best;
};
function runFrames(at: number) {
  const run = frames;
  frames = new Map();
  for (const f of run.values()) { try { f(at); } catch (e) { console.error(e); } }
}

performance.now = () => (manual ? now : (now = real.now()));
Date.now = () => Math.round(dateOffset + performance.now());
const later = (fn: unknown, ms: unknown, args: unknown[], every?: number) => {
  const id = ids++, wait = Math.max(0, Number(ms) || 0);
  timers.set(id, { at: performance.now() + wait, fn: typeof fn === 'function' ? fn as Timer['fn'] : () => {}, args, ...(every !== undefined && { every: Math.max(4, wait) }) });
  return id;
};
window.setTimeout = ((fn: unknown, ms?: unknown, ...args: unknown[]) => later(fn, ms, args)) as typeof window.setTimeout;
window.setInterval = ((fn: unknown, ms?: unknown, ...args: unknown[]) => later(fn, ms, args, Number(ms) || 0)) as typeof window.setInterval;
window.clearTimeout = window.clearInterval = ((id?: number) => { if (id !== undefined) timers.delete(id); }) as typeof window.clearTimeout;
window.requestAnimationFrame = (f: FrameRequestCallback) => { const id = ids++; frames.set(id, f); return id; };
window.cancelAnimationFrame = (id: number) => { frames.delete(id); };

// following the wall clock: timers as they fall due, frames as the browser paints
(function pump() {
  if (manual) return;
  now = real.now();
  for (let d = due(now); d; d = due(now)) fire(d[0], d[1]);
  real.setTimeout(pump, 4);
})();
(function paint(at: number) {
  if (manual) return;
  now = real.now();
  runFrames(at);
  real.raf(paint);
})(real.now());

/** The roots whose animations the clock moves (the page, and a player's shadow root). */
let roots: () => (Document | ShadowRoot)[] = () => [document];
const held = new WeakSet<Animation>();
function animations(): Animation[] { return roots().flatMap(r => r.getAnimations()); }
/** Animations the clock has not met yet are held where they are (one met while following the wall clock) or at their start. */
function hold(fromStart: boolean) {
  for (const a of animations()) {
    if (held.has(a)) continue;
    held.add(a);
    if (a.playState === 'finished' || a.playState === 'idle') continue;
    a.pause();
    if (fromStart) a.currentTime = 0;
  }
}
/** Each held animation moved on by `dt` ms, finished (its end events sent) once it has run its length. */
function moveAnimations(dt: number) {
  for (const a of animations()) {
    if (!held.has(a) || a.playState !== 'paused') continue;
    const rate = a.playbackRate || 1, t = (Number(a.currentTime) || 0) + dt * rate;
    const end = a.effect?.getComputedTiming().endTime;
    const total = typeof end === 'number' ? end : Infinity;
    if ((rate > 0 && t >= total) || (rate < 0 && t <= 0)) a.finish();
    else a.currentTime = t;
  }
}

export const recordClock = {
  /** The page's time now (ms). */
  now: () => performance.now(),
  /** From now on time moves only by `advance`: animations under way hold where they are. */
  manual(within: () => (Document | ShadowRoot)[]) {
    roots = within;
    now = real.now(); manual = true;
    hold(false);
  },
  get isManual() { return manual; },
  /**
   * One frame of `dt` ms: each timer due in it fires at its time (in order, what it starts let run), then the frame's
   * animation callbacks, then the CSS animations move on, the new ones from their start.
   */
  async advance(dt: number) {
    const end = now + dt;
    hold(true);
    for (let d = due(end), n = 0; d && n < 5000; d = due(end), n++) {
      now = Math.max(now, d[1].at);
      fire(d[0], d[1]);
      await turn();
    }
    now = end;
    runFrames(now);
    await turn();
    hold(true);
    moveAnimations(dt);
    await turn();
  },
  /** A real turn of the loop (what is loading lands). */
  turn,
};
