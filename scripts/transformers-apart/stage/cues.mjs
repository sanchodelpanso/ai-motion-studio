// Runs every scene at many moments and lists what throws (a cue word that is not said, a wrong import): node scripts/transformers-apart/stage/cues.mjs [step s]
import { chromium } from '../../../node_modules/playwright/index.mjs';
const step = Number(process.argv[2] ?? 1.5);
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', e => console.log('page error:', String(e).slice(0, 500))); p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:5173/scripts/transformers-apart/stage/index.html');
const r = await p.evaluate(async step => {
  for (let i = 0; i < 100 && !window.__stage; i++) await new Promise(r => setTimeout(r, 100)); if (!window.__stage) return ['the stage did not start: ' + document.body.innerText.slice(0, 400)];
  await window.__stage.ready; const o = [];
  for (const S of window.__stage.scenes()) { const seen = new Set(); let n = 0, slow = 0; for (let t = S.start + .02; t < S.end; t += step) { const a = performance.now(); try { window.__stage.seek(t); n++; } catch (e) { const m = String(e.stack ?? e).split('\n').slice(0, 3).join(' | '); if (!seen.has(m)) { seen.add(m); o.push(`${S.id} +${(t - S.start).toFixed(1)}: ${m.slice(0, 420)}`); } } slow = Math.max(slow, performance.now() - a); } o.push(`${S.id.padEnd(22)} ${S.start.toFixed(1)}–${S.end.toFixed(1)}  ${n} frames ok${slow > 60 ? `, slowest ${slow.toFixed(0)} ms` : ''}`); }
  return o;
}, step);
console.log(r.join('\n')); await b.close();
