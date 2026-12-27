// Pure deterministic motion tokens, easing curves, damped springs, and interpolation helpers.
// Zero state, zero timers, zero Math.random().

export const MOTION = {
  // Durations (seconds)
  enterFast: 0.32,
  enter: 0.50,
  exitRatio: 0.65,       // Exits ~65% of entry length
  exitFast: 0.22,
  exit: 0.34,
  staggerTab: 0.040,     // 40 ms stagger for tab pile
  staggerSlot: 0.045,    // 45 ms stagger for station slots
  staggerHeader: 0.25,   // 0.25 s stagger for station headers in S02
  staggerDetail: 0.35,   // 0.35 s stagger for real detail highlights in S04
  fold: 1.35,            // Signature chaos -> workbench fold
  dive: 1.40,            // Camera dive into Station 1
  pullback: 1.42,        // Camera pullback to macro in S04 (clamped to scene tail)
  springDrop: 0.54,      // Card drop spring settle window
  caretHalfPeriod: 0.53, // 0.53 s on, 0.53 s off
  // Spring physics parameters
  dropSpring: { omega: 17.5, zeta: 0.68 },
  chipSpring: { omega: 20.0, zeta: 0.66 },
  snapSpring: { omega: 22.0, zeta: 0.72 },
};

export function clamp01(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x;
}

export function clamp(x, lo, hi) {
  return x < lo ? lo : x > hi ? hi : x;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function progress(t, start, dur) {
  if (dur <= 0) return t >= start ? 1 : 0;
  return clamp01((t - start) / dur);
}

export function remap(x, inMin, inMax, outMin = 0, outMax = 1) {
  if (inMax === inMin) return x >= inMax ? outMax : outMin;
  return lerp(outMin, outMax, clamp01((x - inMin) / (inMax - inMin)));
}

// Decelerate on arrival (entries)
export function easeOutCubic(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

export function easeOutQuart(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 4);
}

export function easeOutExpo(x) {
  const t = clamp01(x);
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

// Accelerate on departure (exits)
export function easeInCubic(x) {
  const t = clamp01(x);
  return t * t * t;
}

export function easeInQuart(x) {
  const t = clamp01(x);
  return t * t * t * t;
}

// Symmetric S-curves for camera travel & morphs
export function easeInOutCubic(x) {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeInOutQuart(x) {
  const t = clamp01(x);
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

export function easeInOutExpo(x) {
  const t = clamp01(x);
  if (t === 0 || t === 1) return t;
  return t < 0.5
    ? Math.pow(2, 20 * t - 10) / 2
    : (2 - Math.pow(2, -20 * t + 10)) / 2;
}

// Analytic damped harmonic oscillator: starts at 0 with zero initial velocity, settles at 1.
// For 0 < zeta < 1 (underdamped), produces a crisp physical overshoot and smooth settle.
export function dampedSpring(dt, omega = 17.5, zeta = 0.68) {
  if (dt <= 0) return 0;
  if (dt > 2.5) return 1;
  const wd = omega * Math.sqrt(Math.max(1e-6, 1 - zeta * zeta));
  const env = Math.exp(-zeta * omega * dt);
  return 1 - env * (Math.cos(wd * dt) + (zeta * omega / wd) * Math.sin(wd * dt));
}

// Deterministic caret blink: 0.53 s on, 0.53 s off, starting visible at tStart.
export function caretBlink(t, tStart, halfPeriod = MOTION.caretHalfPeriod) {
  if (t < tStart) return 0;
  return Math.floor((t - tStart) / halfPeriod) % 2 === 0 ? 1 : 0;
}

// Seeded PRNG (mulberry32) for deterministic subtle layout jitter if ever needed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
