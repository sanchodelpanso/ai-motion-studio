// Non-raster review evidence. A storyboard shows material, shading and framing, but at contact-sheet size
// it cannot settle whether two parts actually meet. These two reports answer that from resolved world
// geometry: a table of exact bounds and contacts, and an orthographic drawing of the real silhouettes.
// Both are text, so a model with no vision at all gets something it can reason over.
import * as THREE from 'three';
import { stageOf, type SceneDoc } from '../engine/index.ts';
import { lightsAt, partsAt, type Part, type SceneLight } from './parts.ts';

/** Two parts count as meeting when their boxes overlap or sit within this much of each other. */
const CONTACT = 0.02;

const n = (v: number) => {
  const s = v.toFixed(2);
  return s === '-0.00' ? '0' : s.replace(/\.?0+$/, '') || '0';
};
const span = (lo: number, hi: number) => `[${n(lo)},${n(hi)}]`;

/** Mirror-image partner of an id, by the naming conventions the prompt asks models to use. */
function partnerOf(id: string): string | null {
  const swaps: [RegExp, string][] = [
    [/left/g, 'right'], [/right/g, 'left'],
    [/_l$/, '_r'], [/_r$/, '_l'],
    [/_fl$/, '_fr'], [/_fr$/, '_fl'], [/_rl$/, '_rr'], [/_rr$/, '_rl'],
  ];
  for (const [from, to] of swaps) if (from.test(id)) return id.replace(from, to);
  return null;
}

/**
 * Exact world bounds for every solid, plus what each one touches. This is the half of the review a picture
 * is worst at: whether the wheel clears the arch, whether the glass meets the beltline, whether a paired
 * part is really mirrored. All of it is arithmetic the model cannot do on its own local coordinates.
 */
export function geometryTable(doc: SceneDoc, time?: number): string {
  const parts = partsAt(doc, time, { withPoints: true }).filter(p => !p.flat);
  if (!parts.length) return 'No solid geometry is visible at this moment.';
  const bounds = parts.reduce((b, p) => b.union(p.box), new THREE.Box3());
  const size = bounds.getSize(new THREE.Vector3());
  const scale = Math.max(size.x, size.y, size.z, 1e-3);
  const byId = new Map(parts.map(p => [p.id, p]));

  const near = (a: Part, b: Part) => a.box.clone().expandByScalar(CONTACT).intersectsBox(b.box);
  const rows = parts.map(p => {
    const touching = parts.filter(q => q !== p && near(p, q));
    const flags: string[] = [];
    if (!touching.length) {
      let best = Infinity, who = '';
      for (const q of parts) {
        if (q === p) continue;
        const d = p.box.distanceToPoint(q.box.getCenter(new THREE.Vector3()));
        if (d < best) { best = d; who = q.id; }
      }
      flags.push(`TOUCHES NOTHING (nearest ${who} at ${n(best)})`);
    }
    const partner = partnerOf(p.id);
    const twin = partner && byId.get(partner);
    if (twin && p.id < partner!) {
      const mirrored = Math.abs(p.box.min.z + twin.box.max.z) < scale * 0.01 && Math.abs(p.box.max.z + twin.box.min.z) < scale * 0.01
        && Math.abs(p.box.min.x - twin.box.min.x) < scale * 0.01 && Math.abs(p.box.min.y - twin.box.min.y) < scale * 0.01;
      if (!mirrored) flags.push(`NOT MIRRORED with ${partner}`);
    }
    const cols = `${p.id.padEnd(15)}${p.type.padEnd(8)}x${span(p.box.min.x, p.box.max.x)} y${span(p.box.min.y, p.box.max.y)} z${span(p.box.min.z, p.box.max.z)}`;
    const names = touching.slice(0, 5).map(q => q.id).join(',') + (touching.length > 5 ? `,+${touching.length - 5}` : '');
    return `${cols} touches:${touching.length ? names : '-'}${flags.length ? `  ** ${flags.join('; ')}` : ''}`;
  });

  const stage = stageOf(doc);
  const lit = lightRows(lightsAt(doc, time), parts, stage.floor ? stage.floorY : null);
  const ground = bounds.min.y;
  const header = [
    `Model bounds x${span(bounds.min.x, bounds.max.x)} y${span(bounds.min.y, bounds.max.y)} z${span(bounds.min.z, bounds.max.z)}`
    + `, ${parts.length} solid parts, lowest point y=${n(ground)}.`,
    'Every figure below is in world units at this moment, with the parent transforms already applied.',
    'A part whose box does not reach its neighbour does not touch it, however close it looks on screen.',
  ].join('\n');
  return [header, ...rows, ...(lit.length ? ['', 'LIGHTS (each shines along its own -y; rotate it to aim)', ...lit] : [])].join('\n');
}

