// Building a model in Blender from a prompt. The chosen engine drives the Blender MCP server: a local
// Ollama model through this project's own tool loop, or Claude Code and Codex holding their own.
//
// Whichever engine runs, the result is the same: a GLB in scenes/models/, with whatever clips the model
// baked into it, ready for a scene to place and `play`.
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import type { MeshFile } from '../src/generator/trellis.ts';
import { BLENDER_MCP, LIVE_BLENDER_MCP, runClaudeAgent, runCodexAgent, type McpServerSpec } from './cli-agent.ts';
import { listMeshes } from './mesh-store.ts';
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

/** The Blender MCP server over stdio, for the local tool loop. One server; the env var picks the Blender. */
export function connectBlenderTools(which: BuildTransport = 'headless') {
  const client = new Client({ name: 'cs-motion-blender-agent', version: '0.1.0' });
  const server: McpServerSpec = which === 'live' ? LIVE_BLENDER_MCP : BLENDER_MCP;
  const transport = new StdioClientTransport({
    command: process.execPath, args: ['--import', 'tsx', 'mcp/blender-server.ts'], cwd: ROOT, stderr: 'ignore',
    ...(server.env && { env: { ...process.env, ...server.env } as Record<string, string> }),
  });
  return { client, connected: client.connect(transport) };
}

/** The tools are the same in a live Blender; what changes is that the scene is not yours to wreck. */
export const LIVE_SYSTEM = `${BUILD_SYSTEM}

THIS BLENDER IS THE USER'S OWN, ALREADY OPEN
- Skip blender_reset: it refuses here, because the scene may hold the user's work. Never delete anything you did not create.
- Name every object you add, and keep a list of those names: blender_export writes only the SELECTED objects here, so select exactly your own before exporting.
  mine = {"body", "roof", "blade_1"}
  for ob in bpy.context.scene.objects: ob.select_set(ob.name in mine)
- Build clear of whatever is already there, and check blender_scene first to see what that is.`;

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
  const system = live ? LIVE_SYSTEM : BUILD_SYSTEM;

  const server: McpServerSpec = live ? LIVE_BLENDER_MCP : BLENDER_MCP;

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
      server, system, prompt: task(o.prompt),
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
    // Nothing temporary to clean up: both transports file the model through blender_export.
  }
}
