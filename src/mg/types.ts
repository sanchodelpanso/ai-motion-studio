// The motion graph (docs/motion-graph-plan.md, MG-06 and MG-07): a scene is a sequence of nodes (component instances)
// and the clips that drive them, as data, each node described in words; how each component looks is canvas code in
// the look, written after the graph and apart from it. A graph plays before any code exists: the wireframe view
// (wireframe.ts) draws every node as its box.
import type { Spend } from '../agents/spend.ts';
import type { Transition } from '../storyboard/animatic.ts';

/** A param's or a key's value: numbers, text, choices, and lists of them (a camera view is [x, y, zoom]). */
export type Value = number | string | boolean | null | Value[] | { [k: string]: Value };

/**
 * A sequence: the scene it pictures, everything on screen, and everything that happens, on the sequence's time. It is
 * kept under its scene's id, or under "<scene>@<take>" for another take of the same scene (an agent's, to compare).
 */
export interface Sequence {
  scene: string;
  /** How long its layout runs, in seconds: the drawing's own length that the solver fits onto the voice. */
  length: number;
  instances: Instance[];
  clips: Clip[];
  /** Component types this sequence defines for itself (the local tier), on top of the board's; one may shadow a board type. */
  components?: Record<string, Omit<ComponentDef, 'type'> & { code?: { file: string; uses?: string[] }; made?: Made }>;
  /** A world in 3D (MG-19): its nodes placed in world units and drawn by 3D components in a 3D look, its camera a 3D view. */
  dim?: '3d';
  /** How it opens from the scene before (MG-11): a transition and its length; left out, the storyboard's camera note's. */
  transition?: { kind: Transition; length: number; at?: [number, number]; scale?: number };
  /**
   * How the camera's cuts inside a 3D take play (2026-11-15, memory note 28: a camera that jumps to a new place in one
   * frame reads as a glitch): a cut is two keys of the camera under two frames apart that differ (src/mg/camcuts.ts).
   * The i-th entry plays the i-th cut, past the list's end its last: "zoom" dives into `at` of the frame before the cut
   * (the middle when left out) as the new view grows out of it, "dissolve" crosses over, "fade" dips through black.
   * Left out, every cut is hard: one frame to the next.
   */
  cuts?: { kind: Transition; length: number; at?: [number, number]; scale?: number }[];
  /** Who wrote it, when, and what it cost, for a take an agent wrote; from "draft": completed from the planner's draft (MG-20). */
  made?: Made & { notes?: string; from?: 'draft' };
  /** A 3D scene's own turn of the look, on top of the board's (palette, knobs, code): a hero shot darker, a rim brighter. */
  look?: LookPatch;
  /** Free canvas code drawn over a 3D scene's picture, on its clock (draw(c, s, d, x) in frame px), kept in this file. */
  overlay?: { file: string };
  /**
   * A shot with no cuts (MG-23): the scenes this take plays through, in the video's order, the first its `scene`. Its
   * clock starts where the first starts and runs on through each, so `length` is the whole shot's; every scene of it
   * plays the one take from where the shot has got to, and opens on the frame the one before ended on. A word in a
   * later scene names it (WordRef.scene).
   */
  span?: string[];
  /** A span's turns of the look for some of its scenes, by scene id, on top of `look` (a shot that pulls far back needs its fog further off). */
  looks?: Record<string, LookPatch>;
  /**
   * It opens on another take's last frame (tools/motion/project-files.ts): the nodes named in `ids` ("tag-*" for all
   * starting so, "camera" for its view) come from where take `from` leaves them, each channel held at its end value
   * until the take's own clips move it; `params` over a carried node's. Kept as files, they are put in when read
   * (marked `carried`) and never written into this take, so a change to `from` reaches it.
   */
  carry?: { from: string; ids: string[]; params?: Record<string, Record<string, Value>> };
  /** Why its carry could not be put in (set when read). */
  carryProblem?: string;
  /**
   * What the voice is on, stretch by stretch, on the take's clock (seconds): the nodes a viewer should be looking at.
   * The composition measures judge the frame against it (tools/motion/compose.ts); left out, it is guessed from what
   * moves and what is named.
   */
  focus?: { at: [number, number]; ids: string[]; why?: string }[];
  /** Findings of the composition measures that are meant here, by key ("hidden|crowd|gate"), each with the reason: listed as allowed, gating nothing. */
  allow?: { key: string; why: string }[];
}

