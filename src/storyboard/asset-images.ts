// The video's ready assets as pictures the 2D drawings can draw: the kit's pic() (src/storyboard/animatic.ts) reads
// them from globalThis.__ASSETS by id. A drawing is a pure function of time and cannot wait, so the pictures are
// loaded ahead, once per file, and whoever draws is told when more have arrived to draw again.
import { useEffect, useSyncExternalStore } from 'react';
import { readyAssets } from './assets.ts';
import type { AssetClip, AssetFile, StoryboardDoc } from './types.ts';

/** w × h is one frame's size when it is a clip: img is then the sheet of its frames. planes: a sliced photo's, back to front. */
interface Loaded { img: HTMLImageElement; w: number; h: number; clip?: AssetClip; planes?: { img: HTMLImageElement; depth: number }[]; tint(col: string): CanvasImageSource }

const files = new Map<string, Promise<Loaded | null>>();
let generation = 0;
const listeners = new Set<() => void>();

/** Bumped whenever the pictures pic() can draw change: part of any cache of drawn frames. */
export const assetGeneration = () => generation;
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** A picture, decoded, with one-colour versions of it made as they are asked for. */
function load(src: string, w: number, h: number, clip?: AssetClip): Promise<Loaded | null> {
  if (!files.has(src)) files.set(src, (async () => {
    const img = new Image();
    img.decoding = 'async';
    img.src = `/${src}`;
    try { await img.decode(); } catch { console.warn(`[assets] ${src} does not load`); files.delete(src); return null; }
    const tints = new Map<string, HTMLCanvasElement>();
    return {
      img, w, h, ...(clip && { clip }),
      tint(col: string) {
        if (!tints.has(col)) {
          // Large enough to stay sharp at any size a frame draws it.
          const k = Math.min(4, 1600 / Math.max(w, h)), canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) });
          const c = canvas.getContext('2d')!;
          c.drawImage(img, 0, 0, canvas.width, canvas.height);
          c.globalCompositeOperation = 'source-in';
          c.fillStyle = col;
          c.fillRect(0, 0, canvas.width, canvas.height);
          tints.set(col, canvas);
        }
        return tints.get(col)!;
      },
    };
  })());
  return files.get(src)!;
}

/** A picture with its planes, when it is a sliced photo (all of them, or the picture alone if one does not load). */
const sliced = new Map<string, Promise<Loaded | null>>();
function withPlanes(file: AssetFile): Promise<Loaded | null> {
  const base = load(file.src, file.width, file.height, file.clip);
  if (!file.planes?.length || file.clip) return base;
  const key = [file.src, ...file.planes.map(p => `${p.src}@${p.depth}`)].join('|');
  if (!sliced.has(key)) sliced.set(key, (async () => {
    const [it, ...planes] = await Promise.all([base, ...file.planes!.map(p => load(p.src, file.width, file.height))]);
    if (!it) return null;
    return planes.every(Boolean) ? { ...it, planes: planes.map((p, i) => ({ img: p!.img, depth: file.planes![i].depth })) } : it;
  })());
  return sliced.get(key)!;
}

/** Load the storyboard's ready assets and make them the ones pic() draws; resolves once all that can load have. */
export async function loadAssetImages(doc: Pick<StoryboardDoc, 'assets'>): Promise<void> {
  const ready = readyAssets(doc);
  const loaded = await Promise.all(ready.map(a => withPlanes(a.file)));
  const next = Object.fromEntries(ready.flatMap((a, i) => loaded[i] ? [[a.id, loaded[i]]] : []));
  const now = (globalThis as { __ASSETS?: Record<string, Loaded> }).__ASSETS ?? {};
  const same = Object.keys(next).length === Object.keys(now).length && Object.entries(next).every(([id, v]) => now[id] === v);
  if (same) return;
  (globalThis as { __ASSETS?: Record<string, Loaded> }).__ASSETS = next;
  generation++;
  listeners.forEach(l => l());
}

/**
 * Keep pic()'s pictures to this storyboard's ready assets while it is open; returns the generation, which changes
 * when they do, so a frame drawn before a picture arrived is drawn again.
 */
export function useAssetImages(doc: Pick<StoryboardDoc, 'assets'>): number {
  const key = readyAssets(doc).map(a => `${a.id}:${a.file.src}:${a.file.planes?.map(p => p.src).join(',') ?? ''}`).join('|');
  useEffect(() => { loadAssetImages(doc).catch(() => undefined); }, [key]);
  return useAssetGeneration();
}

/** The generation of pic()'s pictures, for a drawing to draw again when more have arrived. */
export const useAssetGeneration = () => useSyncExternalStore(subscribe, assetGeneration);
