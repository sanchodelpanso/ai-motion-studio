// Every change to a sequence is an op (docs/motion-graph-plan.md, MG-12), whoever makes it: the timeline's drags, the
// Inspector's fields, an agent. A batch is checked as a whole against the schemas before it is kept, comes back with
// the batch that undoes it, and is refused when a model's op would change what was set by hand.
import type { Clip, ComponentDef, Instance, Sequence, Value } from './types.ts';
import { validate, type Problem } from './validate.ts';

export type Op =
  /** A node, at its place in the drawing order (the end when left out). */
  | { op: 'add'; instance: Instance; index?: number }
  | { op: 'remove'; id: string }
  /** A value by its path, "instances.<id>.params.text", "clips.<id>.length", "length", "transition"; no value removes it. */
  | { op: 'set'; path: string; value?: Value }
  /** A clip added, or put in place of the one with its id. */
  | { op: 'clip'; clip: Clip; index?: number }
  | { op: 'unclip'; id: string };

export interface Applied { seq: Sequence; inverse: Op[] }
export interface Refused { error: string; where?: string; problems?: Problem[] }

type Json = Record<string, unknown>;
const clone = <T>(v: T): T => v === undefined ? v : structuredClone(v);

/** The object a path names, and the key of the value in it: "clips.drop.length" is the clip drop, "length". */
function locate(seq: Sequence, path: string): { obj: Json; key: string; what: string } {
  const [head, id, ...rest] = path.split('.');
  if ((head === 'length' || head === 'transition') && id === undefined) return { obj: seq as unknown as Json, key: head, what: 'the sequence' };
  if (head !== 'instances' && head !== 'clips') throw new Error(`"${path}" names nothing: a path starts with instances.<id>, clips.<id>, or is length or transition.`);
  const list = (head === 'instances' ? seq.instances : seq.clips) as unknown as Json[], item = list.find(x => x.id === id);
  if (!item) throw new Error(`"${path}": the sequence has no ${head === 'instances' ? 'node' : 'clip'} "${id}".`);
  if (!rest.length) throw new Error(`"${path}": a whole ${head === 'instances' ? 'node' : 'clip'} is changed with add or clip, not set.`);
  if (rest[0] === 'id') throw new Error(`"${path}": an id is not changed in place.`);
  let obj = item;
  for (const k of rest.slice(0, -1)) {
    if (obj[k] === undefined) obj[k] = {};
    if (typeof obj[k] !== 'object' || obj[k] === null || Array.isArray(obj[k])) throw new Error(`"${path}": ${k} is not an object.`);
    obj = obj[k] as Json;
  }
  return { obj, key: rest.at(-1)!, what: `${head === 'instances' ? 'node' : 'clip'} ${id}` };
}

/** Who set a clip's timing, for the op that changes it: a model's op on a clip set by hand is refused. */
function clipOf(seq: Sequence, op: Op): Clip | undefined {
  const id = op.op === 'clip' ? op.clip.id : op.op === 'unclip' ? op.id : op.op === 'set' && op.path.startsWith('clips.') ? op.path.split('.')[1] : undefined;
  return id === undefined ? undefined : seq.clips.find(c => c.id === id);
}

/** One op applied in place; the op that undoes it. */
function applyOne(seq: Sequence, op: Op): Op {
  switch (op.op) {
    case 'add': {
      if (seq.instances.some(n => n.id === op.instance.id)) throw new Error(`The sequence already has a node "${op.instance.id}".`);
      const i = op.index ?? seq.instances.length;
      seq.instances.splice(i, 0, clone(op.instance));
      return { op: 'remove', id: op.instance.id };
    }
    case 'remove': {
      const i = seq.instances.findIndex(n => n.id === op.id);
      if (i < 0) throw new Error(`The sequence has no node "${op.id}".`);
      const [gone] = seq.instances.splice(i, 1);
      return { op: 'add', instance: gone, index: i };
    }
    case 'clip': {
      const i = seq.clips.findIndex(c => c.id === op.clip.id);
      if (i < 0) { seq.clips.splice(op.index ?? seq.clips.length, 0, clone(op.clip)); return { op: 'unclip', id: op.clip.id }; }
      const was = seq.clips[i];
      seq.clips[i] = clone(op.clip);
      return { op: 'clip', clip: was };
    }
    case 'unclip': {
      const i = seq.clips.findIndex(c => c.id === op.id);
      if (i < 0) throw new Error(`The sequence has no clip "${op.id}".`);
      const [gone] = seq.clips.splice(i, 1);
      return { op: 'clip', clip: gone, index: i };
    }
    case 'set': {
      const { obj, key } = locate(seq, op.path), was = clone(obj[key]) as Value | undefined;
      if (op.value === undefined) delete obj[key]; else obj[key] = clone(op.value);
      return was === undefined ? { op: 'set', path: op.path } : { op: 'set', path: op.path, value: was };
    }
  }
}

/**
 * A batch applied to a copy of the sequence, or refused as a whole: an op that names nothing, a model's op on what was
 * set by hand, or a result with an error the sequence did not have before (the validator's, with where it is).
 */
export function applyOps(seq: Sequence, ops: Op[], { by, defs }: { by: 'hand' | 'model'; defs: Record<string, ComponentDef> }): Applied | Refused {
  const next = clone(seq), inverse: Op[] = [];
  for (const [i, op] of ops.entries()) {
    if (by === 'model' && clipOf(next, op)?.by === 'hand') return { error: `Op ${i + 1} changes a clip set by hand; a model's op may not.`, where: `clip ${clipOf(next, op)!.id}` };
    try { inverse.unshift(applyOne(next, op)); }
    catch (e) { return { error: `Op ${i + 1}: ${(e as Error).message}` }; }
  }
  const had = new Set(validate(seq, defs).filter(p => p.level === 'error').map(p => `${p.where}|${p.message}`));
  const added = validate(next, defs).filter(p => p.level === 'error' && !had.has(`${p.where}|${p.message}`));
  if (added.length) return { error: `${added[0].where}: ${added[0].message}`, where: added[0].where, problems: added };
  return { seq: next, inverse };
}
export const refused = (r: Applied | Refused): r is Refused => 'error' in r;
