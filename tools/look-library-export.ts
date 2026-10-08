// The look library's 2D showcases exported as a page to share: every look's current version, each drawn
// application as a short looping animated WebP: it plays on its own in any browser, where a video might wait for
// a tap, and is far smaller than a GIF, in full colour. The looks page draws and encodes the frames
// (WebCodecs, as a storyboard video is) and sends each clip here; ffmpeg turns it into the image, and the export
// ends with an index.html beside the clips that filters them by family, palette variation, perspective, domain
// and look.
// A folder in renders/looks-export/<stamp>/ that works from any static host. 3D builds are not part of it.
// An export of one look is one version's applications only, on a page with no words: the clips in a grid on the
// look's own paper.
import { spawn } from 'node:child_process';
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { currentVersion, type LibraryLook } from '../src/looks/library.ts';
import { paletteGroups, PALETTE_GROUPS } from '../src/looks/palette-groups.ts';
import { DOMAINS } from '../src/looks/propose.ts';
import { TOPICS } from '../src/looks/topics.ts';
import { ffmpegMissing } from './video-export.ts';
import { readLibraryLook, listLibraryLooks } from './look-library-store.ts';
import { RENDERS_DIR } from './scene-store.ts';

export const EXPORT_DIR = path.join(RENDERS_DIR, 'looks-export');
const FFMPEG = () => process.env.FFMPEG_PATH || 'ffmpeg';
const EXPORT_ID = /^\d{8}-\d{6}$/;
/** A clip is "<look>--<application>". */
const CLIP = /^[a-z0-9][a-z0-9-]{0,47}--[a-z0-9][a-z0-9-]{0,63}$/;
/** One application's frames: a few seconds at most, so far less than this. */
const MAX_CLIP_BYTES = 200 * 1024 ** 2;
/** WebP quality: enough for flat colour, line and grain to read, small enough to share a library of them. */
const QUALITY = 60;
/**
 * libwebp's effort: 4 is its default; 6 is some 35 times slower (45 s for 3 s of a grainy look) for files no
 * smaller, since grain that boils every frame leaves little to find.
 */
const EFFORT = 4;
/** Clips converted at once: each ffmpeg is one core, and the page draws the next clips meanwhile. */
const AT_ONCE = Math.max(2, Math.floor(os.availableParallelism() / 2));

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const stamp = () => new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');

export interface ExportStart { width: number; height: number; fps: number; look?: string; version?: string }
interface Session extends ExportStart {
  id: string;
  dir: string;
  /** Clips being converted, and the first conversion that failed. */
  running: Set<Promise<void>>;
  failed?: Error;
}
let session: Session | null = null;

export async function startExport(r: ExportStart): Promise<{ id: string; dir: string }> {
  if (![r.width, r.height].every(v => Number.isInteger(v) && v >= 64 && v <= 1920 && v % 2 === 0)) throw fail(400, 'Width and height must be even numbers of pixels, 64 to 1920.');
  if (!Number.isInteger(r.fps) || r.fps < 8 || r.fps > 30) throw fail(400, 'Frames per second must be 8 to 30.');
  const missing = await ffmpegMissing();
  if (missing) throw fail(503, missing);
  const one = r.look ? versionOf(await readLibraryLook(r.look).catch(() => { throw fail(404, 'No such look.'); }), r.version) : null;
  const id = stamp(), dir = path.join(EXPORT_DIR, id);
  await mkdir(path.join(dir, 'clips'), { recursive: true });
  session = { width: r.width, height: r.height, fps: r.fps, id, dir, running: new Set(), ...(one && { look: one.look.id, version: one.v.id }) };
  return { id, dir: path.relative(process.cwd(), dir) };
}

const current = (id: string) => {
  if (!session || session.id !== id) throw fail(404, 'That export is not running any more: the dev server restarted, or another one started.');
  return session;
};

/**
 * One application's H.264 stream (Annex B) in, a looping animated WebP out. The reply comes once the frames are
 * on disk; the conversion runs alongside the others (finishExport waits for them all).
 */
export async function addClip(id: string, name: string, req: IncomingMessage) {
  const s = current(id);
  if (!CLIP.test(name)) throw fail(400, 'A clip is named <look>--<application>.');
  if (s.look && !name.startsWith(`${s.look}--`)) throw fail(400, 'This export is of another look.');
  const raw = path.join(s.dir, 'clips', `${name}.h264`), out = path.join(s.dir, 'clips', `${name}.webp`);
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    bytes += chunk.length;
    if (bytes > MAX_CLIP_BYTES) throw fail(413, 'The clip is too large.');
    chunks.push(chunk);
  }
  if (!bytes) throw fail(400, 'No frames arrived.');
  if (s.failed) throw s.failed;
  // Room for this one: wait while as many are converting as there are cores for them.
  while (s.running.size >= AT_ONCE) await Promise.race(s.running);
  await writeFile(raw, Buffer.concat(chunks));
  const job: Promise<void> = ffmpeg(['-y', '-hide_banner', '-loglevel', 'error', '-r', String(s.fps), '-f', 'h264', '-i', raw,
    '-c:v', 'libwebp_anim', '-lossless', '0', '-q:v', String(QUALITY), '-compression_level', String(EFFORT), '-loop', '0', '-an', out])
    .catch(e => { s.failed ??= new Error(`${name}: ${(e as Error).message}`); })
    .finally(() => { s.running.delete(job); return rm(raw, { force: true }); });
  s.running.add(job);
  return { bytes };
}

