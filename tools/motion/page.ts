// The motion graph's render page (mg-render.html) in headless Chrome, on this checkout's dev server: one page, opened
// when first asked for and kept, for tools that draw a sequence or a component.
import { existsSync } from 'node:fs';
import type { Browser, Page } from 'playwright';
import { ensureStudio } from '../studio-server.ts';

const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
let browser: Browser | undefined, page: Promise<Page> | undefined;

async function open(): Promise<Page> {
  const url = await ensureStudio(), { chromium } = await import('playwright');
  browser ??= await chromium.launch({ executablePath: process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined) });
  const p = await browser.newPage({ viewport: { width: 1000, height: 600 } }), errors: string[] = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(`${url}/mg-render.html`);
  await p.waitForFunction(() => window.__mg?.ready === true, null, { timeout: 60_000 }).catch(() => { throw new Error(`The motion graph render page did not start. ${errors.join('; ')}`); });
  return p;
}
export const mgPage = () => (page ??= open().catch(e => { page = undefined; throw e; }));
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
