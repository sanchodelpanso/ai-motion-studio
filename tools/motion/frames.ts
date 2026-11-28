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
import type { Frames3DInput, FrameOwn } from '../../src/mg/render3d-page.ts';
import type { CoveredWord } from '../../src/mg/crossings.ts';
import type { AnnotateInput } from '../../src/mg/annotate.ts';
import type { FocusReport } from '../../src/mg/focus.ts';
import type { OverlapReport } from '../../src/mg/overlap.ts';
import type { ComponentDef, LookPatch, MotionDoc, Sequence } from '../../src/mg/types.ts';
import type { Timing } from '../../src/mg/time.ts';
import { codesFor, lookCodeOf, overlayOf, scene3dLook, spanOf, takeVoice } from './store.ts';
import { mgPageAlive, readyMgPage } from './page.ts';

/** A picture `long` px along the frame's longer side: its size, and the frame it is drawn in. */
const sized = (frame: [number, number], long: number) => { const [width, height] = frameSize(frame, long); return { width, height, frame }; };

export interface DrawnFrame { t: number; jpeg: string; error?: string; nodes?: { id: string; type: string; rect: [number, number, number, number]; off?: true }[]; plan?: { jpeg: string; text: string }; crossings?: string[]; words?: { s: string; box: [number, number, number, number]; by: string }[]; covered?: CoveredWord[]; sig?: number[]; own?: FrameOwn; focus?: FocusReport; overlap?: OverlapReport }
/** What the composition measures ask the page for besides the picture (Frames3DInput.own). */
export type OwnAsk = Exclude<Frames3DInput['own'], undefined>;

/**
 * The sequence's frames at `times` (seconds into the scene), `width` px along the longer side of the board's frame
 * (16:9 unless the board is vertical), as JPEG data URLs. A sequence not
 * in the board's motion graph (a still, a take being written) draws with the board's code for the types it shares.
 * `view`: each frame in one of the player's checking views instead of as it plays ("focus": src/mg/focus-view.ts,
 * "overlap": src/mg/overlap-view.ts), with what it marks measured.
 */
export async function drawSequenceFrames(doc: StoryboardDoc, motion: MotionDoc, seq: Sequence, defs: Record<string, ComponentDef>, times: number[], { width = 960, timing, look: extra, rects, plan, codes: own, overlay: ownOverlay, crossings, words, sig, crop, owners, view }: { view?: 'focus' | 'overlap'; width?: number; timing?: Timing; look?: LookPatch | null; rects?: boolean; plan?: boolean; crossings?: boolean; words?: boolean; sig?: boolean; crop?: [number, number, number, number]; codes?: { type: string; code: string }[]; overlay?: string | null; owners?: OwnAsk } = {}): Promise<DrawnFrame[]> {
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
        assets: readyAssets(doc), laid: [...solved.laid], solved: [...solved.solved], ...(look.overlay && { overlay: look.overlay }), ...(rects && { rects: true }), ...(plan && { plan: true }), ...(crossings && { crossings: true }), ...(words && { words: true }), ...(sig && { sig: true }), ...(crop && { crop }), ...(owners && { own: owners }), ...(view && { view }),
      };
      const got = await page.evaluate(i => window.__mg3d!.frames(JSON.parse(i) as Frames3DInput), JSON.stringify(input));
      return got.map(f => ({ t: f.t, jpeg: f.jpeg, ...(f.error && { error: f.error }), ...(f.nodes && { nodes: f.nodes }), ...(f.plan && { plan: f.plan }), ...(f.crossings && { crossings: f.crossings }), ...(f.words && { words: f.words }), ...(f.covered && { covered: f.covered }), ...(f.sig && { sig: f.sig }), ...(f.own && { own: f.own }), ...(f.focus && { focus: f.focus }), ...(f.overlap && { overlap: f.overlap }) }));
    }
    const look = await lookCodeOf(doc, motion);
    const input: FramesInput = {
      components: componentsSource(look.style, codes, look.shared, seq.transition ?? (scene ? transitionOf(scene) : 'cut')),
      seq, defs, laid: [...solved.laid], solved: [...solved.solved], d, times, assets: readyAssets(doc), width, ...(view && { view }),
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

/**
 * The moments halfway through what a viewer sees change: each entrance and exit, each fade or grow in and out (at.a,
 * at.sc keys). Settled moments never show them, and that is where a fading label tears or a part passes through another
 * (2026-11-15: a reviewer passed a strip whose text broke up as it faded out). At most `most`, spread through the take.
 */
export function changingMoments(doc: StoryboardDoc, seq: Sequence, most = 12): number[] {
  const { duration: d, wordAt } = takeVoice(doc, seq);
  const timing = solveTiming(seq, { duration: d, wordAt }), out: number[] = [];
  for (const c of seq.clips) {
    const w = timing.solved.get(c.id);
    if (!w || w[1] - w[0] < .05) continue;
    if (c.verb === 'enter' || c.verb === 'exit') out.push((w[0] + w[1]) / 2);
    else if (c.verb === 'keys' && (c.channel === 'at.a' || c.channel === 'at.sc') && c.keys) {
      for (let i = 1; i < c.keys.length; i++) {
        const [f0, v0] = c.keys[i - 1], [f1, v1] = c.keys[i];
        if (typeof v0 === 'number' && typeof v1 === 'number' && Math.abs(v1 - v0) > .1) out.push(w[0] + (w[1] - w[0]) * (f0 + f1) / 2);
      }
    }
  }
  const all = [...new Set(out.filter(t => t > 0 && t < d).map(t => Math.round(t * 10) / 10))].sort((a, b) => a - b)
    .filter((t, i, a) => !i || t - a[i - 1] >= .4);
  return all.length <= most ? all : Array.from({ length: most }, (_, k) => all[Math.round(k * (all.length - 1) / (most - 1))]);
}

/** A frame with the composition measures drawn on it (src/mg/annotate.ts), in the render page: a JPEG data URL. */
export async function annotateFrame(input: AnnotateInput): Promise<string> {
  const page = await readyMgPage();
  return page.evaluate(i => window.__mg3d!.annotate(JSON.parse(i) as AnnotateInput), JSON.stringify(input));
}