/** What a node is to the other nodes, for the composition measures (tools/motion/compose.ts); a part never reads it. */
export interface NodeRel {
  /** the node it names (a label), stands for (a logo), marks (a status coin) or will become (a slot) */
  of?: string;
  /** a link's two ends (a track, a path) */
  from?: string; to?: string;
  /** what it is in the picture */
  role?: 'name' | 'logo' | 'link' | 'slot' | 'hud' | 'mark' | 'aside' | 'payload' | 'field';
  /** it stands on or in this node by design: one hiding part of the other is meant */
  on?: string;
  /** it is meant to run past the frame's edge (a crowd, a field) */
  bleed?: true;
}

/**
 * A turn of a 3D look without writing it again: palette entries (P), the look's knobs (TUNE: light, sheen, edges,
 * grain, density…) and, past those, code run after the look's own. Kept per board (MotionDoc.lookPatch), per scene
 * (Sequence.look) and with a 3D still that tried it.
 */
/** A part of a traced vector: its box and its joint as fractions of the vector, and the part it hangs from. */
export interface VectorPart { box: [number, number, number, number]; joint: [number, number]; parent?: string }
/** A thing traced from a picture into vector shapes, kept at <code>/<file>: where from, its size (px as traced), its parts. */
export interface VectorDef { file: string; from: string; area?: [number, number, number, number]; size: [number, number]; paths: number; parts?: Record<string, VectorPart>; at: number }
/**
 * A thing measured in a picture for a part to be drawn from by hand (tools/motion/measures.ts): its regions of colour as
 * outlines in the part's own units, kept in dir; type: the part drawn from it, held up to the same regions when it changes.
 */
export interface MeasureDef { dir: string; from: string; area?: [number, number, number, number]; type?: string; box: [number, number]; size: [number, number]; regions: number; at: number }
/** A 3D design system a 3D look is used with (library/systems3d/<id>, tools/motion/systems3d.ts) and the video's theme of it. */
export interface SystemRef { id: string; theme?: string }

export interface LookPatch { palette?: Record<string, string>; tune?: Record<string, number | string>; code?: string }

/** Who wrote something (an agent's take, a type's code), when, and what its model calls used: tokens, and the estimate at API prices. */
export interface Made { by: string; model?: string; at: number; cost?: number; spend?: Spend }

/** A node: one thing on screen in one scene. Nodes live only in their scene; what they are an instance of is shared. */
export interface Instance {
  /** Stable within the scene: "chart", "share", "site". The scene's camera is a node too (type "camera"). */
  id: string;
  /** A component type ("value-chart"), or "local:crash-to-chip" for a one-off of this sequence. */
  type: string;
  /** What this node is and how it looks here, in words: what the component's code is written from. */
  about: string;
  params?: Record<string, Value>;
  /** Its place when the sequence starts. */
  at: Transform;
  /** world: under the camera (the default); screen: fixed to the frame. */
  space?: 'world' | 'screen';
  /** Inside another instance (a group). Children draw after their parent, in their order. */
  parent?: string;
  /** What it stands for in the explanation. */
  means?: string;
  /** Where it draws, [x, y, w, h] in its own px from its origin, when not its type's size round the origin. */
  box?: [number, number, number, number];
  /** Put in from another take's last frame by the take's carry ("<take>#<fingerprint>"): changed, it becomes the take's own. */
  carried?: string;
  /** What it is to the other nodes, for the composition measures (NodeRel). */
  rel?: NodeRel;
}

/**
 * Frame px at the reference camera. In a 3D sequence, world units: x across, y up, z towards the camera's side; rot
 * turns it about its vertical (y), rx and rz tip it, sc scales it.
 */
export interface Transform { x: number; y: number; z?: number; sc?: number; rot?: number; rx?: number; rz?: number; a?: number }

