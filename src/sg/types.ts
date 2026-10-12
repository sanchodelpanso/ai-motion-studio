// The scene graph format (docs/scene-graph.md): a scene is one tree of entities; an entity's components say what it
// is (a primitive shape, a prefab, a camera, a clip), where it is, how it looks and how it moves. Animation is
// components (`anim`) and entities (`clip`). A look is a theme: palette, fonts, materials, shadows, its background
// subtree and its prefab library. Values typed `Num` are numbers or expressions (expr.ts).

/** A number, or an expression over the scope: a prefab's parameters, repeat indices, and the scene time `t`. */
export type Num = number | string;
/** A point: local coordinates [x, y] or [x, y, z]; a ground pixel { ground: [px, py], z }; or (in `move.to`) "id.anchor". */
export type Point = Num[] | { ground: [Num, Num]; z?: Num } | string;

/** A paint: a colour (#hex, rgb()), a palette key ("side"), "mix(a,b,k)", "=param", a gradient or a pattern. */
export type Paint = string | Gradient | Pattern;
/** The kit's textures as a fill: halftone dots, hatching or grain, tiled; `offset` shifts the tiling (a grain that boils). */
export interface Pattern { pattern: 'halftone' | 'hatch' | 'grain'; col?: string; size?: Num; gap?: Num; density?: Num; lw?: Num; angle?: Num; offset?: [Num, Num] }
/**
 * A linear gradient. Its ends are in the shape's own unit frame: a box face's [s, t] (0..1 along its first edge and
 * up), otherwise the shape's bounds ([0, 0] top left, [1, 1] bottom right). `axis` keeps only x or y of the ends,
 * as a look's helper often did (a gradient straight down, whatever the face's slant).
 */
export interface Gradient {
  stops: [Num, string][]; from?: Num[]; to?: Num[]; axis?: 'x' | 'y';
  /** Radial instead: from a circle of r0 to one of r1 around `at`, the radii in widths of the shape's bounds. */
  radial?: { at: Num[]; r0: Num; r1: Num };
}

export interface Style {
  fill?: Paint; stroke?: Paint; width?: Num; dash?: Num[]; cap?: 'butt' | 'round' | 'square'; join?: 'round' | 'bevel' | 'miter'; alpha?: Num;
  /** A soft drop shadow under what it paints (frame pixels). */
  shadow?: { color: string; blur: Num; dx?: Num; dy?: Num };
  /** How it mixes with what is under it: multiply, screen, overlay, lighter… ("=param" allowed). */
  blend?: string;
  /** Fill holes where the path crosses itself ('evenodd'). */
  rule?: 'nonzero' | 'evenodd';
}
/** A stroke drawn under or over the others along the same line, offset in frame pixels (a pipe's shade and gleam). */
export interface StrokeLayer { stroke: Paint; width: Num; offset?: [Num, Num]; dash?: Num[]; alpha?: Num }

