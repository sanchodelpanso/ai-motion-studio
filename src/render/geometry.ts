// Geometry for the modeling primitives (extrude, lathe, tube, mesh). Pure three.js with no DOM, so
// every builder is unit-tested in node. A model is written as coordinates by hand or by a model, so
// each builder repairs what is easy to get wrong — point order, winding, repeated points — instead of
// rendering something inside out. `open` means the surface has edges you can see through; the
// renderer draws those two-sided.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export type P2 = [number, number];
export type P3 = [number, number, number];
export interface Built { geometry: THREE.BufferGeometry; open: boolean }
export type Caps = 'flat' | 'round' | 'none';

/** Edges sharper than this stay crisp; gentler ones shade smoothly, so sampled curves look round. */
const CREASE = THREE.MathUtils.degToRad(40);
const ON_AXIS = 1e-4;

const empty = (): Built => ({ geometry: new THREE.BufferGeometry(), open: false });
const v2 = ([x, y]: P2) => new THREE.Vector2(x, y);
const near = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]) < 1e-7);

/** Twice the area enclosed by the points, closing the loop: positive when they run counter-clockwise. */
export function signedArea(points: P2[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return sum / 2;
}

/** Drop repeated points, including a repeated closing point, which would triangulate badly. */
function clean<T extends number[]>(points: T[], loop: boolean): T[] {
  const out: T[] = [];
  for (const p of points) if (!out.length || !near(out[out.length - 1], p)) out.push(p);
  while (loop && out.length > 1 && near(out[0], out[out.length - 1])) out.pop();
  return out;
}

/** A centripetal Catmull-Rom curve through the points, sampled `segments` times per span. */
function curved(points: P2[], segments: number, loop: boolean): P2[] {
  if (points.length < 3) return points;
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), loop, 'centripetal');
  const sampled = curve.getPoints(Math.max(1, Math.round(segments)) * (loop ? points.length : points.length - 1));
  if (loop) sampled.pop(); // the sampled loop repeats its first point
  return sampled.map(v => [v.x, v.y] as P2);
}

// ---------- extrude ----------

export interface ExtrudeProps {
  points: P2[]; holes: P2[][]; depth: number; bevel: number; bevelSegments: number; smooth: boolean; curveSegments: number;
}

/** A closed outline in the local XY plane, given thickness along z and centered on z = 0. */
export function extrudeGeometry(p: ExtrudeProps): Built {
  const loop = (points: P2[]) => {
    const straight = clean(points, true);
    return p.smooth ? clean(curved(straight, p.curveSegments, true), true) : straight;
  };
  const outline = loop(p.points);
  if (outline.length < 3) return empty();
  // three.js only re-winds holes when the outline runs counter-clockwise, so hand it one that does.
  if (signedArea(outline) < 0) outline.reverse();
  const shape = new THREE.Shape(outline.map(v2));
  for (const raw of p.holes ?? []) {
    const hole = loop(raw);
    if (hole.length < 3) continue;
    if (signedArea(hole) > 0) hole.reverse();
    shape.holes.push(new THREE.Path(hole.map(v2)));
  }
  // The bevel is inset on both faces and pulled back from the outline, so the part occupies exactly
  // `points` × `depth` and neighbouring parts still meet.
  const bevel = Math.max(0, Math.min(p.bevel, p.depth * 0.45));
  const core = Math.max(1e-4, p.depth - 2 * bevel);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: core,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: Math.max(1, Math.round(p.bevelSegments)),
  });
  geometry.translate(0, 0, -core / 2);
  return { geometry: toCreasedNormals(geometry, CREASE), open: false };
}

// ---------- lathe ----------

export interface LatheProps { profile: P2[]; segments: number; sweep: number; smooth: boolean; curveSegments: number }

/** A [radius, y] profile spun around the y axis. */
export function latheGeometry(p: LatheProps): Built {
  const positive = (points: P2[]) => points.map(([r, y]) => [Math.max(0, r), y] as P2);
  let profile = clean(positive(p.profile), false);
  if (p.smooth) profile = clean(positive(curved(profile, p.curveSegments, false)), false);
  if (profile.length < 2) return empty();
  // Spinning a counter-clockwise profile turns its normals outward; a profile written top-down is reversed.
  if (signedArea(profile) < 0) profile.reverse();
  const sweep = Math.max(0.1, Math.min(360, p.sweep));
  const geometry = new THREE.LatheGeometry(profile.map(v2), Math.max(3, Math.round(p.segments)), 0, THREE.MathUtils.degToRad(sweep));
  const closed = profile[0][0] < ON_AXIS && profile[profile.length - 1][0] < ON_AXIS;
  return { geometry: toCreasedNormals(geometry, CREASE), open: sweep < 359.9 || !closed };
}

// ---------- tube ----------

export interface TubeProps { path: P3[]; radius: number; segments: number; radialSegments: number; closed: boolean; caps: Caps }

