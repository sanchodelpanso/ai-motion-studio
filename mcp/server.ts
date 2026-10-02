#!/usr/bin/env node
// CS Motion MCP server: lets Claude author, validate, preview and open 3D scenes.
// Speaks JSON-RPC on stdout, so nothing else may be printed there.
import { readFileSync } from 'node:fs';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { compile, sceneReference, type SceneDoc } from '../src/engine/index.ts';
import { commitScene, describeMoments, loadScene, parseSceneInput, report } from '../tools/authoring.ts';
import { listMeshes } from '../tools/mesh-store.ts';
import { openInStudio, renderFrames, renderStoryboard, saveImage, shutdown } from '../tools/render-service.ts';
import { listImages, missingImages } from '../tools/image-store.ts';
import { FULL_SCENE_CHARS, sceneMap, sceneParts } from '../tools/scene-map.ts';
import { applyChanges } from '../tools/scene-patch.ts';
import { NAME_PATTERN, listScenes, readSceneText } from '../tools/scene-store.ts';
import { referencePictures, type Content } from './references.ts';

const AUTHORING_GUIDE = readFileSync(new URL('./guide.md', import.meta.url), 'utf8');
const text = (t: string): Content => ({ type: 'text', text: t });
const fail = (t: string) => ({ content: [text(t)], isError: true });
/** Set by whoever started this server for one job: the pictures it comes with, and the one scene it may write. */
const REFERENCES = process.env.CS_MOTION_REFERENCES;
const ONLY_SCENE = process.env.CS_MOTION_ONLY_SCENE;

const INSTRUCTIONS = `CS Motion turns computer-science ideas into short 3D animations (Three.js). A scene is one JSON file in scenes/: teaching primitives plus composable solid, extruded, lathed, tubular and indexed-mesh geometry, organized with parent groups, and a timeline of steps (appear, move, swap, highlight, camera, caption…). The user can open and hand-edit the same file in the CS Motion Studio; your writes reload there live.

Workflow for any request to create or change an animation:
1. Call scene_reference once per session before writing scenes. It has every property, verb and timing rule plus the authoring guide.
2. Plan beats before writing: the one idea to teach, the everyday analogy, the 3-6 beats (set up, act, hold, name it).
3. write_scene validates (nothing is written if invalid), saves, and returns a timing outline and a storyboard image. Fix a refused scene, or make a small change, with patch_scene rather than sending the whole scene again. Read the storyboard critically: overlapping or off-frame objects, unreadable text, wrong order, captions covering objects.
4. Fix and write again until the storyboard reads clearly without narration. Use render_scene with specific times to inspect a moment closely.
5. Finish with open_in_studio and tell the user the scene name and URL.
For a reference image: inventory what it shows (objects, colors, layout, camera angle), rebuild it with primitives, then compare your render side by side and iterate.`;

