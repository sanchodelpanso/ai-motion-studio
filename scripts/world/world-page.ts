// The WebGPU test's page: a 3D take built exactly as the players build it (its look, its parts' code, the board's
// pictures) and its scene read back (probe: how big it is, what changes frame to frame) or drawn again by three's
// WebGPU renderer (gpu: plain, or with screen-space GI). Served by the studio's dev server like mg-render.html; driven by
// scripts/world/*.ts through Playwright.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/source-serif-4';
import '@fontsource/jetbrains-mono/400.css';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import * as WGPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import { ssgi } from 'three/addons/tsl/display/SSGINode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { evaluate } from '../../src/mg/evaluate.ts';
import { KIT_DEFS } from '../../src/mg/kit.ts';
import { Renderer3D, compile3D, look3dSource, modelsLoading, modelsReady } from '../../src/mg/render3d.ts';
import type { Frames3DInput } from '../../src/mg/render3d-page.ts';
import { solveTiming } from '../../src/mg/time.ts';
import { loadAssetImages } from '../../src/storyboard/asset-images.ts';

let r: Renderer3D | null = null, input: Frames3DInput | null = null, timing: ReturnType<typeof solveTiming> | null = null;
const all = () => ({ ...KIT_DEFS, ...input!.defs });

async function load(i: Frames3DInput) {
  r?.dispose();
  input = i;
  if (i.assets) await loadAssetImages({ assets: i.assets });
  // the fonts parts print with, loaded before anything draws on a canvas (a canvas falls back to Arial otherwise)
  await Promise.all(['500', '600', '700', '800'].map(w => document.fonts.load(`${w} 20px "Archivo Variable"`))).catch(() => undefined);
  const canvas = document.createElement('canvas');
  canvas.width = i.width ?? 480; canvas.height = i.height ?? 270;
  timing = i.laid && i.solved ? { laid: new Map(i.laid), solved: new Map(i.solved), dropped: [] } : solveTiming(i.seq);
  r = new Renderer3D(canvas, compile3D(look3dSource(i.style, i.codes, i.labels, i.overlay)), i.frame ?? [1600, 900]);
  await document.fonts?.ready;
}

/** The world set at t (drawn too: some parts settle what they show as they draw), with its models loaded. */
async function at(t: number) {
  const state = evaluate(input!.seq, t, { timing: timing!, defs: all() });
  r!.frame(state);
  if (modelsLoading()) { await modelsReady(); r!.frame(state); }
  return state;
}

type Stat = { t: number; objects: number; meshes: number; visibleMeshes: number; instanced: number; instances: number; triangles: number; canvasTextures: number; textures: number; lines: number; points: number; byType: Record<string, number> };

function stats(t: number): Stat {
  const s: Stat = { t, objects: 0, meshes: 0, visibleMeshes: 0, instanced: 0, instances: 0, triangles: 0, canvasTextures: 0, textures: 0, lines: 0, points: 0, byType: {} };
  const tex = new Set<THREE.Texture>();
  r!.scene.traverse(o => {
    s.objects++;
    let seen = o.visible; for (let a = o.parent; a && seen; a = a.parent) seen = a.visible;
    if ((o as THREE.Line).isLine) s.lines++;
    if ((o as THREE.Points).isPoints) s.points++;
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    s.meshes++; if (seen) s.visibleMeshes++;
    const im = o as THREE.InstancedMesh, n = im.isInstancedMesh ? im.count : 1;
    if (im.isInstancedMesh) { s.instanced++; s.instances += im.count; }
    const g = m.geometry, tris = (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3;
    if (seen) s.triangles += tris * n;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) for (const k of ['map', 'emissiveMap', 'alphaMap', 'roughnessMap', 'normalMap', 'bumpMap'] as const) {
      const x = (mat as unknown as Record<string, THREE.Texture | null>)[k];
      if (x) tex.add(x);
    }
    const kind = (o.userData?.kind as string | undefined) ?? (Array.isArray(m.material) ? m.material[0] : m.material)?.type ?? '?';
    s.byType[kind] = (s.byType[kind] ?? 0) + 1;
  });
  s.textures = tex.size;
  s.canvasTextures = [...tex].filter(x => (x as THREE.CanvasTexture).isCanvasTexture || x.image instanceof HTMLCanvasElement).length;
  return s;
}

