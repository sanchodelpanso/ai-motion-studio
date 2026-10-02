#!/usr/bin/env node
// CS Motion Blender MCP server: a model builds a 3D model in a headless Blender, looks at renders of it,
// and exports it into the mesh library, where an ordinary CS Motion scene can place and animate it.
// Speaks JSON-RPC on stdout, so nothing else may be printed there.
import { existsSync, readdirSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { BlenderSession, LiveBlenderSession, blenderStatus, liveBlenderStatus, type AnyBlenderSession, type BlenderReply } from '../tools/blender.ts';
import { SHOT_ENV, type ShotSetup } from '../tools/blender-shot-store.ts';
import { MODELS_DIR, saveMesh } from '../tools/mesh-store.ts';
import { SKILLS_DIR, readSkill } from '../tools/skills.ts';
import { GUIDE, LOOK_GUIDE, SEQUENCE_GUIDE, SHOT_GUIDE, section, stylisedReference } from './blender-guides.ts';
import { referenceEntries, referencePictures, type Content } from './references.ts';

/**
 * What a look test reads: modeling and materials (not animation or export), light, lens and type (not motion or
 * physics), and the stills themselves. Every token of it is paid for on every turn of a cheap run.
 */
const LOOK_REFERENCE = [
  section(GUIDE, '## Writing the scripts', '## Animation'),
  section(SHOT_GUIDE, '## Light and look', '## Motion design'),
  LOOK_GUIDE,
].join('\n\n---\n\n');
const text = (t: string): Content => ({ type: 'text', text: t });
const fail = (t: string) => ({ content: [text(t)], isError: true });

/** Added to the guide when the Blender on the other end is the user's own, with their work in it. */
const LIVE_RULES = `## This Blender is the user's own, already open

- You work in a scene of your own named "CS Motion", which was cleared before you started; blender_reset
  clears it again. The user's other scenes are in the same file: **never touch them**, and never delete
  anything outside the CS Motion scene.
- blender_export writes the CS Motion scene, as in a headless Blender.
- Everything else in the guide above applies unchanged.`;

const INSTRUCTIONS = `Build 3D models in Blender and file them in the CS Motion mesh library.

The model you build here can carry its own baked animation — a rigged walk, a lid opening, gears turning —
which a CS Motion scene runs with a "play" step. That is the point of building here rather than generating
a mesh from a picture: TRELLIS.2 produces one rigid lump, Blender produces a model with moving parts.

Workflow:
1. blender_reference once, first. It is the coordinate system, the bpy recipes and the export rules.
2. The workspace is cleared before your first call, so build straight away with blender_script, in small steps.
3. blender_render after each part and LOOK at it. Modeling blind is what makes a bad model.
4. blender_export when it reads well. Report the file name and its clip names.

To change or animate a model that is already in the library, blender_open it, change it, and export it
again as a new file.`;

/**
 * Which Blender this server drives, chosen by whoever spawned it. "live" is one the user has open, through
 * Blender Lab's MCP add-on; the tools are identical either way, because both run the same bridge.
 */
const LIVE = process.env.CS_MOTION_BLENDER_TRANSPORT === 'live';

/**
 * A storyboard shot, when whoever spawned this server is building one: the .blend to open instead of
 * clearing the workspace, saved again after every change, so the shot carries over from run to run.
 */
const SHOT: ShotSetup | null = (() => {
  try { return process.env[SHOT_ENV] ? JSON.parse(process.env[SHOT_ENV]!) as ShotSetup : null; } catch { return null; }
})();
/** The shots of a whole-video sequence, when the file is one: each storyboard scene's frames on its timeline. */
const SHOTS = SHOT?.shots?.length ? SHOT.shots : null;
/** A look test: the "shots" are stills, one frame each. */
const STILLS = !!SHOT?.still && !!SHOTS;
/**
 * A sequence built from source: its reference is in the session's system prompt and the scene is only what the
 * source builds, so the mesh library's tools (open, turntable render, export) and starting over are left out.
 */
const SOURCE = !!SHOT?.src && !!SHOTS;

/** How blender_view looks: moments of a shot (or frames of the file), at a width, with an engine. */
interface ViewArgs { shot?: number; times?: number[]; frames?: number[]; width: number; engine: 'eevee' | 'cycles'; detail?: { x: number; y: number; size: number } }
/** blender_script's `view`: the same look, taken right after the script ran. */
type ScriptView = Omit<ViewArgs, 'engine' | 'detail'>;
const scriptView = z.object({
  shot: z.number().int().min(1).optional().describe(SHOTS ? 'The shot the times are in.' : 'Leave it out: the file is one shot.'),
  times: z.array(z.number().min(0)).max(6).optional().describe('Seconds into the shot.'),
  frames: z.array(z.number().int().min(1)).max(6).optional().describe('Frames of the timeline.'),
  width: z.number().int().min(320).max(1280).default(480),
}).optional().describe(SHOT
  ? 'Look through the shot camera right after the script runs, as blender_view does: one call instead of two. Leave it out when the script changes nothing on screen.'
  : 'For storyboard shots only; ignored here (look with blender_render).');
/** The shot tools' look, set when they are registered, for blender_script's `view`. */
let shotView: ((a: ViewArgs) => Promise<{ content: Content[]; isError?: boolean }>) | null = null;

/** Added to the guides when the shot is open in the user's own Blender. */
const LIVE_SHOT_RULES = `## This Blender is the user's own, with the shot open

The user opened this shot in Blender and may be watching you build it. Work only in the shot's own scene.
Every change is saved to the shot's file, as in a background Blender.`;
const status = () => LIVE ? liveBlenderStatus() : blenderStatus();

let session: AnyBlenderSession | null = null;

function blender(): AnyBlenderSession {
  if (!session?.running) session = LIVE ? new LiveBlenderSession() : new BlenderSession();
  return session;
}

/**
 * Each request (one build, one MCP server) starts from a clear workspace, whether or not the model thinks
 * to ask: a headless Blender opens with the factory cube, camera and light, and a live one still holds the
 * last request's model and script helpers. Cleared once per server, so a session that restarts halfway
 * through a build does not throw away the work in a live Blender.
 */
let cleared: Promise<BlenderReply> | null = null;

async function send(op: string, payload: Record<string, unknown> = {}, timeout?: number): Promise<BlenderReply> {
  try {
    return await blender().request(op, payload, timeout);
  } catch (e) {
    session = null;
    // A Blender that died took the open shot with it: the next call opens what was last saved.
    opened = null;
    return { ok: false, error: (e as Error).message };
  }
}

/** Ops that change a shot, after which it is saved. A script that failed halfway still changed it. */
const CHANGES = new Set(['script', 'import', 'bake', 'build']);
let opened: Promise<BlenderReply> | null = null;
/** Only the first open of a "start over" run starts over; reopening after a crash reopens the saved file. */
let fresh = SHOT?.fresh ?? false;

async function openShot(shot: ShotSetup): Promise<BlenderReply> {
  const r = await send('shot_open', { ...shot, fresh });
  if (!r.ok) return r;
  fresh = false;
  // A new shot is saved straight away, so it has a place on disk for relative paths and caches; so is one a look
  // kit was just loaded into, so the kit is in the file whatever the run does next.
  if (!r.existing || (r.kit as { applied?: boolean } | undefined)?.applied) {
    const saved = await send('save', { path: shot.path });
    if (!saved.ok) return { ok: false, error: `The new shot could not be saved: ${saved.error}` };
  }
  return r;
}

async function shotCall(shot: ShotSetup, op: string, payload: Record<string, unknown>, timeout?: number): Promise<BlenderReply> {
  if (op === 'reset') { fresh = true; opened = null; }
  opened ??= openShot(shot);
  const open = await opened;
  if (!open.ok) {
    opened = null;
    return { ok: false, error: `Could not open the shot: ${open.error}` };
  }
  if (op === 'reset') return open;
  const r = await send(op, payload, timeout);
  // A Blender that died (a timeout restarts it) kept nothing of this call. Saving now would start a new, empty one
  // and save that over the shot; the next call reopens what was last saved instead.
  if (!session) {
    const lost = LIVE ? '' : `The shot reopens as it was last saved${CHANGES.has(op) ? ', without this call\'s changes' : ''}. `;
    return { ...r, error: `${r.error}\n\n${lost}The library is loaded again, but helpers your scripts defined are gone: define them again before using them.` };
  }
  if (CHANGES.has(op)) {
    const saved = await send('save', { path: shot.path });
    if (!saved.ok) return { ...r, ok: false, error: `${r.ok ? 'It ran, but the' : `${r.error}\n\nThe`} shot could not be saved: ${saved.error}` };
  }
  return r;
}

/** Run one bridge call, turning both a dead session and a refused op into one readable message. */
async function call(op: string, payload: Record<string, unknown> = {}, timeout?: number): Promise<BlenderReply> {
  if (SHOT) return shotCall(SHOT, op, payload, timeout);
  if (op === 'reset') { const r = await send('reset'); if (r.ok) cleared = Promise.resolve(r); return r; }
  cleared ??= send('reset');
  const clear = await cleared;
  if (!clear.ok) {
    cleared = null;
    return { ok: false, error: `Could not clear the Blender workspace before starting: ${clear.error}` };
  }
  return send(op, payload, timeout);
}

interface SceneInfo {
  objects?: { name: string; type: string; dimensions: number[]; location: number[]; faces?: number; materials?: string[]; modifiers?: { type: string }[]; bones?: string[] }[];
  actions?: { name: string; frameStart: number; frameEnd: number; users: string[] }[];
  bounds?: { min: number[]; max: number[]; size: number[]; center: number[] };
  frameStart?: number;
  frameEnd?: number;
  fps?: number;
  totalFaces?: number;
  camera?: string | null;
  resolution?: number[];
  physics?: { object: string | null; type: string; role?: string; baked?: boolean }[];
  markers?: { name: string; frame: number; camera: string | null }[];
  file?: string;
}

/** One line per object: what it is, its real size and place, and what it is made of. */
/**
 * Things named alike ("px_r00_c00" … "px_r47_c23") are grouped by their name with the numbers taken out. A shot
 * can hold a thousand pixel blocks or cells: listing each would bury the twenty objects that matter.
 */
const pattern = (name: string) => name.replace(/\d+/g, '#');
const GROUP = 4;

function grouped<T extends { name: string }>(items: T[]): T[][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = pattern(item.name), group = groups.get(key);
    if (group) group.push(item); else groups.set(key, [item]);
  }
  // Small groups stay as single items, in their own order.
  return [...groups.values()].flatMap(g => g.length >= GROUP ? [g] : g.map(o => [o]));
}

