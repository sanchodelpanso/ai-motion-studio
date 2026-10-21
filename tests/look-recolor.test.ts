import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colorMapper, normalizePalettes, paletteColors, recolorCode, recolorSketch } from '../src/looks/recolor.ts';

const style = `/* recipe */
const P = {
  bg: '#F2EFE6',      // paper
  ink: '#111111',     // type and rules
  line: '#111',       // outlines
  accent: '#E3241B',  // the one thing that matters
};
function shade(c) { c.fillStyle = '#C91F17'; c.strokeStyle = 'rgba(17, 17, 17, 0.4)'; c.fillStyle = '#E3241B80'; }`;

test('reads the palette: one entry per colour, with every name and role', () => {
  const colors = paletteColors(style);
  assert.deepEqual(colors.map(c => c.hex), ['#F2EFE6', '#111111', '#E3241B']);
  assert.deepEqual(colors[1].names, ['ink', 'line']);
  assert.equal(colors[1].role, 'type and rules; outlines');
});

test('recolours P, its shorthand, rgba and alpha hex, and moves an unlisted shade with its nearest colour', () => {
  const map = { '#F2EFE6': '#0B0B10', '#111111': '#F5F5F5', '#E3241B': '#2E7DFF' };
  const out = recolorSketch({ style, scenes: { a: "c.fillStyle = P.accent; c.fillStyle = '#e3241b';" } }, map);
  assert.match(out.style, /bg: '#0B0B10'/);
  assert.match(out.style, /line: '#F5F5F5'/);
  assert.match(out.style, /rgba\(245, 245, 245, 0.4\)/);
  assert.match(out.style, /#2E7DFF80/);
  assert.match(out.scenes.a, /'#2E7DFF'/);
  // The darker red becomes a darker blue, not left red.
  const shaded = /fillStyle = '(#[0-9A-F]{6})'; c.strokeStyle/.exec(out.style)![1];
  const [r, , b] = [1, 3, 5].map(i => parseInt(shaded.slice(i, i + 2), 16));
  assert.ok(b > r, `${shaded} should be blue`);
});

test('a swap does not chain: ink and paper trade places', () => {
  const to = colorMapper({ '#FFFFFF': '#000000', '#000000': '#FFFFFF' });
  assert.equal(recolorCode("a='#FFFFFF'; b='#000000'", to), "a='#000000'; b='#FFFFFF'");
});

test('keeps palettes that map most colours, filling the rest with the original', () => {
  const colors = paletteColors(style);
  const got = normalizePalettes({ palettes: [
    { name: 'Night', mood: 'dark', colors: { '#F2EFE6': '#101010', '#111111': '#EEEEEE' } },
    { name: 'Thin', colors: { '#F2EFE6': '#101010' } },
    { colors: {} },
  ] }, colors);
  assert.equal(got.length, 1);
  assert.deepEqual(got[0].colors, { '#F2EFE6': '#101010', '#111111': '#EEEEEE', '#E3241B': '#E3241B' });
});

test('reads entries that share a line', () => {
  const colors = paletteColors(`const P = {\n  bg: '#0A140D', bg2: '#121F16', ink: '#F2F5EE', // ground and type\n  live: '#39FF6A'\n};`);
  assert.deepEqual(colors.map(c => c.hex), ['#0A140D', '#121F16', '#F2F5EE', '#39FF6A']);
  assert.equal(colors[2].role, 'ground and type');
});
