#!/usr/bin/env node
// CS Motion Blender MCP server: a model builds a 3D model in a headless Blender, looks at renders of it,
// and exports it into the mesh library, where an ordinary CS Motion scene can place and animate it.
// Speaks JSON-RPC on stdout, so nothing else may be printed there.
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { BlenderSession, LiveBlenderSession, blenderStatus, liveBlenderStatus, type AnyBlenderSession, type BlenderReply } from '../tools/blender.ts';
import { MODELS_DIR, saveMesh } from '../tools/mesh-store.ts';

type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };
const GUIDE = readFileSync(new URL('./blender-guide.md', import.meta.url), 'utf8');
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
    return { ok: false, error: (e as Error).message };
  }
}

/** Run one bridge call, turning both a dead session and a refused op into one readable message. */
async function call(op: string, payload: Record<string, unknown> = {}, timeout?: number): Promise<BlenderReply> {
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
}

/** The scene as a model can act on it: real sizes, what each object is made of, and the clips-to-be. */
function describeScene(info: SceneInfo): string {
  const lines: string[] = [];
  const objects = info.objects ?? [];
  if (!objects.length) lines.push('The scene is empty.');
  for (const o of objects) {
    const extras = [
      o.faces !== undefined ? `${o.faces} faces` : '',
      o.materials?.length ? `materials ${o.materials.join(', ')}` : '',
      o.modifiers?.length ? `modifiers ${o.modifiers.map(m => m.type.toLowerCase()).join(', ')}` : '',
      o.bones?.length ? `${o.bones.length} bones` : '',
    ].filter(Boolean);
    lines.push(`${o.name} (${o.type.toLowerCase()}): size [${o.dimensions.join(', ')}] at [${o.location.join(', ')}]${extras.length ? ` · ${extras.join(' · ')}` : ''}`);
  }
  if (info.bounds) {
    lines.push('', `Whole model: size [${info.bounds.size.join(', ')}], centre [${info.bounds.center.join(', ')}], sits from z=${info.bounds.min[2]} to z=${info.bounds.max[2]}.`);
    if (info.bounds.min[2] < -0.02) lines.push(`It cuts below the ground (z=${info.bounds.min[2]}). Lift it so its lowest point is z=0.`);
  }
  if (info.totalFaces) lines.push(`${info.totalFaces} faces in total.`);
  const actions = info.actions ?? [];
  const fps = info.fps ?? 24;
  lines.push('', actions.length
    ? `Actions (these become the GLB's clips):\n${actions.map(a => `  "${a.name}": frames ${a.frameStart}-${a.frameEnd} (${((a.frameEnd - a.frameStart) / fps).toFixed(2)} s at ${fps} fps), on ${a.users.join(', ') || 'nothing'}`).join('\n')}`
    : 'No actions yet: the model will export as a static mesh.');
  lines.push(`Scene range: frames ${info.frameStart ?? 1}-${info.frameEnd ?? 1} at ${fps} fps.`);
  return lines.join('\n');
}

