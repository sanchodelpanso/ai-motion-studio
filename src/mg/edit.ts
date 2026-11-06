// Retiming by hand (docs/motion-graph-plan.md, MG-12): a drag on the timeline turned into ops. A clip moves with its
// moment, as one bar; dropped on a word it lands on that word, dropped between words it stays tied to the nearest one
// at the offset it was dragged to (so it still follows the voice when the voice is spoken again), and with ⌥ it goes to
// free seconds. An edge dragged stretches the whole moment about its start. Either way the moment is set by hand, and
// the solver keeps it where it was put (time.ts); what the creator saw while dragging is what plays.
import { SYNC, clipWord } from '../storyboard/sync.ts';
import type { Op } from './ops.ts';
import { isWord, layout, type Timing, type Window } from './time.ts';
import type { Clip, MotionPart, Sequence, TimeRef, Value, WordRef } from './types.ts';

/** A word of the narration, as an anchor names it, with when it is spoken (scene seconds, before any lead). */
export interface SpokenWord { part: string; word: number; said: string; t: number }

const ms = (v: number) => Math.round(v * 1000) / 1000;

/** Every word of a scene's voice an anchor can name, in the order spoken. */
export function spokenWords(parts: MotionPart[], numbers = true): SpokenWord[] {
  return parts.flatMap(p => {
    if (p.pause || !p.say || !p.words.length) return [];
    return p.say.split(/\s+/).filter(Boolean).map((said, word) => ({ part: p.id, word, said, t: p.words[Math.min(clipWord(p.say!, word, numbers), p.words.length - 1)].start }));
  });
}
/** The voice time a word start lands on, from a scene's words: the page's own wordAt, as the server's finds it. */
export function wordAtOf(parts: MotionPart[], numbers = true) {
  // (a span's parts are its scenes', each named: a word with no scene is in the first)
  return (ref: WordRef): number | null => {
    const scene = ref.scene ?? parts[0]?.scene, p = parts.find(x => x.id === ref.part && x.scene === scene);
    if (!p?.say || !p.words.length) return null;
    const w = p.words[Math.min(clipWord(p.say, ref.word, numbers), p.words.length - 1)];
    return ms(ref.edge === 'end' ? w.end : w.start - (ref.lead ?? SYNC.lead));
  };
}

/** The clips that move together with a clip: its moment's, or itself. */
export function momentOf(seq: Sequence, clipId: string): Clip[] {
  const c = seq.clips.find(x => x.id === clipId);
  if (!c) throw new Error(`No clip "${clipId}".`);
  return c.moment ? seq.clips.filter(x => x.moment === c.moment) : [c];
}
const spanOf = (clips: Clip[], w: Map<string, Window>): Window => [Math.min(...clips.map(c => w.get(c.id)![0])), Math.max(...clips.map(c => w.get(c.id)![1]))];

/** The clip a moment is timed from: the first laid of those with a word or seconds, else the first laid. */
function rootOf(clips: Clip[], laid: Map<string, Window>): Clip {
  const byStart = [...clips].sort((a, b) => laid.get(a.id)![0] - laid.get(b.id)![0]);
  return byStart.find(c => isWord(c.start) || 'at' in c.start) ?? byStart[0];
}

/** Where a voice time falls in the layout, through the other moments' laid and solved starts: for the anchors' order. */
function laidFor(seq: Sequence, timing: Timing, skip: Set<string>, t: number): number {
  const seen = new Set<string>(), pts: [number, number][] = [];
  for (const c of seq.clips) {
    const id = c.moment ?? c.id;
    if (skip.has(c.id) || seen.has(id)) continue;
    seen.add(id);
    const clips = c.moment ? seq.clips.filter(x => x.moment === c.moment) : [c];
    pts.push([spanOf(clips, timing.solved)[0], spanOf(clips, timing.laid)[0]]);
  }
  pts.sort((a, b) => a[0] - b[0]);
  const mono = pts.filter((p, i) => i === 0 || p[1] > pts[i - 1][1] && p[0] > pts[i - 1][0]);
  if (!mono.length) return ms(t);
  if (t <= mono[0][0]) return ms(Math.max(0, mono[0][1] + (t - mono[0][0])));
  for (let i = 1; i < mono.length; i++) {
    const [a, p] = mono[i - 1], [b, q] = mono[i];
    if (t <= b) return ms(p + (q - p) * (t - a) / (b - a));
  }
  return ms(mono.at(-1)![1] + (t - mono.at(-1)![0]));
}

