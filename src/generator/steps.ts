// The Generate page's three steps (scene, edit, animate) and the two connectors that can run each one:
// Shapes, where a language model writes the scene JSON, and Blender, where it builds a GLB through MCP.
// Everything here is pure, so the page and the tests share it: which step turns what into what, and how a
// Blender result becomes a scene the preview can play and the next step can pick up.
import { round, type SceneDoc, type SceneObject } from '../engine/index.ts';
import { frameScene } from './frame.ts';
import { lightingOf, withoutLighting } from './lights.ts';
import { meshAsset, meshRig, type MeshAsset } from './mesh.ts';
import type { MeshFile } from './trellis.ts';

export type Step = 'scene' | 'edit' | 'animate';
export type Connector = 'shapes' | 'blender';
export const CONNECTORS: Connector[] = ['shapes', 'blender'];

type TimelineStep = SceneDoc['timeline'][number];

/** Where a version stands: made of parts the Shapes connector wrote, or a model file from Blender or TRELLIS. */
export const isMeshDoc = (doc: SceneDoc) => doc.objects.some(o => o.type === 'model');

/** A timeline that does something, ignoring the camera steps framing adds and the lights the lighting step animates. */
export const isAnimated = (doc: SceneDoc) => withoutLighting(doc).timeline.some(s => s.do !== 'camera' && s.target !== 'camera');

/**
 * What running `step` with `connector` does to the current version, in a sentence for the page. Empty
 * when there is nothing surprising about it.
 */
export function stepNote(step: Step, connector: Connector, current: { doc: SceneDoc; asset?: MeshAsset } | null): string {
  if (!current || step === 'scene') {
    return connector === 'shapes'
      ? 'Builds the scene from parts you can change one by one.'
      : 'Models it in Blender and exports one model file. Slower, and better at organic and detailed forms.';
  }
  const mesh = !!current.asset || isMeshDoc(current.doc);
  const animated = isAnimated(current.doc);
  if (connector === 'blender' && !mesh) {
    return step === 'edit'
      ? `Sends a copy of this scene to Blender, where its groups become empties. From then on it is one model file${animated ? ', and its timeline is not carried over: animate it again after' : ''}.`
      : 'Sends a copy of this scene to Blender, where its groups become empties, and animates them there as clips the scene plays.';
  }
  if (connector === 'blender') {
    return step === 'edit'
      ? `Opens the model in Blender and changes it there${animated ? '. The animation is kept' : ''}.`
      : 'Opens the model in Blender and animates its parts there as clips (keyframes or bones). The scene then plays them.';
  }
  if (step === 'edit') {
    return mesh
      ? 'The model file stays as it is: Shapes can add, move and recolor parts around it, and move the groups it sits in.'
      : `Changes the parts${animated ? ' and keeps the animation; steps for removed parts are dropped' : ''}.`;
  }
  return mesh
    ? `Writes the scene's timeline: travel, turn, hop and squash the model${current.asset?.clips?.length ? ', and play its clips' : ''}.`
    : animated ? 'Rewrites the timeline. The parts stay as they are.' : 'Writes a timeline for the parts. They stay as they are.';
}

/**
 * The scene asset for a file a Blender step exported, at its real size. When it replaces a model the scene
 * already had, it keeps that model's id (so the timeline still points at it) and its scale relative to the
 * file it came from (so a change does not resize it).
 */
export function assetFromMesh(file: MeshFile, previous?: MeshAsset, previousFile?: MeshFile): MeshAsset {
  const native = Math.max(...file.size);
  let longest = native;
  if (previous && previousFile && Math.max(...previousFile.size) > 0) longest = native * Math.max(...previous.size) / Math.max(...previousFile.size);
  const asset = meshAsset(file, Math.min(40, Math.max(0.2, longest || 2)), previous?.yaw ?? 0);
  return previous ? { ...asset, id: previous.id } : asset;
}