type SceneObject = NonNullable<SceneInfo['objects']>[number];
const extrasOf = (o: SceneObject) => [
  o.faces !== undefined ? `${o.faces} faces` : '',
  o.materials?.length ? `materials ${o.materials.join(', ')}` : '',
  o.modifiers?.length ? `modifiers ${o.modifiers.map(m => m.type.toLowerCase()).join(', ')}` : '',
  o.bones?.length ? `${o.bones.length} bones` : '',
].filter(Boolean);

function objectLines(info: SceneInfo): string[] {
  const lines: string[] = [];
  const objects = info.objects ?? [];
  if (!objects.length) lines.push('The scene is empty.');
  for (const group of grouped(objects)) {
    const o = group[0], extras = extrasOf(o);
    if (group.length === 1) {
      lines.push(`${o.name} (${o.type.toLowerCase()}): size [${o.dimensions.join(', ')}] at [${o.location.join(', ')}]${extras.length ? ` · ${extras.join(' · ')}` : ''}`);
      continue;
    }
    const span = [0, 1, 2].map(i => { const v = group.map(g => g.location[i]); return `${Math.min(...v)}..${Math.max(...v)}`; });
    const materials = [...new Set(group.flatMap(g => g.materials ?? []))];
    lines.push(`${o.name} … ${group.at(-1)!.name}: ${group.length} ${o.type.toLowerCase()} objects named "${pattern(o.name)}", size [${o.dimensions.join(', ')}] each, placed across x ${span[0]}, y ${span[1]}, z ${span[2]}${materials.length ? ` · materials ${materials.slice(0, 6).join(', ')}${materials.length > 6 ? ', …' : ''}` : ''}${o.modifiers?.length ? ` · modifiers ${o.modifiers.map(m => m.type.toLowerCase()).join(', ')}` : ''}`);
  }
  return lines;
}

