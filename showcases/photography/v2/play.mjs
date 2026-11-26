// The aperture lesson played by hand in the live app, for what only shows after a press: the capture's print, the
// ring's picture in picture, a passed task folding once the learner turns on, the meter's histogram at both ends.
//   node showcases/photography/v2/play.mjs <out-dir>
import { chromium } from 'playwright';
const OUT = process.argv[2];
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: Number(process.env.SCALE ?? 1) });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/storyboard.html?board=demystifying-aperture&tab=lesson', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!document.querySelector('lesson-player')?.where, null, { timeout: 90000 });
await page.evaluate(() => localStorage.clear());
const wait = ms => new Promise(r => setTimeout(r, ms));
const rest = () => page.waitForFunction(() => { const d = document.querySelector('lesson-player').debug; return d.t === d.target; }, null, { timeout: 20000 });
const jump = async (s, k) => { await page.evaluate(([s, k]) => document.querySelector('lesson-player').jump(s, k ? { aperture: k } : {}), [s, k]); await rest(); await wait(1400); };
const shot = async name => { await (await page.$('lesson-player')).screenshot({ path: `${OUT}/${name}.png` }); console.log('shot', name); };
const pill = async stop => { await page.locator('lesson-player .pill', { hasText: new RegExp(`^${stop.replace('/', '\\/')}$`) }).first().click(); await wait(700); };
await wait(7000);
await jump('isolate', 'f/8'); await pill('f/2'); await page.locator('lesson-player .cam-shutter').click(); await wait(250); await shot('isolate-blackout'); await wait(1400); await shot('isolate-print');
await jump('landscape', 'f/5.6'); await page.locator('lesson-player .cam-shutter').click(); await wait(1600); await shot('landscape-retake');
await jump('ring', 'f/1.4'); await wait(800); await shot('ring-pip');
await page.locator('lesson-player .ringctl input').focus(); for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowRight'); await wait(250); }
await wait(1200); await shot('ring-passed');
await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await wait(1200); await shot('ring-settled');
await jump('light', 'f/1.4'); await wait(600); await shot('light-f14');
await pill('f/22'); await wait(900); await shot('light-f22');
await jump('shallow', 'f/1.4'); await wait(1500); await shot('shallow-f14');
await jump('deep', 'f/16'); await wait(1500); await shot('deep-f16');
await jump('scale', 'f/1.4'); await pill('f/8'); await wait(600); await shot('scale-f8');
await jump('done'); await wait(1500); await shot('done');
console.log(errs.slice(0, 12).join('\n'));
await browser.close();
