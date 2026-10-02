import { test, expect, type Page } from '@playwright/test';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SCENES_DIR } from '../tools/scene-store.ts';
import { QUADRANTS } from './support/png.ts';

// A 2 × 2 picture of known colors (red, green / blue, white), rendered as an image, a crop, a mosaic and a
// texture, and read back pixel by pixel.
const SRC = 'refs/zz-pictures-spec.png';
// One worker for the whole file: the picture is written once and removed once, never while a test still loads it.
test.describe.configure({ mode: 'serial' });
const FILE = path.join(SCENES_DIR, SRC);
test.beforeAll(async () => { await mkdir(path.dirname(FILE), { recursive: true }); await writeFile(FILE, QUADRANTS); });
test.afterAll(async () => { await rm(FILE, { force: true }); });

type RGB = [number, number, number];
// A 4 × 4 picture square filling the height of a 640 × 360 frame, seen straight on.
const frame = (object: Record<string, unknown>) => ({
  version: 1, title: 'pictures', duration: 1,
  stage: { floor: false, background: '#000000', lighting: 'soft' },
  camera: { position: [0, 0, 7], lookAt: [0, 0, 0], fov: 32 },
  objects: [{ id: 'pic', ...object }], timeline: [],
});
const QUARTER = 4 / (2 * 7 * Math.tan(16 * Math.PI / 180)) * 360 / 4;
const points: Record<string, [number, number]> = {
  topLeft: [320 - QUARTER, 180 - QUARTER], topRight: [320 + QUARTER, 180 - QUARTER],
  bottomLeft: [320 - QUARTER, 180 + QUARTER], bottomRight: [320 + QUARTER, 180 + QUARTER], center: [320, 180],
};

async function pixels(page: Page, scene: ReturnType<typeof frame>): Promise<Record<string, RGB>> {
  return page.evaluate(async ([doc, at]) => {
    const [frame] = await window.__studio.renderFrames(doc as unknown as Parameters<typeof window.__studio.renderFrames>[0], [0], { width: 640, format: 'png' });
    const img = new Image();
    img.src = frame.image;
    await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    return Object.fromEntries(Object.entries(at).map(([name, [x, y]]) => [name, [...ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data.slice(0, 3)]]));
  }, [scene, points] as const) as Promise<Record<string, RGB>>;
}
// Filtering weights are quantized, so even a pixel's exact center can take a few percent of its neighbor.
const near = (actual: RGB, expected: RGB, tolerance = 16) => expect(actual.every((v, i) => Math.abs(v - expected[i]) <= tolerance), `${actual} ≈ ${expected}`).toBe(true);
/** Lit surfaces shade their color; the channel that leads still says which color it is. */
const leads = (actual: RGB, channel: 0 | 1 | 2) => expect(actual[channel] > Math.max(...actual.filter((_, i) => i !== channel)) + 40, `${actual} led by channel ${channel}`).toBe(true);

test.beforeEach(async ({ page }) => {
  await page.goto('/render.html');
  await page.waitForFunction(() => window.__studio?.ready === true);
});

test('an unlit image shows the picture exactly, and crop picks out part of it', async ({ page }) => {
  const shown = await pixels(page, frame({ type: 'image', src: SRC, width: 4, lit: false }));
  near(shown.topLeft, [255, 0, 0]);
  near(shown.topRight, [0, 255, 0]);
  near(shown.bottomLeft, [0, 0, 255]);
  near(shown.bottomRight, [255, 255, 255]);
  const cropped = await pixels(page, frame({ type: 'image', src: SRC, width: 4, lit: false, crop: [[0.5, 0], [1, 0.5]] }));
  // Only the green pixel is left; its center lands in the middle (points further out blend with the next pixel).
  near(cropped.center, [0, 255, 0]);
});

test('a mosaic colors each tile like its pixel, from the smooth picture to raised tiles', async ({ page }) => {
  for (const pixelate of [0, 1]) {
    const tiles = await pixels(page, frame({ type: 'mosaic', src: SRC, cols: 2, width: 4, pixelate }));
    leads(tiles.topLeft, 0);
    leads(tiles.topRight, 1);
    leads(tiles.bottomLeft, 2);
    expect(Math.min(...tiles.bottomRight), `${tiles.bottomRight} is white`).toBeGreaterThan(150);
  }
});

test('a texture wraps the picture onto a part', async ({ page }) => {
  const box = await pixels(page, frame({ type: 'shape', shape: 'box', size: [4, 4, 0.1], texture: SRC, color: '#ffffff' }));
  leads(box.topLeft, 0);
  leads(box.topRight, 1);
  leads(box.bottomLeft, 2);
});

test('a missing picture shows as an orange card, not as nothing', async ({ page }) => {
  const missing = await pixels(page, frame({ type: 'image', src: 'refs/zz-not-there.png', width: 4, height: 4, lit: false }));
  near(missing.center, [0xe8, 0x60, 0x3c], 20);
});
