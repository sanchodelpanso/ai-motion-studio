// Checks a board's HTML stage (doc.stage) the way the app plays it, after every change to a stage page.
//   node scripts/stage-check.mjs <board> [take id]
// Loads each stage take through the studio's dev server (the app's origin: Vite rewrites modules and URLs, so a stage
// that works on a plain file server can fail there), waits for window.__stage and its `ready`, seeks across the video
// and checks the page draws something new at each time. Prints what failed and exits 1, so it is never "missing in the
// app" again without a reason. The app shows the same failure on its frame as a red "Stage did not start" tag.
import { chromium } from '../node_modules/playwright/index.mjs';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [board, only] = process.argv.slice(2);
if (!board) { console.log('usage: node scripts/stage-check.mjs <board> [take id]'); process.exit(2); }
const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${board}.json`), 'utf8'));
if (!doc.stage?.takes?.length) { console.log(`${board} has no doc.stage takes: the app has no HTML stage to play.`); process.exit(1); }
const missing = (doc.stage.scenes ?? []).filter(id => !doc.scenes.some(s => s.id === id));
if (missing.length) console.log(`stage.scenes not on the board: ${missing.join(', ')}`);

const studio = await (async () => {
  for (const o of (process.env.STUDIO ? [process.env.STUDIO] : ['http://127.0.0.1:5173', 'http://127.0.0.1:5273'])) {
    try { const r = await fetch(o + '/storyboard.html', { signal: AbortSignal.timeout(1500) }); if (r.ok && (await r.text()).includes('/@vite/client')) return o; } catch { /* not this one */ }
  }
  return null;
})();
if (!studio) { console.log('No studio dev server on 5173/5273 (npm run dev or the app): nothing to check against.'); process.exit(1); }

const out = path.join(ROOT, 'renders/checks', board, 'stage');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let failed = 0;
for (const take of doc.stage.takes.filter(t => !only || t.id === only)) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const problems = [];
  page.on('pageerror', e => problems.push('page error: ' + String(e).slice(0, 300)));
  page.on('response', r => {
    const u = r.url(), ct = r.headers()['content-type'] ?? '';
    if (/favicon/.test(u)) return;
    if (r.status() >= 400) problems.push(`${r.status()} ${u}`);
    // a data file answered with the studio's own page: a wrong path (the SPA fallback hides 404s)
    else if (/\.(json|js|mjs|glb|png|jpg|svg|woff2|mp3|wav)(\?|$)/.test(u) && ct.includes('text/html')) problems.push(`HTML instead of the file (wrong path): ${u}`);
  });
  const url = studio + take.src;
  await page.goto(url);
  const t0 = Date.now();
  const state = await page.evaluate(async () => {
    for (let i = 0; i < 300 && !window.__stage; i++) await new Promise(r => setTimeout(r, 100));
    if (!window.__stage) return { error: 'the page never set window.__stage' };
    try { await Promise.race([Promise.resolve(window.__stage.ready), new Promise((_, j) => setTimeout(() => j(new Error('ready did not settle in 30 s')), 30000))]); }
    catch (e) { return { error: 'ready failed: ' + (e?.message ?? e) }; }
    return { duration: window.__stage.duration };
  });
  if (state.error) problems.unshift(state.error);
  let shots = 0;
  if (!state.error) {
    const dur = state.duration, times = [0.5, ...[.1, .25, .4, .55, .7, .85].map(k => +(dur * k).toFixed(2)), Math.max(0, dur - .5)];
    const seen = new Set();
    for (const t of times) {
      const err = await page.evaluate(t => { try { window.__stage.seek(t); return ''; } catch (e) { return String(e?.message ?? e); } }, t);
      if (err) { problems.push(`seek(${t}) threw: ${err}`); continue; }
      const buf = await page.screenshot({ type: 'jpeg', quality: 70 });
      const h = createHash('md5').update(buf).digest('hex');
      if (seen.has(h)) problems.push(`the frame at ${t} s is the same picture as an earlier one`);
      seen.add(h); shots++;
      writeFileSync(path.join(out, `${take.id}-${t.toFixed(2)}.jpg`), buf);
    }
  }
  const ok = !problems.length;
  if (!ok) failed++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${take.id} (${take.label}) from ${url}${state.duration ? `: ready in ${Date.now() - t0} ms, ${state.duration.toFixed(1)} s, ${shots} frames` : ''}`);
  for (const p of problems) console.log('     ' + p);
  await page.close();
}
await browser.close();
console.log(`frames in ${path.relative(ROOT, out)}/`);
process.exit(failed ? 1 : 0);
