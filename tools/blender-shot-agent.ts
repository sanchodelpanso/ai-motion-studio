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
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { BuildTransport } from './blender-agent.ts';
import { connectBlenderTools } from './blender-agent.ts';
import { SHOT_ENV, builtFromSource, clearSession, cutSession, markSession, sequenceSetup, sequenceSource, shotFile, shotFileInfo, shotSetup, srcHasWorld, srcShots, type ShotSetup } from './blender-shot-store.ts';
import { BlenderSession, blenderBin, liveOpenFile } from './blender.ts';
import { BLENDER_MCP, agentRunner, usageLine, type AgentUsage, type McpServerSpec } from './cli-agent.ts';
import { keepReferences, newTraceRun, type TraceTarget } from './agent-trace.ts';
import { seedSource } from './source-templates.ts';
import { listSkills } from './skills.ts';
import { imageType } from './mesh-store.ts';
import { runToolAgent } from './mcp-agent.ts';
import { DATA_ROOT, SCENES_DIR } from './scene-store.ts';
import { EXT, readRef } from './image-store.ts';
import type { AgentEvent, AgentProgress } from '../src/agents/agent-events.ts';
import type { ChatClient } from '../src/agents/ollama.ts';
import { RESTYLE_LAYERS, animaticCaption, blenderSequenceBrief, blenderSequenceSystem, blenderShotBrief, blenderShotSystem, blenderSourceSystem, noteSpan, referenceCaptions, sequenceCaption, sourceRestyleBrief, sourceSetupBrief, sourceShotBrief, type ShotReferences, type SourceKind } from '../src/storyboard/prompt.ts';
import { sourceReference } from '../mcp/blender-guides.ts';
import { BLENDER_SHOT_BUDGET_USD, sequenceBudget, type ShotEngine } from '../src/storyboard/api.ts';
import { familyOf, pad2, shotName, type EditNote, type RestyleLayer, type StoryboardDoc } from '../src/storyboard/types.ts';
import { lookKit } from './look-kit.ts';

/** What a shot run may call: modeling, looking through the shot camera and baking, never the mesh library export. */
export const BLENDER_SHOT_TOOLS = ['blender_reference', 'blender_references', 'blender_reset', 'blender_open', 'blender_script', 'blender_help', 'blender_scene', 'blender_render', 'blender_view', 'blender_bake', 'source_read', 'source_write', 'source_edit', 'source_build', 'skill_read'];
export const BLENDER_SHOT_MCP: McpServerSpec = { ...BLENDER_MCP, tools: BLENDER_SHOT_TOOLS };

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
  calls: { name: string; ok: boolean }[];
  seconds: number;
  cost?: number;
}

export interface BlenderShotResult extends ShotResult { transport: BuildTransport }

/**
 * The pictures for a shot run, as files with a manifest of captions in a folder of their own, so every engine
 * sees them the same way: as what blender_references returns. The caller removes `dir`.
 */
async function writeShotReferences(doc: StoryboardDoc, index: number, blocking: ShotOptions['blocking'], also: string, caption?: (f: number, i: number, n: number) => string): Promise<{ dir: string; refs: ShotReferences }> {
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
    const cli = agentRunner(o.engine);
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
      name: setup.name, written: after.exists && (after.modified ?? 0) > (before.modified ?? 0), text: result.text, summary: result.text.trim(),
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
  /** Change one layer of the look across the video instead of building shots (a sequence built from source). */
  restyle?: RestyleLayer;
}

/**
 * The pictures for a sequence run, in a folder with a captioned manifest: the look references for every shot,
 * then each shot's animatic and own style references, marked with its number so blender_references can show
 * one shot at a time. The caller removes `dir`.
 */
