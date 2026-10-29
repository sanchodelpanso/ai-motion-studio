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
export async function closeMgPage() { await browser?.close(); browser = undefined; page = undefined; }