export type Verb =
  | 'enter'   // drives `in` from 0 to 1
  | 'exit'    // drives `in` from 1 to 0
  | 'drive'   // one of the component's own channels, from → to (0 → 1 by default)
  | 'keys';   // keyframes on a property: "at.x", "at.a", "view"

export type Ease = 'linear' | 'ein' | 'eout' | 'eio' | 'expo' | 'bout';

export interface Clip {
  id: string;
  /** A node's id: the camera node's for the camera. */
  target: string;
  verb: Verb;
  /** For drive and keys. */
  channel?: string;
  /** drive: 0 → 1 by default. */
  from?: number; to?: number;
  /**
   * Keys at fractions of the clip's length, so stretching keeps their shape; a key's ease is the ease into it. A first
   * key of null is wherever the property is as the clip starts (the clips before it, or its rest), so a move need not
   * repeat where it comes from.
   */
  keys?: [number, Value, Ease?][];
  /** When it starts in the layout, or the word it lands on. */
  start: TimeRef;
  /** Seconds in the layout. */
  length: number;
  /** linear when left out. */
  ease?: Ease;
  /** Clips that move and stretch together (VS-04's moments). One without a moment moves on its own. */
  moment?: string;
  /** Who set its timing. */
  by: 'hand' | 'model';
  /** A hold put in by the take's carry ("<take>#<fingerprint>"), never written to its files. */
  carried?: string;
}

/** A word of the narration a moment lands on (VS-05). `at` is where the layout put it, for the order and when the word is lost. */
export interface WordRef {
  part: string;
  /** In a span (Sequence.span), the scene whose voice the part is in; the span's first when left out. */
  scene?: string;
  /** The word in the part's text, counted on spaces from 0. */
  word: number;
  /** The word itself, to find it again when the sentence is reworded. */
  said: string;
  edge?: 'start' | 'end';
  /** Seconds before the word (the sync's lead when left out). */
  lead?: number;
  /** Who chose the word. */
  by: 'hand' | 'model';
  at: number;
}

export type TimeRef =
  | WordRef
  | { after: string; gap?: number }       // after another clip ends
  | { with: string; offset?: number }     // with another clip's start
  | { at: number };                       // seconds into the sequence

/**
 * A component's vocabulary, the same in every look (MG-07). One can extend another (a variant: its params, channels
 * and size, and code that calls the base's draw as `base`), or be made of parts (a higher-level component: nodes of
 * other components inside it, its own channels wired to theirs), which then needs no code of its own.
 */
export interface ComponentDef {
  type: string;
  about: string;
  /** Its box at sc 1, in frame px, round its origin. */
  size: [number, number];
  params?: Record<string, ParamSpec>;
  channels: Record<string, ChannelSpec>;
  extends?: string;
  parts?: Part[];
  /** Who wrote its code, and what that used (kept with the board's or a take's type). */
  made?: Made;
  /** The video's pictures (asset ids) that show the real thing it depicts: the component agent draws it from them (MG-21). */
  refs?: string[];
  /** Its poses, by name: the drawings its code switches between by its params (a character sitting, standing). */
  poses?: Record<string, Pose>;
  /** Its moves, by name: animations on its own channels, measured from a video (library/motions), placed by moves.ts. */
  moves?: Record<string, Move>;
}
/** A drawing of a component its code switches to: what it shows, and the values of its params that draw it. */
export interface Pose { about: string; params: Record<string, Value> }
/**
 * An animation of a component on its own channels: keys at fractions of its length, each value counted from where the
 * channel is as the move starts (0: not moved), or for the `absolute` channels where the channel goes (a hand reaching
 * a place). `loop`: it repeats seamlessly (talk), so a longer clip plays it again rather than slower. `from`: where in
 * a video it was measured.
 */
export interface Move { about: string; length: number; keys: Record<string, [number, number, Ease?][]>; absolute?: string[]; loop?: boolean; from?: string }
export interface ParamSpec { kind: 'text' | 'number' | 'choice' | 'asset' | 'list'; default?: Value; about?: string }
/**
 * A part of a higher-level component: a node inside it. A param written "=name" takes the component's param `name`;
 * `wire` drives a channel of the part from one of the component's ({ "in": "in", "open": "lid" }: its in from the
 * component's, its open from the component's lid).
 */