/** Play every clip once after the other, each looped long enough to read. */
export function clipTimeline(asset: MeshAsset, startTogetherWithPrevious = false): TimelineStep[] {
  const clips = asset.clips ?? [];
  const each = clips.length === 1 ? 8 : 3;
  return clips.map((c, i) => {
    const duration = Math.max(0.2, round(c.duration, 3));
    return {
      do: 'play', target: asset.id, clip: c.name, duration, repeat: Math.max(1, Math.ceil(each / duration)),
      ...(i === 0 && startTogetherWithPrevious && { at: 0 }),
    } as TimelineStep;
  });
}

/**
 * The timeline of a model scene after its file changed. Steps that play a clip the new file no longer has
 * are dropped; if that leaves none of the old clips playing while the file has clips, they are played anew.
 */
export function carryTimeline(timeline: TimelineStep[], asset: MeshAsset): { timeline: TimelineStep[]; notes: string[] } {
  const names = new Set((asset.clips ?? []).map(c => c.name));
  const plays = timeline.filter(s => s.do === 'play');
  const kept = timeline.filter(s => s.do !== 'play' || names.has(String(s.clip)));
  const lost = plays.length - kept.filter(s => s.do === 'play').length;
  const notes: string[] = [];
  if (!lost) return { timeline: kept, notes };
  notes.push(`${lost} step(s) played a clip the changed model no longer has.`);
  if (!kept.some(s => s.do === 'play') && names.size) {
    notes.push('Its clips are played in order instead.');
    return { timeline: [...kept, ...clipTimeline(asset, kept.length > 0)], notes };
  }
  return { timeline: kept, notes };
}

/** Swap the model object's file for the new one, keeping where the scene put it. */
function replaceModel(objects: SceneObject[], asset: MeshAsset): SceneObject[] {
  return objects.map(o => o.type === 'model' && o.id === asset.id ? { ...o, src: asset.src, size: asset.size } : o);
}

/**
 * A finished Blender step as a version's scene. A scene step, or the first Blender step after Shapes, puts
 * the model on the standard rig; a later step keeps the scene around the model (its rig, props added with
 * Shapes, and as much of the timeline as still applies).
 */
export function meshStepDoc(o: {
  mesh: MeshFile; step: Step;
  previous?: { doc: SceneDoc; asset?: MeshAsset } | null;
  /** The library entry the previous model came from, to keep its scale. */
  previousFile?: MeshFile;
}): { asset: MeshAsset; doc: SceneDoc; notes: string[] } {
  const previous = o.step === 'scene' ? null : o.previous ?? null;
  const asset = assetFromMesh(o.mesh, previous?.asset, o.previousFile);
  const notes: string[] = [];
  const kept = !!previous?.asset && previous.doc.objects.some(x => x.type === 'model' && x.id === asset.id);
  const objects = kept ? replaceModel(previous!.doc.objects, asset) : meshRig(asset);
  let timeline: TimelineStep[] = [];
  if (o.step === 'edit' && previous) {
    if (kept) {
      const carried = carryTimeline(previous.doc.timeline.filter(s => s.do !== 'camera' && s.target !== 'camera'), asset);
      timeline = carried.timeline;
      notes.push(...carried.notes);
    } else if (isAnimated(previous.doc)) {
      notes.push('The scene is one model now, so its timeline was not carried over. Animate it again.');
    }
  }
  if (o.step === 'animate') {
    if (!asset.clips?.length) throw new Error('Blender finished without adding any animation: the exported model has no clips. Try describing the motion more concretely, or animate it with Shapes.');
    const rest = kept ? previous!.doc.timeline.filter(s => s.do !== 'play' && s.do !== 'camera' && s.target !== 'camera') : [];
    timeline = [...rest, ...clipTimeline(asset, rest.length > 0)];
  }
  // The lights stay with the scene around a kept model; a scene that has just become one model file loses the
  // groups its lights sat in, so only its stage lighting comes along.
  const stage = previous?.doc.stage && structuredClone(previous.doc.stage);
  if (previous && !kept && lightingOf(previous.doc).objects.length) notes.push('The scene is one model now, so its lights were not carried over. Light it again.');
  const title = previous?.doc.title ?? o.mesh.label.replace(/^./, c => c.toUpperCase());
  return { asset, doc: frameScene({ version: 1, title, ...(stage && { stage }), objects, timeline }), notes };
}
