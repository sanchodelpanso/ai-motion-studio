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
    // (2026-11-24) an ordinary object whose matrix went NaN (a dash segment of the note part before its line starts) is
    // shrunk to nothing too: the exporter writes the NaN as null in the node's matrix, which Blender cannot parse
    if (n.matrix.elements.some(v => !Number.isFinite(v)) || [n.position, n.scale].some(v => !Number.isFinite(v.x + v.y + v.z))) {
      n.position.set(0, 0, 0); n.quaternion.identity(); n.scale.set(0, 0, 0); n.updateMatrix(); n.matrix.copy(zero);
    }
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
 * An instanced mesh coloured per instance (the memory list's cells) split into one instanced mesh per colour, each with
 * its material in that colour: Blender's glTF importer drops instance colours, and every cell came out white. A
 * material marked userData.glowBlue (a take that makes the bits glow) gives its blue copies that glow as emission. Each
 * copy keeps the mesh's id (userData.part), so Blender hides and fades them together.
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

/**
 * What the recorder leaves out of a code node (its glTF and its frames): a light, a camera, a point, a plain (1 px) line. A
 * wide line (Line2) and a sprite are not left out: the glTF holds them as line segments and a plane (wireOf, billOf), and
 * Blender draws tubes and a plane that faces the camera.
 */
// (a part tags what only the player's draw order shows, userData.webglOnly: the like dot's halo and glow sprite, buried under the
// screen there, drew as a hard disc on top of it in Blender)
const unseen = (n: THREE.Object3D) => { const x = n as unknown as Record<string, unknown>; return !!(x.isLight || x.isCamera || x.isPoints || x.isLine || (x.userData as Record<string, unknown> | undefined)?.webglOnly); };
/** A wide line (three's Line2 / LineSegments2, a Mesh of instanced segments): Blender draws it as tubes along its segments. */
const isWire = (n: THREE.Object3D) => { const x = n as unknown as Record<string, unknown>; return !!(x.isLine2 || x.isLineSegments2); };
const isSprite = (n: THREE.Object3D) => !!(n as THREE.Sprite).isSprite;
const r4 = (v: number) => Math.round((Number.isFinite(v) ? v : 0) * 1e4) / 1e4;
/** One material as the player draws it, eight numbers pushed on `out`: opacity (0 when hidden, 1 when not transparent), colour r g b, emissive r g b, emissive intensity. */
const pushState = (m: THREE.Material, out: number[]) => {
  const s = m as THREE.MeshStandardMaterial, c = s.color, e = s.emissive;
  out.push(m.visible === false ? 0 : r4(m.transparent ? m.opacity : 1),
    c?.isColor ? r4(c.r) : 1, c?.isColor ? r4(c.g) : 1, c?.isColor ? r4(c.b) : 1,
    e?.isColor ? r4(e.r) : 0, e?.isColor ? r4(e.g) : 0, e?.isColor ? r4(e.b) : 0, e?.isColor ? r4(s.emissiveIntensity ?? 1) : 1);
};
/** A material copy that may carry no reference (a part keeps objects in userData, which clone() copies through JSON). */
const cloneMat = (x: THREE.Material) => { const u = x.userData; x.userData = {}; try { return x.clone(); } finally { x.userData = u; } };

/**
 * A wide line (Line2 / LineSegments2) as plain line segments: its instanced segments' end points, two vertices a segment, in
 * the segments' order (a line that draws itself in shows the first n of them). The extras carry its width in mm (worldUnits)
 * or px; Blender draws each segment as a thin tube (blender_take.py, a geometry-nodes group, `wire`).
 */
function wireOf(s: THREE.Mesh, pid: string) {
  const g = s.geometry as THREE.InstancedBufferGeometry, a = g.attributes.instanceStart as THREE.InterleavedBufferAttribute, b = g.attributes.instanceEnd as THREE.InterleavedBufferAttribute;
  const n = a?.count ?? 0, pos = new Float32Array(n * 6);
  for (let k = 0; k < n; k++) { pos[k * 6] = a.getX(k); pos[k * 6 + 1] = a.getY(k); pos[k * 6 + 2] = a.getZ(k); pos[k * 6 + 3] = b.getX(k); pos[k * 6 + 4] = b.getY(k); pos[k * 6 + 5] = b.getZ(k); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const lm = s.material as unknown as { linewidth: number; worldUnits: boolean; color: THREE.Color };
  const ls = new THREE.LineSegments(geo, new THREE.MeshBasicMaterial({ color: lm.color.clone(), transparent: true }) as unknown as THREE.LineBasicMaterial);
  ls.userData = { part: pid, cast: 0, wire: { w: lm.linewidth, wu: lm.worldUnits ? 1 : 0, n } };
  return ls;
}

/**
 * A sprite (a quad that faces the camera, its object's scale its size) as a unit plane; Blender turns the plane to the
 * camera each frame (a Copy Rotation constraint on the camera). Its texture, colour and opacity go as a material's do.
 */
function billOf(sp: THREE.Sprite, pid: string) {
  const m = sp.material;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: m.map, color: m.color.clone(), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  pl.userData = { part: pid, cast: 0, bill: { rot: m.rotation, add: m.blending === THREE.AdditiveBlending ? 1 : 0 } };
  return pl;
}

/**
 * A take recorded for Blender (scripts/model-trip/render-take.ts), frame by frame: the camera, and for each node its
 * root's world matrix, its fade and its channels; and once, for a node drawn by code (not a model with a .blend), its
 * model as glTF (root at identity).
 *
 * What a code node does between frames is carried by OBJECT (2026-11-23), not by name or by position in a list. Each
 * object under its root has an id, its path of child positions ("r.3.a"), the same in every page that records a stretch
 * of the take, whether or not the type named it (a type moves its groups without naming them: v3's phone stood and
 * opened apart in the player and stayed lying and closed, as on its last frame, in Blender). A frame says only what changed since the
 * node's previous frame in the page; a node's first frame in a page, and its first after it was built again, say
 * everything and carry `rs` (what the node said before is void):
 *   parts  object id → its local matrix
 *   s      mesh id → 1 shown, 0 not (the chain of visible flags up to its root; a mesh not said is not there yet)
 *   c      mesh id → 1 casts a shadow, 0 not (the player's fade turns a fading node's off under a third)
 *   w      wide line id → how many of its segments are drawn (a line drawing itself in)
 *   t      mesh id → one entry per material slot, as the player draws it: [opacity, r, g, b, er, eg, eb, emissive intensity]
 * A model node (a .blend) still says its named parts, whole, each frame.
 */
async function recordTake(times: number[]) {
  type Slot = number[];
  type Fr = { m: number[] | null; a: number; parts: Record<string, number[]>; ch: Record<string, number>; rs?: 1; s?: Record<string, 0 | 1>; c?: Record<string, 0 | 1>; w?: Record<string, number>; t?: Record<string, Slot[]>; l?: Record<string, number[]> };
  type Rec = { type: string; params: Record<string, unknown>; model?: string; root?: string; glb?: string; gids?: string[]; used?: string[]; fps?: Record<string, string>; warn?: string[]; frames: Fr[]; canvases?: Record<string, { i: number; url: string }[]> };
  // what a code node's recording knows in this page: the ids it has given, what it last said of each object, and what it
  // needs for its glTF (the meshes ever shown, the ones ever see-through, a fingerprint of each mesh for the join to check)
  type Live = { obj: THREE.Object3D; ids: WeakMap<THREE.Object3D, string>; lastM: Map<string, number[]>; lastS: Map<string, 0 | 1>; lastC: Map<string, 0 | 1>; lastW: Map<string, number>; lastT: Map<string, number[]>; lastL: Map<string, string>; used: Set<string>; faded: Set<string>; fps: Record<string, string>; best: number; bestN: number };
  const nodes: Record<string, Rec> = {}, live = new Map<string, Live>(), camera: { m: number[]; fov: number; ortho: number; focus?: number }[] = [];
  const b64 = (u: Uint8Array) => { let s2 = ''; for (let i = 0; i < u.length; i += 0x8000) s2 += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s2); };
  const same16 = (a: number[], b: number[]) => { for (let k = 0; k < 16; k++) if (Math.abs(a[k] - b[k]) > 1e-6) return false; return true; };
  const fpOf = (m: THREE.Object3D) => {
    if (isSprite(m)) return 'sprite';
    const g = (m as THREE.Mesh).geometry;
    if (isWire(m)) return `${(g?.attributes?.instanceStart as THREE.InterleavedBufferAttribute | undefined)?.count ?? 0}w`;
    return `${g?.attributes?.position?.count ?? 0}:${g?.index?.count ?? 0}${(m as THREE.InstancedMesh).isInstancedMesh ? 'i' : ''}`;
  };
  /**
   * One code node's frame: every object under its root, said by id (what changed), into `fr`. Returns the mesh count and the
   * meshes printed from a canvas (that redraws: a page scrolling, a pencil mark going on). An object that cannot be drawn
   * in Blender has the id '' and is passed over.
   */
  const walkCode = (o: THREE.Object3D, lv: Live, fr: Fr) => {
    let n = 0;
    const canv: [THREE.Mesh, string][] = [], buf: number[] = [];
    const visit = (c: THREE.Object3D, pid: string, k: number, up: boolean) => {
      // a point lamp (the player lights the board with it): its place in the node's own space, its colour and intensity, when they change
      if ((c as THREE.PointLight).isPointLight) {
        const L = c as THREE.PointLight, lid = `${pid}.${k.toString(36)}`, p = new THREE.Vector3();
        c.updateWorldMatrix(true, false); p.setFromMatrixPosition(c.matrixWorld); o.worldToLocal(p);
        const on = up && c.visible && !(c.userData as Record<string, unknown>).webglOnly;
        const v = [r4(on ? L.intensity : 0), r4(L.color.r), r4(L.color.g), r4(L.color.b), r4(p.x), r4(p.y), r4(p.z), r4(L.distance), r4(L.decay)], key = v.join();
        if (lv.lastL.get(lid) !== key) { lv.lastL.set(lid, key); (fr.l ??= {})[lid] = v; }
      }
      let id = lv.ids.get(c);
      if (id === undefined) {
        if (unseen(c)) { lv.ids.set(c, ''); return; }
        id = `${pid}.${k.toString(36)}`; lv.ids.set(c, id);
      } else if (id === '') return;
      const vis = up && c.visible, me = c.matrix.elements, was = lv.lastM.get(id);
      if (!was || !same16(was, me)) { const cp = me.slice(); lv.lastM.set(id, cp); fr.parts[id] = cp; }
      const mesh = c as THREE.Mesh;
      if (mesh.isMesh || isSprite(c)) {
        n++;
        const shown = vis ? 1 : 0, cast = mesh.castShadow ? 1 : 0;
        if (lv.lastS.get(id) !== shown) { lv.lastS.set(id, shown); (fr.s ??= {})[id] = shown; if (shown) lv.used.add(id); }
        if (lv.lastC.get(id) !== cast) { lv.lastC.set(id, cast); (fr.c ??= {})[id] = cast; }
        if (lv.fps[id] === undefined) lv.fps[id] = fpOf(mesh);
        // a wide line: how many of its segments the player draws (it draws itself in, a part at a time)
        if (isWire(c)) {
          const g = mesh.geometry as THREE.InstancedBufferGeometry, total = (g.attributes.instanceStart as THREE.InterleavedBufferAttribute | undefined)?.count ?? 0;
          const cnt = Math.min(total, Number.isFinite(g.instanceCount) ? g.instanceCount : total);
          if (lv.lastW.get(id) !== cnt) { lv.lastW.set(id, cnt); (fr.w ??= {})[id] = cnt; }
        }
        // its materials as drawn, against what it last said (a flat list; a new one only when it changed)
        buf.length = 0;
        const mat = mesh.material;
        if (Array.isArray(mat)) for (const x of mat) pushState(x, buf); else pushState(mat, buf);
        const last = lv.lastT.get(id);
        let diff = !last || last.length !== buf.length;
        if (!diff) for (let q = 0; q < buf.length; q++) if (last![q] !== buf[q]) { diff = true; break; }
        if (diff) {
          lv.lastT.set(id, buf.slice());
          const slots: number[][] = [];
          for (let q = 0; q < buf.length; q += 8) { slots.push(buf.slice(q, q + 8)); if (buf[q] < .999) lv.faded.add(id); }
          (fr.t ??= {})[id] = slots;
        }
        const map = !Array.isArray(mat) ? (mat as THREE.MeshStandardMaterial).map : null;
        if (map && (map as THREE.CanvasTexture).isCanvasTexture) canv.push([mesh, id]);
      }
      const kids = c.children;
      for (let j = 0; j < kids.length; j++) visit(kids[j], id, j, vis);
    };
    const kids = o.children;
    for (let k = 0; k < kids.length; k++) visit(kids[k], 'r', k, true);
    return { n, canv };
  };
  const hidden = (): Fr => ({ m: null, a: 0, parts: {}, ch: {} });
  // where this page's time went (ms): the world drawn at each moment, and the walk of the code nodes' objects; read by render-take
  const stat = { at: 0, walk: 0, glb: 0 };
  const seenVersion = new Map<THREE.Texture, number>();
  for (const [i, t] of times.entries()) {
    // how far it has got, read by render-take every 2 s while several pages record at once
    (window as unknown as { __recAt?: [number, number] }).__recAt = [i, times.length];
    await new Promise(res => setTimeout(res, 0));   // (lets that read in between frames)
    const t0 = performance.now();
    const state = await at(t);
    r!.scene.updateMatrixWorld(true);
    stat.at += performance.now() - t0;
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
        if (!e) e = nodes[l.id] = { type: l.type, params: l.params, ...(model && { model, root: root.name }), frames: [] };
        // a node that shows only later (or has gone) has a frame at every moment, hidden where it is not
        while (e.frames.length < i) e.frames.push(hidden());
        // its opacity is the node's own fade (what the player's fade uses), never an average over its meshes (hidden ones and
        // clear glass dragged a solid board down to 0.65, so Blender drew it as smoked glass); a code node's meshes each say
        // their own opacity as drawn (t), which has the fade in it
        const fadeA = (l as unknown as { at?: { a?: number } }).at?.a ?? 1;
        const fr: Fr = { m: root.matrixWorld.elements.slice(), a: o.visible ? Math.max(0, Math.min(1, fadeA)) : 0, parts: {}, ch: { ...(l as unknown as { ch: Record<string, number> }).ch } };
        let canv: [THREE.Mesh, string][] = [];
        if (model) {
          root.traverse(n => { if (n === root || !n.name || !n.parent) return; fr.parts[n.name] = n.matrix.elements.slice(); if (!n.matrixAutoUpdate) n.updateMatrix(); });
        } else {
          let lv = live.get(l.id);
          if (!lv || lv.obj !== o) {   // first seen in this page, or built again (the player lets a node go that stayed faded out a while)
            lv = { obj: o, ids: new WeakMap(), lastM: new Map(), lastS: new Map(), lastC: new Map(), lastW: new Map(), lastT: new Map(), lastL: new Map(), used: lv?.used ?? new Set(), faded: lv?.faded ?? new Set(), fps: lv?.fps ?? {}, best: lv?.best ?? i, bestN: lv?.bestN ?? -1 };
            live.set(l.id, lv); fr.rs = 1;
          }
          const w0 = performance.now(), w = walkCode(o, lv, fr);
          stat.walk += performance.now() - w0;
          canv = w.canv;
          // the moment its glTF is taken: the one with the most meshes (a part that makes some later has them all at the end)
          if (w.n >= lv.bestN) { lv.bestN = w.n; lv.best = i; }
        }
        e.frames.push(fr);
        // a mesh printed from a canvas that redraws: its canvas each time it changes, so Blender plays it as an image sequence
        // (a canvas seen once is its first look in the glTF)
        for (const [m, id] of canv) {
          const mat = m.material as THREE.MeshStandardMaterial, tex = mat.map as THREE.CanvasTexture;
          if (seenVersion.get(tex) === tex.version) continue;
          seenVersion.set(tex, tex.version);
          const see = mat.alphaTest > 0 || mat.transparent, src = tex.image as HTMLCanvasElement;
          // turned upside down as the glTF exporter turns a flipY texture, so the sequence lies as its first look did
          const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
          const cx = cv.getContext('2d')!; if (tex.flipY) { cx.translate(0, cv.height); cx.scale(1, -1); } cx.drawImage(src, 0, 0);
          ((e.canvases ??= {})[id] ??= []).push({ i, url: see ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', .92) });
        }
      }
      for (const k of l.children as typeof l[]) walk(k);
    };
    for (const l of state.layers) walk(l as never);
  }
  (window as unknown as { __recAt?: [number, number] }).__recAt = [times.length, times.length];
  for (const e of Object.values(nodes)) while (e.frames.length < times.length) e.frames.push(hidden());
  // each code node copied as it looks on the moment it had most meshes (the world drawn at that moment again, once for each
  // such moment, the last frame's nodes last), and its glTF made at once, while its canvases still show that moment
  const g0 = performance.now();
  const bestOf = new Map<number, string[]>();
  for (const [id, lv] of live) bestOf.set(lv.best, [...bestOf.get(lv.best) ?? [], id]);
  for (const k of [...bestOf.keys()].sort((a, b) => a - b)) {
    if (k !== times.length - 1 || bestOf.size > 1) { await at(times[k]); r!.scene.updateMatrixWorld(true); }
    for (const id of bestOf.get(k)!) {
      const o = r!.objectOf(id), lv = live.get(id)!;
      if (!o) continue;
      // the ids it was recorded by (a node built again since is read afresh: same paths)
      let ids = lv.ids;
      if (o !== lv.obj) { ids = new WeakMap(); const give = (c: THREE.Object3D, pid: string, j: number) => { if (unseen(c)) return; const x = `${pid}.${j.toString(36)}`; ids.set(c, x); c.children.forEach((g, q) => give(g, x, q)); }; o.children.forEach((c, j) => give(c, 'r', j)); }
      const src: THREE.Object3D[] = []; o.traverse(n => src.push(n));
      const copy = cloneLoose(o); copy.position.set(0, 0, 0); copy.rotation.set(0, 0, 0); copy.scale.setScalar(1); copy.name = id;
      const dst: THREE.Object3D[] = []; copy.traverse(n => dst.push(n));
      const aligned = src.length === dst.length;
      if (!aligned) (nodes[id].warn ??= []).push(`its copy has ${dst.length} objects, the original ${src.length}: its objects cannot be told apart, so they are not moved, hidden or faded`);
      // each object tagged with its id (glTF extras: Blender keeps them as custom properties), each mesh with whether it
      // casts a shadow; each material made as it is with no fade on it (its opacity is said by the frames: t) and see-through
      // where a frame has it so; what Blender cannot draw is left out, and the player's preview lamps with it (Cycles lights
      // from the glowing parts themselves)
      const gids: string[] = [], drop: THREE.Object3D[] = [], swaps: [THREE.Object3D, THREE.Object3D][] = [], neutral = new Map<string, THREE.Material>();
      dst.forEach((n, j) => {
        n.visible = true;
        if (j === 0) return;
        if (aligned && unseen(src[j])) { drop.push(n); return; }
        const pid = aligned ? ids.get(src[j]) : undefined;
        if (pid !== undefined) n.userData.part = pid;
        // a wide line goes in as its segments (a line primitive: Blender makes edges of it) and a sprite as a plane; the
        // frames say each one's opacity, colour and whether it shows (t, s), and a line's drawn segments (w), as for a mesh
        if (aligned && pid !== undefined && (isWire(src[j]) || isSprite(src[j]))) {
          swaps.push([n, isWire(src[j]) ? wireOf(src[j] as THREE.Mesh, pid) : billOf(src[j] as THREE.Sprite, pid)]);
          gids.push(pid);
          return;
        }
        const m = n as THREE.Mesh;
        if (!m.isMesh) return;
        n.userData.cast = n.castShadow ? 1 : 0;
        // additive blending (a light spilled on the board) has no glTF: tagged, Blender builds it as emission added to what is behind
        const sm = (src[j] as THREE.Mesh).material, add = (Array.isArray(sm) ? sm[0] : sm)?.blending === THREE.AdditiveBlending;
        if (add) n.userData.add = 1;
        if (pid !== undefined) gids.push(pid);
        const tr = pid !== undefined && lv.faded.has(pid);
        // (a cutout, alphaTest, stays one: the exporter makes a transparent material alpha-blended and a cut-away page dissolved)
        const nm = (x: THREE.Material) => { const q = `${x.uuid}${tr ? 't' : ''}`; let c = neutral.get(q); if (!c) { c = cloneMat(x); c.opacity = x.blending === THREE.AdditiveBlending && !tr ? x.opacity : 1; c.visible = true; if (tr && !(x.alphaTest > 0)) c.transparent = true; neutral.set(q, c); } return c; };
        m.material = Array.isArray(m.material) ? m.material.map(nm) : nm(m.material);
      });
      drop.forEach(n => n.removeFromParent());
      for (const [o, rp] of swaps) { rp.position.copy(o.position); rp.quaternion.copy(o.quaternion); rp.scale.copy(o.scale); rp.name = o.name; o.parent!.add(rp); o.removeFromParent(); }
      splitByInstanceColour(copy);
      nodes[id].glb = b64(new Uint8Array(await new GLTFExporter().parseAsync(finite(copy), { binary: true, onlyVisible: false, maxTextureSize: 4096 }) as ArrayBuffer));
      nodes[id].gids = gids;
    }
  }
  stat.glb = performance.now() - g0;
  for (const [id, lv] of live) { nodes[id].used = [...lv.used]; nodes[id].fps = lv.fps; }
  (window as unknown as { __recStat?: typeof stat }).__recStat = stat;
  return { camera, nodes, times };
}

declare global { interface Window { __world?: { ready: boolean; probe(i: Frames3DInput, times: number[]): Promise<unknown>; gpu(i: Frames3DInput, t: number, runs: GpuOpts[]): Promise<unknown>; world(i: Frames3DInput, t: number): Promise<unknown>; part(i: Frames3DInput, t: number, id: string): Promise<unknown>; record(i: Frames3DInput, times: number[]): Promise<unknown>; shots(i: Frames3DInput, times: number[], width: number): Promise<string[]> } } }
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
  /** The world as the players draw it (WebGL, the look's own post pass) at each moment, from this input: JPEG data URLs, `width` px wide. */
  async shots(i, times, width) {
    const [fw, fh] = i.frame ?? [1600, 900];
    await load({ ...i, width, height: Math.round(width * fh / fw) });
    const out: string[] = [];
    for (const t of times) { await at(t); out.push(r!.canvas.toDataURL('image/jpeg', .93)); }
    return out;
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
