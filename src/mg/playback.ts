// The motion graph in the video (docs/motion-graph-plan.md, MG-17 phase 2's one engine facade): a scene whose take is
// chosen to play (the motion graph's `play`) is drawn from its graph wherever the video plays, the Animatic, the
// Editor, Review and the export, all of which draw through drawSketch. A board's chosen takes are fetched once, solved
// on the voice by the server and with the look's components compiled, and kept here; each becomes an AnimaticScene, so
// the players need not know a scene is a graph. Until they are fetched, or where none is chosen, scenes play as before.
import { useEffect, useState } from 'react';
import { transitionLength, type AnimaticScene, type SceneTransition } from '../storyboard/animatic.ts';
import { wordAtOf } from './edit.ts';
import { evaluate } from './evaluate.ts';
import { compileComponents, paintFlat } from './flat.ts';
import { Renderer3D, compile3D } from './render3d.ts';
import { solveTiming, type Timing } from './time.ts';
import type { ComponentDef, MotionPart, Sequence } from './types.ts';
import { typeColour } from './wireframe.ts';

/** A scene's chosen take as the server sends it: its graph, its windows on the voice, and its components' code. */
export interface PlayedScene {
  scene: string; key: string; duration: number;
  seq: Sequence; laid: [string, [number, number]][]; solved: [string, [number, number]][];
  defs: Record<string, ComponentDef>;
  /** The look's components for the scene, its transition in included (componentsSource). */
  source: string;
  /** Its transition in as it plays (its own, or the storyboard's), for the players and the Transitions lane. */
  transition?: SceneTransition;
  /** Its voice's sentences and words (scene seconds), and whether numbers are spoken as words: what retiming snaps to. */
  parts: MotionPart[]; numbers: boolean;
}
/**
 * A scene drawn from its graph: an AnimaticScene that says which take it is, with the graph and windows it was sent.
 * `preview` draws it from another state of its graph (solved here, at once) while a clip is dragged; null goes back.
 */
export type MotionScene = AnimaticScene & { motion: string; played: PlayedScene; /** How long its transition in runs: the scene before shows through it that long. */ inFor: number; timing: Timing; shown(): { seq: Sequence; timing: Timing }; preview(seq: Sequence | null): void };