/** The actions, grouped the same way: one line for a thousand blocks that each pop in. */
function actionLines(actions: NonNullable<SceneInfo['actions']>, fps?: number): string[] {
  return grouped(actions).map(group => {
    const a = group[0];
    const length = fps ? ` (${((a.frameEnd - a.frameStart) / fps).toFixed(2)} s at ${fps} fps)` : '';
    if (group.length === 1) return `  "${a.name}": frames ${a.frameStart}-${a.frameEnd}${length}, on ${a.users.join(', ') || 'nothing'}`;
    const start = Math.min(...group.map(g => g.frameStart)), end = Math.max(...group.map(g => g.frameEnd));
    return `  ${group.length} actions named "${pattern(a.name)}" ("${a.name}" … "${group.at(-1)!.name}"): frames ${start}-${end}, one per object`;
  });
}

/** The scene as a model can act on it: real sizes, what each object is made of, and the clips-to-be. */
function describeScene(info: SceneInfo): string {
  const lines = objectLines(info);
  if (info.bounds) {
    lines.push('', `Whole model: size [${info.bounds.size.join(', ')}], centre [${info.bounds.center.join(', ')}], sits from z=${info.bounds.min[2]} to z=${info.bounds.max[2]}.`);
    if (info.bounds.min[2] < -0.02) lines.push(`It cuts below the ground (z=${info.bounds.min[2]}). Lift it so its lowest point is z=0.`);
  }
  if (info.totalFaces) lines.push(`${info.totalFaces} faces in total.`);
  const actions = info.actions ?? [];
  const fps = info.fps ?? 24;
  lines.push('', actions.length
    ? `Actions (these become the GLB's clips):\n${actionLines(actions, fps).join('\n')}`
    : 'No actions yet: the model will export as a static mesh.');
  lines.push(`Scene range: frames ${info.frameStart ?? 1}-${info.frameEnd ?? 1} at ${fps} fps.`);
  return lines.join('\n');
}

/** A shot as a model can act on it: its objects, camera, timing, what is animated and what is simulated. */
function describeShot(info: SceneInfo): string {
  const fps = info.fps ?? 30, start = info.frameStart ?? 1, end = info.frameEnd ?? 1;
  const physics = info.physics ?? [];
  const unbaked = physics.filter(p => p.baked === false);
  return [
    ...objectLines(info),
    '',
    `Camera: ${info.camera ?? 'none. Set bpy.context.scene.camera to a camera object; the shot renders through it.'}`,
    `Frames ${start}-${end} at ${fps} fps: ${((end - start + 1) / fps).toFixed(2)} s, ${info.resolution?.join(' × ') ?? '1920 × 1080'}.`,
    ...(SHOTS ? [shotMap(info)] : []),
    (info.actions ?? []).length
      ? `Animated:\n${actionLines(info.actions!).join('\n')}`
      : 'Nothing is keyframed yet.',
    physics.length
      ? `Simulated:\n${physics.map(p => `  ${p.object ?? 'the scene'}: ${p.type.toLowerCase().replace(/_/g, ' ')}${p.role ? ` (${p.role.toLowerCase()})` : ''}${p.baked === undefined ? '' : p.baked ? ', baked' : ', NOT baked'}`).join('\n')}${unbaked.length ? '\nCall blender_bake before looking at it or finishing.' : ''}`
      : 'Nothing is simulated.',
    ...(info.file ? [`Saved as ${info.file} after every change.`] : []),
  ].join('\n');
}

/** The sequence's shots as the file has them: each one's frames and the camera its marker cuts to. */
function shotMap(info: SceneInfo): string {
  const markers = new Map((info.markers ?? []).map(m => [m.name, m]));
  let showing = info.camera ?? 'none';
  const lines = SHOTS!.map(s => {
    const marker = markers.get(`${String(s.n).padStart(2, '0')} ${s.id}`);
    if (marker?.camera) showing = marker.camera;
    const camera = !marker ? 'its marker is missing (the next open places it again)'
      : marker.camera ? `cuts to camera "${marker.camera}"` : `no camera bound: still shows "${showing}"`;
    return `  ${String(s.n).padStart(2, '0')} ${s.id} · frames ${s.start}-${s.start + s.frames - 1} · ${camera}`;
  });
  return `Shots (a timeline marker on each one's first frame; a camera bound to it takes over from that frame):\n${lines.join('\n')}`;
}

