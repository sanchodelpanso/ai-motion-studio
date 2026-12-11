// Types for rig.js, the bean rig, for the app's character editor (src/characters/).
export interface BeanShot {
  name: string;
  about?: string;
  camera?: { viewH?: number; cx?: number; ground?: number };
  set?: Record<string, unknown>;
  motion: { text: string; sec: number }[];
  path?: { t: number; x: number }[];
  locks?: { from: number; to: number; take: string }[];
  pins?: BeanPin[];
  beats?: Record<string, unknown>[];
  samples?: number;
  take?: string;
  [k: string]: unknown;
}
/** A hand or foot on a spot of the stage at a time (or held there until `to`). */
export interface BeanPin {
  limb: 'LH' | 'RH' | 'LF' | 'RF';
  t: number;
  to?: number;
  x: number;
  y: number;
  /** the spot for Kimodo's person, in metres, in the space of a take placed at x0, s stage units a metre */
  k: [number, number, number];
  root: [number, number];
  x0: number;
  s: number;
}
export interface BeanClip {
  name?: string;
  fps: number;
  joints: string[];
  frames: number[][][];
  segments?: { text: string; start: number; frames: number }[];
  origin?: number;
  travel?: number;
  [k: string]: unknown;
}
export interface BeanStage {
  loadShot(shot: BeanShot, clip: BeanClip | null): void;
  loadClip(clip: BeanClip): void;
  renderAt(t: number): void;
  resize(): void;
  poseOf(t: number): { root: { x: number; y: number; z: number } };
  readonly duration: number;
  readonly fps: number;
  readonly about: string;
  readonly segments: { text: string; from: number; to: number }[];
  readonly marks: { at: number; text: string }[];
  readonly placement: { x0: number; s: number } | null;
  frameRect(): { x0: number; x1: number; y0: number; y1: number };
  setView(v: { cx: number; cy: number; viewH: number } | null): void;
  toPx(x: number, y: number): [number, number];
  fromPx(px: number, py: number): [number, number];
  rig(): { root: [number, number]; hands: Record<'L' | 'R', [number, number]>; feet: Record<'L' | 'R', [number, number]>; wrists: Record<'L' | 'R', [number, number]>; ankles: Record<'L' | 'R', [number, number]>; top: number } | null;
  setPins(pins: BeanPin[] | null): void;
  setPath(path: { t: number; x: number }[] | null): void;
  pinWeight(pin: BeanPin, t: number): number;
  pinToClip(limb: BeanPin['limb'], t: number, x: number, y: number): Pick<BeanPin, 'k' | 'root' | 'x0' | 's'>;
  dispose(): void;
}
export const TRAVEL_PER_METRE: number;
export const SEGMENT_HOLD: number;
export function createBean(canvas: HTMLCanvasElement, opts?: { zoom?: number; cx?: number; cy?: number; yaw?: number; follow?: boolean; pixelRatio?: number; preserve?: boolean }): BeanStage;
