// The motion graph in the video (docs/motion-graph-plan.md, MG-17 phase 2's one engine facade): a scene whose take is
// chosen to play (the motion graph's `play`) is drawn from its graph wherever the video plays, the Animatic, the
// Editor, Review and the export, all of which draw through drawSketch. A board's chosen takes are fetched once, solved
// on the voice by the server and with the look's components compiled, and kept here; each becomes an AnimaticScene, so
// the players need not know a scene is a graph. Until they are fetched, or where none is chosen, scenes play as before.
// They are fetched again whenever the board's motion graph is saved, here or anywhere else (the dev server says so).
import { useEffect, useState } from 'react';
import { transitionLength, type AnimaticScene, type SceneTransition } from '../storyboard/animatic.ts';
import { onServerEvent } from '../storyboard/dev-server.ts';
import { wordAtOf } from './edit.ts';
import { evaluate } from './evaluate.ts';
import { cameraCuts, cutPlaying, opening, throughCut, type CameraCut } from './camcuts.ts';
import { compileComponents, paintFlat } from './flat.ts';
import { focusPlan, type FocusPlan } from './focus.ts';
import { paintFocus3d, paintFocusFlat, type FocusReport } from './focus-view.ts';
import { overlapPlan, type OverlapPlan } from './overlap.ts';
import { paintOverlap3d, paintOverlapFlat, type OverlapReport } from './overlap-view.ts';
import { PICTURE, Renderer3D, compile3D, onModelLanded, type Compiled3D } from './render3d.ts';
import { solveTiming, type Timing } from './time.ts';
import type { ComponentDef, LookPatch, MotionPart, Sequence } from './types.ts';
import { lookPatchSource } from './source3d.ts';
import { paintPlaceholder } from './placeholder.ts';
import { paintWireframe, paintWorld3d } from './wireframe.ts';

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
  /**
   * A scene of a span (a shot with no cuts, Sequence.span): where in the take it starts and how long it is. The take's
   * duration, parts and windows are then the whole shot's, on its clock.
   */
  span?: { offset: number; length: number };
  /** The board's frame in frame px, [width, height], when it is not 1600 × 900 (StoryboardDoc.frame: a vertical video). */
  frame?: [number, number];
}
/**
 * A scene drawn from its graph: an AnimaticScene that says which take it is, with the graph and windows it was sent.
 * `preview` draws it from another state of its graph (solved here, at once) while a clip is dragged; null goes back.
 */
export type MotionScene = AnimaticScene & { motion: string; played: PlayedScene; /** A 3D scene's nodes in the frame it drew last, where each shows (frame px). */ nodes?: () => { id: string; type: string; rect: [number, number, number, number] }[]; /** How long its transition in runs: the scene before shows through it that long. */ inFor: number; /** Its clips' windows in scene seconds (a span's, moved onto this scene). */ timing: Timing; /** The take as it draws, on the take's clock. */ shown(): { seq: Sequence; timing: Timing }; preview(seq: Sequence | null): void; /** Lets its 3D world go at once (when the takes are fetched again). */ release?(): void; /** A 3D scene's renderer, built if it is not (the Camera view draws its world from outside through it). */ world?(): Renderer3D; /** The scene s seconds in as the Focus view shows it (focus-view.ts), drawn into a canvas whose transform is in frame px. */ focus(c: CanvasRenderingContext2D, s: number): FocusReport; /** The same in the Overlap view (overlap-view.ts). */ overlap(c: CanvasRenderingContext2D, s: number): OverlapReport };

/** A take's windows in a scene's own seconds: a span's moved back by where the scene starts in it. */
function sceneTiming(timing: Timing, off: number): Timing {
  if (!off) return timing;
  const move = (m: Map<string, [number, number]>) => new Map([...m].map(([id, [a, b]]) => [id, [a - off, b - off] as [number, number]]));
  return { laid: move(timing.laid), solved: move(timing.solved), dropped: timing.dropped };
}

