// The motion graph's render page (mg-render.html) in headless Chrome, on this checkout's dev server: one page, opened
// when first asked for and kept, for tools that draw a sequence or a component.
import type { Browser, Page } from 'playwright';
import { browserExecutable } from '../browser-path.ts';
import { ensureStudio } from '../studio-server.ts';

let browser: Browser | undefined, page: Promise<Page> | undefined;

async function open(): Promise<Page> {
  const url = await ensureStudio(), { chromium } = await import('playwright');
  // a browser that died (crashed, killed, out of memory) is let go, so the next drawing launches a new one instead of
  // failing on "browser closed" until the API restarts (2026-11-16)
  if (browser && !browser.isConnected()) browser = undefined;
  if (!browser) {
    const b = await chromium.launch({ executablePath: browserExecutable() });
    b.on('disconnected', () => { if (browser === b) { browser = undefined; page = undefined; } });
    browser = b;
  }
  const p = await browser.newPage({ viewport: { width: 1000, height: 600 } }), errors: string[] = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(`${url}/mg-render.html`);
  await p.waitForFunction(() => window.__mg?.ready === true, null, { timeout: 60_000 }).catch(() => { throw new Error(`The motion graph render page did not start. ${errors.join('; ')}`); });
  return p;
}
/**
 * Another page of the studio in the same browser (a lesson alone, lesson-check.html): the caller's own, to close when
 * done. `path` from the dev server's root, with its query; `scale`, device pixels to a CSS pixel (a recording's size).
 */
export async function studioPage(path: string, viewport: { width: number; height: number }, scale = 1): Promise<Page> {
  await mgPage();
  const url = await ensureStudio(), p = await browser!.newPage({ viewport, deviceScaleFactor: scale });
  await p.goto(`${url}${path}`);
  return p;
}
export const mgPage = async () => {
  if (page && browser && !browser.isConnected()) page = undefined;
  return (page ??= open().catch(e => { page = undefined; throw e; }));
};
/**
 * The page, ready to draw. A page that reloaded under a job (a file of the checkout changed) is waited for, and one
 * that does not come back is opened again; one that cannot be opened throws, never to be taken for a drawing's fault.
 */
export async function readyMgPage(): Promise<Page> {
  const p = await mgPage();
  if (await p.waitForFunction(() => window.__mg?.ready === true, null, { timeout: 30_000 }).then(() => true, () => false)) return p;
  await p.close().catch(() => {});
  page = undefined;
  return mgPage();
}
/** Whether the page is still there to draw: a call that failed while it was not is the page's fault, not the code's. */
export const mgPageAlive = (p: Page) => p.evaluate(() => window.__mg?.ready === true).catch(() => false);
export async function closeMgPage() { await browser?.close(); browser = undefined; page = undefined; }