function createServer() {
  const server = new McpServer({ name: 'cs-motion-blender', version: '0.1.0' }, { instructions: INSTRUCTIONS, capabilities: { tools: {} } });

  server.registerTool('blender_reference', {
    title: 'Blender modeling guide',
    description: 'How to build a model here: the coordinate system and units, bpy recipes for geometry, modifiers, materials, object and armature animation, the export checklist, and what makes a model read well. Read once before building.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => {
    const s = await status();
    const header = s.ready
      ? `Blender ${s.version} is ready${LIVE ? ", and it is the user's own open Blender" : ' (headless, started for you)'}.`
      : `Blender is NOT usable yet:\n${s.problems.map(p => `- ${p.message}${p.fix ? `\n  Fix: ${p.fix}` : ''}`).join('\n')}\nTell the user this before building anything.`;
    return { content: [text(`${header}\n\n---\n\n${GUIDE}${LIVE ? `\n\n---\n\n${LIVE_RULES}` : ''}`)] };
  });

  server.registerTool('blender_reset', {
    title: 'Empty the scene',
    description: 'Clear the workspace again: an empty scene in metric units, and a fresh script namespace. It is already cleared when you start, so call this only to start over. In a Blender the user has open this replaces your own "CS Motion" scene and leaves theirs alone.',
    inputSchema: z.object({}),
  }, async () => {
    const r = await call('reset');
    return r.ok ? { content: [text(`Empty scene${LIVE ? ' "CS Motion"' : ''}, metric units, frame range 1-1. Build with blender_script.`)] } : fail(`Could not reset Blender: ${r.error}`);
  });

  server.registerTool('blender_references', {
    title: 'Look at the reference pictures',
    description: 'The pictures the user attached to this request, if any: what the model should look like (or, when animating, how it should move). Look at them before building, and compare your renders against them.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => {
    const dir = process.env.CS_MOTION_REFERENCES;
    const files = dir ? (await readdir(dir).catch(() => [] as string[])).filter(f => /\.(png|jpe?g|webp)$/i.test(f)).sort() : [];
    if (!files.length) return { content: [text('No reference pictures were attached to this request. Work from the description.')] };
    const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
    const images = await Promise.all(files.map(async f => ({
      type: 'image' as const, data: (await readFile(path.join(dir!, f))).toString('base64'), mimeType: MIME[f.split('.').pop()!.toLowerCase()],
    })));
    return {
      content: [
        ...images,
        text(`${files.length} reference picture${files.length === 1 ? '' : 's'}, in the order the user attached ${files.length === 1 ? 'it' : 'them'}. Match the parts, proportions and colors; the description says which details matter most.`),
      ],
    };
  });

  server.registerTool('blender_open', {
    title: 'Open a model from the library',
    description: 'Load a GLB from the mesh library into the scene: its parts, materials and baked clips (each clip becomes an action). Use it to change or animate a model built earlier: the workspace is already clear, so call this first. The imported objects are left selected.',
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
        describeScene((r.scene ?? {}) as SceneInfo),
      ].join('\n'))],
    };
  });

  server.registerTool('blender_script', {
    title: 'Run Python in Blender',
    description: 'Run Python against the live Blender scene. `bpy`, `mathutils` and `math` are imported, and the namespace persists between calls, so a helper defined once stays callable. Printed output comes back. Build in small steps and render after each one. Prefer bpy.data over bpy.ops.',
    inputSchema: z.object({
      code: z.string().min(1).max(60_000).describe('Python source. Build one part or one change per call.'),
    }),
  }, async ({ code }) => {
    const r = await call('script', { code });
    if (!r.ok) return fail(`The script failed:\n${r.error}${r.stdout ? `\n\nOutput before it failed:\n${r.stdout}` : ''}`);
    const out = String(r.stdout ?? '').trim();
    const warn = String(r.stderr ?? '').trim();
    return { content: [text(`Ran.${out ? `\n\n${out}` : ''}${warn ? `\n\nWarnings:\n${warn}` : ''}`)] };
  });

  server.registerTool('blender_scene', {
    title: 'Inspect the scene',
    description: 'Every object with its real dimensions and location, what it is made of, the whole model\'s bounding box, and the actions in the file (which become the GLB\'s clips). Use it for exact numbers; use blender_render to see the model.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => {
    const r = await call('info');
    return r.ok ? { content: [text(describeScene(r as SceneInfo))] } : fail(`Could not read the scene: ${r.error}`);
  });

  server.registerTool('blender_render', {
    title: 'Look at the model',
    description: 'Render the model from one or more compass angles and return the images. The camera frames whatever is there automatically. 0 = front, 90 = its left, 180 = back, 35 = a three-quarter view. Render after every part you add, and at a mid-animation frame to check motion.',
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
      const r = await call('render', { angles, width, dir, ...(frame !== undefined && { frame }), ...(object && { object }) }, 300_000);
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

  server.registerTool('blender_export', {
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

  return server;
}

const handle = serveStdio(() => createServer(), { onerror: e => console.error('[cs-motion-blender]', e) });
const stop = async () => { session?.close(); await handle.close().catch(() => undefined); process.exit(0); };
process.stdin.on('end', stop);
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
