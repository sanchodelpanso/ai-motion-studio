// A physical spring: a mass on a damped spring released from rest at 0 toward 1, as Remotion's spring() moves
// (the same damping, stiffness and mass, the same defaults and presets). It is solved in closed form, so like every
// other motion here it is a pure function of the time since it started: scrubbing backward is exact. The Canvas
// motion kit (src/storyboard/animatic.ts, ANIMATIC_KIT) carries the same formulas as JavaScript.

export interface SpringConfig { damping: number; stiffness: number; mass: number }

export const SPRING_DEFAULT: SpringConfig = { damping: 10, stiffness: 100, mass: 1 };

/** How it moves: no overshoot; a small one that settles fast; a bounce; slow, with weight. */
export const SPRING_PRESETS = {
  smooth: { damping: 200, stiffness: 100, mass: 1 },
  snappy: { damping: 20, stiffness: 200, mass: 1 },
  bouncy: { damping: 8, stiffness: 100, mass: 1 },
  heavy: { damping: 15, stiffness: 80, mass: 2 },
} as const satisfies Record<string, SpringConfig>;
export type SpringPreset = keyof typeof SPRING_PRESETS;

/** How close to its target a spring has to stay to count as settled. */
const THRESHOLD = 0.005;

const positive = (v: unknown, fallback: number) => typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : fallback;

/** A preset by name, or the config with anything missing or unusable (not a positive number) from the default. */
export function springConfig(how?: SpringPreset | string | Partial<SpringConfig>): SpringConfig {
  const base: Partial<SpringConfig> = typeof how === 'string' ? SPRING_PRESETS[how as SpringPreset] ?? {} : {};
  const own: Partial<SpringConfig> = typeof how === 'object' && how ? how : {};
  return {
    damping: positive(own.damping, positive(base.damping, SPRING_DEFAULT.damping)),
    stiffness: positive(own.stiffness, positive(base.stiffness, SPRING_DEFAULT.stiffness)),
    mass: positive(own.mass, positive(base.mass, SPRING_DEFAULT.mass)),
  };
}

/**
 * Where the spring is `t` seconds after its release: 0 before, then toward 1, past it and back when it is
 * underdamped. Damped at or past critical, it is critically damped (as Remotion's is), so a high damping is a
 * quick ease that never overshoots rather than a slow creep.
 */
export function springAt(t: number, { damping: c, stiffness: k, mass: m }: SpringConfig): number {
  if (!(t > 0)) return 0;
  const w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m));
  if (z < 1) {
    const w1 = w0 * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w0 * t) * (Math.cos(w1 * t) + (z * w0 / w1) * Math.sin(w1 * t));
  }
  return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
}

const settled = new Map<string, number>();

/** Seconds until the spring stays within half a percent of where it lands (Remotion's measureSpring, in seconds). */
export function springSettle(config: SpringConfig): number {
  const key = `${config.damping}|${config.stiffness}|${config.mass}`;
  const hit = settled.get(key);
  if (hit !== undefined) return hit;
  const { damping: c, stiffness: k, mass: m } = config, w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m)), dt = 1 / 240;
  // Underdamped, it swings inside a decaying envelope: past where that is under the threshold, it has settled.
  const end = Math.min(60, z < 1 ? Math.log(1 / (THRESHOLD * Math.sqrt(1 - z * z))) / (z * w0) : 60);
  let last = 0;
  for (let t = dt; t <= end; t += dt) {
    if (Math.abs(1 - springAt(t, config)) >= THRESHOLD) last = t;
    else if (z >= 1) break; // damped: it only closes in, so the first time it is close is the last time it is far
  }
  const seconds = Math.round((last + dt) * 1000) / 1000;
  settled.set(key, seconds);
  return seconds;
}

/** A spring as an ease over 0 → 1: stretched so it settles exactly at 1 (Remotion's Easing.spring). */
export function springEase(p: number, config: SpringConfig): number {
  if (!(p > 0)) return 0;
  if (p >= 1) return 1;
  return springAt(p * springSettle(config), config);
}
