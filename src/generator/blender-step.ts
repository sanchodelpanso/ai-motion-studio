// Running one of the Generate page's steps in Blender, from the browser. A build runs in the dev server
// (it survives a reload); the page starts it, follows its events and turns the exported file into a
// version. A Shapes scene is exported to a GLB first, so Blender has something to open.
import type { SceneDoc } from '../engine/index.ts';
import type { AgentEvent } from './agent-events.ts';
import { buildApi, waitForBuild, type BuildDone, type BuildEngine, type BuildJob, type BuildTransport } from './blender.ts';
import { sceneToGlb } from './export-glb.ts';
import type { MeshAsset } from './mesh.ts';
import { meshStepDoc, type Step } from './steps.ts';
import { meshApi, type MeshFile } from './trellis.ts';

/** One line of the build log: a tool call and how it went. A bare "text" event is the model thinking aloud. */
export interface LogLine { id: number; name: string; detail: string; state: 'running' | 'ok' | 'failed'; images: number }

/** Fold an agent event into the log. */
export function logEvent(lines: LogLine[], e: AgentEvent): LogLine[] {
  if (e.type === 'tool') {
    const a = e.arguments;
    const detail = typeof a.label === 'string' ? a.label
      : typeof a.src === 'string' ? a.src
      : typeof a.code === 'string' ? `${String(a.code).trim().split('\n')[0].slice(0, 60)}…`
      : Array.isArray(a.angles) ? `${(a.angles as number[]).join('°, ')}°${a.frame !== undefined ? ` · frame ${a.frame}` : ''}`
      : '';
    return [...lines, { id: lines.length, name: e.name, detail, state: 'running', images: 0 }];
  }
  if (e.type === 'result') {
    const i = lines.findLastIndex(l => l.name === e.name && l.state === 'running');
    if (i < 0) return lines;
    const next = [...lines];
    next[i] = { ...next[i], state: e.ok ? 'ok' : 'failed', images: e.images, detail: e.ok ? next[i].detail : e.summary.slice(0, 90) };
    return next;
  }
  return lines;
}

export interface BlenderSettings {
  engine: BuildEngine;
  model: string;
  transport: BuildTransport;
  effort?: string;
  vision?: boolean;
  numCtx?: number;
}

/** What a page needs to pick a build back up after a reload. */
export interface PendingStep {
  jobId: string;
  step: Step;
  prompt: string;
  /** The version the step started from; absent for a scene step. */
  from?: string;
  base?: string;
}

export interface BlenderStepResult { asset: MeshAsset; doc: SceneDoc; mesh: MeshFile; done: BuildDone; notes: string[] }

/** The library file a step starts from: the scene's model, or the Shapes scene exported for the purpose. */
export async function baseFor(current: { doc: SceneDoc; asset?: MeshAsset }): Promise<string> {
  if (current.asset) return current.asset.src;
  const glb = await sceneToGlb(current.doc);
  const name = `${current.doc.title || 'scene'} from shapes.glb`;
  const file = await meshApi.import(new File([glb], name, { type: 'model/gltf-binary' }));
  return file.src;
}

export async function startBlenderStep(o: { step: Step; prompt: string; base?: string; images?: string[]; settings: BlenderSettings }): Promise<BuildJob> {
  const s = o.settings;
  return buildApi.start({
    prompt: o.prompt, mode: o.step, ...(o.base && { base: o.base }), ...(o.images?.length && { images: o.images }),
    engine: s.engine, transport: s.transport, model: s.model,
    ...(s.effort && { effort: s.effort }), ...(s.vision !== undefined && { vision: s.vision }), ...(s.numCtx && { numCtx: s.numCtx }),
  });
}

/** Follow a started build to its end and turn what it exported into the step's scene. */
export async function finishBlenderStep(o: {
  jobId: string; step: Step; previous?: { doc: SceneDoc; asset?: MeshAsset } | null;
  signal?: AbortSignal; onEvent?(e: AgentEvent): void;
}): Promise<BlenderStepResult> {
  const done = await waitForBuild(o.jobId, { signal: o.signal, onEvent: o.onEvent });
  if (done.error) throw new Error(done.error);
  if (!done.mesh) throw new Error('Blender finished without exporting a model. The log shows how far it got.');
  const previousFile = o.previous?.asset ? (await meshApi.list().catch(() => [] as MeshFile[])).find(m => m.src === o.previous!.asset!.src) : undefined;
  const made = meshStepDoc({ mesh: done.mesh, step: o.step, previous: o.previous, previousFile });
  return { ...made, mesh: done.mesh, done };
}