/**
 * What each light actually illuminates once its parents are applied. A light sealed inside a solid or aimed
 * into empty space looks no different in the scene JSON from one that works, and in a render it simply is
 * not there - so both are stated outright.
 */
function lightRows(lights: SceneLight[], parts: Part[], floorY: number | null): string[] {
  return lights.map(l => {
    const flags: string[] = [];
    if (!l.visible) flags.push('HIDDEN at this moment');
    const inside = parts.find(p => p.box.containsPoint(l.position));
    if (inside) flags.push(`BURIED INSIDE ${inside.id}, so it lights nothing outside it`);
    let reach = '';
    if (l.kind !== 'point') {
      const ray = new THREE.Ray(l.position, l.aim);
      const at = new THREE.Vector3();
      let best = Infinity, who = '';
      for (const p of parts) {
        if (!ray.intersectBox(p.box, at)) continue;
        const d = l.position.distanceTo(at);
        if (d < best) { best = d; who = p.id; }
      }
      // A lamp shining a pool of light onto the ground is aimed at something, even though the floor is no part.
      const ground = floorY !== null && l.aim.y < -1e-3 && l.position.y > floorY ? (floorY - l.position.y) / l.aim.y : Infinity;
      if (who && best <= ground) reach = ` -> first hits ${who} at ${n(best)}`;
      else if (ground < Infinity) {
        const spot = l.position.clone().addScaledVector(l.aim, ground);
        reach = ` -> lights the floor at [${n(spot.x)}, ${n(spot.z)}], ${n(ground)} away`;
      } else if (!inside) flags.push('AIMED AT NOTHING: nothing lies along its -y');
      if (l.distance > 0 && best < Infinity && best > l.distance) {
        flags.push(`OUT OF RANGE: distance ${n(l.distance)} fades out before ${who} at ${n(best)}`);
      }
    }
    const cone = l.kind === 'spot' ? ` cone ${n(l.angle)}deg` : '';
    const falloff = l.kind === 'directional' ? '' : ` distance ${l.distance > 0 ? n(l.distance) : 'unlimited'}`;
    const head = `${l.id.padEnd(15)}${'light'.padEnd(8)}${l.kind.padEnd(12)}`;
    return `${head}at[${n(l.position.x)},${n(l.position.y)},${n(l.position.z)}] aim[${n(l.aim.x)},${n(l.aim.y)},${n(l.aim.z)}]`
      + `${cone}${falloff} intensity ${n(l.intensity)} ${l.color}${reach}${flags.length ? `  ** ${flags.join('; ')}` : ''}`;
  });
}

// ---- orthographic drawing ----

const SIN30 = Math.sin(Math.PI / 6), COS30 = Math.cos(Math.PI / 6);
type P2 = [number, number];

interface View {
  id: string;
  label: string;
  project(v: THREE.Vector3): P2;
  /** Larger is nearer the viewer, so painting in ascending order puts near parts on top. */
  depth(v: THREE.Vector3): number;
}
const VIEWS: View[] = [
  { id: 'xy', label: 'elevation looking along -z: horizontal = world x (right positive), vertical = world y (up positive)', project: v => [v.x, v.y], depth: v => v.z },
  { id: 'zy', label: 'elevation looking along -x: horizontal = world z, vertical = world y (up positive)', project: v => [v.z, v.y], depth: v => v.x },
  { id: 'xz', label: 'plan looking down -y: horizontal = world x, vertical = world z', project: v => [v.x, v.z], depth: v => v.y },
  { id: 'iso', label: 'isometric: horizontal = (x-z)·cos30, vertical = y+(x+z)·sin30, same world scale', project: v => [(v.x - v.z) * COS30, v.y + (v.x + v.z) * SIN30], depth: v => v.x + v.y + v.z },
];