export async function writeSequenceReferences(doc: StoryboardDoc, blocking: SequenceOptions['blocking'], inLook = false) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-sequence-'));
  const entries: { file: string; caption: string; shot?: number; bytes: Buffer }[] = [];
  const also = 'a picture file the video can also use';
  const look = (await Promise.all((doc.look?.refs ?? []).map(readRef))).filter(r => r !== null);
  look.forEach((r, i) => entries.push({ file: `look-${i + 1}.${r.ext}`, caption: `Look reference ${i + 1} of ${look.length}, shared by every shot of the video: "${r.src}", ${also}.`, bytes: r.bytes }));
  const shots: Record<string, { blocking: number[]; refs: string[] }> = {};
  for (const [index, scene] of doc.scenes.entries()) {
    const n = index + 1, frames = blocking[scene.id] ?? [], caption = sequenceCaption(doc, index, inLook);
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
  const project = { sequence: o.doc.id }, before = await shotFileInfo(project);
  // Built from source: every new or restarted sequence. One built before sources keeps its one long run.
  if (o.restyle || o.fresh || !before.exists || await builtFromSource(o.doc.id)) return runBlenderSourceBuild(o, before);
  const started = performance.now();
  const setup = await withLook(o.doc, sequenceSetup(o.doc, o.fresh)), system = blenderSequenceSystem(familyOf(o.doc));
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
    const cli = agentRunner(o.engine);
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
      name: setup.name, written: after.exists && (after.modified ?? 0) > (before.modified ?? 0), text: result.text, summary: result.text.trim(),
      calls: result.calls, seconds: (performance.now() - started) / 1000, cost: result.cost, transport,
    };
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}


// ---- the whole video built from source, a session at a time ----

const LAYER_FILES = ['surface.py', 'form.py', 'motion.py', 'lib.py', 'world.py'];

/** A sequence's source files as they are now, by name; files not written yet are left out. */
async function readSource(src: string): Promise<Record<string, string>> {
  const shots = (await readdir(path.join(src, 'shots')).catch(() => [] as string[])).filter(f => f.endsWith('.py')).map(f => `shots/${f}`);
  const files = await Promise.all([...LAYER_FILES, ...shots].map(async f => [f, await readFile(path.join(src, f), 'utf8').catch(() => null)] as const));
  return Object.fromEntries(files.filter((e): e is readonly [string, string] => e[1] !== null));
}

/** The shot file changed last: the one a stopped run was most likely in the middle of. */
async function newestShot(src: string): Promise<number | null> {
  const names = (await readdir(path.join(src, 'shots')).catch(() => [] as string[])).filter(f => /^\d{2,3}-.*\.py$/.test(f));
  const times = await Promise.all(names.map(async f => ({ n: Number(f.slice(0, f.indexOf('-'))), t: (await stat(path.join(src, 'shots', f))).mtimeMs })));
  return times.sort((a, b) => b.t - a.t)[0]?.n ?? null;
}

/** A session-by-session build's engine, and how it is told things and stopped. */
export type SessionOptions = Pick<SequenceOptions, 'doc' | 'engine' | 'model' | 'effort' | 'direction' | 'notes' | 'blocking' | 'fresh' | 'vision' | 'numCtx' | 'maxSteps' | 'client' | 'signal' | 'onEvent' | 'onProgress'>;

/** Where a build from source works: its folder, its .blend, and what its briefs say about it. */
export interface SourceTarget {
  src: string;
  setup: ShotSetup;
  /** What the project is when it is not a video (a look's showcase), for every brief. */
  about?: string;
  /** Its animatic frames are drawn in the look itself, not a muted mock. */
  inLook?: boolean;
  /** The .blend of a scene built as a shot of its own, when it has one. */
  own?(index: number): string | null;
}

/** One session of a build: the look and the world, some shots, or a layer restyled. */
export interface SourceStep { kind: SourceKind; title: string; indices?: number[]; layer?: RestyleLayer; direction?: string; again?: boolean }

/**
 * Run a build from source a session at a time, in the order planned. Every session opens the same .blend,
 * saved after every change, and shares the reference in its system prompt with the others, so the prompt cache
 * carries it from one to the next. Stops at the first session that fails, saying how far it got.
 */
