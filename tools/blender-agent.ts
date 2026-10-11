// Building a model in Blender from a prompt. The chosen engine drives the Blender MCP server: a local
// Ollama model through this project's own tool loop, or Claude Code and Codex holding their own.
//
// Whichever engine runs, the result is the same: a GLB in scenes/models/, with whatever clips the model
// baked into it, ready for a scene to place and `play`.
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import type { BuildMode } from '../src/agents/blender.ts';
import type { MeshFile } from '../src/mesh/mesh-file.ts';
import { BLENDER_MCP, LIVE_BLENDER_MCP, runClaudeAgent, runGeminiAgent, runCodexAgent, type McpServerSpec } from './cli-agent.ts';
import { imageType, listMeshes } from './mesh-store.ts';
import { runToolAgent, type AgentEvent } from './mcp-agent.ts';
import { ROOT } from './scene-store.ts';

export type BuildEngine = 'ollama' | 'claude' | 'codex' | 'gemini';

/**
 * Which Blender the model talks to. "headless" is this project's own server, which starts and owns a
 * background Blender; "live" is the community blender-mcp addon inside a Blender the user has open,
 * which can see the real viewport and reach Poly Haven and Sketchfab.
 */
export type BuildTransport = 'headless' | 'live';

export const BUILD_SYSTEM = `You are a 3D modeler. You build models in a headless Blender by calling tools, and file the finished model in the CS Motion mesh library.

HOW TO WORK
1. Call blender_reference first, once. It is the coordinate system, the bpy recipes, the animation recipes and the export rules. Follow it exactly.
2. The workspace is cleared for you before your first call. When you are asked to change or animate a model from the library, blender_open it first. Call blender_reset only to start over.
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
  /** What the build is for; see BuildMode. Default "build": model and animate in one go. */
  mode?: BuildMode;
  /** The library file ("models/<name>.glb") an "edit" or "animate" build opens first. */
  base?: string;
  /** Reference pictures, base64. The model sees them through the blender_references tool. */
  images?: string[];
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

/** The Blender MCP server over stdio, for the local tool loop. One server; the env var picks the Blender. */
export function connectBlenderTools(which: BuildTransport = 'headless', env: Record<string, string> = {}) {
  const client = new Client({ name: 'cs-motion-blender-agent', version: '0.1.0' });
  const spec: McpServerSpec = which === 'live' ? LIVE_BLENDER_MCP : BLENDER_MCP;
  const server: McpServerSpec = Object.keys(env).length ? { ...spec, env: { ...spec.env, ...env } } : spec;
  const transport = new StdioClientTransport({
    command: process.execPath, args: ['--import', 'tsx', 'mcp/blender-server.ts'], cwd: ROOT, stderr: 'ignore',
    env: { ...process.env, ...server.env } as Record<string, string>,
  });
  return { client, connected: client.connect(transport) };
}

/** The tools are the same in a live Blender; what changes is that the scene is not yours to wreck. */
export const LIVE_SYSTEM = `${BUILD_SYSTEM}

THIS BLENDER IS THE USER'S OWN, ALREADY OPEN
- You work in a scene of your own named "CS Motion", cleared before you started. The user's other scenes are in the same file: never touch them, and never delete anything outside the CS Motion scene.`;

/** Where a change starts: the cleared workspace, then the model it changes. */
const opening = (base: string) => `The workspace is empty: call blender_open with src "${base}" first. It loads the current model, with its parts, materials and clips.`;

/** The user's request, framed for the step it belongs to. */
export function buildTask(o: { prompt: string; mode?: BuildMode; base?: string; references?: number }): string {
  const task = stepTask(o);
  if (!o.references) return task;
  return `${task}

The user attached ${o.references === 1 ? 'a reference picture' : `${o.references} reference pictures`}. Call blender_references before you ${o.mode === 'animate' ? 'animate' : 'model'} anything and work from ${o.references === 1 ? 'it' : 'them'}: the parts, proportions, colors${o.mode === 'animate' ? ' and the poses or motion shown' : ''}. Compare your renders against ${o.references === 1 ? 'it' : 'them'} before exporting.`;
}

