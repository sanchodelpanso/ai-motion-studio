// The interior room as a motion graph take, and back (library/skills/interior-reel): the room exported from Blender
// as GLB models (tools/interior/export_gltf.py, its manifest) becomes the take <scene>@interior, each model a node of
// the generic model component (tools/interior/engine/model.js) arriving on the choreography's beat, the camera on its
// keys, in the photoreal look (tools/interior/engine/photoreal.js: light map, probe, sky, AgX, accumulated draws).
// The take is then the one source of the reel's motion: Blender's final reads its arrivals, lamps and camera from it
// (reelMotion), so retiming on the app's timeline reaches the final render.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { MotionDoc } from '../src/mg/types.ts';
import { codeFile, codePath, readMotion, timingOf, updateMotion } from './motion/store.ts';
import { DATA_ROOT, ROOT, SCENES_DIR } from './paths.ts';
import { readStoryboard } from './storyboard-store.ts';

const ENGINE = path.join(ROOT, 'tools', 'interior', 'engine');
export const takeKey = (scene: string) => `${scene}@interior`;
/** Where a board's engine models live: served to the pages under /scenes/. */
export const engineFolder = (board: string) => path.join(SCENES_DIR, 'assets', board, 'interior');
export const engineUrl = (board: string) => `/scenes/assets/${board}/interior`;

type Vec = [number, number, number];
interface Choreography {
  seconds: number; vfov: number; lamps_on: number;
  arrivals: [string, string, number, number, Record<string, number>?][];
  glow: Record<string, Record<string, number>>;
  camera: [number, Vec, Vec][];
}
interface Manifest {
  url: string; models: { id: string; file: string; at_cm: Vec }[];
  lightmap?: { file: string; intensity: number }; probe?: { file: string }; background?: { file: string };
}

/** The board's own choreography (its interior folder), else the shipped one. */
export async function choreographyOf(board: string): Promise<Choreography> {
  const own = path.join(DATA_ROOT, 'interior', 'boards', board, 'choreography.json');
  return JSON.parse(await readFile(existsSync(own) ? own : path.join(ENGINE, 'choreography.json'), 'utf8')) as Choreography;
}

const cm = ([x, y, z]: Vec): Vec => [Math.round(x * 100), Math.round(z * 100), Math.round(-y * 100)];
const metres = ([x, y, z]: number[]): Vec => [x / 100, -z / 100, y / 100];

const ABOUT: Record<string, string> = {
  shell: 'The room itself: floor, walls and ceiling, the kitchen and tall unit, doors and curtains, in its baked light.',
  rug: 'The rug.', sofa: 'The sofa and its pillows.', lounge_chair: 'The lounge chair.', coffee_table: 'The coffee table.',
  sideboard: 'The sideboard.', art: 'The framed art.', fig_tree: 'The fig tree.', dining_table: 'The dining table.',
  pampas: 'Pampas plumes in their vase.', pendant: 'The pendant lamp.', sconce: 'The wall sconces.', wl: 'The wall lamp.',
};

