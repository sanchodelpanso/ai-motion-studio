// Types for rig.js, the bean rig, for the app's character editor (src/characters/).
export interface BeanShot {
  name: string;
  about?: string;
  /** pitch: degrees the camera looks down, so a set's floor shows its depth (0: straight on) */
  camera?: { viewH?: number; cx?: number; ground?: number; pitch?: number };
  set?: Record<string, unknown>;
  motion: { text: string; sec: number }[];
  path?: { t: number; x: number }[];
  locks?: { from: number; to: number; take: string }[];
  pins?: BeanPin[];
  beats?: Record<string, unknown>[];
  samples?: number;
  take?: string;
  /** a shot of several beans: each its own look, size, spot and part (then motion, path and the rest are theirs) */
  actors?: BeanActor[];
  /** the shot's length when its actors share a clock (a voiced scene's) */
  duration?: number;
  /** the narration it plays with: a board's scene */
  voice?: { board: string; scene: string };
  [k: string]: unknown;
}
/** One bean of a shot of several. */
export interface BeanActor {
  id: string;
  /** maya | granibot | dad | bean, or colours of its own */
  look?: string | Record<string, unknown>;
  scale?: number;
  /** depth: behind the others below 0 */
  z?: number;
  /** where it stands with no path */
  x?: number;
  face?: 'camera' | 'left' | 'right';
  motion: { text: string; sec: number }[];
  path?: { t: number; x: number }[];
  locks?: { from: number; to: number; take: string }[];
  pins?: BeanPin[];
  samples?: number;
  take?: string;
  [k: string]: unknown;
}
/** What the rig answers for one actor (a one-bean shot's actor is 'bean'): in stage units, but poseOf in the actor's own (times K). */
export interface BeanActorStage {
  readonly id: string;
  readonly K: number;
  poseOf(t: number): { root: { x: number; y: number; z: number } };
  readonly duration: number | null;
  readonly fps: number;
  readonly segments: { text: string; from: number; to: number }[];
  readonly placement: { x0: number; s: number } | null;
  rig(): ReturnType<BeanStage['rig']>;
  setPins(pins: BeanPin[] | null): void;
  setPath(path: { t: number; x: number }[] | null): void;
  pinWeight(pin: BeanPin, t: number): number;
  pinToClip(limb: BeanPin['limb'], t: number, x: number, y: number, z?: number): Pick<BeanPin, 'k' | 'root' | 'x0' | 's'>;
  /** a pin's point on the 3D stage (an older pin with no z: its limb's depth at its time) */
  pinAt(pin: BeanPin): Vec3;
}
/** A point on the 3D stage, in stage units: x across, y up from the floor, z toward the camera. */
export type Vec3 = [number, number, number];
/** A hand, foot or the head on a point of the 3D stage at a time (or held there until `to`). */
export interface BeanPin {
  /** a hand, a foot, or the head (the body tips about its hips to point its top there) */
  limb: 'LH' | 'RH' | 'LF' | 'RF' | 'HD';
  t: number;
  to?: number;
  x: number;
  /** height above the floor (not where it shows on a tilted camera) */
  y: number;
  /** depth, toward the camera; an older pin has none: its limb's own depth then */
  z?: number;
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
  /** a shot of several actors takes a clip for each, by id */
  loadShot(shot: BeanShot, clip: BeanClip | Record<string, BeanClip | null> | null): void;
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
  /** tan of the shot camera's tilt: a point at depth z shows at y - z * tilt */
  readonly tilt: number;
  /** the 3D view: the stage drawn on a canvas of its own too, from a free camera (null takes it away) */
  attachFree(canvas: HTMLCanvasElement | null): void;
  /** the 3D view's camera (null: where it starts); draws it */
  setFree(o: FreeOrbit | null): void;
  /** where the 3D view's camera starts: the shot's frame from the front right */
  freeRest(): FreeOrbit;
  /** the camera after a drag of (dx, dy) CSS px across the 3D view: what is under the pointer moves with it */
  panFree(o: FreeOrbit, dx: number, dy: number): FreeOrbit;
  renderFree(): void;
  /** where things show in the shot (x, y on the screen), and `at`: each pinnable limb's point on the 3D stage */
  rig(): { root: [number, number]; hands: Record<'L' | 'R', [number, number]>; feet: Record<'L' | 'R', [number, number]>; wrists: Record<'L' | 'R', [number, number]>; ankles: Record<'L' | 'R', [number, number]>; top: number; head: [number, number]; pivot: [number, number]; at: Record<BeanPin['limb'], Vec3> } | null;
  setPins(pins: BeanPin[] | null): void;
  setPath(path: { t: number; x: number }[] | null): void;
  pinWeight(pin: BeanPin, t: number): number;
  pinToClip(limb: BeanPin['limb'], t: number, x: number, y: number, z?: number): Pick<BeanPin, 'k' | 'root' | 'x0' | 's'>;
  pinAt(pin: BeanPin): Vec3;
  /** a stage point in the 3D view, CSS px; null behind its camera */
  freePx(x: number, y: number, z: number): [number, number] | null;
  /** the stage point under (px, py) of the 3D view, on the plane through `at` that faces its camera */
  freeFrom(px: number, py: number, at: Vec3): Vec3;
  actor(id: string): BeanActorStage | null;
  readonly actors: string[];
  dispose(): void;
}
export const TRAVEL_PER_METRE: number;
export const SEGMENT_HOLD: number;
export function createBean(canvas: HTMLCanvasElement, opts?: { zoom?: number; cx?: number; cy?: number; yaw?: number; follow?: boolean; pixelRatio?: number; preserve?: boolean }): BeanStage;

/** The 3D view's camera: turned about a target (yaw 0 = from the front, pitch up from level), dist away. */
export interface FreeOrbit { yaw: number; pitch: number; dist: number; tx: number; ty: number; tz: number }