/** What the renderer draws. 3D shapes stand on their entity's ground point; 2D shapes face the camera. */
export type Shape =
  | { kind: 'box'; w: Num; d: Num; h: Num }
  /** The side of an upright cylinder (and its top, when its material or style gives one). */
  | { kind: 'cylinder'; r: Num; h: Num; top?: boolean }
  /** An ellipse on the ground (a circle as the camera draws circles), or flat in the frame (plane: 'screen'). */
  | { kind: 'ellipse'; r?: Num; rx?: Num; ry?: Num; part?: 'full' | 'front' | 'back'; plane?: 'ground' | 'screen' }
  /** A disc facing the camera; with `from` and `sweep` (radians, clockwise from 3 o'clock) an arc: a progress ring. */
  | { kind: 'circle'; r: Num; from?: Num; sweep?: Num }
  /** A quadratic curve from `from` to `to` bowed by `bend` (the kit's arrow), drawn on to `progress`, with a head. */
  | { kind: 'curve'; from: Num[]; to: Num[]; bend?: Num; progress?: Num; head?: Num }
  | { kind: 'rect'; w: Num; h: Num; r?: Num; align?: 'center' | 'top-left' }
  /** Points in local space ([x, y, z], projected) or offsets in frame pixels from the entity ([x, y]). */
  | { kind: 'poly'; points: Num[][] }
  | { kind: 'line'; points: Point[]; progress?: Num; layers?: StrokeLayer[] }
  /** Lines every `step` pixels across w × h, stroked as one path (a look's faint grid). */
  | { kind: 'grid'; w: Num; h: Num; step: Num }
  | { kind: 'text'; text: string; size?: Num; weight?: Num; font?: 'display' | 'mono'; align?: 'left' | 'center' | 'right'; baseline?: 'alphabetic' | 'middle' | 'top'; spacing?: Num }
  /**
   * A path in frame pixels from the entity, like an SVG path: ["M", x, y], ["L", x, y], ["Q", cx, cy, x, y],
   * ["C", c1x, c1y, c2x, c2y, x, y], ["A", x, y, r, from, to, ccw?] (an arc), ["E", x, y, rx, ry, rotation, from, to]
   * (an ellipse), ["R", x, y, w, h, r] (a rounded rect), ["Z"]. Several subpaths fill as one (holes with rule 'evenodd').
   */
  | { kind: 'path'; d: (string | Num)[][] };

/** A cast shadow from the shape's footprint, offset by dx, dy (scaled with the shape); the look says its colour. */
export interface ShadowSpec { dx: Num; dy: Num; style?: string; alpha?: Num }

/** Keyframes: [time, value, ease into this key]. A value is a number or a list of numbers (a point). */
export type Key = [Num, Num | Num[], string?];

export type Anim =
  | { keys: Record<string, Key[]> }
  | { pop: Num; dur?: Num }
  | { fade: { in?: [Num, Num]; out?: [Num, Num] } }
  | { show: Num }
  | { hide: Num }
  /** A progress 0 → 1 over [start, end] into a prop (default `p`): a line drawing on, a callout writing in. */
  | { draw: [Num, Num]; ease?: string; prop?: string }
  /** To a point, a ground pixel or an anchor, from where it is when the move starts; `arc` lifts the path (frame px). */
  | { move: { at: Num; dur: Num; to: Point; z?: Num; arc?: Num; ease?: string } }
  | { land: { at: Num; k?: Num } }
  | { shake: { at: Num; amp?: Num; dur?: Num; axis?: 'x' | 'y' } }
  /** A sine on a property: x, y, z, opacity, nudge.x, nudge.y or props.<name>. */
  | { wave: { prop: string; amp: Num; freq: Num; phase?: Num } }
  /** A text's words in, staggered, with highlight plates (kinetic type). */
  | { words: { at: Num; out?: Num; stagger?: Num; hl?: number[]; hlFill?: string; hlInk?: string } }
  /** A text typed on, `cps` characters a second, behind a caret that fades once it is typed (the kit's typeOn). */
  | { type: { at: Num; cps?: Num; caret?: boolean } };

/** The shared kit: prefabs every look inherits (a look's own prefab of the same name wins). */
export interface Kit { prefabs: Record<string, Prefab> }

/** An animation as an entity: the same components applied to each target, offset by `at` and `stagger`. */
export interface Clip { targets: string[]; at?: Num; stagger?: Num; anim: Anim[] }

export interface CameraDef {
  /** flat: frame pixels; iso: the looks' isometric; perspective: a lens at `eye` looking along +y, z up. */
  projection?: 'flat' | 'iso' | 'perspective';
  /** Perspective: where the eye is [x, y, z], its focal length in frame pixels, and the frame point straight ahead. */
  eye?: Num[]; focal?: Num; center?: [Num, Num];
  /** The frame point looked at, and the zoom (the kit's camera keys). */
  at?: [Num, Num]; zoom?: Num;
  /** How a ground circle is drawn, as [rx, ry] per unit of radius: the looks' own isometric cheat is [1, 0.5]. */
  circle?: [number, number];
}