export interface ExportedClip { look: string; app: string; title: string; perspective: string; domain: string; group: 'video' | 'subject' | 'other'; brief: string; d: number; file: string }
export interface ExportedLook { id: string; name: string; version: string; family: string; medium: string; notes: string; palette: string[]; group: string; parent?: string }
/** A palette group as the page lists it: its name and a strip of its colours. */
export interface ExportedPaletteGroup { label: string; swatch: string[] }

const FAMILY: Record<string, string> = { realistic: 'Realistic', toon: 'Toon', print: 'Print', flat: 'Flat' };

/** The page, from the looks as they are and the clips that made it. */
export async function finishExport(id: string): Promise<{ dir: string; url: string; clips: number; bytes: number }> {
  const s = current(id);
  await Promise.all(s.running);
  if (s.failed) throw s.failed;
  const done = s.look ? await writeGrid(id, s.look, s.version) : await writeIndex(id);
  session = null;
  return done;
}

/**
 * Write an export's index.html from the looks as they are and the clips it has: at the end of an export, or
 * again later to bring an export's page up to date without drawing its clips again.
 */
export async function writeIndex(id: string): Promise<{ dir: string; url: string; clips: number; bytes: number }> {
  if (!EXPORT_ID.test(id)) throw fail(400, 'No such export.');
  const dir = path.join(EXPORT_DIR, id);
  const files = new Set(await readdir(path.join(dir, 'clips')));
  const looks: ExportedLook[] = [], clips: ExportedClip[] = [];
  const all = await Promise.all((await listLibraryLooks()).map(l => readLibraryLook(l.id)));
  const names = new Map(all.map(l => [l.name, l.id]));
  const grouped = paletteGroups(all.map(l => ({ id: l.id, palette: currentVersion(l).spec?.palette })));
  for (const l of all.sort((a, b) => a.name.localeCompare(b.name))) {
    const v = currentVersion(l);
    const mine = v.applications.filter(a => files.has(`${l.id}--${a.id}.webp`));
    if (!mine.length) continue;
    looks.push({
      id: l.id, name: l.name, version: v.id, family: FAMILY[v.spec?.family ?? 'realistic'] ?? 'Realistic', medium: v.spec?.medium ?? '', notes: v.notes,
      palette: v.spec?.palette ? [v.spec.palette.paper, ...v.spec.palette.inks.map(i => i.color)] : [], group: grouped.get(l.id)?.label ?? 'Other', ...parentOf(l, names),
    });
    for (const a of mine) {
      clips.push({
        look: l.id, app: a.id, title: a.title, perspective: a.perspective, domain: a.domain, brief: a.brief, d: a.d,
        group: TOPICS.includes(a.domain) ? 'video' : DOMAINS.includes(a.domain) ? 'subject' : 'other',
        file: `clips/${l.id}--${a.id}.webp`,
      });
    }
  }
  if (!clips.length) throw fail(400, 'No clips arrived.');
  // Each group shown by its first seed's colours, in the order the groups are listed (dark grounds first).
  const groups: ExportedPaletteGroup[] = PALETTE_GROUPS.flatMap(g => {
    const seed = looks.find(l => g.seeds.includes(l.id) && l.palette.length) ?? looks.find(l => l.group === g.label && l.palette.length);
    return looks.some(l => l.group === g.label) ? [{ label: g.label, swatch: seed ? seed.palette.slice(0, 5) : [] }] : [];
  });
  if (looks.some(l => l.group === 'Other')) groups.push({ label: 'Other', swatch: [] });
  const html = page(looks, clips, groups);
  await writeFile(path.join(dir, 'index.html'), html);
  await writeFile(path.join(dir, 'artifact.html'), forArtifact(html));
  let bytes = 0;
  for (const f of files) bytes += (await stat(path.join(dir, 'clips', f))).size;
  return { dir: path.relative(process.cwd(), dir), url: `/api/library/export/file/${id}/index.html`, clips: clips.length, bytes };
}

/** The version a one-look export is of: the one asked for, else the look's current. */
function versionOf(look: LibraryLook, version?: string) {
  const v = version ? look.versions.find(x => x.id === version) : currentVersion(look);
  if (!v) throw fail(404, `The look has no version ${version}.`);
  return { look, v };
}

