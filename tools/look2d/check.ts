// A scene's code checked as a 2D look run checks it before it is saved: run in the sandbox on the style, and every
// thing the scene shows for sure that it draws its own way rather than with the style's helper for it, noted. The run
// and its agents' draft tool both use it.
import { transitionOf } from '../../src/storyboard/animatic.ts';
import { callsHelper, owedHelpers } from '../../src/storyboard/look-helpers.ts';
import { beatsOf, durationOf, type Look2D, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { checkAnimaticCode, probeTimes, type CodeCheck } from '../animatic-check.ts';

/** The transition the scene opens on in the look: its direction's, when the look stages its scenes anew. */
export const sceneTransition = (doc: StoryboardDoc, look: Look2D, index: number) =>
  transitionOf(doc.scenes[index], (look.staging ?? 'keep') === 'free' ? look.direction?.scenes[doc.scenes[index].id] : undefined);

/**
 * The style's helpers a scene is asked to call: a thing it shows for sure is best drawn by the style's helper for it,
 * which is what lets the look change how it draws a thing in one place. Asked, not required: a scene may picture a
 * thing its own way on purpose. Drawn from the stills, a thing is drawn as its still shows it: a helper the director
 * wrote may show it otherwise.
 */
export const sceneOwes = (doc: StoryboardDoc, look: Look2D, style: string, sceneId: string) =>
  look.graph || look.fromStills || look.freeScenes?.includes(sceneId) ? [] : owedHelpers(doc, look, style, sceneId);

/** A scene's check, and the things it shows for sure that it draws its own way: noted, never sent back to fix. */
export interface SceneCheck extends CodeCheck { ownWay: { name: string; helper: string }[] }

export function checkSceneCode(doc: StoryboardDoc, look: Look2D, style: string, code: string, index: number): SceneCheck {
  const scene = doc.scenes[index], d = durationOf(scene);
  const checked = checkAnimaticCode(style, code, sceneTransition(doc, look, index), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
  return { ...checked, ownWay: sceneOwes(doc, look, style, scene.id).filter(o => !callsHelper(code, o.helper)).map(({ name, helper }) => ({ name, helper })) };
}
