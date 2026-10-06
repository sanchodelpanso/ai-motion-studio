// The authoring format, version 1: a look (the recipe: palette, materials, shadows, text styles) and a scene (nodes,
// screen graphics, camera and tracks). Shape is checked here; what the renderer can do is checked in validate.ts.
//
// Units: one world unit is one logical pixel (of the 1600 × 900 frame) at the reference camera's zoom. Sizes, radii,
// positions and stroke widths are world units; a stroke's width is measured across the screen, so it does not
// foreshorten. Shadow blur is in output pixels, as Canvas blurs (its filter ignores the transform).
import { z } from 'zod';
import { DITHERS, FACES, GRADIENT_AXES, GRADIENT_FOLLOW, MAX_GRADIENT_STOPS, MAX_SHADOW_BLUR_RADIUS, MAX_SHADOW_SEGMENTS, SCHEMA_VERSION, STROKE_ARCS, STROKE_SURFACES } from './registry.ts';

const finite = z.number().finite();
const vec3 = z.tuple([finite, finite, finite]);
const vec2 = z.tuple([finite, finite]);
const positive = finite.positive();
const unit = finite.min(0).max(1);
export const id = z.string().regex(/^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9-]*)*$/, 'ids are lowercase words joined by "-" or "/"');
const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'colours are #RRGGBB');
const basis = z.tuple([vec3, vec3, vec3]).superRefine((b, ctx) => {
  const [x, y, z] = b;
  const det = x[0] * (y[1] * z[2] - y[2] * z[1]) - y[0] * (x[1] * z[2] - x[2] * z[1]) + z[0] * (x[1] * y[2] - x[2] * y[1]);
  if (Math.abs(det) < 1e-6) ctx.addIssue({ code: 'custom', message: 'basis axes must be independent' });
  if (Math.abs(x[1]) > 1e-6 || Math.abs(z[1]) > 1e-6 || Math.abs(y[0]) > 1e-6 || Math.abs(y[2]) > 1e-6 || y[1] <= 0) {
    ctx.addIssue({ code: 'custom', message: 'v1 geometry transforms keep X/Z on the ground and map +Y straight up' });
  }
});

/** A gradient stop: where (0–1), which palette colour, and its alpha when it is not opaque. */
const stop = z.union([z.tuple([unit, id]), z.tuple([unit, id, unit])]);

export const MaterialSchemas = {
  solid: z.strictObject({ model: z.literal('solid'), color: id }),
  'face-palette': z.strictObject({ model: z.literal('face-palette'), faces: z.record(z.enum(FACES), id) }),
  gradient: z.strictObject({
    model: z.literal('gradient'),
    stops: z.array(stop).min(2).max(MAX_GRADIENT_STOPS).refine(s => s.every((x, i) => i === 0 || x[0] >= s[i - 1][0]), 'stops must not go back'),
    axis: z.enum(GRADIENT_AXES),
    follow: z.enum(GRADIENT_FOLLOW),
    dither: z.enum(DITHERS),
  }),
};

export const ShadowSchemas = {
  'swept-hull': z.strictObject({
    model: z.literal('swept-hull'), color: id, opacity: unit,
    blur: finite.min(0).max(MAX_SHADOW_BLUR_RADIUS / 3), blurUnits: z.literal('output-px'),
  }),
};

export const LookSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id,
  palette: z.record(id, hex),
  materials: z.record(id, z.record(z.string(), z.unknown())),
  shadows: z.record(id, z.record(z.string(), z.unknown())).default({}),
  /** Named, calibrated form transforms. Scene authors select one by role instead of writing matrices. */
  geometryTransforms: z.record(id, z.strictObject({ basis })).default({}),
  textStyles: z.record(id, z.strictObject({
    fontFamily: z.string().min(1), fontWeight: z.number().int().min(1).max(1000), fontSize: positive,
    units: z.literal('logical-px'), color: id, align: z.enum(['left', 'center', 'right']),
    baseline: z.enum(['alphabetic', 'top', 'middle', 'bottom']), letterSpacing: finite,
  })),
});

/** A caster's shadow: the look's shadow style, the sweep across its base plane, and its footprint's resolution. */
const castShadow = z.strictObject({
  style: id,
  /** World vector [x, z] the footprint is swept along, on the caster's base plane. */
  sweep: vec2,
  /** Points the round footprint is sampled at (the library's helpers use 12). */
  segments: z.number().int().min(3).max(MAX_SHADOW_SEGMENTS).optional(),
  opacity: unit.optional(),
});