/** What changes from one frame to the next: per node (top level), how many objects moved, showed/hid, changed instances or repainted. */
function snapshot() {
  const snap = new Map<THREE.Object3D, string>();
  r!.scene.traverse(o => {
    let key = o.matrixWorld.elements.map(x => x.toFixed(3)).join(',') + (o.visible ? 'v' : 'h');
    const im = o as THREE.InstancedMesh;
    if (im.isInstancedMesh) { let h = im.count; const a = im.instanceMatrix.array; for (let i = 0; i < Math.min(a.length, im.count * 16); i += 7) h = (h * 31 + Math.round(a[i] * 1000)) | 0; key += `|i${h}`; }
    const m = o as THREE.Mesh;
    if (m.isMesh) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      const x = mat as THREE.MeshStandardMaterial;
      key += `|${x.opacity?.toFixed(3)}|${x.emissive?.getHexString?.()}|${x.emissiveIntensity?.toFixed(3)}|${x.color?.getHexString?.()}|${x.map?.version ?? ''}`;
    }
    snap.set(o, key);
  });
  return snap;
}
function nodeOf(o: THREE.Object3D) { let a: THREE.Object3D | null = o; while (a && a.parent && a.parent !== r!.scene) a = a.parent; return a?.userData?.__node ?? a?.name ?? '?'; }

async function changes(t: number, dt: number) {
  await at(t); r!.scene.updateMatrixWorld(true); const a = snapshot();
  await at(t + dt); r!.scene.updateMatrixWorld(true); const b = snapshot();
  const by: Record<string, number> = {};
  for (const [o, k] of b) if (a.get(o) !== k) { const n = String(nodeOf(o)); by[n] = (by[n] ?? 0) + 1; }
  return by;
}

// --- WebGPU: the same world, drawn by three's WebGPU renderer, with screen-space bounce light, AO and TRAA ------
// The world is built by the players' Renderer3D (WebGL) and its scene drawn again by a WebGPURenderer (three r186 shares
// one core between 'three' and 'three/webgpu'). The look's environment is a WebGL PMREM, so the board turn's studio is
// built again for WebGPU (a dark 100-unit room, one big softbox high on the far right, a faint strip on the near left).
function studio() {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(100, 100, 100), new THREE.MeshBasicMaterial({ color: new THREE.Color('#0b0c0e'), side: THREE.BackSide })));
  const panel = (w: number, h: number, x: number, y: number, z: number, col: string, k: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  panel(80, 56, 22, 40, -28, '#ffffff', 1.6);
  panel(36, 14, -40, 16, 30, '#cfd8e6', .35);
  return env;
}

type GpuOpts = { env?: 'studio' | 'probe'; stage?: 'color' | 'gi' | 'composite' | 'traa'; width?: number; height?: number; frames?: number; gi?: boolean; slices?: number; steps?: number; giIntensity?: number; aoIntensity?: number; radius?: number; exposure?: number };
async function gpuStill(o: GpuOpts) {
  const W = o.width ?? 1920, H = o.height ?? 1080;
  const scene = r!.scene, cam = (r!.camera as THREE.PerspectiveCamera).clone();
  cam.aspect = W / H; cam.updateProjectionMatrix();
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const gpu = new WGPU.WebGPURenderer({ canvas, antialias: !o.gi, forceWebGL: false });
  await gpu.init();
  gpu.setPixelRatio(1); gpu.setSize(W, H, false);
  gpu.shadowMap.enabled = true; gpu.shadowMap.type = THREE.PCFShadowMap;
  // tone mapping and exposure as the take's look set them on the players' renderer (ACES, AgX…)
  gpu.toneMapping = r!.renderer.toneMapping; gpu.toneMappingExposure = o.exposure ?? r!.renderer.toneMappingExposure;
  gpu.outputColorSpace = THREE.SRGBColorSpace;
  const env0 = scene.environment, envI = (scene as unknown as { environmentIntensity: number }).environmentIntensity;
  const pm = new WGPU.PMREMGenerator(gpu);
  // the environment again for WebGPU (the players' is a WebGL PMREM): the probe the take's shell asks for (an interior's
  // empty-room HDR, at its envIntensity), else the Black Studio board turn's room
  const probe = input!.seq.instances.find(n => typeof n.params?.probe === 'string')?.params;
  if ((o.env ?? (probe ? 'probe' : 'studio')) === 'probe' && probe) {
    const hdr = await new HDRLoader().loadAsync(probe.probe as string);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = pm.fromEquirectangular(hdr).texture;
    (scene as unknown as { environmentIntensity: number }).environmentIntensity = Number(probe.envIntensity ?? 1);
  } else scene.environment = pm.fromScene(studio(), .08).texture;
  const started = performance.now();
  let pipeline: WGPU.RenderPipeline | null = null;
  try {
    pipeline = new WGPU.RenderPipeline(gpu);
    if (!o.gi) {
      pipeline.outputNode = TSL.pass(scene, cam);
    } else {
      const sp = TSL.pass(scene, cam);
      sp.setMRT(TSL.mrt({ output: TSL.output, diffuseColor: TSL.diffuseColor, normal: TSL.directionToColor(TSL.normalView), velocity: TSL.velocity }));
      const color = sp.getTextureNode('output'), diffuse = sp.getTextureNode('diffuseColor'), depth = sp.getTextureNode('depth');
      const normalTex = sp.getTextureNode('normal'), vel = sp.getTextureNode('velocity');
      sp.getTexture('diffuseColor').type = THREE.UnsignedByteType; sp.getTexture('normal').type = THREE.UnsignedByteType;
      const normal = TSL.sample((uv: unknown) => TSL.colorToDirection(normalTex.sample(uv as never)));
      const gi = ssgi(color, depth, normal, cam);
      gi.sliceCount.value = o.slices ?? 3; gi.stepCount.value = o.steps ?? 16;
      if (o.giIntensity !== undefined) gi.giIntensity.value = o.giIntensity;
      if (o.aoIntensity !== undefined) gi.aoIntensity.value = o.aoIntensity;
      if (o.radius !== undefined) gi.radius.value = o.radius;
      const composite = TSL.vec4(TSL.add(color.rgb.mul(gi.a), diffuse.rgb.mul(gi.rgb)), color.a);
      const stage = o.stage ?? 'traa';
      pipeline.outputNode = stage === 'color' ? color : stage === 'gi' ? TSL.vec4(gi.rgb, 1) : stage === 'composite' ? composite : traa(composite, depth, vel, cam);
    }
    const n = o.gi ? (o.frames ?? 48) : 1;
    for (let k = 0; k < n; k++) await pipeline.renderAsync();
    const png = canvas.toDataURL('image/png');
    return { png, ms: performance.now() - started };
  } finally {
    scene.environment = env0; (scene as unknown as { environmentIntensity: number }).environmentIntensity = envI;
    pm.dispose(); pipeline?.dispose(); gpu.dispose();
  }
}

