// A lesson as the player reads it (built from a lesson board by src/lesson/build.ts, or from the spike's files by
// showcases/spike/build.ts): its stage (a take of the studio's, as a module), the controls the learner owns, what is
// pinned to the world, and its steps.
import type { ComponentDef, Sequence } from '../mg/types.ts';

/** A control the learner holds: a value on stops, driving channels of the stage's parts ("node.channel"). */
export interface Knob {
  label: string;
  stops: string[];
  /** The channels it drives, 0 at the first stop and 1 at the last. The take may not drive them too. */
  drives: string[];
  start?: string;
  /** What the two ends mean, under the scale. */
  ends?: [string, string];
  /** A few words for each stop, shown by its readout ("12.5 mm opening"); the light it lets in when left out. */
  notes?: string[];
}

/**
 * A label pinned to a point of a part (its userData.anchors), with a tip it opens: a hotspot. The tip opens from the
 * label (a button) and from a click on the part's pieces named in `hit` (the anchor's name when left out).
 */
export interface Pin { on: string; anchor: string; text: string; tip?: string; offset?: [number, number]; hit?: string[] }

/**
 * What passes a step. A knob's goals are judged once the hand lets go and the value holds (`hold`, s), or, with
 * `capture`, when the learner presses Capture: passing through the answer never counts.
 */
export type Goal =
  /** Reach this many different stops, or every one of `stops`. */
  | { kind: 'visited'; knob: string; count?: number; stops?: string[] }
  | { kind: 'equals'; knob: string; value: string; hold?: number; capture?: boolean }
  /** Anywhere from one stop to another, both counted. */
  | { kind: 'range'; knob: string; from: string; to: string; hold?: number; capture?: boolean }
  /** A click on the node (or its pin opened). */
  | { kind: 'clicked'; on: string }
  /** Answer cards, one per option: right when it is the knob's stop now (set at random with `set`, and not shown). */
  | { kind: 'choice'; knob: string; options: string[]; explain?: Record<string, string> };

/**
 * A short animation of channels only the lesson drives (never the take, never a knob): values over seconds, eased
 * between keys. A step plays moves when it opens (`enter`), while the learner has not touched it (`idle`, looping, let
 * go of on the first touch), or when its task is passed (`onPass`). Channels several moves drive add up.
 */
export interface Move { drives: string[]; keys: [number, number][]; loop?: boolean }

/** A mark on the picture at a part's named point: sharp or soft by the knob's stop (sharp from `sharpFrom` to `sharpTo`). */
export interface Reticle { on: string; anchor: string; label: string; sharpFrom?: string; sharpTo?: string; want?: 'sharp' | 'soft' }

export interface Step {
  id: string;
  title: string;
  /** Where the step rests on the take's clock: moving to it plays the take there. */
  at: number;
  /** lab: the stage full width, the reading card over it, the controls docked below; split: a reading panel on the left. */
  layout: 'lab' | 'split';
  card?: { title: string; body: string };
  /** Where a lab step's card floats over the picture: its top left (the default) or its top right. */
  cardSide?: 'right';
  /** "after": the card waits until the task is done (try it first, then read why). */
  reveal?: 'after';
  prompt?: string;
  hint?: string;
  controls?: string[];
  pins?: string[];
  goal?: Goal;
  passed?: string;
  retry?: { below?: string; above?: string; other?: string };
  /** Knob values put in when the step is entered while its task is open (not when a saved place is restored); a list: one of them at random. */
  set?: Record<string, string | string[]>;
  checklist?: string[];
  xp?: number;
  cta?: { label: string; id: string };
  /** A second button on the last step, opening another step (a hidden one, as a sandbox). */
  secondary?: { label: string; go: string };
  end?: boolean;
  /** Not in the rail and not counted: reached only by a button's `go`. */
  hidden?: boolean;
  /** Moves (Lesson.moves) played when the step opens, while it is untouched, when its task is passed. */
  enter?: string[];
  idle?: string;
  onPass?: string[];
  /** A move played while the pointer is over a node (a lens's blades breathing as it is hovered). */
  hover?: { on: string; move: string };
  /** A round magnifier the learner drags over the picture (after: once the task is passed). */
  loupe?: { zoom?: number; size?: number; at?: [number, number]; after?: boolean };
  /** The picture at another stop of a knob beside the live one, split by a divider the learner drags. */
  compare?: { knob: string; with: string; after?: boolean };
  /** A light meter for a knob: exposure values from its `zero` stop, one per stop (+ wider, − narrower). */
  meter?: { knob: string; zero: string };
  /** The knob turned by dragging round a part's axis (its anchor), by the wheel over it, or by ← → on its readout. */
  ring?: { knob: string; on: string; axis: string; deg?: number; rim?: string };
  /** The picture as a camera's viewfinder: corner marks, a thirds grid, the knob's stop as a badge, reticles. */
  viewfinder?: { knob?: string; grid?: boolean; badge?: boolean; reticles?: Reticle[] };
  /** Buttons that take the camera to other steps' views (by step id). */
  views?: { label: string; step: string }[];
  /** The ending: a ribbon, a trophy, the progress filling, the points counting up. */
  celebrate?: boolean;
}

export interface Lesson {
  id: string;
  title: string;
  /** The folder its paths (assets, parts' files) are relative to, from the lesson file. */
  root: string;
  stage: { module: string; frame: [number, number]; scene: { seq: Sequence; defs: Record<string, ComponentDef> } };
  /** Pictures by id, for parts that print them (globalThis.__ASSETS). */
  assets?: Record<string, string>;
  knobs: Record<string, Knob>;
  pins?: Record<string, Pin>;
  moves?: Record<string, Move>;
  steps: Step[];
}

/** Where a learner is: one plain object, saved as it changes. */
export interface State {
  v: 1;
  step: string;
  /** Each knob's stop. */
  knobs: Record<string, number>;
  passed: string[];
  /** The stops reached by the learner's own hand, by step. */
  visited: Record<string, number[]>;
  attempts: Record<string, number>;
  started: number;
  completed?: number;
}

export type LessonEventType = 'ready' | 'step-started' | 'input' | 'attempt' | 'step-passed' | 'completed' | 'cta' | 'reset' | 'hint' | 'hotspot' | 'view';
export interface LessonEventDetail { type: LessonEventType; lesson: string; step: string; at: number; [k: string]: unknown }
