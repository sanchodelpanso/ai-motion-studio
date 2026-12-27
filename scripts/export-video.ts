// A storyboard exported to MP4 with no one at the app: the app's own export (src/storyboard/export-video.ts: every scene
// drawn frame by frame as the players draw it, motion-graph takes and 3D worlds included, encoded with WebCodecs and
// muxed with the voice-over by the API) run in headless Chrome on this checkout's dev server. Prints its progress.
//   npm run export:video -- <board> [--width 1920] [--fps 30] [--quality standard|high|draft] [--from s] [--to s] [--label name] [--review]
// --width is the frame's longer side: 1920 makes a vertical board 1080 × 1920. --no-voice leaves the voice-over and
// subtitles out, as a board with no words to say (a reel to music) always does.
import { existsSync } from 'node:fs';
import { ensureStudio } from '../tools/studio-server.ts';
import { readStoryboard } from '../tools/storyboard-store.ts';
import { frameOf, frameSize, isPause } from '../src/storyboard/types.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const bool = (name: string) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const width = Number(flag('--width') ?? 1920), fps = Number(flag('--fps') ?? 30), quality = flag('--quality') ?? 'standard';
const from = flag('--from'), to = flag('--to'), label = flag('--label'), review = bool('--review'), noVoice = bool('--no-voice');
const [board] = args;
if (!board) throw new Error('Usage: npm run export:video -- <board> [--width 1920] [--fps 30] [--quality standard] [--from s] [--to s] [--label name] [--review]');

const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const doc = await readStoryboard(board);
const [w, h] = frameSize(frameOf(doc), width), silent = noVoice || doc.scenes.every(s => s.narration.every(isPause));
const settings = {
  width: w, height: h, fps, from: Number(from ?? 0), to: Number(to ?? doc.duration),
  quality, shots3d: false, ...(silent ? { subtitles: false } : { subtitles: true, volume: 1 }), ...(doc.edit?.music?.length && { music: true }), label: label ?? `${board}${review ? '-review' : '-2d'}`, ...(review && { review: true }),
};
const url = await ensureStudio(), { chromium } = await import('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined), args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => console.log(`page error: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(`page ${m.type()}: ${m.text()}`); });
  await page.exposeFunction('__progress', (line: string) => console.log(`${new Date().toLocaleTimeString('en-GB')} ${line}`));
  await page.goto(`${url}/mg-render.html`);
  await page.waitForFunction(() => (window as unknown as { __mg?: { ready?: boolean } }).__mg?.ready === true, null, { timeout: 120_000 });
  console.log(`Exporting "${doc.title}" ${settings.from}–${settings.to.toFixed(1)} s at ${settings.width}×${settings.height}, ${fps} fps…`);
  // written as text, so the page runs it as it is (the TypeScript loader adds helpers a page does not have)
  const file = await page.evaluate(`(async () => {
    const { exportVideo } = await import('/src/storyboard/export-video.ts');
    const body = await (await fetch('/api/storyboards/' + encodeURIComponent(${JSON.stringify(board)}))).json();
    const doc = body.doc ?? body, settings = ${JSON.stringify(settings)};
    let last = 0;
    return exportVideo(doc, settings, { onProgress: p => { if (p.phase === 'muxing' || p.frame - last >= p.frames / 40) { last = p.frame; window.__progress(p.phase + ' ' + p.frame + '/' + p.frames + ' (' + p.fps.toFixed(1) + ' fps)'); } } });
  })()`) as { name: string; bytes: number };
  console.log(`Saved ${file.name} (${(file.bytes / 1e6).toFixed(1)} MB): renders/video/${file.name}`);
} finally { await browser.close(); }
process.exit(0);
