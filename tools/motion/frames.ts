// A take's frames drawn on the render page in the video's look, as the players draw them: a 2D sequence by its
// components on the canvas, a 3D one by Three.js in its 3D look; the board's pictures loaded and its clips solved on
// the voice. What the chat's look_at, a 3D still and a writing agent's look at its own scene all draw with.
import { readyAssets } from '../../src/storyboard/assets.ts';
import { transitionOf } from '../../src/storyboard/animatic.ts';
import { frameOf, frameSize, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { componentsSource } from '../../src/mg/flat.ts';
import { KIT_DEFS } from '../../src/mg/kit.ts';
import { solveTiming } from '../../src/mg/time.ts';
import type { FramesInput } from '../../src/mg/render-page.ts';
import type { Frames3DInput } from '../../src/mg/render3d-page.ts';
import type { ComponentDef, LookPatch, MotionDoc, Sequence } from '../../src/mg/types.ts';
import type { Timing } from '../../src/mg/time.ts';
import { codesFor, lookCodeOf, overlayOf, scene3dLook, spanOf, takeVoice } from './store.ts';
import { mgPageAlive, readyMgPage } from './page.ts';

/** A picture `long` px along the frame's longer side: its size, and the frame it is drawn in. */
const sized = (frame: [number, number], long: number) => { const [width, height] = frameSize(frame, long); return { width, height, frame }; };

export interface DrawnFrame { t: number; jpeg: string; error?: string; nodes?: { id: string; type: string; rect: [number, number, number, number] }[] }

/**
 * The sequence's frames at `times` (seconds into the scene), `width` px along the longer side of the board's frame
 * (16:9 unless the board is vertical), as JPEG data URLs. A sequence not
 * in the board's motion graph (a still, a take being written) draws with the board's code for the types it shares.
 */
export async function drawSequenceFrames(doc: StoryboardDoc, motion: MotionDoc, seq: Sequence, defs: Record<string, ComponentDef>, times: number[], { width = 960, timing, look: extra, rects, codes: own, overlay: ownOverlay }: { width?: number; timing?: Timing; look?: LookPatch | null; rects?: boolean; codes?: { type: string; code: string }[]; overlay?: string | null } = {}): Promise<DrawnFrame[]> {
  if (!times.length) return [];
  const scene = doc.scenes.find(s => s.id === seq.scene), { duration: d, wordAt } = takeVoice(doc, seq);
  const solved = timing ?? solveTiming(seq, { duration: d, wordAt });
  const board = { ...motion, sequences: { ...motion.sequences, __frames: seq } };
  // code of its own (a still's copies of parts and one-offs) in place of the board's of the same type
  const mine = new Map((own ?? []).map(k => [k.type, k.code]));
  const codes = [...(await codesFor(doc.id, board, '__frames')).filter(k => !mine.has(k.type)), ...[...mine].map(([type, code]) => ({ type, code }))];
  const page = await readyMgPage();
  try {
    if (seq.dim === '3d') {
      // (a span draws in the turn of the look of the scene its first time is in)
      const inScene = seq.span ? spanOf(doc, seq).filter(x => x.at <= times[0] + 1e-6).at(-1)?.scene.id : undefined;
      const look = await scene3dLook(doc, motion, seq, extra, inScene);
      if (ownOverlay?.trim()) look.overlay = overlayOf(doc, seq, ownOverlay);
      const input: Frames3DInput = {
        style: look.style, labels: look.labels, codes: codes.filter(k => !(k.type in KIT_DEFS)), seq, defs, times, ...sized(frameOf(doc), width),
        assets: readyAssets(doc), laid: [...solved.laid], solved: [...solved.solved], ...(look.overlay && { overlay: look.overlay }), ...(rects && { rects: true }),
      };
      const got = await page.evaluate(i => window.__mg3d!.frames(JSON.parse(i) as Frames3DInput), JSON.stringify(input));
      return got.map(f => ({ t: f.t, jpeg: f.jpeg, ...(f.error && { error: f.error }), ...(f.nodes && { nodes: f.nodes }) }));
    }
    const look = await lookCodeOf(doc, motion);
    const input: FramesInput = {
      components: componentsSource(look.style, codes, look.shared, seq.transition ?? (scene ? transitionOf(scene) : 'cut')),
      seq, defs, laid: [...solved.laid], solved: [...solved.solved], d, times, assets: readyAssets(doc), width,
    };
    return await page.evaluate(i => window.__mg!.frames(JSON.parse(i) as FramesInput), JSON.stringify(input));
  } catch (e) {
    if (!await mgPageAlive(page)) throw new Error(`The render page stopped while drawing ${seq.scene}: ${(e as Error).message.split('\n')[0]}`);
    throw e;
  }
}

/** The moments worth looking at in a take: just after each of its moments settles (at most `most`), else three through it. */
export function settledMoments(doc: StoryboardDoc, seq: Sequence, most = 6): number[] {
  const { duration: d, wordAt } = takeVoice(doc, seq);
  const timing = solveTiming(seq, { duration: d, wordAt }), moments = new Map<string, number>();
  for (const c of seq.clips) { const w = timing.solved.get(c.id); if (w) moments.set(c.moment ?? c.id, Math.max(moments.get(c.moment ?? c.id) ?? 0, w[1])); }
  const all = [...new Set([...moments.values()].map(t => Math.round(Math.min(d - .05, t + .15) * 10) / 10))].sort((a, b) => a - b);
  if (!all.length) return [d * .2, d * .6, d * .95].map(t => Math.round(t * 10) / 10);
  return all.length <= most ? all : Array.from({ length: most }, (_, k) => all[Math.round(k * (all.length - 1) / (most - 1))]);
}
