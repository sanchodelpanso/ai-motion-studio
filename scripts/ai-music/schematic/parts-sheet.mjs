// Contact sheet of the shared parts (scenes/parts.js): every part drawn once on the dark ground with its name under it.
//   node scripts/ai-music/schematic/parts-sheet.mjs   → scripts/ai-music/schematic/out/parts-sheet.jpg
import { chromium } from '../../../node_modules/playwright/index.mjs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const BASE = '/' + path.relative(ROOT, HERE);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml' };
const SW = 1920, SH = 2800;
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Archivo'; src: url('${BASE}/fonts/archivo-latin-wght-normal.woff2') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'JB Mono'; src: url('${BASE}/fonts/jetbrains-mono-latin-500-normal.woff2') format('woff2'); font-weight: 500; }
@font-face { font-family: 'JB Mono'; src: url('${BASE}/fonts/jetbrains-mono-latin-700-normal.woff2') format('woff2'); font-weight: 700; }
@font-face { font-family: 'Source Serif'; src: url('${BASE}/fonts/source-serif-4-latin-opsz-normal.woff2') format('woff2'); font-weight: 200 900; }
html, body { margin: 0; background: #111828; } canvas { display: block; }</style></head>
<body><canvas id="c" width="${SW}" height="${SH}"></canvas><script type="module">
import { g, bindCanvas, setSong, setSpectrum, loadImage, at, text, SCR, C } from '${BASE}/kit.js';
import { PROMPT } from '${BASE}/scenes/common.js';
import * as P from '${BASE}/scenes/parts.js';
const ctx = document.getElementById('c').getContext('2d'); bindCanvas(ctx);
const j = n => fetch('${BASE}/' + n).then(r => r.json());
const [song, spec] = await Promise.all([j('song.json'), j('spectrum.json')]); setSong(song); setSpectrum(spec);
for (const k of ['meta', 'google', 'openai', 'suno']) await loadImage(k, '/scenes/assets/ai-music/' + k + (k === 'suno' ? '-logo.png' : '-logo.svg'));
await document.fonts.load('700 20px "Archivo"'); await document.fonts.load('500 20px "JB Mono"'); await document.fonts.load('700 20px "JB Mono"'); await document.fonts.ready;
ctx.fillStyle = SCR.BG; ctx.fillRect(0, 0, ${SW}, ${SH});
const t = 3.3, CW = 480, CH = 400;
// [name, draw(fn in a 480 × 360 cell, origin top-left)]
const cells = [
  ['tokenChip', () => P.tokenChip(240, 180, '1,409', { w: 200, h: 84, size: 38 })],
  ['chipColumn (ids, hot=0)', () => P.chipColumn(240, 70, { w: 150, h: 56, pitch: 72, ids: [1409, 832, 1104, 1941], hot: 0, size: 26 })],
  ['tokenTape (writing, cursor)', () => P.tokenTape(30, 70, { cols: 14, cs: 30, n: 11.4, t, h: 40, pitch: 52 })],
  ['tokenTape (done, cursor=5)', () => P.tokenTape(30, 70, { cols: 14, cs: 30, n: 14, t, wob: false, cursor: 5 })],
  ['tableObj (far, a hot tile)', () => P.tableObj(30, 60, 420, { seed: 0, special: [{ c: 30, r: 22, v: P.shapeCurve(0, 22 * 64 + 30), hot: 1 }] })],
  ['tableObj (near, seed 1)', () => { g.save(); g.beginPath(); g.rect(10, 20, 460, 320); g.clip(); P.tableObj(-1500, -900, 5200, { seed: 1, special: [{ c: 19, r: 17, v: P.shapeCurve(1, 17 * 64 + 19), hot: 1 }] }); g.restore(); }],
  ['lensPanel', () => P.lensPanel(30, 120, 84, 110, 5, 0, 15 * 64 + 18, 1)],
  ['encoderIcon', () => P.encoderIcon(240, 180, 190, 300)],
  ['decoderBox (hot)', () => P.decoderBox(70, 20, 340, 330, { t, hot: 1 })],
  ['speaker', () => P.speaker(220, 180, 2, t)],
  ['sdim', () => P.sdim(50, 430, 150, '1 second', 1)],
  ['brackets', () => { g.fillStyle = '#16223A'; g.fillRect(120, 120, 240, 100); P.brackets(120, 240, 70, 270); }],
  ['plot · between · runner', () => { const a = P.shapeCurve(0, 5, 1, 120), b = P.shapeCurve(0, 77, 1, 120); P.between(a, b, 30, 180, 420, 200, 'rgba(255,90,72,.4)'); P.plot(b, 30, 180, 420, 200, { color: P.PALE, lw: 2.5 }); P.plot(a, 30, 180, 420, 200, { lw: 4 }); P.runner(a, 30, 180, 420, 200, .4); }],
  ['padlock (open .4)', () => P.padlock(240, 190, 1.6, SCR.TXT, .4)],
  ['modelCard (hot)', () => at(240, 190, .95, () => P.modelCard(0, 0, 'meta', 'MusicGen', '2023', { hot: 1 }))],
  ['songWave + songBar (×.25)', () => at(0, 0, .25, () => { P.songWave(P.C2.X0, P.C2.X1, P.C2.WY + 300, P.C2.HH); g.save(); g.translate(0, 300); P.songBar(1, 0); g.restore(); })],
  ['ribbonSq (tok .6) + brackets', () => { P.ribbonSq(80, 320, 180, 60, { tok: .6 }); P.brackets(80, 320, 120, 240); }],
  ['songStrip (u .7, sw .4)', () => P.songStrip(20, 80, 440, 200, { len: 5, u: .7, sw: .4, t })],
  ['book (×.32)', () => at(240, 40, .32, () => P.book({ cx: 0, top: 0, open: 1, fill: .8, t }))],
  ['alphabetStrip (×.4)', () => at(240, 150, .4, () => P.alphabetStrip(0, 0, t))],
  ['promptWords (emph 2, 3)', () => P.promptWords(140, 20, .56, { emph: [0, 0, 1, .6] })],
  ['bigCount', () => P.bigCount('9,000', 40, 200, 'guesses', { size: 120 })],
  ['wire (light .55)', () => { P.wire(40, 90, 440, 280, { light: .55 }); P.wire(40, 150, 440, 280, { p: .7, color: '#35507E' }); }],
  ['modelBox (busy .6)', () => P.modelBox(240, 180, 400, 280, { t, busy: .6 })],
  ['modelBox (hot, music model)', () => P.modelBox(240, 180, 300, 220, { t, hot: 1, busy: 1, name: 'music model' })],
  ['oddsOf + oddsBars (pick)', () => { const v = P.oddsOf(4, 96); P.oddsBars(v, 30, 320, 420, 250, { pick: P.oddsTop(v, 2)[1] }); }],
  ['decoderBig (tickHot 1–2)', () => P.decoderBig(20, 14, 440, 346, { t, tickHot: [0, 1, 1, 0, 0] })],
  ['sliceShapes · sliceSum', () => { P.sliceShapes.forEach((v, i) => P.plot(v, 30, 50 + i * 70, 180, 56, { color: '#7B9BD0', lw: 2.5 })); P.plot(P.sliceSum, 250, 160, 200, 150, { color: SCR.HOT }); }],
  ['camMix / camPath · settle · mmss', () => { const c = P.camMix({ cx: 0, cy: 0, z: 1 }, { cx: 100, cy: 50, z: 4 }, .5); text('camMix .5 → z ' + c.z.toFixed(2), 40, 150, { size: 26, fam: 'mono', color: SCR.TXT }); text('mmss(155) = ' + P.mmss(155), 40, 200, { size: 26, fam: 'mono', color: SCR.TXT }); }],
];
cells.forEach(([name, fn], i) => {
  const x = (i % 4) * CW, y = Math.floor(i / 4) * CH;
  g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, CW, CH); g.clip();
  g.strokeStyle = '#243049'; g.lineWidth = 1; g.strokeRect(.5, .5, CW - 1, CH - 1);
  try { fn(); } catch (e) { text('ERROR ' + e.message, 20, 200, { size: 18, color: '#FF5A48' }); console.error(name, e); }
  text(name, CW / 2, CH - 22, { size: 24, weight: 700, color: '#FFFFFF', align: 'center' });
  g.restore();
});
window.__done = true;
</script></body></html>`;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (u === '/__parts-sheet.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGE); }
  const f = path.join(ROOT, u);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try { statSync(f); res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: SW, height: SH } });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
await page.goto(`http://127.0.0.1:${server.address().port}/__parts-sheet.html`);
await page.waitForFunction(() => window.__done, null, { timeout: 60_000 }).catch(e => errors.push('timeout: ' + e));
mkdirSync(path.join(HERE, 'out'), { recursive: true });
const out = path.join(HERE, 'out', 'parts-sheet.jpg');
await page.screenshot({ path: out, type: 'jpeg', quality: 88 });
console.log(out);
if (errors.length) console.log('errors:\n' + errors.join('\n'));
await browser.close(); server.close();
