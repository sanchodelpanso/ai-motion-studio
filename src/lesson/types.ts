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
}

/**
 * A label pinned to a point of a part (its userData.anchors), with a tip it opens: a hotspot. The tip opens from the
 * label (a button) and from a click on the part's pieces named in `hit` (the anchor's name when left out).
 */
export interface Pin { on: string; anchor: string; text: string; tip?: string; offset?: [number, number]; hit?: string[] }

export type Goal =
  | { kind: 'visited'; knob: string; count: number }
  | { kind: 'equals'; knob: string; value: string; hold?: number };

export interface Step {
  id: string;
  title: string;
  /** Where the step rests on the take's clock: moving to it plays the take there. */
  at: number;
  /** lab: the stage full width, the reading card over it, the controls docked below; split: a reading panel on the left. */
  layout: 'lab' | 'split';
  card?: { title: string; body: string };
  prompt?: string;
  hint?: string;
  controls?: string[];
  pins?: string[];
  goal?: Goal;
  passed?: string;
  retry?: { below?: string; above?: string; other?: string };
  /** Knob values put in when the step is entered while its task is open (not when a saved place is restored). */
  set?: Record<string, string>;
  checklist?: string[];
  xp?: number;
  cta?: { label: string; id: string };
  end?: boolean;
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

export type LessonEventType = 'ready' | 'step-started' | 'input' | 'attempt' | 'step-passed' | 'completed' | 'cta' | 'reset' | 'hint' | 'hotspot';
export interface LessonEventDetail { type: LessonEventType; lesson: string; step: string; at: number; [k: string]: unknown }
