import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Browser, Page } from 'playwright';
import type { ViteDevServer } from 'vite';
import type { SceneDoc } from '../src/engine/index.ts';
import { RENDERS_DIR, ROOT } from './scene-store.ts';
import { APP_ID } from './vite-scenes.ts';

const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CANDIDATE_URLS = [process.env.CS_MOTION_URL, 'http://127.0.0.1:5173', 'http://localhost:5173', 'http://127.0.0.1:5199'].filter(Boolean) as string[];

let studioUrl: Promise<string> | undefined;
let ownServer: ViteDevServer | undefined;
let browser: Browser | undefined;
let page: Promise<Page> | undefined;

async function probe(url: string) {
  try {
    const res = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(700) });
    const info = await res.json() as { app?: string; root?: string };
    return info.app === APP_ID && path.resolve(info.root ?? '') === ROOT;
  } catch { return false; }
}

/** URL of a studio dev server for this project: an already-running one, or one started in-process. */
export function ensureStudio(): Promise<string> {
  studioUrl ??= (async () => {
    for (const url of CANDIDATE_URLS) if (await probe(url)) return url;
    const { createServer } = await import('vite');
    // Nothing may reach stdout: the MCP server speaks JSON-RPC over it.
    ownServer = await createServer({ root: ROOT, configFile: path.join(ROOT, 'vite.config.ts'), logLevel: 'silent', clearScreen: false, server: { host: '127.0.0.1', port: 5199, strictPort: false } });
    await ownServer.listen();
    const url = ownServer.resolvedUrls?.local[0]?.replace(/\/$/, '');
    if (!url) throw new Error('Could not start the studio dev server');
    return url;
  })().catch(e => { studioUrl = undefined; throw e; });
  return studioUrl;
}

async function openPage(): Promise<Page> {
  const url = await ensureStudio();
  const { chromium } = await import('playwright');
  browser ??= await chromium.launch({
    executablePath: process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined),
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errors: string[] = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(`${url}/render.html`);
  await p.waitForFunction(() => window.__studio?.ready === true, null, { timeout: 30_000 })
    .catch(() => { throw new Error(`Render page did not start. ${errors.join('; ')}`); });
  p.on('crash', () => { page = undefined; });
  return p;
}

async function withPage<T>(fn: (p: Page) => Promise<T>): Promise<T> {
  page ??= openPage().catch(e => { page = undefined; throw e; });
  const p = await page;
  try { return await fn(p); } catch (e) {
    if (p.isClosed()) page = undefined;
    throw e;
  }
}

export interface RenderedImage { time?: number; mimeType: string; data: string }
const split = (dataUrl: string) => { const [head, data] = dataUrl.split(','); return { mimeType: head.slice(5, head.indexOf(';')), data }; };

export async function renderFrames(doc: SceneDoc, times: number[], opts: { width?: number; format?: 'png' | 'jpeg' } = {}): Promise<RenderedImage[]> {
  const frames = await withPage(p => p.evaluate(([d, t, o]) => window.__studio.renderFrames(d, t, o), [doc, times, opts] as const));
  return frames.map(f => ({ time: f.time, ...split(f.image) }));
}

export async function renderStoryboard(doc: SceneDoc, opts: { times?: number[]; count?: number; columns?: number; cellWidth?: number } = {}) {
  const result = await withPage(p => p.evaluate(([d, o]) => window.__studio.renderStoryboard(d, o), [doc, opts] as const));
  return { times: result.times, duration: result.duration, exposure: result.exposure, ...split(result.image) };
}

/**
 * Rasterize standalone SVG markup, reusing the render browser. The orthographic sheet is generated as SVG
 * because that form is also readable as text; a model that can see is better served by the picture.
 */
export async function renderSvg(svg: string, size: number): Promise<RenderedImage> {
  await ensureStudio();
  const { chromium } = await import('playwright');
  browser ??= await chromium.launch({
    executablePath: process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined),
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  try {
    await page.setContent(`<body style="margin:0;background:#fff">${svg}</body>`, { waitUntil: 'load' });
    const shot = await page.screenshot({ type: 'png' });
    return { mimeType: 'image/png', data: shot.toString('base64') };
  } finally {
    await page.close().catch(() => undefined);
  }
}

export async function saveImage(name: string, file: string, image: { data: string }) {
  const dir = path.join(RENDERS_DIR, name);
  await mkdir(dir, { recursive: true });
  const out = path.join(dir, file);
  await writeFile(out, Buffer.from(image.data, 'base64'));
  return out;
}

/** Ask open studios to switch to a scene. Returns false when no studio is reachable. */
export async function openInStudio(name: string) {
  const url = await ensureStudio();
  const res = await fetch(`${url}/api/open`, { method: 'POST', body: JSON.stringify({ name }), headers: { 'Content-Type': 'application/json' } });
  return { url: `${url}/?scene=${encodeURIComponent(name)}`, ok: res.ok };
}

export async function shutdown() {
  await browser?.close().catch(() => undefined);
  await ownServer?.close().catch(() => undefined);
  browser = undefined; ownServer = undefined; page = undefined; studioUrl = undefined;
}
