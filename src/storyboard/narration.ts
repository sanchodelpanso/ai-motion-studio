// The voice-over a storyboard speaks: its scenes' own narration, or a script saved with it (doc.voice.script).
// The page, the voice job and the video's subtitles all read the clips from here, so they always agree.
import { parseVoiceScript, type VoiceClip, type VoiceScript } from '../voice/script.ts';
import { SENTENCE_BREAK, durationOf, isPause, narrationParts, newPartId, partText, pauseSeconds, type NarrationItem, type SpokenPart, type StoryScene, type StoryboardDoc, type VoiceSource } from './types.ts';

export const voiceSource = (doc: StoryboardDoc): VoiceSource => doc.voice?.source ?? (doc.voice?.script.trim() ? 'script' : 'narration');

/** Scene-qualified IDs prevent sentences such as m1 in different scenes from overwriting each other. */
export const narrationClipId = (scene: string, part: string) => `${scene}__${part}`;

/** One clip per spoken sentence, using measured timings when available. */
export function narrationScript(doc: StoryboardDoc): VoiceScript {
  const clips: VoiceClip[] = [];
  doc.scenes.forEach((scene) => {
    for (const part of narrationParts(scene)) {
      if (part.pause || !part.text.trim()) continue;
      const n = scene.narration.find(x => x.id === part.id) as SpokenPart;
      clips.push({
        id: narrationClipId(scene.id, part.id),
        title: scene.title,
        start: +(scene.start + part.a * durationOf(scene)).toFixed(3),
        text: part.text.trim(),
        speed: n?.speed,
      });
    }
  });
  clips.forEach((c, k) => { c.slot = +((clips[k + 1]?.start ?? doc.duration) - c.start).toFixed(3); });
  return { title: doc.title, format: 'narration', clips, runtime: doc.duration };
}

/** The clips the board speaks, from whichever source it uses; throws with what to fix. */
export function boardVoiceScript(doc: StoryboardDoc): VoiceScript {
  if (voiceSource(doc) === 'narration') {
    const script = narrationScript(doc);
    if (!script.clips.length) throw new Error('The scenes have no narration to speak.');
    return script;
  }
  const text = doc.voice?.script ?? '';
  if (!text.trim()) throw new Error('Add the voice-over script first.');
  const parsed = parseVoiceScript(text);
  // The storyboard's runtime ends the last clip's slot when the script does not say.
  return parsed.runtime === undefined ? parseVoiceScript(text, doc.duration) : parsed;
}

/** A scene's narration as editable text: one part to a paragraph, a pause as a line in brackets. */
/**
 * Scenes' narration to paste into a voice tool: each scene a paragraph, its sentences run on, each pause an SSML break
 * of its seconds (`<break time="1.2s" />`, as ElevenLabs reads it).
 */
export const narrationToCopy = (scenes: StoryScene[]) => scenes
  .map(s => s.narration.map(n => isPause(n) ? `<break time="${+pauseSeconds(n).toFixed(1)}s" />` : n.say.trim()).filter(Boolean).join(' '))
  .filter(Boolean).join('\n\n');

export const narrationText = (items: NarrationItem[]) => items.map(n => isPause(n) ? `[${n.pause}]` : n.say).join('\n\n');

/**
 * Edited text back into narration, for a board that is not planned (a planned one is edited part by part).
 * A part whose text is unchanged keeps its id and, for a pause, its reason and length; every other
 * paragraph is a new part, one to a sentence.
 */
export function parseNarrationText(text: string, previous: NarrationItem[] = []): NarrationItem[] {
  const unused = [...previous], taken = new Set(previous.map(n => n.id));
  const same = (pause: boolean, text: string) => {
    const k = unused.findIndex(n => isPause(n) === pause && partText(n) === text);
    return k < 0 ? undefined : unused.splice(k, 1)[0];
  };
  const fresh = () => { const id = newPartId(taken); taken.add(id); return id; };
  return text.split(/\n\s*\n/).map(p => p.trim().replace(/\s*\n\s*/g, ' ')).filter(Boolean).flatMap((p): NarrationItem[] => {
    const pause = /^\[(.*)\]$/.exec(p)?.[1].trim();
    if (pause !== undefined) return [same(true, pause || 'Pause') ?? { id: fresh(), pause: pause || 'Pause' }];
    const existing = same(false, p);
    if (existing) return [existing];
    return p.split(SENTENCE_BREAK).map(t => t.trim()).filter(Boolean).map(say => same(false, say) ?? { id: fresh(), say });
  });
}
