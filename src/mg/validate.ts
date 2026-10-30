// Checks a sequence against the components it places, and resolves what components inherit (MG-07): a variant takes
// its base's params, channels and size; a higher-level component is made of parts. A graph is checked with no code at
// all: every problem is listed, so the views can show them, and evaluate refuses a graph with errors.
import { TRANSITIONS } from '../storyboard/animatic.ts';
import { KIT_DEFS, POINTING } from './kit.ts';

/** The points of a node's box another node can point at (the kit's tag, flow and focus). */
export const ANCHORS = ['center', 'top', 'bottom', 'left', 'right', 'topleft', 'topright', 'bottomleft', 'bottomright'];
import { layout } from './time.ts';
import type { ComponentDef, Sequence } from './types.ts';

export interface Problem { level: 'error' | 'warning'; where: string; message: string }

/** Every component with what it extends folded in. A base that is missing or extends itself is left out (validate names it). */
export function resolveDefs(defs: Record<string, ComponentDef>): Record<string, ComponentDef> {
  const all = { ...KIT_DEFS, ...defs }, out: Record<string, ComponentDef> = {};
  const get = (type: string, path: string[]): ComponentDef | undefined => {
    if (out[type]) return out[type];
    const d = all[type];
    if (!d || path.includes(type)) return undefined;
    if (!d.extends) return (out[type] = d);
    const b = get(d.extends, [...path, type]);
    if (!b) return undefined;
    return (out[type] = { ...b, ...d, params: { ...b.params, ...d.params }, channels: { ...b.channels, ...d.channels }, size: d.size ?? b.size, parts: d.parts ?? b.parts });
  };
  for (const t of Object.keys(all)) get(t, []);
  return out;
}

/** The components a sequence can place: the board's (and the kit's), and the types it defines for itself. */
export function sequenceDefs(defs: Record<string, ComponentDef>, seq: Sequence): Record<string, ComponentDef> {
  return { ...defs, ...Object.fromEntries(Object.entries(seq.components ?? {}).map(([type, d]) => [type, { ...d, type }])) };
}

const TRANSFORM = new Set(['x', 'y', 'sc', 'rot', 'a']);
export const channelOf = (clip: Sequence['clips'][number]) => clip.verb === 'enter' || clip.verb === 'exit' ? 'in' : clip.channel!;

