// Overnight distillation runs as the Dev page shows them (tools/vite-distill.ts).
import type { Transition } from './animatic.ts';

/** The probe scene as the model in training drew it at one point of the run. */
export interface DistillProbe { iter: number; at: number; seconds: number; tokens: number; code: string; errors: string[]; warnings: string[] }

export interface DistillRun {
  id: string;
  phase: 'waiting' | 'training' | 'done' | 'failed' | 'stopped' | 'paused';
  pid: number;
  model: string;
  epochs: number;
  start: string;
  startsAt?: number;
  created: number;
  updated: number;
  error?: string;
  /** Total steps, once training has started. */
  iters: number;
  /** The step its adapter was last saved at: where Continue takes it up. */
  saved: number;
  /** The step this attempt started from: 0, or where it was continued. */
  from: number;
  /** Asked to pause: it stops after its next save. */
  pausing: boolean;
  losses: { iter: number; loss: number }[];
  /** The loss on scenes of looks it never trains on, measured with each probe. */
  valLosses: { iter: number; loss: number }[];
  probes: DistillProbe[];
  sceneTitle: string;
  style: string;
  transition: Transition;
  d: number;
  /** Claude's code for the probe scene: what the student is learning to write. */
  claude: string;
}

export interface DistillStatus { exports: string[]; runs: DistillRun[] }

/** One model's drawing of a held-out scene (tools/distill/eval.ts). */
export interface EvalResult { ok: boolean; errors: string[]; warnings: string[]; code: string; tokens: number; seconds: number; /** Repair rounds it took (a workflow run). */ rounds?: number }
/** Held-out scenes as several models drew them, beside Claude's. */
export interface EvalCompare {
  scenes: { id: string; title: string; look: string; style: string; transition: Transition; d: number; claude: string }[];
  models: { label: string; model: string; results: Record<string, EvalResult> }[];
}