export interface Part extends Omit<Instance, 'space' | 'parent'> {
  parent?: string;
  wire?: Record<string, string>;
}
export interface ChannelSpec { kind: 'progress' | 'number' | 'seconds'; default: number; about: string; /** the part eases this channel itself (an entrance with its own overshoot): keyed linearly on purpose */ eased?: boolean }

/** One look's code for a component: its own source, after the look's shared kits it names, run in the motion kit and the style. */
export interface ComponentCode {
  type: string;
  /** Shared kits of the look (look.shared ids) its code calls, included verbatim before it. */
  uses?: string[];
  /** The component it extends: its code calls that one's draw as `base`. */
  base?: string;
  /** Defines function draw(c, p, ch, x). */
  code: string;
}

/**
 * A board's motion graph (MG-15): its sequences, by scene id, and the components with their code in the board's look,
 * each code file in storyboards/motion/<board>/. Kept as files in that folder (format 2, tools/motion/project-files.ts),
 * or on an older board as storyboards/motion/<board>.json.
 */
export interface MotionDoc {
  version: 1;
  /**
   * The look the components' code is written in: one of the board's (its looks2d id), a library look at a version, or a
   * 3D look (dim "3d": library/looks3d/<library>), whose scenes are 3D worlds.
   */
  look: string | { library: string; version: string; dim?: '3d'; system?: SystemRef };
  /**
   * The 3D look its 3D scenes are made in, on a board whose approach mixes 2D and 3D (MG-20): `look` is then its 2D
   * look, and a sequence with dim "3d" is drawn in this one.
   */
  look3d?: { library: string; version: string; dim: '3d'; system?: SystemRef };
  /** The components its scenes place: their vocabulary, and their code in the look once the component job wrote it. */
  components: Record<string, Omit<ComponentDef, 'type'> & { code?: { file: string; uses?: string[] }; made?: Made }>;
  sequences: Record<string, Sequence>;
  /**
   * The take each scene plays in the video, by scene id: drawn from its graph wherever the video plays (src/mg/playback.ts).
   * A scene not named here plays its drawing as before.
   */
  play?: Record<string, string>;
  /** Things traced from a picture (tools/motion/vectors.ts), by name: what the kit's vec() draws in a part's code. */
  vectors?: Record<string, VectorDef>;
  /** Things measured in the creator's pictures for parts drawn from them by hand, by name. */
  measures?: Record<string, MeasureDef>;
  /**
   * The 3D stills the chat built (tools/motion/still3d.ts), by the asset id of their picture: one frozen moment of a
   * scene as nodes and a camera, so a take written from it (motion/write {still}) starts from exactly that staging.
   */
  stills?: Record<string, {
    scene: string; title: string; at: number; seq: Sequence; made: number; look?: LookPatch;
    /** The take it was started from, frozen at that moment of its clock (its world, camera and turn of the look). */
    from?: { key: string; at: number };
    /** Parts it drew with code of its own (kept under the code folder's _stills/<asset>/), one-off objects, a canvas layer. */
    parts?: string[]; oneoffs?: { type: string; about: string; size?: [number, number]; params?: Record<string, ParamSpec>; channels?: Record<string, ChannelSpec> }[]; overlay?: boolean;
    /** The creator's picture it was compared with (never drawn into it). */
    ref?: string;
  }>;
  /** The board's turn of its 3D look, chosen from a still's (look/apply): drawn everywhere the video plays. */
  lookPatch?: LookPatch & { name?: string; from?: string; at?: number };
  /** The turns it had before, the latest last, to go back to. */
  lookHistory?: ((LookPatch & { name?: string; from?: string; at?: number }) | null)[];
  /**
   * The look's knobs set by hand (the player's Lighting panel, the graph's Look knobs): run after the look's code and
   * its turn's, so what was tried on the stage is what is kept. Apart from lookPatch: a board whose turn is code a
   * script writes (look/patch.src.js) keeps these through every rewrite. Blender renders read them too (render-take).
   */
  lookKnobs?: { tune?: Record<string, number | string>; palette?: Record<string, string>; at?: number };
  /** The knobs set by hand before, the latest last, to go back to. */
  lookKnobsHistory?: ({ tune?: Record<string, number | string>; palette?: Record<string, string>; at?: number } | null)[];
}

