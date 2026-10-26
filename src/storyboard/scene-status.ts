// What each scene is in the workspaces that the sketch and the 2D look do not cover: its 3D shot, its voice-over and
// its sound. Each list feeds the scene strip, one entry to a scene, in the same tones the strip colours.
import { tr } from '../i18n/index.ts';
import { effectId, type SoundManifest } from '../sound/api.ts';
import type { VoiceManifest } from '../voice/api.ts';
import type { SceneStatus } from './Navigation.tsx';
import { narrationClipId } from './narration.ts';
import { activeTake, isPause, type StoryboardDoc } from './types.ts';
import { clipMatches } from './voice-timing.ts';
import type { DubScene, Dubbed } from './dub.ts';

/** Rendered in Blender, or still to build. */
export function shotSceneStatuses(doc: StoryboardDoc): SceneStatus[] {
  return doc.scenes.map(scene => activeTake(scene.shot)
    ? { label: tr('Rendered'), detail: tr('plays its Blender render'), tone: 'ready' }
    : { label: tr('Not built'), detail: tr('plays the 2D until it is built'), tone: 'muted' });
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
    const made = cues.filter((cue, i) => effects.get(effectId(scene.id, i))?.text === cue[1]).length;
    return { label: made === cues.length ? tr('Ready') : made ? tr('Partly made') : tr('Not made'), detail: `${made} ${tr('of')} ${cues.length} ${tr('effects made')}`,
      tone: made === cues.length ? 'ready' : made ? 'warning' : 'muted' };
  });
}

/** How much of a scene a dub speaks, and how much longer it plays for it (src/storyboard/dub.ts). */
export function dubSceneStatuses(dubbed: Dubbed, speaking: boolean): SceneStatus[] {
  return dubbed.scenes.map(scene => {
    const n = scene.lines.length, spoken = scene.lines.filter(l => l.state === 'spoken').length;
    if (!n) return { label: tr('No narration'), detail: tr('nothing to speak'), tone: 'muted' };
    const translated = scene.lines.filter(l => l.state !== 'untranslated').length, longer = slowedBy(scene);
    const label = spoken === n ? tr('Spoken') : speaking ? tr('Speaking') : translated < n ? tr('Not translated') : spoken ? tr('Partly spoken') : tr('Not spoken');
    return { label, detail: `${spoken} ${tr('of')} ${n} ${tr('sentences spoken')}${translated < n ? ` · ${n - translated} ${tr('not translated')}` : ''}${longer ? ` · ${longer}` : ''}`,
      tone: spoken === n ? 'ready' : speaking ? 'rendering' : spoken ? 'warning' : 'muted' };
  });
}

/** "plays 2.4 s longer, the picture 1.15× slower": what a dub does to a scene's picture, or nothing when it fits. */
export function slowedBy(scene: DubScene) {
  const more = scene.duration - scene.board;
  return more > 0.05 ? `${tr('plays')} ${more.toFixed(1)} s ${tr('longer, the picture')} ${(scene.duration / scene.board).toFixed(2)}× ${tr('slower')}` : '';
}