/** One look's export: its version's clips in a grid, in the order the version lists them, and nothing else. */
async function writeGrid(id: string, lookId: string, version?: string): Promise<{ dir: string; url: string; clips: number; bytes: number }> {
  const dir = path.join(EXPORT_DIR, id);
  const files = new Set(await readdir(path.join(dir, 'clips')));
  const { look, v } = versionOf(await readLibraryLook(lookId), version);
  const clips = v.applications.map(a => `clips/${look.id}--${a.id}.webp`).filter(f => files.has(f.slice('clips/'.length)));
  if (!clips.length) throw fail(400, 'No clips arrived.');
  const html = grid(`${look.name} ${v.id}`, v.spec?.palette?.paper ?? '#111214', clips);
  await writeFile(path.join(dir, 'index.html'), html);
  await writeFile(path.join(dir, 'artifact.html'), forArtifact(html));
  let bytes = 0;
  for (const f of files) bytes += (await stat(path.join(dir, 'clips', f))).size;
  return { dir: path.relative(process.cwd(), dir), url: `/api/library/export/file/${id}/index.html`, clips: clips.length, bytes };
}

/**
 * The page as a claude.ai artifact takes it: the host wraps it in its own document (charset, viewport, body), so
 * only the title, styles and content go in, and the host's own head lines come out of the page.
 */
function forArtifact(html: string): string {
  return html
    .replace(/<!doctype html>\n<html lang="en">\n<head>\n/, '')
    .replace(/<meta charset="utf-8">\n<meta name="viewport"[^>]*>\n<link rel="icon"[^>]*>\n/, '')
    .replace(/<meta name="description"[^>]*>\n/, '')
    .replace('</head>\n<body>\n', '')
    .replace('</body>\n</html>\n', '');
}

/** A palette variation is named "<Parent> · <Palette>": it belongs to that parent when the parent is in the library. */
function parentOf(l: LibraryLook, names: Map<string, string>): { parent?: string } {
  const at = l.name.lastIndexOf(' · ');
  if (at < 0) return {};
  const parent = names.get(l.name.slice(0, at));
  return parent ? { parent } : {};
}

/** A file of an export, for the dev server to serve. */
export function exportFile(id: string, rel: string): { file: string; type: string } | null {
  if (!EXPORT_ID.test(id) || !/^(index\.html|clips\/[a-z0-9-]+\.webp)$/.test(rel)) return null;
  return { file: path.join(EXPORT_DIR, id, rel), type: rel.endsWith('.webp') ? 'image/webp' : 'text/html; charset=utf-8' };
}

