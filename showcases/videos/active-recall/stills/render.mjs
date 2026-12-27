// Renders the look stills for video D (decision 6): every look page × moment at 1920 × 1080, then one comparison sheet.
//   node showcases/videos/active-recall/stills/render.mjs [look …]
// Looks: colour-fields, paper-desk-3d, pencil. Moments: s01 (the paradox), s05 (the drawers), s08 (a week later).
import { chromium } from '../../../../node_modules/playwright/index.mjs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out');
const LOOKS = ['colour-fields', 'paper-desk-3d', 'pencil'];
const MOMENTS = ['s01', 's05', 's08'];
const want = process.argv.slice(2).filter(a => LOOKS.includes(a));
mkdirSync(OUT, { recursive: true });

// the pages load three.js and fonts from the repo, so they are served on 127.0.0.1 (module scripts need http)
const ROOT = path.resolve(HERE, '../../../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try { statSync(f); const body = readFileSync(f); res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/${path.relative(ROOT, HERE)}`;

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--allow-file-access-from-files', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const errors = [];
for (const look of want.length ? want : LOOKS) {
  for (const m of MOMENTS) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', e => errors.push(`${look} ${m}: ${e}`));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(`${look} ${m}: ${msg.text().slice(0, 200)}`); });
    await page.goto(`${BASE}/${look}.html?m=${m}`);
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60_000 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, `${look}-${m}.png`) });
    await page.close();
    console.log('rendered', look, m);
  }
}
await browser.close();
if (errors.length) console.log('errors:\n' + errors.join('\n'));

// the comparison sheet: one row per look, the three moments side by side, labelled
const NAMES = {
  'colour-fields': ["A's colour fields", 'an HTML stage, as in video A: bright grounds, white paper objects'],
  'paper-desk-3d': ['3D paper desk', 'a three.js world: real sheets, counters, gauges, drawers, sun and shade'],
  pencil: ['Coloured pencil', "the channel's Pencil look: graphite lines, pencil fills, one ground line"],
};
const MOMENT = { s01: 'S01 · 14 readings against 3', s05: 'S05 · the third pull: a rope back to the answer', s08: 'S08 · a week later: the lines cross' };
const sheet = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Inter'; src: url('/showcases/videos/month-of-content/stage-v4/fonts/inter-var.woff2') format('woff2'); font-weight: 100 900; }
body { margin: 0; background: #FFFFFF; font-family: 'Inter', sans-serif; color: #141413; width: 2960px; }
.row { padding: 26px 20px 20px; } .row + .row { border-top: 2px solid #E6E3DC; }
h2 { margin: 0 0 14px 4px; font-size: 36px; font-weight: 750; } h2 span { font-weight: 450; color: #77736B; font-size: 28px; margin-left: 14px; }
.n { display: inline-block; width: 46px; height: 46px; border-radius: 23px; background: #141413; color: #fff; text-align: center; line-height: 46px; margin-right: 14px; font-size: 26px; }
.imgs { display: flex; gap: 20px; } figure { margin: 0; } img { width: 960px; display: block; border-radius: 10px; }
figcaption { font-size: 22px; color: #77736B; margin: 10px 4px 0; }
</style></head><body>${LOOKS.map((l, i) => `<div class="row"><h2><span class="n" style="margin-left:0">${i + 1}</span>${NAMES[l][0]}<span>${NAMES[l][1]}</span></h2>
<div class="imgs">${MOMENTS.map(m => `<figure><img src="out/${l}-${m}.png"><figcaption>${MOMENT[m]}</figcaption></figure>`).join('')}</div></div>`).join('')}</body></html>`;
{
  const fs = await import('node:fs'); fs.writeFileSync(path.join(HERE, 'sheet.html'), sheet);
  const b2 = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const pg = await b2.newPage({ viewport: { width: 2960, height: 600 } });
  await pg.goto(`${BASE}/sheet.html`, { waitUntil: 'networkidle' });
  await pg.screenshot({ path: path.join(OUT, 'looks-compare.jpg'), fullPage: true, quality: 88, type: 'jpeg' });
  await b2.close();
  console.log('sheet', path.join(OUT, 'looks-compare.jpg'));
}
server.close();
