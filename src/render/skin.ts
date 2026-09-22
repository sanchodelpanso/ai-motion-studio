// Skeletal skinning for the modeling parts. A scene file lists bones and names them on a part; the
// weights that tie each vertex to those bones are computed here, so nobody has to write 512 vertices
// worth of weights by hand. Pure three.js maths with no DOM, so it is unit-tested in node.
import * as THREE from 'three';

/** A bone in its rest pose: where it sits, and how far it reaches toward the bones hanging off it. */
export interface RestBone {
  id: string;
  /** Rest world matrix of the bone's origin. */
  matrix: THREE.Matrix4;
  /** Rest world positions of the bones parented to it; empty for a tip. */
  children: THREE.Vector3[];
  /** How far a tip bone reaches along its own +y. 0 = as far as the bone that feeds it. */
  length: number;
}

/**
 * A vertex follows the four bones nearest to it, weighted so the nearer one dominates. The falloff
 * is gentle on purpose: bones are for things that bend (a tail, a rope, a plant), while a hard hinge
 * is better built as a pivot group.
 */
const INFLUENCES = 4;
const FALLOFF = 2;
const EPSILON = 1e-6;

type Span = [THREE.Vector3, THREE.Vector3];

/** Distance from a point to the segment a→b. */
function toSegment(point: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) {
  const ab = new THREE.Vector3().subVectors(b, a);
  const lengthSq = ab.lengthSq();
  if (lengthSq < EPSILON) return point.distanceTo(a);
  const t = THREE.MathUtils.clamp(new THREE.Vector3().subVectors(point, a).dot(ab) / lengthSq, 0, 1);
  return point.distanceTo(ab.multiplyScalar(t).add(a));
}

/** The line segments a bone covers: one to each bone below it, or a tail of its own for a tip. */
function reach(bone: RestBone, fallback: number): Span[] {
  const origin = new THREE.Vector3().setFromMatrixPosition(bone.matrix);
  if (bone.children.length) return bone.children.map(child => [origin, child.clone()] as Span);
  const length = bone.length > 0 ? bone.length : fallback;
  const tail = new THREE.Vector3(0, length, 0).applyMatrix4(new THREE.Matrix4().extractRotation(bone.matrix)).add(origin);
  return [[origin, tail]];
}

/**
 * Weights every vertex against the bones by distance in the rest pose, keeping the `INFLUENCES`
 * nearest. A vertex on a bone follows it alone; one between two bones blends, which is what makes a
 * joint bend instead of shear.
 */
export function skinWeights(positions: THREE.Vector3[], bones: RestBone[]): { index: number[]; weight: number[] } {
  const fallback = boneScale(bones);
  const spans = bones.map(bone => reach(bone, fallback));
  const index: number[] = [], weight: number[] = [];
  const scored: { bone: number; score: number }[] = [];
  for (const point of positions) {
    scored.length = 0;
    for (let b = 0; b < bones.length; b++) {
      const distance = Math.min(...spans[b].map(([from, to]) => toSegment(point, from, to)));
      scored.push({ bone: b, score: 1 / (distance ** FALLOFF + EPSILON) });
    }
    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, INFLUENCES);
    const total = top.reduce((sum, entry) => sum + entry.score, 0) || 1;
    for (let i = 0; i < INFLUENCES; i++) {
      index.push(top[i]?.bone ?? 0);
      weight.push(top[i] ? top[i].score / total : 0);
    }
  }
  return { index, weight };
}

/** A typical bone length in this skeleton, used as the tail of a tip bone that has no length of its own. */
function boneScale(bones: RestBone[]) {
  const lengths = bones.flatMap(bone => {
    const origin = new THREE.Vector3().setFromMatrixPosition(bone.matrix);
    return bone.children.map(child => origin.distanceTo(child));
  });
  return lengths.length ? lengths.reduce((sum, l) => sum + l, 0) / lengths.length : 1;
}

/**
 * Binds geometry to bones in their rest pose. `restMatrix` is where the part itself sits at rest:
 * from then on the part follows its bones, the way a skinned mesh does everywhere else.
 */
export function bindSkin(geometry: THREE.BufferGeometry, restMatrix: THREE.Matrix4, bones: RestBone[], objects: THREE.Object3D[]) {
  const position = geometry.getAttribute('position');
  if (!position || !bones.length) return null;
  const rest: THREE.Vector3[] = [];
  for (let i = 0; i < position.count; i++) rest.push(new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(restMatrix));
  const { index, weight } = skinWeights(rest, bones);
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index, INFLUENCES));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, INFLUENCES));
  const skeleton = new THREE.Skeleton(objects as THREE.Bone[], bones.map(bone => bone.matrix.clone().invert()));
  return skeleton;
}
