// v1 → v0: a validated v1 document into the Scene2D the runtime draws. Staged objects become library objects with
// their entity's parameters and state; staged text takes its words from the `say` change it shows; links come from
// their relations. Commands map one to one, except what v0 has no verb for: a swap or shift is replayed against the
// sequence's occupancy and becomes position tracks for the items that move (`slotOf:<item>` gliding from slot to
// slot, which a skin draws as a hop), and `value` becomes a parameter track. What cannot compile yet is said.
import { resolveDef } from './validate-v1.ts';
import type { Item, ObjectDefV1, ObjectRef, SceneDocV1, StagedCommand, StagedNode } from './schema-v1.ts';
import type { Command, Layout, Node, ObjectDef, Scene2D } from './types.ts';

export interface Compiled { scene: Scene2D; defs: ObjectDef[]; notes: string[] }

const V0_LAYOUTS = new Set(['free', 'row', 'column', 'tree']);

export function compileV1(doc: SceneDocV1, library: ObjectDefV1[]): Compiled {
  const notes: string[] = [], lib = new Map(library.map(d => [`${d.id}@${d.version}` as ObjectRef, d]));
  const defs = new Map<string, ObjectDef>();
  const entities = new Map(doc.semantic.entities.map(e => [e.id, e]));
  const changes = new Map(doc.semantic.beats.flatMap(b => b.changes.map((c, i) => [`${b.id}.${i}`, c] as const)));
  const relations = new Map(doc.semantic.relations.map(r => [r.id, r]));

  /** A v1 definition, inheritance resolved, as the runtime's: one per object id (its version recorded on the def). */
  // One version of each object per scene: the runtime knows objects by id, and two versions would silently collapse.
  const versions = new Map<string, Set<string>>();
  for (const e of doc.semantic.entities) { const [id, v] = e.is.split('@'); versions.set(id, new Set([...(versions.get(id) ?? []), v])); }
  const mixed = [...versions].filter(([, v]) => v.size > 1);
  if (mixed.length) return { scene: { id: doc.id, title: doc.title, duration: doc.duration, nodes: [], timeline: [] }, defs: [], notes: mixed.map(([id, v]) => `${id} is used at versions ${[...v].join(' and ')}: a scene uses one version of each object; not compiled.`) };
  const objectFor = (is: string): string | null => {
    const r = resolveDef(is, lib, notes), resolved = r?.def;
    if (!resolved) return null;
    // Its chain, nearest first (barlist, sequence): where the runtime looks for a skin.
    if (!defs.has(resolved.id)) defs.set(resolved.id, { id: resolved.id, version: resolved.version, role: resolved.role, params: resolved.params as ObjectDef['params'], states: resolved.states, parts: resolved.parts, anchors: resolved.anchors, size: resolved.size, chain: r!.chain });
    return resolved.id;
  };

  // Occupancy per staged sequence node: which item is in which slot, replayed as the staged swaps and shifts happen.
  const occupancy = new Map<string, (string | null)[]>();
  const stagedOf = new Map<string, string>();
  const layoutOf = (l: StagedNode['layout'], where: string): Layout | undefined => {
    if (!l) return undefined;
    if (V0_LAYOUTS.has(l.type)) return l as Layout;
    notes.push(`${where}: layout ${l.type} has no runtime yet; laid out as a row.`);
    return { type: 'row', gap: 'gap' in l ? l.gap : 40 };
  };
  const node = (n: StagedNode): Node | null => {
    const common = { id: n.id, ...(n.scale !== undefined && { scale: n.scale }), ...(n.rotate !== undefined && { rotate: n.rotate }), ...(n.z !== undefined && { z: n.z }), ...(n.shown !== undefined && { shown: n.shown }) };
    const kids = (n.children ?? []).map(node).filter((x): x is Node => !!x);
    const layout = n.kind === 'link' ? undefined : layoutOf(n.layout, `staged ${n.id}`);
    const tree = { ...(kids.length && { children: kids }), ...(layout && { layout }) };
    switch (n.kind) {
      case 'object': {
        const e = entities.get(n.of.split('.')[0]);
        if (!e || n.of.includes('.')) { notes.push(`staged ${n.id}: showing ${n.of} alone (a part of an entity) has no runtime yet.`); return null; }
        const object = objectFor(e.is);
        if (!object) return null;
        stagedOf.set(n.id, e.id);
        const items = e.params?.items as Item[] | undefined;
        if (Array.isArray(items)) {
          const cap = typeof e.params?.capacity === 'number' && e.params.capacity > items.length ? e.params.capacity : items.length;
          occupancy.set(n.id, Array.from({ length: cap }, (_, i) => items[i]?.id ?? null));
        }
        // Each item starts in its own slot: the position tracks a swap or shift animates start from there.
        const start = Array.isArray(items) ? Object.fromEntries(items.map((it, i) => [`slotOf:${it.id}`, i])) : {};
        const params = { ...(e.params ?? {}), ...start };
        return { ...common, kind: 'object', object, at: n.at ?? [0, 0], ...(Object.keys(params).length && { params }), ...(e.state && { state: e.state }), ...tree };
      }
      case 'text': {
        const c = changes.get(n.of);
        if (!c || c.op !== 'say') { notes.push(`staged ${n.id}: ${n.of} is not a say change.`); return null; }
        return { ...common, kind: 'text', at: n.at ?? [0, 0], text: c.text, role: n.role, ...(n.align && { align: n.align }), ...tree };
      }
      case 'group': return { ...common, kind: 'group', at: n.at ?? [0, 0], ...tree };
      case 'link': {
        const r = relations.get(n.of), as = n.as ? entities.get(n.as) : undefined, object = as ? objectFor(as.is) : null;
        const params = { ...(as?.params ?? {}), ...(r?.label && !as?.params?.label && { label: r.label }) };
        return { ...common, kind: 'link', from: n.from, to: n.to, ...(Object.keys(params).length && { params }), ...(object && { object }), ...(as?.state && { state: as.state }) };
      }
      case 'custom': return { ...common, kind: 'custom', at: n.at ?? [0, 0], code: n.code, bounds: n.bounds, ...tree };
    }
  };
  const nodes = doc.staging.nodes.map(node).filter((x): x is Node => !!x);

  // Commands, in time order so occupancy replays as the scene plays.
  const slotIndex = (target: string) => { const m = /^([\w-]+)\.slot\[(\d+)\]$/.exec(target); return m ? { node: m[1], i: Number(m[2]) } : null; };
  const timeline: Command[] = [];
  const ordered = [...doc.staging.timeline].sort((a, b) => a.at - b.at);
  for (const c of ordered as StagedCommand[]) {
    const timing = { ...(c.dur !== undefined && { dur: c.dur }), ...(c.ease && { ease: c.ease }) };
    switch (c.verb) {
      case 'swap': {
        const a = slotIndex(c.target), b = slotIndex(c.with), occ = a ? occupancy.get(a.node) : undefined;
        if (!a || !b || !occ) { notes.push(`swap ${c.target} ↔ ${c.with}: not two slots of a staged sequence.`); break; }
        const ia = occ[a.i], ib = occ[b.i];
        if (ia) timeline.push([c.at, 'param', a.node, { param: `slotOf:${ia}`, to: b.i, ...timing }]);
        if (ib) timeline.push([c.at, 'param', a.node, { param: `slotOf:${ib}`, to: a.i, ...timing }]);
        [occ[a.i], occ[b.i]] = [occ[b.i], occ[a.i]];
        break;
      }
      case 'shift': {
        const occ = occupancy.get(c.target), idx = c.slots.map(sl => slotIndex(sl)?.i).filter((x): x is number => x !== undefined);
        if (!occ || idx.length !== c.slots.length) { notes.push(`shift on ${c.target}: not slots of a staged sequence.`); break; }
        const moved = idx.map(i => occ[i]);
        for (const i of idx) occ[i] = null;
        idx.forEach((i, j) => { occ[i + c.by] = moved[j]; const id = moved[j]; if (id) timeline.push([c.at, 'param', c.target, { param: `slotOf:${id}`, to: i + c.by, ...timing }]); });
        break;
      }
      case 'value': timeline.push([c.at, 'param', c.target, { param: c.param, to: c.to, ...timing }]); break;
      case 'vanish': {
        // An item leaving its sequence empties its slot, so later swaps and shifts never move it.
        const m = /^([\w-]+)\.item\[([\w-]+)\]$/.exec(c.target), occ = m ? occupancy.get(m[1]) : undefined;
        if (occ) { const at = occ.indexOf(m![2]); if (at >= 0) occ[at] = null; }
        timeline.push([c.at, 'vanish', c.target, { ...timing }]);
        break;
      }
      case 'write': case 'explode': case 'follow': notes.push(`${c.verb} on ${c.target} has no runtime yet: skipped.`); break;
      default: {
        const { at, verb, target, realizes: _r, presentation: _p, dur: _d, ease: _e, ...args } = c as StagedCommand & Record<string, unknown>;
        timeline.push([at, verb as Command[1], target, { ...args, ...timing }]);
      }
    }
  }
  return { scene: { id: doc.id, title: doc.title, duration: doc.duration, nodes, timeline }, defs: [...defs.values()], notes };
}