export async function runSourceSessions(o: SessionOptions, target: SourceTarget, plan: SourceStep[]): Promise<{ text: string; calls: BlenderShotResult['calls']; cost?: number; transport: BuildTransport }> {
  const { doc } = o, { src, setup } = target, family = familyOf(doc);
  const transport = await shotTransport(setup.path);
  o.onEvent?.({ type: 'text', text: transport === 'live' ? 'Building in your open Blender, from source.' : 'Building in a background Blender, from source.' });
  const { dir, references } = await writeSequenceReferences(doc, o.blocking, target.inLook);
  const skills = await listSkills();
  const reference = sourceReference(family), cap = sequenceBudget(plan.reduce((n, s) => n + Math.max(1, s.indices?.length ?? 1), 0));
  // One trace folder for the run: each session's prompt and stream, and the pictures it was sent.
  const run = await newTraceRun(setup.name, { board: doc.id, engine: o.engine, model: o.model, effort: o.effort, plan: plan.map(s => s.title) }).catch(() => null);
  if (run) await keepReferences(run, dir, o.blocking);

  const session = async (system: string, brief: string, env: Record<string, string>, budget: number, trace?: TraceTarget) => {
    if (o.engine === 'ollama') {
      const r = await runToolAgent({
        system, connect: () => connectBlenderTools(transport, env), prompt: brief,
        model: o.model, vision: o.vision, maxSteps: o.maxSteps ?? 80, numCtx: o.numCtx, client: o.client, signal: o.signal, onEvent: o.onEvent,
      });
      return { text: r.text, calls: r.calls, cost: undefined as number | undefined, usage: undefined as AgentUsage | undefined };
    }
    const cli = agentRunner(o.engine);
    const r = await cli({
      server: { ...BLENDER_SHOT_MCP, env: { ...BLENDER_SHOT_MCP.env, ...env } }, system, prompt: brief,
      model: o.model, effort: o.effort ?? 'medium', budget, signal: o.signal, onEvent: o.onEvent, onProgress: o.onProgress, trace,
    });
    return { text: r.text, calls: r.calls, cost: r.cost, usage: r.usage };
  };

  if (run) o.onEvent?.({ type: 'text', text: `Tracing to ${path.relative(DATA_ROOT, run)}: npm run profile shows where it went.` });
  // A setup starts from templates of the layer files it is missing, filled in from the look: it revises them.
  if (plan[0]?.kind === 'setup') {
    const seeded = await seedSource(src, doc, { showcase: !!target.about });
    if (seeded.length) o.onEvent?.({ type: 'text', text: `Started ${seeded.join(', ')} from templates.` });
  }
  const answers: string[] = [], calls: BlenderShotResult['calls'] = [];
  let cost = 0, priced = false;
  try {
    for (const [k, step] of plan.entries()) {
      if (o.signal?.aborted) throw new Error('Stopped.');
      if (cap - cost < 0.5) throw new Error(`The run reached its budget ($${cap}).`);
      o.onEvent?.({ type: 'text', text: `${step.title} (session ${k + 1} of ${plan.length}).` });
      const files = await readSource(src);
      const base = { doc, direction: step.direction ?? o.direction, files, kit: setup.kit?.info ?? null, references, notes: o.notes, ...(target.about && { about: target.about }) };
      const brief = step.kind === 'setup' ? sourceSetupBrief(base)
        : step.kind === 'restyle' ? sourceRestyleBrief({ ...base, layer: step.layer! })
          : sourceShotBrief({ ...base, indices: step.indices!, ...(target.own && { own: target.own }) });
      // Only the first session of a run that starts over opens an empty scene; the rest open what it saved.
      const env: Record<string, string> = {
        CS_MOTION_REFERENCES: dir, [SHOT_ENV]: JSON.stringify({ ...setup, fresh: !!o.fresh && k === 0 }),
        ...(transport === 'live' && { CS_MOTION_BLENDER_TRANSPORT: 'live' }),
      };
      const name = `s${k + 1}-${step.kind}${step.layer ? `-${step.layer}` : ''}${step.indices ? `-${step.indices.map(i => pad2(i + 1)).join('-')}` : ''}`;
      await markSession(src, { kind: step.kind, title: step.title, ...(step.indices && { indices: step.indices }), started: Date.now() });
      const r = await session(blenderSourceSystem(family, step.kind, reference, skills), brief, env, Math.min(BLENDER_SHOT_BUDGET_USD * Math.max(1, step.indices?.length ?? 1), cap - cost),
        run ? { dir: run, name } : undefined);
      if (r.usage || r.cost !== undefined) o.onEvent?.({ type: 'text', text: `Session ${k + 1} used ${[r.usage && usageLine(r.usage), r.cost !== undefined && `$${r.cost.toFixed(2)}`].filter(Boolean).join(', ')}.` });
      if (!r.calls.length) throw new Error(`${o.model} made no tool calls at all: the Blender tools never reached it.`);
      await clearSession(src);
      answers.push(`${step.title}: ${r.text.trim()}`);
      calls.push(...r.calls);
      if (r.cost !== undefined) { cost += r.cost; priced = true; }
      // A session given several shots can finish one and call it done: the ones it left get one more session.
      if (step.kind === 'shot' && !step.again) {
        const written = await srcShots(src), left = (step.indices ?? []).filter(i => !written.has(i + 1));
        if (left.length) {
          const which = left.map(i => pad2(i + 1)).join(', ');
          o.onEvent?.({ type: 'text', text: `That session left ${which} unbuilt: one more session for ${left.length === 1 ? 'it' : 'them'}.` });
          plan.splice(k + 1, 0, { ...step, indices: left, title: `${left.length === 1 ? 'Shot' : 'Shots'} ${which}, left by the last session`, again: true });
        }
      }
    }
  } catch (e) {
    const done = answers.length;
    throw new Error(`${(e as Error).message}${done ? ` ${done} of ${plan.length} sessions had finished (${answers.map(a => a.slice(0, a.indexOf(':'))).join(', ')}).` : ''}`);
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
  return { text: answers.join('\n\n'), calls, ...(priced && { cost }), transport };
}

/**
 * The whole video built from source: a session that writes the look's layers and the world (when there are none
 * yet, or the run starts over), then one per shot, each reading its own shot, its neighbours and the source it
 * calls instead of all twenty; or one that restyles a layer.
 */
async function runBlenderSourceBuild(o: SequenceOptions, before: { exists: boolean; modified?: number }): Promise<BlenderShotResult> {
  const started = performance.now(), doc = o.doc, board = doc.id, src = sequenceSource(board);
  if (o.restyle && !await builtFromSource(board)) throw new Error('A restyle changes a video built from source: build the video first.');
  // Starting over: the version kept before the run holds the old source.
  if (o.fresh) await rm(src, { recursive: true, force: true });
  const setup: ShotSetup = { ...(await withLook(doc, sequenceSetup(doc, o.fresh))), src };

  const plan: SourceStep[] = [];
  if (o.restyle) {
    plan.push({ kind: 'restyle', layer: o.restyle, title: `Restyle: ${RESTYLE_LAYERS[o.restyle].label.toLowerCase()}` });
  } else {
    if (o.fresh || !await srcHasWorld(src)) plan.push({ kind: 'setup', title: 'The look and the world' });
    const noted = [...new Set((o.notes ?? []).flatMap(n => noteSpan(doc, n).scenes))].sort((a, b) => a - b);
    let indices = o.focus.length ? doc.scenes.flatMap((s, i) => o.focus.includes(s.id) ? [i] : []) : noted.length ? noted : doc.scenes.map((_, i) => i);
    // Carrying on a stopped run: the shots it did not reach, and the one it was most likely in the middle of.
    if (o.continuing) {
      const [written, newest, cut] = await Promise.all([srcShots(src), newestShot(src), cutSession(src)]);
      indices = indices.filter(i => !written.has(i + 1) || i + 1 === newest || cut?.indices?.includes(i));
    }
    for (const i of indices) plan.push({ kind: 'shot', indices: [i], title: `Shot ${pad2(i + 1)} of ${doc.scenes.length}: ${doc.scenes[i].title}` });
  }
  if (!plan.length) throw new Error('There is nothing left to build: every shot this run would work on has its file.');

  const r = await runSourceSessions(o, { src, setup, own: blendOf(doc) }, plan);
  const after = await shotFileInfo({ sequence: board });
  return {
    name: setup.name, written: after.exists && (after.modified ?? 0) > (before.modified ?? 0), text: r.text, summary: r.text.trim(),
    calls: r.calls, seconds: (performance.now() - started) / 1000, cost: r.cost, transport: r.transport,
  };
}
