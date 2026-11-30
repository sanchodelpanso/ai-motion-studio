// The aperture lesson played by hand in the live app, for what only shows after a press: the cutaway, the measure, a
// tap's focus, the focus plane, zebra stripes, a capture's print and filmstrip, the reference's wipe, the checks.
//   node showcases/photography/v3/play.mjs <out-dir> [only,names…]
import { chromium } from 'playwright';
const OUT = process.argv[2], ONLY = (process.argv[3] ?? '').split(',').filter(Boolean);
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1720, height: 1050 }, deviceScaleFactor: Number(process.env.SCALE ?? 1) });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/storyboard.html?board=demystifying-aperture&tab=lesson', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!document.querySelector('lesson-player')?.where, null, { timeout: 90000 });
await page.evaluate(() => { localStorage.clear(); document.querySelector('lesson-player').reset(); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const rest = () => page.waitForFunction(() => { const d = document.querySelector('lesson-player').debug; return d.t === d.target; }, null, { timeout: 20000 });
const jump = async (s, k = {}) => { await page.evaluate(([s, k]) => document.querySelector('lesson-player').jump(s, k), [s, k]); await rest(); await wait(1500); };
const shot = async name => { await (await page.$('lesson-player')).screenshot({ path: `${OUT}/${name}.png` }); console.log('shot', name); };
const L = sel => page.locator(`lesson-player ${sel}`);
const pill = async stop => { await L('.pill').filter({ hasText: new RegExp(`^${stop.replace('/', '\\/')}$`) }).first().click(); await wait(700); };
const viewBox = async () => (await L('.view canvas.gl').boundingBox());
const at = async (fx, fy) => { const b = await viewBox(); return [b.x + b.width * fx, b.y + b.height * fy]; };
const want = n => !ONLY.length || ONLY.includes(n);
await wait(6000);
if (want('inside')) {
  await jump('inside'); await shot('01-inside');
  const [x, y] = await at(.46, .5); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 150, y, { steps: 12 }); await page.mouse.up(); await wait(600); await shot('01-inside-dragged-open');
  await L('.cam-spots button').nth(3).click(); await wait(1600); await shot('01-inside-cut-sensor');
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 260, y, { steps: 14 }); await page.mouse.up(); await wait(700); await shot('01-inside-cut-closed');
  await L('.cam-spots button').nth(1).click(); await wait(900); await shot('01-inside-cut-blades');
}
if (want('scale')) {
  await jump('scale'); await shot('02-scale');
  await pill('f/8'); await wait(500); await shot('02-scale-f8');
  await L('.cam-pip').click(); await wait(900); await shot('02-scale-pip-big'); await L('.cam-pip').click();
}
if (want('shallow')) {
  await jump('shallow'); await pill('f/1.4'); await wait(900); await shot('03-shallow-f14');
  await L('.cam-switch').first().click(); await wait(700); await shot('03-shallow-plane');
  { const [x, y] = await at(.82, .47); await page.mouse.click(x, y); await wait(900); await shot('03-shallow-tap-cabin'); }
  await L('.cam-tele button[data-k="shutter"]').click(); await wait(400); await shot('03-shallow-tip');
}
if (want('deep')) { await jump('deep'); await pill('f/22'); await wait(1600); await shot('04-deep-f22'); await pill('f/8'); await wait(700); await shot('04-deep-f8'); }
if (want('light')) {
  await jump('light'); await pill('f/1.4'); await wait(800); await shot('05-light-f14');
  await L('.cam-switch').first().click(); await wait(600); await shot('05-light-f14-zebra');
  await pill('f/22'); await wait(800); await shot('05-light-f22');
  await pill('f/1.4'); await L('.cam-tele .mode').click(); await wait(900); await shot('05-light-f14-A');
}
if (want('isolate')) {
  await jump('isolate'); await L('.cam-shutter').click(); await wait(1800); await shot('06-isolate-retake');
  await pill('f/2'); await wait(700); await shot('06-isolate-f2');
  await pill('f/1.4'); await wait(600); await L('.cam-shutter').click(); await wait(1800); await shot('06-isolate-keeper');
  await L('.reticle span').first().click(); await wait(600); await shot('06-isolate-peek');
}
if (want('landscape')) { await jump('landscape'); await pill('f/22'); await wait(600); await L('.cam-shutter').click(); await wait(1800); await shot('07-landscape-keeper'); await L('.cam-film button').first().click(); await wait(900); await shot('07-landscape-viewer'); }
if (want('match')) {
  await jump('match'); await L('.cam-switch').first().click(); await wait(700); await shot('08-match-ghost'); await L('.cam-switch').first().click(); await pill('f/11'); await L('.cam-shutter').click(); await wait(2600); await shot('08-match-miss');
  await pill('f/4'); await wait(500); await L('.cam-shutter').click(); await wait(2600); await shot('08-match-hit');
}
if (want('tradeoff')) {
  await jump('tradeoff'); await shot('08-tradeoff-f28');
  await pill('f/4'); await wait(500); await L('.cam-shutter').click(); await wait(1600); await shot('08-tradeoff-f4-miss');
  await pill('f/1.4'); await L('.cam-switch').first().click(); await wait(700); await shot('08-tradeoff-f14-zebra');
  await pill('f/22'); await wait(700); await shot('08-tradeoff-f22');
  await pill('f/5.6'); await wait(700); await shot('08-tradeoff-f56'); await L('.cam-shutter').click(); await wait(1800); await shot('08-tradeoff-keeper');
}
if (want('portfolio')) { await jump('portfolio'); await wait(2500); await shot('09-portfolio'); await L('.cam-tray button').nth(3).click(); await wait(1500); await shot('09-portfolio-pick'); }
if (want('sandbox')) { await jump('sandbox'); await wait(800); await shot('10-sandbox'); }
console.log(errs.slice(0, 12).join('\n'));
await browser.close();