function createServer() {
  // A shot or a sequence has its workflow in the run's own prompt; the mesh library's (reference, render, export)
  // would contradict it, so it only goes to a model building for the library.
  const instructions = SHOT ? 'Build the storyboard\'s Blender file with these tools, as the run\'s own instructions say.' : INSTRUCTIONS;
  const server = new McpServer({ name: 'cs-motion-blender', version: '0.1.0' }, { instructions, capabilities: { tools: {} } });

  if (!SOURCE) server.registerTool('blender_reference', {
    title: 'Blender modeling guide',
    description: 'How to build a model here: the coordinate system and units, bpy recipes for geometry, modifiers, materials, object and armature animation, the export checklist, and what makes a model read well. Read once before building.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => {
    const s = await status();
    const header = s.ready
      ? `Blender ${s.version} is ready${LIVE ? ", and it is the user's own open Blender" : ' (headless, started for you)'}.`
      : `Blender is NOT usable yet:\n${s.problems.map(p => `- ${p.message}${p.fix ? `\n  Fix: ${p.fix}` : ''}`).join('\n')}\nTell the user this before building anything.`;
    if (STILLS) {
      const look = `This run is a look test for the storyboard "${SHOT!.name}": ${SHOTS!.length} stills, one frame each (frames 1-${SHOTS!.length}), ${SHOT!.width} × ${SHOT!.height}, saved in ${SHOT!.path}.`;
      return { content: [text(`${header}\n${look}\n\n---\n\n${LOOK_REFERENCE}${stylisedReference(SHOT!.family)}`)] };
    }
    if (SHOT) {
      const shot = SHOTS
        ? `This run builds the whole video of the storyboard "${SHOT.name}" as one sequence: ${SHOTS.length} shots, ${SHOT.frames} frames at ${SHOT.fps} fps (${(SHOT.frames / SHOT.fps).toFixed(2)} s), ${SHOT.width} × ${SHOT.height}, saved in ${SHOT.path}.`
        : `This run builds the storyboard shot "${SHOT.name}": ${SHOT.frames} frames at ${SHOT.fps} fps (${(SHOT.frames / SHOT.fps).toFixed(2)} s), ${SHOT.width} × ${SHOT.height}, saved in ${SHOT.path}.`;
      return { content: [text(`${header}\n${shot}\n\n---\n\n${GUIDE}\n\n---\n\n${SHOT_GUIDE}${SHOTS ? `\n\n---\n\n${SEQUENCE_GUIDE}` : ''}${stylisedReference(SHOT.family)}${LIVE ? `\n\n---\n\n${LIVE_SHOT_RULES}` : ''}`)] };
    }
    return { content: [text(`${header}\n\n---\n\n${GUIDE}${LIVE ? `\n\n---\n\n${LIVE_RULES}` : ''}`)] };
  });

  if (!SOURCE) server.registerTool('blender_reset', SHOT ? {
    title: SHOTS ? 'Start the video over' : 'Start the shot over',
    description: SHOTS
      ? 'Throw the whole sequence away: an empty scene with only a camera and the shot markers, at the video\'s length. Every shot built so far is lost. Only when the brief says to start over.'
      : 'Throw the whole shot away: an empty scene with only a camera, at the shot\'s length. Everything built so far is lost. Only when the brief says to start over.',
    inputSchema: z.object({}),
  } : {
    title: 'Empty the scene',
    description: 'Clear the workspace again: an empty scene in metric units, and a fresh script namespace. It is already cleared when you start, so call this only to start over. In a Blender the user has open this replaces your own "CS Motion" scene and leaves theirs alone.',
    inputSchema: z.object({}),
  }, async () => {
    const r = await call('reset');
    if (SHOT) return r.ok ? { content: [text(`The ${SHOTS ? 'sequence is empty again, apart from its camera and shot markers' : 'shot is empty again, apart from its camera'}.\n\n${describeShot(r as SceneInfo)}`)] } : fail(`Could not start the ${SHOTS ? 'video' : 'shot'} over: ${r.error}`);
    return r.ok ? { content: [text(`Empty scene${LIVE ? ' "CS Motion"' : ''}, metric units, frame range 1-1. Build with blender_script.`)] } : fail(`Could not reset Blender: ${r.error}`);
  });

  server.registerTool('blender_references', SHOTS ? {
    title: 'Look at the reference pictures',
    description: `A shot's animatic frames (what happens, where, and when) and its own style references: give its number, 1 to ${SHOTS.length}. Without a shot, the look references every shot shares; with overview, one animatic frame of every shot, to plan the world from. Look at a shot's pictures before building it.`,
    inputSchema: z.object({
      shot: z.number().int().min(1).max(SHOTS.length).optional().describe('The shot number, as in the brief\'s shot map.'),
      overview: z.boolean().optional().describe('One frame from the middle of every shot\'s animatic, in place of the look references.'),
    }),
    annotations: { readOnlyHint: true },
  } : {
    title: 'Look at the reference pictures',
    description: 'The pictures the user attached to this request, if any: what the model should look like (or, when animating, how it should move). Look at them before building, and compare your renders against them.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async (args: { shot?: number; overview?: boolean }) => {
    const dir = process.env.CS_MOTION_REFERENCES;
    if (SHOTS && args.overview && args.shot === undefined) {
      // The middle frame of each shot's animatic: enough to picture every set without every beat of every shot.
      const frames = (dir ? await referenceEntries(dir) : []).filter(e => e.shot && e.file.includes('-animatic-'));
      const middle = new Set(SHOTS.flatMap((_, i) => {
        const own = frames.filter(e => e.shot === i + 1);
        return own.length ? [own[Math.floor(own.length / 2)].file] : [];
      }));
      const content = dir && middle.size ? await referencePictures(dir, e => middle.has(e.file)) : [];
      return { content: content.length ? [...content, text(`One frame of each of the ${middle.size} shots with an animatic. A shot's whole animatic: blender_references with its number.`)] : [text('No animatic frames were sent: work from the brief.')] };
    }
    if (SHOTS) {
      const shot = args.shot;
      const content = dir ? await referencePictures(dir, entry => (entry.shot ?? null) === (shot ?? null)) : [];
      if (shot !== undefined) {
        const s = SHOTS[shot - 1];
        return content.length ? { content } : { content: [text(`No pictures were sent for shot ${String(shot).padStart(2, '0')} (${s.title}): work from its part of the brief.`)] };
      }
      const index = text(`Each shot's animatic frames and style references: call blender_references with shot 1 to ${SHOTS.length}.`);
      return { content: content.length ? [...content, index] : [text('No look references are shared by every shot.'), index] };
    }
    const content = dir ? await referencePictures(dir) : [];
    const images = content.filter(c => c.type === 'image').length;
    if (!images) return { content: [text('No reference pictures were attached to this request. Work from the description.')] };
    // Captioned pictures (a shot's blocking frames and style references) say what each is for themselves.
    if (content.some(c => c.type === 'text')) return { content };
    return {
      content: [
        ...content,
        text(`${images} reference picture${images === 1 ? '' : 's'}, in the order the user attached ${images === 1 ? 'it' : 'them'}. Match the parts, proportions and colors; the description says which details matter most.`),
      ],
    };
  });

  if (!SOURCE) server.registerTool('blender_open', {
    title: 'Open a model from the library',
    description: SHOT
      ? 'Bring a GLB from the mesh library into the shot: its parts, materials and baked clips (each clip becomes an action). Place and scale it after. The imported objects are left selected.'
      : 'Load a GLB from the mesh library into the scene: its parts, materials and baked clips (each clip becomes an action). Use it to change or animate a model built earlier: the workspace is already clear, so call this first. The imported objects are left selected.',
    inputSchema: z.object({
      src: z.string().describe('The file as a scene names it: "models/<name>.glb".'),
    }),
  }, async ({ src }) => {
    const name = /^models\/([a-z0-9][a-z0-9_-]{0,79})\.glb$/.exec(src.trim())?.[1];
    if (!name) return fail(`"${src}" is not a library file. Use the form "models/<name>.glb".`);
    const file = path.join(MODELS_DIR, `${name}.glb`);
    if (!existsSync(file)) return fail(`There is no ${src} in the mesh library.`);
    const r = await call('import', { path: file }, 300_000);
    if (!r.ok) return fail(`Could not open ${src}: ${r.error}`);
    const imported = (r.imported ?? []) as string[];
    const actions = (r.actions ?? []) as string[];
    return {
      content: [text([
        `Opened ${src}: ${imported.length} object(s)${imported.length ? ` (${imported.slice(0, 40).join(', ')}${imported.length > 40 ? ', …' : ''})` : ''}.`,
        actions.length ? `Its clips came in as actions: ${actions.join(', ')}. Keep them unless you are asked to change them; they export again as clips.` : 'It has no clips.',
        '',
        (SHOT ? describeShot : describeScene)((r.scene ?? {}) as SceneInfo),
      ].join('\n'))],
    };
  });

  server.registerTool('blender_script', {
    title: 'Run Python in Blender',
    description: `Run Python against the live Blender scene. The motion library is loaded (blender_help lists it), with \`bpy\`, \`bmesh\`, \`math\`, \`mathutils\`, \`Vector\` and \`scene\`; the namespace persists between calls, so a helper defined once stays callable. Printed output comes back. Build in small steps and look after each one${SHOT ? ' (with `view`, in the same call)' : ''}. Prefer bpy.data over bpy.ops.`,
    inputSchema: z.object({
      code: z.string().min(1).max(60_000).describe('Python source. Build one part or one change per call.'),
      view: scriptView,
    }),
  }, async ({ code, view }: { code: string; view?: ScriptView }) => {
    const r = await call('script', { code });
    if (!r.ok) return fail(`The script failed:\n${r.error}${r.stdout ? `\n\nOutput before it failed:\n${r.stdout}` : ''}`);
    const out = String(r.stdout ?? '').trim();
    const warn = String(r.stderr ?? '').trim();
    const ran = text(`Ran.${out ? `\n\n${out}` : ''}${warn ? `\n\nWarnings:\n${warn}` : ''}`);
    if (!view || !shotView) return { content: [ran] };
    // The look is part of what the call reports, not its outcome: the script ran even when the render fails.
    const looked = await shotView({ ...view, engine: STILLS && SHOT?.output?.engine === 'CYCLES' ? 'cycles' : 'eevee' });
    return { content: [ran, ...looked.content] };
  });

  server.registerTool('blender_help', {
    title: 'Look up the motion library',
    description: 'The library every script has loaded: keys and moves (pop, land, slam, snap, hop, stagger, vis, confine), building (box, ball, cylinder, arrow, text, chip, headline), cameras and cuts (make_cam, cam_key, punch_in, whip_in, shake, hud, flash, fade_card, iris), the shot map with its named moments (shot(3).beat(2), .sfx("tick", 2)), and the look\'s layers (SURFACE, FORM, MOTION, mat, meaning). Without names: one line each. With names: full signatures and docs.',
    inputSchema: z.object({
      names: z.array(z.string()).max(20).optional().describe('Functions or layers to read in full, e.g. ["pop", "make_cam", "FORM"].'),
    }),
    annotations: { readOnlyHint: true },
  }, async ({ names }) => {
    const r = await call('help', { names: names ?? [] });
    return r.ok ? { content: [text(String(r.text ?? ''))] } : fail(`Could not read the library: ${r.error}`);
  });

  server.registerTool('blender_scene', {
    title: 'Inspect the scene',
    description: SHOT
      ? 'Every object with its real dimensions and location and what it is made of, the shot camera, the frame range, what is keyframed and what is simulated (and whether it is baked). Use it for exact numbers; use blender_view to see the shot.'
      : 'Every object with its real dimensions and location, what it is made of, the whole model\'s bounding box, and the actions in the file (which become the GLB\'s clips). Use it for exact numbers; use blender_render to see the model.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => {
    const r = await call('info');
    return r.ok ? { content: [text((SHOT ? describeShot : describeScene)(r as SceneInfo))] } : fail(`Could not read the scene: ${r.error}`);
  });

  if (!SOURCE) server.registerTool('blender_render', {
    title: 'Look at the model',
    description: SHOT
      ? 'Inspect one object (or the whole set) from compass angles with a helper camera that frames it automatically, in the shot\'s own light. 0 = front, 90 = its left, 180 = back, 35 = a three-quarter view. To see the shot as the video will, use blender_view.'
      : 'Render the model from one or more compass angles and return the images. The camera frames whatever is there automatically. 0 = front, 90 = its left, 180 = back, 35 = a three-quarter view. Render after every part you add, and at a mid-animation frame to check motion.',
    inputSchema: z.object({
      angles: z.array(z.number()).max(6).default([35, 0]).describe('Compass angles in degrees. Two or three is usually enough.'),
      frame: z.number().int().min(0).optional().describe('Animation frame to pose the model at. Default: the current frame.'),
      object: z.string().optional().describe('Frame only this object instead of the whole model.'),
      width: z.number().int().min(320).max(1280).default(640),
    }),
    annotations: { readOnlyHint: true },
  }, async ({ angles, frame, object, width }) => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-blender-'));
    try {
      const r = await call('render', { angles, width, dir, ...(frame !== undefined && { frame }), ...(object && { object }), ...(SHOT && { lighting: false }) }, 300_000);
      if (!r.ok) return fail(`Render failed: ${r.error}`);
      const images = (r.images ?? []) as { azimuth: number; data: string }[];
      return {
        content: [
          ...images.map(i => ({ type: 'image' as const, data: i.data, mimeType: 'image/png' })),
          text(`Rendered ${images.length} view(s) at ${images.map(i => `${i.azimuth}°`).join(', ')}, frame ${r.frame}. Look for: parts that float apart, wrong proportions, a silhouette you could not name, flat untextured grey.`),
        ],
      };
    } finally {
      await rm(dir, { recursive: true, force: true }).catch(() => undefined);
    }
  });

  if (SHOT) registerShotTools(server, SHOT);
  if (SHOT?.src && SHOTS) registerSourceTools(server, SHOT.src, SHOTS);
  else server.registerTool('blender_export', {
    title: 'Export to the mesh library',
    description: 'Export the model as a GLB into scenes/models/, where a CS Motion scene can place it as a "model" object. Every action in the file becomes a clip a scene plays with a "play" step. Returns the file name, its size, triangle count and clip names.',
    inputSchema: z.object({
      label: z.string().min(1).max(200).describe('What the model is, in a few words: "a toy robot", "a treasure chest". Long labels are shortened, never refused.'),
      animation: z.boolean().default(true).describe('Bake the actions into the GLB. False exports static geometry only.'),
      selected: z.boolean().optional().describe('Export only the selected objects. Always on for a Blender the user has open, so their own work stays out of the file.'),
    }),
  }, async ({ label, animation, selected }) => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-blender-'));
    const file = path.join(dir, 'model.glb');
    try {
      const r = await call('export', { path: file, animation, ...(selected !== undefined && { selected }) }, 300_000);
      if (!r.ok) return fail(`Export failed: ${r.error}`);
      const bytes = await readFile(file);
      const mesh = await saveMesh({ glb: new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength), label, source: 'blender' });
      const clips = mesh.clips.length
        ? `It carries ${mesh.clips.length} clip(s): ${mesh.clips.map(c => `"${c.name}" (${c.duration} s)`).join(', ')}. A scene runs one with {"do": "play", "target": <the model's id>, "clip": "<name>", "duration": <the clip's seconds>}.`
        : 'It carries no clips, so a scene animates it as one rigid piece through its groups.';
      return {
        content: [text([
          `Exported ${mesh.src} — "${mesh.label}".`,
          `Size [${mesh.size.join(', ')}] in file units, ${mesh.triangles} triangles, ${(mesh.bytes / 1e6).toFixed(1)} MB.`,
          clips,
        ].join('\n'))],
      };
    } catch (e) {
      return fail(`Export failed: ${(e as Error).message}`);
    } finally {
      await rm(dir, { recursive: true, force: true }).catch(() => undefined);
    }
  });

  // The project's skills (library/skills), when it has any: the system prompt lists them.
  if (existsSync(SKILLS_DIR) && readdirSync(SKILLS_DIR, { withFileTypes: true }).some(d => d.isDirectory() && existsSync(path.join(SKILLS_DIR, d.name, 'SKILL.md')))) {
    server.registerTool('skill_read', {
      title: 'Read a skill',
      description: 'One of the project\'s skills, listed in your instructions with what each is for: its SKILL.md, or with file, one of the files it names. Read a skill when its description fits what you are doing, then follow it.',
      inputSchema: z.object({ name: z.string(), file: z.string().optional().describe('A file the skill names, e.g. "reference/timing.md".') }),
      annotations: { readOnlyHint: true },
    }, async ({ name, file }) => {
      const r = await readSkill(name, file);
      return r.ok ? { content: [text(r.text)] } : fail(r.error);
    });
  }

  return server;
}

