// Scene 2D schema v1 (for review; nothing reads it yet). A scene is one document with two layers:
//
//   semantic  what the explanation is: the things in it, how they relate, what changes at each beat, and every word
//             on screen. Independent of any look and of where things sit. The same semantic layer can be staged many
//             ways.
//   staging   how this scene shows it, for a presentation profile (from the look): the node hierarchy with layouts
//             and positions, the camera, and a timeline whose every command either realizes a semantic change or
//             states its presentation-only purpose.
//
// The look (skins, type, palette, texture, motion character) is never in the document. A v1 document compiles to the
// v0 Scene2D (types.ts) the runtime draws. See docs/scene2d-schema-v1.md; a checked example is in fixtures/.
import type { Box, Ease, Layout as LayoutV0, PartDef as PartDefV0, Vec } from './types.ts';

// ── The library: archetypes and their specializations ───────────────────────────────────────────────────────

/** The archetypes every object specializes: each a contract a token skin can draw in any look. */
export const ARCHETYPES = [
  'container',  // holds other things: a box, a tray, a room, a process
  'sequence',   // ordered items in slots: an array, a stack, a queue, a list, a row of buckets
  'node',       // a point in a structure: a tree page, a graph vertex, a router, a host
  'connector',  // between two things: a link, an edge, a pipe, a cable, a road
  'device',     // a machine with zones and parts: a CPU, an SSD, a server, a hash machine
  'document',   // lines or fields of content: a page, a screen, a form, code, a log
  'chart',      // values shown as marks: bars, a line, a scatter, a table
  'character',  // someone acting: poses, expressions, holding things
  'label',      // words on a plate or a leader: a chip, a tag, a callout, a heading
  'layer',      // one slab of a stack: an OS floor, a NAND layer, an image layer
  'token',      // a small thing that moves: a packet, a key, a bit, a request
  'world',      // a place at scale: a city, a map region, a globe, a data hall
] as const;
export type Archetype = typeof ARCHETYPES[number];

/** A library object at a version: `cpu@2`. Accepted corpus documents use only versioned references. */
export type ObjectRef = `${string}@${number}`;

/**
 * An item of a sequence-like object: a stable identity (`v8`) with the value it shows. A sequence's slots number its
 * `capacity` parameter when it has one (room to spare), else its items; items fill slots 0… in order at the start.
 */
export interface Item { id: string; value: number | string; label?: string }

export type ParamDef =
  | { type: 'text'; default: string; max?: number }
  | { type: 'number'; default: number; min?: number; max?: number; animatable?: boolean }
  | { type: 'int'; default: number; min?: number; max?: number; animatable?: boolean }
  | { type: 'bool'; default: boolean }
  | { type: 'enum'; default: string; values: string[] }
  | { type: 'list'; default: string[]; max?: number }
  | { type: 'numbers'; default: number[]; max?: number }
  | { type: 'items'; default: Item[]; max?: number };

/**
 * An indexed run of parts. Slots are positions (`list.slot[3]`), counted from an int parameter (a capacity) or the
 * length of an items parameter. Items are the stable things that occupy slots (`list.item[v8]`), one per entry of an
 * items parameter, addressed by their id. Indexed parts have states of their own.
 */
export type IndexedDef = { kind: 'slot'; count: string } | { kind: 'item'; from: string };

export type PartDef = PartDefV0 & {
  indexed?: IndexedDef;
  /** States the part has itself (an item turning "compared"); the first is its default. */
  states?: string[];
};

/** Behaviours beyond the common verbs that an object supports: what a skin must be able to show. */
export type Behaviour = 'push' | 'pop' | 'enqueue' | 'dequeue' | 'swap' | 'shift' | 'explode' | 'write' | 'fill' | 'open' | 'transform';

/**
 * An archetype (no `extends`) or a specialization. Inheritance, from what it extends:
 * - params: inherited; it may add new ones, and narrow inherited ones (default, min, max, a subset of enum values)
 *   but never change their type;
 * - states: its list starts with every inherited state, in order, then adds its own;
 * - parts: inherited and never removed; it may add parts and add states to inherited parts;
 * - anchors: inherited and never removed; it may add anchors;
 * - behaviours: the union of both;
 * - size: its own.
 * A specialization is made only when it needs its own params, states, parts, anchors or behaviours.
 */
