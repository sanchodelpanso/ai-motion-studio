// Reads what the generator needs from a GLB without decoding it: the bounding box (accessor min/max of
// every mesh position, placed by the node transforms) and the triangle count. Works in the browser and Node.
import * as THREE from 'three';
import { round, type Vec3 } from '../engine/index.ts';

/** A baked animation the file carries: Blender's actions arrive here as glTF clips. */
export interface GlbClip { name: string; duration: number }

export interface GlbInfo { min: Vec3; max: Vec3; size: Vec3; meshes: number; triangles: number; clips: GlbClip[] }

interface GltfNode { children?: number[]; mesh?: number; matrix?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }
interface Gltf {
  scene?: number;
  scenes?: { nodes?: number[] }[];
  nodes?: GltfNode[];
  meshes?: { primitives: { attributes: Record<string, number>; indices?: number; mode?: number }[] }[];
  accessors?: { count: number; min?: number[]; max?: number[] }[];
  animations?: { name?: string; samplers?: { input: number }[] }[];
}

const GLB_MAGIC = 0x46546c67; // "glTF"
const JSON_CHUNK = 0x4e4f534a; // "JSON"

export function isGlb(bytes: Uint8Array) {
  return bytes.byteLength >= 20 && new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true) === GLB_MAGIC;
}

function readJson(bytes: Uint8Array): Gltf {
  if (!isGlb(bytes)) throw new Error('Not a GLB file (binary glTF). Export the model as .glb.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = view.getUint32(4, true);
  if (version !== 2) throw new Error(`glTF version ${version} is not supported; expected 2.`);
  const length = view.getUint32(12, true);
  if (view.getUint32(16, true) !== JSON_CHUNK || 20 + length > bytes.byteLength) throw new Error('The GLB has no readable JSON chunk.');
  return JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length)));
}

export function glbInfo(bytes: Uint8Array): GlbInfo {
  const gltf = readJson(bytes);
  const box = new THREE.Box3();
  let meshes = 0, triangles = 0;
  const visit = (index: number, parent: THREE.Matrix4, depth: number) => {
    const node = gltf.nodes?.[index];
    if (!node || depth > 64) return;
    const local = node.matrix?.length === 16 ? new THREE.Matrix4().fromArray(node.matrix) : new THREE.Matrix4().compose(
      new THREE.Vector3(...(node.translation ?? [0, 0, 0])),
      new THREE.Quaternion(...(node.rotation ?? [0, 0, 0, 1])),
      new THREE.Vector3(...(node.scale ?? [1, 1, 1])),
    );
    const world = parent.clone().multiply(local);
    const mesh = node.mesh === undefined ? undefined : gltf.meshes?.[node.mesh];
    if (mesh) {
      meshes++;
      for (const prim of mesh.primitives) {
        const position = gltf.accessors?.[prim.attributes.POSITION];
        if (position?.min?.length === 3 && position.max?.length === 3) {
          box.union(new THREE.Box3(new THREE.Vector3(...position.min), new THREE.Vector3(...position.max)).applyMatrix4(world));
        }
        const count = prim.indices === undefined ? position?.count : gltf.accessors?.[prim.indices]?.count;
        if ((prim.mode ?? 4) === 4 && count) triangles += Math.floor(count / 3);
      }
    }
    for (const child of node.children ?? []) visit(child, world, depth + 1);
  };
  const nodes = gltf.nodes ?? [];
  const roots = gltf.scenes?.[gltf.scene ?? 0]?.nodes ?? nodes.map((_, i) => i).filter(i => !nodes.some(n => n.children?.includes(i)));
  for (const root of roots) visit(root, new THREE.Matrix4(), 0);
  if (box.isEmpty()) throw new Error('The GLB has no mesh with position bounds.');
  const r = (v: THREE.Vector3) => v.toArray().map(x => round(x, 4)) as Vec3;
  return { min: r(box.min), max: r(box.max), size: r(box.getSize(new THREE.Vector3())), meshes, triangles, clips: clipsOf(gltf) };
}

/**
 * The file's animation clips and how long each runs. A sampler's time accessor records its own range, so
 * the duration is there in the JSON: no need to decode a single keyframe.
 */
function clipsOf(gltf: Gltf): GlbClip[] {
  return (gltf.animations ?? []).map((animation, i) => {
    const end = (animation.samplers ?? []).reduce((longest, sampler) => {
      const time = gltf.accessors?.[sampler.input]?.max?.[0];
      return typeof time === 'number' && Number.isFinite(time) ? Math.max(longest, time) : longest;
    }, 0);
    return { name: animation.name || `clip${i}`, duration: round(end, 3) };
  });
}

/** A model's size in world units with its proportions kept, scaled so its longest side is `longest`. */
export function fitSize(native: Vec3, longest: number): Vec3 {
  const max = Math.max(...native);
  if (!(max > 0)) return [longest, longest, longest];
  return native.map(v => round(Math.max(v / max * longest, longest * 0.01), 3)) as Vec3;
}
