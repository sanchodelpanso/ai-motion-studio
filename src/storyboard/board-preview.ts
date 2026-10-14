// The picture a storyboard shows in the list of storyboards: its newest video thumbnail, else a scene drawn in the
// look the video is produced in (its hero scene if it has one), else a scene of its 2D sketch. The server finds it
// and says only a short key in the list; the page asks for the drawing when the card shows and keeps what it drew.
import { THUMBNAIL_SECONDS } from './thumbnail.ts';
import { durationOf, type StoryboardDoc } from './types.ts';

/** A still drawn on the animatic kit: the style, a scene's draw(c, s, d), and the moment to draw. */
export interface BoardPreview { style: string; code: string; s: number; d: number }

export function previewOf(doc: StoryboardDoc): BoardPreview | null {
  const thumb = doc.thumbnails?.find(t => t.style.trim() && t.code.trim());
  if (thumb) return { style: thumb.style, code: thumb.code, s: THUMBNAIL_SECONDS, d: THUMBNAIL_SECONDS };
  // Close to a scene's end: by then what it builds is on screen.
  const at = (id: string) => { const scene = doc.scenes.find(s => s.id === id)!, d = durationOf(scene); return { s: d * 0.85, d }; };
  const pick = (drawn: (id: string) => boolean) => (doc.scenes.find(s => s.hero && drawn(s.id)) ?? doc.scenes.find(s => drawn(s.id)))?.id;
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
export function previewKey(p: BoardPreview): string {
  const text = `${p.s}|${p.d}|${p.style}|${p.code}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return `${(h >>> 0).toString(36)}${text.length.toString(36)}`;
}