/** A board's takes as fetched: `since` is when the fetch began, so everything saved before then is in them. */
const boards = new Map<string, { scenes: Map<string, MotionScene>; at: number; since: number } | 'loading'>();
/** The fetch under way for a board (one at a time), and the one asked for while it runs. */
const fetching = new Map<string, { since: number; done: Promise<Map<string, MotionScene>>; again?: Promise<Map<string, MotionScene>> }>();
let generation = 0;
// a model landing in a world changes what its frames show: players and cached pictures draw again
onModelLanded(() => { generation++; });
const listeners = new Set<() => void>();
/** Bumped whenever a board's chosen takes change, so what was drawn from the old ones is drawn again. */
export const motionGeneration = () => generation;
export function onMotionPlayback(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

/**
 * A turn of the 3D look tried on a board's scenes and not kept (the player's light knobs): its knobs and palette run
 * after the look's code, before anything is built, in every 3D take of the board. Null goes back to the look as kept.
 */
const trials = new Map<string, LookPatch>();
const tried = (board: string | undefined, source: string) => {
  const patch = board ? trials.get(board) : undefined, at = source.lastIndexOf('return { components: __components');
  return patch && at >= 0 ? source.slice(0, at) + lookPatchSource(patch) + source.slice(at) : source;
};
export function setLookTrial(board: string, patch: LookPatch | null) {
  if (patch) trials.set(board, patch); else if (!trials.delete(board)) return;
  const had = boards.get(board);
  if (!had || had === 'loading') return;
  // each 3D take compiled again with it (its world is built anew when next drawn); 2D takes have no light to turn
  const worlds: Worlds = new Map();
  for (const [id, sc] of had.scenes) {
    if (sc.played.seq.dim !== '3d') continue;
    try { const next = motionScene3d(sc.played, board, worlds); sc.release?.(); had.scenes.set(id, next); }
    catch (e) { console.warn(`[motion graph] ${sc.played.key} does not compile with the look tried: ${(e as Error).message}`); }
  }
  generation++;
  listeners.forEach(fn => fn());
}

/** What a checking view reads off a take as it draws now (focus.ts, overlap.ts), worked out once for each state of its graph. */
function planOf<T>(now: () => { seq: Sequence; timing: Timing }, make: (seq: Sequence, timing: Timing) => T): () => T {
  let had: { of: object; plan: T } | null = null;
  return () => { const of = now(); return (had?.of === of ? had : (had = { of, plan: make(of.seq, of.timing) })).plan; };
}

/** A take as a scene the players draw: each frame is its graph evaluated at that second on the voice. */
export function motionScene(p: PlayedScene, board?: string, worlds?: Worlds): MotionScene {
  if (p.seq.dim === '3d') return motionScene3d(p, board, worlds);
  const made = compileComponents(p.source), timing: Timing = { laid: new Map(p.laid), solved: new Map(p.solved), dropped: [] }, off = p.span?.offset ?? 0;
  let now = { seq: p.seq, timing };
  const paint = (c: CanvasRenderingContext2D, s: number) => paintFlat(c, evaluate(now.seq, s + off, { timing: now.timing, defs: p.defs }), made, {
    // a node whose component has no code yet (a draft's, or a take's before its code is written) is its placeholder
    missing: paintPlaceholder, ...(p.frame && { frame: p.frame }),
  });
  const beats = planOf<FocusPlan>(() => now, focusPlan), fits = planOf<OverlapPlan>(() => now, overlapPlan);
  return {
    motion: p.key, played: p, timing: sceneTiming(timing, off), inFor: p.transition ? transitionLength(p.transition) : p.span?.offset ? 0 : .6,
    shown: () => now,
    preview: seq => {
      now = seq ? { seq, timing: solveTiming(seq, { duration: p.duration, wordAt: wordAtOf(p.parts, p.numbers) }) } : { seq: p.seq, timing };
      generation++;
    },
    frame: (c, s, d, prev) => made.frame(c, s, d, k => paint(k, s), prev),
    draw: (c, s) => paint(c, s),
    focus: (c, s) => paintFocusFlat(c, evaluate(now.seq, s + off, { timing: now.timing, defs: p.defs }), made, beats().at(s + off), beats(), { s, d: p.duration, ...(p.frame && { frame: p.frame }) }),
    overlap: (c, s) => paintOverlapFlat(c, evaluate(now.seq, s + off, { timing: now.timing, defs: p.defs }), made, fits(), { s, d: p.duration, ...(p.frame && { frame: p.frame }) }),
    background: (c, s) => made.frame(c, s, p.duration, () => {}),
    palette: {},
  };
}

/**
 * The 3D worlds built and drawn lately, the most recent last; past MAX_WORLDS, the oldest lets its WebGL context go.
 * Three: the scene playing, the one before it (drawn through a transition), and one more for a step back. A world keeps
 * its prints' canvases (a v3 chapter ~360 of them, up to 400 × 4096), and with six kept every new world's first frame
 * spent most of its time collecting garbage, 2.7 s by the last chapter against 0.35 s with three (2026-11-19).
 */
const LIVE_WORLDS: World[] = [];
const MAX_WORLDS = 3;
/** The world a player drew last: pictures of other scenes (the timeline's) never let it go, or its next frame builds it again. */
let shownWorld: World | null = null;

/**
 * A take's 3D world, shared by every scene that plays the take (the scenes of a span): built when first drawn, and let
 * go when other worlds have been drawn since (a browser keeps only about 16 WebGL contexts, and a video of many 3D
 * scenes would lose its first worlds to its last).
 *
 * Let go, its compiled look goes too, and is compiled again when the world is next built. The look's code keeps what
 * it last drew in its own state (its sun, so the whole scene, its passes' targets), and each scene used to keep its own
 * compiled look for as long as the board was loaded: every world a playback had built stayed with every mesh and print
 * canvas in it (2026-11-19, the v3 board: 24 worlds held while 2 drew, 4,300 canvases, the page 94% in GC), so each
 * scene change took longer than the one before. One world a take also means a scene change inside a span builds nothing.
 */
class World {
  private r: Renderer3D | null = null;
  constructor(private readonly source: string, private readonly frame: [number, number], private compiled: Compiled3D | null) {}
  /** Its renderer, built if it is not, and marked as drawn last; `target` is the width it is drawn for (under PICTURE: a picture). */
  get(target = Infinity): Renderer3D {
    if (!this.r) {
      const glc = document.createElement('canvas'); [glc.width, glc.height] = this.frame;
      this.r = new Renderer3D(glc, this.compiled ??= compile3D(this.source), this.frame);
    }
    // (not in the list yet is -1, as is the last place of an empty list: until 2026-11-19 the first world was never put
    // in, nor any after it, so none was ever let go)
    if (target >= PICTURE) shownWorld = this;
    const i = LIVE_WORLDS.indexOf(this);
    if (i < 0 || i !== LIVE_WORLDS.length - 1) {
      if (i >= 0) LIVE_WORLDS.splice(i, 1);
      LIVE_WORLDS.push(this);
      while (LIVE_WORLDS.length > MAX_WORLDS) (LIVE_WORLDS.find(w => w !== shownWorld && w !== this) ?? LIVE_WORLDS[0]).release();
    }
    return this.r;
  }
  /** Its renderer if it is built. */
  peek() { return this.r; }
  release() {
    const i = LIVE_WORLDS.indexOf(this);
    if (i >= 0) LIVE_WORLDS.splice(i, 1);
    if (shownWorld === this) shownWorld = null;
    this.compiled = null;
    if (!this.r) return;
    this.r.dispose(); this.r.renderer.forceContextLoss(); this.r = null;
  }
}
/** The worlds of one fetch (or one look tried) by take and source: what its scenes of one take share. */
type Worlds = Map<string, World>;

/**
 * A 3D take as a scene the players draw (MG-19): its world built and drawn by Three.js on a canvas of its own, which
 * each frame is laid into the player's frame, its labels over it, opening on its transition in (opening). The scenes of
 * one take given the same `worlds` draw in one world.
 */
/**
 * Blender renders standing in for the WebGL picture of 3D takes (a Blender export, export-video.ts): the picture of a
 * take at a moment on its own clock, or null where WebGL draws it. The take's labels and overlays still draw over it.
 */
let blenderPictures: ((key: string, t: number) => CanvasImageSource | null) | null = null;
export function setBlenderPictures(fn: typeof blenderPictures) { blenderPictures = fn; }

function motionScene3d(p: PlayedScene, board?: string, worlds: Worlds = new Map()): MotionScene {
  const source = tried(board, p.source), frame: [number, number] = p.frame ?? [1600, 900], wkey = `${p.key}|${frame.join('x')}\n${source}`;
  let shared = worlds.get(wkey);
  // compiled at once, so a take that does not compile plays as before
  if (!shared) { shared = new World(source, frame, compile3D(source)); worlds.set(wkey, shared); }
  const timing: Timing = { laid: new Map(p.laid), solved: new Map(p.solved), dropped: [] }, off = p.span?.offset ?? 0;
  const held3d = shared, world = (target?: number) => held3d.get(target);
  let now = { seq: p.seq, timing }, last: ReturnType<typeof evaluate> | null = null;
  const beats = planOf<FocusPlan>(() => now, focusPlan), fits = planOf<OverlapPlan>(() => now, overlapPlan);
  // (a scene of a span draws the shot from where it has got to: s seconds into the scene is off + s into the take)
  const paint = (c: CanvasRenderingContext2D, s: number) => { last = evaluate(now.seq, s + off, { timing: now.timing, defs: p.defs }); world(c.canvas.width).draw(c, last, blenderPictures?.(p.key, s + off)); };
  // the look's sky, round the scene while a zoom grows it out of the scene before
  const ground = () => { const sky = world().scene.background as { getHexString?(): string } | null; return sky?.getHexString ? `#${sky.getHexString()}` : '#000'; };
  // the camera's cuts inside the take, each through its transition (Sequence.cuts): the last frame in the old place
  // drawn once, held while the new view grows out of it
  let cutsOf: { of: typeof now; cuts: CameraCut[] } | null = null, held: { of: typeof now; t: number; img: HTMLCanvasElement } | null = null;
  const cuts = () => (cutsOf?.of === now ? cutsOf.cuts : (cutsOf = { of: now, cuts: cameraCuts(now.seq, now.timing) }).cuts);
  const before = (cut: CameraCut) => {
    if (held?.of === now && held.t === cut.from) return held.img;
    const img = document.createElement('canvas'); [img.width, img.height] = frame;
    world().draw(img.getContext('2d')!, evaluate(now.seq, cut.from, { timing: now.timing, defs: p.defs }), blenderPictures?.(p.key, cut.from));
    held = { of: now, t: cut.from, img };
    return img;
  };
  return {
    motion: p.key, played: p, timing: sceneTiming(timing, off), inFor: p.transition ? transitionLength(p.transition) : 0,
    shown: () => now,
    preview: seq => { now = seq ? { seq, timing: solveTiming(seq, { duration: p.duration, wordAt: wordAtOf(p.parts, p.numbers) }) } : { seq: p.seq, timing }; generation++; },
    frame: (c, s, _d, prev) => {
      const cut = p.transition && s < transitionLength(p.transition) ? undefined : cutPlaying(cuts(), s + off);
      if (cut) return throughCut(c, cut, s + off - cut.t, before(cut), k => paint(k, s), ground(), frame);
      opening(c, p.transition, s, prev ?? null, k => paint(k, s), ground(), frame);
    },
    draw: (c, s) => paint(c, s),
    // (the world as WebGL draws it, never a Blender render standing in: the id pass is of this world)
    focus: (c, s) => { last = evaluate(now.seq, s + off, { timing: now.timing, defs: p.defs }); return paintFocus3d(c, world(), last, beats().at(s + off), beats()); },
    // (no list of where its nodes show after this one: the picture is the frame with a margin round it)
    overlap: (c, s) => { last = null; return paintOverlap3d(c, world(), evaluate(now.seq, s + off, { timing: now.timing, defs: p.defs }), fits()); },
    nodes: () => { const r = held3d.peek(); return last && r ? r.nodes(last) : []; },
    world: () => world(),
    background: () => {},
    palette: {},
    release: () => held3d.release(),
  };
}

/**
 * The chosen takes of a board, fetched and compiled (again, when `fresh`). A take that does not compile plays as before.
 * One fetch at a time: asked again while one runs, the next starts when it ends (once, for every ask meanwhile).
 */
export function loadMotionPlayback(board: string, { fresh = false } = {}): Promise<Map<string, MotionScene>> {
  const had = boards.get(board);
  if (had && had !== 'loading' && !fresh) return Promise.resolve(had.scenes);
  const run = fetching.get(board);
  if (run) return fresh ? (run.again ??= run.done.catch(() => undefined).then(() => loadMotionPlayback(board, { fresh: true }))) : run.done;
  // fetched again, the takes it had keep playing (and the Graph lane keeps showing) until the new ones are here
  if (!had) boards.set(board, 'loading');
  const since = Date.now(), done = fetchPlayback(board, since).finally(() => fetching.delete(board));
  fetching.set(board, { since, done });
  return done;
}
async function fetchPlayback(board: string, since: number) {
  const scenes = new Map<string, MotionScene>();
  try {
    const res = await fetch(`/api/storyboards/${encodeURIComponent(board)}/motion/play`);
    const body = res.ok ? await res.json() as { scenes: PlayedScene[] } : { scenes: [] };
    const worlds: Worlds = new Map();
    for (const p of body.scenes) {
      try { scenes.set(p.scene, motionScene(p, board, worlds)); } catch (e) { console.warn(`[motion graph] ${p.key} does not compile: ${(e as Error).message}`); }
    }
  } catch { /* no API here: the scenes play as before */ }
  const before = boards.get(board);
  boards.set(board, { scenes, at: Date.now(), since });
  // the takes they replace let their worlds go now, not when other worlds have been drawn since
  if (before && before !== 'loading') for (const old of before.scenes.values()) old.release?.();
  generation++;
  listeners.forEach(fn => fn());
  return scenes;
}

/**
 * A board's motion graph saved (at: its last write), here or anywhere else (a take written by hand, a part's code, the
 * chat, a run): its takes fetched again where this page plays them, unless what this page has was fetched since.
 */
function savedElsewhere(board: string, at: number) {
  const had = boards.get(board), run = fetching.get(board);
  if (!had || (run ? run.since > at : had !== 'loading' && had.since > at)) return;
  void loadMotionPlayback(board, { fresh: true });
}
const offSaved = onServerEvent<{ name: string; at: number }>('cs-motion:motion-changed', ({ name, at }) => savedElsewhere(name, at));
import.meta.hot?.dispose(offSaved);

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

/** A fetched take's text, hashed once: the same for a take fetched again unchanged. */
const contents = new WeakMap<PlayedScene, string>();
function contentOf(p: PlayedScene): string {
  let h = contents.get(p);
  if (h === undefined) {
    const text = JSON.stringify(p);
    let a = 0x811c9dc5, b = 0x1000193;
    for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b + c, 0x85ebca6b) ^ (b >>> 13); }
    contents.set(p, h = `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}.${text.length}`);
  }
  return h;
}
/**
 * What a scene's pictures show, for a cache of them: its take as fetched, the look tried on its board, and a clip being
 * dragged. A board saved bumps motionGeneration for all its scenes; this changes only for the scenes it changed. Null for a
 * scene that plays no graph.
 */
