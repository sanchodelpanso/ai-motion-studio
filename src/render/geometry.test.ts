import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { extrudeGeometry, latheGeometry, meshGeometry, orientTriangles, tubeGeometry, type P2, type P3 } from './geometry.ts';

type Tri = [THREE.Vector3, THREE.Vector3, THREE.Vector3];

/** Every triangle of a built geometry, in the order it is drawn. */
function triangles(geometry: THREE.BufferGeometry): Tri[] {
  const position = geometry.getAttribute('position'), index = geometry.getIndex();
  if (!position) return [];
  const count = index ? index.count : position.count;
  const out: Tri[] = [];
  for (let i = 0; i < count; i += 3) {
    const at = (k: number) => new THREE.Vector3().fromBufferAttribute(position, index ? index.getX(i + k) : i + k);
    out.push([at(0), at(1), at(2)]);
  }
  return out;
}

const normalOf = ([a, b, c]: Tri) => new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
const centerOf = ([a, b, c]: Tri) => a.clone().add(b).add(c).divideScalar(3);
const bounds = (geometry: THREE.BufferGeometry) => { geometry.computeBoundingBox(); return geometry.boundingBox!; };
const round = (v: THREE.Vector3, digits = 3) => v.toArray().map(n => +n.toFixed(digits));

const square: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const extrude = (props: Partial<Parameters<typeof extrudeGeometry>[0]> = {}) => extrudeGeometry({
  points: square, holes: [], depth: 0.4, bevel: 0, bevelSegments: 2, smooth: false, curveSegments: 8, ...props,
});
const lathe = (props: Partial<Parameters<typeof latheGeometry>[0]> = {}) => latheGeometry({
  profile: [[0, -1], [0.7, 0], [0, 1]], segments: 12, sweep: 360, smooth: false, curveSegments: 8, ...props,
});
const tube = (props: Partial<Parameters<typeof tubeGeometry>[0]> = {}) => tubeGeometry({
  path: [[0, 0, 0], [0, 1, 0], [0, 2, 0]], radius: 0.2, segments: 8, radialSegments: 8, closed: false, caps: 'flat', ...props,
});

test('an extruded part measures exactly its outline and depth, bevel included', () => {
  for (const bevel of [0, 0.1]) {
    const box = bounds(extrude({ bevel }).geometry);
    assert.deepEqual(round(box.min), [-1, -1, -0.2], `bevel ${bevel}`);
    assert.deepEqual(round(box.max), [1, 1, 0.2], `bevel ${bevel}`);
  }
});

