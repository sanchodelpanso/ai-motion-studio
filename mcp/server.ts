#!/usr/bin/env node
// CS Motion MCP server: lets Claude author, validate, preview and open 3D scenes.
// Speaks JSON-RPC on stdout, so nothing else may be printed there.
import { readFileSync } from 'node:fs';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { compile, sceneReference } from '../src/engine/index.ts';
import { commitScene, describeMoments, loadScene, parseSceneInput, report } from '../tools/authoring.ts';
import { listMeshes } from '../tools/mesh-store.ts';
import { openInStudio, renderFrames, renderStoryboard, saveImage, shutdown } from '../tools/render-service.ts';
import { NAME_PATTERN, listScenes, readSceneText } from '../tools/scene-store.ts';

type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };
const AUTHORING_GUIDE = readFileSync(new URL('./guide.md', import.meta.url), 'utf8');
const text = (t: string): Content => ({ type: 'text', text: t });
const fail = (t: string) => ({ content: [text(t)], isError: true });

const INSTRUCTIONS = `CS Motion turns computer-science ideas into short 3D animations (Three.js). A scene is one JSON file in scenes/: teaching primitives plus composable solid, extruded, lathed, tubular and indexed-mesh geometry, organized with parent groups, and a timeline of steps (appear, move, swap, highlight, camera, caption…). The user can open and hand-edit the same file in the CS Motion Studio; your writes reload there live.

Workflow for any request to create or change an animation:
1. Call scene_reference once per session before writing scenes. It has every property, verb and timing rule plus the authoring guide.
2. Plan beats before writing: the one idea to teach, the everyday analogy, the 3-6 beats (set up, act, hold, name it).
3. write_scene validates (nothing is written if invalid), saves, and returns a timing outline and a storyboard image. Read the storyboard critically: overlapping or off-frame objects, unreadable text, wrong order, captions covering objects.
4. Fix and write again until the storyboard reads clearly without narration. Use render_scene with specific times to inspect a moment closely.
5. Finish with open_in_studio and tell the user the scene name and URL.
For a reference image: inventory what it shows (objects, colors, layout, camera angle), rebuild it with primitives, then compare your render side by side and iterate.`;