export function motionContent(board: string, sceneId: string): string | null {
  const ms = playedMotionScene(board, sceneId);
  if (!ms) return null;
  const trial = trials.get(board);
  return `${contentOf(ms.played)}${trial ? JSON.stringify(trial) : ''}${ms.shown().seq === ms.played.seq ? '' : `|${generation}`}`;
}

/**
 * The scene's graph at `s` seconds into it, as the players' Graph view shows it: every node as its box where it plays
 * (src/mg/wireframe.ts), through the camera, or a 3D world seen from above. False, with nothing drawn, for a scene that
 * plays no graph.
 */
export function paintGraph(c: CanvasRenderingContext2D, board: string, sceneId: string, s: number): boolean {
  const ms = playedMotionScene(board, sceneId);
  if (!ms) return false;
  const { seq, timing } = ms.shown(), frame = evaluate(seq, s + (ms.played.span?.offset ?? 0), { timing, defs: ms.played.defs });
  const k = c.canvas.width / 1600;
  c.setTransform(k, 0, 0, k, 0, 0);
  if (seq.dim === '3d') paintWorld3d(c, frame); else paintWireframe(c, frame, { mode: 'camera' });
  return true;
}

/**
 * The scene at `s` seconds into it in the Focus view (src/mg/focus-view.ts): its colour taken out, what the voice is on
 * filled in, what it has left behind hatched. Null, with nothing drawn, for a scene that plays no graph.
 */
export function paintFocus(c: CanvasRenderingContext2D, board: string, sceneId: string, s: number): FocusReport | null {
  return paintCheck(c, board, sceneId, ms => ms.focus(c, s));
}
/**
 * The scene at `s` seconds into it in the Overlap view (src/mg/overlap-view.ts): the frame with a margin of the world
 * round it, what hides part of another thing and what the frame's edge cuts marked. Null for a scene that plays no graph.
 */
export function paintOverlap(c: CanvasRenderingContext2D, board: string, sceneId: string, s: number): OverlapReport | null {
  return paintCheck(c, board, sceneId, ms => ms.overlap(c, s));
}
function paintCheck<T>(c: CanvasRenderingContext2D, board: string, sceneId: string, paint: (ms: MotionScene) => T): T | null {
  const ms = playedMotionScene(board, sceneId);
  if (!ms) return null;
  const [FW, FH] = ms.played.frame ?? [1600, 900], k = c.canvas.width / FW;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.clearRect(0, 0, FW, FH);
  c.save();
  try { return paint(ms); } finally { c.restore(); }
}

export { opening } from './camcuts.ts';
