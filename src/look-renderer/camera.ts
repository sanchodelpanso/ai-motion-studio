// The orbit camera: where it sits for a yaw and elevation around its target, its basis, and how a world point maps to
// the logical frame (origin top-left, Y down). Pure maths, shared by the renderer and anything that places things
// against the reference view.
export type Vec3 = [number, number, number];

export interface OrbitState {
  target: Vec3;
  distance: number;
  yawDeg: number;
  elevationDeg: number;
  /** World units across the frame's height. */
  viewHeight: number;
  near: number;
  far: number;
}

export interface OrbitBasis {
  position: Vec3;
  /** Unit vectors: right and up across the screen, forward into it. */
  right: Vec3;
  up: Vec3;
  forward: Vec3;
}

const rad = (deg: number) => deg * Math.PI / 180;
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];

/** position = target + distance × [cos(el) sin(yaw), sin(el), cos(el) cos(yaw)], looking at target, world-up +Y. */
export function orbitBasis(c: OrbitState): OrbitBasis {
  const yaw = rad(c.yawDeg), el = rad(c.elevationDeg);
  const out: Vec3 = [Math.cos(el) * Math.sin(yaw), Math.sin(el), Math.cos(el) * Math.cos(yaw)];
  return {
    position: add(c.target, scale(out, c.distance)),
    right: [Math.cos(yaw), 0, -Math.sin(yaw)],
    up: [-Math.sin(el) * Math.sin(yaw), Math.cos(el), -Math.sin(el) * Math.cos(yaw)],
    forward: scale(out, -1),
  };
}

/** Logical pixels per world unit. */
export const pixelsPerUnit = (c: OrbitState, frameHeight: number) => frameHeight / c.viewHeight;

/** A world point on the logical frame (orthographic). */
export function project(c: OrbitState, p: Vec3, frame: { width: number; height: number }): [number, number] {
  const b = orbitBasis(c), k = pixelsPerUnit(c, frame.height), d = sub(p, c.target);
  return [frame.width / 2 + k * dot(d, b.right), frame.height / 2 - k * dot(d, b.up)];
}

/** The world point on the horizontal plane y = planeY that shows at frame point (x, y), or null when edge-on. */
export function unprojectToPlane(c: OrbitState, x: number, y: number, planeY: number, frame: { width: number; height: number }): Vec3 | null {
  const b = orbitBasis(c), k = pixelsPerUnit(c, frame.height);
  const onView = add(c.target, add(scale(b.right, (x - frame.width / 2) / k), scale(b.up, (frame.height / 2 - y) / k)));
  if (Math.abs(b.forward[1]) < 1e-6) return null;
  const s = (planeY - onView[1]) / b.forward[1];
  return add(onView, scale(b.forward, s));
}
