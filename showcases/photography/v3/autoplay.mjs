// The aperture lesson played from start to end by the player's own autopilot (src/lesson/autoplay.ts), its hand a real
// mouse: every task done with real input, then Continue. Says each step reached, the autopilot's notes, the events.
//   node showcases/photography/v3/autoplay.mjs [out-dir for a picture of the end]
import { chromium } from 'playwright';
const OUT = process.argv[2];
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1720, height: 1050 } });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
await page.exposeFunction('pwMove', (x, y) => page.mouse.move(x, y));
await page.exposeFunction('pwDown', () => page.mouse.down());
await page.exposeFunction('pwUp', () => page.mouse.up());
await page.exposeFunction('pwSay', t => console.log(t));
await page.goto('http://127.0.0.1:5173/storyboard.html?board=demystifying-aperture&tab=lesson', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!document.querySelector('lesson-player')?.where, null, { timeout: 90000 });
await page.evaluate(() => { localStorage.clear(); document.querySelector('lesson-player').reset(); });
await new Promise(r => setTimeout(r, 6000));
const res = await page.evaluate(async () => {
  const { autoplay } = await import('/src/lesson/autoplay.ts');
  const p = document.querySelector('lesson-player'), frame = () => new Promise(r => requestAnimationFrame(r));
  let at = [400, 400];
  const hand = {
    async move(to, ms = 350) { const from = at, t0 = performance.now(); for (;;) { const k = Math.min(1, (performance.now() - t0) / ms), d = to() ?? from; at = [from[0] + (d[0] - from[0]) * k, from[1] + (d[1] - from[1]) * k]; await window.pwMove(at[0], at[1]); if (k >= 1) break; await frame(); } },
    async down() { await window.pwDown(); }, async up() { await window.pwUp(); },
    async drag(step) { const t0 = performance.now(); for (;;) { const q = step(performance.now() - t0); if (!q) break; at = q; await window.pwMove(q[0], q[1]); await frame(); } },
    rest() {},
  };
  const notes = [], ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 240000);
  try { await autoplay(p, { hand, note: t => notes.push(t), onStep: (i, title) => window.pwSay(`step ${i + 1}: ${title}`), signal: ctl.signal }); } catch (e) { notes.push(`STOPPED: ${e.message}`); }
  clearTimeout(timer);
  return { notes, where: p.where, passed: p.state.passed, shots: (p.state.shots ?? []).map(s => `${s.step}@${s.knobs.aperture}`), events: p.log.filter(e => ['step-passed', 'completed'].includes(e.type)).map(e => `${e.type}:${e.step}`), fails: p.log.filter(e => e.type === 'attempt' && e.result === 'fail').map(e => `${e.step}:${e.value}`) };
});
console.log(JSON.stringify(res, null, 1));
if (OUT) await (await page.$('lesson-player')).screenshot({ path: `${OUT}/autoplay-end.png` });
console.log(errs.slice(0, 8).join('\n'));
await browser.close();
