// Building one storyboard scene as a Blender shot. The chosen engine drives the Blender MCP server in shot
// mode: it opens the shot's own .blend (blender/shots/<shot>/shot.blend) instead of an empty workspace, and
// saves it after every change, so each run carries on from the last one and the user can open the same file.
//
// The whole video builds the same way as one sequence (blender/sequences/<board>/sequence.blend): one run
// sees every shot, timed on one timeline, and works through them in the one file.
//
// Which Blender: the user's own, when it has this shot open (they opened it from the storyboard page and can
// watch it being built), or else a background one started for the run.
import { spawn } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { BuildTransport } from './blender-agent.ts';
import { connectBlenderTools } from './blender-agent.ts';
import { SHOT_ENV, sequenceSetup, shotFile, shotFileInfo, shotSetup, type ShotSetup } from './blender-shot-store.ts';
import { BlenderSession, blenderBin, liveOpenFile } from './blender.ts';
import { BLENDER_MCP, runClaudeAgent, runCodexAgent, type McpServerSpec } from './cli-agent.ts';
import { imageType } from './mesh-store.ts';
import { runToolAgent } from './mcp-agent.ts';
import { SCENES_DIR } from './scene-store.ts';
import { EXT, readRef, writeShotReferences, type ShotOptions, type ShotResult } from './shot-agent.ts';
import { animaticCaption, blenderSequenceBrief, blenderSequenceSystem, blenderShotBrief, blenderShotSystem, sequenceCaption } from '../src/storyboard/prompt.ts';
import { BLENDER_SHOT_BUDGET_USD, sequenceBudget } from '../src/storyboard/api.ts';
import { familyOf, shotName, type EditNote, type StoryboardDoc } from '../src/storyboard/types.ts';
import { lookKit } from './look-kit.ts';

/** What a shot run may call: modeling, looking through the shot camera and baking, never the mesh library export. */
export const BLENDER_SHOT_TOOLS = ['blender_reference', 'blender_references', 'blender_reset', 'blender_open', 'blender_script', 'blender_scene', 'blender_render', 'blender_view', 'blender_bake'];
export const BLENDER_SHOT_MCP: McpServerSpec = { ...BLENDER_MCP, tools: BLENDER_SHOT_TOOLS };

export interface BlenderShotResult extends ShotResult { transport: BuildTransport }


const same = (a: string, b: string) => {
  try { return realpathSync(a) === realpathSync(b); } catch { return a === b; }
};

/** The user's Blender when it has this shot's file open, a background one otherwise. */
export async function shotTransport(file: string): Promise<BuildTransport> {
  const live = await liveOpenFile();
  return live?.file && same(live.file, file) ? 'live' : 'headless';
}

/**
 * The storyboard's say over a shot's file, with its look: the family whose recipes the guide adds, and the
 * applied look test's kit, which the bridge loads into the file on open when it is not in it yet.
 */
async function withLook(doc: StoryboardDoc, setup: ShotSetup): Promise<ShotSetup> {
  const kit = await lookKit(doc);
  return { ...setup, family: familyOf(doc), ...(kit && { kit }) };
}

/** The .blend of another shot of the storyboard, when it has one. */
const blendOf = (doc: StoryboardDoc) => (index: number) => {
  const file = shotFile(shotName(doc, index));
  return existsSync(file) ? file : null;
};

/**
 * Open the shot in Blender's own window, to watch or hand-edit it. A shot that has no file yet gets one first:
 * an empty scene with a camera at the storyboard's length. Blender Lab's MCP add-on starts its server when
 * Blender opens, and from then on shot runs work in that window instead of a background Blender.
 */
export const openShotInBlender = async (doc: StoryboardDoc, index: number) => openInBlender(await withLook(doc, shotSetup(doc, index)));

/** The whole-video sequence in Blender's own window, made first (a camera and the shot markers) when there is none. */
export const openSequenceInBlender = async (doc: StoryboardDoc) => openInBlender(await withLook(doc, sequenceSetup(doc)));

async function openInBlender(setup: ShotSetup): Promise<{ file: string; already: boolean }> {
  if (await shotTransport(setup.path) === 'live') return { file: setup.path, already: true };
  if (!existsSync(setup.path)) {
    const session = new BlenderSession();
    try {
      for (const [op, payload] of [['shot_open', { ...setup }], ['save', { path: setup.path }]] as [string, Record<string, unknown>][]) {
        const r = await session.request(op, payload);
        if (!r.ok) throw new Error(`Could not create the ${setup.shots ? 'sequence' : 'shot'}'s Blender file: ${r.error}`);
      }
    } finally {
      session.close();
    }
  }
  const child = spawn(blenderBin(), [setup.path], { detached: true, stdio: 'ignore' });
  await new Promise<void>((resolve, reject) => {
    child.once('error', e => reject((e as NodeJS.ErrnoException).code === 'ENOENT' ? new Error(`"${blenderBin()}" was not found. Install Blender, or set BLENDER_BIN.`) : e));
    child.once('spawn', () => resolve());
  });
  child.unref();
  return { file: setup.path, already: false };
}

