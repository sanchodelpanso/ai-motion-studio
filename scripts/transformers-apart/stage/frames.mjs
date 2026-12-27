// Frames of the stage for checking: node scripts/transformers-apart/stage/frames.mjs <out dir> <t…>
// Loads the stage through the studio's dev server (the app's origin), seeks, and saves 1920 × 1080 JPEGs.
// LABEL=1 adds a strip under each frame with its time and the words said around it (for review sheets): 1920 × 1200.
import { chromium } from '../../../node_modules/playwright/index.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const [out, ...ts] = process.argv.slice(2), look = 'f';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const LABEL = !!process.env.LABEL, HALF = Number(process.env.HALF ?? .8);
const page = await browser.newPage({ viewport: { width: 1920, height: LABEL ? 1200 : 1080 } });
page.on('pageerror', e => console.log('page error:', String(e).slice(0, 400)));
page.on('console', m => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); });
await page.goto(`http://127.0.0.1:5173/scripts/transformers-apart/stage/index.html`);
await page.evaluate(async () => { for (let i = 0; i < 100 && !window.__stage; i++) await new Promise(r => setTimeout(r, 100)); await window.__stage.ready; });
if (LABEL) await page.evaluate(() => { document.documentElement.style.height = document.body.style.height = '1200px'; document.body.style.overflow = 'visible';
  const d = document.createElement('div'); d.id = 'lbl'; d.style.cssText = 'position:absolute;left:0;top:1080px;width:1920px;height:120px;background:#fff;color:#111;font:600 44px/120px Helvetica,Arial,sans-serif;padding:0 24px;box-sizing:border-box;white-space:nowrap;overflow:hidden'; document.body.appendChild(d); });
// "a:b:step" gives a range of times
const times = ts.flatMap(x => { if (!x.includes(':')) return [Number(x)]; const [a, b, st] = x.split(':').map(Number), o = []; for (let v = a; v <= b + 1e-6; v += st) o.push(+v.toFixed(2)); return o; });
for (const t of times) {
  const err = await page.evaluate(t => new Promise(r => { try { window.__stage.seek(t); requestAnimationFrame(() => requestAnimationFrame(() => r(''))); } catch (e) { r(String(e?.stack ?? e).slice(0, 400)); } }), t); // the picture must reach the screen first
  if (err) { console.log(`seek(${t}) threw: ${err}`); continue; }
  if (LABEL) await page.evaluate(([t, half]) => { const said = window.__stage.scenes().flatMap(S => S.words.filter(w => w[1] <= t + half && w[2] >= t - half).map(w => w[0])).join(' ');
    const m = Math.floor(t / 60), s = (t - m * 60).toFixed(1).padStart(4, '0'); document.getElementById('lbl').textContent = `${m}:${s}   ${said}`; }, [t, HALF]);
  writeFileSync(`${out}/${look}-${t.toFixed(2).padStart(6, '0')}.jpg`, await page.screenshot({ type: 'jpeg', quality: 86 }));
}
await browser.close();
