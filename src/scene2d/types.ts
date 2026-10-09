// Scene 2D: a scene as data rather than canvas code. A shared library says what each object is (its parameters,
// states, parts and anchors, apart from any look); a skin per look says how that look draws it and measures it;
// a video's cast names the objects its scenes share; a scene is a hierarchy of nodes with an explicit initial state
// and a timeline. It compiles to the draw(c, s, d) every 2D scene already is.
//
// The rules that make it predictable:
// - Evaluation is a pure function of time. A scene starts from what its nodes say, never from playback history:
//   seeking to 7.2 s gives what playing to 7.2 s gives, and a scene drawn alone looks as it does in the video.
// - The timeline has two levels. Tracks animate one property of one node (or part) and are all the evaluator knows.
//   Commands (appear, focus, flow…) are what authors and models write; each expands into tracks, and into
//   overlay nodes where it draws something of its own, by fixed rules (expand.ts).
// - One property, many commands: segments are ordered by start time (then by their place in the timeline). A segment
//   starting while another runs interrupts it, starting from the value the property has at that moment, so a value
//   never jumps unless a command says so. Parent and child animate separately: transforms compose, opacity
//   multiplies, a highlight stays on the node it was given to.
// - Geometry comes from skins: each skin measures the object it draws (layout bounds, ink bounds, anchors, parts).
//   A custom node declares its bounds. Layout checks read these, not pixels.

/** Frame coordinates: 1600 × 900, origin top left. */
export type Vec = [number, number];
/** x, y, w, h, relative to a node's origin unless said otherwise. */
export type Box = [number, number, number, number];

// ── The library ──────────────────────────────────────────────────────────────────────────────────────────────

export type ParamDef =
  | { type: 'text'; default: string; max?: number }
  | { type: 'number'; default: number; min?: number; max?: number }
  | { type: 'int'; default: number; min?: number; max?: number }
  | { type: 'bool'; default: boolean }
  | { type: 'enum'; default: string; values: string[] }
  | { type: 'list'; default: string[]; max?: number };

/** A part a timeline may target (`server.light`), and what happens in a skin that does not draw it apart. */
export interface PartDef {
  role: string;
  /** States the part has itself (a slot "compared", an item "sorted"); the first is its default. */
  states?: string[];
  /** An indexed run: slots (`list.slot[3]`) or items (`list.item[v8]`), from schema v1. */
  indexed?: { kind: 'slot'; count: string } | { kind: 'item'; from: string };
  /** When a skin does not measure the part apart. 'object': its highlight, opacity and draw-on apply to the whole
   *  object (highlight the larger, opacity and draw-on multiplied); 'ignore': they are dropped, with a warning. */
  fallback: 'object' | 'ignore';
}

/** What a thing is, in any look: the contract every skin of it keeps. Versioned: a skin names the version it draws. */
export interface ObjectDef {
  id: string;
  version: number;
  /** What it stands for in an explanation. */
  role: string;
  params: Record<string, ParamDef>;
  /** Its states, the first the default. A skin draws each; between two it may blend (StateValue.mix). */
  states: string[];
  parts: Record<string, PartDef>;
  /** Named points every skin places: where links attach, where a label goes. Always at least 'center'. */
  anchors: string[];
  /** Its nominal layout size at scale 1. A skin may differ, and says so in its measure. */
  size: Vec;
  /**
   * Itself and what it extends, nearest first, ending at its archetype, versioned (`['barlist@1', 'sequence@1']`): where
   * a skin is looked up. A skin draws one version of its object; a skin of another version is passed over.
   */
  chain?: string[];
}

// ── Skins ────────────────────────────────────────────────────────────────────────────────────────────────────

/** A state as a skin sees it: the one it is in, and the one it is turning into, `mix` of the way. */
export interface StateValue { from: string; to: string; mix: number }

/** Per-part animated values, an indexed part under its full name (`slot[3]`); parts the timeline never touches are absent. */
export interface PartValue { opacity: number; highlight: number; progress: number; state?: StateValue }

/** Everything a skin draws from. No time: what moves has been resolved by the timeline, so a skin is a still. */
export interface SkinInput {
  params: Record<string, unknown>;
  state: StateValue;
  /** How far it is drawn on, 0–1 (appear in a line look); 1 when fully there. */
  progress: number;
  /** 0–1: how strongly it is highlighted. */
  highlight: number;
  parts: Record<string, PartValue>;
}

/** What a skin says it occupies, around the node's origin. */
export interface Measure {
  /** What spacing and layout use: the object's body. */
  layout: Box;
  /** All it paints, strokes, shadows and glows included: what an off-frame check uses. */
  ink: Box;
  /** Every anchor of the object's definition. */
  anchors: Record<string, Vec>;
  /** The parts it draws apart; a part missing here falls back by its definition. */
  parts: Record<string, Box>;
}

