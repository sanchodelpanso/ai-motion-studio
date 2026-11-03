// Whether a scene's picture is out of date: changed since it was drawn (or built), not merely retimed. The voice-over
// and the Editor retime a scene after its pictures are made, and each picture's clock (visualClocks) follows the new
// timing; undoing the clock tells re-timing, which the picture already plays through, from an edit it would have to be
// made again for (docs/editor-implementation-plan.md, ED-06).
import { contentHash, contentParts } from './content-hash.ts';
import { codeKey, mapTime } from './voice-timing.ts';
import type { Cue, StoryboardDoc, StoryScene } from './types.ts';

/**
 * The scene as a picture made for it would have been made for, timed as that picture plays: taken back through the
 * picture's clock (its length then, and its beats where they were). The scene itself when the picture has no clock.
 */
export function asDrawnFor(scene: StoryScene, code: string | undefined): StoryScene {
  const key = code && scene.visualClocks?.length ? codeKey(code) : undefined;
  const clock = key ? scene.visualClocks!.find(c => c.code === key) : undefined;
  if (!clock) return scene;
  const back = clock.points.map(([a, b]) => [b, a] as [number, number]);
  const undo = (cues?: Cue[]) => cues?.map((c): Cue => [Math.round(mapTime(c[0], back) * 1000) / 1000, c[1], c[2]]);
  // From 0, so its length is the clock's exactly (start + length − start drifts by a float's last digit). Beats the
  // scene keeps as such were moved with it; times read from its visuals (a board from before beats) were not.
  return { ...scene, start: 0, end: clock.duration, beats: scene.beats?.length ? undo(scene.beats) : scene.beats, type: undo(scene.type) };
}

/** `hash` is the scene's contentHash when the picture was made; `code` the picture (a drawing's code, or a clock id). */
export function changedSinceDrawn(scene: StoryScene, hash: string | undefined, code: string | undefined): boolean {
  if (hash !== undefined && hash === contentHash(scene)) return false;
  const drawnFor = hash !== undefined ? asDrawnFor(scene, code) : scene;
  if (drawnFor === scene) return true;
  return contentHash(drawnFor) !== hash;
}

/**
 * A drawing stamped as made for the scene as it is now (its hash and what it was drawn for), through its clock, so a
 * later retime still reads as a retime: what keeping a drawing the creator is happy with, after the plan moved on, does.
 */
export function drawnStamp(scene: StoryScene, code: string): { hash: string; drawnFor: Record<string, unknown> } {
  const s = asDrawnFor(scene, code);
  return { hash: contentHash(s), drawnFor: contentParts(s) };
}

/** Scenes whose sketch is missing or was drawn for content they no longer have (retimed alone, they are not). */
export const staleScenes = (doc: StoryboardDoc) => doc.scenes.filter(s => !doc.animatic?.scenes[s.id] || changedSinceDrawn(s, doc.mockPlan?.scenes[s.id]?.hash, doc.animatic?.scenes[s.id]));
