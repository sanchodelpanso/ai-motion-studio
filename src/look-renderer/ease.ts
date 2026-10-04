// The easing curves of the Canvas motion kit (src/storyboard/animatic.ts, ANIMATIC_KIT), with the same formulas, so a
// track keyed with "eio" moves exactly as the drawing's eio(seg(...)) did.
import type { EASES } from './registry.ts';

export type Ease = typeof EASES[number];

export const EASE: Record<Ease, (p: number) => number> = {
  linear: p => p,
  ein: p => p * p * p,
  eout: p => 1 - Math.pow(1 - p, 3),
  eio: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
  bout: p => { const k = 1.70158; return 1 + (k + 1) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2); },
};
