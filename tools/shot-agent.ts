// Building one storyboard scene as a 3D shot. The chosen engine drives this project's own MCP server
// (scene_reference, write_scene, render_scene…) the way Claude Code does when you ask it for a scene, with
// the storyboard scene as its brief and the animatic and style references as pictures to look at.
//
// The server is locked to the shot's own scene file for the run, so an agent cannot write anything else.
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { AgentEvent, AgentProgress } from '../src/agents/agent-events.ts';
import type { ChatClient } from '../src/agents/ollama.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { SHOT_SYSTEM, referenceCaptions, shotBrief, type ShotReferences } from '../src/storyboard/prompt.ts';
import { parseGaps, shotName, type StoryboardDoc } from '../src/storyboard/types.ts';
import { tsServer, runClaudeAgent, runGeminiAgent, runCodexAgent, type McpServerSpec } from './cli-agent.ts';
import { imageType } from './mesh-store.ts';
import { connectSceneTools, runToolAgent } from './mcp-agent.ts';
import { ROOT, SCENES_DIR, listScenes, scenePath } from './scene-store.ts';

/** What a shot run may call. Opening the studio is the page's job, not the agent's. */
export const SHOT_TOOLS = ['scene_reference', 'scene_references', 'list_scenes', 'list_meshes', 'list_images', 'read_scene', 'validate_scene', 'write_scene', 'patch_scene', 'render_scene'];

export const SCENE_MCP: McpServerSpec = { name: 'cs-motion', ...tsServer(path.join(ROOT, 'mcp', 'server.ts')), tools: SHOT_TOOLS };

export interface ShotOptions {
  doc: StoryboardDoc;
  index: number;
  engine: ShotEngine;
  /** Ollama model name, Claude model id, or a Codex model. */
  model: string;
  effort?: string;
  direction: string;
  fresh: boolean;
  /** A stopped run this one picks up. */
  continuing?: { direction: string; error: string; steps: string[] };
  /** The animatic drawn at these fractions of the scene, as PNG bytes. */
  blocking: { at: number; image: Buffer }[];
  /** Show renders to a local model. Only for one that can see. */
  vision?: boolean;
  numCtx?: number;
  maxSteps?: number;
  /** The dev server this runs in, so the MCP server renders through it instead of starting its own. */
  studioUrl?: string;
  /** The Ollama chat, replaceable by a scripted one in tests. */
  client?: ChatClient;
  signal?: AbortSignal;
  onEvent?(e: AgentEvent): void;
  /** What the model is thinking or writing between events (Claude only). */
  onProgress?(p: AgentProgress): void;
}

export interface ShotResult {
  name: string;
  written: boolean;
  text: string;
  summary: string;
  gaps: string[];
  calls: { name: string; ok: boolean }[];
  seconds: number;
  cost?: number;
}

export const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const modified = (name: string) => stat(scenePath(name)).then(s => s.mtimeMs, () => 0);

/** A style reference from scenes/refs/, or null when it is gone or not a picture an agent can read. */
export async function readRef(src: string) {
  const bytes = await readFile(path.join(SCENES_DIR, src)).catch(() => null);
  const type = bytes && imageType(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
  return bytes && type ? { src, bytes, ext: EXT[type] } : null;
}

/**
 * The pictures for a shot run, as files with a manifest of captions in a folder of their own, so every engine
 * sees them the same way: as what one references call of its MCP server returns. The caller removes `dir`.
 */
export async function writeShotReferences(doc: StoryboardDoc, index: number, blocking: ShotOptions['blocking'], also?: string, caption?: (f: number, i: number, n: number) => string): Promise<{ dir: string; refs: ShotReferences }> {
  const scene = doc.scenes[index];
  const look = (await Promise.all((doc.look?.refs ?? []).map(readRef))).filter(r => r !== null);
  const own = (await Promise.all((scene.shot?.refs ?? []).map(readRef))).filter(r => r !== null);
  const refs = { blocking: blocking.map(b => b.at), look: look.map(r => r.src), shot: own.map(r => r.src) };
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-shot-'));
  const files = [
    ...blocking.map((b, i) => ({ file: `blocking-${i + 1}.png`, bytes: b.image })),
    ...look.map((r, i) => ({ file: `look-${i + 1}.${r.ext}`, bytes: r.bytes })),
    ...own.map((r, i) => ({ file: `shot-${i + 1}.${r.ext}`, bytes: r.bytes })),
  ];
  const captions = referenceCaptions(doc, index, refs, also, caption);
  await Promise.all(files.map(f => writeFile(path.join(dir, f.file), f.bytes)));
  await writeFile(path.join(dir, 'references.json'), JSON.stringify(files.map((f, i) => ({ file: f.file, caption: captions[i].caption }))));
  return { dir, refs };
}

export async function runShotBuild(o: ShotOptions): Promise<ShotResult> {
  const started = performance.now();
  const name = shotName(o.doc, o.index);
  const { dir, refs } = await writeShotReferences(o.doc, o.index, o.blocking);

  const env: Record<string, string> = { CS_MOTION_REFERENCES: dir, CS_MOTION_ONLY_SCENE: name, ...(o.studioUrl && { CS_MOTION_URL: o.studioUrl }) };
  const built = new Set((await listScenes()).map(s => s.name));
  const brief = shotBrief({ doc: o.doc, index: o.index, direction: o.direction, fresh: o.fresh, built: n => built.has(n), references: refs, ...(o.continuing && { continuing: o.continuing }) });
  const before = await modified(name);

  const run = async () => {
    if (o.engine === 'ollama') {
      const r = await runToolAgent({
        system: SHOT_SYSTEM, connect: () => connectSceneTools(env), prompt: brief,
        model: o.model, vision: o.vision, maxSteps: o.maxSteps ?? 24, numCtx: o.numCtx, client: o.client, signal: o.signal, onEvent: o.onEvent,
      });
      return { text: r.text, calls: r.calls, cost: undefined as number | undefined };
    }
    const cli = o.engine === 'claude' ? runClaudeAgent : o.engine === 'gemini' ? runGeminiAgent : runCodexAgent;
    const r = await cli({ server: { ...SCENE_MCP, env }, system: SHOT_SYSTEM, prompt: brief, model: o.model, effort: o.effort ?? 'medium', signal: o.signal, onEvent: o.onEvent, onProgress: o.onProgress });
    return { text: r.text, calls: r.calls, cost: r.cost };
  };

  try {
    const result = await run();
    // A run that called nothing never had the tools, and only described the shot it would have made.
    if (!result.calls.length) throw new Error(`${o.model} made no tool calls at all: the scene tools never reached it.`);
    const { summary, gaps } = parseGaps(result.text);
    return { name, written: (await modified(name)) > before, text: result.text, summary, gaps, calls: result.calls, seconds: (performance.now() - started) / 1000, cost: result.cost };
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}
