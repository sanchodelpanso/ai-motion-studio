// Frames of the schematic stage (AI Music Explained), for checking: single frames, or contact strips with the words said.
//   node scripts/ai-music/schematic/frames.mjs 3.9 12.5 …          → out/frames/<t>.jpg (1920 × 1080)
//   node scripts/ai-music/schematic/frames.mjs --strip [step] [t0] [t1]  → out/strips/strip-N.jpg (8 frames each)
//   --uniq t   also renders 12 frames 1/30 s apart from t and reports any that repeat (a held clock)
import { chromium } from '../../../node_modules/playwright/index.mjs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import http from 'node:http';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const args = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try { statSync(f); const body = readFileSync(f); res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
// Load the stage the way the app does: through the studio's dev server when it is up (Vite rewrites modules, and a
// stage can break there and not on a plain file server). STUDIO= overrides; STUDIO=off uses the plain server.
const PAGE = `/${path.relative(ROOT, HERE)}/index.html`;
const studio = process.env.STUDIO === 'off' ? null : await (async () => {
  for (const o of (process.env.STUDIO ? [process.env.STUDIO] : ['http://127.0.0.1:5173', 'http://127.0.0.1:5273'])) {
    try { const r = await fetch(o + PAGE, { signal: AbortSignal.timeout(1500) }); if (r.ok && (await r.text()).includes('/@vite/client')) return o; } catch { /* not this one */ }
  }
  return null;
})();
const URL_ = (studio ?? `http://127.0.0.1:${server.address().port}`) + PAGE + (process.env.Q ? '?' + process.env.Q : '');   // Q='finish=0' etc.
console.log(`stage from ${studio ? 'the studio dev server ' + studio : 'a plain file server (no studio running)'}`);

const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404 \(Not Found\)/.test(m.text())) errors.push(m.text().slice(0, 300)); });
await page.goto(URL_);
const t0 = Date.now();
await page.waitForFunction(() => !!window.__stage, null, { timeout: 60_000 });
await page.evaluate(() => window.__stage.ready).catch(e => errors.push('ready: ' + e));
if (errors.length) { console.log('errors:\n' + errors.join('\n')); }
if (errors.some(e => e.startsWith('ready'))) { console.log('THE STAGE DID NOT START: the app will not show it.'); await browser.close(); server.close(); process.exit(1); }
const dur = await page.evaluate(() => window.__stage.duration);
console.log(`ready in ${Date.now() - t0} ms, duration ${dur}`);
const shot = async (t, w = 1920) => {
  const ms = await page.evaluate(t => { const a = performance.now(); window.__stage.seek(t); return performance.now() - a; }, t);
  const buf = await page.screenshot({ type: 'jpeg', quality: 88 });
  return { buf, ms };
};
const TL = JSON.parse(readFileSync(path.join(HERE, 'timeline.json'), 'utf8'));
const wordsAt = (a, b) => TL.scenes.flatMap(s => s.words).filter(w => w[1] < b && w[2] > a).map(w => w[0]).join(' ');

if (args[0] === '--strip') {
  const step = Number(args[1] ?? 1.5), from = Number(args[2] ?? 0), to = Number(args[3] ?? dur);
  const dir = path.join(process.env.OUT || path.join(HERE, 'out'), 'strips'); mkdirSync(dir, { recursive: true });
  const times = []; for (let t = from; t <= to + 1e-6; t += step) times.push(+t.toFixed(2));
  const cells = []; let slow = 0;
  for (const t of times) { const { buf, ms } = await shot(t); slow = Math.max(slow, ms); cells.push({ t, src: `data:image/jpeg;base64,${buf.toString('base64')}`, words: wordsAt(t - step / 2, t + step / 2) }); }
  const sheetPage = await browser.newPage({ viewport: { width: 1840, height: 400 } });
  for (let k = 0; k < cells.length; k += 8) {
    const html = `<!doctype html><body style="margin:0;background:#fff;font:15px -apple-system,sans-serif;width:1840px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:14px">${cells.slice(k, k + 8).map(c => `<div><img src="${c.src}" style="width:100%;display:block;border:1px solid #ccc"><div style="padding:4px 2px"><b>${c.t.toFixed(2)} s</b> · ${c.words.replace(/</g, '&lt;') || '<i>(no words)</i>'}</div></div>`).join('')}</div></body>`;
    await sheetPage.setContent(html); await sheetPage.waitForTimeout(150);
    const f = path.join(dir, `strip-${k / 8 + 1}.jpg`); await sheetPage.screenshot({ path: f, fullPage: true, type: 'jpeg', quality: 82 });
    console.log(f, cells.slice(k, k + 8).map(c => c.t).join(' '));
  }
  console.log(`slowest seek ${slow.toFixed(1)} ms`);
} else if (args[0] === '--uniq') {
  const t = Number(args[1]); const seen = new Map(); const rep = [];
  for (let i = 0; i < 12; i++) { const { buf } = await shot(t + i / 30); const h = createHash('md5').update(buf).digest('hex'); if (seen.has(h)) rep.push(`${(t + i / 30).toFixed(3)} = ${seen.get(h)}`); else seen.set(h, (t + i / 30).toFixed(3)); }
  console.log(rep.length ? 'repeated frames: ' + rep.join(', ') : '12 frames all differ');
} else {
  const dir = path.join(process.env.OUT || path.join(HERE, 'out'), 'frames'); mkdirSync(dir, { recursive: true });
  for (const a of args) { const t = Number(a); const { buf, ms } = await shot(t); const f = path.join(dir, `${t.toFixed(2)}.jpg`); writeFileSync(f, buf); console.log(f, `${ms.toFixed(1)} ms`); }
}
if (errors.length) console.log('errors:\n' + errors.join('\n'));
await browser.close(); server.close();
