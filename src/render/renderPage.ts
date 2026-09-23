// Headless render surface. The MCP server and CLI drive this page with Playwright
// so Claude can look at the frames it authored.
import '@fontsource-variable/dm-sans';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/roboto-condensed/700.css';
import { compile, sample, sampleBase, type SceneDoc } from '../engine';
import { SceneRenderer, aspectSize } from './SceneRenderer';
import { loadFonts } from './text';

interface FrameOptions { width?: number; format?: 'png' | 'jpeg'; quality?: number }
interface StoryboardOptions { times?: number[]; count?: number; columns?: number; cellWidth?: number }

const canvas = document.createElement('canvas');
document.body.append(canvas);
const renderer = new SceneRenderer(canvas, { preserveDrawingBuffer: true });

async function prepare(doc: SceneDoc, width?: number) {
  const compiled = compile(doc);
  const [vw, vh] = aspectSize(compiled.stage);
  const w = Math.round(width ?? vw), h = Math.round(w * vh / vw);
  renderer.load(compiled);
  renderer.setSize(w, h, 1);
  // Model files load asynchronously; a frame captured before they arrive would show empty boxes.
  renderer.apply(sampleBase(compiled));
  await renderer.whenLoaded();
  return { compiled, w, h };
}

function frameAt(compiled: ReturnType<typeof compile>, t: number) {
  renderer.apply(sample(compiled, t));
  renderer.render();
}

const api = {
  ready: false,
  async renderFrames(doc: SceneDoc, times: number[], opts: FrameOptions = {}) {
    const { compiled } = await prepare(doc, opts.width);
    const type = opts.format === 'png' ? 'image/png' : 'image/jpeg';
    return times.map(t => { frameAt(compiled, t); return { time: Math.min(t, compiled.duration), image: canvas.toDataURL(type, opts.quality ?? 0.88) }; });
  },
  /** Several moments tiled into one image, each labeled with its time. */
  async renderStoryboard(doc: SceneDoc, opts: StoryboardOptions = {}) {
    const { compiled, w, h } = await prepare(doc, opts.cellWidth ?? 640);
    const count = Math.max(1, Math.min(16, opts.count ?? 6));
    const times = opts.times?.length ? opts.times.map(t => Math.min(Math.max(0, t), compiled.duration))
      : Array.from({ length: count }, (_, i) => +(compiled.contentEnd * (count === 1 ? 1 : i / (count - 1))).toFixed(2));
    const cols = Math.min(times.length, opts.columns ?? (times.length <= 4 ? 2 : 3));
    const rows = Math.ceil(times.length / cols), gap = 6;
    const sheet = document.createElement('canvas');
    sheet.width = cols * w + (cols + 1) * gap;
    sheet.height = rows * h + (rows + 1) * gap;
    const ctx = sheet.getContext('2d')!;
    ctx.fillStyle = '#111316';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    // Luminance is read back per cell, not over the whole sheet, so the gaps between cells cannot pass for
    // crushed blacks. Every fourth pixel is plenty to tell a flat scene from a blown-out one.
    let lum = 0, dark = 0, bright = 0, counted = 0;
    times.forEach((t, i) => {
      frameAt(compiled, t);
      const x = gap + (i % cols) * (w + gap), y = gap + Math.floor(i / cols) * (h + gap);
      ctx.drawImage(canvas, x, y, w, h);
      const { data } = ctx.getImageData(x, y, w, h);
      for (let p = 0; p < data.length; p += 16) {
        const l = (0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2]) / 255;
        lum += l; counted++;
        if (l < 0.02) dark++;
        else if (l > 0.98) bright++;
      }
      const label = `${i + 1} · ${t.toFixed(2)}s`;
      ctx.font = '600 18px "DM Mono", monospace';
      const lw = ctx.measureText(label).width + 16;
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(x, y, lw, 28);
      ctx.fillStyle = '#ffd7c7';
      ctx.fillText(label, x + 8, y + 20);
    });
    const exposure = counted
      ? { mean: +(lum / counted).toFixed(3), dark: +(dark / counted).toFixed(3), bright: +(bright / counted).toFixed(3) }
      : null;
    return { times, duration: compiled.duration, exposure, image: sheet.toDataURL('image/jpeg', 0.86) };
  },
};

declare global { interface Window { __studio: typeof api } }
window.__studio = api;
loadFonts().then(() => { api.ready = true; });
