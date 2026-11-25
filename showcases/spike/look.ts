// A look at the built lesson in headless Chrome: pictures of a page, and what its console said.
//   node --import tsx showcases/spike/look.ts <out-dir> [page] [--width 1440] [--dpr 2] [--wait 2200] [--keys ArrowRight,ArrowRight]
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { serve } from './serve.ts';

const args = process.argv.slice(2), flag = (n: string, d: string) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : d; };
const width = Number(flag('--width', '1440')), dpr = Number(flag('--dpr', '2')), wait = Number(flag('--wait', '2200')), keys = flag('--keys', '');
const [out, page = 'index.html'] = args;
await mkdir(out, { recursive: true });
const server = await serve({ port: 5392 });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width, height: Math.round(width * .62) }, deviceScaleFactor: dpr });
const p = await ctx.newPage();
p.on('console', m => console.log(`[console.${m.type()}] ${m.text()}`));
p.on('pageerror', e => console.log(`[pageerror] ${e.message}`));
await p.goto(`http://127.0.0.1:5392/${page}`);
await p.waitForTimeout(wait);
const gl = await p.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const d = c?.getExtension('WEBGL_debug_renderer_info'); return d ? c!.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'no webgl2'; });
console.log(`webgl: ${gl}`);
if (keys) {
  await p.locator('lesson-player').first().locator('input[type=range]').first().focus();
  for (const k of keys.split(',')) { await p.keyboard.press(k); await p.waitForTimeout(260); }
  await p.waitForTimeout(700);
}
const shot = path.join(out, `${page.replace(/\W+/g, '-')}-${width}.png`);
if (args.includes('--el') || process.env.EL) await p.locator('lesson-player').first().screenshot({ path: shot });
else await p.screenshot({ path: shot });
console.log(shot);
await browser.close(); server.close();
