// Fixed, look-authored deformation of conceptual geometry. The basis columns say where the local X, Y and Z axes
// live in world space. It is attached to the object, so an inspection orbit reveals the same solid from new angles.
import * as THREE from 'three';
import type { Vec3 } from './camera.ts';
import type { GeometryTransform } from './schema.ts';

export function transformVector(transform: GeometryTransform | undefined, v: Vec3): Vec3 {
  if (!transform) return [...v];
  const [x, y, z] = transform.basis;
  return [
    x[0] * v[0] + y[0] * v[1] + z[0] * v[2],
    x[1] * v[0] + y[1] * v[1] + z[1] * v[2],
    x[2] * v[0] + y[2] * v[1] + z[2] * v[2],
  ];
}

export function transformGeometry(geometry: THREE.BufferGeometry, transform: GeometryTransform | undefined) {
  if (!transform) return geometry;
  const [x, y, z] = transform.basis;
  return geometry.applyMatrix4(new THREE.Matrix4().set(
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    0, 0, 0, 1,
  ));
}