function ffmpeg(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(FFMPEG(), args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    child.stderr.setEncoding('utf8').on('data', (d: string) => { err = (err + d).slice(-2000); });
    child.on('error', e => reject(e));
    child.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg failed (exit ${code}): ${err.trim().split('\n').slice(-3).join(' · ')}`)));
  });
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/** The clips edge to edge on the look's paper: the tab's title names it, the page itself has no words. */
function grid(title: string, paper: string, clips: string[]): string {
  const bg = /^#[0-9a-f]{3,8}$/i.test(paper) ? paper : '#111214';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="icon" href="data:,">
<title>${esc(title)}</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; background: ${bg}; }
main { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(360px, 100%), 1fr)); gap: 12px; padding: 12px; }
img { width: 100%; height: auto; aspect-ratio: 16 / 9; display: block; object-fit: cover; border-radius: 6px; }
@media (max-width: 540px) { main { gap: 8px; padding: 8px; } }
</style>
</head>
<body>
<main>
${clips.map(f => `<img src="${esc(f)}" alt="" width="16" height="9" decoding="async">`).join('\n')}
</main>
</body>
</html>
`;
}

function page(looks: ExportedLook[], clips: ExportedClip[], groups: ExportedPaletteGroup[]): string {
  const data = JSON.stringify({ looks, clips, groups, at: new Date().toISOString().slice(0, 10) }).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="icon" href="data:,">
<title>Look Library</title>
<meta name="description" content="${esc(`${looks.length} art directions, ${clips.length} short 2D animations`)}">
<style>
:root { --bg: #f6f5f2; --panel: #fff; --text: #17181a; --soft: #45484d; --muted: #767a81; --line: #e3e1dc; --chip: #eeece7; --hover: #e7e5df; --on: #17181a; --on-text: #fff; --accent: #2f6fed; --shadow: 0 10px 30px rgba(20, 20, 30, .14); }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { color-scheme: dark; --bg: #121315; --panel: #1b1c1f; --text: #ecedef; --soft: #c2c5cb; --muted: #8a8e96; --line: #2d2f34; --chip: #25272b; --hover: #2c2e33; --on: #ecedef; --on-text: #121315; --accent: #7aa5ff; --shadow: 0 10px 30px rgba(0, 0, 0, .5); } }
:root[data-theme="dark"] { color-scheme: dark; --bg: #121315; --panel: #1b1c1f; --text: #ecedef; --soft: #c2c5cb; --muted: #8a8e96; --line: #2d2f34; --chip: #25272b; --hover: #2c2e33; --on: #ecedef; --on-text: #121315; --accent: #7aa5ff; --shadow: 0 10px 30px rgba(0, 0, 0, .5); }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--bg); color: var(--text); font: 15px/1.45 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
button { font: inherit; color: inherit; }
.wrap { max-width: 1480px; margin: 0 auto; padding: 0 24px; }
header.top { padding-top: 28px; padding-bottom: 14px; }
h1 { margin: 0 0 4px; font-size: 28px; letter-spacing: -0.015em; }
.sub { color: var(--muted); margin: 0; }

/* The bar: search, a button per facet, the count and the view. */
.bar { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 20; background: color-mix(in srgb, var(--bg) 94%, transparent); backdrop-filter: saturate(1.4) blur(10px); -webkit-backdrop-filter: saturate(1.4) blur(10px); border-bottom: 1px solid var(--line); }
.bar-in { display: flex; align-items: center; gap: 8px; padding-top: 10px; padding-bottom: 10px; }
.pop input:focus { outline: 2px solid var(--accent); outline-offset: -1px; border-color: transparent; }
.facets { display: flex; gap: 6px; flex-wrap: wrap; }
.facet { position: relative; }
.fbtn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); background: var(--panel); border-radius: 10px; padding: 7px 10px 7px 12px; font-size: 14px; cursor: pointer; white-space: nowrap; }
.fbtn:hover { background: var(--hover); }
.fbtn[aria-expanded="true"] { border-color: var(--text); }
.fbtn.active { background: var(--on); color: var(--on-text); border-color: var(--on); }
.fbtn .n { font-size: 12px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; display: inline-grid; place-items: center; background: var(--on-text); color: var(--on); }
.fbtn svg { opacity: .7; }
.spacer { flex: 1; }
.count { color: var(--muted); font-size: 13px; white-space: nowrap; }
.seg { display: inline-flex; border: 1px solid var(--line); border-radius: 10px; padding: 2px; background: var(--panel); }
.seg button { border: 0; background: none; padding: 5px 10px; border-radius: 8px; font-size: 13px; color: var(--soft); cursor: pointer; white-space: nowrap; }
.seg button[aria-pressed="true"] { background: var(--chip); color: var(--text); font-weight: 600; }
.mbtn { display: none; }

/* A facet's options: a popover under its button, or a section of the sheet. */
.pop { position: absolute; top: calc(100% + 6px); left: 0; z-index: 30; width: 300px; max-width: calc(100vw - 32px); background: var(--panel); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--shadow); display: flex; flex-direction: column; max-height: min(460px, 70vh); }
.pop.right { left: auto; right: 0; }
.pop-head { display: flex; justify-content: space-between; align-items: center; padding: 10px 12px 6px; font-size: 13px; color: var(--muted); }
.link { border: 0; background: none; color: var(--accent); cursor: pointer; padding: 2px 4px; font-size: 13px; }
.link:disabled { color: var(--muted); opacity: .5; cursor: default; }
.pop input[type="search"] { margin: 0 10px 6px; font: inherit; font-size: 14px; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--text); }
.opts { overflow-y: auto; padding: 2px 6px 8px; overscroll-behavior: contain; }
.grp { font-size: 11.5px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); padding: 10px 8px 4px; display: flex; justify-content: space-between; align-items: center; }
.opt { display: flex; align-items: center; gap: 10px; padding: 7px 8px; border-radius: 8px; cursor: pointer; font-size: 14px; line-height: 1.3; }
.opt:hover { background: var(--hover); }
.opt input { width: 17px; height: 17px; margin: 0; accent-color: var(--on); flex: none; }
.opt .t { flex: 1; min-width: 0; }
.opt .c { color: var(--muted); font-size: 12.5px; font-variant-numeric: tabular-nums; }
.opt.zero { opacity: .4; }
.opt .sw { display: inline-flex; gap: 2px; width: 62px; margin-right: 10px; vertical-align: -1px; }
.opt .sw i { width: 10px; height: 10px; border-radius: 2px; box-shadow: inset 0 0 0 1px rgba(127, 127, 127, .35); }
.none { color: var(--muted); font-size: 13px; padding: 8px; }

/* What is filtered, each removable. */
.active-row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; padding-bottom: 10px; }
.active-row:empty { display: none; }
.tag { display: inline-flex; align-items: center; gap: 4px; border: 0; background: var(--chip); border-radius: 999px; padding: 4px 6px 4px 11px; font-size: 13px; cursor: pointer; max-width: 100%; }
.tag:hover { background: var(--hover); }
.tag b { font-weight: 500; color: var(--muted); }
.tag span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tag svg { flex: none; opacity: .6; }
.active-row .link { flex: none; white-space: nowrap; }

main { padding-top: 8px; padding-bottom: 64px; }
.look { margin: 22px 0 34px; }
.look-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-bottom: 4px; }
.look-head h2 { margin: 0; font-size: 19px; letter-spacing: -0.01em; }
.badge { font-size: 11.5px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--line); color: var(--soft); white-space: nowrap; }
.swatches { display: inline-flex; gap: 3px; }
.swatches i { width: 14px; height: 14px; border-radius: 3px; border: 1px solid var(--line); }
.medium { color: var(--muted); font-size: 13.5px; margin: 0 0 12px; max-width: 980px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
.card { margin: 0; padding: 0; text-align: left; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; overflow: hidden; cursor: zoom-in; display: flex; flex-direction: column; }
.card:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.card img { width: 100%; height: auto; aspect-ratio: 16 / 9; display: block; background: var(--chip); object-fit: cover; }
.card .cap { padding: 9px 11px 11px; display: flex; flex-direction: column; gap: 2px; font-size: 13px; }
.card strong { font-size: 14px; }
.meta { color: var(--muted); font-size: 12.5px; }
.divider { font-size: 13px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); font-weight: 600; margin: 40px 0 0; padding-top: 18px; border-top: 1px solid var(--line); }
.empty { color: var(--muted); padding: 60px 0; text-align: center; }
.empty button { margin-top: 8px; }

