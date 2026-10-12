// How the voice is cut (docs/editor-implementation-plan.md, ED-04, ED-07): a clip after its trims and pause edits,
// as pieces of its file laid end to end, and the silences of the layout between clips. The layout, the player, the
// voice track and the timeline all cut a clip with the one function here, so they never disagree about where its
// words are.
import type { Silence } from './analysis.ts';
import { durationOf, isPause, type ClipEdit, type StoryboardDoc } from '../storyboard/types.ts';

/** Part of a clip's file, [srcIn, srcOut), played `at` seconds after the clip starts. */
export interface ClipPiece { srcIn: number; srcOut: number; at: number }
/**
 * A pause inside a clip as it plays: `at` seconds after the clip starts, `length` long; `natural` as it was spoken.
 * `edited` when set by hand; `fitted` when the scene's length set it (src/editor/condense.ts).
 */
export interface ClipGap { anchor: string; kind: 'word' | 'phrase'; at: number; length: number; natural: number; edited: boolean; fitted?: boolean }
export interface ClipCut {
  pieces: ClipPiece[];
  gaps: ClipGap[];
  /** Seconds the clip plays for. */
  length: number;
  /** Pause edits whose pause is not in this audio (it was spoken again differently). */
  unmatched: string[];
}

/**
 * The silence a hand edit was made against, found again in this audio: by its anchor, or else by its class and its
 * number in that class, which survive a sentence spoken again at another pace (ED-12).
 */
export function findSilence(silences: Silence[], anchor: string): Silence | undefined {
  const exact = silences.find(s => s.anchor === anchor);
  if (exact) return exact;
  const order = anchor.split('@')[0];
  return silences.find(s => s.anchor.split('@')[0] === order);
}

/** Where a clip id splits into its scene and its sentence (scene ids may hold underscores; sentence ids do not). */
export const clipParts = (clip: string) => { const k = clip.lastIndexOf('__'); return k < 0 ? { scene: '', part: clip } : { scene: clip.slice(0, k), part: clip.slice(k + 2) }; };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** To the microsecond: far below a sample, and no float dust in what is saved or compared. */
const us = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * A clip as it plays after its trims and pause edits. A pause made shorter loses its middle; one made longer gets
 * silence added in its middle, so the speech either side of it is never touched. Without the clip's silences (not
 * analysed yet) only the trims apply.
 */
export function cutClip(seconds: number, edit?: ClipEdit, silences: Silence[] = []): ClipCut {
  const from = clamp(edit?.trimIn ?? 0, 0, seconds), to = Math.max(from, seconds - Math.max(0, edit?.trimOut ?? 0));
  const inner = silences.filter((s): s is Silence & { kind: 'word' | 'phrase' } => s.kind !== 'edge' && s.start >= from && s.end <= to).sort((a, b) => a.start - b.start);
  const kept = new Map<Silence, number>(), unmatched: string[] = [];
  for (const [anchor, gap] of Object.entries(edit?.gaps ?? {})) {
    const s = findSilence(inner, anchor);
    if (s && !kept.has(s)) kept.set(s, Math.max(0, gap.keep)); else unmatched.push(anchor);
  }
  const pieces: ClipPiece[] = [], gaps: ClipGap[] = [];
  let src = from, at = 0;
  for (const s of inner) {
    const natural = us(s.end - s.start), keep = kept.get(s), where = us(at + (s.start - src));
    if (keep === undefined || Math.abs(keep - natural) < 1e-6) { gaps.push({ anchor: s.anchor, kind: s.kind, at: where, length: natural, natural, edited: keep !== undefined }); continue; }
    gaps.push({ anchor: s.anchor, kind: s.kind, at: where, length: keep, natural, edited: true });
    // Shorter: out at keep/2 into the pause, back in keep/2 before its end. Longer: the extra silence in its middle.
    const out = us(keep < natural ? s.start + keep / 2 : (s.start + s.end) / 2), back = us(keep < natural ? s.end - keep / 2 : out);
    pieces.push({ srcIn: src, srcOut: out, at });
    at = us(at + out - src + Math.max(0, keep - natural));
    src = back;
  }
  pieces.push({ srcIn: src, srcOut: to, at });
  at = us(at + to - src);
  return { pieces: pieces.filter(p => p.srcOut - p.srcIn > 1e-6), gaps, length: at, unmatched };
}

/** A silence of the layout, between or around a scene's sentences, by the key a hand edit is kept under (SceneEdit.gaps). */
export interface LayoutSilence { scene: string; key: string; kind: 'lead' | 'breath' | 'pause' | 'tail'; start: number; end: number; edited: boolean }

/** The breath, pause and tail lengths a scene is laid out with, before any edit (applyMeasuredVoice). */
export const BREATH = 0.18, TAIL = 0.35, LEAD = 0;

/**
 * The silences of the layout, on the timeline: before a scene's first sentence, between its sentences (a breath, or
 * a written pause), and after its last. Read from the measured layout of each scene, so only voiced scenes have them.
 */
export function layoutSilences(doc: StoryboardDoc): LayoutSilence[] {
  const out: LayoutSilence[] = [];
  for (const scene of doc.scenes) {
    const timing = scene.voiceTiming;
    if (!timing || timing.signature !== JSON.stringify(scene.narration) || Math.abs(timing.duration - durationOf(scene)) > 0.002) continue;
    const edited = doc.edit?.scenes?.[scene.id]?.gaps ?? {}, at = (t: number) => Math.round((scene.start + t) * 1000) / 1000;
    const add = (key: string, kind: LayoutSilence['kind'], start: number, end: number) => { if (end - start > 1e-4 || key in edited) out.push({ scene: scene.id, key, kind, start: at(start), end: at(end), edited: key in edited }); };
    const parts = timing.parts;
    if (!parts.length) continue;
    add('lead', 'lead', 0, parts[0].start);
    parts.forEach((p, i) => {
      const item = scene.narration.find(n => n.id === p.id), next = parts[i + 1];
      if (item && isPause(item)) add(p.id, 'pause', p.start, p.end);
      else if (next && !isPause(scene.narration.find(n => n.id === next.id)!)) add(`breath:${p.id}`, 'breath', p.end, next.start);
    });
    const last = parts.at(-1)!, lastItem = scene.narration.find(n => n.id === last.id);
    if (lastItem && !isPause(lastItem)) add('tail', 'tail', last.end, timing.duration);
  }
  return out;
}
