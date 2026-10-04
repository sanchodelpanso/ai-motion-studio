// Opens the look lab headless: its own Vite server (no project config, so no API process and no shared dependency
// cache), the pinned Chromium, and the page's window.lab, ready to call.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { createServer } from 'vite';

export const root = process.cwd();
export const chromiumPath = process.env.CHROMIUM
  ?? `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;

export interface Lab {
  page: Page;
  browser: string;
  errors: string[];
  /** Calls window.lab.<method>(...args) in the page and returns its result. */
  call<T>(method: string, ...args: unknown[]): Promise<T>;
  close(): Promise<void>;
}

export async function openLab(): Promise<Lab> {
  const server = await createServer({
    configFile: false, root, logLevel: 'error', appType: 'mpa',
    cacheDir: path.join(root, 'experiments/webgl-looks/.work/vite'),
    server: { host: '127.0.0.1', port: 5321, strictPort: false, watch: null },
  });
  await server.listen();
  const url = server.resolvedUrls?.local[0] ?? 'http://127.0.0.1:5321/';
  const browser = await chromium.launch({ executablePath: chromiumPath });
  const page = await browser.newPage({ viewport: { width: 1700, height: 1000 } });
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${url}look-lab.html?headless`);
  await page.waitForFunction('window.lab && window.lab.ready', null, { timeout: 60_000 });
  await page.evaluate('window.lab.ready');
  return {
    page, browser: `chromium ${browser.version()}`, errors,
    // Arguments go in as JSON text: functions passed to evaluate would carry the TS loader's helpers into the page.
    call: <T>(method: string, ...args: unknown[]) => page.evaluate(`window.lab.${method}(...${JSON.stringify(args)})`) as Promise<T>,
    close: async () => { await browser.close(); await server.close(); },
  };
}

export const savePng = (file: string, dataUrl: string) => writeFileSync(file, Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
