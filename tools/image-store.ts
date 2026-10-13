// Pictures a scene can show, as the MCP tools describe them: where they are and how large, so an agent can
// size an image plane or a mosaic to the picture's own proportions.
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { IMAGE_SRC, type SceneDoc } from '../src/engine/index.ts';
import { SCENES_DIR } from './scene-store.ts';

/** Where pictures live inside scenes/: uploaded references, placed images, and the pictures meshes were built from (and assets/<board>/, listed below). */
const FOLDERS = ['refs', 'images', 'models'];

export interface ImageFile { src: string; width: number; height: number; bytes: number }

/** Width and height from a PNG, JPEG or WebP header, without decoding the picture. */
export function imageSize(b: Buffer): { width: number; height: number } | null {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      // Start-of-frame markers carry the size; DHT, JPG and DAC share the range but do not.
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      i += 2 + b.readUInt16BE(i + 2);
    }
    return null;
  }
  if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = b.toString('ascii', 12, 16);
    if (chunk === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (chunk === 'VP8L') { const bits = b.readUInt32LE(21); return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }; }
    if (chunk === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  }
  return null;
}

export async function listImages(): Promise<ImageFile[]> {
  const out: ImageFile[] = [];
  // A storyboard's assets (logos, photos) are in a folder of their own: assets/<board>/.
  const boards = (await readdir(path.join(SCENES_DIR, 'assets'), { withFileTypes: true }).catch(() => [])).filter(d => d.isDirectory()).map(d => `assets/${d.name}`);
  for (const folder of [...FOLDERS, ...boards.sort()]) {
    const files = await readdir(path.join(SCENES_DIR, folder)).catch(() => [] as string[]);
    for (const file of files.sort()) {
      const src = `${folder}/${file}`;
      if (!IMAGE_SRC.test(src)) continue;
      const full = path.join(SCENES_DIR, src);
      const [bytes, head] = await Promise.all([stat(full).then(s => s.size), readFile(full).then(b => b.subarray(0, 256 * 1024))]);
      const size = imageSize(head);
      if (size) out.push({ src, ...size, bytes });
    }
  }
  return out;
}

/** The pictures a scene names (images, mosaics, part textures) that are not in scenes/. */
export async function missingImages(doc: SceneDoc): Promise<string[]> {
  const named = new Set<string>();
  for (const o of Array.isArray(doc.objects) ? doc.objects : []) {
    for (const key of ['src', 'texture']) {
      const v = (o as Record<string, unknown>)[key];
      if (typeof v === 'string' && IMAGE_SRC.test(v)) named.add(v);
    }
  }
  const missing: string[] = [];
  for (const src of named) if (!(await stat(path.join(SCENES_DIR, src)).then(() => true, () => false))) missing.push(src);
  return missing;
}
