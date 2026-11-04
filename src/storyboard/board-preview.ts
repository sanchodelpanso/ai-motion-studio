// The picture a storyboard shows in the list of storyboards: its newest video thumbnail, else a scene of the take the
// motion graph plays (its hero scene if it has one), else a scene drawn in the look the video is produced in, else a
// scene of its 2D sketch. A board still only planned, or only drafted as a graph, has none. The server finds it and
// says only a short key in the list; the page asks for the drawing when the card shows and keeps what it drew.
import type { PlayedScene } from '../mg/playback.ts';
import { THUMBNAIL_SECONDS } from './thumbnail.ts';
import { durationOf, type StoryboardDoc } from './types.ts';

/** A still drawn on the animatic kit: the style, a scene's draw(c, s, d), and the moment to draw. */
export interface CanvasPreview { style: string; code: string; s: number; d: number }
/** Or one frame of a take the motion graph plays, with the board's assets for its pictures. */
export type BoardPreview = CanvasPreview | { motion: PlayedScene; assets: StoryboardDoc['assets']; s: number; d: number };

// Close to a scene's end: by then what it builds is on screen.
const atEnd = (doc: StoryboardDoc, id: string) => { const scene = doc.scenes.find(s => s.id === id)!, d = durationOf(scene); return { s: d * 0.85, d }; };
const pickIn = (doc: StoryboardDoc, drawn: (id: string) => boolean) => (doc.scenes.find(s => s.hero && drawn(s.id)) ?? doc.scenes.find(s => drawn(s.id)))?.id;

/** The video's thumbnail, when one is made: it comes before any scene. */
export function thumbnailPreview(doc: StoryboardDoc): CanvasPreview | null {
  const thumb = doc.thumbnails?.find(t => t.style.trim() && t.code.trim());
  return thumb ? { style: thumb.style, code: thumb.code, s: THUMBNAIL_SECONDS, d: THUMBNAIL_SECONDS } : null;
}

/** The scene whose played take the card shows (play: the motion graph's scene → take), and when; null when none plays. */
export function motionPreviewAt(doc: StoryboardDoc, play: Record<string, string> | undefined): { scene: string; key: string; s: number; d: number } | null {
  const id = play && pickIn(doc, s => !!play[s]);
  return id ? { scene: id, key: play![id], ...atEnd(doc, id) } : null;
}

export function previewOf(doc: StoryboardDoc): CanvasPreview | null {
  const thumb = thumbnailPreview(doc);
  if (thumb) return thumb;
  const at = (id: string) => atEnd(doc, id), pick = (drawn: (id: string) => boolean) => pickIn(doc, drawn);
  const looks = [...(doc.looks2d ?? [])].sort((a, b) => Number(b.id === doc.look2d) - Number(a.id === doc.look2d));
  for (const look of looks) {
    // A look drawn as scene graphs has no canvas code to run here.
    if (look.graph || !look.style.trim()) continue;
    const id = pick(s => !!look.scenes[s]?.code.trim());
    if (id) return { style: look.style, code: look.scenes[id].code, ...at(id) };
  }
  const a = doc.animatic;
  if (a?.style.trim() && !a.graph) {
    const id = pick(s => !!a.scenes[s]?.trim());
    if (id) return { style: a.style, code: a.scenes[id], ...at(id) };
  }
  return null;
}

/** A short key that changes when the preview does, so a drawing kept on this computer is drawn again only then. */
export function previewKey(p: CanvasPreview): string {
  return hashKey(`${p.s}|${p.d}|${p.style}|${p.code}`);
}
export function hashKey(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return `${(h >>> 0).toString(36)}${text.length.toString(36)}`;
}
