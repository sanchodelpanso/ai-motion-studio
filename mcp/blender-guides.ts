// The Blender guides: read by the MCP server's blender_reference, and put whole into the system prompt of a
// sequence built from source, where every session of a run shares them (so the prompt cache carries them
// from one session to the next instead of each session reading them again).
import { readFileSync } from 'node:fs';
import type { LookFamily } from '../src/storyboard/types.ts';

export const GUIDE = readFileSync(new URL('./blender-guide.md', import.meta.url), 'utf8');
export const SHOT_GUIDE = readFileSync(new URL('./blender-shot-guide.md', import.meta.url), 'utf8');
export const SEQUENCE_GUIDE = readFileSync(new URL('./blender-sequence-guide.md', import.meta.url), 'utf8');
export const LOOK_GUIDE = readFileSync(new URL('./blender-look-guide.md', import.meta.url), 'utf8');
export const NPR_GUIDE = readFileSync(new URL('./blender-npr-guide.md', import.meta.url), 'utf8');

/** The part of a guide from one heading up to another (or its end); the whole guide when the first is missing. */
export function section(guide: string, from: string, to?: string) {
  const a = guide.indexOf(from);
  if (a < 0) return guide;
  const b = to ? guide.indexOf(to, a + from.length) : -1;
  return guide.slice(a, b < 0 ? undefined : b).trim();
}

/** The recipes for a stylised look: the ground rules every one shares, then its own family's part. */
export function stylisedReference(family: LookFamily | undefined) {
  if (!family || family === 'realistic') return '';
  const head = section(NPR_GUIDE, '# A stylised look', '## Print');
  const own = { print: section(NPR_GUIDE, '## Print', '## Toon'), toon: section(NPR_GUIDE, '## Toon', '## Flat'), flat: section(NPR_GUIDE, '## Flat') }[family];
  return `\n\n---\n\n${head}\n\n${own}`;
}

/**
 * What a session on a sequence built from source reads: the bpy recipes for building and animating (not the
 * mesh library's export), the shot and sequence guides, and the look's own recipes.
 */
export function sourceReference(family: LookFamily) {
  return [
    section(GUIDE, '## World and units', '## Changing a model from the library'),
    section(GUIDE, '## What makes a model read well'),
    // Not "the shot is a file that lives on" nor working through the video in one run: here the source is the
    // truth and each shot is a session of its own.
    section(SHOT_GUIDE, '## Time, frames and the camera'),
    section(SEQUENCE_GUIDE, '# Building the whole video as one sequence', '## Working through the video'),
  ].join('\n\n---\n\n') + stylisedReference(family);
}