function createServer() {
  const server = new McpServer({ name: 'cs-motion', version: '0.2.0' }, { instructions: INSTRUCTIONS, capabilities: { tools: {}, prompts: {} } });
  const sceneArg = z.union([z.record(z.string(), z.unknown()), z.string()]).describe('The full scene document (object or JSON string).');
  const nameArg = z.string().regex(NAME_PATTERN).describe('Scene file name without .json, lowercase with dashes, e.g. "array-insertion".');

  server.registerTool('scene_reference', {
    title: 'Scene format and authoring guide',
    description: 'Complete reference for the scene JSON (primitives, properties, verbs, timing rules, palette) plus layout math, visual language, pedagogy rules and how to match a reference image. Read once before writing scenes.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => ({ content: [text(`${AUTHORING_GUIDE}\n\n---\n\n${sceneReference()}`)] }));

  server.registerTool('list_scenes', {
    title: 'List scenes',
    description: 'List scene files in scenes/ with titles and sizes.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => {
    const scenes = await listScenes();
    if (!scenes.length) return { content: [text('No scenes yet. Create one with write_scene.')] };
    return { content: [text(scenes.map(s => `${s.name}: “${s.title}” (${s.objects} objects, ${s.steps} steps)${s.error ? ` INVALID JSON: ${s.error}` : ''}`).join('\n'))] };
  });

  server.registerTool('list_meshes', {
    title: 'List meshes',
    description: 'List the textured 3D models in scenes/models/ (built from pictures with TRELLIS.2 on the Generate page, or imported GLBs). Place one with a "model" object: {"type": "model", "src": <src>, "size": <its size scaled uniformly>}. Each is one rigid piece: animate it through groups (travel, turn, tilt, hop, squash).',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => {
    const meshes = await listMeshes();
    if (!meshes.length) return { content: [text('No meshes yet. Build one from a picture on the Generate page (Build with: Mesh · TRELLIS.2), or run: npm run mesh -- <picture> | --import <file.glb>')] };
    return { content: [text(meshes.map(m => `${m.src}: “${m.label}” · size [${m.size.join(', ')}] in file units (keep these proportions) · ${m.triangles} triangles · ${m.source === 'trellis' ? 'TRELLIS.2' : 'imported'}`).join('\n'))] };
  });

  server.registerTool('read_scene', {
    title: 'Read a scene',
    description: 'Return a scene file and its computed timing outline (when each step starts and ends). Read before modifying an existing scene, since the user may have edited it in the studio.',
    inputSchema: z.object({ name: nameArg }),
    annotations: { readOnlyHint: true },
  }, async ({ name }) => {
    let raw: string;
    try { raw = await readSceneText(name); } catch { return fail(`No scene "${name}". Use list_scenes.`); }
    let doc;
    try { doc = JSON.parse(raw); } catch (e) { return fail(`scenes/${name}.json is not valid JSON: ${(e as Error).message}\n\n${raw}`); }
    return { content: [text(raw), text(report(doc).text)] };
  });

  server.registerTool('validate_scene', {
    title: 'Validate a scene',
    description: 'Check a scene without saving it. Returns errors with JSON paths and suggestions, warnings, and the timing outline.',
    inputSchema: z.object({ scene: sceneArg }),
    annotations: { readOnlyHint: true },
  }, async ({ scene }) => {
    const { doc, error } = parseSceneInput(scene);
    if (!doc) return fail(error!);
    const r = report(doc);
    return r.ok ? { content: [text(`Valid.\n${r.text}`)] } : fail(r.text);
  });

  server.registerTool('write_scene', {
    title: 'Write a scene',
    description: 'Validate and save a complete scene to scenes/<name>.json (the previous version is backed up to scenes/.history/). Open studios reload it live. Returns the timing outline and, unless preview is false, a storyboard image of evenly spaced moments. Nothing is written when the scene is invalid.',
    inputSchema: z.object({
      name: nameArg,
      scene: sceneArg,
      preview: z.boolean().default(true).describe('Render a storyboard after saving.'),
      open: z.boolean().default(false).describe('Also switch open studios to this scene.'),
    }),
    annotations: { destructiveHint: false, idempotentHint: true },
  }, async ({ name, scene, preview, open }) => {
    const { doc, error } = parseSceneInput(scene);
    if (!doc) return fail(error!);
    const saved = await commitScene(name, doc);
    if (!saved.ok) return fail(saved.text);
    const content: Content[] = [text(`Saved scenes/${name}.json${saved.backup ? ' (previous version backed up)' : ''}.\n\n${saved.text}`)];
    if (preview) {
      try {
        const board = await renderStoryboard(doc, { count: 6 });
        await saveImage(name, 'storyboard.jpg', board);
        content.push({ type: 'image', data: board.data, mimeType: board.mimeType }, text(`Storyboard moments:\n${describeMoments(saved.compiled!, board.times)}`));
      } catch (e) { content.push(text(`Saved, but the preview could not render: ${(e as Error).message}`)); }
    }
    if (open) {
      try { const o = await openInStudio(name); content.push(text(`Studio: ${o.url}`)); } catch (e) { content.push(text(`Could not reach a studio: ${(e as Error).message}`)); }
    }
    return { content };
  });

  server.registerTool('render_scene', {
    title: 'Render frames',
    description: 'Render a saved scene (name) or an unsaved draft (scene) to images. layout "storyboard" tiles several moments into one labeled image (cheap overview); "frames" returns separate full-size frames at the given times (for close inspection or comparing with a reference image).',
    inputSchema: z.object({
      name: nameArg.optional(),
      scene: sceneArg.optional(),
      layout: z.enum(['storyboard', 'frames']).default('storyboard'),
      times: z.array(z.number().min(0)).max(16).optional().describe('Seconds to render. Default: evenly spaced over the scene.'),
      count: z.number().int().min(1).max(16).default(6).describe('Storyboard frames when times is omitted.'),
      width: z.number().int().min(320).max(1920).optional().describe('Frame width in pixels (frames layout, default 1280).'),
    }),
    annotations: { readOnlyHint: true },
  }, async ({ name, scene, layout, times, count, width }) => {
    let doc;
    if (scene !== undefined) { const parsed = parseSceneInput(scene); if (!parsed.doc) return fail(parsed.error!); doc = parsed.doc; }
    else if (name) { try { doc = await loadScene(name); } catch (e) { return fail(`Could not read "${name}": ${(e as Error).message}`); } }
    else return fail('Give a scene name or a scene document.');
    const r = report(doc);
    if (!r.ok) return fail(r.text);
    const compiled = compile(doc);
    try {
      if (layout === 'frames') {
        const at = times?.length ? times : [0, compiled.contentEnd / 2, compiled.contentEnd];
        const frames = await renderFrames(doc, at, { width: width ?? 1280 });
        return { content: [...frames.map(f => ({ type: 'image' as const, data: f.data, mimeType: f.mimeType })), text(describeMoments(compiled, at))] };
      }
      const board = await renderStoryboard(doc, { times, count });
      if (name) await saveImage(name, 'storyboard.jpg', board);
      return { content: [{ type: 'image', data: board.data, mimeType: board.mimeType }, text(describeMoments(compiled, board.times))] };
    } catch (e) { return fail(`Render failed: ${(e as Error).message}`); }
  });

  server.registerTool('open_in_studio', {
    title: 'Open in studio',
    description: 'Switch any open CS Motion Studio to this scene and return its URL. Starts a studio server if none is running.',
    inputSchema: z.object({ name: nameArg }),
  }, async ({ name }) => {
    try {
      const o = await openInStudio(name);
      return { content: [text(`Open ${o.url} to play, scrub and hand-edit "${name}". Studios already open have switched to it.`)] };
    } catch (e) { return fail(`Could not start or reach the studio: ${(e as Error).message}`); }
  });

  server.registerPrompt('animate', {
    title: 'Animate a CS concept',
    description: 'Plan, build and review a 3D teaching animation.',
    argsSchema: z.object({
      concept: z.string().describe('What to teach, e.g. "why array insertion is O(n)".'),
      scene: z.string().optional().describe('Scene file name to create or update.'),
      reference: z.string().optional().describe('Path or description of a reference image to match.'),
    }),
  }, ({ concept, scene, reference }) => ({
    messages: [{ role: 'user' as const, content: { type: 'text' as const, text: [
      `Create a CS Motion animation that teaches: ${concept}.`,
      scene ? `Save it as scene "${scene}" (read it first if it exists).` : 'Pick a short, descriptive scene name.',
      reference ? `Match the look of this reference: ${reference}.` : '',
      'Read scene_reference, plan the beats, write the scene, then review the storyboard and iterate until it reads clearly. Finish with open_in_studio.',
    ].filter(Boolean).join('\n') } }],
  }));

  return server;
}

const handle = serveStdio(() => createServer(), { onerror: e => console.error('[cs-motion]', e) });
const stop = async () => { await shutdown(); await handle.close().catch(() => undefined); process.exit(0); };
process.stdin.on('end', stop);
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
