// Time (MG-08): every clip's intent turned into a window on the sequence's clock. The layout places each clip from its
// start (seconds, a word's place in the layout, or another clip); clips that share a moment move and stretch together,
// and a moment with a word lands on it through the voice sync solver (src/storyboard/sync.ts), the one solver both
// engines use. The windows are derived: the sequence keeps only the intents.
import { solveSync } from '../storyboard/sync.ts';
import type { Clip, Sequence, TimeRef, WordRef } from './types.ts';

export type Window = [number, number];

export interface Timing {
  /** Each clip's window in the layout, by clip id. */
  laid: Map<string, Window>;
  /** Each clip's window where it plays, on the voice (the layout's, for a clip the solve left where it was). */
  solved: Map<string, Window>;
  /** Moments whose word could not be kept, and why. */
  dropped: { moment: string; why: string }[];
}

export const isWord = (r: TimeRef): r is WordRef => 'part' in r;
/** Times are kept to the millisecond, as the kit's sync keys are. */
const ms = (v: number) => Math.round(v * 1000) / 1000;

/** Each clip's window in the layout. A relation to a clip that does not exist, or a cycle, is an error. */
export function layout(seq: Sequence, wordAt?: (ref: WordRef) => number | null): Map<string, Window> {
  const byId = new Map(seq.clips.map(c => [c.id, c]));
  const out = new Map<string, Window>(), open = new Set<string>();
  const place = (clip: Clip): Window => {
    const done = out.get(clip.id);
    if (done) return done;
    if (open.has(clip.id)) throw new Error(`Clip "${clip.id}" is timed from itself, through ${[...open].join(' → ')}.`);
    open.add(clip.id);
    const other = (id: string) => {
      const c = byId.get(id);
      if (!c) throw new Error(`Clip "${clip.id}" is timed from "${id}", which is not a clip of the sequence.`);
      return place(c);
    };
    const r = clip.start;
    // a word without its place in the drawing (a clip written whole by the chat or a copy that left it out) is laid
    // where its word is spoken when the voice is known, else at 0. Never at 0 when it can be helped: the solver keeps a
    // free moment laid at the very start there ("the scene opens on it") and lets go of its word, so a camera move
    // written that way lost its narration (2026-11-09); and a window of NaN would reach the players as null.
    const spoken = (w: WordRef) => { const t = wordAt?.(w); return t == null || !Number.isFinite(t) ? 0 : w.edge === 'end' ? Math.max(0, t - clip.length) : t; };
    const start = isWord(r) ? (Number.isFinite(r.at) ? r.at : spoken(r)) : 'at' in r ? (Number.isFinite(r.at) ? r.at : 0) : 'after' in r ? other(r.after)[1] + (r.gap ?? 0) : other(r.with)[0] + (r.offset ?? 0);
    open.delete(clip.id);
    const w: Window = [ms(start), ms(start + clip.length)];
    out.set(clip.id, w);
    return w;
  };
  for (const c of seq.clips) place(c);
  return out;
}

export interface SolveEnv {
  /** How long the sequence plays, in seconds: its scene's length on the voice. */
  duration: number;
  /** The voice time a moment's edge lands on for a word, the lead already taken off; null when the word is not found. */
  wordAt(ref: WordRef): number | null;
}

/**
 * The layout, with each moment that has a word moved onto it and every moment's length fitted to the room before
 * the next (solveSync, VS-07). Without a voice, every clip plays where the layout puts it. A moment with a clip timed
 * by hand is a fixed point (MG-08): it plays on its word, or at its seconds, at its own length, and the model's
 * moments are fitted round it.
 */
export function solveTiming(seq: Sequence, env?: SolveEnv): Timing {
  const laid = layout(seq, env?.wordAt);
  if (!env) return { laid, solved: new Map(laid), dropped: [] };
  const moments = new Map<string, Clip[]>();
  for (const c of seq.clips) {
    const id = c.moment ?? c.id;
    moments.set(id, [...moments.get(id) ?? [], c]);
  }
  const hand = (clips: Clip[]) => clips.some(c => c.by === 'hand');
  const anchors = [...moments].flatMap(([moment, clips]) => {
    const ref = clips.map(c => c.start).find(isWord);
    const at = ref && env.wordAt(ref);
    if (ref && at != null) return [{ moment, at, edge: ref.edge ?? 'start' as const, weight: hand(clips) ? 1e6 : ref.by === 'hand' ? 3 : 1.5 }];
    // put at seconds by hand: those seconds are where it plays, not a place in the drawing
    const secs = hand(clips) ? clips.map(c => c.start).find((s): s is { at: number } => 'at' in s && !isWord(s)) : undefined;
    return secs ? [{ moment, at: Math.min(...clips.map(c => laid.get(c.id)![0])), edge: 'start' as const, weight: 1e6 }] : [];
  });
  const r = solveSync({
    moments: [...moments].map(([id, clips]) => {
      const events = clips.map(c => ({ key: c.id, from: laid.get(c.id)![0], to: laid.get(c.id)![1] }));
      return { id, from: Math.min(...events.map(e => e.from)), to: Math.max(...events.map(e => e.to)), events, fixed: hand(clips) };
    }),
    anchors, duration: env.duration, drawn: seq.length,
  });
  const solved = new Map([...laid].map(([id, w]) => [id, r.windows.get(id) ?? w] as [string, Window]));
  return { laid, solved, dropped: r.dropped };
}