// --- the world for Blender: its meshes and materials as glTF, its instances as matrices, what glTF can't say beside -----
// Every shown mesh goes in at its place with its material (each material named m<n>, so the Blender side can find it);
// an instanced mesh goes in once, as a prototype inst<k> at the origin, and its instances' world matrices (three.js axes,
// column-major, the mesh's own world matrix applied) go to a separate buffer: Blender's importer would make an object
// per instance, and the board has some 218,000. glTF has no bump maps, additive blending or instance colours: those,
// the camera and the lights go in the sidecar.
type WorldExtras = {
  t: number;
  materials: { name: string; kind: string; additive: boolean; color: number[]; opacity: number; bump?: number; bumpScale?: number; instanceColor?: boolean; toneMapped: boolean; doubleSided: boolean; shadowOnly?: boolean }[];
  textures: { w: number; h: number; flipY: boolean; repeat: [number, number]; offset: [number, number] }[];
  instanced: { name: string; count: number; colors: boolean; node: string }[];
  camera: { position: number[]; quaternion: number[]; fov: number; aspect: number; near: number; far: number };
  // (name: what the look calls it, e.g. 'window' for the light only the window's slats shade; shadowIntensity: how much of
  // it a shadow takes away, three.js's shadow.intensity)
  lights: { type: string; name: string; color: number[]; intensity: number; direction: number[] | null; ground: number[] | null; castShadow: boolean; shadowIntensity: number }[];
  background: number[] | null; environmentIntensity: number; exposure: number; toneMapping: number;
};
async function worldExport(t: number) {
  await at(t);
  const scene = r!.scene; scene.updateMatrixWorld(true);
  const out = new THREE.Scene(), names = new Map<THREE.Material, THREE.Material>(), mats: WorldExtras['materials'] = [];
  const texs = new Map<THREE.Texture, number>(), texList: WorldExtras['textures'] = [], pngs: string[] = [];
  const instanced: WorldExtras['instanced'] = [], matrices: number[] = [], colors: number[] = [];
  const lin = (c?: THREE.Color) => c ? [c.r, c.g, c.b] : [0, 0, 0];
  const texOf = (x?: THREE.Texture | null) => {
    if (!x?.image) return undefined;
    let i = texs.get(x); if (i !== undefined) return i;
    const img = x.image as HTMLCanvasElement, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    if (!c.width || !c.height) return undefined;
    // (flipped as three.js uploads a flipY texture, so Blender's UVs, which are glTF's flipped, land on the same texels)
    const g = c.getContext('2d')!;
    if (x.flipY) { g.translate(0, c.height); g.scale(1, -1); }
    g.drawImage(img as CanvasImageSource, 0, 0);
    i = texList.length; texs.set(x, i); pngs.push(c.toDataURL('image/png'));
    texList.push({ w: c.width, h: c.height, flipY: x.flipY, repeat: [x.repeat.x, x.repeat.y], offset: [x.offset.x, x.offset.y] });
    return i;
  };
  // a material named for the Blender side (a copy, so the players' own keep their names)
  const named = (m: THREE.Material, instColor: boolean) => {
    let c = names.get(m);
    if (!c) {
      const n = `m${mats.length}`;
      c = m.clone(); c.name = n; names.set(m, c);
      const s = m as THREE.MeshStandardMaterial & { bumpMap?: THREE.Texture; bumpScale?: number };
      mats.push({ name: n, kind: (m as THREE.MeshBasicMaterial).isMeshBasicMaterial ? 'unlit' : (m as THREE.MeshLambertMaterial).isMeshLambertMaterial ? 'lambert' : 'lit',
        additive: m.blending === THREE.AdditiveBlending, color: lin(s.color), opacity: m.opacity, bump: texOf(s.bumpMap), bumpScale: s.bumpScale, instanceColor: instColor, toneMapped: m.toneMapped, doubleSided: m.side === THREE.DoubleSide,
        // a shape that only casts shadow (the look's window): never drawn, its shadow kept
        ...(m.colorWrite === false && { shadowOnly: true }) });
    }
    return c;   // (one copy per material, so the glTF has each once)
  };
  const shown = (o: THREE.Object3D) => { for (let a: THREE.Object3D | null = o; a; a = a.parent) if (!a.visible) return false; return true; };
  const nodeOf2 = (o: THREE.Object3D) => { let n = '?'; for (let a: THREE.Object3D | null = o; a && a !== scene; a = a.parent) if (a.userData.__node) n = a.userData.__node; return n; };
  let k = 0;
  scene.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !shown(o)) return;
    const list = Array.isArray(m.material) ? m.material : [m.material];
    if (list.every(x => !x.visible || (x.transparent && x.opacity <= .003))) return;
    if ((m.material as THREE.Material).type === 'ShadowMaterial') return;   // (a shadow catcher: Cycles' floor takes shadows itself)
    const im = o as THREE.InstancedMesh;
    if (im.isInstancedMesh && im.count === 0) return;
    const mat = Array.isArray(m.material) ? m.material.map(x => named(x, !!im.instanceColor)) : named(m.material, !!im.instanceColor);
    const e = new THREE.Mesh(m.geometry, mat);
    if (im.isInstancedMesh) {
      e.name = `inst${instanced.length}`;
      const w = new THREE.Matrix4(), mi = new THREE.Matrix4();
      for (let j = 0; j < im.count; j++) { im.getMatrixAt(j, mi); w.multiplyMatrices(m.matrixWorld, mi); matrices.push(...w.elements); }
      if (im.instanceColor) { const c = im.instanceColor.array as Float32Array; for (let j = 0; j < im.count * 3; j++) colors.push(c[j]); }
      instanced.push({ name: e.name, count: im.count, colors: !!im.instanceColor, node: nodeOf2(o) });
    } else {
      e.name = `${nodeOf2(o).replace(/[^\w:-]/g, '_')}#${k++}`;
      m.matrixWorld.decompose(e.position, e.quaternion, e.scale);
    }
    out.add(e);
  });
  const glb = await new GLTFExporter().parseAsync(out, { binary: true, onlyVisible: false, maxTextureSize: 4096 }) as ArrayBuffer;
  const cam = r!.camera as THREE.PerspectiveCamera, lights: WorldExtras['lights'] = [];
  scene.traverse(o => {
    const l = o as THREE.Light; if (!l.isLight) return;
    const dl = l as THREE.DirectionalLight;
    lights.push({ type: l.type, name: l.name, color: lin(l.color), intensity: l.intensity, castShadow: l.castShadow, shadowIntensity: (l as THREE.DirectionalLight).shadow?.intensity ?? 1,
      ground: (l as THREE.HemisphereLight).isHemisphereLight ? lin((l as THREE.HemisphereLight).groundColor) : null,
      direction: dl.isDirectionalLight ? new THREE.Vector3().subVectors(dl.target.getWorldPosition(new THREE.Vector3()), dl.getWorldPosition(new THREE.Vector3())).normalize().toArray() : null });
  });
  const extras: WorldExtras = {
    t, materials: mats, textures: texList, instanced,
    camera: { position: cam.position.toArray(), quaternion: cam.quaternion.toArray(), fov: cam.fov, aspect: cam.aspect, near: cam.near, far: cam.far },
    lights, background: scene.background instanceof THREE.Color ? lin(scene.background) : null,
    environmentIntensity: (scene as unknown as { environmentIntensity?: number }).environmentIntensity ?? 1, exposure: r!.renderer.toneMappingExposure, toneMapping: r!.renderer.toneMapping,
  };
  const b64 = (u: Uint8Array) => { let s2 = ''; for (let i = 0; i < u.length; i += 0x8000) s2 += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s2); };
  return { extras, pngs, glb: b64(new Uint8Array(glb)), matrices: b64(new Uint8Array(new Float32Array(matrices).buffer)), colors: b64(new Uint8Array(new Float32Array(colors).buffer)) };
}