const boards = new Map<string, { scenes: Map<string, MotionScene>; at: number } | 'loading'>();
let generation = 0;
const listeners = new Set<() => void>();
/** Bumped whenever a board's chosen takes change, so what was drawn from the old ones is drawn again. */
export const motionGeneration = () => generation;
export function onMotionPlayback(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

/** A take as a scene the players draw: each frame is its graph evaluated at that second on the voice. */
export function motionScene(p: PlayedScene): MotionScene {
  if (p.seq.dim === '3d') return motionScene3d(p);
  const made = compileComponents(p.source), timing: Timing = { laid: new Map(p.laid), solved: new Map(p.solved), dropped: [] };
  let now = { seq: p.seq, timing };
  const paint = (c: CanvasRenderingContext2D, s: number) => paintFlat(c, evaluate(now.seq, s, { timing: now.timing, defs: p.defs }), made, {
    // a node whose component has no code yet shows where it is, as the workspace's wireframe has it
    missing: (k, l) => { const [x, y, w, h] = l.box; k.save(); k.setLineDash([8, 6]); k.strokeStyle = typeColour(l.type); k.lineWidth = 2; k.strokeRect(x, y, w, h); k.restore(); },
  });
  return {
    motion: p.key, played: p, timing, inFor: p.transition ? transitionLength(p.transition) : .6,
    shown: () => now,
    preview: seq => {
      now = seq ? { seq, timing: solveTiming(seq, { duration: p.duration, wordAt: wordAtOf(p.parts, p.numbers) }) } : { seq: p.seq, timing };
      generation++;
    },
    frame: (c, s, d, prev) => made.frame(c, s, d, k => paint(k, s), prev),
    draw: (c, s) => paint(c, s),
    background: (c, s) => made.frame(c, s, p.duration, () => {}),
    palette: {},
  };
}

/**
 * A 3D take as a scene the players draw (MG-19): its world built and drawn by Three.js on a canvas of its own, which
 * each frame is laid into the player's frame. (A transition in shows as a fade from black, for now.)
 */
function motionScene3d(p: PlayedScene): MotionScene {
  const glc = document.createElement('canvas'); glc.width = 1600; glc.height = 900;
  const r = new Renderer3D(glc, compile3D(p.source)), timing: Timing = { laid: new Map(p.laid), solved: new Map(p.solved), dropped: [] };
  let now = { seq: p.seq, timing };
  const paint = (c: CanvasRenderingContext2D, s: number) => { r.frame(evaluate(now.seq, s, { timing: now.timing, defs: p.defs })); c.drawImage(glc, 0, 0, 1600, 900); };
  const fadeIn = p.transition && (typeof p.transition === 'object' ? p.transition.kind : p.transition) !== 'cut' ? transitionLength(p.transition) : 0;
  return {
    motion: p.key, played: p, timing, inFor: fadeIn,
    shown: () => now,
    preview: seq => { now = seq ? { seq, timing: solveTiming(seq, { duration: p.duration, wordAt: wordAtOf(p.parts, p.numbers) }) } : { seq: p.seq, timing }; generation++; },
    frame: (c, s) => {
      paint(c, s);
      if (fadeIn && s < fadeIn) { c.save(); c.globalAlpha = 1 - s / fadeIn; c.fillStyle = '#000'; c.fillRect(0, 0, 1600, 900); c.restore(); }
    },
    draw: (c, s) => paint(c, s),
    background: () => {},
    palette: {},
  };
}

/** The chosen takes of a board, fetched and compiled (again, when `fresh`). A take that does not compile plays as before. */
export async function loadMotionPlayback(board: string, { fresh = false } = {}) {
  const had = boards.get(board);
  if (had && had !== 'loading' && !fresh) return had.scenes;
  // fetched again, the takes it had keep playing (and the Graph lane keeps showing) until the new ones are here
  if (!had || had === 'loading') boards.set(board, 'loading');
  const scenes = new Map<string, MotionScene>();
  try {
    const res = await fetch(`/api/storyboards/${encodeURIComponent(board)}/motion/play`);
    const body = res.ok ? await res.json() as { scenes: PlayedScene[] } : { scenes: [] };
    for (const p of body.scenes) {
      try { scenes.set(p.scene, motionScene(p)); } catch (e) { console.warn(`[motion graph] ${p.key} does not compile: ${(e as Error).message}`); }
    }
  } catch { /* no API here: the scenes play as before */ }
  boards.set(board, { scenes, at: Date.now() });
  generation++;
  listeners.forEach(fn => fn());
  return scenes;
}

/** The board's scenes drawn from their graphs, by scene id, kept up to date (fetched on first use). */
export function useMotionPlayback(board: string): Map<string, MotionScene> {
  const [, bump] = useState(0);
  useEffect(() => {
    const off = onMotionPlayback(() => bump(n => n + 1));
    if (!boards.has(board)) void loadMotionPlayback(board);
    return off;
  }, [board]);
  const b = boards.get(board);
  return b && b !== 'loading' ? b.scenes : EMPTY;
}
const EMPTY = new Map<string, MotionScene>();

/**
 * The scene drawn from its graph, if its take is chosen to play and the board's takes are loaded (a page that plays the
 * video loads them: useMotionPlayback, or loadMotionPlayback before an export); null for every other scene, and for
 * boards nothing loaded, such as the stand-ins look previews draw.
 */
export function playedMotionScene(board: string, sceneId: string): MotionScene | null {
  const b = boards.get(board);
  return b && b !== 'loading' ? b.scenes.get(sceneId) ?? null : null;
}
