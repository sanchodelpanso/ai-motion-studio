// Key-frame sheets for a visual review by another model (src/storyboard/frame-sheets.ts draws them in the page): a
// folder per export in renders/frame-sheets/, one JPEG per scene and narration.txt, stored, listed, served, shown in
// the Finder and deleted here.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Cue } from '../src/voice/subtitles.ts';
import { fail } from './http.ts';
import { RENDERS_DIR } from './paths.ts';
import { readStoryboard } from './storyboard-store.ts';
import { voicedCues } from './video-export.ts';

export const SHEETS_DIR = path.join(RENDERS_DIR, 'frame-sheets');
export const SHEET_FOLDER = /^[a-z0-9][a-z0-9_.-]{0,150}$/;
export const SHEET_FILE = /^[a-z0-9][a-z0-9_.-]{0,100}\.(jpg|txt)$/;
/** What an export is, beside its files (a dot file, so it is not listed with them). */
const META = '.export.json';
/** A sheet is at most 2048 px each way: far under this as a JPEG. */
const MAX_FILE = 30_000_000;

export interface SheetsFile { name: string; url: string; bytes: number }
export interface SheetsExport { name: string; board: string; created: number; files: SheetsFile[] }

const folderOf = (name: string) => {
  if (!SHEET_FOLDER.test(name)) throw fail(400, 'Not a frame sheets export.');
  return path.join(SHEETS_DIR, name);
};
const stampOf = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${[d.getHours(), d.getMinutes(), d.getSeconds()].map(v => String(v).padStart(2, '0')).join('')}`;

/** A new export's folder, and the narration as the voice-over says it (null when it is not current). */
export async function startSheets(board: string, label: string, dub?: string): Promise<{ folder: string; cues: Cue[] | null }> {
  const doc = await readStoryboard(board);
  if (dub !== undefined && !doc.dubs?.some(d => d.id === dub)) throw fail(404, `No dub "${dub}" on this storyboard.`);
  const base = label.toLowerCase().replace(/[^a-z0-9_.-]+/g, '-').replace(/^[^a-z0-9]+/, '').slice(0, 120) || board;
  const folder = `${base}-${stampOf(new Date())}`;
  await mkdir(folderOf(folder), { recursive: true });
  await writeFile(path.join(folderOf(folder), META), JSON.stringify({ board, label, created: Date.now(), ...(dub && { dub }) }));
  return { folder, cues: await voicedCues(board, dub) };
}

/** One of an export's files, written whole. */
export async function saveSheetFile(folder: string, file: string, bytes: Buffer): Promise<SheetsFile> {
  const dir = folderOf(folder);
  if (!SHEET_FILE.test(file)) throw fail(400, 'A sheet is a .jpg, the narration a .txt.');
  if (!existsSync(path.join(dir, META))) throw fail(404, 'That export is not running: start it again.');
  if (bytes.length > MAX_FILE) throw fail(413, 'That file is too large for a sheet.');
  await writeFile(path.join(dir, file), bytes);
  return { name: file, url: sheetUrl(folder, file), bytes: bytes.length };
}

export const sheetUrl = (folder: string, file: string) => `/api/video/sheets/${encodeURIComponent(folder)}/${encodeURIComponent(file)}`;
export const sheetPath = (folder: string, file: string) => {
  if (!SHEET_FILE.test(file)) throw fail(400, 'Not a sheet.');
  return path.join(folderOf(folder), file);
};

/** A storyboard's exports, newest first: the sheets in scene order, then the narration. */
export async function listSheets(board: string): Promise<SheetsExport[]> {
  const names = await readdir(SHEETS_DIR).catch(() => [] as string[]);
  const all = await Promise.all(names.filter(n => SHEET_FOLDER.test(n)).map(async name => {
    const meta = await readFile(path.join(SHEETS_DIR, name, META), 'utf8').then(t => JSON.parse(t) as { board: string; created: number }).catch(() => null);
    if (meta?.board !== board) return null;
    const files = (await readdir(path.join(SHEETS_DIR, name))).filter(f => SHEET_FILE.test(f)).sort((a, b) => Number(a.endsWith('.txt')) - Number(b.endsWith('.txt')) || a.localeCompare(b));
    return { name, board, created: meta.created, files: await Promise.all(files.map(async f => ({ name: f, url: sheetUrl(name, f), bytes: (await stat(path.join(SHEETS_DIR, name, f))).size }))) };
  }));
  return all.filter(x => !!x).sort((a, b) => b.created - a.created);
}

export async function removeSheets(folder: string): Promise<void> {
  await rm(folderOf(folder), { recursive: true, force: true });
}

/** Open an export's folder in the Finder (Explorer on Windows), to drag its files into another app. */
export function revealSheets(folder: string): void {
  const dir = folderOf(folder);
  if (!existsSync(dir)) throw fail(404, 'That export is gone.');
  const [cmd, args] = process.platform === 'darwin' ? ['open', [dir]] : process.platform === 'win32' ? ['explorer', [dir]] : ['xdg-open', [dir]];
  spawn(cmd, args, { detached: true, stdio: 'ignore' }).on('error', () => undefined).unref();
}