export type Tie =
  /** On this word, its lead the sync's: where a snap to the word puts it. */
  | { word: SpokenWord }
  /** On the word nearest where it is put, at the offset it was put. */
  | 'nearest'
  /** The same word as now (an edge dragged), else the nearest. */
  | 'keep'
  /** Free seconds, not following the voice. */
  | 'free';

/**
 * The ops that put a clip's moment at `start` (scene seconds, where it plays) at `scale` times its length as it plays
 * now, tied to the voice as `tie` says, set by hand. Its clips keep their places inside it; one timed from the root
 * by a word or seconds of its own is timed from the root instead, so the moment stays one piece.
 */
export function placeMoment(seq: Sequence, timing: Timing, words: SpokenWord[], clipId: string, { start, scale, tie }: { start: number; scale: number; tie: Tie }): Op[] {
  const clips = momentOf(seq, clipId), ids = new Set(clips.map(c => c.id));
  const root = rootOf(clips, timing.laid);
  const [lf, lt] = spanOf(clips, timing.laid), [sf, st] = spanOf(clips, timing.solved);
  // the moment as it plays: its laid lengths at the solve's stretch, times the scale asked for
  const k = (lt > lf ? (st - sf) / (lt - lf) : 1) * scale;
  start = ms(Math.max(0, start));
  const nearest = (t: number) => words.reduce<SpokenWord | null>((b, w) => !b || Math.abs(w.t - t) < Math.abs(b.t - t) ? w : b, null);
  let ref: TimeRef;
  const at = laidFor(seq, timing, ids, start);
  const tied = (w: SpokenWord, lead?: number): WordRef => ({ part: w.part, word: w.word, said: w.said, by: 'hand', at, ...(lead !== undefined && Math.abs(lead - SYNC.lead) > .0005 ? { lead: ms(lead) } : {}) });
  if (tie === 'free') ref = { at: start };
  else if (typeof tie === 'object') ref = tied(tie.word, tie.word.t - start);
  else {
    const now = tie === 'keep' && isWord(root.start) ? words.find(w => w.part === (root.start as WordRef).part && w.word === (root.start as WordRef).word) : null;
    const w = now ?? nearest(start);
    ref = w ? tied(w, w.t - start) : { at: start };
  }
  const ops: Op[] = [];
  const set = (c: Clip, field: string, value: unknown) => {
    const was = (c as unknown as Record<string, unknown>)[field];
    if (JSON.stringify(was) !== JSON.stringify(value)) ops.push({ op: 'set', path: `clips.${c.id}.${field}`, value: value as never });
  };
  // the solver lands the moment's start on its anchor, so the word is where the moment starts
  set(root, 'start', ref);
  for (const c of clips) {
    set(c, 'by', 'hand');
    set(c, 'length', ms(Math.max(.05, c.length * k)));
    if (c === root) continue;
    const s = c.start;
    if (isWord(s) || 'at' in s) set(c, 'start', { with: root.id, offset: ms((timing.laid.get(c.id)![0] - timing.laid.get(root.id)![0]) * k) });
    else if ('with' in s && ids.has(s.with)) { if (s.offset) set(c, 'start', { ...s, offset: ms(s.offset * k) }); }
    else if ('after' in s && ids.has(s.after)) { if (s.gap) set(c, 'start', { ...s, gap: ms(s.gap * k) }); }
    else set(c, 'start', { with: root.id, offset: ms((timing.laid.get(c.id)![0] - timing.laid.get(root.id)![0]) * k) });
  }
  return ops;
}