/** The camera: the point at the centre of the frame and the zoom, as the kit's camera() keys have it. */
export type View = [number, number, number];

/** A frame's state: what evaluate gives and the flat path draws (MG-09). */
export interface FrameState {
  t: number;
  view: View;
  /** A 3D sequence's camera: [eye x, y, z, target x, y, z, lens (vertical field of view, degrees), ortho?]. */
  view3d?: View3D;
  /** Which way is up in the picture, for a 3D camera that looks straight down (an orbit camera gives it). */
  up3d?: [number, number, number];
  layers: LayerState[];
}
/**
 * A 3D camera: where the eye is, what it looks at, and its vertical field of view in degrees; with an eighth number
 * above 0, an orthographic camera (isometric, for an eye on the diagonal) showing that many world units top to bottom,
 * seen along the eye's direction (its lens is then not used).
 */
export type View3D = [number, number, number, number, number, number, number] | [number, number, number, number, number, number, number, number];
/**
 * A 3D camera by angles, keyed as such, so a turn round the world arcs and a tilt to straight down stays upright:
 * [target x, y, z, yaw° (where it looks from: 0 from +z, 90 from +x), pitch° (above the ground: 0 level, 90 straight
 * down; true isometric 35.26), distance, lens°, ortho?] (ortho above 0: orthographic, that many units top to bottom).
 */
export type Orbit3D = View3D;
export interface LayerState {
  /** The node's id; a part of a higher-level component is "<node>/<part>". */
  id: string;
  type: string;
  about: string;
  /** Where it draws, [x, y, w, h] in its own px from its origin. */
  box: [number, number, number, number];
  params: Record<string, Value>;
  ch: Record<string, number>;
  at: Required<Transform>;
  space: 'world' | 'screen';
  /** Made of parts (a higher-level component): its children draw it, so it needs no code of its own. */
  composite: boolean;
  /** Its children, drawn inside its transform and alpha. */
  children: LayerState[];
}

/** A sentence of a scene's voice, its words in scene seconds (none until its clip is aligned). */
export interface MotionPart { id: string; /** Its scene, in a span's voice (its times then on the span's clock). */ scene?: string; start: number; end: number; say?: string; pause?: string; words: { text: string; start: number; end: number }[] }
/** A scene's graph as the Motion graph workspace shows it: its windows solved on the voice, and what is wrong with it. */
export interface MotionSceneView {
  /** The sequence's key: the scene's id, or "<scene>@<take>". */
  key: string;
  scene: string; index: number; title: string; duration: number;
  seq: Sequence;
  laid: [string, [number, number]][]; solved: [string, [number, number]][];
  dropped: { moment: string; why: string }[];
  /** The voice time each word-anchored clip's moment lands on, by clip id (null: its word was not found). */
  anchors: Record<string, number | null>;
  parts: MotionPart[];
  problems: { level: 'error' | 'warning'; where: string; message: string }[];
  /** The types this sequence places whose code is written (the board's, or its own). */
  coded: string[];
  /** Each type's specimen sheet, where the component job drew one (a page path). */
  sheets: Record<string, string>;
}
/** A board's motion graph for the workspace: the look its components are written in, their vocabulary, which have code, and its scenes. */
export interface MotionView {
  look: string | null; defs: Record<string, ComponentDef>; coded: string[]; scenes: MotionSceneView[];
  /** The take each scene plays in the video, by scene id (the motion graph's `play`). */
  play?: Record<string, string>;
  /** The 3D stills the chat built, each with its picture and whether it tried a turn of the look. */
  stills?: { asset: string; scene: string; title: string; at: number; made: number; look: boolean; parts: string[]; oneoffs: string[]; overlay: boolean; src: string | null }[];
  /** The board's turn of its 3D look, by name (null: none). */
  lookTurn?: string | null;
}
