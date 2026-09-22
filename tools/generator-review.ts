import { compile, type SceneDoc } from '../src/engine/index.ts';
import type { DraftReview } from '../src/generator/pipeline.ts';
import { describeMoments } from './authoring.ts';
import { renderStoryboard } from './render-service.ts';

/** Evenly spaced key moments, including the opening and the end pose. */
function reviewTimes(doc: SceneDoc, count = 6) {
  const end = Math.max(0.1, compile(doc).contentEnd);
  return Array.from({ length: count }, (_, i) => end * i / Math.max(1, count - 1));
}

function inventory(doc: SceneDoc) {
  const counts = new Map<string, number>();
  for (const object of doc.objects) counts.set(object.type, (counts.get(object.type) ?? 0) + 1);
  return [...counts].map(([type, count]) => `${count} ${type}`).join(', ');
}

/** Shared by the web endpoint and Node CLI, so every provider gets the same review evidence. */
export async function inspectGeneratedScene(doc: SceneDoc, vision: boolean): Promise<DraftReview> {
  const compiled = compile(doc);
  let times = reviewTimes(doc);
  let image: string | undefined;
  if (vision) {
    const board = await renderStoryboard(doc, { times, columns: 3, cellWidth: 420 });
    times = board.times;
    image = board.data;
  }
  const text = [
    vision
      ? 'The attached storyboard is a contact sheet ordered left-to-right, top-to-bottom. Inspect every frame, especially the silhouette, contact points, proportions, framing, and end pose.'
      : 'No image is available to this model. Use the object geometry and the timed moment report below to perform the same structural and animation review.',
    `Scene inventory: ${inventory(doc)}. ${doc.timeline.length} timeline steps; ${compiled.contentEnd.toFixed(2)} seconds of authored motion.`,
    'Storyboard moments:',
    describeMoments(compiled, times),
  ].join('\n');
  return { text, ...(image ? { images: [image] } : {}) };
}