export async function runBlenderShotBuild(o: ShotOptions): Promise<BlenderShotResult> {
  const started = performance.now();
  const setup = await withLook(o.doc, shotSetup(o.doc, o.index, o.fresh)), system = blenderShotSystem(familyOf(o.doc));
  const before = await shotFileInfo(setup.name);
  const transport = await shotTransport(setup.path);
  o.onEvent?.({ type: 'text', text: transport === 'live' ? 'Building in your open Blender, which has this shot open.' : 'Building in a background Blender.' });

  const { dir, refs } = await writeShotReferences(o.doc, o.index, o.blocking, 'a picture file the shot can also use', animaticCaption(o.doc, o.index));
  const env: Record<string, string> = { CS_MOTION_REFERENCES: dir, [SHOT_ENV]: JSON.stringify(setup), ...(transport === 'live' && { CS_MOTION_BLENDER_TRANSPORT: 'live' }) };
  const brief = blenderShotBrief({
    doc: o.doc, index: o.index, direction: o.direction, fresh: o.fresh && before.exists, references: refs,
    // Built by a run: one of the shot's runs was a Blender run that saved it.
    built: () => !!o.doc.scenes[o.index].shot?.runs?.some(r => r.target === 'blender'),
    ...(o.continuing && { continuing: o.continuing }),
    exists: before.exists, file: setup.path, blendOf: blendOf(o.doc), scenesDir: SCENES_DIR, kit: setup.kit?.info ?? null,
  });

  const run = async () => {
    if (o.engine === 'ollama') {
      const r = await runToolAgent({
        system, connect: () => connectBlenderTools(transport, env), prompt: brief,
        model: o.model, vision: o.vision, maxSteps: o.maxSteps ?? 80, numCtx: o.numCtx, client: o.client, signal: o.signal, onEvent: o.onEvent,
      });
      return { text: r.text, calls: r.calls, cost: undefined as number | undefined };
    }
    const cli = o.engine === 'claude' ? runClaudeAgent : runCodexAgent;
    const r = await cli({
      server: { ...BLENDER_SHOT_MCP, env: { ...BLENDER_SHOT_MCP.env, ...env } }, system, prompt: brief,
      model: o.model, effort: o.effort ?? 'medium', budget: BLENDER_SHOT_BUDGET_USD, signal: o.signal, onEvent: o.onEvent, onProgress: o.onProgress,
    });
    return { text: r.text, calls: r.calls, cost: r.cost };
  };

  try {
    const result = await run();
    if (!result.calls.length) throw new Error(`${o.model} made no tool calls at all: the Blender tools never reached it.`);
    const after = await shotFileInfo(setup.name);
    return {
      name: setup.name, written: after.exists && (after.modified ?? 0) > (before.modified ?? 0), text: result.text, summary: result.text.trim(), gaps: [],
      calls: result.calls, seconds: (performance.now() - started) / 1000, cost: result.cost, transport,
    };
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}


/** A whole-video run, the scenes it works on, and the animatic of each. */
export interface SequenceOptions extends Omit<ShotOptions, 'index' | 'blocking'> {
  /** The scenes this run works on, by id; empty for every one. */
  focus: string[];
  /** Edit notes on ranges of the video for this run to address. */
  notes?: EditNote[];
  /** Each scene's animatic at its key moments (fractions of the scene), as PNG or JPEG bytes. */
  blocking: Record<string, { at: number; image: Buffer }[]>;
}

/**
 * The pictures for a sequence run, in a folder with a captioned manifest: the look references for every shot,
 * then each shot's animatic and own style references, marked with its number so blender_references can show
 * one shot at a time. The caller removes `dir`.
 */
export async function writeSequenceReferences(doc: StoryboardDoc, blocking: SequenceOptions['blocking']) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-sequence-'));
  const entries: { file: string; caption: string; shot?: number; bytes: Buffer }[] = [];
  const also = 'a picture file the video can also use';
  const look = (await Promise.all((doc.look?.refs ?? []).map(readRef))).filter(r => r !== null);
  look.forEach((r, i) => entries.push({ file: `look-${i + 1}.${r.ext}`, caption: `Look reference ${i + 1} of ${look.length}, shared by every shot of the video: "${r.src}", ${also}.`, bytes: r.bytes }));
  const shots: Record<string, { blocking: number[]; refs: string[] }> = {};
  for (const [index, scene] of doc.scenes.entries()) {
    const n = index + 1, frames = blocking[scene.id] ?? [], caption = sequenceCaption(doc, index);
    const own = (await Promise.all((scene.shot?.refs ?? []).map(readRef))).filter(r => r !== null);
    frames.forEach((b, i) => {
      const type = imageType(new Uint8Array(b.image.buffer, b.image.byteOffset, b.image.byteLength));
      entries.push({ file: `shot-${n}-animatic-${i + 1}.${EXT[type ?? ''] ?? 'png'}`, caption: caption(b.at, i, frames.length), shot: n, bytes: b.image });
    });
    own.forEach((r, i) => entries.push({ file: `shot-${n}-style-${i + 1}.${r.ext}`, caption: `Style reference ${i + 1} of ${own.length}, for shot ${String(n).padStart(2, '0')} alone: "${r.src}", ${also}.`, shot: n, bytes: r.bytes }));
    if (frames.length || own.length) shots[scene.id] = { blocking: frames.map(b => b.at), refs: own.map(r => r.src) };
  }
  await Promise.all(entries.map(e => writeFile(path.join(dir, e.file), e.bytes)));
  await writeFile(path.join(dir, 'references.json'), JSON.stringify(entries.map(({ bytes: _, ...e }) => e)));
  return { dir, references: { look: look.map(r => r.src), shots } };
}

