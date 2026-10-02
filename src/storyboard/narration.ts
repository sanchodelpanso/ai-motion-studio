// The voice-over a storyboard speaks: its scenes' own narration, or a script saved with it (doc.voice.script).
// The page, the voice job and the video's subtitles all read the clips from here, so they always agree.
import { parseVoiceScript, type VoiceClip, type VoiceScript } from '../voice/script.ts';
import { durationOf, narrationParts, pad2, type NarrationItem, type StoryboardDoc, type StoryPause, type VoiceSource } from './types.ts';

/** How many words a pause stands in for when it is written without one, about three seconds. */
export const PAUSE_WEIGHT = 7.5;

export const voiceSource = (doc: StoryboardDoc): VoiceSource => doc.voice?.source ?? (doc.voice?.script.trim() ? 'script' : 'narration');

/**
 * One clip per scene, starting with the scene. A pause splits it ("12a", "12b"): the part after it starts where
 * the narration timing puts it, the same timing the page highlights the narration by.
 */
export function narrationScript(doc: StoryboardDoc): VoiceScript {
  const clips: VoiceClip[] = [];
  doc.scenes.forEach((scene, i) => {
    const groups: { start: number; text: string[] }[] = [];
    let open = false;
    for (const part of narrationParts(scene)) {
      if (part.pause) { open = false; continue; }
      if (!part.text.trim()) continue;
      if (!open) groups.push({ start: scene.start + part.a * durationOf(scene), text: [] });
      open = true;
      groups.at(-1)!.text.push(part.text.trim());
    }
    groups.forEach((g, k) => clips.push({
      id: `${pad2(i + 1)}${groups.length > 1 ? String.fromCharCode(97 + k) : ''}`,
      title: scene.title, start: +g.start.toFixed(1), text: g.text.join(' '),
    }));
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

const isPause = (n: NarrationItem): n is StoryPause => typeof n !== 'string';

/** A scene's narration as editable text: paragraphs apart by a blank line, a pause as a line in brackets. */
export const narrationText = (items: NarrationItem[]) => items.map(n => isPause(n) ? `[${n.pause}]` : n).join('\n\n');

/** Edited text back into narration; a pause keeps its weight when its text is unchanged. */
export function parseNarrationText(text: string, previous: NarrationItem[] = []): NarrationItem[] {
  const weights = new Map(previous.filter(isPause).map(p => [p.pause, p.weight]));
  return text.split(/\n\s*\n/).map(p => p.trim().replace(/\s*\n\s*/g, ' ')).filter(Boolean).map((p): NarrationItem => {
    const pause = /^\[(.*)\]$/.exec(p)?.[1].trim();
    return pause === undefined ? p : { pause: pause || 'Pause', weight: weights.get(pause || 'Pause') ?? PAUSE_WEIGHT };
  });
}