/** Write the take from the board's exported models and choreography, and make it the one its scene plays. */
export async function writeInteriorTake(board: string, scene: string) {
  const man = JSON.parse(await readFile(path.join(engineFolder(board), 'manifest.json'), 'utf8')) as Manifest;
  const ch = await choreographyOf(board), key = takeKey(scene), d = ch.seconds;
  const view = (eye: Vec, tgt: Vec) => [...cm(eye), ...cm(tgt), ch.vfov];
  const arrive = new Map(ch.arrivals.map(a => [a[0], a]));
  const instances: Record<string, unknown>[] = [{ id: 'camera', type: 'camera', about: 'A level gimbal camera for the tall frame, on the choreography\'s keys.', at: { x: 0, y: 0 },
    params: { view3d: view(ch.camera[0][1], ch.camera[0][2]) } }];
  const clips: Record<string, unknown>[] = [{ id: 'cam-move', target: 'camera', verb: 'keys', channel: 'view3d', start: { at: 0 }, length: d, by: 'model',
    keys: ch.camera.map(([s, e, t], i) => (i ? [s / d, view(e, t), 'eio'] : [0, view(e, t)])) }];
  for (const m of man.models) {
    const a = arrive.get(m.id), [x, y, z] = m.at_cm;
    const params: Record<string, unknown> = { src: `${man.url}/${m.file}`, arrive: a ? a[1] : 'none', ...(a?.[4] ?? {}), ...(ch.glow[m.id] ?? {}) };
    if (m.id === 'shell') Object.assign(params, { shadows: 'none', envOnLit: 0.05, bgIntensity: 5, bgRotation: 0, envIntensity: 0.7,
      ...(man.lightmap && { lightmap: `${man.url}/${man.lightmap.file}`, lightmapIntensity: man.lightmap.intensity }),
      ...(man.probe && { probe: `${man.url}/${man.probe.file}` }), ...(man.background && { background: `${man.url}/${man.background.file}` }) });
    instances.push({ id: m.id, type: 'model', about: ABOUT[m.id] ?? m.id, at: { x, y, z }, params });
    if (a) clips.push({ id: `${m.id}-in`, target: m.id, verb: 'enter', start: { at: a[2] }, length: a[3], ease: 'eout', by: 'model' });
    if (ch.glow[m.id]) clips.push({ id: `${m.id}-lit`, target: m.id, verb: 'drive', channel: 'glow', from: 0, to: 1, start: { at: ch.lamps_on }, length: 0.6, ease: 'eout', by: 'model' });
  }
  const num = (about: string) => ({ kind: 'number', about }), text = (about: string) => ({ kind: 'text', about });
  const def = {
    about: 'A GLB model of the interior exported from its Blender room, placed at its spot in cm; it arrives as params.arrive says, glows for lamps, and the shell carries the baked light.',
    size: [100, 100],
    params: { src: text('the GLB, served from /scenes/…'), arrive: { kind: 'choice', default: 'none', about: 'settle | rise | unroll | lower | slide | none' },
      lift: num('cm it settles or lowers from'), depth: num('cm a rug unrolls over'), dx: num('cm it slides in by along x'), glow: num('emissive strength of its glass when lit'),
      light: num('adds a warm light when lit'), lightAt: num('cm above its base'), shadows: text('"none": no real-time shadows (the shell: its light is baked)'),
      lightmap: text('the light map baked in Cycles, on the second UV map'), lightmapIntensity: num('its scale'), envOnLit: num('the probe on light-mapped surfaces'),
      probe: text('a 360° HDR of the empty room, lighting the furniture'), background: text('the sky outside, an HDR'), bgIntensity: num('its brightness'),
      bgRotation: num('its turn, degrees'), envIntensity: num("the probe's brightness") },
    channels: { in: { kind: 'progress', default: 0, about: 'its arrival: 0 not there, 1 in place' }, glow: { kind: 'progress', default: 0, about: 'a lamp: 0 off, 1 on' } },
    code: { file: codeFile('model', key) },
  };
  const file = codePath(board, def.code.file);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, await readFile(path.join(ENGINE, 'model.js'), 'utf8'));
  const look = await readFile(path.join(ENGINE, 'photoreal.js'), 'utf8');
  return updateMotion(board, motion => {
    if (!motion) throw new Error(`The storyboard "${board}" has no motion graph: make its 3D look first.`);
    motion.sequences[key] = { scene, length: d, instances, clips, components: { model: def }, transition: { kind: 'cut', length: 0 }, dim: '3d', look: { code: look },
      made: { by: 'model', at: Date.now(), notes: 'The interior room exported from its Blender scene (tools/interior), on the choreography; Blender renders the final from this take.' } } as unknown as MotionDoc['sequences'][string];
    motion.play = { ...(motion.play ?? {}), [scene]: key };
    return { key, nodes: instances.length, clips: clips.length };
  }, m => m);
}

/**
 * The reel's motion for Blender's final, read from the take as it plays (its clips where the timeline put them): each
 * arrival [object, second, kind, seconds], the lamps' second, and the camera's keys in Blender metres.
 */
export async function reelMotion(board: string, scene: string) {
  const doc = await readStoryboard(board), motion = await readMotion(board), key = takeKey(scene);
  const seq = motion?.sequences[key];
  if (!seq) return null;
  const timing = timingOf(doc, motion!, key), win = (id: string) => timing.solved.get(id) ?? timing.laid.get(id);
  const nodes = new Map(seq.instances.map(n => [n.id, n]));
  const arrivals: [string, number, string, number][] = [];
  let lamps: number | undefined, camera: [number, Vec, Vec][] = [];
  for (const c of seq.clips) {
    const w = win(c.id);
    if (!w) continue;
    if (c.verb === 'enter') arrivals.push([c.target, w[0], String((nodes.get(c.target)?.params as Record<string, unknown> | undefined)?.arrive ?? 'settle'), w[1] - w[0]]);
    else if (c.verb === 'drive' && c.channel === 'glow') lamps = Math.min(lamps ?? Infinity, w[0]);
    else if (c.verb === 'keys' && c.channel === 'view3d' && Array.isArray(c.keys)) {
      camera = (c.keys as [number, number[] | null][]).filter(k => Array.isArray(k[1])).map(([f, v]) => [w[0] + f * (w[1] - w[0]), metres(v!.slice(0, 3)), metres(v!.slice(3, 6))]);
    }
  }
  return { seconds: seq.length, arrivals, camera, ...(lamps !== undefined && { lamps_on: lamps }) };
}
