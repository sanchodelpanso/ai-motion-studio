import { boardVoiceScript } from '../src/storyboard/narration.ts';
import { applyMeasuredVoice } from '../src/storyboard/voice-timing.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import type { VoiceRun } from './voice.ts';
import { updateStoryboard } from './storyboard-store.ts';

// Any change to the planned timeline during synthesis requires a fresh run. Production-only updates can merge.
const input = (doc: StoryboardDoc) => JSON.stringify([doc.voice, doc.scenes.map(s => [s.id, s.start, s.end, s.narration, s.beats, s.type, s.sfx])]);
export function measuredVoiceRun(snapshot: StoryboardDoc): NonNullable<VoiceRun['timing']> {
  return async clips => {
    const timed = applyMeasuredVoice(snapshot, clips);
    return { script: boardVoiceScript(timed), commit: async () => {
      await updateStoryboard(snapshot.id, current => {
        if (!current || input(current) !== input(snapshot)) throw Object.assign(new Error('The narration or timeline changed while audio was being generated. Generate it again to use the latest edit.'), { status: 409 });
        // Recompute from current production state so a drawing completed during synthesis gets its own clock.
        return applyMeasuredVoice(current, clips);
      });
    } };
  };
}