export interface ObjectDefV1 {
  id: string;
  version: number;
  /** What it extends, versioned like any reference: `sequence@1`, `barlist@2`. Archetypes extend nothing. */
  extends?: ObjectRef;
  role: string;
  params: Record<string, ParamDef>;
  states: string[];
  parts: Record<string, PartDef>;
  anchors: string[];
  size: Vec;
  behaviours?: Behaviour[];
}

// ── The plan it is written from ─────────────────────────────────────────────────────────────────────────────

/**
 * The plan as it was when the scene was written: the training pair is (this snapshot → the graph). Its hash is
 * `planHash` (plan-hash.ts): the first 16 hex characters of SHA-256 over the snapshot's canonical JSON (object keys
 * sorted at every level, no whitespace, UTF-8).
 */
export interface PlanSnapshot {
  title: string;
  brief: string;
  perspective?: string;
  duration: number;
  beats: [number, string][];
  words: [number, string][];
}

// ── Layer 1: semantic ───────────────────────────────────────────────────────────────────────────────────────

/**
 * A reference into the semantic layer: an entity (`list`), a named part (`cpu.alu`), a slot (`list.slot[3]`) or an
 * item (`list.item[v8]`).
 */
export type Ref = string;
/** A change, as `<beat id>.<change index>`: what staged commands realize and staged text shows. */
export type ChangeRef = `${string}.${number}`;

export interface Entity {
  id: string;
  is: ObjectRef;
  /** What it is in this explanation: "the list being sorted". */
  name?: string;
  params?: Record<string, unknown>;
  state?: string;
  /** A video cast member it is (same identity across scenes). */
  cast?: string;
  /** How much the scene is about it: staging makes the subject largest and keeps context quiet. */
  role?: 'subject' | 'supporting' | 'context';
  /** Standing in for something the library lacks: the id of the missing request that says so. */
  standIn?: string;
}

/** Structure that holds through the scene. Every relation has a stable id, so staging can show it by reference. */
export interface Relation {
  id: string;
  kind: 'contains' | 'partOf' | 'connects' | 'flowsTo' | 'pointsTo' | 'precedes' | 'compares' | 'becomes' | 'labels';
  from: Ref;
  to: Ref;
  /** Words on it, when the plan names it ("12 ms"): shown by the staged link that shows the relation. */
  label?: string;
}

/** What words are for, in the explanation. How they look is staging's (a visual role). */
export type WordPurpose = 'heading' | 'label' | 'caption' | 'callout';

/** What changes, in the explanation's terms. Staging realizes each with one or more commands. */
export type Change =
  | { op: 'introduce'; what: Ref[]; order?: 'together' | 'one-by-one' | 'by-structure' }
  | { op: 'remove'; what: Ref[] }
  | { op: 'state'; what: Ref; to: string }
  | { op: 'value'; what: Ref; param: string; to: number }
  /** Exactly one of: into a container, onto a surface or stack, or to another thing's place. */
  | { op: 'move'; what: Ref; into: Ref; onto?: never; to?: never }
  | { op: 'move'; what: Ref; onto: Ref; into?: never; to?: never }
  | { op: 'move'; what: Ref; to: Ref; into?: never; onto?: never }
  /** Two things weighed against each other; `result` says how it came out, and decides what follows. */
  | { op: 'compare'; a: Ref; b: Ref; result: 'greater' | 'less' | 'equal' | 'match' | 'no-match' }
  /** Two slots exchange their occupants: occupancy changes, items keep their ids. */
  | { op: 'swap'; a: Ref; b: Ref }
  /**
   * A contiguous run of slots of one sequence, in ascending order, moves `by` slots (negative: left). Each occupant
   * lands `by` slots on; the slots it leaves and no other occupant takes become empty. Every destination must be within
   * the sequence's capacity and empty or itself part of the run (vacated by the shift). Nothing is overwritten.
   */
  | { op: 'shift'; what: Ref[]; by: number }
  | { op: 'travel'; what: Ref; along: Ref[] }
  | { op: 'emphasize'; what: Ref; how?: 'focus' | 'highlight' }
  | { op: 'quiet'; except: Ref[] }
  | { op: 'reveal'; what: Ref; inside?: boolean }
  | { op: 'transform'; from: Ref; to: Ref }
  /** Words on screen, stored once: the exact text and what it is for. */
  | { op: 'say'; text: string; purpose: WordPurpose; about?: Ref };

