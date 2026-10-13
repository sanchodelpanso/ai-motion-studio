// A video thumbnail drawn from a prompt in one of the video's 2D looks: a still frame on the look's style, written
// by the same model and kit as the scenes (src/storyboard/animatic.ts), so it reads as part of the video.
import { animaticSource, type AnimaticScene } from './animatic.ts';
import { assetSection } from './assets.ts';
import type { Look2D, StoryboardDoc } from './types.ts';

export const MAX_THUMBNAIL_PROMPT = 2000;
export const MAX_THUMBNAIL_COUNT = 4;
/** The length a thumbnail's draw is checked and drawn at: it is drawn at its end, s = d. */
export const THUMBNAIL_SECONDS = 1;

export interface ThumbnailRequest { look: string; prompt: string; count: number; engine: import('../agents/engines.ts').EngineId; model: string; effort?: string }
export interface ThumbnailJob { id: string; board: string; look: string; prompt: string; count: number; done: number; failed: string[]; started: number }
export interface ThumbnailDone { id: string; board: string; ok: boolean; error?: string; drawn: number; finished: number; seconds: number; cost?: number }
export interface ThumbnailStatus { job: ThumbnailJob | null; last: ThumbnailDone | null }

/** The looks a thumbnail can be drawn in: those with a style written. */
export const thumbnailLooks = (doc: StoryboardDoc): Look2D[] => (doc.looks2d ?? []).filter(l => l.style.trim());

export function thumbnailPrompt({ doc, look, prompt, variant, of }: { doc: StoryboardDoc; look: Look2D; prompt: string; variant: number; of: number }): string {
  return [
    `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    doc.lede ?? '',
    `## The look: ${look.name}\n${look.notes.trim() || 'Its style below is the look.'}`,
    `## Its style (defined before your code: P, LOOK, background, overlay and its helpers)\n\`\`\`js\n${look.style}\n\`\`\``,
    doc.legend.length ? `## Colour language\n${doc.legend.map(l => `- ${l.color} ${l.label}`).join('\n')}` : '',
    assetSection(doc),
    `## Draw the video's thumbnail
Not a scene: one still frame, the picture a viewer sees before clicking, in this look. What the creator wants:
${prompt.trim()}

- It must read at a glance when shrunk to 320 × 180: one focal subject, big shapes, strong contrast, at most a few large words (only words the creator asked for, in their exact letter case).
- Draw it entirely in the look: its palette P, its helpers, LOOK, its line and texture. The background and overlay are drawn for you.
- It is a still: draw(c, s, d) draws the same finished picture for every s. No entrances, no pop or seg timing, nothing that depends on s.
${of > 1 ? `- This is version ${variant + 1} of ${of} drawn from the same prompt: take a composition of your own (framing, focal point, layout) so the versions differ.\n` : ''}
Reply with one \`\`\`js block that defines function draw(c, s, d), nothing else.`,
  ].filter(Boolean).join('\n\n');
}

const compiled = new Map<string, AnimaticScene | null>();

/** A thumbnail compiled on its style, or null when it does not compile. */
export function compileThumbnail(style: string, code: string): AnimaticScene | null {
  const { source } = animaticSource(style, code, 'cut');
  if (!compiled.has(source)) {
    let made: AnimaticScene | null = null;
    // Code a model wrote for this storyboard, checked in a sandbox before it was saved.
    try { made = new Function(source)() as AnimaticScene; } catch (e) { console.warn('[thumbnail] does not compile', e); }
    if (compiled.size > 100) compiled.delete(compiled.keys().next().value!);
    compiled.set(source, made);
  }
  return compiled.get(source)!;
}

/** Draw a thumbnail onto a 1600 × 900 canvas; false when it fails. */
export function drawThumbnail(canvas: HTMLCanvasElement, style: string, code: string): boolean {
  const scene = compileThumbnail(style, code), c = canvas.getContext('2d');
  if (!scene || !c) return false;
  canvas.width = 1600; canvas.height = 900;
  try { scene.frame(c, THUMBNAIL_SECONDS, THUMBNAIL_SECONDS); return true; } catch (e) { console.warn('[thumbnail] does not draw', e); return false; }
}
