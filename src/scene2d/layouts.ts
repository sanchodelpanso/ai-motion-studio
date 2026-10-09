// Where a layout puts its children, for the layouts that need nothing but the children's sizes (grid, radial, stack,
// exploded) or a path already resolved to points. Row, column and tree stay in the runtime, which measures subtrees.
// Offsets are in the laying-out node's own space, around its origin; a child's own `at` adds to its offset.
import type { Layout, Vec } from './types.ts';

export const LAYOUT_TYPES = ['free', 'row', 'column', 'tree', 'grid', 'radial', 'stack', 'path', 'exploded'] as const;

const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const isVec = (v: unknown) => Array.isArray(v) && v.length === 2 && v.every(isNum);

/** What is wrong with a layout's fields, said so it can be fixed; empty when it is usable. */
export function layoutProblems(l: unknown, where: string): string[] {
  if (!l || typeof l !== 'object') return [`${where}: layout must be an object.`];
  const o = l as Record<string, unknown>, p: string[] = [];
  if (!(LAYOUT_TYPES as readonly unknown[]).includes(o.type)) return [`${where}: layout type must be one of ${LAYOUT_TYPES.join(', ')}.`];
  const need = (k: string, ok: boolean, what: string) => { if (!ok) p.push(`${where}: a ${o.type} layout needs ${k}: ${what}.`); };
  switch (o.type) {
    case 'row': case 'column': need('gap', isNum(o.gap), 'a number'); break;
    case 'tree': need('gap', isNum(o.gap), 'a number'); need('level', isNum(o.level), 'a number'); break;
    case 'grid': need('columns', Number.isInteger(o.columns) && (o.columns as number) >= 1, 'a whole number, 1 or more'); need('gap', isNum(o.gap), 'a number'); break;
    case 'radial': need('radius', isNum(o.radius) && (o.radius as number) > 0, 'a number above 0'); if (o.start !== undefined) need('start', isNum(o.start), 'degrees, when given'); break;
    case 'stack': need('offset', isVec(o.offset), '[dx, dy] from one child to the next'); break;
    case 'path': need('through', Array.isArray(o.through) && o.through.length >= 2 && o.through.every(x => typeof x === 'string'), 'two or more "node.anchor"'); break;
    case 'exploded': need('axis', isVec(o.axis) && Math.hypot(...(o.axis as [number, number])) > 0, '[x, y], the direction it comes apart in'); need('spread', isNum(o.spread) && (o.spread as number) >= 0, 'the distance between neighbours, 0 or more'); break;
  }
  return p;
}

/**
 * Each child's offset from the node's origin.
 * grid     → `columns` per row, every cell the size of the largest child, `gap` between cells, centred; a short last
 *            row starts at the left column.
 * radial   → on a circle of `radius`, evenly, the first at `start` degrees (default -90: the top), clockwise.
 * stack    → each `offset` on from the one before, the run centred.
 * exploded → along `axis`, `spread` apart (the current spread: the explode verb animates it), centred; at 0 they
 *            lie on one another.
 * path     → evenly by length along `points` (its anchors, already in the node's space), half a step in from
 *            each end, so nothing sits on the things the path runs between; one child at the middle.
 */
export function layoutOffsets(layout: Exclude<Layout, { type: 'free' | 'row' | 'column' | 'tree' }>, sizes: Vec[], o: { spread?: number; points?: Vec[] } = {}): Vec[] {
  // + 0 turns a -0 (a centred child's offset along an axis it does not move on) into 0.
  return offsets(layout, sizes, o).map(([x, y]): Vec => [x + 0, y + 0]);
}

function offsets(layout: Exclude<Layout, { type: 'free' | 'row' | 'column' | 'tree' }>, sizes: Vec[], o: { spread?: number; points?: Vec[] }): Vec[] {
  const n = sizes.length, mid = (i: number) => i - (n - 1) / 2;
  switch (layout.type) {
    case 'grid': {
      const cols = Math.max(1, Math.min(layout.columns, n)), rows = Math.ceil(n / cols);
      const cw = Math.max(0, ...sizes.map(s => s[0])), ch = Math.max(0, ...sizes.map(s => s[1]));
      return sizes.map((_, i) => [((i % cols) - (cols - 1) / 2) * (cw + layout.gap), (Math.floor(i / cols) - (rows - 1) / 2) * (ch + layout.gap)]);
    }
    case 'radial': {
      const start = ((layout.start ?? -90) * Math.PI) / 180;
      return sizes.map((_, i) => { const a = start + (i * 2 * Math.PI) / Math.max(1, n); return [layout.radius * Math.cos(a), layout.radius * Math.sin(a)]; });
    }
    case 'stack': return sizes.map((_, i) => [mid(i) * layout.offset[0], mid(i) * layout.offset[1]]);
    case 'exploded': {
      const len = Math.hypot(layout.axis[0], layout.axis[1]) || 1, u: Vec = [layout.axis[0] / len, layout.axis[1] / len], s = o.spread ?? layout.spread;
      return sizes.map((_, i) => [mid(i) * s * u[0], mid(i) * s * u[1]]);
    }
    case 'path': {
      const pts = o.points ?? [];
      if (pts.length < 2) return sizes.map(() => pts[0] ?? [0, 0]);
      const seg = pts.slice(1).map((q, k) => Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1])), total = seg.reduce((a, b) => a + b, 0);
      const at = (d: number): Vec => {
        for (let k = 0; k < seg.length; k++) {
          if (d <= seg[k] || k === seg.length - 1) { const f = seg[k] ? Math.min(1, d / seg[k]) : 0; return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]; }
          d -= seg[k];
        }
        return pts[pts.length - 1];
      };
      return sizes.map((_, i) => at((total * (i + 0.5)) / n));
    }
  }
}
