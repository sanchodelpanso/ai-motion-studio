// Captures the Canvas reference frames of a frozen fixture: the same wrapper and fonts the library draws with, in
// headless Chromium at 1600 × 900. Every frame is captured twice in fresh pages, and the run fails if the bytes differ.
// Run: node --import tsx experiments/webgl-looks/capture-canvas.ts <fixture.json> [t1,t2,…]
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { animaticSource } from '../../src/storyboard/animatic.ts';

const [fixturePath, timesArg] = process.argv.slice(2);
if (!fixturePath) throw new Error('usage: capture-canvas.ts <fixture.json> [t1,t2,…]');
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));
const { width: W, height: H } = fixture.frame;
const times: number[] = timesArg ? timesArg.split(',').map(Number) : defaultTimes(fixture);
const root = process.cwd();
// The Chromium build cached on this machine (Playwright's own download for it is missing). CHROMIUM overrides it.
const chromiumPath = process.env.CHROMIUM
  ?? `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const fontCss = [
  'node_modules/@fontsource-variable/archivo/index.css',
  'node_modules/@fontsource-variable/dm-sans/index.css',
  'node_modules/@fontsource-variable/source-serif-4/index.css',
  'node_modules/@fontsource/dm-mono/400.css', 'node_modules/@fontsource/dm-mono/500.css',
  'node_modules/@fontsource/jetbrains-mono/400.css', 'node_modules/@fontsource/jetbrains-mono/500.css', 'node_modules/@fontsource/jetbrains-mono/700.css',
  'node_modules/@fontsource/roboto-condensed/700.css',
].map(p => `file://${path.join(root, p)}`);
const fontFaces = ['700 40px "Archivo Variable"', '600 28px "Archivo Variable"', '500 20px "JetBrains Mono"', '400 20px "JetBrains Mono"',
  '700 40px "DM Sans Variable"', '400 28px "DM Sans Variable"', '600 40px "Source Serif 4 Variable"', '400 28px "Source Serif 4 Variable"',
  '700 40px "Roboto Condensed"', '400 20px "DM Mono"', '500 20px "DM Mono"'];

/** The fixture's frame source, built exactly as the library builds it. */
const { source } = animaticSource(fixture.style, fixture.code, fixture.transition);

function defaultTimes(f: { duration: number; beats: [number, string][] }) {
  const beatTimes = f.beats.map(([t]) => t);
  const grid = [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25, 3.75, 4.25, 4.75, 5.25, 5.75, 6.25, 6.75];
  const all = [...beatTimes, ...grid, f.duration - 0.01].filter(t => t < f.duration);
  return [...new Set(all.map(t => Math.round(t * 100) / 100))].sort((a, b) => a - b);
}

function pageHtml() {
  const css = fontCss.map(href => `<link rel="stylesheet" href="${href}">`).join('\n');
  return `<!doctype html><html><head><meta charset="utf-8">${css}
<style>html,body{margin:0;background:#000}canvas{display:block}</style></head>
<body><canvas id="c" width="${W}" height="${H}"></canvas>
<script>
window.__ready = (async () => {
  const faces = ${JSON.stringify(fontFaces)};
  await Promise.all(faces.map(f => document.fonts.load(f)));
  await document.fonts.ready;
})();
// One fresh canvas per frame: Chrome moves a canvas from GPU to software raster after repeated readbacks, and the
// two rasterise differently. A new canvas, drawn once and read once, stays on the GPU path the player uses.
window.renderAt = (t) => {
  const make = new Function(${JSON.stringify(source)});
  const scene = make();
  const cv = document.createElement('canvas');
  cv.width = ${W}; cv.height = ${H};
  const c = cv.getContext('2d');
  scene.frame(c, t, ${fixture.duration});
  return cv.toDataURL('image/png');
};
</script></body></html>`;
}

async function renderAll(): Promise<{ frames: Map<number, Buffer>; browser: string }> {
  const browser = await chromium.launch({ executablePath: chromiumPath });
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    const dir = path.join(root, 'experiments/webgl-looks/.work');
    mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `canvas-${fixture.source.application}.html`);
    writeFileSync(file, pageHtml());
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`file://${file}`);
    await page.evaluate(() => (window as unknown as { __ready: Promise<void> }).__ready);
    const out = new Map<number, Buffer>();
    for (const t of times) {
      const url: string = await page.evaluate((tt: number) => (window as unknown as { renderAt: (t: number) => string }).renderAt(tt), t);
      out.set(t, Buffer.from(url.replace(/^data:image\/png;base64,/, ''), 'base64'));
    }
    if (errors.length) throw new Error(`page errors: ${errors.join('; ')}`);
    return { frames: out, browser: `chromium ${browser.version()}` };
  } finally {
    await browser.close();
  }
}

const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const run1 = await renderAll();
const run2 = await renderAll();
const first = run1.frames, second = run2.frames;
const outDir = path.join(root, 'experiments/webgl-looks/references', fixture.source.application);
mkdirSync(outDir, { recursive: true });
const rows: string[] = [];
let drift = 0;
for (const t of times) {
  const a = first.get(t)!, b = second.get(t)!;
  if (sha(a) !== sha(b)) drift++;
  const name = `t${t.toFixed(2).replace('.', '_')}.png`;
  writeFileSync(path.join(outDir, name), a);
  rows.push(`${t.toFixed(2)}\t${name}\t${sha(a).slice(0, 16)}\t${sha(a) === sha(b) ? 'repeat-ok' : 'REPEAT-DIFF'}`);
}
writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({
  fixture: fixture.id, hashes: fixture.hashes, frame: fixture.frame, times,
  captured: new Date().toISOString(), environment: run1.browser, executable: chromiumPath,
  raster: 'GPU-accelerated Canvas 2D: one fresh canvas per frame, read back once',
  repeatDrift: drift,
}, null, 1));
console.log(['time\tfile\tsha256\trepeat', ...rows].join('\n'));
if (drift) { console.error(`${drift} frames differ between two captures`); process.exit(1); }
