// Captures phase 0's pictures: node scripts/pencil3d/capture.mjs [what…]
//   stills: v2 target, v2 sample scenes, and each candidate's front / three-quarter / plan / push-in
//   orbit:  a 2 s orbit per candidate (mp4), for swimming and flicker
//   perf:   200 units, ms per frame per candidate
// Out: renders/pencil3d/
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = process.env.BASE ?? 'http://127.0.0.1:5173/scripts/pencil3d/index.html';
const OUT = 'renders/pencil3d';
const what = new Set(process.argv.slice(2).length ? process.argv.slice(2) : ['stills', 'orbit', 'perf']);
const only = process.env.CAND ? process.env.CAND.split(',') : ['A', 'B', 'C'];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: existsSync(MAC_CHROME) ? MAC_CHROME : undefined, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text().slice(0, 600)); });
page.on('pageerror', e => console.log('[page error]', e.message));
async function open(q) {
  await page.goto(`${BASE}?${q}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
}
const shoot = async file => { await page.screenshot({ path: file, clip: { x: 0, y: 0, width: 1600, height: 900 } }); };
const half = (src, dst) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vf', 'scale=1600:900:flags=area', dst]);
async function still(q, name) {
  await open(q);
  const raw = `${OUT}/${name}@2x.png`;
  await shoot(raw); half(raw, `${OUT}/${name}.png`);
  console.log('still', name);
}
if (what.has('stills')) {
  await still('mode=v2', 'v2-target');
  for (const [id, t] of [['finding-row-4271', 4.5], ['inside-the-cpu-city', 5]]) await still(`mode=v2scene&id=${id}&t=${t}`, `v2-sample-${id}`);
  for (const c of only) for (const shot of ['front', 'tq', 'plan', 'push']) await still(`mode=3d&cand=${c}&shot=${shot}`, `${c}-${shot}`);
}
if (what.has('orbit')) {
  for (const c of only) {
    const dir = `${OUT}/orbit-${c}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    await open(`mode=3d&cand=${c}&shot=orbit`);
    const n = 48;
    for (let i = 0; i < n; i++) { await page.evaluate(t => window.__frame(t), i / (n - 1)); await page.screenshot({ path: `${dir}/${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: 1600, height: 900 } }); }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '24', '-i', `${dir}/%03d.jpg`, '-vf', 'scale=1600:900:flags=area', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', `${OUT}/orbit-${c}.mp4`]);
    console.log('orbit', c);
  }
}
if (what.has('perf')) {
  const res = {};
  for (const c of only) {
    await open(`mode=3d&cand=${c}&units=200`);
    await shoot(`${OUT}/${c}-units@2x.png`); half(`${OUT}/${c}-units@2x.png`, `${OUT}/${c}-units.png`);
    res[c] = await page.evaluate(() => window.__perf(60));
    console.log('perf', c, JSON.stringify(res[c]));
  }
  writeFileSync(`${OUT}/perf.json`, JSON.stringify(res, null, 1));
}
await browser.close();