/** How one look draws one object. Written as code (by hand or a model), compiled with the kit in scope. */
export interface Skin {
  object: string;
  /** The object definition version this skin keeps. */
  version: number;
  look: string;
  measure(input: SkinInput): Measure;
  draw(c: CanvasRenderingContext2D, input: SkinInput): void;
}

// ── A video's cast ──────────────────────────────────────────────────────────────────────────────────────────

/** A thing a video's scenes share: which library object, and its identity (the parameters it always has). */
export interface CastMember {
  id: string;
  object: string;
  version: number;
  params: Record<string, unknown>;
  /** What it is in this video ("the orders database"). */
  note?: string;
}

// ── A scene ─────────────────────────────────────────────────────────────────────────────────────────────────

interface NodeBase {
  id: string;
  /** Position: relative to the parent's origin (the frame's for a top-level node). */
  at: Vec;
  scale?: number;
  /** Degrees. */
  rotate?: number;
  opacity?: number;
  /** Order among siblings: lower first. Children always draw after their parent, in their own z order. Links and
   *  what commands draw (focus, packets) are ordered at the top level: links at z -1 unless set, overlays above. */
  z?: number;
  /** In the frame from the first frame; false for things the timeline brings on. Default true. */
  shown?: boolean;
  children?: Node[];
  /** How its children are placed: each by its own `at` (free), in a row or column by their measured sizes, or as a
   *  tree, each child centred under its parent over the width of its own subtree, `level` below it. A tree layout
   *  reaches every descendant that sets none of its own; children's `at` adds to where the layout puts them.
   *  Grid, radial, stack, path and exploded: see layoutOffsets (layouts.ts). */
  layout?: Layout;
}

export type Layout =
  | { type: 'free' }
  | { type: 'row' | 'column'; gap: number }
  | { type: 'tree'; gap: number; level: number }
  | { type: 'grid'; columns: number; gap: number }
  /** `start` in degrees, default -90 (the top). */
  | { type: 'radial'; radius: number; start?: number }
  /** Each child `offset` on from the one before: cards, layers, a pile seen in depth. */
  | { type: 'stack'; offset: Vec }
  /** Along the anchors `through` (`node.anchor`, where they are when the scene opens). */
  | { type: 'path'; through: string[] }
  /** A stack pulled apart along `axis`, `spread` between neighbours; the explode verb animates the spread. */
  | { type: 'exploded'; axis: Vec; spread: number };

/** A library object: a cast member, or an object used in this scene only. */
export interface ObjectNode extends NodeBase {
  kind: 'object';
  /** A cast member: its object and identity. Or `object` for one used here only. */
  cast?: string;
  object?: string;
  /** This scene's variation on the identity (a cast member) or the parameters (a one-off). */
  params?: Record<string, unknown>;
  /** Its state when the scene opens. */
  state?: string;
}

export interface TextNode extends NodeBase {
  kind: 'text';
  text: string;
  /** How the look sets it: its title, a label, small print. */
  role: 'title' | 'label' | 'note';
  align?: 'left' | 'center' | 'right';
}

/** Children held together: moved, faded and laid out as one. */
export interface GroupNode extends NodeBase {
  kind: 'group';
}

/** A connection between two anchors (`server-a.left`), drawn by the look's `link` skin. */
export interface LinkNode extends Omit<NodeBase, 'at'> {
  kind: 'link';
  at?: Vec;
  from: string;
  to: string;
  params?: Record<string, unknown>;
  /** The connector object it is drawn as (its skin by the fallback chain), and that object's starting state. */
  object?: string;
  state?: string;
}

/** Drawing no library object covers yet. It declares what it occupies, and is a candidate for the library. */
export interface CustomNode extends NodeBase {
  kind: 'custom';
  /** The body of function (c, input) with the kit in scope, input as a skin's (params, state, progress, highlight). */
  code: string;
  params?: Record<string, unknown>;
  bounds: Box;
}

export type Node = ObjectNode | TextNode | GroupNode | LinkNode | CustomNode;

// ── The timeline ────────────────────────────────────────────────────────────────────────────────────────────

/** Properties a track animates. Discrete ones (state) switch over the segment, blending as StateValue.mix. */
export type Prop = 'x' | 'y' | 'scale' | 'rotate' | 'opacity' | 'progress' | 'highlight' | 'state' | `param:${string}`;

export type Ease = 'linear' | 'in' | 'out' | 'inOut' | 'back' | 'snap';

/** One change of one property: from the value it has at t0 (or `from`) to `to`, over t0–t1. */
export interface Segment { t0: number; t1: number; to: number | string; from?: number | string; ease: Ease; order: number }