/**
 * One node's model for the Blender round trip (scripts/model-trip): the object its type built (or what the type marks
 * as its model, userData.modelRoot: the part a GLB in params.model replaces), at its rest pose, as glTF with its
 * hierarchy, names and pivots kept, so Blender polishes the same parts the type moves.
 */
/**
 * What the glTF exporter is handed, made finite: a part can carry NaN (an instance placed from an undefined value, a
 * vertex of a zero-sized shape) that the players simply never draw, but the exporter writes as null bounds and Blender
 * then refuses the whole file. Instances with a NaN matrix are shrunk to nothing (as unseen as in the players), NaN in
 * an attribute becomes 0. Run after recording, so the players' own geometry changing does not matter.
 */
function finite(root: THREE.Object3D) {
  const zero = new THREE.Matrix4().makeScale(0, 0, 0), m = new THREE.Matrix4();
  root.traverse(n => {
    const im = n as THREE.InstancedMesh;
    if (im.isInstancedMesh) for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); if (m.elements.some(v => !Number.isFinite(v))) im.setMatrixAt(i, zero); }
    const g = (n as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    if (g?.attributes) for (const a of Object.values(g.attributes)) { const arr = (a as THREE.BufferAttribute).array as Float32Array; if (arr && arr.some?.(v => !Number.isFinite(v))) { for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) arr[i] = 0; (a as THREE.BufferAttribute).needsUpdate = true; } }
  });
  return root;
}