/** A clip's moment moved by `delta` seconds where it plays, tied as `tie` says. */
export const moveOps = (seq: Sequence, timing: Timing, words: SpokenWord[], clipId: string, delta: number, tie: Tie) =>
  placeMoment(seq, timing, words, clipId, { start: spanOf(momentOf(seq, clipId), timing.solved)[0] + delta, scale: 1, tie });

/** A clip's moment stretched about its start so that the clip ends at `end`; it keeps its word. */
export function stretchOps(seq: Sequence, timing: Timing, words: SpokenWord[], clipId: string, end: number): Op[] {
  const clips = momentOf(seq, clipId), [sf] = spanOf(clips, timing.solved), e = timing.solved.get(clipId)![1];
  const scale = Math.max(.05, end - sf) / Math.max(.01, e - sf);
  return placeMoment(seq, timing, words, clipId, { start: sf, scale, tie: 'keep' });
}

/**
 * The ops that key a node's place channels at `t` (Animate on the stage): a key in the keys clip running at t (changed
 * when one is within 1% of it), else a move of up to 0.6 s into t from where it is, set by hand, x and y as one moment.
 * Null when a keys clip ends too close before t for a move to fit.
 */
export function keyOps(seq: Sequence, timing: Timing, id: string, t: number, values: Record<string, number>): Op[] | null {
  const ops: Op[] = [], made: Clip[] = [], r3 = (v: number) => Math.round(v * 1000) / 1000;
  let n = 1;
  while (seq.clips.some(c => c.moment === `${id}-key-${n}` || c.id.startsWith(`${id}-key-${n}`))) n++;
  for (const [channel, value] of Object.entries(values)) {
    const mine = seq.clips.filter(c => c.target === id && c.verb === 'keys' && c.channel === channel);
    const running = mine.find(c => { const w = timing.solved.get(c.id); return w && w[0] <= t && t <= w[1]; });
    if (running) {
      const [a, b] = timing.solved.get(running.id)!, f = r3(b > a ? (t - a) / (b - a) : 1), keys = (running.keys ?? []).map(k => [...k] as typeof k);
      const near = keys.findIndex(k => Math.abs(k[0] - f) < .01);
      if (near >= 0) keys[near] = [keys[near][0], value, keys[near][2]]; else keys.splice(keys.findIndex(k => k[0] > f) < 0 ? keys.length : keys.findIndex(k => k[0] > f), 0, [f, value, 'eio']);
      ops.push({ op: 'set', path: `clips.${running.id}.keys`, value: keys as unknown as Value });
      continue;
    }
    const before = Math.max(0, ...mine.map(c => timing.solved.get(c.id)?.[1] ?? 0).filter(e => e <= t));
    const from = Math.max(before, t - .6);
    if (t - from < .1) return null;
    // from where it was when the move starts, to where it is put
    made.push({ id: `${id}-key-${n}-${channel === 'at.x' ? 'x' : 'y'}`, target: id, verb: 'keys', channel, start: { at: r3(from) }, length: r3(t - from), moment: `${id}-key-${n}`, by: 'hand', keys: [[0, valueAt(seq, timing, id, channel, from)], [1, value, 'eio']] });
  }
  for (const c of made) ops.push({ op: 'clip', clip: c });
  return ops;
}
/** A node's place channel at `t`, as the graph has it (its rest, or what its keys clips set by then). */
function valueAt(seq: Sequence, timing: Timing, id: string, channel: string, t: number): number {
  const node = seq.instances.find(n => n.id === id)!, rest = (node.at as unknown as Record<string, number>)[channel.slice(3)] ?? 0;
  let v = rest;
  for (const c of seq.clips.filter(c => c.target === id && c.verb === 'keys' && c.channel === channel).sort((a, b) => timing.solved.get(a.id)![0] - timing.solved.get(b.id)![0])) {
    const w = timing.solved.get(c.id)!;
    if (w[1] <= t) v = Number(c.keys!.at(-1)![1]);
  }
  return v;
}

/** Where a moment is laid out before any solve, to check a drag's ops against (they must lay out). */
export const laysOut = (seq: Sequence) => { try { layout(seq); return true; } catch { return false; } };