/** Convex hull (monotone chain). The hull of a part's projected surface samples is its silhouette. */
function hull(input: P2[]): P2[] {
  if (input.length < 3) return input;
  const p = [...input].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const chain = (src: P2[]) => {
    const out: P2[] = [];
    for (const q of src) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    return out;
  };
  const lower = chain(p), upper = chain([...p].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

const PAD_FRACTION = 0.05;

export interface DrawingOptions {
  /**
   * Paint parts opaque, far to near, instead of as an open wireframe. Thirty-one overlapping outlines are
   * a hairball; occluding them makes the sheet read as a technical drawing. Only worth it when the sheet
   * will be rasterized - a reader parsing the markup gains nothing from a fill.
   */
  filled?: boolean;
  /** Side of one panel in SVG units. */
  panel?: number;
}

/**
 * Four orthographic views as one SVG. The coordinates written into each polygon are world units, not screen
 * pixels - the panel's `transform` does the scaling - so the drawing can be read as geometry and rendered as
 * a picture from the same markup. Silhouettes come from sampled surface points, so an extruded body shows
 * its wheel arches rather than the rectangle its bounding box would give.
 */
export function viewsSvg(doc: SceneDoc, time?: number, opts: DrawingOptions = {}): string {
  const parts = partsAt(doc, time, { withPoints: true }).filter(p => !p.flat && p.points.length);
  if (!parts.length) return '';
  const area = (poly: P2[]) => Math.abs(poly.reduce((sum, a, i) => {
    const b = poly[(i + 1) % poly.length];
    return sum + a[0] * b[1] - b[0] * a[1];
  }, 0) / 2);
  const shapes = parts.map(p => ({
    id: p.id,
    centre: p.box.getCenter(new THREE.Vector3()),
    hulls: VIEWS.map(v => {
      const silhouette = hull(p.points.map(q => v.project(q)));
      if (!p.outline) return silhouette;
      // Edge-on, the outline collapses to a line and the hull of the solid is the honest shape; face-on it
      // keeps the notches the hull would fill in.
      const drawn = p.outline.map(q => v.project(q));
      return area(drawn) > area(silhouette) * 0.5 ? drawn : silhouette;
    }),
  }));

  const PANEL = opts.panel ?? (opts.filled ? 460 : 320);
  const PAD = PANEL * PAD_FRACTION;
  const style = opts.filled ? ' fill="#fff" stroke="#111" stroke-width="1.6" vector-effect="non-scaling-stroke"' : '';
  const panels = VIEWS.map((view, i) => {
    const all = shapes.flatMap(s => s.hulls[i]);
    const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const k = (PANEL - 2 * PAD) / Math.max(x1 - x0, y1 - y0, 1e-6);
    const ox = (i % 2) * PANEL, oy = Math.floor(i / 2) * PANEL;
    // Place the projected centre at the panel centre; scale(k,-k) puts +vertical up, as world y is.
    const tx = ox + PANEL / 2 - ((x0 + x1) / 2) * k;
    const ty = oy + PANEL / 2 + ((y0 + y1) / 2) * k;
    // Painting far-to-near hides what is behind. Depth is the part's centre, which interleaved geometry can
    // defeat, so the ordering is a good drawing rather than a correct one.
    const order = opts.filled ? [...shapes].sort((a, b) => view.depth(a.centre) - view.depth(b.centre)) : shapes;
    const polys = order.map(s => `   <polygon id="${view.id}.${s.id}" points="${s.hulls[i].map(([x, y]) => `${n(x)},${n(y)}`).join(' ')}"${style}/>`).join('\n');
    const caption = opts.filled ? `  <text x="${ox + 8}" y="${oy + 20}" font-family="monospace" font-size="15" fill="#111">${view.id} - ${view.label.split(':')[0]}</text>\n` : '';
    return `${caption}  <g transform="translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${k.toFixed(3)},-${k.toFixed(3)})">\n   <desc>${view.label}</desc>\n${polys}\n  </g>`;
  }).join('\n');

  const size = PANEL * 2;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"`
      + (opts.filled ? '>' : ' fill="none" stroke="#000" stroke-width="0.01">'),
    ...(opts.filled ? [`  <rect width="100%" height="100%" fill="#fff"/>`] : []),
    panels,
    '</svg>',
  ].join('\n');
}
