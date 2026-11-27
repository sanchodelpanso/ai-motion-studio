// Checks a sequence against the components it places, and resolves what components inherit (MG-07): a variant takes
// its base's params, channels and size; a higher-level component is made of parts. A graph is checked with no code at
// all: every problem is listed, so the views can show them, and evaluate refuses a graph with errors.
import { TRANSITIONS } from '../storyboard/animatic.ts';
import { KIT_DEFS, PINNED, POINTING, SCREEN_KIT } from './kit.ts';

/** The points of a node's box another node can point at (the kit's tag, flow and focus). */
export const ANCHORS = ['center', 'top', 'bottom', 'left', 'right', 'topleft', 'topright', 'bottomleft', 'bottomright'];
import { isWord, layout } from './time.ts';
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

const TRANSFORM = new Set(['x', 'y', 'sc', 'rot', 'a']), TRANSFORM_3D = new Set([...TRANSFORM, 'z', 'rx', 'rz']);
export const channelOf = (clip: Sequence['clips'][number]) => clip.verb === 'enter' || clip.verb === 'exit' ? 'in' : clip.channel!;

const EASE_NAMES = ['linear', 'ein', 'eout', 'eio', 'expo', 'bout'];
const KEYS_SHAPE = 'keys are [[fraction, value, ease?]…]: each key at a fraction of the clip\'s length, 0 its start and 1 its end (not seconds), in order, eased into by linear, ein, eout, eio, expo or bout; a first key\'s value null starts from wherever the property is. A hold from 1.2 s into a 9.6 s clip to its end: [[0, null], [0.125, v], [1, v]]';

/** What is wrong with a clip's keys, read from a model's op before anything plays them; empty when nothing is. */
function keysProblem(keys: unknown): string {
  if (!Array.isArray(keys)) return `has keys ${JSON.stringify(keys).slice(0, 40)}: ${KEYS_SHAPE}.`;
  for (const [i, k] of keys.entries()) {
    if (!Array.isArray(k) || k.length < 2 || k.length > 3 || typeof k[0] !== 'number') return `has key ${i + 1} ${JSON.stringify(k)?.slice(0, 60)}: ${KEYS_SHAPE}.`;
    if (!(k[0] >= 0 && k[0] <= 1)) return `has a key at ${k[0]}, outside the clip: ${KEYS_SHAPE}.`;
    if (i > 0 && k[0] < keys[i - 1][0]) return `has its keys out of order (${keys[i - 1][0]} before ${k[0]}): ${KEYS_SHAPE}.`;
    if (i > 0 && k[1] === null) return `has key ${i + 1} with no value (only the first key's null means "from wherever it is"): ${KEYS_SHAPE}.`;
    if (k[2] != null && !EASE_NAMES.includes(k[2])) return `eases into key ${i + 1} by "${k[2]}": ${KEYS_SHAPE}.`;
  }
  return '';
}

