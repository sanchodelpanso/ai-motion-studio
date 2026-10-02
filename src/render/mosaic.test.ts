import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_TILES, cellCenter, inkFor, mosaicGrid, mosaicTiles, pixelatePhases } from './mosaic.ts';

test('a mosaic grid keeps the picture proportions, and cells are counted from the top left', () => {
  const g = mosaicGrid(24, 0, 3.44, 1.29);
  assert.equal(g.cols, 24);
  assert.equal(g.rows, 31);
  assert.ok(Math.abs(g.pitch - 3.44 / 24) < 1e-9);
  assert.deepEqual(cellCenter(g, 0, 0).map(v => +v.toFixed(4)), [+(-11.5 * g.pitch).toFixed(4), +(15 * g.pitch).toFixed(4)]);
  assert.deepEqual(cellCenter(g, 15, 11.5).map(v => +v.toFixed(9)), [0, 0]);
  assert.equal(mosaicGrid(240, 240, 1, 1).rows * 240 <= MAX_TILES, true, 'capped to stay one fast draw');
});

test('each tile takes its pixel color or brightness, and its value is that brightness', () => {
  const rgba = [255, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255];
  const color = mosaicTiles(rgba, 3, 'color');
  assert.deepEqual(color.map(t => t.value), [76, 0, 255]);
  assert.deepEqual(color[0].color, [1, 0, 0]);
  assert.deepEqual(mosaicTiles(rgba, 3, 'grey')[0].color.map(v => +v.toFixed(3)), [0.298, 0.298, 0.298]);
  assert.equal(inkFor(30), '#eceef0');
  assert.equal(inkFor(220), '#23262b');
});

test('pixelate fades the picture first, then raises the tiles', () => {
  assert.deepEqual(pixelatePhases(0), { picture: 1, rise: 0, digits: 0 });
  assert.equal(pixelatePhases(0.5).picture, 0);
  assert.equal(pixelatePhases(0.5).rise, 0);
  assert.deepEqual(pixelatePhases(1), { picture: 0, rise: 1, digits: 1 });
});
