// The scene graph render page (sg-render.html) in headless Chrome, on the project's dev server (a running one, or one
// started here): a rewrite's frames, the original scene's frames, and sheets of both side by side.
import type { Browser, Page } from 'playwright';
import type { Kit, SceneDoc, Theme } from '../../src/sg/types.ts';
import type { StoryAsset } from '../../src/storyboard/types.ts';
import { browserExecutable } from '../browser-path.ts';
import { ensureStudio } from '../studio-server.ts';

let browser: Browser | undefined, page: Promise<Page> | undefined;

async function open(): Promise<Page> {
  const url = await ensureStudio(), { chromium } = await import('playwright');
  if (browser && !browser.isConnected()) browser = undefined;
  if (!browser) {
    const b = await chromium.launch({ executablePath: browserExecutable() });
    b.on('disconnected', () => { if (browser === b) { browser = undefined; page = undefined; } });
    browser = b;
  }
  const p = await browser.newPage({ viewport: { width: 1000, height: 600 } }), errors: string[] = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(`${url}/sg-render.html`);
  await p.waitForFunction(() => window.__sg?.ready === true, null, { timeout: 60_000 }).catch(() => { throw new Error(`The scene graph render page did not start. ${errors.join('; ')}`); });
  return p;
}
const ready = () => (page && browser && !browser.isConnected() && (page = undefined), page ??= open().catch(e => { page = undefined; throw e; }));
const strip = (f: string) => f.replace(/^data:image\/\w+;base64,/, '');

/** JPEG frames of a rewrite (base64, no data: prefix), its warnings and the errors that stopped a frame. */
export async function renderRewrite(doc: SceneDoc, theme: Theme, kit: Kit, times: number[], width = 640) {
  const out = await (await ready()).evaluate(([d, th, k, t, w]) => window.__sg!.render(d, th, k, t, w), [doc, theme, kit, times, width] as const);
  return { ...out, frames: out.frames.map(strip) };
}
/** JPEG frames of the original scene (an animatic source). */
export async function renderOriginal(source: string, d: number, times: number[], width = 640) {
  return (await (await ready()).evaluate(([s, dd, t, w]) => window.__sg!.reference(s, dd, t, w), [source, d, times, width] as const)).map(strip);
}
/** Stills of a raw canvas scene (an animatic source) with the video's pictures: PNG and JPEGs (full size, and small), base64, no data: prefix. */
export async function renderStill(source: string, d: number, times: number[], assets: StoryAsset[] = [], width = 960) {
  const out = await (await ready()).evaluate(([s, dd, t, w, a]) => window.__sg!.still(s, dd, t, w, a), [source, d, times, width, assets] as const);
  return out.map(f => ({ png: strip(f.png), jpeg: strip(f.jpeg), full: strip(f.full), ...(f.error && { error: f.error }) }));
}
/** Pictures this dev server serves (paths such as /api/storyboards/…/stills/file/…) as JPEGs `width` wide, base64. */
export async function shrinkPictures(srcs: string[], width = 768): Promise<(string | null)[]> {
  return (await (await ready()).evaluate(([s, w]) => window.__sg!.shrink(s, w), [srcs, width] as const)).map(f => (f ? strip(f) : null));
}
/** A part of a picture, [x, y, w, h] in percent of it: a JPEG (base64) at most `width` wide. `src`: a data: URL or a URL on this server. */
export async function cropPicture(src: string, rect: [number, number, number, number], width = 1200): Promise<string> {
  return strip(await (await ready()).evaluate(([s, r, w]) => window.__sg!.crop(s, r, w), [src, rect, width] as const));
}
/** Rows of frames side by side under headings: one JPEG (base64). */
export async function sheet(rows: { label: string; frames: string[] }[], heads: string[], width = 640) {
  const withPrefix = rows.map(r => ({ ...r, frames: r.frames.map(f => (f.startsWith('data:') ? f : `data:image/jpeg;base64,${f}`)) }));
  return strip(await (await ready()).evaluate(([r, h, w]) => window.__sg!.sheet(r, h, w), [withPrefix, heads, width] as const));
}
/** The mean difference per channel (0–255) between two frames: a rough guide, not a verdict. */
export async function diff(a: string, b: string): Promise<number> {
  return (await ready()).evaluate(([x, y]) => window.__sg!.diff(x, y), [a, b] as const);
}
/** The share of pixels (0–1) that differ clearly between two frames: what one draws over the other. */
export async function changed(a: string, b: string): Promise<number> {
  return (await ready()).evaluate(([x, y]) => window.__sg!.changed(x, y), [a, b] as const);
}
export async function closeFrames() { await browser?.close(); browser = undefined; page = undefined; }