// a deep copy that survives parts keeping objects in userData (a gate's userData.print = its mesh, a tower's .mat):
// three's clone() copies userData through JSON, which throws on such references, so the copy carries only the plain keys
function cloneLoose(root: THREE.Object3D) {
  const kept = new Map<THREE.Object3D, Record<string, unknown>>();
  root.traverse(n => {
    const plain: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(n.userData)) { try { JSON.stringify(v); plain[k] = v; } catch { /* a reference: left out */ } }
    kept.set(n, n.userData); n.userData = plain;
  });
  try { return root.clone(true); } finally { for (const [n, u] of kept) n.userData = u; }
}

async function partExport(id: string, t: number) {
  await at(t);
  const o = r!.objectOf(id);
  if (!o) throw new Error(`No node "${id}" is shown at ${t} s.`);
  const root = (o.userData.modelRoot as THREE.Object3D | undefined) ?? o, copy = cloneLoose(root);
  copy.position.set(0, 0, 0); copy.rotation.set(0, 0, 0); copy.scale.setScalar(1);
  copy.traverse(n => { n.visible = true; const m = n as THREE.Mesh; if (m.isMesh) for (const x of Array.isArray(m.material) ? m.material : [m.material]) if (x.userData.base !== undefined) { x.opacity = x.userData.base; x.transparent = !!x.userData.clear || !!x.userData.seeThrough; } });
  const names: string[] = []; copy.traverse(n => { if (n.name) names.push(n.name); });
  const glb = await new GLTFExporter().parseAsync(finite(copy), { binary: true, onlyVisible: false, maxTextureSize: 4096 }) as ArrayBuffer;
  const u = new Uint8Array(glb); let s2 = ''; for (let i = 0; i < u.length; i += 0x8000) s2 += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return { glb: btoa(s2), names, scale: root === o ? 1 : root.getWorldScale(new THREE.Vector3()).x / o.getWorldScale(new THREE.Vector3()).x };
}

/**
 * A take recorded for Blender (scripts/model-trip/render-take.ts): at each moment, the camera, and for each node its
 * root's world matrix, its opacity and its named parts' matrices (each relative to its parent); and once, for a node
 * drawn by code (not a model with a .blend), its model as glTF (root at identity, names kept). three.js axes.
 */
