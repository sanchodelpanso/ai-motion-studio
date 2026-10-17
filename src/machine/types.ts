// A machine (docs/machine-plan.md): an object whose working maps onto an idea, built from parts and driven by a model
// of the real numbers. It belongs to no look: its parts carry a tone, never a colour, and any scene graph look skins
// it. compile.ts makes it a prefab that sorts its parts for each frame's camera; audit.ts checks it.
import type { Drive, Entity, Num, PrefabModel, Shape, Style, Tone } from '../sg/types.ts';

export type Group = 'base' | 'structure' | 'mechanism' | 'controls' | 'subject';
/** A box's face, by its outward normal; `camera` is a word that always faces the camera. */
export type Face = '+x' | '-x' | '+y' | '-y' | '+z' | '-z';

/**
 * A part: a solid (or a mark on one) with what it stands for. Its place, size, visibility and tone may be expressions
 * over the instance's props, the model's state (`m`), its facts and the time `t`.
 */
export interface Part {
  id: string;
  note?: string;
  group: Group;
  /** Its tone; or an expression naming one ("=m.chips > 0.5 ? 'lit' : 'mid'"). It is lit whenever the instance's `lit` names it. */
  tone?: Tone | string;
  /** What it stands for in the idea; only the parts that stand for something have one. */
  means?: string;
  /** The part it stands on (`ground` for the floor). Every part has one; it draws after it from any angle. */
  on?: string;
  /** Parts it passes into by design: the audit does not count those overlaps. */
  through?: string[];
  shape?: Shape;
  /** Where it is, in the machine's units (a piece: from its part's point). */
  at?: Num[];
  turn?: Num[];
  repeat?: { count: Num; as: string };
  if?: Num;
  opacity?: Num;
  /** A mark on a face (a dial on a panel): hidden while that face is turned away. A text on a face runs along it. */
  face?: Face | 'camera';
  /** Lines and fills of a mark or a text (a solid takes its tone instead). */
  style?: Style;
  /** Clips its pieces to its shape (a hopper's mouth showing its inner walls). */
  mask?: boolean;
  /** Drawn with it, in order, moving with it: what lies on its faces and on its top (a column's token, a panel's dials). */
  pieces?: Part[];
  /** The way it leaves in an exploded view, scaled by the instance's `explode` (0 → 1). */
  explode?: Num[];
  /** The name the instance's `lit` lights it by, when that is not its id (several parts lit as one). */
  litAs?: string;
  /** Animation components, as a scene graph entity has them. */
  anim?: Entity['anim'];
}

/** A readout facing the camera, tied to a point of the machine: a counter, an answer card. Scene graph entities in plane space. */
export interface Display { id: string; note?: string; at: Num[]; if?: Num; opacity?: Num; repeat?: { count: Num; as: string }; children: Entity[] }

/** A drive the model must answer with these values: what is measured, checked. */
export interface TruthTest { name: string; drive: Drive; duration: number; start?: string; expect: { t: number; v: string; value: number; tol?: number }[] }

export interface MachineVersion {
  id: string;
  at: number;
  from?: string;
  ask?: string;
  /** The idea it explains, in a sentence. */
  explains: string;
  /** How its working maps onto the idea: every row names a part, and every part with a `means` is in a row. */
  maps: { concept: string; part: string; how: string }[];
  /** The instance's props and their defaults: its staging (open, lift, lit, explode…) and its names. */
  params: Record<string, unknown>;
  /** Named points others move to and stand on, in the machine's units. */
  ports: Record<string, Num[]>;
  /** The camera it is drawn from by default. */
  view?: { yaw: number; pitch: number };
  /** Its model, the numbers it is built on (illustrative) and notes on where each comes from, the tests they must pass, and the inputs scenes drive it with. */
  truth: { model: PrefabModel; sources: Record<string, string>; tests: TruthTest[]; inputs?: Record<string, { means: string; args?: unknown }> };
  parts: Part[];
  /** Drawn over the parts, not sorted with them: the housing an app is around the engine. */
  enclosure?: Part[];
  displays?: Display[];
  /** The storyboard and chapter it was built for. */
  board?: string;
  chapter?: string;
  /** The scenes of that storyboard it is for: the run reads them. */
  scenes?: string[];
  /** What the creator asked for, in a line, and (a version made from another) what they asked of it. */
  request?: string;
  note?: string;
  /** What the model's tests still fail, when they fail: the page offers to write the model again. */
  problems?: string[];
  /** A draft's machines to choose from, and the one picked: built into this version's parts. */
  proposals?: MachineProposal[];
  picked?: string;
  /** The last audit, and pictures of it: at rest from several cameras, and in a few looks. */
  audit?: import('./audit.ts').AuditReport;
  sheets?: { review?: string; skins?: string };
  /** Who built it, and what it cost. */
  engine?: string;
  model?: string;
  cost?: number;
}

/** A machine proposed for an idea: what it is, what it looks like and how it moves, and how its parts map onto the idea. */
export interface MachineProposal { id: string; name: string; silhouette: string; maps: { concept: string; part: string; how: string }[] }

export interface Machine { id: string; name: string; at: number; current?: string; versions: MachineVersion[] }

export const currentMachine = (m: Machine) => m.versions.find(v => v.id === m.current) ?? m.versions[0];