export interface Beat {
  id: string;
  /** Seconds into the scene, from the plan. */
  at: number;
  /** The plan's words for the beat. */
  says: string;
  changes: Change[];
}

export interface Semantic {
  entities: Entity[];
  relations: Relation[];
  beats: Beat[];
}

// ── Layer 2: staging ────────────────────────────────────────────────────────────────────────────────────────

/** What staging is conditioned on. Profiles have stable ids (`navy-pencil/flat-balanced`); a look may carry several. */
export interface PresentationProfile {
  id: string;
  projection: 'flat' | 'isometric' | 'top-down' | 'perspective';
  density: 'sparse' | 'balanced' | 'dense';
  /** Scale of type against the look's own sizes (1 = as the look sets it). */
  typeScale: number;
  motion: 'draw' | 'pop' | 'fade';
}

/** v0 layouts plus grid, radial, stack (depth), along a path, exploded (a stack pulled apart along an axis). */
export type Layout = LayoutV0
  | { type: 'grid'; columns: number; gap: number }
  | { type: 'radial'; radius: number; start?: number }
  | { type: 'stack'; offset: Vec }
  | { type: 'path'; through: string[] }
  | { type: 'exploded'; axis: Vec; spread: number };

interface StagedBase {
  id: string;
  at?: Vec;
  scale?: number;
  rotate?: number;
  z?: number;
  shown?: boolean;
  layout?: Layout;
  children?: StagedNode[];
  /**
   * Relations this node shows by arrangement rather than by a link: a `contains` by holding the contained things as
   * children, a `precedes` or `connects` by the adjacency its layout gives.
   */
  shows?: string[];
}

/** Shows an entity, or one of its parts, slots or items. Its library object and parameters come from the entity. */
export interface StagedObject extends StagedBase { kind: 'object'; of: Ref }
/** Shows a `say` change: its words come from the change; staging picks only placement, alignment and visual role. */
export interface StagedText extends StagedBase { kind: 'text'; of: ChangeRef; role: 'title' | 'label' | 'note'; align?: 'left' | 'center' | 'right' }
export interface StagedGroup extends StagedBase { kind: 'group' }
/**
 * Shows a relation (by id) between two staged anchors (`node.anchor`). `as` names the connector entity it is drawn as
 * (a dashed pipe, an active cable): its object, parameters and state. A connector entity is shown only this way, never
 * as a staged object: a connector has no place of its own, only its two ends.
 */
export interface StagedLink extends Omit<StagedBase, 'at' | 'shows'> { kind: 'link'; of: string; from: string; to: string; as?: Ref }
/** The escape hatch: tied to the missing request it answers, and declaring what it occupies. */
export interface StagedCustom extends StagedBase { kind: 'custom'; code: string; bounds: Box; missing: string }

export type StagedNode = StagedObject | StagedText | StagedGroup | StagedLink | StagedCustom;

/** A staged node, `node.part`, `node.slot[3]`, `node.item[v8]`. */
export type Target = string;
/** `node.anchor` (or a node: its centre). */
export type AnchorRef = string;

/**
 * Why a command is there: it realizes semantic changes, or it is presentation only (framing, a transition, a hold,
 * decoration) with a stated reason. Every command has one or the other.
 */
export type Purpose =
  | { realizes: [ChangeRef, ...ChangeRef[]]; presentation?: never }
  | { presentation: { kind: 'framing' | 'transition' | 'hold' | 'decoration'; why: string }; realizes?: never };