/**
 * An instanced mesh coloured per instance (the memory list's cells) split into one instanced mesh per colour, each with
 * its material in that colour: Blender's glTF importer drops instance colours, and every cell came out white. A
 * material marked userData.glowBlue (a take that makes the bits glow) gives its blue copies that glow as emission. Each
 * copy keeps the mesh's number (userData.vis), so Blender hides them together.
 */
function splitByInstanceColour(root: THREE.Object3D) {
  const found: THREE.InstancedMesh[] = [];
  root.traverse(n => { const im = n as THREE.InstancedMesh; if (im.isInstancedMesh && im.instanceColor && im.count > 0) found.push(im); });
  const c = new THREE.Color(), m4 = new THREE.Matrix4();
  for (const im of found) {
    const groups = new Map<string, number[]>();
    for (let i = 0; i < im.count; i++) { im.getColorAt(i, c); const k = c.getHexString(); if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(i); }
    for (const [hex, idx] of groups) {
      const tint = new THREE.Color('#' + hex), recolour = (x: THREE.Material) => {
        const y = x.clone() as THREE.MeshStandardMaterial; if (y.color) y.color.multiply(tint);
        const glow = x.userData.glowBlue as number | undefined;
        if (glow && y.emissive && tint.b > .1 && tint.b > tint.r * 2) { y.emissive.copy(tint); y.emissiveIntensity = glow; }
        return y;
      };
      const part = new THREE.InstancedMesh(im.geometry, Array.isArray(im.material) ? im.material.map(recolour) : recolour(im.material), idx.length);
      idx.forEach((i, k) => { im.getMatrixAt(i, m4); part.setMatrixAt(k, m4); });
      part.position.copy(im.position); part.quaternion.copy(im.quaternion); part.scale.copy(im.scale);
      part.name = im.name; part.userData = { ...im.userData }; part.castShadow = im.castShadow; part.receiveShadow = im.receiveShadow;
      im.parent!.add(part);
    }
    im.removeFromParent();
  }
}

