// Versions of a storyboard's stills (the Images view): a set the creator is happy with, saved before trying another,
// to go back to. Shared by the stills store (tools/stills-store.ts) and the Images panel.
import type { StillsVersion, StoryStills } from './types.ts';

/**
 * What a set of stills shows, whatever its pictures' files are called: each scene's moments and briefs, when it was
 * drawn and by what. A version put back has new files but the same signature, so it is known as the version it came from.
 */
export function stillsSignature(stills: StoryStills | undefined): string {
  const scenes = Object.entries(stills?.scenes ?? {}).filter(([, s]) => s.frames.length).sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(scenes.map(([id, s]) => [id, s.at, s.model, s.frames.map(f => [f.t, f.prompt])]));
}

/** The version the current stills are, if they are one. */
export const shownVersion = (stills: StoryStills | undefined, versions: StillsVersion[] = []) => {
  const sig = stillsSignature(stills);
  return versions.find(v => stillsSignature(v.stills) === sig);
};

/** How many scenes and pictures a set has. */
export const stillsCount = (stills: StoryStills | undefined) => {
  const scenes = Object.values(stills?.scenes ?? {}).filter(s => s.frames.length);
  return { scenes: scenes.length, frames: scenes.reduce((n, s) => n + s.frames.length, 0) };
};
