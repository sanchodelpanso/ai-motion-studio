// Takes sentences out of the narration from the Editor (a voice-over clip deleted there). They go from the plan as one
// revision, undone from the plan's history. A cue that lands with a sentence taken out lands with the start of the one
// after it (where it now starts), else the end of the one before. Nothing is spoken: the scenes are laid out again
// from the audio there is and the track rebuilt, and voice-synced scenes follow (tools/voice-sync.ts).
import { sceneForPrompt } from '../src/storyboard/generate.ts';
import { boardVoiceScript, voiceSource } from '../src/storyboard/narration.ts';
import { isPause, type StoryboardDoc } from '../src/storyboard/types.ts';
import { during } from './activity.ts';
import { afterVoiceRun } from './edit-commit.ts';
import { fail } from './http.ts';
import { reviseByHand } from './plan-regenerate.ts';
import { readStoryboard } from './storyboard-store.ts';
import { DEFAULT_VOICE, startVoiceJob, voiceJobStatus } from './voice.ts';
import { measuredVoiceRun } from './voice-timing.ts';
import { resyncBoard } from './voice-sync.ts';

type PromptCue = { says?: string; at?: string };

/** The scenes laid out again from the audio there is, the track rebuilt, synced scenes solved; resolves when done. */
export function relay(doc: StoryboardDoc) {
  const { voice, speed, fit, numbers, engine, instructions, model, eleven } = doc.voice ?? { voice: DEFAULT_VOICE, speed: 1, fit: undefined, numbers: true, engine: undefined, instructions: undefined, model: undefined, eleven: undefined };
  return new Promise<void>((resolve, reject) => {
    const job = startVoiceJob(doc.id, { script: boardVoiceScript(doc), clips: [], voice, speed, fit, numbers, engine, instructions, model, eleven, timing: measuredVoiceRun(doc) },
      () => { const last = voiceJobStatus().last; if (last?.id === job.id && last.error) reject(new Error(`Laying the voice-over out again: ${last.error}`)); else resolve(); },
      undefined, () => afterVoiceRun(doc.id));
  });
}

/**
 * The plan change that takes out the sentences of these clips (`<scene>__<part>`), in the planner's form
 * (sceneForPrompt) for reviseByHand, and the sentences it takes out. Throws (400) for a clip that is no sentence, or
 * one that would leave its scene with nothing said.
 */
export function sentencesOut(doc: StoryboardDoc, clips: string[]): { change: Record<string, Record<string, unknown>>; said: string[] } {
  const out = new Map<string, Set<string>>();
  for (const id of clips) {
    const k = id.lastIndexOf('__'), scene = id.slice(0, k), part = id.slice(k + 2), s = doc.scenes.find(x => x.id === scene);
    const n = s?.narration.find(x => x.id === part);
    if (!s || !n || isPause(n)) throw fail(400, `No sentence "${id}" in "${doc.id}".`);
    out.set(scene, (out.get(scene) ?? new Set()).add(part));
  }
  if (!out.size) throw fail(400, 'No sentence to take out.');
  const change: Record<string, Record<string, unknown>> = {}, said: string[] = [];
  for (const [id, parts] of out) {
    const scene = doc.scenes.find(s => s.id === id)!, plan = sceneForPrompt(scene);
    const kept = plan.narration.filter(n => !parts.has(n.id));
    if (!kept.some(n => 'say' in n)) throw fail(400, `That would leave "${scene.title}" with nothing said: take the scene out of the plan instead.`);
    // A cue on a sentence taken out lands where that sentence was: the start of the next one kept, else the end of the one before.
    const spoken = plan.narration.filter(n => 'say' in n).map(n => n.id);
    const home = (part: string): PromptCue => {
      const k = spoken.indexOf(part), next = spoken.slice(k + 1).find(p => !parts.has(p)), prev = spoken.slice(0, k).reverse().find(p => !parts.has(p));
      return next ? { says: next } : { says: prev, at: 'end' };
    };
    const move = <C extends PromptCue>(cues: C[]) => cues.map(c => {
      if (!c.says || !parts.has(c.says)) return c;
      const { at: _, ...rest } = c;
      return { ...rest, ...home(c.says) };
    });
    change[id] = { narration: kept, beats: move(plan.beats), type: move(plan.type), sfx: move(plan.sfx) };
    for (const n of scene.narration) if (parts.has(n.id) && !isPause(n)) said.push(`"${n.say.length > 60 ? `${n.say.slice(0, 57)}…` : n.say}"`);
  }
  return { change, said };
}

/** Takes out the sentences of the given voice-over clips (`<scene>__<part>`); see the top of this file. */
export async function removeSentences(board: string, clips: string[]) {
  // A request that names no sentence is refused before it counts as work on the board.
  const asked = await readStoryboard(board);
  if (voiceSource(asked) !== 'narration') throw fail(400, 'Only a board laid out from its narration takes sentences out here.');
  sentencesOut(asked, clips);
  return during(board, 'Taking sentences out', async () => {
    const doc = await readStoryboard(board);
    const { change, said } = sentencesOut(doc, clips);
    const note = `Took out ${said.length} ${said.length === 1 ? 'sentence' : 'sentences'} in the Editor: ${said.join(', ')}`;
    const revised = (await reviseByHand(board, { revision: doc.review?.revision ?? 0, note: note.slice(0, 1000), change })).doc;
    await relay(revised);
    const synced = await resyncBoard(board);
    return { doc: await readStoryboard(board), removed: said.length, lost: synced.lost };
  });
}
