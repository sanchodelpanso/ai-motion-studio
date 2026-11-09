// A scene made in the motion graph, drawn: its clips solved on the voice, then its frames drawn by its components
// in the look, saved to renders/mg-frames/<board>/<scene>/ with a contact sheet of them.
//   npm run mg:frames -- <board> <scene> [--every 0.5] [--at 1,2.5] [--width 960]
// --width is the longer side of the board's frame (a vertical board's frames are tall).
import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Frame, FramesInput } from '../src/mg/render-page.ts';
import type { Frames3DInput } from '../src/mg/render3d-page.ts';
import { KIT_DEFS } from '../src/mg/kit.ts';
import { componentsSource } from '../src/mg/flat.ts';
import { transitionOf } from '../src/storyboard/animatic.ts';
import { readyAssets } from '../src/storyboard/assets.ts';
import { durationOf, frameOf, frameSize } from '../src/storyboard/types.ts';
import { codesFor, componentsOf, lookCodeOf, readMotion, scene3dLook, timingOf } from '../tools/motion/store.ts';
import { RENDERS_DIR } from '../tools/paths.ts';
import { readStoryboard } from '../tools/storyboard-store.ts';
import { ensureStudio } from '../tools/studio-server.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const at = flag('--at'), every = Number(flag('--every') ?? .5), width = Number(flag('--width') ?? 960);
const [board, sceneId] = args;
if (!board || !sceneId) throw new Error('Usage: npm run mg:frames -- <board> <scene> [--every 0.5] [--at 1,2.5] [--width 960]');
const doc = await readStoryboard(board), motion = await readMotion(board), scene = doc.scenes.find(s => s.id === motion?.sequences[sceneId]?.scene);
if (!motion?.sequences[sceneId] || !scene) throw new Error(`storyboards/motion/${board}.json has no sequence "${sceneId}".`);
const seq = motion.sequences[sceneId], d = durationOf(scene), timing = timingOf(doc, motion, sceneId);
console.log(`Timing: ${seq.clips.length} clips${timing.dropped.length ? `; dropped: ${timing.dropped.map(x => `${x.moment} (${x.why})`).join('; ')}` : ', every anchor kept'}.`);
for (const c of seq.clips) console.log(`  ${c.id.padEnd(14)} ${timing.laid.get(c.id)!.map(v => v.toFixed(3)).join('–').padEnd(14)} → ${timing.solved.get(c.id)!.map(v => v.toFixed(3)).join('–')}`);

const times = at ? at.split(',').map(Number) : Array.from({ length: Math.floor(d / every) + 1 }, (_, i) => Math.round(i * every * 1000) / 1000).filter(t => t <= d);
// a 3D take in its look as the players draw it: with the take's own turn of the look (and its overlay)
const { defs } = await componentsOf(board, motion), codes = await codesFor(board, motion, sceneId), look = seq.dim === '3d' ? { ...await lookCodeOf(doc, motion, seq.dim), ...await scene3dLook(doc, motion, seq) } : await lookCodeOf(doc, motion, seq.dim);
const input: FramesInput = {
  components: seq.dim === '3d' ? '' : componentsSource(look.style, codes, look.shared, transitionOf(scene)),
  seq, defs, laid: [...timing.laid], solved: [...timing.solved], d, times, assets: readyAssets(doc), width,
};

const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url = await ensureStudio(), { chromium } = await import('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined) });
let frames: Frame[], sheet: string;
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 } }), errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${url}/mg-render.html`);
  await page.waitForFunction(() => window.__mg?.ready === true, null, { timeout: 60_000 }).catch(() => { throw new Error(`The motion graph render page did not start. ${errors.join('; ')}`); });
  // (passed as plain JSON: Playwright's types for a value this deep do not resolve)
  // a 3D world (MG-19): built and drawn by Three.js in its 3D look, on its own clock as solved
  if (seq.dim === '3d') {
    const input3d: Frames3DInput = { style: look.style, labels: look.labels, codes: codes.filter(k => !(k.type in KIT_DEFS)), seq, defs, times, ...(([w, h]) => ({ width: w, height: h }))(frameSize(frameOf(doc), width)), frame: frameOf(doc) };
    const got = await page.evaluate(i => window.__mg3d!.frames(JSON.parse(i) as Frames3DInput), JSON.stringify(input3d));
    for (const f of got) if (!f.error) console.log(`  ${f.t.toFixed(2)} s drawn in ${f.ms.toFixed(1)} ms`);
    frames = got.map(f => ({ t: f.t, jpeg: f.jpeg, ...(f.error && { error: f.error }) }));
  } else frames = await page.evaluate(i => window.__mg!.frames(JSON.parse(i) as FramesInput), JSON.stringify(input));
  sheet = await page.evaluate(([fs, cols, tall]) => new Promise<string>(done => {
    const w = tall ? 225 : 400, h = tall ? 400 : 225, gap = 8, rows = Math.ceil(fs.length / cols), cv = document.createElement('canvas');
    cv.width = cols * (w + gap) + gap; cv.height = rows * (h + 24 + gap) + gap;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#1c1c1c'; c.fillRect(0, 0, cv.width, cv.height);
    c.font = '500 15px "DM Mono", monospace'; c.fillStyle = '#ddd';
    let left = fs.length;
    fs.forEach((f, i) => {
      const im = new Image();
      im.onload = () => {
        const x = gap + (i % cols) * (w + gap), y = gap + Math.floor(i / cols) * (h + 24 + gap);
        c.fillText(`${f.t.toFixed(2)} s`, x, y + 16); c.drawImage(im, x, y + 24, w, h);
        if (--left === 0) done(cv.toDataURL('image/jpeg', .85));
      };
      im.src = f.jpeg;
    });
  }), [frames.map(f => ({ t: f.t, jpeg: f.jpeg })), 6, frameOf(doc)[1] > frameOf(doc)[0]] as const);
} finally {
  await browser.close();
}

const out = path.join(RENDERS_DIR, 'mg-frames', board, sceneId);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const save = (name: string, data: string) => writeFile(path.join(out, name), Buffer.from(data.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
for (const f of frames) await save(`${f.t.toFixed(3).padStart(6, '0')}.jpg`, f.jpeg);
await save('sheet.jpg', sheet);
const errors = frames.filter(f => f.error);
for (const f of errors) console.log(`${f.t.toFixed(2)} s: ${f.error}`);
console.log(`${frames.length} frames${errors.length ? `, ${errors.length} with errors` : ''}. Frames and sheet.jpg: ${path.relative(process.cwd(), out)}`);
process.exit(errors.length ? 1 : 0);
