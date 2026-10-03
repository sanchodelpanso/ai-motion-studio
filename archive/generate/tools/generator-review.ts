import { compile, type SceneDoc } from '../src/engine/index.ts';
import { firstVisibleTime } from '../src/generator/frame.ts';
import { geometryTable, viewsSvg } from '../src/generator/inspect.ts';
import type { DraftReview } from '../src/generator/pipeline.ts';
import { describeMoments } from './authoring.ts';
import { renderStoryboard, renderSvg } from './render-service.ts';

/**
 * Steps that run alongside the reveal rather than delaying it. A caption is a marker that overlaps whatever
 * follows, and a wait is a hold, so neither says anything about when the stage is full - counting them once
 * pushed a caption-led scene's whole storyboard into its second half.
 */
const ALONGSIDE = new Set(['caption', 'label', 'set', 'wait']);

/**
 * Evenly spaced key moments, from the end of the opening reveal to the end pose. Sampling t = 0 spent a
 * frame - a sixth of the evidence a review turn gets - on the blank stage before the first "appear" ran.
 */
function reviewTimes(doc: SceneDoc, count = 6) {
  // A still scene (the generator's first step) looks the same at every moment: one frame says it all.
  if (!doc.timeline.length) return [0];
  const compiled = compile(doc);
  const end = Math.max(0.1, compiled.contentEnd);
  let opening = 0;
  for (const step of [...compiled.steps].sort((a, b) => a.index - b.index)) {
    if (ALONGSIDE.has(step.verb)) continue;
    if (step.verb !== 'appear') break;
    opening = Math.max(opening, step.end);
  }
  // Whichever is later: the settled pose after the reveal, or the moment anything is on screen at all.
  // A scene that is nothing but reveals still needs frames of its own, so never give the opening half the sheet.
  const from = Math.min(Math.max(opening, firstVisibleTime(doc)), end / 2);
  return Array.from({ length: count }, (_, i) => +(from + (end - from) * i / Math.max(1, count - 1)).toFixed(2));
}

function inventory(doc: SceneDoc) {
  const counts = new Map<string, number>();
  for (const object of doc.objects) counts.set(object.type, (counts.get(object.type) ?? 0) + 1);
  return [...counts].map(([type, count]) => `${count} ${type}`).join(', ');
}

export interface InspectOptions {
  /** Render and attach a storyboard. Off for a model that cannot see images. */
  vision: boolean;
  /**
   * Attach the four-view orthographic drawing. A model that can see gets it rasterized - occluded line art,
   * about a fifth the tokens of the markup and far easier to read. One that cannot gets the markup, which
   * is the only account of shape available to it.
   */
  views?: boolean;
  /** Side of the rasterized drawing, in pixels. */
  drawingSize?: number;
  /** Width of one storyboard cell. Small cells cannot resolve contact points. */
  cellWidth?: number;
}

/**
 * Shared by the web endpoint and Node CLI, so every provider gets the same review evidence, in three
 * complementary channels: a storyboard for material, shading and framing; a geometry table for the exact
 * placement a contact sheet cannot resolve; and optionally an orthographic drawing for silhouettes.
 */
export async function inspectGeneratedScene(doc: SceneDoc, options: boolean | InspectOptions): Promise<DraftReview> {
  const o: InspectOptions = typeof options === 'boolean' ? { vision: options } : options;
  const compiled = compile(doc);
  const images: string[] = [];
  let times = reviewTimes(doc);
  let exposure = '';
  if (o.vision) {
    const board = await renderStoryboard(doc, { times, columns: 3, cellWidth: o.cellWidth ?? 720 });
    times = board.times;
    images.push(board.data);
    // Measured from the frames themselves, because a model judging its own lighting from a picture cannot
    // tell a scene that is meant to be dim from one that is under-lit.
    if (board.exposure) {
      const { mean, dark, bright } = board.exposure;
      const verdict = mean < 0.12 ? ' The scene is very dark: raise stage.ambient or add a light.'
        : mean > 0.8 ? ' The scene is washed out: lower stage.exposure or stage.ambient.'
        : bright > 0.08 ? ' Bright areas are clipping to white: turn down the nearest light or stage.exposure.'
        : '';
      exposure = `Exposure across those frames: mean brightness ${mean.toFixed(2)}, ${(dark * 100).toFixed(0)}% pure black, ${(bright * 100).toFixed(0)}% pure white (the stage background counts too).${verdict}`;
    }
  }
  // The table and drawing describe one moment; use the settled pose the storyboard opens on.
  const at = times[0] ?? 0;
  let markup = '';
  if (o.views) {
    const size = o.drawingSize ?? 920;
    if (o.vision) {
      const sheet = viewsSvg(doc, at, { filled: true, panel: size / 2 });
      if (sheet) images.push((await renderSvg(sheet, size)).data);
    } else {
      markup = viewsSvg(doc, at);
    }
  }
  const text = [
    o.vision
      ? `The attached storyboard is a contact sheet ordered left-to-right, top-to-bottom. Inspect every frame for silhouette, proportions, colour and framing${images.length > 1 ? ', then the orthographic sheet (elevations and plan, drawn to one scale with no perspective) for proportions and fit' : ''}, and use the measurements below to settle anything the images leave in doubt.`
      : 'No image is available to this model, so judge the model from the measurements and the drawing below: together they state exactly where every part is and what shape it is.',
    `Scene inventory: ${inventory(doc)}. ${doc.timeline.length ? `${doc.timeline.length} timeline steps; ${compiled.contentEnd.toFixed(2)} seconds of authored motion.` : 'No timeline: this is a still scene, animated in a later step, so judge the model at rest.'}`,
    ...(exposure ? [exposure] : []),
    '',
    `GEOMETRY AT ${at.toFixed(2)}s`,
    geometryTable(doc, at),
    ...(markup ? ['', `ORTHOGRAPHIC VIEWS AT ${at.toFixed(2)}s (polygon coordinates are world units)`, markup] : []),
    '',
    'STORYBOARD MOMENTS',
    describeMoments(compiled, times),
  ].join('\n');
  return { text, ...(images.length ? { images } : {}) };
}
