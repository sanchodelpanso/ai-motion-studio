// Building a model in Blender from a prompt. The chosen engine drives the Blender MCP server: a local
// Ollama model through this project's own tool loop, or Claude Code and Codex holding their own.
//
// Whichever engine runs, the result is the same: a GLB in scenes/models/, with whatever clips the model
// baked into it, ready for a scene to place and `play`.
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import type { MeshFile } from '../src/generator/trellis.ts';
import { BLENDER_MCP, LIVE_BLENDER_MCP, runClaudeAgent, runCodexAgent, type McpServerSpec } from './cli-agent.ts';
import { listMeshes, saveMesh } from './mesh-store.ts';
import { runToolAgent, type AgentEvent } from './mcp-agent.ts';
import { ROOT } from './scene-store.ts';

export type BuildEngine = 'ollama' | 'claude' | 'codex';

/**
 * Which Blender the model talks to. "headless" is this project's own server, which starts and owns a
 * background Blender; "live" is the community blender-mcp addon inside a Blender the user has open,
 * which can see the real viewport and reach Poly Haven and Sketchfab.
 */
export type BuildTransport = 'headless' | 'live';

export const BUILD_SYSTEM = `You are a 3D modeler. You build models in a headless Blender by calling tools, and file the finished model in the CS Motion mesh library.

HOW TO WORK
1. Call blender_reference first, once. It is the coordinate system, the bpy recipes, the animation recipes and the export rules. Follow it exactly.
2. Call blender_reset once, to start from an empty scene.
3. Plan the model in two or three sentences: the parts it is made of, their rough sizes, and what moves.
4. Build with blender_script, ONE part or one change per call. Never send one enormous script.
5. Call blender_render after each part and judge what you see: parts floating apart, wrong proportions, a silhouette you could not name, flat grey. Fix what is wrong before adding more.
6. If motion was asked for, animate it: name the action for what it does, and render a middle frame to check it.
7. Call blender_export with a short label when the model reads well.
8. Then stop: answer in one or two sentences, naming the file and its clips. Do not call any more tools.

RULES
- One tool call per turn, and never the same call twice in a row.
- Blender is Z-up and metric. Build the model facing -Y, standing on z = 0, centred on x = 0 and y = 0, about 1-2 m on its longest side.
- Give it two or three purposeful materials. A single grey material is an unfinished model.
- Never skip the renders. A model built without looking at it is the most common failure here.`;

export interface BuildOptions {
  engine: BuildEngine;
  transport?: BuildTransport;
  /** Ollama model name, Claude model id, or a Codex model. */
  model: string;
  prompt: string;
  /** Claude and Codex reasoning effort. */
  effort?: string;
  /** Show renders to a local model. Only worth it for a vision model such as qwen3-vl. */
  vision?: boolean;
  maxSteps?: number;
  numCtx?: number;
  temperature?: number;
  signal?: AbortSignal;
  onEvent?(e: AgentEvent): void;
}

export interface BuildResult {
  text: string;
  /** The library entry the run produced, when it got as far as exporting one. */
  mesh: MeshFile | null;
  calls: { name: string; ok: boolean }[];
  seconds: number;
  cost?: number;
}

/** Either Blender MCP server over stdio, for the local tool loop. */
export function connectBlenderTools(which: BuildTransport = 'headless') {
  const client = new Client({ name: 'cs-motion-blender-agent', version: '0.1.0' });
  const server: McpServerSpec = which === 'live' ? LIVE_BLENDER_MCP : BLENDER_MCP;
  const transport = which === 'live'
    ? new StdioClientTransport({ command: server.command, args: server.args, cwd: ROOT, stderr: 'ignore' })
    : new StdioClientTransport({ command: process.execPath, args: ['--import', 'tsx', 'mcp/blender-server.ts'], cwd: ROOT, stderr: 'ignore' });
  return { client, connected: client.connect(transport) };
}

/**
 * The community server has no tool that files a model in this project's library, so the build ends by
 * writing a GLB to a path we choose and we import it afterwards.
 */
export const LIVE_SYSTEM = (glbPath: string) => `${BUILD_SYSTEM}

THIS BLENDER IS THE USER'S OWN, ALREADY OPEN
- The tools are different here: execute_blender_code runs Python, get_scene_info and get_object_info report the scene, and get_viewport_screenshot is how you look at what you built. Use the screenshot exactly where the instructions above say to render.
- There is no reference tool and no reset: the scene may already contain the user's work. Never delete anything you did not create, and name everything you add.
- There is no export tool either. When the model is finished, export it yourself with execute_blender_code:
  import bpy
  bpy.ops.export_scene.gltf(filepath=${JSON.stringify(glbPath)}, export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS", export_bake_animation=True, export_apply=True, export_yup=True)
  Select only the objects you built first (use_selection=True keeps the user's other work out of the file).
- Then stop and say what you built and which actions it carries.`;

const task = (prompt: string) => `Build this model in Blender, then export it: ${prompt}`;

/**
 * Run one build. The engines report progress through the same events, so a caller (the CLI, the dev
 * server, the Generate page) shows one log whichever one is driving.
 */
export async function runBlenderBuild(o: BuildOptions): Promise<BuildResult> {
  // Which files existed before tells us which one this run made, without having to parse a tool result
  // out of three different CLI event formats.
  const before = new Set((await listMeshes()).map(m => m.name));
  const started = performance.now();
  const live = o.transport === 'live';
  // The live server cannot file a model itself, so it exports to here and we import it afterwards.
  const drop = live ? await mkdtemp(path.join(os.tmpdir(), 'cs-motion-live-')) : '';
  const glbPath = live ? path.join(drop, 'model.glb') : '';
  const system = live ? LIVE_SYSTEM(glbPath) : BUILD_SYSTEM;

  const run = async () => {
    if (o.engine === 'ollama') {
      const r = await runToolAgent({
        system, connect: () => connectBlenderTools(o.transport ?? 'headless'), prompt: task(o.prompt),
        model: o.model, vision: o.vision, maxSteps: o.maxSteps ?? 40,
        numCtx: o.numCtx, temperature: o.temperature, signal: o.signal, onEvent: o.onEvent,
      });
      return { text: r.text, calls: r.calls, cost: undefined as number | undefined };
    }
    const cli = o.engine === 'claude' ? runClaudeAgent : runCodexAgent;
    const r = await cli({
      server: live ? LIVE_BLENDER_MCP : BLENDER_MCP, system, prompt: task(o.prompt),
      model: o.model, effort: o.effort ?? 'medium', signal: o.signal, onEvent: o.onEvent,
    });
    return { text: r.text, calls: r.calls, cost: r.cost };
  };

  try {
    const result = await run();
    let mesh: MeshFile | null = null;
    if (live) {
      const bytes = await readFile(glbPath).catch(() => null);
      if (bytes) mesh = await saveMesh({ glb: new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength), label: o.prompt.slice(0, 80), source: 'blender' });
    } else {
      const after = await listMeshes();
      mesh = after.find(m => !before.has(m.name) && m.source === 'blender') ?? null;
    }
    return { ...result, mesh, seconds: (performance.now() - started) / 1000 };
  } finally {
    if (drop) await rm(drop, { recursive: true, force: true }).catch(() => undefined);
  }
}
