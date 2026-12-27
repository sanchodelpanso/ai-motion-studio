// Two takes of the same stage, side by side at the same times, with the words said under each pair.
//
//   node showcases/videos/month-of-content/compare.mjs <stageA> <stageB> [--every 2.5] [--from s] [--to s] [--labels A,B]
//
// Frames come from record.mjs (same server, same Chrome), so both takes are rendered exactly as they record.
// Sheets go to renders/month-of-content/compare/compare-N.jpg, 4 pairs a sheet.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../../..');
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const [A, B] = argv.filter((a, i) => !a.startsWith('--') && !(argv[i - 1] ?? '').startsWith('--')).map(p => path.resolve(p));
const labels = opt('labels', `${path.basename(A)},${path.basename(B)}`).split(',');
const every = Number(opt('every', '2.5')), from = Number(opt('from', '0.5')), to = Number(opt('to', '45'));
const OUT = path.join(ROOT, 'renders/month-of-content/compare');
mkdirSync(OUT, { recursive: true });

const times = [];
for (let t = from; t <= to + 1e-6; t += every) times.push(Math.round(t * 100) / 100);
const tag = t => t.toFixed(2).padStart(6, '0');
for (const [stage, label] of [[A, labels[0]], [B, labels[1]]]) {
  execFileSync('node', [path.join(HERE, 'record.mjs'), 'frames', ...times.map(String), '--stage', stage, '--out', path.join(OUT, label)], { stdio: 'ignore' });
}

const tl = JSON.parse(readFileSync(path.join(A, 'timeline.json'), 'utf8'));
const words = t => tl.scenes.flatMap(s => s.words).filter(([, a, b]) => b >= t - every / 2 && a <= t + every / 2).map(([w, a]) => (a <= t ? w : `<i>${w}</i>`)).join(' ');
const scene = t => tl.scenes.find(s => t >= s.start && t < s.end)?.id ?? '';
const img = (label, t) => `data:image/png;base64,${readFileSync(path.join(OUT, label, `${tag(t)}.png`)).toString('base64')}`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
for (let i = 0; i < times.length; i += 4) {
  const chunk = times.slice(i, i + 4);
  await page.setContent(`<body style="margin:0;background:#222;font:15px -apple-system,Helvetica;color:#eee;width:1920px">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;padding:10px">
    <div style="font-weight:600;color:#9c9">${labels[0]}</div><div style="font-weight:600;color:#9c9">${labels[1]}</div>
    ${chunk.map(t => `<img src="${img(labels[0], t)}" style="width:945px;display:block"><img src="${img(labels[1], t)}" style="width:945px;display:block">
    <div style="grid-column:1/3;padding:0 2px 10px"><b>${t.toFixed(2)} s</b> <span style="color:#9c9">${scene(t)}</span> · ${words(t)}</div>`).join('')}
    </div></body>`);
  const f = path.join(OUT, `compare-${i / 4 + 1}.jpg`);
  writeFileSync(f, await page.screenshot({ type: 'jpeg', quality: 85, fullPage: true }));
  console.log(f);
}
await browser.close();
