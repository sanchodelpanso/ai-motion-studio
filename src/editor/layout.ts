// The cut laid out (docs/editor-implementation-plan.md, ED-03): the board's scenes timed again from its voice and the
// creator's edits, and each voice clip placed where that layout puts it. The server commits this after every edit
// that moves the voice; the Editor works it out on the page while a handle is dragged, from the same function.
import { narrationScript, voiceSource } from '../storyboard/narration.ts';
import { applyMeasuredVoice } from '../storyboard/voice-timing.ts';
import type { StoryboardDoc } from '../storyboard/types.ts';
import type { VoiceManifest } from '../voice/api.ts';

export function layoutCut(doc: StoryboardDoc, voice: VoiceManifest | null | undefined): { doc: StoryboardDoc; voice: VoiceManifest | null } {
  if (!voice || voiceSource(doc) !== 'narration') return { doc, voice: voice ?? null };
  const laid = applyMeasuredVoice(doc, voice.clips, { settings: false });
  const placed = new Map(narrationScript(laid).clips.map(c => [c.id, c]));
  return { doc: laid, voice: { ...voice, clips: voice.clips.map(c => { const at = placed.get(c.id); return at ? { ...c, start: at.start, slot: at.slot } : c; }) } };
}