test('extrude accepts either point order and cuts holes that lie inside', () => {
  const clockwise = extrude({ points: [...square].reverse() }).geometry;
  assert.deepEqual(round(bounds(clockwise).max), [1, 1, 0.2]);
  const outward = triangles(clockwise).filter(t => Math.abs(centerOf(t).z) > 0.19).every(t => normalOf(t).dot(new THREE.Vector3(0, 0, Math.sign(centerOf(t).z))) > 0);
  assert.ok(outward, 'the front and back faces point away from the part');
  const holed = extrude({ holes: [[[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]] }).geometry;
  assert.ok(triangles(holed).length > triangles(extrude().geometry).length, 'a hole adds its own walls');
  assert.deepEqual(round(bounds(holed).max), [1, 1, 0.2], 'and does not change the outside');
});

test('a smooth outline follows the points with curveSegments samples per span', () => {
  const plain = triangles(extrude().geometry).length;
  const smooth = triangles(extrude({ smooth: true, curveSegments: 6 }).geometry).length;
  assert.ok(smooth > plain * 4, `smooth ${smooth} vs straight ${plain}`);
  // The curve runs through every point and bows out between them: a square becomes a rounded blob.
  assert.ok(bounds(extrude({ smooth: true }).geometry).max.x < 1.3, 'the curve stays near the points');
});

test('a lathe faces outward whichever way the profile is written', () => {
  for (const profile of [lathe().geometry, lathe({ profile: [[0, 1], [0.7, 0], [0, -1]] }).geometry]) {
    const facing = triangles(profile).filter(t => normalOf(t).length() > 1e-9).map(t => {
      const center = centerOf(t);
      return normalOf(t).dot(new THREE.Vector3(center.x, 0, center.z));
    });
    assert.ok(facing.length > 0 && facing.every(d => d > 0), 'every side faces away from the axis');
  }
});

test('a lathe reports the openings that must be drawn two-sided', () => {
  assert.equal(lathe().open, false, 'a profile that starts and ends on the axis is a closed solid');
  assert.equal(lathe({ profile: [[0, 0], [0.5, 0], [0.55, 1]] }).open, true, 'a cup can be seen into');
  assert.equal(lathe({ sweep: 180 }).open, true, 'a half sweep is cut away');
});

test('tube caps close the ends without growing the part; round caps do grow it', () => {
  const open = tube({ caps: 'none' });
  assert.equal(open.open, true);
  const flat = tube({ caps: 'flat' });
  assert.equal(flat.open, false);
  assert.equal(triangles(flat.geometry).length, triangles(open.geometry).length + 2 * 8, 'one fan per end');
  assert.deepEqual(round(bounds(flat.geometry).max), round(bounds(open.geometry).max), 'a flat cap sits in the end of the tube');
  assert.ok(bounds(tube({ caps: 'round' }).geometry).max.y > bounds(open.geometry).max.y + 0.15, 'a round cap adds a dome');
});

test('a flat cap faces along the path, not back into the tube', () => {
  const caps = triangles(tube({ caps: 'flat' }).geometry).filter(t => centerOf(t).y > 1.99 || centerOf(t).y < 0.01);
  assert.equal(caps.length, 16);
  for (const cap of caps) {
    const expected = centerOf(cap).y > 1 ? 1 : -1;
    assert.ok(Math.sign(normalOf(cap).y) === expected, 'the cap points out of the tube');
  }
});

test('a mesh written as quads with mixed winding comes out solid and outward', () => {
  // A unit cube: two faces are listed the wrong way round, one of them as a triangle pair.
  const vertices: P3[] = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
  const faces = [
    [4, 5, 6, 7], // front, wound correctly
    [1, 0, 3, 2], // back
    [0, 4, 7, 3], // left
    [6, 5, 1, 2], // right, wound inward
    [0, 1, 5], [0, 5, 4], // bottom, as two triangles
    [3, 7, 6, 2], // top
  ];
  const built = meshGeometry({ vertices, faces });
  assert.equal(built.open, false, 'a cube is closed');
  assert.equal(triangles(built.geometry).length, 12, 'quads are split into triangles');
  for (const tri of triangles(built.geometry)) {
    assert.ok(normalOf(tri).dot(centerOf(tri)) > 0, `face at ${round(centerOf(tri))} points outward`);
  }
});

test('an inside-out closed mesh is turned the right way; an open one keeps its winding', () => {
  const tetra: P3[] = [[0, 1, 0], [-1, -1, 1], [1, -1, 1], [0, -1, -1]];
  const inward = orientTriangles(tetra, [[0, 2, 1], [0, 3, 2], [0, 1, 3], [1, 2, 3]]);
  assert.equal(inward.open, false);
  const volume = inward.triangles.reduce((sum, [a, b, c]) => {
    const [va, vb, vc] = [a, b, c].map(i => new THREE.Vector3(...tetra[i]));
    return sum + va.dot(new THREE.Vector3().crossVectors(vb, vc));
  }, 0);
  assert.ok(volume > 0, 'faces end up wound outward');
  const sheet = orientTriangles([[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 1, 2], [0, 2, 3]]);
  assert.equal(sheet.open, true, 'a flat sheet has a boundary, so it is drawn two-sided');
  assert.deepEqual(sheet.triangles, [[0, 1, 2], [0, 2, 3]]);
});

test('geometry that cannot be drawn comes back empty instead of throwing', () => {
  assert.equal(triangles(extrude({ points: [[0, 0], [1, 1]] }).geometry).length, 0);
  assert.equal(triangles(meshGeometry({ vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], faces: [[0, 1, 9]] }).geometry).length, 0);
  assert.equal(triangles(tube({ path: [[0, 0, 0], [0, 0, 0]] }).geometry).length, 0, 'a path of repeated points is no path');
  assert.equal(triangles(extrude({ points: [...square, [-1, 1]] }).geometry).length, triangles(extrude().geometry).length, 'a repeated point is dropped');
});
