// The moments a scene's stills are drawn at: the chat's set_stills draws its code at them when no times are given.
import { beatsOf, durationOf, type StoryScene } from './types.ts';

/** Frames drawn for one scene at most: its first beats, the rest hold the last. */
const MAX_FRAMES = 4;

/** The moments a scene is drawn at: its beats (at most MAX_FRAMES), or one frame where its card shows. */
export function stillMoments(scene: StoryScene): { t: number; what: string }[] {
  const d = durationOf(scene), beats = beatsOf(scene).filter(([t]) => t < d);
  if (!beats.length) return [{ t: Math.min(d * scene.thumb, d - 0.05), what: scene.visuals.join(' ') || scene.title }];
  const picked = beats.length <= MAX_FRAMES ? beats : Array.from({ length: MAX_FRAMES }, (_, k) => beats[Math.round(k * (beats.length - 1) / (MAX_FRAMES - 1))]);
  return picked.map(([t, what]) => ({ t: Math.max(0, t), what }));
}
