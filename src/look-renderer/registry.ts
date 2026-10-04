// What the experimental look renderer supports, in one place. Validation reads it, and so will the capability
// reference the authoring agent is given: a name that is not here is reported as unsupported, never ignored.
export const SCHEMA_VERSION = 1;
/** Shared authoring/GPU limits. Keep validation and shader array/loop sizes in agreement. */
export const MAX_GRADIENT_STOPS = 8;
export const MAX_SHADOW_HULL_POINTS = 64;
export const MAX_SHADOW_SEGMENTS = Math.floor(MAX_SHADOW_HULL_POINTS / 2);
export const MAX_SHADOW_BLUR_RADIUS = 128;

export const NODE_KINDS = ['group', 'box', 'cylinder', 'circle-stroke'] as const;
export const GRAPHIC_KINDS = ['text'] as const;
export const PROJECTIONS = ['orthographic'] as const;
export const MATERIAL_MODELS = ['solid', 'face-palette', 'gradient'] as const;
export const SHADOW_MODELS = ['swept-hull'] as const;
export const FACES = ['positiveX', 'negativeX', 'positiveY', 'negativeY', 'positiveZ', 'negativeZ'] as const;
/** Where a gradient's 0→1 runs: across the object, left to right as the camera sees it. */
export const GRADIENT_AXES = ['view-x'] as const;
/** Which camera's "left to right" a gradient follows: the current one, or the scene's reference camera. */
export const GRADIENT_FOLLOW = ['view', 'reference'] as const;
/** Canvas (Skia) dithers gradients with an 8 × 8 ordered matrix; 'none' writes the plain interpolation. */
export const DITHERS = ['none', 'ordered-8x8'] as const;
/** The surface a circle stroke lies on, which decides what hides it: its own plane, or the wall of its cylinder. */
export const STROKE_SURFACES = ['plane', 'cylinder'] as const;
/** How much of a circle is stroked: all of it, or the half facing the camera, ending in butt caps. */
export const STROKE_ARCS = ['full', 'view-front'] as const;
export const EASES = ['linear', 'eio', 'eout', 'ein', 'bout'] as const;
/** Node properties a track may animate, and the value each takes. */
export const NODE_TRACK_PROPERTIES = { position: 'vec3', opacity: 'number' } as const;
/** Camera properties a track may animate, and the value each takes. */
export const CAMERA_TRACK_PROPERTIES = { target: 'vec3', yawDeg: 'number', elevationDeg: 'number', distance: 'number', viewHeight: 'number' } as const;
export const CAMERA_TARGET = '$camera';

/** Bounded tracks clamp easing progress to [0, 1]; position and yaw may overshoot. */
export function boundedTrack(target: string, property: string): boolean {
  return target === CAMERA_TARGET
    ? ['distance', 'viewHeight', 'elevationDeg'].includes(property)
    : property === 'opacity';
}
