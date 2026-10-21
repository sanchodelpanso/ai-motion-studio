// Swapping a drawn look's palette without drawing it again. Every look's style opens with its palette, `const P = {…}`,
// and its scenes draw with P's names, so giving P other colours recolours the whole showcase at once. A colour written
// out anywhere else (in a helper, in a scene, as rgba()) follows too: one of P's own colours takes its new one, and any
// other is moved the way the nearest of P's colours moved (in Lab), so a darker shade of the accent stays a darker
// shade of the new accent. Used by the page to preview a palette at once, and by the API to keep one as a version.
import type { LookSpec } from '../storyboard/types.ts';

/** One of a palette's colours, as the style's P has it: every name it goes by, and what its comments say it is for. */
export interface PaletteColor { hex: string; names: string[]; role: string }

/** A palette proposed for a look: its name, its feel in a line, and each of P's colours (by its hex) with its new one. */
export interface LookPalette { name: string; mood?: string; colors: Record<string, string> }

/** Palettes proposed in one run. */
export const PALETTES_PROPOSED = 6;

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
const RGB = /rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(,\s*[\d.]+\s*)?\)/g;

/** A colour as #RRGGBB in capitals; null when it is not a hex colour. */
export function normHex(c: string): string | null {
  const m = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(c.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map(x => x + x).join('') : m[1];
  return `#${h.toUpperCase()}`;
}

/** Where the style's `const P = {` body is: start and end of what is between the braces. */
function paletteBlock(style: string): { start: number; end: number } | null {
  const m = /const\s+P\s*=\s*\{/.exec(style);
  if (!m) return null;
  let i = m.index + m[0].length, depth = 1;
  const start = i;
  while (i < style.length && depth) {
    if (style[i] === '{') depth++;
    else if (style[i] === '}') depth--;
    i++;
  }
  return depth ? null : { start, end: i - 1 };
}

/** The style's palette: each distinct colour of P with its names and roles, in the order P gives them. */
export function paletteColors(style: string): PaletteColor[] {
  const block = paletteBlock(style);
  if (!block) return [];
  const out = new Map<string, PaletteColor>();
  // Entries may share a line (bg: '#…', bg2: '#…'); a line's comment is the role of each entry on it.
  for (const line of style.slice(block.start, block.end).split('\n')) {
    const cut = line.indexOf('//'), code = cut < 0 ? line : line.slice(0, cut), role = cut < 0 ? '' : line.slice(cut + 2).trim();
    for (const m of code.matchAll(/([A-Za-z_$][\w$]*)\s*:\s*['"](#[0-9a-fA-F]{3,6})['"]/g)) {
      const hex = normHex(m[2]);
      if (!hex) continue;
      const c = out.get(hex) ?? { hex, names: [], role: '' };
      c.names.push(m[1]);
      if (role && !c.role.split('; ').includes(role)) c.role = c.role ? `${c.role}; ${role}` : role;
      out.set(hex, c);
    }
  }
  return [...out.values()];
}

type Lab = [number, number, number];
const rgbOf = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hexOf = (rgb: number[]) => `#${rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
const WHITE = [0.95047, 1, 1.08883];

function lab([r, g, b]: number[]): Lab {
  const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const xyz = [R * 0.4124 + G * 0.3576 + B * 0.1805, R * 0.2126 + G * 0.7152 + B * 0.0722, R * 0.0193 + G * 0.1192 + B * 0.9505].map((v, i) => v / WHITE[i]);
  const f = (t: number) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const [fx, fy, fz] = xyz.map(f);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function rgb([L, a, b]: Lab): number[] {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const inv = (t: number) => t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787;
  const [X, Y, Z] = [inv(fx), inv(fy), inv(fz)].map((v, i) => v * WHITE[i]);
  const lin = [X * 3.2406 + Y * -1.5372 + Z * -0.4986, X * -0.9689 + Y * 1.8758 + Z * 0.0415, X * 0.0557 + Y * -0.2040 + Z * 1.0570];
  return lin.map(v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055));
}

const dist = (p: Lab, q: Lab) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

/**
 * How every colour maps under a palette: P's own colours to their new ones, any other moved as the nearest of P's
 * moved. The map's keys are P's colours as #RRGGBB; colours it leaves out stay as they are.
 */
export function colorMapper(map: Record<string, string>): (hex: string) => string {
  const pairs = Object.entries(map).flatMap(([from, to]) => {
    const f = normHex(from), t = normHex(to);
    return f && t ? [{ from: f, to: t, fromLab: lab(rgbOf(f)), toLab: lab(rgbOf(t)) }] : [];
  });
  const exact = new Map(pairs.map(p => [p.from, p.to]));
  const cache = new Map<string, string>();
  return (hex: string) => {
    const h = normHex(hex);
    if (!h || !pairs.length) return hex;
    const hit = exact.get(h) ?? cache.get(h);
    if (hit) return hit;
    const l = lab(rgbOf(h));
    const near = pairs.reduce((a, b) => dist(b.fromLab, l) < dist(a.fromLab, l) ? b : a);
    const moved = hexOf(rgb([l[0] + near.toLab[0] - near.fromLab[0], l[1] + near.toLab[1] - near.fromLab[1], l[2] + near.toLab[2] - near.fromLab[2]]));
    cache.set(h, moved);
    return moved;
  };
}

/** Code with every colour in it (hex, with or without alpha, and rgb()/rgba()) mapped. */
export function recolorCode(code: string, to: (hex: string) => string): string {
  return code
    .replace(HEX, m => {
      const body = m.slice(1), alpha = body.length === 8 ? body.slice(6) : '';
      const mapped = to(`#${body.length === 8 ? body.slice(0, 6) : body}`);
      return mapped === m ? m : mapped + alpha;
    })
    .replace(RGB, (m, r, g, b, a) => {
      const mapped = to(hexOf([+r, +g, +b]));
      const [R, G, B] = rgbOf(mapped);
      return a ? `rgba(${R}, ${G}, ${B}${a.replace(/\s+$/, '')})` : `rgb(${R}, ${G}, ${B})`;
    });
}

/** A drawing (style and scenes) in a palette. */
export function recolorSketch<T extends { style: string; scenes: Record<string, string> }>(sketch: T, map: Record<string, string>): T {
  const to = colorMapper(map);
  return { ...sketch, style: recolorCode(sketch.style, to), scenes: Object.fromEntries(Object.entries(sketch.scenes).map(([id, code]) => [id, recolorCode(code, to)])) };
}

/** A spec's palette in a palette: its paper and inks moved the same way the drawing's colours are. */
export function recolorSpec(spec: LookSpec, map: Record<string, string>): LookSpec {
  if (!spec.palette) return spec;
  const to = colorMapper(map);
  return { ...spec, palette: { ...spec.palette, paper: to(spec.palette.paper), inks: spec.palette.inks.map(i => ({ ...i, color: to(i.color) })) } };
}

/** The palettes in a model's reply, each with every one of P's colours mapped (any it missed kept as it was). */
export function normalizePalettes(raw: unknown, colors: PaletteColor[]): LookPalette[] {
  const list = Array.isArray(raw) ? raw : Array.isArray((raw as { palettes?: unknown })?.palettes) ? (raw as { palettes: unknown[] }).palettes : [];
  return list.flatMap((p): LookPalette[] => {
    const o = p as { name?: unknown; mood?: unknown; colors?: unknown };
    const name = typeof o?.name === 'string' ? o.name.trim().slice(0, 60) : '';
    if (!name || !o.colors || typeof o.colors !== 'object') return [];
    const given = new Map(Object.entries(o.colors as Record<string, unknown>).flatMap(([k, v]) => {
      const f = normHex(k), t = typeof v === 'string' ? normHex(v) : null;
      return f && t ? [[f, t] as const] : [];
    }));
    const mapped = colors.filter(c => given.has(c.hex)).length;
    if (mapped < Math.ceil(colors.length / 2)) return [];
    const mood = typeof o.mood === 'string' ? o.mood.trim().slice(0, 160) : '';
    return [{ name, ...(mood && { mood }), colors: Object.fromEntries(colors.map(c => [c.hex, given.get(c.hex) ?? c.hex])) }];
  });
}

export const PALETTES_SYSTEM = `You are the colour director of a studio that makes short educational explainer videos. A look is already drawn; you propose other palettes for it. Each palette replaces every colour of the look, one for one, and the drawing is kept exactly as it is, so a palette works only if every colour still does its job.

Rules for every palette:
- Each colour keeps its role. The paper stays the ground; ink and line stay readable on it; the accent is still the one thing the eye goes to first; a warning still reads as a warning; inactive and dim colours stay quiet.
- Keep the look's contrast structure: colours that were near each other in lightness stay near; a colour that was much darker or lighter than the paper stays so. Text on paper and type on ink fills must stay legible.
- Colours that were the same family (shades of one hue) stay one family in the new palette.
- The palettes differ from each other and from the original: different hue families, temperatures and moods. Include at least one with the light and dark of the ground swapped (a light look made dark, or a dark one light) if the medium allows it, and at least one restrained, near-monochrome one with one accent.
- Keep the medium believable: a print look gets ink and paper colours a printer has, a screen look gets screen colours.

Reply with JSON only:
{"palettes": [{"name": "two or three words", "mood": "one short line on the feel", "colors": {"#ORIGINAL": "#NEW", …every colour listed, each once}}]}`;

export function palettesPrompt(r: { name: string; notes: string; colors: PaletteColor[]; had: LookPalette[]; ask?: string; count: number }): string {
  return [
    `## The look: ${r.name}\n${r.notes.trim()}`,
    `## Its colours\nEach is a colour of the drawing, the names the code gives it, and what it is for.\n${r.colors.map(c => `- ${c.hex} (${c.names.join(', ')})${c.role ? `: ${c.role}` : ''}`).join('\n')}`,
    r.had.length ? `## Already proposed\nDo not repeat these: ${r.had.map(p => `${p.name}${p.mood ? ` (${p.mood})` : ''}`).join('; ')}.` : '',
    `## Asked for\n${r.count} palettes, each mapping every one of the ${r.colors.length} colours above.${r.ask?.trim() ? ` The director wants: ${r.ask.trim()}` : ''}`,
  ].filter(Boolean).join('\n\n');
}
