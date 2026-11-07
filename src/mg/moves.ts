// A component's moves (types.ts Move): animations on its own channels, measured from a video (library/motions). A move
// is placed in a scene as keys clips, one per channel it moves, together as one moment; on its own (the components
// page) it plays from rest through the same evaluation a scene's clips go through.
import { evaluate } from './evaluate.ts';
import { solveTiming } from './time.ts';
import type { Clip, ComponentDef, TimeRef, Value } from './types.ts';

/**
 * The keys clips that play a component's move on a node, from `start`: each channel's keys counted from `base` (where
 * the channel is as the move starts, its rest when not given; an absolute channel's from 0), scaled by `amount`. A
 * longer `length` plays a looping move again (whole cycles, as many as fit) and any other slower.
 */
export function moveClips(node: string, def: ComponentDef, name: string, o: { start: TimeRef; length?: number; amount?: number; base?: Record<string, number>; moment?: string }): Clip[] {
  const move = def.moves?.[name];
  if (!move) throw new Error(`A ${def.type} has no move "${name}"${def.moves ? `: it has ${Object.keys(def.moves).join(', ')}` : ''}.`);
  const length = o.length ?? move.length, k = o.amount ?? 1, moment = o.moment ?? `${node}-${name}`;
  const cycles = move.loop ? Math.max(1, Math.round(length / move.length)) : 1;
  return Object.entries(move.keys).filter(([ch]) => ch in def.channels).map(([ch, keys]) => {
    const base = move.absolute?.includes(ch) ? 0 : o.base?.[ch] ?? def.channels[ch].default;
    const all = Array.from({ length: cycles }, (_, c) => keys.filter(([f], i) => c === 0 || i > 0 || f > 0).map(([f, v, e]) => [(c + f) / cycles, v, e] as const)).flat();
    return {
      id: `${moment}-${ch}`, target: node, verb: 'keys', channel: ch, start: o.start, length, moment, by: 'hand',
      keys: all.map(([f, v, e]) => { const at = +f.toFixed(4), to = +(base + v * k).toFixed(3); return e ? [at, to, e] : [at, to]; }) as NonNullable<Clip['keys']>,
    } as Clip;
  });
}

/** A move played on its own from rest, a frame each 30th of a second: every channel's value, as a scene would have it. */
export function moveFrames(def: ComponentDef, name: string, params: Record<string, Value> = {}): { label: string; ch: Record<string, number> }[] {
  const move = def.moves?.[name];
  if (!move) return [];
  const defs = { [def.type]: def };
  const seq = { scene: 'move', length: move.length, instances: [{ id: 'it', type: def.type, about: `its move ${name}`, at: { x: 0, y: 0 }, params }], clips: moveClips('it', def, name, { start: { at: 0 } }) };
  const timing = solveTiming(seq), n = Math.max(2, Math.round(move.length * 30) + 1);
  return Array.from({ length: n }, (_, i) => ({ label: `${name} ${(i / 30).toFixed(2)} s`, ch: evaluate(seq, i / 30, { timing, defs }).layers[0].ch as Record<string, number> }));
}

/** The frame of a move furthest from rest, each channel weighed by how far it moves over the move: its still. */
export function peakOf(frames: { ch: Record<string, number> }[]): number {
  if (frames.length < 2) return 0;
  const chs = Object.keys(frames[0].ch), span = Object.fromEntries(chs.map(k => [k, Math.max(...frames.map(f => f.ch[k])) - Math.min(...frames.map(f => f.ch[k])) || 1]));
  const far = frames.map(f => chs.reduce((s, k) => s + Math.abs(f.ch[k] - frames[0].ch[k]) / span[k], 0));
  return far.indexOf(Math.max(...far));
}