/** Looking at a shot as the video will show it, and baking its simulations. */
function registerShotTools(server: McpServer, shot: ShotSetup) {
  const seconds = (frame: number) => ((frame - 1) / shot.fps).toFixed(2);

  const shots = shot.shots?.length ? shot.shots : null;
  /** A moment as a frame of the file: seconds into one shot of a sequence, or into the file itself. */
  const frameOf = (t: number, n?: number) => {
    const s = n !== undefined ? shots?.[n - 1] : undefined;
    return s ? s.start + Math.min(s.frames - 1, Math.round(t * shot.fps)) : Math.min(shot.frames, Math.round(t * shot.fps) + 1);
  };
  /** "Frame 812 · 0.70 s", and in a sequence which shot that is and how far into it; in a look test, which still. */
  const label = (frame: number) => {
    const s = shots?.findLast(x => x.start <= frame);
    if (s && shot.still) return `Still ${s.n} · ${s.id} · ${s.title}`;
    return s ? `Frame ${frame} · shot ${String(s.n).padStart(2, '0')} ${s.id} at ${((frame - s.start) / shot.fps).toFixed(2)} s · ${seconds(frame)} s into the video` : `Frame ${frame} · ${seconds(frame)} s`;
  };

  // A stylised look renders with EEVEE whatever the preset; a look test previews with the engine its stills render with.
  const out = shot.output, finalEngine = out?.engine === 'CYCLES' ? 'cycles' : 'eevee';
  const look = {
    width: z.number().int().min(320).max(1280).default(640),
    engine: z.enum(['eevee', 'cycles']).default(shot.still ? finalEngine : 'eevee').describe(shot.still
      ? `The stills render with ${finalEngine === 'cycles' ? 'Cycles' : 'EEVEE'}, the default here: preview with it.`
      : 'cycles previews the final render (slower, few samples). eevee is the draft render.'),
    detail: z.object({
      x: z.number().min(0).max(1).default(0.5).describe('Its centre, as a fraction of the frame from the left.'),
      y: z.number().min(0).max(1).default(0.5).describe('Its centre, as a fraction of the frame from the top.'),
      size: z.number().min(0.1).max(0.5).default(0.25).describe('Its width, as a fraction of the frame.'),
    }).optional().describe(`A part of the frame at the size the ${shot.still ? 'stills' : 'video'} render at (${out?.width ?? shot.width} × ${out?.height ?? shot.height}), pixel for pixel: where grain, halftone, paper texture and thin lines can be judged. Width is ignored.`),
  };
  server.registerTool('blender_view', shots ? {
    title: shot.still ? 'Look at the stills' : 'Look through the shot cameras',
    description: shot.still
      ? 'Render stills through the camera bound to each, with their lights, world and effects, at preview size: frames [1, 2, 3] for those stills (a still is its frame), or one still by its number (shot). Use width 640.'
      : 'Render frames of the video through the camera each one cuts to, with its own lights, world and effects: what the video will show, at preview size. Give a shot number and moments as seconds into that shot (times), or frames of the whole timeline. Look at the key moments of a shot after every visible change to it.',
    inputSchema: z.object({
      shot: z.number().int().min(1).max(shots.length).optional().describe('The shot the times are in, as in the brief\'s shot map. Without it, times are seconds into the video.'),
      times: z.array(z.number().min(0)).max(6).optional().describe('Seconds from the start of the shot (or of the video, without a shot).'),
      frames: z.array(z.number().int().min(1)).max(6).optional().describe(`Frames of the whole timeline, 1 to ${shot.frames}.`),
      ...look,
    }),
    annotations: { readOnlyHint: true },
  } : {
    title: 'Look through the shot camera',
    description: 'Render frames of the shot through its camera, with its own lights, world and effects: what the video will show, at preview size. Give moments as seconds into the shot (times) or as frames. Look at the narration\'s key moments after every visible change.',
    inputSchema: z.object({
      times: z.array(z.number().min(0)).max(6).optional().describe('Seconds from the start of the shot.'),
      frames: z.array(z.number().int().min(1)).max(6).optional().describe(`Frames, 1 to ${shot.frames}.`),
      ...look,
    }),
    annotations: { readOnlyHint: true },
  }, view);
  shotView = view;

  async function view({ shot: n, times, frames, width, engine, detail }: ViewArgs): Promise<{ content: Content[]; isError?: boolean }> {
    const first = n !== undefined && shots ? shots[n - 1]?.start : undefined;
    const asked = [...(frames ?? []), ...(times ?? []).map(t => frameOf(t, n))].slice(0, 6);
    if (!asked.length && first !== undefined) asked.push(first);
    const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-blender-'));
    // An EEVEE preview frame takes seconds. One that runs for minutes will not finish usefully, so it is cut off well
    // before Cycles' allowance rather than costing the run a quarter of an hour.
    const count = Math.max(1, asked.length), timeout = engine === 'cycles' ? 900_000 : 90_000 + 40_000 * count;
    try {
      const r = await call('view', {
        frames: asked.length ? asked : [1], width, dir, ...(engine === 'cycles' && { engine: 'CYCLES' }),
        ...(detail && { detail: { ...detail, width: out?.width ?? shot.width, height: out?.height ?? shot.height } }),
      }, timeout);
      if (!r.ok) {
        const slow = /did not answer/.test(r.error ?? '') && engine === 'eevee'
          ? '\n\nWhen the look draws Freestyle lines, a preview frame this slow is usually Freestyle tracing too many edges: see "Render cost" in blender_reference. Find the heavy frame by rendering one at a time.' : '';
        return fail(`Render failed: ${r.error}${slow}`);
      }
      const images = (r.images ?? []) as { frame: number; data: string; seconds?: number; mime?: string }[];
      return {
        content: [
          ...images.flatMap(i => [text(`${label(i.frame)}${i.seconds !== undefined ? ` · rendered in ${i.seconds} s` : ''}`), { type: 'image' as const, data: i.data, mimeType: i.mime ?? 'image/png' }]),
          text(detail
            ? `A detail at full size (${Math.round(detail.size * 100)}% of the frame's width around ${Math.round(detail.x * 100)}%, ${Math.round(detail.y * 100)}%), with ${r.engine === 'CYCLES' ? 'Cycles' : 'EEVEE'}. Judge the texture, grain, edges and line work pixel for pixel against the look references.`
            : `Through the shot camera with ${r.engine === 'CYCLES' ? 'Cycles' : 'EEVEE'}. Judge it as a frame of a film: where the eye lands, the light, depth and separation, legibility of any text, and whether it matches the brief's composition and look.`),
        ],
      };
    } finally {
      await rm(dir, { recursive: true, force: true }).catch(() => undefined);
    }
  }

  server.registerTool('blender_bake', {
    title: 'Bake the simulations',
    description: 'Bake every simulation in the shot (rigid bodies, cloth, soft bodies, particles, smoke and fluids) over its frame range, so every frame renders the same in any order. Call it after setting up or changing a simulation, then look at the result with blender_view.',
    inputSchema: z.object({}),
  }, async () => {
    const r = await call('bake', {}, 1_800_000);
    if (!r.ok) return fail(`Baking failed: ${r.error}`);
    const physics = (r.physics ?? []) as NonNullable<SceneInfo['physics']>;
    if (!physics.length) return { content: [text('There is nothing simulated in the shot, so there was nothing to bake.')] };
    return { content: [text(`Baked frames ${(r.frames as number[]).join('-')} in ${r.seconds} s: ${physics.map(p => `${p.object ?? 'rigid bodies'} (${p.type.toLowerCase().replace(/_/g, ' ')}${p.baked === false ? ', NOT baked' : ''})`).join(', ')}.`)] };
  });
}