export function validate(seq: Sequence, board: Record<string, ComponentDef>): Problem[] {
  const out: Problem[] = [], err = (where: string, message: string) => out.push({ level: 'error', where, message });
  const raw = sequenceDefs(board, seq), defs = resolveDefs(raw), all = { ...KIT_DEFS, ...raw };
  if (seq.carryProblem) out.push({ level: 'warning', where: 'carry', message: seq.carryProblem });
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
  if (cameras[0]?.params?.orbit !== undefined && cameras[0]?.params?.view3d !== undefined) err(`node ${cameras[0].id}`, 'is given both "view3d" and "orbit": a camera is placed one way.');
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
    // in a 3D world the kit's 2D types are drawn over the picture: pinned to a node, never inside one
    if (PINNED.has(n.type) && n.params?.pin !== undefined) {
      const ref = n.params.pin;
      if (seq.dim !== '3d') err(`node ${n.id}`, 'is pinned ("pin"), which only a 3D world has: place it, or point at the node with a tag.');
      else if (typeof ref !== 'string' || !byId.has(ref.split('.')[0]) || ref.split('.')[0] === n.id) err(`node ${n.id}`, `is pinned to "${String(ref)}", which is not another node of the scene.`);
      else if (ref.includes('.') && !ANCHORS.includes(ref.slice(ref.indexOf('.') + 1))) err(`node ${n.id}`, `is pinned to "${ref}": an anchor is one of ${ANCHORS.join(', ')}.`);
    }
    if (seq.dim === '3d' && SCREEN_KIT.has(n.type) && n.parent) err(`node ${n.id}`, `is a ${n.type}, drawn over the 3D picture: it cannot stand inside "${n.parent}" (pin it to a node instead).`);
  }

  if (seq.transition && (!(TRANSITIONS as readonly string[]).includes(seq.transition.kind) || !(seq.transition.length >= 0 && seq.transition.length <= 3)))
    err('transition', `is ${JSON.stringify(seq.transition)}: one of ${TRANSITIONS.join(', ')}, 0–3 s long.`);
  else if (seq.transition && seq.transition.at !== undefined && !(Array.isArray(seq.transition.at) && seq.transition.at.length === 2 && seq.transition.at.every(v => typeof v === 'number')))
    err('transition', 'dives "at" [x, y]: the point of the scene before\'s last frame, in frame px.');
  else if (seq.transition && seq.transition.scale !== undefined && !(seq.transition.scale > 1 && seq.transition.scale <= 40))
    err('transition', 'zooms by a "scale" from 1 to 40.');
  if (seq.cuts !== undefined && (!Array.isArray(seq.cuts) || seq.cuts.some(c => !c || !(TRANSITIONS as readonly string[]).includes(c.kind) || !(c.length >= 0 && c.length <= 3)
    || (c.at !== undefined && !(Array.isArray(c.at) && c.at.length === 2 && c.at.every(v => typeof v === 'number'))) || (c.scale !== undefined && !(c.scale > 1 && c.scale <= 40)))))
    err('cuts', `is ${JSON.stringify(seq.cuts)}: how each camera cut plays, in order, each {kind: ${TRANSITIONS.join(' | ')}, length: 0–3 s, at?: [x, y], scale?: 1–40}.`);
  if (seq.span && (!Array.isArray(seq.span) || seq.span[0] !== seq.scene || new Set(seq.span).size !== seq.span.length || seq.span.some(id => typeof id !== 'string')))
    err('span', `is ${JSON.stringify(seq.span)}: the scenes the take plays through, each once, the first its scene ("${seq.scene}").`);
  if (seq.looks && Object.keys(seq.looks).some(id => !seq.span?.includes(id))) err('looks', 'turns the look for a scene the take does not play through (span).');
  // what the composition measures read (tools/motion/compose.ts): warnings, never errors, so a take still plays
  const warnOf = (where: string, message: string) => out.push({ level: 'warning', where, message });
  for (const n of seq.instances) {
    const r = n.rel; if (!r) continue;
    for (const k of ['of', 'from', 'to', 'on'] as const) if (r[k] !== undefined && (typeof r[k] !== 'string' || !byId.has(r[k] as string) || r[k] === n.id)) warnOf(`node ${n.id}`, `rel.${k} names "${String(r[k])}", which is not another node of the take.`);
  }
  if (seq.focus !== undefined) {
    if (!Array.isArray(seq.focus)) warnOf('focus', 'is a list of {at: [from, to] seconds, ids: [node ids], why?}.');
    else for (const [i, f] of seq.focus.entries()) {
      if (!f || !Array.isArray(f.at) || f.at.length !== 2 || !(f.at[1] > f.at[0])) warnOf(`focus ${i + 1}`, `runs ${JSON.stringify(f?.at)}: [from, to] seconds on the take's clock, to after from.`);
      const missing = (Array.isArray(f?.ids) ? f.ids : []).filter(id => !byId.has(id));
      if (!Array.isArray(f?.ids) || !f.ids.length) warnOf(`focus ${i + 1}`, 'names no node: ids is the nodes the voice is on there.');
      else if (missing.length) warnOf(`focus ${i + 1}`, `names ${missing.map(x => `"${x}"`).join(', ')}, which ${missing.length === 1 ? 'is not a node' : 'are not nodes'} of the take.`);
    }
  }
  if (seq.allow !== undefined && (!Array.isArray(seq.allow) || seq.allow.some(a => !a || typeof a.key !== 'string' || typeof a.why !== 'string' || !a.why.trim())))
    warnOf('allow', 'is a list of {key: a finding\'s key, why: the reason it is meant}.');
  const camera = cameras[0]?.id ?? 'camera';
  for (const clip of seq.clips) {
    // a clip written by hand or by a model's op is checked for its shape before anything reads it
    if (typeof clip.target !== 'string' || !['enter', 'exit', 'drive', 'keys'].includes(clip.verb) || !clip.start || typeof clip.start !== 'object' || typeof clip.length !== 'number') {
      err(`clip ${clip.id}`, 'is not a clip: {id, target: <node id>, verb: enter | exit | drive | keys, channel? (drive, keys), from?, to?, keys? ([[fraction, value]…]), start: {part, word} (a word of the voice) | {at: <s>} | {after: <clip id>, gap?} | {with: <clip id>, offset?}, length: <s>}.');
      continue;
    }
    if (isWord(clip.start) && clip.start.scene !== undefined && !(seq.span ?? [seq.scene]).includes(clip.start.scene))
      err(`clip ${clip.id}`, `lands on a word of "${clip.start.scene}", which the take does not play through (span).`);
    const where = `clip ${clip.id}`;
    // keys are [fraction of the clip's length, value, ease?], the fractions 0 to 1 in order: never seconds
    const keysBad = clip.keys !== undefined && keysProblem(clip.keys);
    if (keysBad) err(where, keysBad);
    const keys = keysBad ? undefined : clip.keys;
    if (clip.target === camera) {
      if (clip.verb !== 'keys' || !['view', 'view3d', 'orbit'].includes(clip.channel ?? '')) err(where, 'the camera takes only keys on "view" ("view3d" or "orbit" in a 3D sequence).');
      if (!keysBad && !keys?.length) err(where, 'has no keys.');
      if (seq.dim === '3d' && keys) {
        const orbit = Array.isArray(cameras[0]?.params?.orbit), given = cameras[0]?.params?.[orbit ? 'orbit' : 'view3d'], n = Array.isArray(given) ? given.length : 7;
        const named = orbit ? 'orbit' : 'view3d', shape = orbit ? '[target x, y, z, yaw, pitch, distance, lens' : '[eye x, y, z, target x, y, z, lens';
        if (orbit ? clip.channel !== 'orbit' : clip.channel === 'orbit') err(where, `keys "${clip.channel}" on a camera given ${orbit ? '"orbit": key "orbit"' : '"view3d": key "view3d"'}.`);
        if (keys.some((k, i) => !(i === 0 && k[1] === null) && (!Array.isArray(k[1]) || (k[1].length !== 7 && k[1].length !== 8) || k[1].some(v => typeof v !== 'number'))))
          err(where, `keys "${named}" with something other than ${shape}] (and ortho, for an isometric camera), a first key's value null for wherever the camera is.`);
        else if (keys.some(k => k[1] !== null && (k[1] as unknown[]).length !== n)) err(where, `keys "${named}" with ${n === 8 ? 'no ortho' : 'an ortho'} where the camera's ${named} has ${n === 8 ? `one: ${shape}, ortho] (ortho 0 for a perspective camera)` : `none: ${shape}]`}; keep the camera one kind all through the scene.`);
      }
      continue;
    }
    const n = byId.get(clip.target);
    if (!n) { err(where, `drives "${clip.target}", which is not a node of the scene.`); continue; }
    const d = defs[n.type];
    if (!d) continue;
    const ch = channelOf(clip);
    if (clip.verb === 'keys') {
      // keys go on a property of the node's place, or on one of its type's own channels (a curve: a head's tilt over a
      // gesture, a mouth opening and closing), each value a number
      const own = !!ch && !ch.startsWith('at.') && ch in d.channels;
      if (!own && !(ch?.startsWith('at.') && (seq.dim === '3d' ? TRANSFORM_3D : TRANSFORM).has(ch.slice(3)))) err(where, `keys "${ch}": keys go on at.x, at.y, ${seq.dim === '3d' ? 'at.z, at.rx, at.rz, ' : ''}at.sc, at.rot or at.a, or on one of a ${n.type}'s channels (${Object.keys(d.channels).join(', ') || 'it has none'}).`);
      else if (own && keys?.some((k, i) => !(i === 0 && k[1] === null) && typeof k[1] !== 'number')) err(where, `keys "${ch}" with a value that is not a number: a channel's keys are numbers.`);
      if (!keysBad && !keys?.length) err(where, 'has no keys.');
    } else if (!(ch in d.channels)) err(where, `drives "${ch}" on "${n.id}", which a ${n.type} does not have.`);
    if (!(clip.length >= 0)) err(where, 'has no length.');
  }
  try { layout(seq); } catch (e) { err('timing', (e as Error).message); }
  return out;
}
