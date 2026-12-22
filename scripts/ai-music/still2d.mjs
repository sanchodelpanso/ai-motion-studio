// A 2D look still for the AI-music video: an HTML page in scripts/ai-music/stills drawn on a canvas, captured at
// 1600 × 900 by headless Chromium. Nothing is saved to a board.
//
//   node scripts/ai-music/still2d.mjs <file.html>  → renders/art-direction/ai-music/<name>.jpg
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const file = process.argv[2]; if (!file) throw new Error('still2d.mjs <file.html>');
const src = path.join(ROOT, 'scripts/ai-music/stills', path.basename(file)), name = path.basename(file).replace(/\.html$/, '');
const out = path.join(ROOT, 'renders/art-direction/ai-music'); mkdirSync(out, { recursive: true });
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? MAC_CHROME });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
page.on('console', (m) => console.log('page:', m.text()));
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(pathToFileURL(src).href);
await page.waitForFunction(() => document.title === 'done', null, { timeout: 15000 });
await page.locator('canvas').screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 92 });
await browser.close();
console.log(path.join(out, `${name}.jpg`));