/** A round tube swept along a smooth curve through the path points. */
export function tubeGeometry(p: TubeProps): Built {
  const points = clean(p.path, p.closed);
  if (points.length < 2) return empty();
  const loop = p.closed && points.length >= 3;
  const radial = Math.max(3, Math.round(p.radialSegments));
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)), loop, 'centripetal');
  const tube = new THREE.TubeGeometry(curve, Math.max(2, Math.round(p.segments)), Math.max(1e-4, p.radius), radial, loop);
  if (loop || p.caps === 'none') return { geometry: tube, open: !loop };
  const ends = p.caps === 'round'
    ? [0, 1].map(t => new THREE.SphereGeometry(Math.max(1e-4, p.radius), Math.max(8, radial), Math.max(6, radial >> 1)).translate(...curve.getPointAt(t).toArray()))
    : [flatCap(tube, radial, 0, false), flatCap(tube, radial, tube.tangents.length - 1, true)];
  return { geometry: mergeGeometries([tube, ...ends]) ?? tube, open: false };
}

/** A fan closing one end of the tube, built from that end's own ring so the seam is exact. */
function flatCap(tube: THREE.TubeGeometry, radial: number, ring: number, last: boolean): THREE.BufferGeometry {
  const position = tube.getAttribute('position');
  const outward = tube.tangents[ring].clone().multiplyScalar(last ? 1 : -1);
  const first = ring * (radial + 1);
  const rim: THREE.Vector3[] = [];
  for (let j = 0; j <= radial; j++) rim.push(new THREE.Vector3().fromBufferAttribute(position, first + j));
  const center = rim.slice(0, radial).reduce((sum, v) => sum.add(v), new THREE.Vector3()).divideScalar(radial);
  const positions = [...center.toArray()], normals = [...outward.toArray()], uvs = [0.5, 0.5], index: number[] = [];
  for (const [j, v] of rim.entries()) {
    positions.push(...v.toArray());
    normals.push(...outward.toArray());
    const a = (j / radial) * Math.PI * 2;
    uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
  }
  const front = new THREE.Vector3().subVectors(rim[0], center).cross(new THREE.Vector3().subVectors(rim[1], center)).dot(outward) > 0;
  for (let j = 1; j <= radial; j++) index.push(0, ...(front ? [j, j + 1] : [j + 1, j]));
  const cap = new THREE.BufferGeometry();
  cap.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  cap.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  cap.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  cap.setIndex(index);
  return cap;
}

// ---------- mesh ----------

export interface MeshProps { vertices: P3[]; faces: number[][] }
type Tri = [number, number, number];

/** Explicit vertices and faces. Faces may be triangles or convex polygons, in any winding. */
export function meshGeometry(p: MeshProps): Built {
  const vertices = p.vertices;
  const triangles: Tri[] = [];
  for (const face of p.faces ?? []) {
    if (!Array.isArray(face) || face.length < 3) continue;
    if (!face.every(i => Number.isInteger(i) && i >= 0 && i < vertices.length)) continue;
    for (let k = 1; k < face.length - 1; k++) {
      const tri: Tri = [face[0], face[k], face[k + 1]];
      if (new Set(tri).size === 3) triangles.push(tri);
    }
  }
  if (vertices.length < 3 || !triangles.length) return empty();
  const { triangles: oriented, open } = orientTriangles(vertices, triangles);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices.flat(), 3));
  geometry.setIndex(oriented.flat());
  return { geometry: toCreasedNormals(geometry, CREASE), open };
}

/**
 * Makes neighbouring triangles wind the same way, then turns every closed part outward, so a model
 * written face by face is never inside out. Parts left with a boundary are reported as open.
 */
export function orientTriangles(vertices: P3[], triangles: Tri[]): { triangles: Tri[]; open: boolean } {
  const out = triangles.map(t => [...t] as Tri);
  const edgeKey = (a: number, b: number) => a < b ? `${a},${b}` : `${b},${a}`;
  const edges = new Map<string, number[]>();
  out.forEach((t, i) => {
    for (let k = 0; k < 3; k++) {
      const key = edgeKey(t[k], t[(k + 1) % 3]);
      const list = edges.get(key);
      if (list) list.push(i); else edges.set(key, [i]);
    }
  });
  const runs = (t: Tri, a: number, b: number) => (t[0] === a && t[1] === b) || (t[1] === a && t[2] === b) || (t[2] === a && t[0] === b);
  const seen = new Uint8Array(out.length);
  let open = false;
  for (let start = 0; start < out.length; start++) {
    if (seen[start]) continue;
    const part = [start];
    seen[start] = 1;
    let closed = true;
    for (let q = 0; q < part.length; q++) {
      const face = part[q], t = out[face];
      for (let k = 0; k < 3; k++) {
        const a = t[k], b = t[(k + 1) % 3];
        const shared = edges.get(edgeKey(a, b))!;
        // Only an edge between exactly two triangles says how the neighbour must be wound.
        if (shared.length !== 2) { closed = false; continue; }
        const other = shared[0] === face ? shared[1] : shared[0];
        if (seen[other]) continue;
        seen[other] = 1;
        // Two consistent triangles cross their shared edge in opposite directions.
        if (runs(out[other], a, b)) out[other].reverse();
        part.push(other);
      }
    }
    if (!closed) { open = true; continue; }
    let volume = 0;
    for (const face of part) {
      const [a, b, c] = out[face].map(i => new THREE.Vector3(...vertices[i]));
      volume += a.dot(new THREE.Vector3().crossVectors(b, c));
    }
    if (volume < 0) for (const face of part) out[face].reverse();
  }
  return { triangles: out, open };
}
