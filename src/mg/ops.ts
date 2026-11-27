// Every change to a sequence is an op (docs/motion-graph-plan.md, MG-12), whoever makes it: the timeline's drags, the
// Inspector's fields, an agent. A batch is checked as a whole against the schemas before it is kept, comes back with
// the batch that undoes it, and is refused when a model's op would change what was set by hand.
import type { Clip, ComponentDef, Instance, Sequence, Value } from './types.ts';
import { validate, type Problem } from './validate.ts';

export type Op =
  /** A node, at its place in the drawing order (the end when left out). */
  | { op: 'add'; instance: Instance; index?: number }
  /** A node, and the clips that drive it with it. */
  | { op: 'remove'; id: string }
  /** A value by its path, "instances.<id>.params.text", "instances.<id>.rel", "clips.<id>.length", "length", "transition", "cuts", "focus", "allow"; no value (or null) removes it. */
  | { op: 'set'; path: string; value?: Value }
  /** A clip added, or put in place of the one with its id. */
  | { op: 'clip'; clip: Clip; index?: number }
  | { op: 'unclip'; id: string };

export interface Applied { seq: Sequence; inverse: Op[] }
export interface Refused { error: string; where?: string; problems?: Problem[] }

type Json = Record<string, unknown>;
const clone = <T>(v: T): T => v === undefined ? v : structuredClone(v);
const CLIP_FIELDS = ['target', 'verb', 'channel', 'from', 'to', 'keys', 'start', 'length', 'ease', 'moment', 'by'];
const START_FIELDS = ['part', 'scene', 'word', 'said', 'edge', 'lead', 'by', 'at', 'after', 'gap', 'with', 'offset'];

/** The object a path names, and the key of the value in it: "clips.drop.length" is the clip drop, "length". */
function locate(seq: Sequence, path: string, removing = false): { obj: Json; key: string; what: string } | null {
  const [head, id, ...rest] = path.split('.');
  if ((head === 'length' || head === 'transition' || head === 'cuts' || head === 'focus' || head === 'allow') && id === undefined) return { obj: seq as unknown as Json, key: head, what: 'the sequence' };
  if (head !== 'instances' && head !== 'clips') throw new Error(`"${path}" names nothing: a path starts with instances.<id>, clips.<id>, or is length, transition, cuts, focus or allow.`);
  const list = (head === 'instances' ? seq.instances : seq.clips) as unknown as Json[], item = list.find(x => x.id === id);
  if (!item) throw new Error(`"${path}": the sequence has no ${head === 'instances' ? 'node' : 'clip'} "${id}".`);
  if (!rest.length) throw new Error(`"${path}": a whole ${head === 'instances' ? 'node' : 'clip'} is changed with add or clip, not set.`);
  if (rest[0] === 'id') throw new Error(`"${path}": an id is not changed in place.`);
  // a clip holds only what a clip is (a field set past those is never read, and stays in the graph)
  if (!removing && head === 'clips' && !CLIP_FIELDS.includes(rest[0])) throw new Error(`"${path}": a clip has no "${rest[0]}" (it has ${CLIP_FIELDS.join(', ')}). The take's summary with ?clip=${id} reads it whole.`);
  if (!removing && head === 'clips' && rest[0] === 'start' && rest.length > 2) throw new Error(`"${path}": a clip's start is set whole: {"op": "set", "path": "clips.${id}.start", "value": {"at": <s>}}, or a word, after or with.`);
  if (!removing && head === 'clips' && rest[0] === 'start' && rest[1] !== undefined && !START_FIELDS.includes(rest[1])) throw new Error(`"${path}": a clip's start has no "${rest[1]}" (it has ${START_FIELDS.join(', ')}).`);
  let obj = item;
  for (const k of rest.slice(0, -1)) {
    // (a removal makes nothing on its way: what is not there is already gone)
    if (obj[k] === undefined && removing) return null;
    if (obj[k] === undefined) obj[k] = {};
    if (typeof obj[k] !== 'object' || obj[k] === null || Array.isArray(obj[k])) throw new Error(`"${path}": ${k} is not an object.`);
    obj = obj[k] as Json;
  }
  return { obj, key: rest.at(-1)!, what: `${head === 'instances' ? 'node' : 'clip'} ${id}` };
}

