// Records the HTML stage of "A Month of Content" frame by frame: a static server on the stage folder, Playwright's
// Chromium at 1920 × 1080, window.__stage.seek(t) per frame (the stage is a pure function of t, so nothing plays in
// real time and nothing can drop a frame). Same idea as tools/lesson-video.ts, standalone so src/ and tools/ stay
// untouched (the API restarts on their .ts files).
//
//   node showcases/videos/month-of-content/record.mjs frames <t> [t…]            [--stage dir] [--out dir] [--scale 1|2]
//   node showcases/videos/month-of-content/record.mjs strip [--every 1.5] [--from s] [--to s]   (contact sheets + words said)
//   node showcases/videos/month-of-content/record.mjs video [--from s] [--to s] [--fps 30] [--scale 1|2] [--audio track.wav]
//   node showcases/videos/month-of-content/record.mjs check [--from s] [--to s]   (determinism + console errors + text below 18 px)
//
// --stage defaults to ./stage beside this file; --out to renders/month-of-content/<stage folder name>/.
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { chromium } from 'playwright';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../../..');
const argv = process.argv.slice(2);
const mode = argv[0];
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const nums = argv.slice(1).filter((a, i, all) => /^\d+(\.\d+)?$/.test(a) && !(all[i - 1] ?? '').startsWith('--')).map(Number);
const STAGE = path.resolve(opt('stage', path.join(HERE, 'stage')));
const OUT = path.resolve(opt('out', path.join(ROOT, 'renders/month-of-content', path.basename(STAGE))));
const SCALE = Number(opt('scale', '1'));
mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  if (req.url === '/favicon.ico') { res.writeHead(204); return res.end(); }
  const p = path.join(STAGE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(STAGE) || !existsSync(p) || statSync(p).isDirectory()) {
    const idx = path.join(p, 'index.html');
    if (existsSync(idx)) { res.writeHead(200, { 'content-type': 'text/html' }); return createReadStream(idx).pipe(res); }
    res.writeHead(404); return res.end('not found');
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

// The studio's render browser (tools/browser-path.ts): Google Chrome, else CHROME_PATH, else Playwright's own.
const CHROME = process.env.CHROME_PATH ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const browser = await chromium.launch({ executablePath: CHROME, args: ['--font-render-hinting=none', '--disable-lcd-text', '--force-color-profile=srgb'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: SCALE });
const errors = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
await page.goto(base + 'index.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.__stage && window.__stage.duration > 0, null, { timeout: 20000 });
await page.evaluate(async () => { await (window.__stage.ready ?? Promise.resolve()); await document.fonts.ready; });
const DUR = await page.evaluate(() => window.__stage.duration);
// one throwaway frame: the first screenshot after load can differ (raster warm-up)
await page.evaluate(() => window.__stage.seek(0)); await page.screenshot();
const from = Number(opt('from', '0')), to = Math.min(Number(opt('to', String(DUR))), DUR);
const timeline = existsSync(path.join(STAGE, 'timeline.json')) ? JSON.parse(readFileSync(path.join(STAGE, 'timeline.json'), 'utf8')) : null;

async function seek(t) {
  await page.evaluate(async t => {
    window.__stage.seek(t);
    const imgs = [...document.images].filter(i => !i.complete);
    await Promise.all(imgs.map(i => i.decode().catch(() => {})));
  }, t);
}
const shot = (type = 'jpeg') => page.screenshot({ type, ...(type === 'jpeg' && { quality: 92 }) });
const tag = t => t.toFixed(2).padStart(6, '0');

function wordsNear(t, span) {
  if (!timeline) return '';
  const ws = timeline.scenes.flatMap(s => s.words).filter(([, a, b]) => b >= t - span / 2 && a <= t + span / 2);
  return ws.map(([w, a]) => (a <= t ? w : `<i>${w}</i>`)).join(' ');
}

if (mode === 'frames') {
  for (const t of nums) { await seek(t); const f = path.join(OUT, `${tag(t)}.png`); writeFileSync(f, await shot('png')); console.log(f); }
} else if (mode === 'strip') {
  const every = Number(opt('every', '1.5')), times = [];
  for (let t = from; t <= to + 1e-6; t += every) times.push(Math.round(t * 100) / 100);
  const frames = [];
  for (const t of times) { await seek(t); frames.push({ t, img: (await shot()).toString('base64'), words: wordsNear(t, every) }); }
  const sheet = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  for (let i = 0; i < frames.length; i += 8) {
    const chunk = frames.slice(i, i + 8);
    const scene = t => timeline?.scenes.find(s => t >= s.start && t < s.end)?.id ?? '';
    await sheet.setContent(`<body style="margin:0;background:#222;font:15px -apple-system,Helvetica;color:#eee;width:1920px">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:10px">${chunk.map(f => `<div>
      <img src="data:image/jpeg;base64,${f.img}" style="width:945px;display:block">
      <div style="padding:5px 2px 2px"><b>${f.t.toFixed(2)} s</b> <span style="color:#9c9">${scene(f.t)}</span> · ${f.words || '<span style="color:#888">(no words)</span>'}</div></div>`).join('')}</div></body>`);
    const f = path.join(OUT, `strip-${Math.floor(i / 8) + 1}.jpg`);
    writeFileSync(f, await sheet.screenshot({ type: 'jpeg', quality: 85, fullPage: true }));
    console.log(f);
  }
} else if (mode === 'check') {
  // 1) the same time twice gives the same picture; 2) 12 frames 1/30 s apart all differ (nothing frozen);
  // 3) visible text rendered smaller than 18 px; 4) console errors.
  const step = Number(opt('every', '3')), report = [];
  for (let t = from; t <= to; t += step) {
    await seek(t); const a = createHash('md5').update(await shot('png')).digest('hex');
    await seek(t + 7.77 > to ? from : t + 7.77); await seek(t); const b = createHash('md5').update(await shot('png')).digest('hex');
    const hs = [];
    for (let k = 0; k < 12; k++) { await seek(t + k / 30); hs.push(createHash('md5').update(await shot()).digest('hex')); }
    const repeats = hs.length - new Set(hs).size;
    await seek(t);
    const small = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll('body *')) {
        if (!el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        if (r.width < 1 || r.height < 1 || r.right < 0 || r.bottom < 0 || r.left > 1920 || r.top > 1080) continue;
        if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) continue;
        let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity);
        if (o < 0.25) continue;
        const m = new DOMMatrix(getComputedStyle(el).transform === 'none' ? undefined : undefined);
        const px = parseFloat(cs.fontSize) * (r.height / (el.offsetHeight || r.height));
        if (px < 18) out.push(`${Math.round(px)}px "${el.textContent.trim().slice(0, 40)}"`);
      }
      return out.slice(0, 6);
    });
    report.push(`${t.toFixed(2)} s: ${a === b ? 'deterministic' : 'NOT DETERMINISTIC'} · ${repeats ? `${repeats} repeated of 12 (frozen?)` : '12/12 differ'}${small.length ? ` · small text: ${small.join(', ')}` : ''}`);
  }
  const text = `# check ${path.basename(STAGE)} ${from}–${to} s\n\n${report.join('\n')}\n\nconsole: ${errors.length ? '\n' + errors.join('\n') : 'clean'}\n`;
  writeFileSync(path.join(OUT, 'check.md'), text); console.log(text);
} else if (mode === 'video') {
  const fps = Number(opt('fps', '30')), audio = opt('audio');
  const file = path.join(OUT, `${path.basename(STAGE)}-${from}-${to}.mp4`);
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-'];
  if (audio) args.push('-ss', String(from), '-t', String(to - from), '-i', audio);
  args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'medium', '-r', String(fps));
  if (audio) args.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
  args.push(file);
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round((to - from) * fps);
  for (let i = 0; i < n; i++) {
    await seek(from + i / fps);
    if (!ff.stdin.write(await shot())) await new Promise(r => ff.stdin.once('drain', r));
    if (i % (fps * 5) === 0) process.stdout.write(`\r${(from + i / fps).toFixed(1)} s / ${to.toFixed(1)} s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log(`\n${file}`);
} else {
  console.log('modes: frames <t…> | strip | video | check'); process.exitCode = 1;
}
if (errors.length && mode !== 'check') console.log(`console:\n${errors.slice(0, 10).join('\n')}`);
await browser.close(); server.close();
