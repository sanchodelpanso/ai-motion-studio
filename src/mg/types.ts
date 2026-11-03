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
  /** Who wrote it, when, and what it cost, for a take an agent wrote; from "draft": completed from the planner's draft (MG-20). */
  made?: Made & { notes?: string; from?: 'draft' };
}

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
  /** Keys at fractions of the clip's length, so stretching keeps their shape; a key's ease is the ease into it. */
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
}

/** A word of the narration a moment lands on (VS-05). `at` is where the layout put it, for the order and when the word is lost. */
export interface WordRef {
  part: string;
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
}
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
export interface ChannelSpec { kind: 'progress' | 'number' | 'seconds'; default: number; about: string }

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
 * A board's motion graph, kept in storyboards/motion/<board>.json (MG-15): its sequences, by scene id, and for phase
 * 0 the components with their code in the board's look, each code file in storyboards/motion/<board>/.
 */
export interface MotionDoc {
  version: 1;
  /**
   * The look the components' code is written in: one of the board's (its looks2d id), a library look at a version, or a
   * 3D look (dim "3d": library/looks3d/<library>), whose scenes are 3D worlds.
   */
  look: string | { library: string; version: string; dim?: '3d' };
  /**
   * The 3D look its 3D scenes are made in, on a board whose approach mixes 2D and 3D (MG-20): \`look\` is then its 2D
   * look, and a sequence with dim "3d" is drawn in this one.
   */
  look3d?: { library: string; version: string; dim: '3d' };
  /** The components its scenes place: their vocabulary, and their code in the look once the component job wrote it. */
  components: Record<string, Omit<ComponentDef, 'type'> & { code?: { file: string; uses?: string[] }; made?: Made }>;
  sequences: Record<string, Sequence>;
  /**
   * The take each scene plays in the video, by scene id: drawn from its graph wherever the video plays (src/mg/playback.ts).
   * A scene not named here plays its drawing as before.
   */
  play?: Record<string, string>;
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
export interface MotionPart { id: string; start: number; end: number; say?: string; pause?: string; words: { text: string; start: number; end: number }[] }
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
}
