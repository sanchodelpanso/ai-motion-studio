// Key-frame sheets of a storyboard for a visual review by another model, with no one at the app: the Export page's own
// (src/storyboard/frame-sheets.ts: per scene up to 16 frames where the picture changes, one if it holds still, as one
// JPEG, and narration.txt) run in headless Chrome on this checkout's dev server. In the 2D look the video is produced in.
//   npm run export:sheets -- <board> [--scene <id or number>] [--chapter <id>] [--scenes 3-9]
// With none of those, the whole video. Saved to renders/frame-sheets/<board>…-<date>/.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ensureStudio } from '../tools/studio-server.ts';
import { readStoryboard } from '../tools/storyboard-store.ts';
import { SHEETS_DIR } from '../tools/frame-sheets.ts';
import { pad2 } from '../src/storyboard/types.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const sceneArg = flag('--scene'), chapter = flag('--chapter'), span = flag('--scenes');
const [board] = args;
if (!board) throw new Error('Usage: npm run export:sheets -- <board> [--scene <id or number>] [--chapter <id>] [--scenes 3-9]');

const doc = await readStoryboard(board), last = doc.scenes.length - 1;
let first = 0, final = last, label = board;
if (sceneArg) {
  first = final = /^\d+$/.test(sceneArg) ? Number(sceneArg) - 1 : doc.scenes.findIndex(s => s.id === sceneArg);
  if (!doc.scenes[first]) throw new Error(`"${doc.title}" has no scene "${sceneArg}".`);
  label = `${board}-${pad2(first + 1)}-${doc.scenes[first].id}`;
} else if (chapter) {
  first = doc.scenes.findIndex(s => s.chapter === chapter); final = doc.scenes.findLastIndex(s => s.chapter === chapter);
  if (first < 0) throw new Error(`"${doc.title}" has no chapter "${chapter}" (${doc.chapters.map(c => c.id).join(', ')}).`);
  label = `${board}-ch-${chapter}`;
} else if (span) {
  [first, final] = span.split('-').map(v => Number(v) - 1);
  if (!(first >= 0 && final >= first && final <= last)) throw new Error(`Scenes run 1–${last + 1}.`);
  label = `${board}-${pad2(first + 1)}-${pad2(final + 1)}`;
}

const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url = await ensureStudio(), { chromium } = await import('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined), args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => console.log(`page error: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') console.log(`page error: ${m.text()}`); });
  await page.exposeFunction('__progress', (line: string) => console.log(`${new Date().toLocaleTimeString('en-GB')} ${line}`));
  await page.goto(`${url}/mg-render.html`);
  await page.waitForFunction(() => (window as unknown as { __mg?: { ready?: boolean } }).__mg?.ready === true, null, { timeout: 120_000 });
  console.log(`Key frames of "${doc.title}", scenes ${first + 1}–${final + 1}…`);
  const started = Date.now();
  // written as text, so the page runs it as it is (the TypeScript loader adds helpers a page does not have)
  const out = await page.evaluate(`(async () => {
    const { exportFrameSheets } = await import('/src/storyboard/frame-sheets.ts');
    const { videoInLook } = await import('/src/storyboard/sketches/index.ts');
    const body = await (await fetch('/api/storyboards/' + encodeURIComponent(${JSON.stringify(board)}))).json();
    const doc = body.doc ?? body;
    return exportFrameSheets(videoInLook(doc) ?? doc, ${JSON.stringify({ first, last: final, label })}, { onProgress: p => window.__progress('SC ' + String(p.scene).padStart(2, '0') + '/' + p.scenes + ' ' + p.id + ': ' + p.phase) });
  })()`) as { name: string; files: { name: string; bytes: number }[] };
  console.log(`${out.files.length - 1} sheets and narration.txt in ${((Date.now() - started) / 1000).toFixed(0)} s: ${path.relative(process.cwd(), path.join(SHEETS_DIR, out.name))}`);
} finally { await browser.close(); }
process.exit(0);