function stepTask(o: { prompt: string; mode?: BuildMode; base?: string }): string {
  switch (o.mode ?? 'build') {
    case 'scene':
      return `Build this still model or scene in Blender, then export it: ${o.prompt}

It is animated in a later step, so do not animate it now. Give every part that could move later (wheels, doors, lids, limbs, heads, rotors, blades) its own object, or its own empty as a parent, with the origin exactly at its pivot (axle, hinge, shoulder, hub), and name each for what it is. Model everything at rest: doors and lids closed, arms down.`;
    case 'edit':
      return `Change an existing model in Blender, then export it again. ${opening(o.base!)}

The change: ${o.prompt}

Keep everything else as it is: the other parts, their names, pivots and materials, and any actions it already has. Render before and after the change.`;
    case 'animate':
      return `Animate an existing model in Blender, then export it again with its animation. ${opening(o.base!)}

The animation: ${o.prompt}

Do not change the geometry or the materials: only animate. Animate the parts at their pivots (keyframe objects, empties or bones), one action per distinct motion, each named for what it does ("LidOpen", "WheelsRoll"). Loops should end where they start. Render a middle frame of every action to check it before exporting.`;
    default:
      return `Build this model in Blender, then export it: ${o.prompt}`;
  }
}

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
  const system = live ? LIVE_SYSTEM : BUILD_SYSTEM;

  if ((o.mode === 'edit' || o.mode === 'animate') && !o.base) throw new Error(`A Blender ${o.mode} needs the model to start from.`);
  // Reference pictures go to the MCP server as files, so every engine sees them the same way: as the
  // images a blender_references call returns.
  const references = o.images?.length ? await mkdtemp(path.join(os.tmpdir(), 'cs-motion-references-')) : null;
  if (references) {
    await Promise.all(o.images!.map((data, i) => {
      const bytes = Buffer.from(data, 'base64');
      const ext = ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' } as Record<string, string>)[imageType(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)) ?? ''] ?? 'png';
      return writeFile(path.join(references, `reference-${i + 1}.${ext}`), bytes);
    }));
  }
  const env: Record<string, string> = references ? { CS_MOTION_REFERENCES: references } : {};
  const spec: McpServerSpec = live ? LIVE_BLENDER_MCP : BLENDER_MCP;
  const server: McpServerSpec = references ? { ...spec, env: { ...spec.env, ...env } } : spec;
  const task = buildTask({ prompt: o.prompt, mode: o.mode, base: o.base, references: o.images?.length ?? 0 });

  const run = async () => {
    if (o.engine === 'ollama') {
      const r = await runToolAgent({
        system, connect: () => connectBlenderTools(o.transport ?? 'headless', env), prompt: task,
        model: o.model, vision: o.vision, maxSteps: o.maxSteps ?? 40,
        numCtx: o.numCtx, temperature: o.temperature, signal: o.signal, onEvent: o.onEvent,
      });
      return { text: r.text, calls: r.calls, cost: undefined as number | undefined };
    }
    const cli = o.engine === 'claude' ? runClaudeAgent : o.engine === 'gemini' ? runGeminiAgent : runCodexAgent;
    const r = await cli({
      server, system, prompt: task,
      model: o.model, effort: o.effort ?? 'medium', signal: o.signal, onEvent: o.onEvent,
    });
    return { text: r.text, calls: r.calls, cost: r.cost };
  };

  try {
    const result = await run();
    // A run that called nothing never had the tools: the model had no way to touch Blender and just
    // described what it would have done. That is a broken connection, not a modeling failure.
    if (!result.calls.length) {
      throw new Error(`${o.model} never reached Blender: it made no tool calls at all. The MCP server started but handed over no tools.${live ? ' Check that Blender is open, its MCP addon matches the server (uvx mcp-for-blender install-addon), and the BlenderMCP panel says connected.' : ''}`);
    }
    const after = await listMeshes();
    const mesh = after.find(m => !before.has(m.name) && m.source === 'blender') ?? null;
    return { ...result, mesh, seconds: (performance.now() - started) / 1000 };
  } finally {
    if (references) await rm(references, { recursive: true, force: true }).catch(() => undefined);
  }
}