/** Who set a clip's timing, for the op that changes it: a model's op on a clip set by hand is refused. */
function clipOf(seq: Sequence, op: Op): Clip | undefined {
  const id = op.op === 'clip' ? op.clip?.id : op.op === 'unclip' ? op.id : op.op === 'set' && op.path?.startsWith('clips.') ? op.path.split('.')[1] : undefined;
  return id === undefined ? undefined : seq.clips.find(c => c.id === id);
}

/** One op applied in place; the ops that undo it, in the order they are applied. */
function applyOne(seq: Sequence, op: Op): Op[] {
  switch (op.op) {
    case 'add': {
      if (!op.instance || typeof op.instance.id !== 'string') throw new Error('An add carries the node: {"op": "add", "instance": {id, type, about, params, at}}.');
      if (seq.instances.some(n => n.id === op.instance.id)) throw new Error(`The sequence already has a node "${op.instance.id}".`);
      const i = op.index ?? seq.instances.length;
      seq.instances.splice(i, 0, clone(op.instance));
      return [{ op: 'remove', id: op.instance.id }];
    }
    case 'remove': {
      if (typeof op.id !== 'string') throw new Error('A remove names its node by id: {"op": "remove", "id": "<node id>"}.');
      const i = seq.instances.findIndex(n => n.id === op.id);
      if (i < 0) throw new Error(`The sequence has no node "${op.id}".`);
      const [gone] = seq.instances.splice(i, 1), back: Op[] = [{ op: 'add', instance: gone, index: i }];
      // the clips that drive it go with it, each put back where it was
      for (let j = 0, taken = 0; j < seq.clips.length;) {
        if (seq.clips[j].target === op.id) back.push({ op: 'clip', clip: seq.clips.splice(j, 1)[0], index: j + taken++ });
        else j++;
      }
      return back;
    }
    case 'clip': {
      if (!op.clip || typeof op.clip.id !== 'string') throw new Error('A clip op carries the clip: {"op": "clip", "clip": {id, target, verb, channel?, to?, start, length}}.');
      const i = seq.clips.findIndex(c => c.id === op.clip.id);
      if (i < 0) { seq.clips.splice(op.index ?? seq.clips.length, 0, clone(op.clip)); return [{ op: 'unclip', id: op.clip.id }]; }
      const was = seq.clips[i];
      seq.clips[i] = clone(op.clip);
      return [{ op: 'clip', clip: was }];
    }
    case 'unclip': {
      if (typeof op.id !== 'string') throw new Error('An unclip names its clip by id: {"op": "unclip", "id": "<clip id>"}.');
      const i = seq.clips.findIndex(c => c.id === op.id);
      if (i < 0) throw new Error(`The sequence has no clip "${op.id}".`);
      const [gone] = seq.clips.splice(i, 1);
      return [{ op: 'clip', clip: gone, index: i }];
    }
    case 'set': {
      if (typeof op.path !== 'string') throw new Error('A set names what it changes by path: {"op": "set", "path": "instances.<id>.params.<param>", "value": …}.');
      const removing = op.value === undefined || op.value === null, at = locate(seq, op.path, removing);
      if (!at) return [];
      const { obj, key } = at, was = clone(obj[key]) as Value | undefined;
      if (removing) delete obj[key]; else obj[key] = clone(op.value);
      return [was === undefined ? { op: 'set', path: op.path } : { op: 'set', path: op.path, value: was }];
    }
    default: throw new Error(`"${(op as { op?: unknown }).op}" is not an op: add, remove, set, clip or unclip.`);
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
    const gone = by === 'model' && op.op === 'remove' ? op.id : undefined, handClip = gone !== undefined ? next.clips.find(c => c.target === gone && c.by === 'hand') : undefined;
    if (handClip) return { error: `Op ${i + 1} removes "${gone}", which a clip set by hand drives; a model's op may not.`, where: `clip ${handClip.id}` };
    try { inverse.unshift(...applyOne(next, op)); }
    catch (e) { return { error: `Op ${i + 1}: ${(e as Error).message}` }; }
  }
  const had = new Set(validate(seq, defs).filter(p => p.level === 'error').map(p => `${p.where}|${p.message}`));
  const added = validate(next, defs).filter(p => p.level === 'error' && !had.has(`${p.where}|${p.message}`));
  if (added.length) return { error: `${added[0].where}: ${added[0].message}`, where: added[0].where, problems: added };
  return { seq: next, inverse };
}
export const refused = (r: Applied | Refused): r is Refused => 'error' in r;
