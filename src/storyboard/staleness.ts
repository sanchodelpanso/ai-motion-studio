// Whether a scene's picture is out of date: changed since it was drawn (or built), not merely retimed. The voice-over
// and the Editor retime a scene after its pictures are made, and each picture's clock (visualClocks) follows the new
// timing; undoing the clock tells re-timing, which the picture already plays through, from an edit it would have to be
// made again for (docs/editor-implementation-plan.md, ED-06).
import { contentHash } from './mock-plan.ts';
import { codeKey, mapTime } from './voice-timing.ts';
import type { Cue, StoryboardDoc, StoryScene } from './types.ts';

/** `hash` is the scene's contentHash when the picture was made; `code` the picture (a drawing's code, or a clock id). */
export function changedSinceDrawn(scene: StoryScene, hash: string | undefined, code: string | undefined): boolean {
  if (hash !== undefined && hash === contentHash(scene)) return false;
  const key = hash !== undefined && code && scene.visualClocks?.length ? codeKey(code) : undefined;
  const clock = key ? scene.visualClocks!.find(c => c.code === key) : undefined;
  if (!clock) return true;
  const back = clock.points.map(([a, b]) => [b, a] as [number, number]);
  const undo = (cues?: Cue[]) => cues?.map((c): Cue => [Math.round(mapTime(c[0], back) * 1000) / 1000, c[1], c[2]]);
  // Beats the scene keeps as such were moved with it; times read from its visuals (a board from before beats) were not.
  return contentHash({ ...scene, end: scene.start + clock.duration, beats: scene.beats?.length ? undo(scene.beats) : scene.beats, type: undo(scene.type) }) !== hash;
}

/** Scenes whose sketch is missing or was drawn for content they no longer have (retimed alone, they are not). */
export const staleScenes = (doc: StoryboardDoc) => doc.scenes.filter(s => !doc.animatic?.scenes[s.id] || changedSinceDrawn(s, doc.mockPlan?.scenes[s.id]?.hash, doc.animatic?.scenes[s.id]));