const nodeBase = {
  id,
  parent: id.optional(),
  /** Multiplies into its children's, as Canvas globalAlpha does. */
  opacity: unit.optional(),
};
const boxFaces = z.strictObject({
  positiveX: id, negativeX: id, positiveY: id, negativeY: id, positiveZ: id, negativeZ: id,
});
/** Node shapes by kind. The kind is checked against the registry first, so an unknown one is "unsupported". */
export const NodeSchemas = {
  group: z.strictObject({ ...nodeBase, kind: z.literal('group'), position: vec3 }),
  box: z.strictObject({
    ...nodeBase, kind: z.literal('box'),
    size: vec3.refine(v => v.every(n => n > 0), 'sizes must be positive'), position: vec3,
    material: z.union([id, boxFaces]), geometryTransform: id.optional(), shadow: castShadow.optional(),
  }),
  /** A cylinder standing on local Y, positioned by its centre. Its caps are drawn only when they have a material. */
  cylinder: z.strictObject({
    ...nodeBase, kind: z.literal('cylinder'),
    radius: positive, height: positive, position: vec3,
    material: z.union([id, z.strictObject({ side: id, top: id.optional(), bottom: id.optional() })]),
    segments: z.number().int().min(8).max(512).optional(),
    shadow: castShadow.optional(),
  }),
  /** A circle in the local XZ plane, centred on position, stroked `width` world units wide across the screen. */
  'circle-stroke': z.strictObject({
    ...nodeBase, kind: z.literal('circle-stroke'),
    radius: positive, position: vec3, width: positive, material: id,
    surface: z.enum(STROKE_SURFACES), arc: z.enum(STROKE_ARCS),
  }),
};

export const GraphicSchemas = {
  text: z.strictObject({ id, kind: z.literal('text'), space: z.literal('screen'), position: vec2, text: z.string().min(1), style: id }),
};

export const CameraSchema = z.strictObject({
  projection: z.string(),
  rig: z.literal('orbit'),
  target: vec3,
  distance: positive,
  yawDeg: finite,
  elevationDeg: finite.gte(-89).lte(89),
  viewHeight: positive,
  near: positive,
  far: positive,
});

/** Tracks obey the same value constraints as the corresponding static properties. */
export const NodeTrackSchemas = { position: vec3, opacity: unit };
export const CameraTrackSchemas = {
  target: CameraSchema.shape.target, yawDeg: CameraSchema.shape.yawDeg,
  elevationDeg: CameraSchema.shape.elevationDeg, distance: CameraSchema.shape.distance,
  viewHeight: CameraSchema.shape.viewHeight,
};

export const TrackSchema = z.strictObject({
  target: z.string(),
  property: z.string(),
  keys: z.array(z.strictObject({ time: finite.nonnegative(), value: z.union([finite, vec3]), ease: z.string().optional() })).min(1),
});

export const SceneSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id,
  look: id,
  frame: z.strictObject({ width: z.number().int().positive(), height: z.number().int().positive() }),
  duration: positive,
  seed: z.number().int(),
  background: z.strictObject({ color: id, space: z.literal('screen') }),
  nodes: z.array(z.record(z.string(), z.unknown())),
  graphics: z.array(z.record(z.string(), z.unknown())),
  camera: CameraSchema,
  tracks: z.array(TrackSchema),
});

export type Material = { [K in keyof typeof MaterialSchemas]: z.infer<typeof MaterialSchemas[K]> }[keyof typeof MaterialSchemas];
export type Shadow = z.infer<typeof ShadowSchemas['swept-hull']>;
export type GeometryTransform = z.infer<typeof LookSchema>['geometryTransforms'][string];
export type Look = Omit<z.infer<typeof LookSchema>, 'materials' | 'shadows'> & { materials: Record<string, Material>; shadows: Record<string, Shadow> };
export type SceneNode = { [K in keyof typeof NodeSchemas]: z.infer<typeof NodeSchemas[K]> }[keyof typeof NodeSchemas];
export type Graphic = z.infer<typeof GraphicSchemas['text']>;
export type Camera = z.infer<typeof CameraSchema>;
export type Track = z.infer<typeof TrackSchema>;
export type Scene = Omit<z.infer<typeof SceneSchema>, 'nodes' | 'graphics'> & { nodes: SceneNode[]; graphics: Graphic[] };
