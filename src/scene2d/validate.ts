// Is a scene usable: every node, reference and command checked against the library, with errors a model (or a person)
// can act on. Used by generation (sent back to fix) and, later, by the MCP tools before a scene is saved.
import { expand } from './expand.ts';
import { layoutProblems } from './layouts.ts';
import { VERBS, type CastMember, type Look2D, type Node, type ObjectDef, type Scene2D } from './types.ts';

const ID = /^[a-z][a-z0-9_-]{0,39}$/;
const isVec = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every(x => typeof x === 'number' && Number.isFinite(x));

export function validateScene(scene: Scene2D, defs: ObjectDef[], cast: CastMember[], look?: Look2D): string[] {
  const errors: string[] = [];
  if (!scene || typeof scene !== 'object') return ['The scene is not an object.'];
  if (!(typeof scene.duration === 'number' && scene.duration > 0)) errors.push('duration must be a number of seconds above 0.');
  if (!Array.isArray(scene.nodes)) return [...errors, 'nodes must be an array.'];
  if (!Array.isArray(scene.timeline)) return [...errors, 'timeline must be an array.'];
  const library = new Map(defs.map(d => [d.id, d])), members = new Map(cast.map(m => [m.id, m]));
  const nodes = new Map<string, Node>();

  const defOf = (n: Node) => n.kind === 'object' ? library.get((n.cast ? members.get(n.cast)?.object : n.object) ?? '') : undefined;
  const walk = (list: unknown, path: string) => {
    if (!Array.isArray(list)) { errors.push(`${path}: children must be an array.`); return; }
    for (const raw of list) {
      const n = raw as Node;
      const where = `node ${n?.id ?? '(no id)'}`;
      if (!n || typeof n.id !== 'string' || !ID.test(n.id)) { errors.push(`${path}: a node needs an id of lower-case letters, digits, - or _.`); continue; }
      if (nodes.has(n.id)) errors.push(`${where}: the id is used twice.`);
      nodes.set(n.id, n);
      if (!['object', 'text', 'group', 'link', 'custom'].includes(n.kind)) { errors.push(`${where}: kind must be object, text, group, link or custom.`); continue; }
      if (n.kind !== 'link' && !isVec(n.at)) errors.push(`${where}: at must be [x, y].`);
      if (n.kind === 'object') {
        if (n.cast && !members.has(n.cast)) errors.push(`${where}: no cast member "${n.cast}" (cast: ${[...members.keys()].join(', ') || 'none'}).`);
        if (!n.cast && !n.object) errors.push(`${where}: an object node needs "object" (a library id) or "cast".`);
        const def = defOf(n);
        if (n.object && !def) errors.push(`${where}: no library object "${n.object}" (library: ${[...library.keys()].join(', ')}).`);
        if (def) {
          for (const [k, v] of Object.entries(n.params ?? {})) {
            const p = def.params[k];
            if (!p) { errors.push(`${where}: ${def.id} has no parameter "${k}" (it has: ${Object.keys(def.params).join(', ') || 'none'}).`); continue; }
            const ok = p.type === 'list' ? Array.isArray(v) : p.type === 'int' ? Number.isInteger(v) : p.type === 'number' ? typeof v === 'number' : p.type === 'bool' ? typeof v === 'boolean' : p.type === 'enum' ? p.values.includes(String(v)) : typeof v === 'string';
            if (!ok) errors.push(`${where}: parameter ${k} must be ${p.type === 'enum' ? `one of ${p.values.join(', ')}` : `a ${p.type}`}.`);
          }
          if (n.state && !def.states.includes(n.state)) errors.push(`${where}: state "${n.state}" is not one of ${def.states.join(', ')}.`);
        }
      }
      if (n.kind === 'text' && (typeof n.text !== 'string' || !['title', 'label', 'note'].includes(n.role))) errors.push(`${where}: a text node needs text and a role (title, label or note).`);
      if (n.kind === 'custom' && (typeof n.code !== 'string' || !Array.isArray(n.bounds) || n.bounds.length !== 4)) errors.push(`${where}: a custom node needs code and bounds [x, y, w, h].`);
      if (n.layout !== undefined) errors.push(...layoutProblems(n.layout, where));
      if (n.children !== undefined) walk(n.children, where);
    }
  };
  walk(scene.nodes, 'nodes');

  /** `node.anchor`: the node exists and has that anchor. */
  const ref = (r: unknown, where: string) => {
    if (typeof r !== 'string') { errors.push(`${where}: "${String(r)}" must be "node" or "node.anchor".`); return; }
    const [id, anchor = 'center'] = r.split('.');
    const n = nodes.get(id);
    if (!n) { errors.push(`${where}: no node "${id}".`); return; }
    const def = defOf(n), anchors = def?.anchors ?? ['center'];
    if (n.kind === 'object' && !anchors.includes(anchor)) errors.push(`${where}: ${id} has no anchor "${anchor}" (it has: ${anchors.join(', ')}).`);
  };
  for (const n of nodes.values()) if (n.kind === 'link') { ref(n.from, `link ${n.id} from`); ref(n.to, `link ${n.id} to`); }
  for (const n of nodes.values()) if (n.kind !== 'link' && n.layout?.type === 'path' && Array.isArray(n.layout.through)) n.layout.through.forEach(r => ref(r, `node ${n.id} path through`));

  scene.timeline.forEach((cmd, i) => {
    const where = `timeline[${i}]`;
    if (!Array.isArray(cmd) || typeof cmd[0] !== 'number' || typeof cmd[1] !== 'string' || typeof cmd[2] !== 'string') { errors.push(`${where}: a command is [seconds, verb, target, {args}].`); return; }
    const [t, verb, target, args = {}] = cmd as [number, string, string, Record<string, unknown>];
    if (t < 0 || t > scene.duration) errors.push(`${where}: ${t} s is outside the scene (0–${scene.duration}).`);
    if (!(VERBS as readonly string[]).includes(verb)) { errors.push(`${where}: unknown verb "${verb}" (verbs: ${VERBS.join(', ')}).`); return; }
    if (verb === 'follow' && args.until !== undefined && !(typeof args.until === 'number' && args.until > t)) errors.push(`${where}: follow until must be a time after ${t} s.`);
    if (verb === 'camera' || verb === 'trace') {
      if (verb === 'trace') { const through = args.through; if (!Array.isArray(through) || through.length < 2) errors.push(`${where}: trace needs through: two or more "node.anchor".`); else through.forEach(r => ref(r, `${where} through`)); }
      return;
    }
    const [id, part] = target.split('.');
    const n = nodes.get(id);
    if (!n) { errors.push(`${where}: no node "${id}" to ${verb}.`); return; }
    const def = defOf(n);
    if (part && !def?.parts[part]) errors.push(`${where}: ${id} has no part "${part}"${def ? ` (parts: ${Object.keys(def.parts).join(', ') || 'none'})` : ''}.`);
    if (verb === 'set') {
      if (!def) errors.push(`${where}: only objects have states.`);
      else if (!def.states.includes(String(args.to))) errors.push(`${where}: set to must be one of ${def.states.join(', ')}.`);
    }
    if (verb === 'move' && !isVec(args.to)) ref(args.to, `${where} move to`);
    if (verb === 'explode' && (n.kind === 'link' || n.layout?.type !== 'exploded')) errors.push(`${where}: explode pulls apart an exploded layout; ${id} has ${n.kind !== 'link' && n.layout ? `a ${n.layout.type} layout` : 'none'}.`);
    if (verb === 'explode' && typeof args.spread !== 'number') errors.push(`${where}: explode needs spread: the distance apart.`);
    if (verb === 'flow' && n.kind !== 'link') errors.push(`${where}: flow runs along a link; ${id} is ${n.kind === 'object' ? 'an object' : `a ${n.kind}`}.`);
    if (verb === 'dim' && Array.isArray(args.except)) for (const e of args.except) if (!nodes.has(String(e))) errors.push(`${where}: dim except "${e}" is not a node.`);
  });

  if (look && !errors.length) errors.push(...expand(scene, look).warnings);
  return errors;
}
