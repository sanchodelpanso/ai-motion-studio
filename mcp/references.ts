// The pictures a job hands an MCP server: a folder of images, with an optional references.json that gives
// each one a caption saying what it is for (a blocking frame, a style reference…) and, for a whole-video
// sequence, the shot it belongs to.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

export type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };

export const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };

export interface ReferenceEntry { file: string; caption: string; shot?: number }

/** What references.json lists in `dir`, or nothing. */
export const referenceEntries = (dir: string) => readFile(path.join(dir, 'references.json'), 'utf8').then(t => JSON.parse(t) as ReferenceEntry[], () => [] as ReferenceEntry[]);

/** The pictures in `dir`, in order, each after the caption references.json gives it (if any); only those `keep` keeps. */
export async function referencePictures(dir: string, keep: (entry: ReferenceEntry) => boolean = () => true): Promise<Content[]> {
  const listed = await readFile(path.join(dir, 'references.json'), 'utf8').then(t => JSON.parse(t) as ReferenceEntry[], () => null);
  const files = listed ?? (await readdir(dir).catch(() => [] as string[])).filter(f => /\.(png|jpe?g|webp)$/i.test(f)).sort().map(file => ({ file, caption: '' }));
  const content: Content[] = [];
  for (const { file, caption } of files.filter(keep)) {
    if (path.basename(file) !== file || !MIME[file.split('.').pop()!.toLowerCase()]) continue;
    const data = await readFile(path.join(dir, file)).catch(() => null);
    if (!data) continue;
    if (caption) content.push({ type: 'text', text: caption });
    content.push({ type: 'image', data: data.toString('base64'), mimeType: MIME[file.split('.').pop()!.toLowerCase()] });
  }
  return content;
}