export function validate(seq: Sequence, board: Record<string, ComponentDef>): Problem[] {
  const out: Problem[] = [], err = (where: string, message: string) => out.push({ level: 'error', where, message });
  const raw = sequenceDefs(board, seq), defs = resolveDefs(raw), all = { ...KIT_DEFS, ...raw };
  for (const type of Object.keys(seq.components ?? {})) {
    if (type in KIT_DEFS) err(`component ${type}`, 'is a kit component: name the scene\'s own type differently.');
    const d = raw[type];
    if (!d.about?.trim()) err(`component ${type}`, 'has no description (about).');
    if (!Array.isArray(d.size) || d.size.length !== 2) err(`component ${type}`, 'has no size [w, h].');
    if (!d.channels || typeof d.channels !== 'object') err(`component ${type}`, 'has no channels (an object, {} for none).');
  }

  for (const [type, d] of Object.entries(raw)) {
    if (d.extends && !defs[type]) err(`component ${type}`, all[d.extends] ? `extends ${d.extends}, which leads back to it.` : `extends ${d.extends}, which no component defines.`);
    const parts = defs[type]?.parts ?? [];
    for (const p of parts) {
      const pd = defs[p.type];
      if (!pd) { err(`component ${type}`, `its part "${p.id}" is a "${p.type}", which no component defines.`); continue; }
      for (const [ch, from] of Object.entries(p.wire ?? {})) {
        if (!(ch in pd.channels)) err(`component ${type}`, `wires "${p.id}.${ch}", which a ${p.type} does not have.`);
        if (!(from in defs[type].channels)) err(`component ${type}`, `wires "${p.id}.${ch}" from "${from}", which it does not have.`);
      }
      if (p.parent && !parts.some(q => q.id === p.parent)) err(`component ${type}`, `its part "${p.id}" is inside "${p.parent}", which is not one of its parts.`);
    }
  }

  const ids = new Map<string, number>();
  for (const n of seq.instances) ids.set(n.id, (ids.get(n.id) ?? 0) + 1);
  for (const [id, k] of ids) if (k > 1) err(`node ${id}`, `${k} nodes share this id.`);
  const byId = new Map(seq.instances.map(n => [n.id, n]));
  const cameras = seq.instances.filter(n => n.type === 'camera');
  if (cameras.length > 1) err('camera', `${cameras.length} camera nodes: a scene has one.`);
  for (const n of seq.instances) {
    if (!n.about?.trim()) err(`node ${n.id}`, 'has no description (about): what it is and how it looks here.');
    if (!defs[n.type]) err(`node ${n.id}`, `is a "${n.type}", which no component defines.`);
    if (n.parent) {
      if (!byId.has(n.parent)) err(`node ${n.id}`, `is inside "${n.parent}", which is not a node of the scene.`);
      for (let p = byId.get(n.parent), k = 0; p && k <= seq.instances.length; p = p.parent ? byId.get(p.parent) : undefined, k++)
        if (p.id === n.id) { err(`node ${n.id}`, 'is inside itself.'); break; }
    }
    // the kit's tag, flow and focus point at other nodes
    if (POINTING.has(n.type)) for (const k of n.type === 'flow' ? ['from', 'to'] : ['to']) {
      const ref = n.params?.[k];
      if (typeof ref !== 'string' || !ref) err(`node ${n.id}`, `a ${n.type} needs "${k}": the node it points at ("id" or "id.anchor").`);
      else if (!byId.has(ref.split('.')[0]) || ref.split('.')[0] === n.id) err(`node ${n.id}`, `points ${k} "${ref}", which is not another node of the scene.`);
      else if (ref.includes('.') && !ANCHORS.includes(ref.slice(ref.indexOf('.') + 1))) err(`node ${n.id}`, `points ${k} "${ref}": an anchor is one of ${ANCHORS.join(', ')}.`);
    }
  }

  if (seq.transition && (!(TRANSITIONS as readonly string[]).includes(seq.transition.kind) || !(seq.transition.length >= 0 && seq.transition.length <= 3)))
    err('transition', `is ${JSON.stringify(seq.transition)}: one of ${TRANSITIONS.join(', ')}, 0–3 s long.`);
  const camera = cameras[0]?.id ?? 'camera';
  for (const clip of seq.clips) {
    const where = `clip ${clip.id}`;
    if (clip.target === camera) {
      if (clip.verb !== 'keys' || (clip.channel !== 'view' && clip.channel !== 'view3d')) err(where, 'the camera takes only keys on "view" ("view3d" in a 3D sequence).');
      if (!clip.keys?.length) err(where, 'has no keys.');
      continue;
    }
    const n = byId.get(clip.target);
    if (!n) { err(where, `drives "${clip.target}", which is not a node of the scene.`); continue; }
    const d = defs[n.type];
    if (!d) continue;
    const ch = channelOf(clip);
    if (clip.verb === 'keys') {
      if (!(ch?.startsWith('at.') && TRANSFORM.has(ch.slice(3)))) err(where, `keys "${ch}": keys go on at.x, at.y, at.sc, at.rot or at.a.`);
      if (!clip.keys?.length) err(where, 'has no keys.');
    } else if (!(ch in d.channels)) err(where, `drives "${ch}" on "${n.id}", which a ${n.type} does not have.`);
    if (!(clip.length >= 0)) err(where, 'has no length.');
  }
  try { layout(seq); } catch (e) { err('timing', (e as Error).message); }
  return out;
}