export async function runBlenderSequenceBuild(o: SequenceOptions): Promise<BlenderShotResult> {
  const started = performance.now();
  const setup = await withLook(o.doc, sequenceSetup(o.doc, o.fresh)), project = { sequence: o.doc.id }, system = blenderSequenceSystem(familyOf(o.doc));
  const before = await shotFileInfo(project);
  const transport = await shotTransport(setup.path);
  o.onEvent?.({ type: 'text', text: transport === 'live' ? 'Building in your open Blender, which has the sequence open.' : 'Building in a background Blender.' });

  const { dir, references } = await writeSequenceReferences(o.doc, o.blocking);
  const env: Record<string, string> = { CS_MOTION_REFERENCES: dir, [SHOT_ENV]: JSON.stringify(setup), ...(transport === 'live' && { CS_MOTION_BLENDER_TRANSPORT: 'live' }) };
  const shots = o.focus.length || o.doc.scenes.length;
  const brief = blenderSequenceBrief({
    doc: o.doc, direction: o.direction, fresh: o.fresh && before.exists, file: setup.path, exists: before.exists,
    built: !!o.doc.sequence?.runs?.length, focus: o.focus, notes: o.notes ?? [], references, blendOf: blendOf(o.doc), scenesDir: SCENES_DIR, kit: setup.kit?.info ?? null,
    ...(o.continuing && { continuing: o.continuing }),
  });

  const run = async () => {
    if (o.engine === 'ollama') {
      const r = await runToolAgent({
        system, connect: () => connectBlenderTools(transport, env), prompt: brief,
        model: o.model, vision: o.vision, maxSteps: o.maxSteps ?? Math.min(400, 40 + 40 * shots), numCtx: o.numCtx, client: o.client, signal: o.signal, onEvent: o.onEvent,
      });
      return { text: r.text, calls: r.calls, cost: undefined as number | undefined };
    }
    const cli = o.engine === 'claude' ? runClaudeAgent : runCodexAgent;
    const r = await cli({
      server: { ...BLENDER_SHOT_MCP, env: { ...BLENDER_SHOT_MCP.env, ...env } }, system, prompt: brief,
      model: o.model, effort: o.effort ?? 'medium', budget: sequenceBudget(shots), signal: o.signal, onEvent: o.onEvent, onProgress: o.onProgress,
    });
    return { text: r.text, calls: r.calls, cost: r.cost };
  };

  try {
    const result = await run();
    if (!result.calls.length) throw new Error(`${o.model} made no tool calls at all: the Blender tools never reached it.`);
    const after = await shotFileInfo(project);
    return {
      name: setup.name, written: after.exists && (after.modified ?? 0) > (before.modified ?? 0), text: result.text, summary: result.text.trim(), gaps: [],
      calls: result.calls, seconds: (performance.now() - started) / 1000, cost: result.cost, transport,
    };
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}
