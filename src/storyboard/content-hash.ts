// What a scene's drawing depends on, as a short hash, and the same parts by name: when either changes, what was drawn
// from the scene is out of date (staleness.ts). The words and the timed cues, not the ids, anchors, links or pause
// reasons, which change nothing a drawing shows. A scene planned as a graph adds its draft (MG-20); a scene without
// one hashes as it always did, so no drawing made before goes stale.
import { beatsOf, durationOf, isPause, type Cue, type StoryScene } from './types.ts';

const fnv = (text: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
};
const timed = (cues: Cue[]) => cues.map(([t, what]) => [t, what]);

export function contentHash(scene: StoryScene): string {
  return fnv(JSON.stringify([scene.title, scene.narration.map(n => isPause(n) ? [n.pause] : n.say), timed(beatsOf(scene)), timed(scene.type ?? []), scene.onScreen, durationOf(scene), scene.composition, scene.focus ?? null, ...(scene.keep?.length ? [scene.keep] : []), ...(scene.draft ? [scene.draft] : [])]));
}

/**
 * The same parts by name, kept with a drawing so what changed in the scene since can be shown field by field (the
 * hash only says that something did). Narration as its words, a pause as "[pause]".
 */
export function contentParts(scene: StoryScene): Record<string, unknown> {
  return {
    title: scene.title, narration: scene.narration.map(n => isPause(n) ? `[${n.pause}]` : n.say), beats: timed(beatsOf(scene)), type: timed(scene.type ?? []),
    onScreen: scene.onScreen, duration: durationOf(scene), composition: scene.composition, focus: scene.focus ?? null, keep: scene.keep ?? [],
    ...(scene.draft && { draft: scene.draft }),
  };
}

/** contentHash as it was before narration parts had ids, for moving saved hashes onto the upgraded scene (upgrade.ts). */
export function legacyContentHash(scene: StoryScene): string {
  return fnv(JSON.stringify([scene.title, scene.narration, beatsOf(scene), scene.type ?? [], scene.onScreen, durationOf(scene), scene.composition, scene.focus, ...(scene.keep?.length ? [scene.keep] : [])]));
}
