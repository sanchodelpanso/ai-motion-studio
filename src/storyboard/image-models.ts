import { beatsOf, durationOf, type StoryScene } from './types.ts';
// `refs`: whether the look's pictures are passed for style. Not to FLUX.2 klein: its edit pipeline copies a
// reference's content (a style frame's chart, its map) into the still instead of only its style.
// The image models a sketch can be drawn as stills with, by how each is reached: 'local' (mflux on MLX,
// tools/stills/worker.py), free and on this Mac; 'agy' (tools/agy-image.ts), Gemini's image model through the
// Antigravity CLI on its Google sign-in; 'gemini' (tools/gemini-image.ts), the Gemini API with a key, paid per picture.
export const IMAGE_MODELS = [
  { id: 'agy-nano-banana', label: 'Antigravity · Nano Banana', note: 'Gemini\'s image model on your Antigravity sign-in, no key; ~1 min a frame', refs: true, via: 'agy' },
  { id: 'gemini-nano-banana-2.1', label: 'Gemini · Nano Banana 2.1', note: 'Cloud, paid per picture: strong lettering and following the brief', refs: true, via: 'gemini' },
  { id: 'gemini-3-pro-image', label: 'Gemini · Nano Banana Pro', note: 'Cloud, the best and dearest: complex scenes, exact text', refs: true, via: 'gemini' },
  { id: 'flux2-klein-4b', label: 'FLUX.2 klein 4B', note: 'Fastest (~25 s a frame); style from the look\'s words only; lettering often garbled', refs: false, via: 'local' },
  { id: 'flux2-klein-9b', label: 'FLUX.2 klein 9B', note: 'Sharper, about twice as slow; style from words only; accept its licence on Hugging Face first (non-commercial)', refs: false, via: 'local' },
  { id: 'qwen-image-2.1-turbo', label: 'Qwen-Image 2.1 Turbo', note: 'Best lettering of the local ones; ~50 s a frame', refs: true, via: 'local' },
  { id: 'z-image-turbo', label: 'Z-Image Turbo', note: 'Fast drafts from words alone, no reference pictures', refs: false, via: 'local' },
] as const;
export type ImageModelId = typeof IMAGE_MODELS[number]['id'];
export const DEFAULT_IMAGE_MODEL: ImageModelId = 'flux2-klein-4b';

/** Frames drawn for one scene at most: its first beats, the rest hold the last. */
const MAX_FRAMES = 4;

/**
 * The moments a scene is drawn at: its beats (at most MAX_FRAMES), or one frame where its card shows. `guide` is
 * when the plan's own frame for it is taken: once the beat has played out, just before the next one starts.
 */
export function stillMoments(scene: StoryScene): { t: number; what: string; guide: number }[] {
  const d = durationOf(scene), beats = beatsOf(scene).filter(([t]) => t < d);
  if (!beats.length) return [{ t: 0, what: scene.visuals.join(' ') || scene.title, guide: Math.min(d * scene.thumb, d - 0.05) }];
  const picked = beats.length <= MAX_FRAMES ? beats : Array.from({ length: MAX_FRAMES }, (_, k) => beats[Math.round(k * (beats.length - 1) / (MAX_FRAMES - 1))]);
  return picked.map(([t, what], k) => {
    const next = picked[k + 1]?.[0] ?? d;
    return { t: Math.max(0, t), what, guide: Math.max(t, Math.min(next - 0.2, t + 3, d - 0.05)) };
  });
}
