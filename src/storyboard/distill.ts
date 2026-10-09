// Overnight distillation runs as the Dev page shows them (tools/vite-distill.ts).
import type { Transition } from './animatic.ts';

/** The probe scene as the model in training drew it at one point of the run. */
export interface DistillProbe { iter: number; at: number; seconds: number; tokens: number; code: string; errors: string[]; warnings: string[] }

export interface DistillRun {
  id: string;
  phase: 'waiting' | 'training' | 'done' | 'failed' | 'stopped';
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
  losses: { iter: number; loss: number }[];
  probes: DistillProbe[];
  sceneTitle: string;
  style: string;
  transition: Transition;
  d: number;
  /** Claude's code for the probe scene: what the student is learning to write. */
  claude: string;
}

export interface DistillStatus { exports: string[]; runs: DistillRun[] }
