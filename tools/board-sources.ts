// A storyboard's source material: the pictures of the presentation it was planned from. They are the board's own
// data, in storyboards/sources/<board>/, removed with it. A deck is attached before its board exists, so its
// pictures wait in storyboards/sources/_drafts/<deck>/ (named by the deck's content, so attaching it again reuses
// them) and are copied to the board when its plan is saved. A draft nobody planned from is cleared after a week.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BOARD_NAME, type PresentationAttachment } from '../src/storyboard/types.ts';
import { DATA_ROOT } from './paths.ts';
import { STORYBOARDS_DIR } from './storyboard-store.ts';
import { fail } from './http.ts';

export const SOURCES_DIR = path.join(STORYBOARDS_DIR, 'sources');
const DRAFTS = '_drafts';
const DRAFT_DAYS = 7;
/** A source picture as a board or a draft names it, relative to the project's data. */
const SOURCE = /^storyboards\/sources\/(?:_drafts\/[a-f0-9]{16}|[a-z0-9][a-z0-9_-]{0,47})\/[a-z0-9-]+\.(?:png|jpg|gif|webp)$/;

const rel = (file: string) => path.relative(DATA_ROOT, file).split(path.sep).join('/');
const fileOf = (src: string) => {
  if (!SOURCE.test(src)) throw fail(400, `Not a storyboard source picture: "${src}".`);
  return path.join(DATA_ROOT, src);
};

/** The folder of a board's source pictures. */
export function boardSourcesDir(board: string) {
  if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
  return path.join(SOURCES_DIR, board);
}

/** Drafts nobody has touched for a week go, whenever a deck is attached. */
async function clearOldDrafts() {
  const dir = path.join(SOURCES_DIR, DRAFTS), now = Date.now();
  for (const d of await readdir(dir).catch(() => [] as string[])) {
    const at = await stat(path.join(dir, d)).then(s => s.mtimeMs, () => now);
    if (now - at > DRAFT_DAYS * 86_400_000) await rm(path.join(dir, d), { recursive: true, force: true });
  }
}

/**
 * Somewhere to keep an attached deck's pictures until its board exists: what parsePptx hands each picture to.
 * The same picture on several slides is kept once.
 */
export async function draftSources(deck: Uint8Array): Promise<(bytes: Uint8Array, ext: string) => Promise<string>> {
  await clearOldDrafts().catch(() => undefined);
  const dir = path.join(SOURCES_DIR, DRAFTS, createHash('sha1').update(deck).digest('hex').slice(0, 16));
  await mkdir(dir, { recursive: true });
  const kept = new Map<string, string>();
  return async (bytes, ext) => {
    const hash = createHash('sha1').update(bytes).digest('hex');
    if (!kept.has(hash)) {
      const stem = `picture-${String(kept.size + 1).padStart(2, '0')}`, file = path.join(dir, `${stem}.${ext === 'jpeg' ? 'jpg' : ext}`);
      // Attached before, the page has scaled it already: that one is kept.
      const scaled = path.join(dir, `${stem}.jpg`);
      if (existsSync(scaled)) kept.set(hash, rel(scaled));
      else { await writeFile(file, bytes); kept.set(hash, rel(file)); }
    }
    return kept.get(hash)!;
  };
}

/** A draft picture replaced by the page's scaled JPEG of it; the larger original goes. */
export async function scaleDraftSource(src: string, jpeg: Uint8Array): Promise<string> {
  const from = fileOf(src);
  if (!src.startsWith(`storyboards/sources/${DRAFTS}/`)) throw fail(400, 'Only a picture of a deck not yet planned from is scaled.');
  if (!existsSync(from)) throw fail(404, `No picture "${src}".`);
  if (!(jpeg[0] === 0xff && jpeg[1] === 0xd8)) throw fail(400, 'Send the scaled picture as a JPEG.');
  const to = from.replace(/\.[a-z]+$/, '.jpg');
  await writeFile(to, jpeg);
  if (to !== from) await rm(from, { force: true });
  return rel(to);
}

/** The presentation as board `board` keeps it: its pictures copied into the board's own folder, and named there. */
export async function adoptSources(p: PresentationAttachment, board: string): Promise<PresentationAttachment> {
  const dir = boardSourcesDir(board), moved = new Map<string, string>();
  const adopt = async (src: string) => {
    if (!moved.has(src)) {
      let to = src;
      try {
        const from = fileOf(src);
        if (path.dirname(from) !== dir && existsSync(from)) {
          await mkdir(dir, { recursive: true });
          await copyFile(from, path.join(dir, path.basename(from)));
          to = rel(path.join(dir, path.basename(from)));
        }
      } catch { /* a picture kept elsewhere stays where it is */ }
      moved.set(src, to);
    }
    return moved.get(src)!;
  };
  const slides = [];
  for (const s of p.slides) slides.push(s.pictures?.length ? { ...s, pictures: await Promise.all(s.pictures.map(adopt)) } : s);
  return { ...p, slides };
}

/** A source picture's bytes, or null when it is gone. */
export async function readSource(src: string): Promise<Buffer | null> {
  try { return await readFile(fileOf(src)); } catch { return null; }
}

/**
 * The presentation kept whole beside board `board` (source.json in its sources folder), and the copy the board keeps:
 * each slide's number, title and pictures, without its text (MG-20: a board carried its deck's whole transcription).
 */
export async function keepSource(p: PresentationAttachment, board: string): Promise<PresentationAttachment> {
  const dir = boardSourcesDir(board), file = path.join(dir, 'source.json'), tmp = `${file}.${process.pid}.tmp`;
  await mkdir(dir, { recursive: true });
  await writeFile(tmp, `${JSON.stringify(p, null, 1)}\n`);
  await rename(tmp, file);
  return {
    ...(p.kind && { kind: p.kind }), filename: p.filename, slideCount: p.slideCount, summaryText: '', stored: rel(file),
    slides: p.slides.map(s => ({ number: s.number, title: s.title, bullets: [], text: '', ...(s.pictures && { pictures: s.pictures }), ...(s.pictureAlts && { pictureAlts: s.pictureAlts }) })),
  };
}

/** A presentation as a job reads it: whole, loaded from beside its board when the board keeps only its outline. */
export async function fullSource(p: PresentationAttachment | undefined): Promise<PresentationAttachment | undefined> {
  if (!p?.stored) return p;
  try { return JSON.parse(await readFile(fileOf(p.stored), 'utf8')) as PresentationAttachment; } catch { return p; }
}