async function recordTake(times: number[]) {
  type Rec = { type: string; params: Record<string, unknown>; model?: string; root?: string; glb?: string; frames: { m: number[] | null; a: number; parts: Record<string, number[]>; ch: Record<string, number>; hid?: number[]; col?: Record<number, number[]> }[]; canvases?: Record<string, { i: number; url: string }[]> };
  const nodes: Record<string, Rec> = {}, camera: { m: number[]; fov: number; ortho: number; focus?: number }[] = [];
  const b64 = (u: Uint8Array) => { let s2 = ''; for (let i = 0; i < u.length; i += 0x8000) s2 += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s2); };
  // (kept for reference: the old average, no longer used)
  const opacity = (o: THREE.Object3D) => { let a = 0, n = 0; o.traverse(m => { const mesh = m as THREE.Mesh; if (!mesh.isMesh) return; let seen = mesh.visible; for (let p = mesh.parent; p && seen && p !== o.parent; p = p.parent) seen = p.visible; for (const x of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) { a += seen ? (x.userData.base !== undefined ? x.opacity / (x.userData.base || 1) : x.opacity) : 0; n++; } }); return n ? a / n : 0; };
  // a mesh printed from a canvas that redraws (a page scrolling, a pencil mark going on): its canvas each time it
  // changes, so Blender plays it as an image sequence (a canvas seen once is its first look in the glTF)
  const canvasMeshes = (o: THREE.Object3D) => { const out: THREE.Mesh[] = []; o.traverse(n => { const m = n as THREE.Mesh; const map = m.isMesh && !Array.isArray(m.material) ? (m.material as THREE.MeshStandardMaterial).map : null; if (map && (map as THREE.CanvasTexture).isCanvasTexture) out.push(m); }); return out; };
  const seenVersion = new Map<THREE.Texture, number>();
  for (const [i, t] of times.entries()) {
    // how far it has got, read by render-take every 2 s while several pages record at once
    (window as unknown as { __recAt?: [number, number] }).__recAt = [i, times.length];
    await new Promise(res => setTimeout(res, 0));   // (lets that read in between frames)
    const state = await at(t);
    r!.scene.updateMatrixWorld(true);
    const cam = r!.camera as THREE.PerspectiveCamera & THREE.OrthographicCamera;
    // (focus: where the look's depth of field was sharp on this frame, mm along the view, when it has one)
    camera.push({ m: cam.matrixWorld.elements.slice(), fov: cam.isPerspectiveCamera ? cam.fov : 0, ortho: cam.isOrthographicCamera ? cam.top - cam.bottom : 0, ...(typeof cam.userData.focus === 'number' && { focus: cam.userData.focus }) });
    const walk = (l: { id: string; type: string; params: Record<string, unknown>; children: unknown[] }) => {
      const o = r!.objectOf(l.id);
      if (o && l.type !== 'camera' && l.type !== 'group') {
        const model = typeof l.params.model === 'string' && l.params.model ? l.params.model : undefined;
        // the root: what the type marks as its model's root (userData.modelRoot: the GLB's root once it has loaded)
        const root: THREE.Object3D = model ? (o.userData.modelRoot as THREE.Object3D | undefined) ?? o : o;
        let e = nodes[l.id];
        if (!e) {
          e = nodes[l.id] = { type: l.type, params: l.params, ...(model && { model, root: root.name }), frames: [] };
          // each canvas-printed mesh a name of its own (a print's group and its printed face were both "print", so
          // their motion was keyed onto one), before the glTF copy is taken
          if (!model) canvasMeshes(o).forEach((m, k) => { m.name = `canvas-${k}`; });
          // every other repeated name made its own (a flap tag's two rows both name their tiles flap-tile-1…: the parts
          // map kept one row's motion, and Blender put it on the other row's tiles); parts hold their own references
          if (!model) { const seen = new Map<string, number>(); o.traverse(n => { if (!n.name || n === o) return; const c = seen.get(n.name) ?? 0; seen.set(n.name, c + 1); if (c) n.name = `${n.name}~${c + 1}`; }); }
        }
        // a node that shows only later (or has gone) has a frame at every moment, hidden where it is not
        while (e.frames.length < i) e.frames.push({ m: null, a: 0, parts: {}, ch: {} });
        // (2026-11-20) a code node's glTF is its look on the last frame it shows in, copied once after the frames: the copy
        // here was made again on every frame (e.glb = '' read as no glTF yet), 2.2 s a frame for the AI app's 110 nodes
        if (!model) {
          const own: THREE.Mesh[] = []; o.traverse(n => { if ((n as THREE.Mesh).isMesh) own.push(n as THREE.Mesh); }); (e as unknown as { meshes: THREE.Mesh[] }).meshes = own;
          (e as unknown as { last: number }).last = i;
        }
        const parts: Record<string, number[]> = {};
        root.traverse(n => { if (n === root || !n.name || !n.parent) return; parts[n.name] = n.matrix.elements.slice(); if (!n.matrixAutoUpdate) n.updateMatrix(); });
        // its opacity is the node's own fade (what the player's fade uses), never an average over its meshes (hidden ones and
        // clear glass dragged a solid board down to 0.65, so Blender drew it as smoked glass); which meshes are hidden now
        const fadeA = (l as unknown as { at?: { a?: number } }).at?.a ?? 1, meshes = (e as unknown as { meshes?: THREE.Mesh[] }).meshes ?? [], hid: number[] = [];
        meshes.forEach((mm, k) => { let seen = mm.visible; for (let p = mm.parent; p && seen && p !== o.parent; p = p.parent) seen = p.visible; if (!seen) hid.push(k); });
        // (2026-11-20) each mesh's material colour where it changes (a status ball turning red, then sage): the glTF has
        // one look, the last; Blender keys these as steps. A stretch's first frame says every colour, so stretches join
        const said = ((e as unknown as { cols?: Map<number, string> }).cols ??= new Map()), col: Record<number, number[]> = {};
        meshes.forEach((mm, k) => {
          const c = ((Array.isArray(mm.material) ? mm.material[0] : mm.material) as THREE.MeshStandardMaterial | undefined)?.color;
          if (!c?.isColor) return;
          const hex = c.getHexString();
          if (said.get(k) !== hex) { said.set(k, hex); col[k] = [c.r, c.g, c.b]; }
        });
        e.frames.push({ m: root.matrixWorld.elements.slice(), a: o.visible ? Math.max(0, Math.min(1, fadeA)) : 0, parts, ch: { ...(l as unknown as { ch: Record<string, number> }).ch }, hid, ...(Object.keys(col).length && { col }) });
        if (!model) for (const m of canvasMeshes(o)) {
          const mat = m.material as THREE.MeshStandardMaterial, tex = mat.map as THREE.CanvasTexture;
          if (seenVersion.get(tex) === tex.version) continue;
          seenVersion.set(tex, tex.version);
          const see = mat.alphaTest > 0 || mat.transparent, src = tex.image as HTMLCanvasElement;
          // turned upside down as the glTF exporter turns a flipY texture, so the sequence lies as its first look did
          const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
          const cx = cv.getContext('2d')!; if (tex.flipY) { cx.translate(0, cv.height); cx.scale(1, -1); } cx.drawImage(src, 0, 0);
          ((e.canvases ??= {})[m.name] ??= []).push({ i, url: see ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', .92) });
        }
      }
      for (const k of l.children as typeof l[]) walk(k);
    };
    for (const l of state.layers) walk(l as never);
  }
  (window as unknown as { __recAt?: [number, number] }).__recAt = [times.length, times.length];
  for (const e of Object.values(nodes)) while (e.frames.length < times.length) e.frames.push({ m: null, a: 0, parts: {}, ch: {} });
  void opacity;
  // each code node copied as it looks on the last frame it shows in (the world drawn at that moment again, once for each
  // such moment, the last frame's nodes last), and its glTF made at once, while its canvases still show that moment
  const lastOf = new Map<number, string[]>();
  for (const [id, e] of Object.entries(nodes)) { const k = (e as unknown as { last?: number }).last; if (k !== undefined) lastOf.set(k, [...lastOf.get(k) ?? [], id]); delete (e as unknown as { meshes?: unknown }).meshes; delete (e as unknown as { last?: unknown }).last; delete (e as unknown as { cols?: unknown }).cols; }
  for (const k of [...lastOf.keys()].sort((a, b) => a - b)) {
    if (k !== times.length - 1 || lastOf.size > 1) { await at(times[k]); r!.scene.updateMatrixWorld(true); }
    for (const id of lastOf.get(k)!) {
      const o = r!.objectOf(id);
      if (!o) continue;
      const copy = cloneLoose(o); copy.position.set(0, 0, 0); copy.rotation.set(0, 0, 0); copy.scale.setScalar(1); copy.name = id;
      copy.traverse(n => { n.visible = true; const m = n as THREE.Mesh; if (m.isMesh) for (const x of Array.isArray(m.material) ? m.material : [m.material]) if (x.userData.base !== undefined) x.opacity = x.userData.base; });
      // each mesh numbered (in the same order as the player's own, so each frame can say which are hidden there: the
      // copy shows them all), and the player's preview lamps left out: Cycles lights from the glowing traces themselves
      { let n2 = 0; copy.traverse(n => { if ((n as THREE.Mesh).isMesh) { n.userData.vis = n2++; n.userData.cast = n.castShadow ? 1 : 0; } });
        const lights: THREE.Object3D[] = []; copy.traverse(n => { if ((n as THREE.Light).isLight) lights.push(n); }); lights.forEach(n => n.removeFromParent()); }
      splitByInstanceColour(copy);
      nodes[id].glb = b64(new Uint8Array(await new GLTFExporter().parseAsync(finite(copy), { binary: true, onlyVisible: false, maxTextureSize: 4096 }) as ArrayBuffer));
    }
  }
  return { camera, nodes, times };
}

declare global { interface Window { __world?: { ready: boolean; probe(i: Frames3DInput, times: number[]): Promise<unknown>; gpu(i: Frames3DInput, t: number, runs: GpuOpts[]): Promise<unknown>; world(i: Frames3DInput, t: number): Promise<unknown>; part(i: Frames3DInput, t: number, id: string): Promise<unknown>; record(i: Frames3DInput, times: number[]): Promise<unknown> } } }
window.__world = {
  ready: true,
  async probe(i, times) {
    await load(i);
    // name each top-level object after its node, so changes can say whose they are
    const out: unknown[] = [];
    for (const t of times) {
      const state = await at(t);
      for (const l of state.layers) { const o = r!.objectOf(l.id); if (o) o.userData.__node = `${l.type}:${l.id}`; }
      out.push({ ...stats(t), changes: await changes(t, 1 / 30) });
    }
    return out;
  },
  async record(i, times) {
    await load(i);
    return recordTake(times);
  },
  async part(i, t, id) {
    await load(i);
    return partExport(id, t);
  },
  async world(i, t) {
    await load(i);
    const state = await at(t);
    for (const l of state.layers) { const o = r!.objectOf(l.id); if (o) o.userData.__node = `${l.type}:${l.id}`; }
    return worldExport(t);
  },
  async gpu(i, t, runs) {
    await load(i);
    await at(t);
    const out = [];
    for (const o of runs) {
      try { out.push({ ...o, ...(await gpuStill(o)) }); } catch (e) { out.push({ ...o, error: (e as Error).stack ?? String(e) }); }
    }
    return out;
  },
};
