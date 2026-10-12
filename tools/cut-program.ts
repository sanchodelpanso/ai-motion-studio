// The cut as the server resolves it (docs/editor-implementation-plan.md, ED-03): the board, its voice-over and its
// sound, resolved into the one Program the page plays, for the export to mix and to check it did not change meanwhile.
import { createHash } from 'node:crypto';
import { resolveProgram, type Program } from '../src/editor/program.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { readSoundManifest } from './sound.ts';
import { readStoryboard } from './storyboard-store.ts';
import { boardVoiceDir, readVoiceManifest } from './voice.ts';

/** What the cut plays: a change to any piece, level, the ducking or a file's version changes it. */
export const programKey = (p: Program) => createHash('sha256').update(JSON.stringify([p.duration, p.voice, p.music, p.effects, p.buses, p.duck, p.versions])).digest('hex').slice(0, 16);

export async function currentProgram(board: string, doc?: StoryboardDoc) {
  const d = doc ?? await readStoryboard(board);
  const [voice, sound] = await Promise.all([readVoiceManifest(boardVoiceDir(board)), readSoundManifest(board).catch(() => null)]);
  const program = resolveProgram(d, { voice, sound });
  return { doc: d, voice, sound, program, key: programKey(program) };
}