/** The animated property of a node, or of a part (`node.part`). */
export interface Track { target: string; prop: Prop; segments: Segment[] }

export const VERBS = ['appear', 'write', 'vanish', 'fade', 'dim', 'move', 'scale', 'set', 'highlight', 'unhighlight', 'focus', 'flow', 'trace', 'explode', 'follow', 'camera', 'param'] as const;
export type Verb = typeof VERBS[number];

/**
 * [seconds into the scene, verb, target, arguments]. What each expands into is fixed (expand.ts):
 * appear  → opacity and progress 0 → 1 (and scale when the look pops); args: dur, ease. With `stagger`, its whole
 *           subtree instead, one after another `stagger` seconds apart, by depth (the node first, then its children,
 *           then theirs), each link just before the node it leads to.
 * write   → written on, whatever the look's manner: text types on letter by letter (`param:write` 0 → 1, by default
 *           0.05 s a letter, 0.4–2.5 s); an object draws on (progress 0 → 1); both visible from the first moment;
 *           args: dur, ease
 * vanish  → opacity 1 → 0; args: dur
 * fade    → opacity to `to` (0–1); links too; args: to, dur
 * dim     → `fade` to `to` (default 0.25) over a subtree, except `except` (node ids) and what holds them: each faded
 *           at the highest node whose subtree has nothing excepted, so its children fade with it; args: to, except, dur
 * move    → x, y to `to`: a point in the node's parent space, or `node.anchor`, where that anchor is when the scene
 *           opens (converted into the node's parent space); args: to, dur, ease
 * scale   → scale to `to`; args: to, dur, ease
 * set     → state to `to`, of an object or of a part that has states of its own; args: to, dur
 * highlight / unhighlight → highlight 1 / 0; args: dur
 * focus   → an overlay drawn by the look's `focus` skin round the target's layout box (a part's box with `node.part`,
 *           the object's when the skin does not measure the part), drawing on; args: dur, hold
 * flow    → an overlay `packet` travelling a link from its start to its end; args: link (the link node), dur, count, gap
 * trace   → an overlay drawn by the look's `trace` skin along `through` (anchors, `node.anchor`), drawing on over dur
 *           and staying (or fading `hold` seconds after); the target names it; args: through, dur, hold, hop (curves
 *           each step as a hop rather than a straight line)
 * param   → a numeric parameter of an object to `to` over dur (a bar's value; an item's slot during a swap); args:
 *           param, to, dur, ease
 * explode → an exploded layout's spread (its children's distance apart) to `spread`; args: spread, dur, ease
 * follow  → the camera keeps the target centred from t until `until` (or the end), easing onto it and back off over
 *           `dur` (default 0.5 s); its zoom stays the camera's own; args: until, dur
 * camera  → the camera's x, y and zoom; target 'camera'; args: to [x, y], zoom, dur, ease
 */
export type Command = [number, Verb, string, Record<string, unknown>?];

export interface Scene2D {
  id: string;
  title: string;
  /** Seconds. */
  duration: number;
  nodes: Node[];
  timeline: Command[];
}

export interface LookTokens {
  surface: 'paper' | 'line' | 'solid';
  shadow: 'offset' | 'soft' | 'none';
  texture: 'halftone' | 'hatch' | 'grain' | 'none';
  stroke: number;
  radius: number;
  labels: { upper: boolean; brackets: boolean };
}

/** A look as the runtime needs it: its palette and kit settings (the style's P and LOOK), its backdrop, its skins. */
export interface Look2D {
  id: string;
  name: string;
  P: Record<string, string>;
  LOOK: Record<string, unknown>;
  /** The body of function (c, k) painting the 1600 × 900 backdrop, static. */
  background: string;
  /** How text roles are set: font size and weight, colour key of P, letter case left as written. */
  text: Record<TextNode['role'], { size: number; weight: number; mono?: boolean; colour: string }>;
  /** How things come on in this look: drawn on (a line look), popped (a toon), faded (a print); and how long it takes. */
  motion: { appear: 'draw' | 'pop' | 'fade'; dur: number };
  /** Source of each skin, by object id: an object literal { measure(i) {…}, draw(c, i) {…} }, the kit in scope. */
  skins: Record<string, string>;
  /**
   * Design decisions token skins read to draw any object in this look's manner. Derived from LOOK when absent.
   * surface: paper (a raised fill), line (outline over a faint fill), solid (a flat ink fill);
   * shadow: offset (printed out of register), soft, none; texture: the look's shading (halftone, hatch, grain, none);
   * stroke: line weight; radius: corner radius; labels: their case, and whether they sit in [ brackets ].
   */
  tokens?: LookTokens;
}
