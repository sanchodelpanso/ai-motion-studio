// The airport lesson's steps photographed as each opens (the player alone, lesson-check.html), its lines given time.
//   node showcases/english/v4/look.mjs <out-dir> [step ids, comma-separated] [seconds to wait]
import { chromium } from 'playwright';
const OUT = process.argv[2], ONLY = (process.argv[3] ?? '').split(',').filter(Boolean), WAIT = Number(process.argv[4] ?? 6);
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
await page.goto('http://127.0.0.1:5173/lesson-check.html?board=check-in-at-the-airport', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__lessonCheck?.ready || window.__lessonCheck?.error, null, { timeout: 90000 }).catch(() => {});
console.log(await page.evaluate(() => window.__lessonCheck?.error ?? 'ready'));
const ids = await page.evaluate(() => document.querySelector('lesson-player')?.lesson?.steps.map(s => s.id) ?? []);
for (const id of ids) {
  if (ONLY.length && !ONLY.includes(id)) continue;
  await page.evaluate(s => document.querySelector('lesson-player').jump(s, {}), id);
  await page.waitForFunction(() => { const d = document.querySelector('lesson-player').debug; return d.t === d.target; }, null, { timeout: 15000 });
  await page.waitForTimeout(WAIT * 1000);
  await page.screenshot({ path: `${OUT}/${id}.png` }); console.log('shot', id);
}
console.log(errs.slice(0, 12).join('\n'));
await browser.close();
