// Looking at a 3D world's pieces in Objects (MG-19): a component on its own, built and seen from three-quarters with
// the camera fitted to it; a frame of one node; and the live view's free camera, which in 3D orbits the camera itself.
import * as THREE from 'three';
import { Renderer3D, type Compiled3D } from '../mg/render3d.ts';
import type { ComponentDef, LayerState, Value, View3D } from '../mg/types.ts';

/** One node of a type, at the origin, with these params and channels: a frame's only layer. */
export const layerOf = (type: string, params: Record<string, Value>, ch: Record<string, number>): LayerState =>
  ({ id: 'it', type, about: '', box: [0, 0, 0, 0], params, ch, at: { x: 0, y: 0, z: 0, sc: 1, rot: 0, rx: 0, rz: 0, a: 1 }, space: 'world', composite: false, children: [] });

/** The camera that sees a node whole, from three-quarters above: fitted to what it builds at rest (or to its footprint). */
export function fitView(r: Renderer3D, type: string, params: Record<string, Value>, def: ComponentDef): View3D {
  const full = Object.fromEntries(Object.entries(def.channels).map(([k, c]) => [k, c.kind === 'number' ? Math.max(1, c.default) : 1]));
  r.frame({ t: 0, view: [800, 450, 1], layers: [layerOf(type, params, full)] });
  const o = r.objectOf('it'), b = o ? new THREE.Box3().setFromObject(o) : new THREE.Box3();
  const c = b.isEmpty() ? new THREE.Vector3() : b.getCenter(new THREE.Vector3()), size = b.isEmpty() ? Math.max(...def.size, 4) : b.getSize(new THREE.Vector3()).length();
  // (a room narrower than the 16:9 frame sees less across: the camera goes back for it)
  const d = new THREE.Vector3(1, .95, 1.25).normalize().multiplyScalar((size * 1.45 + 6) * Math.max(1, 16 / 9 / (r.canvas.width / r.canvas.height)));
  return [c.x + d.x, c.y + d.y, c.z + d.z, c.x, c.y, c.z, 30];
}

/** The live view's camera moved by hand: turned about what it looks at (yaw, pitch), closer or further, its target moved. */
export interface Orbit { yaw: number; pitch: number; zoom: number; x: number; z: number }
export const ORBIT_REST: Orbit = { yaw: 0, pitch: 0, zoom: 1, x: 0, z: 0 };
export function orbit(v: View3D, o: Orbit): View3D {
  const t = new THREE.Vector3(v[3] + o.x, v[4], v[5] + o.z), eye = new THREE.Vector3(v[0], v[1], v[2]).sub(new THREE.Vector3(v[3], v[4], v[5]));
  const s = new THREE.Spherical().setFromVector3(eye);
  s.theta += o.yaw; s.phi = Math.min(Math.PI / 2 - .02, Math.max(.05, s.phi - o.pitch)); s.radius /= o.zoom;
  const e = new THREE.Vector3().setFromSpherical(s).add(t);
  // an orthographic camera comes closer by showing less
  return v[7] ? [e.x, e.y, e.z, t.x, t.y, t.z, v[6], v[7] / o.zoom] : [e.x, e.y, e.z, t.x, t.y, t.z, v[6]];
}

/** One renderer for every still of a look's compiled components (a page has only a few WebGL contexts to give). */
const stillRenderers = new WeakMap<Compiled3D, Renderer3D>();
export function stillRenderer(c: Compiled3D, w = 480, h = 270): Renderer3D {
  let r = stillRenderers.get(c);
  if (!r) { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; r = new Renderer3D(canvas, c); stillRenderers.set(c, r); }
  return r;
}
