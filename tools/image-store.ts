// Pictures under scenes/ that runs read: a style reference (refs/<file>, uploaded through /api/assets/reference) as
// bytes an agent can be shown, and a picture's size from its header.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { imageType } from './mesh-store.ts';
import { SCENES_DIR } from './scene-store.ts';

export const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

/** A style reference from scenes/refs/, or null when it is gone or not a picture an agent can read. */
export async function readRef(src: string) {
  const bytes = await readFile(path.join(SCENES_DIR, src)).catch(() => null);
  const type = bytes && imageType(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
  return bytes && type ? { src, bytes, ext: EXT[type] } : null;
}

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
