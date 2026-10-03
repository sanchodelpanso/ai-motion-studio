// Looks grouped by palette, for filtering a library by colour: twelve groups of looks whose colours sit close
// together. Each group is named and seeded with looks that define it; any other look joins the group of the seed
// whose palette is nearest its own (paper and inks compared in Lab), so a new look is placed without a list
// being kept up to date. Change a seed list to move a look for good.
import type { LookSpec } from '../storyboard/types.ts';

export interface PaletteGroup { id: string; label: string; seeds: string[] }

export const PALETTE_GROUPS: PaletteGroup[] = [
  { id: 'black-line', label: 'Black · white line', seeds: ['black-white-schematics', 'redline-schematics'] },
  { id: 'black-metal', label: 'Black · warm metal', seeds: ['black-anodised', 'black-anodised-oxblood-brass'] },
  { id: 'navy', label: 'Navy blueprint', seeds: ['blueprint-v1', 'navy-pencil', 'redline-schematics-ultramarine-lime'] },
  { id: 'green-grey', label: 'Chalk on green-grey', seeds: ['navy-pencil-chalkboard', 'blueprint-v2'] },
  { id: 'cobalt', label: 'Cobalt on white', seeds: ['cobalt-cel', 'white-blue-isomentrics'] },
  { id: 'aged-paper', label: 'Aged paper · mustard', seeds: ['exploded-ink-axonometric', 'futuristic-v2'] },
  { id: 'mint', label: 'Mint · vermilion', seeds: ['minimal-low-poly-geometry', 'mint-maquette'] },
  { id: 'warm-orange', label: 'Warm grey · orange', seeds: ['clay-mascots', 'marker-wireframe', 'minimalistic-flat-ui', 'penil-drawing', 'sketch-blueprint-orange', 'minimalistic-tech', 'penil-drawing-cherry-sky'] },
  { id: 'sage-amber', label: 'Sage · olive · amber', seeds: ['retro-device-studio', 'futuristic-v1', 'retro-device-studio-olive-signal'] },
  { id: 'riso', label: 'Cream · two inks', seeds: ['two-ink-riso', 'two-ink-riso-teal-fluoro-pink', 'exploded-ink-axonometric-indigo-jade'] },
  { id: 'pastel', label: 'Pastel · lemon', seeds: ['clay-mascots-lavender-pistachio', 'minimalistic-flat-ui-lemon-charcoal'] },
  { id: 'stone-petrol', label: 'Sand · stone · petrol', seeds: ['mint-maquette-desert-petrol', 'architectural-decomposition'] },
];

type Lab = [number, number, number];

function lab(hex: string): Lab {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)];
  const f = (t: number) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const dist = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

type Palette = NonNullable<LookSpec['palette']>;

/**
 * How far apart two palettes look: every ink matched to the other's nearest, and the papers a third as much (light
 * papers are all alike; the inks tell looks apart). Of the weightings tried, it put the most looks back in their
 * own group with that group's seed list left out, 23 of 32: groups like "Cream · two inks" are as much a feel as a
 * colour, so the seed lists, not this, are what place a look for good.
 */
export function paletteDistance(a: Palette, b: Palette): number {
  const ia = a.inks.map(i => lab(i.color)), ib = b.inks.map(i => lab(i.color));
  const near = (from: Lab[], to: Lab[]) => from.length && to.length ? from.reduce((s, c) => s + Math.min(...to.map(t => dist(c, t))), 0) / from.length : 0;
  return dist(lab(a.paper), lab(b.paper)) / 3 + (near(ia, ib) + near(ib, ia)) / 2;
}

/** Each look's palette group: its own seed group, else the group of the nearest seed. */
export function paletteGroups(looks: { id: string; palette?: Palette }[]): Map<string, PaletteGroup> {
  const seedOf = new Map(PALETTE_GROUPS.flatMap(g => g.seeds.map(s => [s, g] as const)));
  const seeds = looks.filter(l => seedOf.has(l.id) && l.palette);
  const out = new Map<string, PaletteGroup>();
  for (const l of looks) {
    const own = seedOf.get(l.id);
    if (own) { out.set(l.id, own); continue; }
    if (!l.palette || !seeds.length) continue;
    const nearest = seeds.reduce((best, s) => paletteDistance(l.palette!, s.palette!) < paletteDistance(l.palette!, best.palette!) ? s : best);
    out.set(l.id, seedOf.get(nearest.id)!);
  }
  return out;
}