interface Timed { at: number; dur?: number; ease?: Ease }

/** One command per verb, with exactly the arguments it takes. */
export type StagedCommand = Timed & Purpose & (
  | { verb: 'appear'; target: Target; stagger?: number }
  | { verb: 'vanish'; target: Target }
  | { verb: 'fade'; target: Target; to: number }
  | { verb: 'dim'; target: Target; except: Target[]; to?: number }
  | { verb: 'move'; target: Target; to: Vec | AnchorRef }
  | { verb: 'scale'; target: Target; to: number }
  | { verb: 'set'; target: Target; to: string }
  | { verb: 'highlight' | 'unhighlight'; target: Target }
  | { verb: 'focus'; target: Target; hold?: number }
  | { verb: 'flow'; target: Target; count?: number; gap?: number }
  | { verb: 'trace'; target: string; through: AnchorRef[]; hop?: boolean; hold?: number }
  | { verb: 'swap'; target: Target; with: Target; hop?: boolean }
  /** Realizes a semantic shift: the run of slots of the sequence node `target` moves `by` slots. */
  | { verb: 'shift'; target: Target; slots: Target[]; by: number }
  | { verb: 'value'; target: Target; param: string; to: number }
  | { verb: 'write'; target: Target }
  | { verb: 'explode'; target: Target; spread: number }
  | { verb: 'follow'; target: Target; until?: number }
  | { verb: 'camera'; target: 'camera'; to?: Vec; zoom?: number }
);

export interface Staging {
  profile: PresentationProfile;
  nodes: StagedNode[];
  timeline: StagedCommand[];
  /** Entities that exist in the explanation but are deliberately not shown, and why. */
  offstage?: { entity: string; why: string }[];
}

// ── The missing channel ─────────────────────────────────────────────────────────────────────────────────────

/**
 * What the plan needs that the library lacks. The writer never substitutes silently: it declares the need under a
 * stable id, what it used instead, and may sketch the object it wants. Stand-in entities (`standIn`) and custom nodes
 * (`missing`) reference the id. A scene with an unresolved request is not corpus-ready.
 */
export interface MissingRequest {
  id: string;
  need: string;
  closest?: ObjectRef;
  used: 'stand-in' | 'custom' | 'omitted';
  why: string;
  suggest?: { extends: ObjectRef; params?: Record<string, ParamDef>; states?: string[]; parts?: Record<string, PartDef>; behaviours?: Behaviour[] };
}

// ── The document ────────────────────────────────────────────────────────────────────────────────────────────

export interface SceneDocV1 {
  version: 1;
  id: string;
  title: string;
  duration: number;
  /** Where the plan came from, and the plan itself as written from, with its hash: reproducible plan → graph pairs. */
  plan: { source: 'library' | 'storyboard' | 'corpus'; ref: string; hash: string; snapshot: PlanSnapshot };
  semantic: Semantic;
  staging: Staging;
  missing?: MissingRequest[];
}

/**
 * Checks v1 adds to v0's (validate.ts, checks.ts), each now representable:
 * - every entity is shown by a staged object or listed in `staging.offstage`; every staged object shows an entity;
 * - every semantic change is realized by at least one command; every `realizes` names a real change; every
 *   presentation-only command states its kind and reason;
 * - every staged text shows a `say` change (`of`), and no text is written anywhere else;
 * - every relation is shown: by a link (`of`), or by a node's `shows` that its hierarchy or layout makes true;
 * - slot refs are within their count, item refs name an item, part states are among the part's states;
 * - occupancy is consistent: replaying swaps, shifts and moves from the items' starting order, every state and
 *   compare refers to what is actually in the slot at that beat (a "sorted" slot holds the value that belongs there);
 * - every `standIn` and custom `missing` names a missing request, and the frame critic looks for undeclared ones;
 * - in an accepted corpus document every `is` and `extends` is versioned, and `plan.hash` matches `plan.snapshot`;
 * - re-staging: the semantic layer staged for a second profile passes every check without semantic edits.
 */
export type V1Checks = never;
