// The arithmetic of a mosaic, kept apart from three.js so it can be checked on its own: where each cell
// sits, and what color and value each tile takes from its pixel.

export interface MosaicGrid { cols: number; rows: number; pitch: number; width: number; height: number }

/** At most this many tiles, so a mosaic stays one fast draw. */
export const MAX_TILES = 20_000;

/** cols × rows cells over `width`; rows 0 keeps the picture's proportions (height / width). */
export function mosaicGrid(cols: number, rows: number, width: number, aspect: number): MosaicGrid {
  const c = Math.max(1, Math.min(240, Math.round(cols)));
  let r = rows > 0 ? Math.round(rows) : Math.round(c * (aspect > 0 ? aspect : 1));
  r = Math.max(1, Math.min(240, r, Math.floor(MAX_TILES / c)));
  const pitch = width / c;
  return { cols: c, rows: r, pitch, width: c * pitch, height: r * pitch };
}

/** Center of cell (row, col), counted from the top left, in the mosaic's own space. */
export function cellCenter(grid: MosaicGrid, row: number, col: number): [number, number] {
  return [(col - (grid.cols - 1) / 2) * grid.pitch, ((grid.rows - 1) / 2 - row) * grid.pitch];
}

export interface Tile { color: [number, number, number]; value: number }

/**
 * Each cell's tile: its sRGB color (0-1) or, as grey, its brightness; and its value, the 0-255 brightness a
 * grayscale image stores for it.
 */
export function mosaicTiles(rgba: ArrayLike<number>, count: number, tone: 'color' | 'grey'): Tile[] {
  const tiles: Tile[] = [];
  for (let i = 0; i < count; i++) {
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    const value = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    tiles.push({ color: tone === 'grey' ? [value / 255, value / 255, value / 255] : [r / 255, g / 255, b / 255], value });
  }
  return tiles;
}

/** Digits that read on a tile: dark on light tiles, light on dark ones. */
export const inkFor = (value: number) => value > 140 ? '#23262b' : '#eceef0';

/** The picture fades out over the first half of `pixelate`, then the tiles rise and part over the second. */
export function pixelatePhases(pixelate: number) {
  const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return { picture: 1 - smooth(0, 0.5, pixelate), rise: smooth(0.5, 1, pixelate), digits: smooth(0.65, 1, pixelate) };
}