dialog { border: 0; padding: 0; background: var(--panel); color: var(--text); }
dialog::backdrop { background: rgba(0, 0, 0, .6); }
.view { border-radius: 14px; width: min(1100px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); overflow: auto; }
.view img { width: 100%; display: block; background: #000; }
.view-text { padding: 14px 18px 18px; display: flex; flex-direction: column; gap: 6px; }
.view-text h3 { margin: 0; }
.close { position: absolute; right: 10px; top: 10px; z-index: 1; border: 0; border-radius: 999px; width: 36px; height: 36px; background: rgba(0, 0, 0, .55); color: #fff; font-size: 20px; cursor: pointer; }

/* The phone's filters: a sheet from the bottom with every facet. */
.sheet { margin: auto 0 0; width: 100%; max-width: 100%; max-height: 88dvh; border-radius: 16px 16px 0 0; display: none; flex-direction: column; }
.sheet[open] { display: flex; }
.sheet-head { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px 8px; border-bottom: 1px solid var(--line); }
.sheet-head h3 { margin: 0; font-size: 17px; }
.sheet-body { overflow-y: auto; padding: 4px 10px 10px; overscroll-behavior: contain; }
.sheet-body details { border-bottom: 1px solid var(--line); }
.sheet-body summary { list-style: none; display: flex; justify-content: space-between; align-items: center; padding: 14px 6px; font-weight: 600; cursor: pointer; }
.sheet-body summary::-webkit-details-marker { display: none; }
.sheet-body summary .sel { font-weight: 400; color: var(--muted); font-size: 13px; margin-left: auto; margin-right: 8px; max-width: 55%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sheet-body details[open] summary svg { rotate: 180deg; }
.sheet-body .opts { padding: 0 0 10px; max-height: none; }
.sheet-body input[type="search"] { width: 100%; margin: 0 0 6px; font: inherit; font-size: 16px; padding: 9px 11px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: var(--text); }
.sheet-foot { display: flex; gap: 10px; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); border-top: 1px solid var(--line); }
.sheet-foot button { flex: 1; border-radius: 12px; padding: 12px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); background: var(--panel); }
.sheet-foot .go { background: var(--on); color: var(--on-text); border-color: var(--on); flex: 2; }

@media (max-width: 860px) {
  .wrap { padding: 0 16px; }
  header.top { padding-top: 20px; padding-bottom: 10px; }
  h1 { font-size: 23px; }
  .sub { font-size: 13.5px; }
  .facets { display: none; }
  .bar-in { padding-top: 8px; padding-bottom: 8px; }
  .mbtn { display: inline-flex; flex: none; padding-top: 10px; padding-bottom: 10px; }
  .active-row { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin: 0 -16px; padding: 0 16px 10px; }
  .active-row::-webkit-scrollbar { display: none; }
  .tag { flex: none; }
  .grid { grid-template-columns: 1fr; gap: 12px; }
  .look { margin: 16px 0 26px; }
  .look-head h2 { font-size: 17.5px; }
  .view { width: 100vw; max-width: 100vw; max-height: 100dvh; border-radius: 0; margin: auto 0 0; }
}
@media (min-width: 540px) and (max-width: 860px) { .grid { grid-template-columns: 1fr 1fr; } }
@media (max-width: 539px) {
  .bar-in .count { display: none; }
  .seg button { padding: 5px 9px; }
  .mcount { display: block !important; margin: 4px 0 -4px; }
  /* Comparing looks on one showcase: side by side even on a phone. */
  .grid.cmp { grid-template-columns: 1fr 1fr; gap: 8px; }
  .grid.cmp .cap { padding: 6px 8px 8px; }
  .grid.cmp strong { font-size: 12.5px; }
  .grid.cmp .meta { font-size: 11px; }
}
.mcount { display: none; }
</style>
</head>
<body>
<header class="top wrap">
  <h1>Look Library</h1>
  <p class="sub" id="sub"></p>
</header>
<div class="bar">
  <div class="bar-in wrap">
    <div class="facets" id="facets"></div>
    <button class="fbtn mbtn" type="button" id="open-sheet"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filters<span class="n" id="mcount" hidden></span></button>
    <span class="spacer"></span>
    <span class="count" id="count"></span>
    <span class="seg" role="group" aria-label="View"><button type="button" data-view="look">By look</button><button type="button" data-view="showcase">By showcase</button><button type="button" data-view="all">All</button></span>
  </div>
  <div class="wrap">
    <div class="active-row" id="active"></div>
  </div>
</div>
<main class="wrap" id="main"></main>
<dialog class="view" id="dlg"><button class="close" type="button" aria-label="Close" id="dlg-close">×</button><img id="dlg-img" alt=""><div class="view-text" id="dlg-text"></div></dialog>
<dialog class="sheet" id="sheet" aria-label="Filters">
  <div class="sheet-head"><h3>Filters</h3><button class="link" type="button" id="sheet-clear">Clear all</button></div>
  <div class="sheet-body" id="sheet-body"></div>
  <div class="sheet-foot"><button type="button" id="sheet-close">Close</button><button type="button" class="go" id="sheet-go"></button></div>
</dialog>
<script type="application/json" id="data">${data}</script>
<script>
(() => {
  const D = JSON.parse(document.getElementById('data').textContent);
  const looks = new Map(D.looks.map(l => [l.id, l]));
  const KIND = l => l.parent ? 'Palette variation' : 'Original';
  const GROUPS = [['subject', 'Subjects'], ['video', "This quarter's videos"], ['other', 'Other']];
  const FACETS = [
    { key: 'family', label: 'Family', of: c => looks.get(c.look).family },
    { key: 'kind', label: 'Kind', of: c => KIND(looks.get(c.look)) },
    { key: 'perspective', label: 'Perspective', of: c => c.perspective },
    { key: 'domain', label: 'Domain', of: c => c.domain, group: c => c.group, search: true, wide: true },
    { key: 'palette', label: 'Palette', of: c => looks.get(c.look).group, order: D.groups.map(g => g.label) },
  ];
  const nameOf = (f, v) => f.name ? f.name(v) : v;
  const state = { sel: Object.fromEntries(FACETS.map(f => [f.key, new Set()])), view: 'look' };
  const swatchOf = new Map(D.groups.map(g => [g.label, g.swatch]));
  const $ = id => document.getElementById(id);
  const h = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); for (const k of kids) if (k != null && k !== false) e.append(k); return e; };
  const svg = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', '14'); s.setAttribute('height', '14'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2.4'); s.setAttribute('stroke-linecap', 'round'); s.innerHTML = d; return s; };
  const CHEVRON = '<path d="m6 9 6 6 6-6"/>', X = '<path d="M18 6 6 18M6 6l12 12"/>';
  $('sub').textContent = D.looks.length + ' art directions · ' + D.clips.length + ' short 2D animations, each one application of its look · ' + D.at;

  // ---- state in the address, so a filtered view can be shared ----
  const toHash = () => {
    const p = new URLSearchParams();
    for (const f of FACETS) if (state.sel[f.key].size) p.set(f.key, [...state.sel[f.key]].join('|'));
    if (state.view !== 'look') p.set('view', state.view);
    const s = p.toString();
    // Where the address can be written (a hosted folder): a filtered view to share. Elsewhere, nothing to keep.
    try { history.replaceState(null, '', s ? '#' + s : location.pathname + location.search); } catch {}
  };
  const fromHash = () => {
    const p = new URLSearchParams(location.hash.slice(1));
    for (const f of FACETS) state.sel[f.key] = new Set((p.get(f.key) || '').split('|').filter(Boolean));
    state.view = ['all', 'showcase'].includes(p.get('view')) ? p.get('view') : 'look';
  };

  // ---- matching, and counts that answer "how many if I also pick this" ----
  const match = (c, skip) => {
    for (const f of FACETS) { if (f.key === skip) continue; const s = state.sel[f.key]; if (s.size && !s.has(f.of(c))) return false; }
    return true;
  };
  const counts = f => {
    const all = new Map(), now = new Map();
    for (const c of D.clips) { const v = f.of(c); all.set(v, (all.get(v) || 0) + 1); if (match(c, f.key)) now.set(v, (now.get(v) || 0) + 1); }
    return { all, now };
  };
  const total = () => D.clips.filter(c => match(c)).length;

  // ---- a facet's options: in a popover (desktop) or a sheet section (phone) ----
  function options(f, filter) {
    const { all, now } = counts(f), box = h('div', { className: 'opts' });
    const values = [...all.keys()].filter(v => !filter || nameOf(f, v).toLowerCase().includes(filter.toLowerCase()));
    const sort = (a, b) => f.order ? f.order.indexOf(a) - f.order.indexOf(b) : (now.get(b) || 0) - (now.get(a) || 0) || (all.get(b) - all.get(a)) || String(a).localeCompare(b);
    const row = v => {
      const n = now.get(v) || 0, on = state.sel[f.key].has(v);
      const cb = h('input', { type: 'checkbox', checked: on });
      cb.onchange = () => { cb.checked ? state.sel[f.key].add(v) : state.sel[f.key].delete(v); update(); };
      const label = h('span', { className: 't', textContent: nameOf(f, v) });
      if (f.key === 'palette') { const sw = h('span', { className: 'sw' }); for (const col of swatchOf.get(v) || []) { const i = h('i'); i.style.background = col; sw.append(i); } label.prepend(sw); }
      return h('label', { className: 'opt' + (n || on ? '' : ' zero') }, cb, label, h('span', { className: 'c', textContent: n }));
    };
    if (f.group) {
      for (const [g, gl] of GROUPS) {
        const vs = values.filter(v => D.clips.find(c => f.of(c) === v).group === g).sort(sort);
        if (!vs.length) continue;
        const allOn = vs.every(v => state.sel[f.key].has(v));
        const btn = h('button', { type: 'button', className: 'link', textContent: allOn ? 'None' : 'All' });
        btn.onclick = () => { for (const v of vs) allOn ? state.sel[f.key].delete(v) : state.sel[f.key].add(v); update(); };
        box.append(h('div', { className: 'grp' }, h('span', { textContent: gl }), btn));
        vs.forEach(v => box.append(row(v)));
      }
    } else values.sort(sort).forEach(v => box.append(row(v)));
    if (!values.length) box.append(h('div', { className: 'none', textContent: 'No match.' }));
    return box;
  }

  // Desktop: one popover open at a time, rebuilt in place as the choice changes.
  let open = null, popFilter = '';
  const facetsEl = $('facets');
  function buttons() {
    facetsEl.textContent = '';
    for (const f of FACETS) {
      const n = state.sel[f.key].size;
      const b = h('button', { type: 'button', className: 'fbtn' + (n ? ' active' : '') }, f.label, n ? h('span', { className: 'n', textContent: n }) : null, svg(CHEVRON));
      b.setAttribute('aria-expanded', String(open === f.key)); b.setAttribute('aria-haspopup', 'true');
      b.onclick = e => { e.stopPropagation(); popFilter = ''; open = open === f.key ? null : f.key; buttons(); if (open) setTimeout(() => facetsEl.querySelector('.pop input[type="search"]')?.focus(), 0); };
      const wrap = h('div', { className: 'facet' }, b);
      if (open === f.key) wrap.append(popover(f));
      facetsEl.append(wrap);
    }
    const pop = facetsEl.querySelector('.pop');
    if (pop && pop.getBoundingClientRect().right > innerWidth - 8) pop.classList.add('right');
  }
  function popover(f) {
    const clear = h('button', { type: 'button', className: 'link', textContent: 'Clear', disabled: !state.sel[f.key].size });
    clear.onclick = () => { state.sel[f.key].clear(); update(); };
    const pop = h('div', { className: 'pop', role: 'dialog' }, h('div', { className: 'pop-head' }, h('span', { textContent: f.label }), clear));
    pop.onclick = e => e.stopPropagation();
    let list = options(f, popFilter);
    if (f.search) {
      const s = h('input', { type: 'search', placeholder: 'Find a ' + f.label.toLowerCase(), value: popFilter });
      s.oninput = () => { popFilter = s.value; const next = options(f, popFilter); list.replaceWith(next); list = next; };
      pop.append(s);
    }
    pop.append(list);
    return pop;
  }
  document.addEventListener('click', () => { if (open) { open = null; buttons(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { open = null; buttons(); } });

  // Phone: every facet in a sheet, its sections remembering which are open.
  const sheet = $('sheet'), sheetBody = $('sheet-body'), openSections = new Set(['family', 'palette']), sheetFilter = {};
  function sheetFill() {
    const y = sheetBody.scrollTop;
    sheetBody.textContent = '';
    for (const f of FACETS) {
      const chosen = [...state.sel[f.key]].map(v => nameOf(f, v));
      const d = h('details', { open: openSections.has(f.key) });
      d.ontoggle = () => { d.open ? openSections.add(f.key) : openSections.delete(f.key); };
      d.append(h('summary', {}, h('span', { textContent: f.label }), h('span', { className: 'sel', textContent: chosen.join(', ') }), svg(CHEVRON)));
      let list = options(f, sheetFilter[f.key] || '');
      if (f.search) {
        const s = h('input', { type: 'search', placeholder: 'Find a ' + f.label.toLowerCase(), value: sheetFilter[f.key] || '' });
        s.oninput = () => { sheetFilter[f.key] = s.value; const next = options(f, s.value); list.replaceWith(next); list = next; };
        d.append(s);
      }
      d.append(list);
      sheetBody.append(d);
    }
    sheetBody.scrollTop = y;
    const n = total();
    $('sheet-go').textContent = n ? 'Show ' + n + ' clip' + (n === 1 ? '' : 's') : 'No clips match';
  }
  $('open-sheet').onclick = () => { sheetFill(); sheet.showModal(); };
  $('sheet-close').onclick = $('sheet-go').onclick = () => sheet.close();
  $('sheet-clear').onclick = () => clearAll();
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

  // ---- the bar around them ----
  document.querySelectorAll('[data-view]').forEach(b => { b.onclick = () => { state.view = b.dataset.view; update(); }; });
  function clearAll() { for (const f of FACETS) state.sel[f.key].clear(); update(); }

  function activeRow() {
    const row = $('active'); row.textContent = '';
    for (const f of FACETS) for (const v of state.sel[f.key]) {
      const t = h('button', { type: 'button', className: 'tag', title: 'Remove' }, h('span', {}, h('b', { textContent: f.label + ': ' }), nameOf(f, v)), svg(X));
      t.onclick = () => { state.sel[f.key].delete(v); update(); };
      row.append(t);
    }
    if (row.childElementCount > 1) { const c = h('button', { type: 'button', className: 'link', textContent: 'Clear all' }); c.onclick = clearAll; row.append(c); }
  }

  // ---- the clips ----
  const card = c => {
    const l = looks.get(c.look);
    const b = h('button', { type: 'button', className: 'card' },
      h('img', { src: c.file, alt: c.title, loading: 'lazy', decoding: 'async', width: 16, height: 9 }),
      h('span', { className: 'cap' }, h('strong', { textContent: c.title }), h('span', { className: 'meta', textContent: state.view === 'showcase' ? l.family + ' · ' + l.group : (state.view === 'all' ? l.name + ' · ' : '') + c.perspective + ' · ' + c.domain })));
    b.onclick = () => view(c);
    return b;
  };
  const swatches = l => { const s = h('span', { className: 'swatches' }); for (const col of l.palette) { const i = h('i', { title: col }); i.style.background = col; s.append(i); } return s; };
  function clipsView() {
    const main = $('main'); main.textContent = '';
    const shown = D.clips.filter(c => match(c));
    const label = shown.length === D.clips.length ? D.clips.length + ' clips' : shown.length + ' of ' + D.clips.length + ' clips';
    $('count').textContent = label;
    main.append(h('p', { className: 'count mcount', textContent: label }));
    if (!shown.length) {
      const reset = h('button', { type: 'button', className: 'link', textContent: 'Clear filters' }); reset.onclick = clearAll;
      main.append(h('div', { className: 'empty' }, h('div', { textContent: 'No clips match these filters.' }), reset));
      return;
    }
    if (state.view === 'all') { const g = h('div', { className: 'grid' }); shown.forEach(c => g.append(card(c))); main.append(g); return; }
    if (state.view === 'showcase') { showcasesView(main, shown); return; }
    for (const l of D.looks) {
      const mine = shown.filter(c => c.look === l.id);
      if (!mine.length) continue;
      const head = h('div', { className: 'look-head' }, h('h2', { textContent: l.name }), h('span', { className: 'badge', textContent: l.family }), h('span', { className: 'badge', textContent: l.group }),
        l.parent ? h('span', { className: 'badge', textContent: 'Palette of ' + (looks.get(l.parent) || {}).name }) : null, swatches(l));
      const g = h('div', { className: 'grid' }); mine.forEach(c => g.append(card(c)));
      main.append(h('section', { className: 'look' }, head, l.medium ? h('p', { className: 'medium', textContent: l.medium }) : null, g));
    }
  }

  // A showcase is one application planned once and drawn in several looks: the same title from the same domain.
  // Those drawn in most looks come first, so the looks can be compared on the same moment; then the rest.
  function showcasesView(main, shown) {
    const by = new Map();
    for (const c of shown) { const k = c.title + ' || ' + c.domain; if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
    const list = [...by.values()].sort((a, b) => b.length - a.length || a[0].title.localeCompare(b[0].title));
    let single = false;
    for (const mine of list) {
      const c = mine[0];
      if (mine.length === 1 && !single && list[0].length > 1) { single = true; main.append(h('h2', { className: 'divider', textContent: 'In one look only' })); }
      mine.sort((a, b) => looks.get(a.look).name.localeCompare(looks.get(b.look).name));
      const head = h('div', { className: 'look-head' }, h('h2', { textContent: c.title }), h('span', { className: 'badge', textContent: mine.length + (mine.length === 1 ? ' look' : ' looks') }));
      const g = h('div', { className: 'grid cmp' });
      for (const x of mine) { const el = card(x); el.querySelector('strong').textContent = looks.get(x.look).name; g.append(el); }
      main.append(h('section', { className: 'look' }, head, h('p', { className: 'medium', textContent: c.perspective + ' · ' + c.domain + ' — ' + c.brief }), g));
    }
  }

  function update() {
    buttons(); activeRow(); clipsView(); toHash();
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
    const n = FACETS.reduce((k, f) => k + state.sel[f.key].size, 0), m = $('mcount');
    m.hidden = !n; m.textContent = n; $('open-sheet').classList.toggle('active', !!n);
    if (sheet.open) sheetFill();
  }

  const dlg = $('dlg'), dImg = $('dlg-img');
  function view(c) {
    const l = looks.get(c.look);
    dImg.src = c.file; dImg.alt = c.title;
    const t = $('dlg-text'); t.textContent = '';
    t.append(h('h3', { textContent: c.title }), h('span', { className: 'meta', textContent: l.name + ' · ' + l.family + ' · ' + c.perspective + ' · ' + c.domain + ' · ' + c.d + ' s' }), h('p', { textContent: c.brief, style: 'margin:0' }));
    if (l.notes) t.append(h('details', {}, h('summary', { textContent: 'Art direction', className: 'meta' }), h('p', { textContent: l.notes, className: 'meta', style: 'white-space:pre-wrap' })));
    dlg.showModal();
  }
  $('dlg-close').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => dImg.removeAttribute('src'));

  fromHash();
  window.addEventListener('hashchange', () => { fromHash(); update(); });
  update();
})();
</script>
</body>
</html>
`;
}
