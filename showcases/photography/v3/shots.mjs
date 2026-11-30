// Screenshots of the aperture lesson's steps in the live app (the studio on :5173), each opened through jump():
//   node showcases/photography/v3/shots.mjs <out-dir> [step,step…] [knob=stop,knob=stop…]   (SCALE=2 for sharp frames, WAIT=ms)
import { chromium } from 'playwright';
const OUT = process.argv[2], ONLY = (process.argv[3] ?? '').split(',').filter(Boolean), KNOBS = Object.fromEntries((process.argv[4] ?? '').split(',').filter(Boolean).map(p => p.split('=')));
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1720, height: 1050 }, deviceScaleFactor: Number(process.env.SCALE ?? 1) });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`${m.type()}: ${m.text().slice(0, 400)}`); });
await page.goto('http://127.0.0.1:5173/storyboard.html?board=demystifying-aperture&tab=lesson', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!document.querySelector('lesson-player')?.where, null, { timeout: 90000 });
const wait = ms => new Promise(r => setTimeout(r, ms));
const rest = () => page.waitForFunction(() => { const d = document.querySelector('lesson-player').debug; return d.t === d.target; }, null, { timeout: 20000 });
await wait(Number(process.env.LOAD ?? 6000));
const steps = await page.evaluate(() => document.querySelector('lesson-player').lesson.steps.map(s => s.id));
const tag = Object.entries(KNOBS).map(([k, v]) => `-${v.replace('/', '')}`).join('');
for (const s of steps) {
  if (ONLY.length && !ONLY.includes(s)) continue;
  await page.evaluate(([s, k]) => document.querySelector('lesson-player').jump(s, k), [s, KNOBS]);
  await rest(); await wait(Number(process.env.WAIT ?? 1500));
  await (await page.$('lesson-player')).screenshot({ path: `${OUT}/${String(steps.indexOf(s) + 1).padStart(2, '0')}-${s}${tag}.png` });
  console.log('shot', s);
}
console.log(errs.slice(0, 20).join('\n'));
await browser.close();
