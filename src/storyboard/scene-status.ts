// What each scene is in the workspaces that the sketch and the 2D look do not cover: its 3D shot, its voice-over and
// its sound. Each list feeds the scene strip, one entry to a scene, in the same tones the strip colours.
import { tr } from '../i18n/index.ts';
import { effectId, type SoundManifest } from '../sound/api.ts';
import type { VoiceManifest } from '../voice/api.ts';
import type { SceneStatus } from './Navigation.tsx';
import { narrationClipId } from './narration.ts';
import { activeTake, isPause, type StoryboardDoc } from './types.ts';
import { clipMatches } from './voice-timing.ts';

/** Built as a CS Motion scene, rendered in Blender, or still to build. */
export function shotSceneStatuses(doc: StoryboardDoc, built: boolean[]): SceneStatus[] {
  return doc.scenes.map((scene, i) => {
    const take = activeTake(scene.shot), gaps = scene.shot?.gaps?.length ?? 0;
    const label = take ? tr('Rendered') : built[i] ? tr('Built') : tr('Not built');
    const detail = [take ? tr('plays its Blender render') : built[i] ? tr('a CS Motion scene') : tr('plays the 2D until it is built'),
      gaps ? `${gaps} ${tr(gaps === 1 ? 'renderer gap' : 'renderer gaps')}` : ''].filter(Boolean).join(' · ');
    return { label, detail, tone: take || built[i] ? gaps ? 'warning' : 'ready' : 'muted' };
  });
}

/** How many of a scene's spoken parts have audio that still matches their words, voice and speed. */
export function voiceSceneStatuses(doc: StoryboardDoc, manifest: VoiceManifest | null | undefined, speaking: boolean): SceneStatus[] {
  const clips = new Map((manifest?.clips ?? []).map(c => [c.id, c]));
  return doc.scenes.map(scene => {
    const parts = scene.narration.filter(n => !isPause(n));
    const spoken = parts.filter(n => clipMatches(doc, scene, n.id, clips.get(narrationClipId(scene.id, n.id)))).length;
    const changed = parts.filter(n => clips.has(narrationClipId(scene.id, n.id))).length - spoken;
    if (!parts.length) return { label: tr('No narration'), detail: tr('nothing to speak'), tone: 'muted' };
    const label = spoken === parts.length ? tr('Spoken') : speaking ? tr('Speaking') : changed > 0 ? tr('Changed') : spoken ? tr('Partly spoken') : tr('Not spoken');
    return { label, detail: `${spoken} ${tr('of')} ${parts.length} ${tr('parts spoken')}`,
      tone: spoken === parts.length ? 'ready' : speaking ? 'rendering' : changed > 0 || spoken ? 'warning' : 'muted' };
  });
}

/** How many of a scene's sound cues have audio made for their current text and moment. */
export function soundSceneStatuses(doc: StoryboardDoc, manifest: SoundManifest | null | undefined): SceneStatus[] {
  const effects = new Map((manifest?.effects ?? []).map(e => [e.id, e]));
  return doc.scenes.map(scene => {
    const cues = scene.sfx ?? [];
    if (!cues.length) return { label: tr('No cues'), detail: tr('no sound effects planned'), tone: 'muted' };
    const made = cues.filter((cue, i) => { const e = effects.get(effectId(scene.id, i)); return e && e.text === cue[1] && Math.abs(e.at - (scene.start + cue[0])) < 0.001; }).length;
    return { label: made === cues.length ? tr('Ready') : made ? tr('Partly made') : tr('Not made'), detail: `${made} ${tr('of')} ${cues.length} ${tr('effects made')}`,
      tone: made === cues.length ? 'ready' : made ? 'warning' : 'muted' };
  });
}
