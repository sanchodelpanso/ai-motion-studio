// Draws the whole stage every <step> seconds and lists every moment that throws (a cue word no longer said blanks a scene).
//   node scripts/ai-music/schematic/scan.mjs [step=0.5] [t0=0] [t1=end]
import { chromium } from '../../../node_modules/playwright/index.mjs';
const step = Number(process.argv[2] ?? .5), t0 = Number(process.argv[3] ?? 0), t1 = Number(process.argv[4] ?? 1e9), base = process.env.STUDIO || 'http://127.0.0.1:5173';
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(`${base}/scripts/ai-music/schematic/index.html`);
await p.waitForFunction(() => !!window.__stage); await p.evaluate(() => window.__stage.ready);
const r = await p.evaluate(async ([step, t0, t1]) => {
  const out = new Map(), D = Math.min(t1, window.__stage.duration); let n = 0;
  for (let t = t0; t < D; t += step) { n++; try { window.__stage.seek(t); } catch (e) { const k = e.message; const v = out.get(k) ?? [t, t]; v[1] = t; out.set(k, v); } if (n % 20 === 0) await new Promise(r => setTimeout(r)); }
  return { n, D, bad: [...out] };
}, [step, t0, t1]);
console.log(`${r.n} frames, ${t0}–${r.D} s: ${r.bad.length ? 'ERRORS' : 'no errors'}`); for (const [m, [a, z]] of r.bad) console.log(`  ${a.toFixed(1)}–${z.toFixed(1)} s: ${m}`);
await b.close(); process.exit(r.bad.length ? 1 : 0);
