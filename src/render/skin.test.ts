import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { bindSkin, skinWeights, type RestBone } from './skin.ts';

const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

/** A two-bone chain standing on the origin: hip at y = 0, knee at y = 1, tip reaching y = 2. */
const chain = (): RestBone[] => [
  { id: 'hip', matrix: at(0, 0, 0), children: [new THREE.Vector3(0, 1, 0)], length: 0 },
  { id: 'knee', matrix: at(0, 1, 0), children: [], length: 0 },
];

const weightsAt = (points: THREE.Vector3[]) => {
  const { index, weight } = skinWeights(points, chain());
  return points.map((_, v) => {
    const share = [0, 0];
    for (let i = 0; i < 4; i++) share[index[v * 4 + i]] = (share[index[v * 4 + i]] ?? 0) + weight[v * 4 + i];
    return share;
  });
};

test('a vertex follows the bone it sits on, and shares the joint between both', () => {
  const [low, joint, high] = weightsAt([new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1.9, 0)]);
  assert.ok(low[0] > 0.9, `the shin follows the hip: ${low}`);
  assert.ok(high[1] > 0.9, `the tip follows the knee: ${high}`);
  assert.ok(joint[0] > 0.2 && joint[1] > 0.2, `the joint blends: ${joint}`);
  for (const share of [low, joint, high]) assert.ok(Math.abs(share[0] + share[1] - 1) < 1e-6, 'weights add up to 1');
});

test('a tip bone reaches past itself, so the end of the part is not left behind', () => {
  // Without a tail, a vertex above the knee would be no closer to it than to the hip.
  const [beyond] = weightsAt([new THREE.Vector3(0, 2.4, 0)]);
  assert.ok(beyond[1] > 0.75, `vertices past the last joint still follow it: ${beyond}`);
});

test('binding writes skin attributes and a skeleton that bends the geometry', () => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 1, 0, 0, 2, 0], 3));
  const objects = chain().map(bone => { const o = new THREE.Object3D(); o.matrixWorld.copy(bone.matrix); return o; });
  const skeleton = bindSkin(geometry, new THREE.Matrix4(), chain(), objects);
  assert.ok(skeleton, 'a part with bones binds');
  assert.equal(geometry.getAttribute('skinIndex').itemSize, 4);
  assert.equal(geometry.getAttribute('skinWeight').count, 3);

  // Bend the knee 90°: the tip swings to the side, the foot stays put. This is the sum three.js
  // computes on the GPU: Σ weight × bone.matrixWorld × boneInverse × bindMatrix × vertex.
  objects[1].matrixWorld.copy(at(0, 1, 0)).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2));
  const skinned = (v: number) => {
    const point = new THREE.Vector3().fromBufferAttribute(geometry.getAttribute('position'), v);
    const out = new THREE.Vector3();
    for (let i = 0; i < 4; i++) {
      const bone = geometry.getAttribute('skinIndex').getComponent(v, i), w = geometry.getAttribute('skinWeight').getComponent(v, i);
      if (!w) continue;
      const matrix = objects[bone].matrixWorld.clone().multiply(skeleton!.boneInverses[bone]);
      out.addScaledVector(point.clone().applyMatrix4(matrix), w);
    }
    return out;
  };
  const foot = skinned(0), tip = skinned(2);
  assert.ok(foot.distanceTo(new THREE.Vector3(0, 0, 0)) < 0.05, `the foot stays: ${foot.toArray()}`);
  assert.ok(tip.distanceTo(new THREE.Vector3(-1, 1, 0)) < 0.2, `the tip swings out: ${tip.toArray()}`);
});

test('a part with no bones is left alone', () => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  assert.equal(bindSkin(geometry, new THREE.Matrix4(), [], []), null);
  assert.equal(geometry.getAttribute('skinIndex'), undefined);
});
