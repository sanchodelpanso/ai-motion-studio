// Phase 0's proof (docs/motion-graph-plan.md, MG-17): a scene lifted into the motion graph draws the same pixels as
// its legacy drawing. Its clips are solved on the voice and checked against the windows baked into the drawing,
// then both are drawn full size in headless Chrome at moments through the scene and compared pixel by pixel. The
// frames are saved to renders/mg-parity/<board>/<scene>/, with a diff where they differ.
//   npm run mg:parity [-- <board> <scene>] [--at 16.09,16.11]   (--at: compare at these moments instead)
import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ParityFrame, ParityInput } from '../src/mg/render-page.ts';
import { componentsSource } from '../src/mg/flat.ts';
import { animaticSource, transitionOf } from '../src/storyboard/animatic.ts';
import { readyAssets } from '../src/storyboard/assets.ts';
import { eventKey } from '../src/storyboard/sync.ts';
import { durationOf } from '../src/storyboard/types.ts';
import { componentsOf, lookCodeOf, readMotion, timingOf } from '../tools/motion/store.ts';
import { RENDERS_DIR } from '../tools/paths.ts';
import { readStoryboard } from '../tools/storyboard-store.ts';
import { ensureStudio } from '../tools/studio-server.ts';

const args = process.argv.slice(2), atFlag = args.indexOf('--at');
const asked = atFlag >= 0 ? args.splice(atFlag, 2)[1].split(',').map(Number).filter(Number.isFinite) : null;
const [board = 'every-ai-model-explained-2', sceneId = 'nvidia-drop'] = args;
const doc = await readStoryboard(board), motion = await readMotion(board);
if (!motion?.sequences[sceneId]) throw new Error(`storyboards/motion/${board}.json has no sequence for "${sceneId}".`);
// (a lifted scene is compared with its drawing in the board's own look)
const look = doc.looks2d?.find(l => l.id === motion.look), scene = doc.scenes.find(s => s.id === sceneId);
const drawn = look?.scenes[sceneId]?.code;
if (!look || !scene || !drawn) throw new Error(`"${sceneId}" has no legacy drawing in the board's look ${JSON.stringify(motion.look)} to compare with.`);
const seq = motion.sequences[sceneId], d = durationOf(scene), transition = transitionOf(scene);

// 1. Time: every clip's window, solved on the voice, against the windows voice sync baked into the drawing.
const timing = timingOf(doc, motion, sceneId);
const baked = new Map([...drawn.matchAll(/\['(\d+,\d+)', \[([\d.]+), ([\d.]+)\]\]/g)].map(m => [m[1], [+m[2], +m[3]]]));
const off = [...timing.laid].filter(([id, w]) => {
  const want = baked.get(eventKey(w[0], w[1])) ?? w, got = timing.solved.get(id)!;
  return want[0] !== got[0] || want[1] !== got[1];
});
console.log(`Timing: ${timing.laid.size} clips, ${baked.size} windows baked into the drawing; ${off.length ? `${off.length} differ: ${off.map(([id]) => id).join(', ')}` : 'every clip plays in the window the drawing does'}.${timing.dropped.length ? ` Dropped: ${timing.dropped.map(x => `${x.moment} (${x.why})`).join('; ')}.` : ''}`);

// 2. Pixels: the midpoint of every moment's span, where things move, and moments evenly through the scene.
const spans = new Map<string, [number, number]>();
for (const c of seq.clips) {
  const [a, b] = timing.solved.get(c.id)!, id = c.moment ?? c.id, s = spans.get(id);
  spans.set(id, s ? [Math.min(s[0], a), Math.max(s[1], b)] : [a, b]);
}
const mids = [...spans.values()].map(([a, b]) => (a + b) / 2), even = Math.max(0, 20 - mids.length);
const times = asked ?? [...mids, ...Array.from({ length: even }, (_, i) => (i + .5) * d / even)].map(t => Math.round(t * 1000) / 1000).sort((a, b) => a - b);

const { defs, codes } = await componentsOf(board, motion);
const input: ParityInput = {
  legacy: animaticSource(look.style, drawn, transition).source,
  components: componentsSource(look.style, codes, (await lookCodeOf(doc, motion)).shared, transition),
  seq, defs, laid: [...timing.laid], solved: [...timing.solved], d, times, assets: readyAssets(doc),
};

const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url = await ensureStudio(), { chromium } = await import('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined) });
let frames: ParityFrame[];
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 } }), errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${url}/mg-render.html`);
  await page.waitForFunction(() => window.__mg?.ready === true, null, { timeout: 60_000 }).catch(() => { throw new Error(`The motion graph render page did not start. ${errors.join('; ')}`); });
  // (passed as plain JSON: Playwright's types for a value this deep do not resolve)
  frames = await page.evaluate(i => window.__mg!.parity(JSON.parse(i) as ParityInput), JSON.stringify(input));
} finally {
  await browser.close();
}

const out = path.join(RENDERS_DIR, 'mg-parity', board, sceneId);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const save = (name: string, data: string) => writeFile(path.join(out, name), Buffer.from(data.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
const PX = 1600 * 900;
for (const f of frames) {
  const at = f.t.toFixed(3).padStart(6, '0');
  await save(`${at}-legacy.jpg`, f.legacy);
  await save(`${at}-graph.jpg`, f.graph);
  if (f.diff) await save(`${at}-diff.png`, f.diff);
  console.log(`${f.t.toFixed(3).padStart(7)} s  ${f.error ? `error: ${f.error}` : `${String(f.differ).padStart(7)} px differ (${(f.differ / PX * 100).toFixed(2)}%), at most ${f.max}/255${f.noise ? `; the legacy drawing itself differs by ${f.noise} px between two draws` : ''}`}`);
}
const worst = Math.max(...frames.map(f => f.differ)), bad = frames.filter(f => f.error || f.differ);
console.log(`\n${frames.length} frames at 1:1, ${bad.length ? `${bad.length} differ (the most: ${worst} px, ${(worst / PX * 100).toFixed(2)}%)` : 'all identical'}. Frames: ${path.relative(process.cwd(), out)}`);
process.exit(bad.length || off.length ? 1 : 0);