function createServer() {
  const server = new McpServer({ name: 'cs-motion', version: '0.2.0' }, { instructions: INSTRUCTIONS, capabilities: { tools: {}, prompts: {} } });
  /** The last version of each scene this session sent, saved or refused: what patch_scene applies to. */
  const drafts = new Map<string, SceneDoc>();
  const sceneArg = z.union([z.record(z.string(), z.unknown()), z.string()]).describe('The full scene document (object or JSON string).');
  const nameArg = z.string().regex(NAME_PATTERN).describe('Scene file name without .json, lowercase with dashes, e.g. "array-insertion".');

  server.registerTool('scene_reference', {
    title: 'Scene format and authoring guide',
    description: 'Complete reference for the scene JSON (primitives, properties, verbs, timing rules, palette) plus layout math, visual language, pedagogy rules and how to match a reference image. Read once before writing scenes.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => ({ content: [text(`${AUTHORING_GUIDE}\n\n---\n\n${sceneReference()}`)] }));

  if (REFERENCES) server.registerTool('scene_references', {
    title: 'Look at the reference pictures',
    description: 'The pictures that came with this request, each after a caption saying what it is for: blocking frames to match for composition and timing, and style references for the look. Look at them before building, and compare your renders against them.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => {
    const content = await referencePictures(REFERENCES);
    return { content: content.length ? content : [text('No reference pictures came with this request. Work from the description.')] };
  });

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

  server.registerTool('list_images', {
    title: 'List images',
    description: 'List the pictures in scenes/ a scene can show, with their pixel sizes: uploaded references (refs/), placed images (images/) and the pictures meshes were built from (models/). Show one with an "image" object, wrap it onto a part with "texture", or turn it into tiles with a "mosaic"; "crop" picks out part of it.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true },
  }, async () => {
    const images = await listImages();
    if (!images.length) return { content: [text('No pictures yet. The user can add them as references on the storyboard page or in the studio (they land in scenes/refs/).')] };
    return { content: [text(images.map(i => `${i.src}: ${i.width} × ${i.height} px (height/width ${(i.height / i.width).toFixed(3)}), ${Math.round(i.bytes / 1000)} KB`).join('\n'))] };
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
    description: `Return a scene file and its computed timing outline (when each step starts and ends). Read before modifying an existing scene, since the user may have edited it in the studio. A scene over ${FULL_SCENE_CHARS / 1000} KB comes back as a map, one line per object and step; then ask for the full JSON of the parts you need with ids and steps, and change them with patch_scene.`,
    inputSchema: z.object({
      name: nameArg,
      ids: z.array(z.string()).max(100).optional().describe('Return the full JSON of just these objects (and name their children).'),
      steps: z.array(z.number().int()).max(100).optional().describe('Return the full JSON of just these timeline steps, by index.'),
      whole: z.boolean().default(false).describe('Return the whole file even when it is large.'),
    }),
    annotations: { readOnlyHint: true },
  }, async ({ name, ids, steps, whole }) => {
    let raw: string;
    try { raw = await readSceneText(name); } catch { return fail(`No scene "${name}". Use list_scenes.`); }
    let doc;
    try { doc = JSON.parse(raw); } catch (e) { return fail(`scenes/${name}.json is not valid JSON: ${(e as Error).message}\n\n${raw}`); }
    if (ids?.length || steps?.length) return { content: [text(sceneParts(doc, ids, steps))] };
    const body = whole || raw.length <= FULL_SCENE_CHARS ? raw : sceneMap(doc, raw.length);
    return { content: [text(body), text(report(doc).text)] };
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
    if (ONLY_SCENE && name !== ONLY_SCENE) return fail(`This session may only write the scene "${ONLY_SCENE}". Write it under that name.`);
    const { doc, error } = parseSceneInput(scene);
    if (!doc) return fail(error!);
    return save(name, doc, preview, open);
  });

  server.registerTool('patch_scene', {
    title: 'Patch a scene',
    description: 'Change part of a scene without sending all of it again: set, add or remove values by path, then validate and save exactly as write_scene does. It applies to the last version of this scene you sent, even one validation refused, or else to the saved file. Paths read like the ones validation errors print: "objects[25].intensity", "objects[spot].color" (an object by its id), "objects[shelf].position", "timeline[3].at", "stage.exposure", "camera.fov". "objects[+]" or "timeline[+]" appends the value to the list. Use it to fix a refused write and for small revisions; a large scene costs minutes to write out in full.',
    inputSchema: z.object({
      name: nameArg,
      changes: z.array(z.object({
        path: z.string().describe('Where to change, e.g. "objects[spot].intensity" or "timeline[+]".'),
        value: z.unknown().optional().describe('The new value: a number, text, list or whole object.'),
        remove: z.boolean().optional().describe('Remove what is at the path instead of setting it.'),
      })).min(1).max(200).describe('Applied in order.'),
      preview: z.boolean().default(true).describe('Render a storyboard after saving.'),
      open: z.boolean().default(false).describe('Also switch open studios to this scene.'),
    }),
    annotations: { destructiveHint: false },
  }, async ({ name, changes, preview, open }) => {
    if (ONLY_SCENE && name !== ONLY_SCENE) return fail(`This session may only write the scene "${ONLY_SCENE}". Patch it under that name.`);
    let base = drafts.get(name);
    if (!base) { try { base = await loadScene(name); } catch { return fail(`No scene "${name}" to patch: nothing was sent for it in this session and there is no saved file. Use write_scene.`); } }
    let doc;
    try { doc = applyChanges(base, changes); } catch (e) { return fail(`Nothing was changed: ${(e as Error).message}`); }
    return save(name, doc, preview, open);
  });

  /** Validate, save and preview a scene; a refused one is kept as the draft the next patch applies to. */
  async function save(name: string, doc: SceneDoc, preview: boolean, open: boolean) {
    drafts.set(name, doc);
    const saved = await commitScene(name, doc);
    if (!saved.ok) return fail(`${saved.text}\n\nFix it with patch_scene, using the paths above, instead of sending the whole scene again.`);
    const content: Content[] = [text(`Saved scenes/${name}.json${saved.backup ? ' (previous version backed up)' : ''}.\n\n${saved.text}`)];
    const missing = await missingImages(doc);
    if (missing.length) content.push(text(`Warning: ${missing.map(m => `"${m}"`).join(', ')} ${missing.length === 1 ? 'is' : 'are'} not in scenes/, so ${missing.length === 1 ? 'it shows' : 'they show'} as an orange card. list_images shows the pictures there are.`));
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
  }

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