export interface Entity {
  id?: string;
  /** What it is, for people and models reading the tree. */
  note?: string;
  shape?: Shape;
  /** A prefab, by name, from the look's library. */
  use?: string;
  props?: Record<string, unknown>;
  camera?: CameraDef;
  clip?: Clip;
  /** Where it is in its parent: world units, or frame pixels in plane and screen space. */
  at?: Num[];
  /** Placed where its ground point lands on this frame pixel (the inverse of the projection). */
  ground?: [Num, Num];
  /** A shift in frame pixels after projection: a cheat the originals use (a joint 5 px below its pipe's end). */
  nudge?: [Num, Num];
  scale?: Num | Num[];
  /** Turned in the frame, radians clockwise (plane and screen space; children turn with it). */
  rotate?: Num;
  opacity?: Num;
  /** world: projected by the camera; plane: frame pixels under the camera; screen: frame pixels, fixed. */
  space?: 'world' | 'plane' | 'screen';
  /** Draw order before depth: higher draws later. Only an entity at the top of the scene (or the background) sorts. */
  layer?: Num;
  material?: string;
  style?: Style;
  shadow?: ShadowSpec | false;
  anim?: Anim[];
  /** Its shape clips its children: they draw only inside it (the shape still paints if it has a style). */
  mask?: boolean;
  /** Shown only while this is true. */
  if?: Num;
  /** One copy per index; `as` names the index in the copies' expressions. */
  repeat?: { count: Num; as: string };
  children?: Entity[];
}

export interface Prefab {
  note?: string;
  /** Parameters and their defaults: a number default takes expressions, a list of numbers is a point, a string is text. */
  params: Record<string, unknown>;
  /** Named points in the prefab's own space, others move to and stand on ("pedestal.top"). */
  anchors?: Record<string, Num[]>;
  children: Entity[];
}

export interface Material {
  /** Box faces: in iso, left (toward the viewer's left) and right; in perspective, front (facing the eye) and side. */
  top?: Paint; left?: Paint; right?: Paint; front?: Paint;
  side?: Paint;
  /** Strokes along a box's edges, in unit coordinates: x and y from −1 to 1, z from 0 (ground) to 1 (top). */
  edges?: { points: number[][]; stroke: Paint; width: Num; alpha?: Num }[];
  /** For a cylinder's top. */
  topStroke?: Paint; topWidth?: Num;
}

export interface Theme {
  id: string;
  name: string;
  palette: Record<string, string>;
  fonts: { display: string; mono: string; weight?: number };
  camera: CameraDef;
  materials: Record<string, Material>;
  shadows: Record<string, { color: string; blur: number; alpha: number }>;
  /** Drawn first in every frame, under the camera's reach (screen space unless said). */
  background: Entity[];
  /** Drawn over everything in every frame (grain, a vignette, dust). */
  overlay?: Entity[];
  /** The colour under transitions. */
  backdrop?: string;
  /** The look's corner radius (plates, chips). */
  radius?: number;
  /** How the shared kit's prefabs draw in this look: a flat drop shadow under plates and marks (true: straight down),
   *  and a line around them. In every prefab's expressions as kitShadow (0/1), kitShadowDx, kitShadowDy, kitR. */
  kit?: { shadow?: boolean | [number, number]; line?: { color: string; width: number } };
  prefabs: Record<string, Prefab>;
  /** The look's own scenes this theme was rewritten from, by app id. */
  source?: { look: string; version: string };
}

export type Transition = 'cut' | 'fade' | 'dissolve' | 'slide' | 'clock' | 'punch' | 'whip' | 'iris' | 'wipe';

export interface SceneDoc {
  sg: 1;
  id: string;
  title?: string;
  /** The look it is drawn in: a theme id. */
  look: string;
  duration: number;
  transition?: Transition;
  root: Entity;
}
