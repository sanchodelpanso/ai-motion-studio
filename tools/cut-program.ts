// The cut as the server resolves it (docs/editor-implementation-plan.md, ED-03): the board, its voice-over and its
// sound, resolved into the one Program the page plays, for the export to mix and to check it did not change meanwhile.
import { createHash } from 'node:crypto';
import { resolveProgram, type Program } from '../src/editor/program.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { readSoundManifest } from './sound.ts';
import { readStoryboard } from './storyboard-store.ts';
import { boardVoiceDir, dubVoiceDir, readVoiceManifest } from './voice.ts';
import { dubbedBoard } from '../src/storyboard/dub.ts';

/** What the cut plays: a change to any piece, level, the ducking or a file's version changes it. */
export const programKey = (p: Program) => createHash('sha256').update(JSON.stringify([p.duration, p.voice, p.music, p.effects, p.buses, p.duck, p.versions])).digest('hex').slice(0, 16);

/**
 * `doc` is the board as saved; `play` the board as the cut plays it: itself, or with a dub (src/storyboard/dub.ts)
 * its scenes retimed for the dub's voice, which `voice` then is.
 */
export async function currentProgram(board: string, doc?: StoryboardDoc, dubId?: string) {
  const d = doc ?? await readStoryboard(board), dub = dubId ? d.dubs?.find(x => x.id === dubId) : undefined;
  if (dubId && !dub) throw Object.assign(new Error(`No dub "${dubId}" on this storyboard.`), { status: 404 });
  const [own, sound] = await Promise.all([readVoiceManifest(dub ? dubVoiceDir(board, dub.id) : boardVoiceDir(board)), readSoundManifest(board).catch(() => null)]);
  const dubbed = dub ? dubbedBoard(d, dub, own) : null, play = dubbed?.doc ?? d, voice = dubbed ? dubbed.voice : own;
  const program = resolveProgram(play, { voice, sound });
  return { doc: d, play, dub, voice, sound, program, key: programKey(program) };
}
