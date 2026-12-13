#!/usr/bin/env node
// Renders the 10-second look slice in headless Chrome: prepares slice-data.json from the stage 4 render pack and the
// stage 5 cast, serves the repo on a local port, draws every frame with scene.js and writes JPEGs, frame timings and
// an MP4 to renders/sandbox/rent-vs-buy/slice/.
//   node scripts/sandbox/rent-vs-buy/slice/render.mjs [--at 0,3,6.5,10] [--fps 30] [--w 1920 --h 1080]
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { values } from '../params.mjs';
import { metroFutures, pairInputs } from '../stage2.mjs';
import { simulateLives } from '../ledger.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../../..');
const a = process.argv.slice(2), arg = (n, d) => { const i = a.indexOf(`--${n}`); return i < 0 ? d : a[i + 1]; };
const fps = Number(arg('fps', 30)), W = Number(arg('w', 1920)), H = Number(arg('h', 1080));
const at = arg('at') ? arg('at').split(',').map(Number) : null;
const p = values({ stage: 4 });
const run = path.join(repo, 'renders/sandbox/rent-vs-buy', `stage4-seed${p.seed}`), out = path.join(repo, 'renders/sandbox/rent-vs-buy/slice');
fs.mkdirSync(path.join(out, 'frames'), { recursive: true });

// ---- data for the scene ----------------------------------------------------------------------------------------
const city = JSON.parse(fs.readFileSync(path.join(run, 'pack/detroit-city.json'), 'utf8'));
const pileAll = JSON.parse(fs.readFileSync(path.join(run, 'pack/detroit-pile.json'), 'utf8'));
const cast = JSON.parse(fs.readFileSync(path.join(repo, 'renders/sandbox/rent-vs-buy', `stage5-seed${p.seed}`, 'cast.json'), 'utf8'));
const tk = JSON.parse(fs.readFileSync(path.join(run, 'ticks/detroit.json'), 'utf8')), dates = tk.history.dates;
const YEARS = [2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010];
const keep = city.houses.map((h, k) => [h, k]).filter(([h]) => YEARS.includes(Number(h[0].slice(0, 4))));
const nF = city.frames.length, st = Buffer.from(city.state, 'base64'), br = Buffer.from(city.bright, 'base64');
const state = new Uint8Array(keep.length * nF), bright = new Uint8Array(keep.length * nF);
keep.forEach(([, k], i) => { state.set(st.subarray(k * nF, (k + 1) * nF), i * nF); bright.set(br.subarray(k * nF, (k + 1) * nF), i * nF); });
// The hero pair is cast story A (Detroit, bought in 2006, lost the house); it takes the lots of that month's pair.
const A = cast.pairs.find(x => x.story === 'A');
const heroIndex = keep.map(([h], i) => [h, i]).filter(([h]) => h[0] === A.startDate).map(([, i]) => i);
const inp = pairInputs(p, 'detroit', A.pairId, metroFutures('detroit', p)), res = simulateLives(inp.f, inp.pp, inp.life, inp.traits);
const brightOf = (nw, s, t) => { if (s === 0) return 0; const r = nw / inp.f.cpiRel[t] / res.S0; return r <= 0 ? 1 : Math.max(1, Math.min(255, Math.round(255 * (Math.log2(r) - p.brightLogMin) / (p.brightLogMax - p.brightLogMin)))); };
const heroSide = side => { const s = A.series.cast[side]; return { monthIndex0: dates.indexOf(A.startDate), state: s.state, bright: s.nw.map((v, t) => brightOf(v, s.state[t], t)) }; };
const pile = pileAll.piles.cohort['10'].gap100;
const data = {
  dates,
  city: { years: YEARS, houses: keep.map(([h]) => h), frames: nF, frameMonth0: dates.indexOf(city.frames[0]), state: Array.from(state), bright: Array.from(bright),
    heroIndex, hero: { buy: heroSide('buy'), rent: heroSide('rent') }, heroStart: dates.indexOf(A.startDate),
    monthIndex0: dates.indexOf(A.startDate), monthIndex1: dates.indexOf('2012-12') },
  pile: { edges: pile.edges, houses: pile.houses, title: 'YEAR 10', sub: 'buyer minus renter, Detroit' },
  source: { run: `stage4-seed${p.seed}`, cast: cast.run, hero: A.pairId },
};
fs.writeFileSync(path.join(out, 'slice-data.json'), JSON.stringify(data));

// ---- serve and draw ------------------------------------------------------------------------------------------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const f = path.join(repo, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(repo) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('console', m => { if (m.type() === 'error') console.log('page:', m.text()); });
page.on('pageerror', e => console.log('page error:', e.message));
await page.goto(`http://127.0.0.1:${port}/scripts/sandbox/rent-vs-buy/slice/index.html?headless&w=${W}&h=${H}`);
await page.waitForFunction(() => window.slice?.ready, null, { timeout: 120000 });
console.log('WebGL renderer:', await page.evaluate(() => window.slice.gl));
const times = at ?? Array.from({ length: Math.round(10 * fps) + 1 }, (_, i) => i / fps);
const ms = [], wall0 = Date.now();
for (const [i, t] of times.entries()) {
  const { draw, url } = await page.evaluate(tt => { const draw = window.slice.render(tt); return { draw, url: document.querySelector('canvas').toDataURL('image/jpeg', 0.92) }; }, t);
  ms.push(draw);
  fs.writeFileSync(path.join(out, 'frames', at ? `t${t.toFixed(2)}.jpg` : `${String(i).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close(); server.close();
const wallMs = (Date.now() - wall0) / times.length, sorted = [...ms].sort((x, y) => x - y), med = sorted[sorted.length >> 1];
fs.writeFileSync(path.join(out, 'timings.json'), JSON.stringify({ size: [W, H], frames: times.length, wallMsPerFrame: wallMs, medianDrawMs: med, maxDrawMs: sorted.at(-1), ms }, null, 1));
console.log(`${times.length} frames at ${W}×${H}: ${wallMs.toFixed(0)} ms a frame wall clock (draw + JPEG + save), draw median ${med.toFixed(0)} ms, worst ${sorted.at(-1).toFixed(0)} ms`);
if (!at) {
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(fps), '-i', path.join(out, 'frames/%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.join(out, 'slice.mp4')]);
  console.log(`Wrote ${path.relative(repo, path.join(out, 'slice.mp4'))}`);
}