const handle = serveStdio(() => createServer(), { onerror: e => console.error('[cs-motion-blender]', e) });
const stop = async () => { session?.close(); await handle.close().catch(() => undefined); process.exit(0); };
process.stdin.on('end', stop);
process.on('SIGINT', stop);
process.on('SIGTERM', stop);


// ---- a sequence built from source ----

/** The source files a sequence is made of, and the shot files' names: "shots/03-direct-access.py". */
const LAYER_FILES = ['surface.py', 'form.py', 'motion.py', 'lib.py', 'world.py'];
const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * Building the sequence from its source: each file is the truth for its part, and writing one builds that part
 * again (a shot's collection is emptied and its file run), saves, and can look in the same call.
 */
function registerSourceTools(server: McpServer, src: string, shots: NonNullable<ShotSetup['shots']>) {
  const shotFile = (n: number) => `shots/${pad2(n)}-${shots[n - 1].id}.py`;
  const files = () => [...LAYER_FILES, ...shots.map(s => shotFile(s.n))];

  /** The file name as given, or why it is not one: a shot file must carry its shot's number and id. */
  const checked = (file: string): string => {
    const f = file.trim().replace(/^\.?\//, '').replace(/^src\//, '');
    if (files().includes(f)) return f;
    const m = /^shots\/(\d{2,3})/.exec(f), n = m ? Number(m[1]) : NaN;
    const hint = m && shots[n - 1] ? ` Shot ${n}'s file is "${shotFile(n)}".` : '';
    throw new Error(`"${file}" is not a source file of this sequence.${hint} The files are ${LAYER_FILES.join(', ')} and shots/NN-<id>.py.`);
  };

  /** What writing a file builds again: a shot itself; the world; the look; everything for a change of form or motion. */
  const partsOf = (f: string) => f === 'surface.py' ? ['look'] : f === 'world.py' ? ['world'] : f === 'form.py' || f === 'motion.py' ? ['all'] : f === 'lib.py' ? [] : [f];

  const write = async (f: string, code: string) => {
    const file = path.join(src, f), tmp = `${file}.${process.pid}.tmp`;
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(tmp, code.endsWith('\n') ? code : `${code}\n`);
    await rename(tmp, file);
  };

  const build = async (parts: string[], view?: ScriptView): Promise<{ content: Content[]; isError?: boolean }> => {
    const r = await call('build', { src, parts: parts.length ? parts : ['lib'] }, 900_000);
    const out = String(r.stdout ?? '').trim();
    if (!r.ok) {
      const done = (r.built as string[] | undefined)?.length ? `Built ${(r.built as string[]).join(', ')}, then it stopped:` : 'The build stopped:';
      return fail(`${done}\n${r.error}${out ? `\n\nOutput before it stopped:\n${out}` : ''}\n\nThe file is saved as written: fix it with source_edit.`);
    }
    const built = (r.built as string[]) ?? [];
    const note = parts.length ? '' : '\nlib.py only defines: shots already built keep what its old version made. Build them again with source_build if the change should reach them.';
    const ran = text(`Built ${built.join(', ') || 'nothing'}.${note}${out ? `\n\n${out}` : ''}`);
    if (!view || !shotView) return { content: [ran] };
    const looked = await shotView({ ...view, engine: 'eevee' });
    return { content: [ran, ...looked.content] };
  };

  const viewArg = { view: scriptView };

  server.registerTool('source_read', {
    title: 'Read the source',
    description: 'The sequence\'s source files. Without files: every file with its size and first comment, and which shots have no file yet. With files: their contents, to read before editing.',
    inputSchema: z.object({ files: z.array(z.string()).max(8).optional().describe('e.g. ["world.py", "shots/03-direct-access.py"]') }),
    annotations: { readOnlyHint: true },
  }, async ({ files: asked }) => {
    try {
      if (asked?.length) {
        const parts = await Promise.all(asked.map(async a => {
          const f = checked(a);
          const code = await readFile(path.join(src, f), 'utf8').catch(() => null);
          return code === null ? `=== ${f} ===\n(not written yet)` : `=== ${f} ===\n${code}`;
        }));
        return { content: [text(parts.join('\n\n'))] };
      }
      const rows: string[] = [], missing: string[] = [];
      for (const f of files()) {
        const code = await readFile(path.join(src, f), 'utf8').catch(() => null);
        if (code === null) { if (f.startsWith('shots/')) missing.push(f); else rows.push(`${f} · not written`); continue; }
        const first = code.split('\n').find(l => l.trim().startsWith('#'))?.replace(/^\s*#+\s*/, '') ?? '';
        rows.push(`${f} · ${code.split('\n').length} lines${first ? ` · ${first.slice(0, 110)}` : ''}`);
      }
      return { content: [text(`${rows.join('\n')}${missing.length ? `\n\nNo file yet: ${missing.join(', ')}` : ''}`)] };
    } catch (e) {
      return fail((e as Error).message);
    }
  });

  server.registerTool('source_write', {
    title: 'Write a source file and build it',
    description: 'Write a whole source file, then build what it makes: a shot file empties that shot\'s collection and runs (with `sh` set to the shot); world.py rebuilds "Shared"; surface.py rebuilds the look (materials by meaning, world, light, lines); form.py or motion.py rebuild everything; lib.py only defines. The file is saved, and with `view` you look in the same call. For a change to an existing file, source_edit is cheaper.',
    inputSchema: z.object({ file: z.string(), code: z.string().min(1).max(60_000), ...viewArg }),
  }, async ({ file, code, view }) => {
    let f: string;
    try { f = checked(file); } catch (e) { return fail((e as Error).message); }
    await write(f, code);
    return build(partsOf(f), view);
  });

  server.registerTool('source_edit', {
    title: 'Edit a source file and build it',
    description: 'Replace exact pieces of one source file, then build what the file makes once, as source_write does. The cheap way to fix a beat, a timing or a camera: change those lines, not the whole file. Each `old` is copied exactly from the file, a few lines long: enough to occur once, never a whole section. Every change to one file goes in one call, as edits, applied in order: one build and one look for all of them.',
    inputSchema: z.object({
      file: z.string(),
      edits: z.array(z.object({
        old: z.string().min(1).describe('The exact text to replace, as it is in the file: a few lines, enough to occur once.'),
        new: z.string().describe('What replaces it.'),
      })).min(1).max(20).optional().describe('The changes to this file, applied in order.'),
      old: z.string().min(1).optional().describe('One change: the exact text to replace (or use edits).'),
      new: z.string().optional().describe('One change: what replaces it.'),
      ...viewArg,
    }),
  }, async ({ file, edits, old, new: replacement, view }) => {
    let f: string;
    try { f = checked(file); } catch (e) { return fail((e as Error).message); }
    const changes = [...(edits ?? []), ...(old !== undefined ? [{ old, new: replacement ?? '' }] : [])];
    if (!changes.length) return fail('Give the changes as edits: [{ old, new }].');
    let code = await readFile(path.join(src, f), 'utf8').catch(() => null);
    if (code === null) return fail(`${f} is not written yet: use source_write.`);
    // All or nothing: a change whose text is not there once leaves the file as it was.
    for (const [k, c] of changes.entries()) {
      const count = code.split(c.old).length - 1;
      const which = changes.length > 1 ? `Edit ${k + 1} of ${changes.length}: the` : 'The';
      if (count !== 1) return fail(`${which} old text occurs ${count} times in ${f}, not once. Nothing was changed. ${count ? 'Give more of the lines around it.' : 'Read the file with source_read and copy the text exactly.'}`);
      code = code.replace(c.old, () => c.new);
    }
    await write(f, code);
    return build(partsOf(f), view);
  });

  server.registerTool('source_build', {
    title: 'Build from the source',
    description: 'Build parts again from their files without changing them: "all" (the whole sequence from an empty scene), "look", "world", or shot files. For after a change to lib.py that shots should pick up.',
    inputSchema: z.object({ parts: z.array(z.string()).min(1).max(30), ...viewArg }),
  }, async ({ parts, view }) => {
    try {
      const named = parts.map(p => ['all', 'look', 'world'].includes(p) ? p : checked(p));
      return build(named, view);
    } catch (e) {
      return fail((e as Error).message);
    }
  });
}

