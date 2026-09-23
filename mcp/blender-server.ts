#!/usr/bin/env node
// CS Motion Blender MCP server: a model builds a 3D model in a headless Blender, looks at renders of it,
// and exports it into the mesh library, where an ordinary CS Motion scene can place and animate it.
// Speaks JSON-RPC on stdout, so nothing else may be printed there.
import { readFileSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { BlenderSession, LiveBlenderSession, blenderStatus, liveBlenderStatus, type AnyBlenderSession, type BlenderReply } from '../tools/blender.ts';
import { saveMesh } from '../tools/mesh-store.ts';

type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };
const GUIDE = readFileSync(new URL('./blender-guide.md', import.meta.url), 'utf8');
const text = (t: string): Content => ({ type: 'text', text: t });
const fail = (t: string) => ({ content: [text(t)], isError: true });

/** Added to the guide when the Blender on the other end is the user's own, with their work in it. */
const LIVE_RULES = `## This Blender is the user's own, already open

- The scene may already hold their work. **Never delete anything you did not create**, and never empty the
  scene: blender_reset refuses here for that reason.
- Name every object you add, and keep them together, so you can select exactly your own work later.
- Build clear of what is already there, and set the frame range only if nothing else is animated.
- blender_export writes only the **selected** objects here, so select yours before exporting:
  \`\`\`python
  mine = {"body", "roof", "blade_1"}
  for ob in bpy.context.scene.objects:
      ob.select_set(ob.name in mine)
  \`\`\`
- Everything else in the guide above applies unchanged.`;

const INSTRUCTIONS = `Build 3D models in Blender and file them in the CS Motion mesh library.

The model you build here can carry its own baked animation — a rigged walk, a lid opening, gears turning —
which a CS Motion scene runs with a "play" step. That is the point of building here rather than generating
a mesh from a picture: TRELLIS.2 produces one rigid lump, Blender produces a model with moving parts.

Workflow:
1. blender_reference once, first. It is the coordinate system, the bpy recipes and the export rules.
2. blender_reset, then build with blender_script in small steps.
3. blender_render after each part and LOOK at it. Modeling blind is what makes a bad model.
4. blender_export when it reads well. Report the file name and its clip names.`;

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

/** Run one bridge call, turning both a dead session and a refused op into one readable message. */
async function call(op: string, payload: Record<string, unknown> = {}, timeout?: number): Promise<BlenderReply> {
  try {
    return await blender().request(op, payload, timeout);
  } catch (e) {
    session = null;
    return { ok: false, error: (e as Error).message };
  }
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
    description: 'Start from an empty Blender scene in metric units. Call once before building; everything already in the file is discarded. Refused when the Blender is one the user has open, whose scene is not yours to empty.',
    inputSchema: z.object({}),
  }, async () => {
    const r = await call('reset');
    return r.ok ? { content: [text('Empty scene, metric units, frame range 1-1. Build with blender_script.')] } : fail(`Could not reset Blender: ${r.error}`);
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
