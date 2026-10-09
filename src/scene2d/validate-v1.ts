// The structural v1 checks: the executable contract a v1 document must meet, and both compilers (semantic → command
// drafts, v1 → v0) must keep. Every problem names where it is. Visual and plan checks (overlap, frame use, the critic)
// run later, on the compiled scene.
import { replayOccupancy } from './occupancy.ts';
import { parseSceneV1 } from './parse-v1.ts';
import { planHash } from './plan-hash.ts';
import type { Change, ObjectDefV1, ObjectRef, PartDef, SceneDocV1, StagedCommand, StagedNode } from './schema-v1.ts';

const VERSIONED = /^[a-z][\w-]*@\d+$/;
const REF = /^([\w-]+)(?:\.([a-z][\w-]*)(?:\[([\w-]+)\])?)?$/;

/** An object definition with everything it inherits, by the rules in schema-v1.ts; problems with the chain are said. */
export interface Resolved { def: ObjectDefV1; chain: string[] }

export function resolveDef(ref: string, library: Map<string, ObjectDefV1>, problems: string[], seen: string[] = []): Resolved | null {
  if (!VERSIONED.test(ref)) { problems.push(`"${ref}" is not a versioned reference (id@version).`); return null; }
  const own = library.get(ref);
  if (!own) { problems.push(`No library object ${ref}.`); return null; }
  if (seen.includes(ref)) { problems.push(`${ref} extends itself through ${seen.join(' → ')}.`); return null; }
  if (!own.extends) return { def: own, chain: [ref] };
  const base = resolveDef(own.extends, library, problems, [...seen, ref]);
  if (!base) return null;
  const b = base.def, where = `${ref} (extends ${own.extends})`;
  for (const [k, p] of Object.entries(own.params)) if (b.params[k] && b.params[k].type !== p.type) problems.push(`${where}: parameter ${k} changes type from ${b.params[k].type} to ${p.type}.`);
  if (b.states.some((st, i) => own.states[i] !== st)) problems.push(`${where}: its states must start with ${b.states.join(', ')} (got ${own.states.join(', ')}).`);
  for (const a of b.anchors) if (!own.anchors.includes(a)) problems.push(`${where}: anchor ${a} is inherited and cannot be removed.`);
  const parts: Record<string, PartDef> = { ...b.parts };
  for (const [k, p] of Object.entries(own.parts)) {
    const was = b.parts[k];
    if (was?.states && p.states && was.states.some((st, i) => p.states![i] !== st)) problems.push(`${where}: part ${k}'s states must start with ${was.states.join(', ')}.`);
    parts[k] = { ...was, ...p };
  }
  return {
    def: { ...own, params: { ...b.params, ...own.params }, states: own.states, parts, anchors: own.anchors, behaviours: [...new Set([...(b.behaviours ?? []), ...(own.behaviours ?? [])])] },
    chain: [ref, ...base.chain],
  };
}

/** Every problem with a v1 document, model output included: its shape first (parse-v1.ts), then its meaning. */
export function validateSceneV1(input: unknown, defs: ObjectDefV1[]): string[] {
  const parsed = parseSceneV1(input);
  if (!parsed.doc) return parsed.problems;
  try { return checkMeaning(parsed.doc, defs); } catch (e) { return [`The document could not be checked: ${(e as Error).message}.`]; }
}

function checkMeaning(doc: SceneDocV1, defs: ObjectDefV1[]): string[] {
  const p: string[] = [];
  const library = new Map(defs.map(d => [`${d.id}@${d.version}` as ObjectRef, d]));
  if (doc.version !== 1) p.push('version must be 1.');
  if (!doc.plan?.snapshot) p.push('plan.snapshot is missing.');
  else if (planHash(doc.plan.snapshot) !== doc.plan.hash) p.push(`plan.hash ${doc.plan.hash} does not match the snapshot (${planHash(doc.plan.snapshot)}).`);

  // One version of each object per scene: compiled scenes know objects by id.
  const versions = new Map<string, Set<string>>();
  for (const e of doc.semantic.entities) { const [id, v] = String(e.is).split('@'); versions.set(id, new Set([...(versions.get(id) ?? []), v ?? '?'])); }
  for (const [id, v] of versions) if (v.size > 1) p.push(`${id} is used at versions ${[...v].join(' and ')}: a scene uses one version of each object.`);

  // Entities and what they are.
  const entities = new Map<string, { def: ObjectDefV1 | null; params: Record<string, unknown>; chain: string[] }>();
  const isConnector = (id: string) => (entities.get(id)?.chain ?? []).some(ref => ref.startsWith('connector@'));
  const missingIds = new Set((doc.missing ?? []).map(m => m.id));
  for (const e of doc.semantic.entities) {
    if (entities.has(e.id)) p.push(`entity ${e.id}: the id is used twice.`);
    const r = resolveDef(e.is, library, p);
    const params = { ...Object.fromEntries(Object.entries(r?.def.params ?? {}).map(([k, d]) => [k, d.default])), ...(e.params ?? {}) };
    entities.set(e.id, { def: r?.def ?? null, params, chain: r?.chain ?? [] });
    if (!r) continue;
    for (const [k, v] of Object.entries(e.params ?? {})) {
      const d = r.def.params[k];
      if (!d) { p.push(`entity ${e.id}: ${e.is} has no parameter ${k}.`); continue; }
      const ok = d.type === 'items' ? Array.isArray(v) && v.every(i => i && typeof i === 'object' && typeof (i as { id: unknown }).id === 'string')
        : d.type === 'numbers' ? Array.isArray(v) && v.every(x => typeof x === 'number') : d.type === 'list' ? Array.isArray(v)
        : d.type === 'int' ? Number.isInteger(v) : d.type === 'number' ? typeof v === 'number' : d.type === 'bool' ? typeof v === 'boolean'
        : d.type === 'enum' ? d.values.includes(String(v)) : typeof v === 'string';
      if (!ok) p.push(`entity ${e.id}: parameter ${k} must be ${d.type}.`);
    }
    if (e.state && !r.def.states.includes(e.state)) p.push(`entity ${e.id}: state ${e.state} is not one of ${r.def.states.join(', ')}.`);
    if (e.standIn && !missingIds.has(e.standIn)) p.push(`entity ${e.id}: standIn "${e.standIn}" names no missing request.`);
  }

  /** A semantic ref (`list`, `list.part`, `list.slot[3]`, `list.item[v8]`): its entity and the part's definition, or a problem. */
  const resolve = (ref: string, where: string): { entity: string; part?: PartDef; partName?: string } | null => {
    const m = REF.exec(ref);
    const e = m ? entities.get(m[1]) : undefined;
    if (!m || !e) { p.push(`${where}: "${ref}" names no entity.`); return null; }
    if (!m[2]) return { entity: m[1] };
    // An entity whose object did not resolve has been reported once: its parts are not reported again.
    if (!e.def) return null;
    const part = e.def?.parts[m[2]];
    if (!part) { p.push(`${where}: ${m[1]} has no part ${m[2]}.`); return null; }
    if (part.indexed && m[3] === undefined) { p.push(`${where}: ${m[1]}.${m[2]} is indexed: say which, ${m[2]}[…].`); return null; }
    if (part.indexed?.kind === 'slot') {
      const items = e.params[part.indexed.count], cap = typeof e.params.capacity === 'number' && e.params.capacity > 0 ? e.params.capacity : Array.isArray(items) ? items.length : Number(items);
      if (!/^\d+$/.test(m[3]!) || Number(m[3]) >= cap) p.push(`${where}: ${m[1]} has slots 0–${cap - 1}; "${m[3]}" is not one.`);
    }
    if (part.indexed?.kind === 'item') {
      const items = e.params[part.indexed.from];
      if (!Array.isArray(items) || !items.some(i => (i as { id: string }).id === m[3])) p.push(`${where}: ${m[1]} has no item "${m[3]}".`);
    }
    return { entity: m[1], part, partName: m[2] };
  };
  const statesOf = (r: { entity: string; part?: PartDef }) => r.part ? r.part.states ?? [] : entities.get(r.entity)?.def?.states ?? [];

  const relations = new Set<string>();
  for (const r of doc.semantic.relations) {
    if (!r.id) p.push('Every relation needs an id.');
    else if (relations.has(r.id)) p.push(`relation ${r.id}: the id is used twice.`);
    relations.add(r.id);
    resolve(r.from, `relation ${r.id}`); resolve(r.to, `relation ${r.id}`);
  }

  // Beats and their changes.
  const changes = new Map<string, Change>(), beatIds = new Set<string>();
  for (const b of doc.semantic.beats) {
    if (beatIds.has(b.id)) p.push(`beat ${b.id}: the id is used twice.`);
    beatIds.add(b.id);
    if (b.at < 0 || b.at > doc.duration) p.push(`beat ${b.id}: ${b.at} s is outside the scene.`);
    b.changes.forEach((c, i) => {
      const where = `${b.id}.${i} (${c.op})`;
      changes.set(`${b.id}.${i}`, c);
      const refs = c.op === 'introduce' || c.op === 'remove' ? c.what : c.op === 'shift' ? c.what : c.op === 'swap' || c.op === 'compare' ? [c.a, c.b]
        : c.op === 'travel' ? [c.what, ...c.along] : c.op === 'quiet' ? c.except : c.op === 'transform' ? [c.from, c.to]
        : c.op === 'say' ? (c.about ? [c.about] : []) : c.op === 'move' ? [c.what, c.into ?? c.onto ?? c.to].filter((x): x is string => !!x) : [c.what];
      for (const ref of refs) resolve(ref, where);
      if (c.op === 'state') { const r = resolve(c.what, where); if (r && !statesOf(r).includes(c.to)) p.push(`${where}: "${c.to}" is not a state of ${c.what} (${statesOf(r).join(', ')}).`); }
      if (c.op === 'value') { const e = entities.get(c.what.split('.')[0]); const d = e?.def?.params[c.param]; if (!d || !('animatable' in d) || !d.animatable) p.push(`${where}: ${c.param} is not an animatable parameter of ${c.what}.`); }
      if (c.op === 'move' && [c.into, c.onto, c.to].filter(Boolean).length !== 1) p.push(`${where}: a move names exactly one of into, onto, to.`);
      if (c.op === 'say' && !c.text.trim()) p.push(`${where}: say has no words.`);
    });
  }

  // Staging: nodes, what they show, and coverage.
  const staged = new Map<string, StagedNode>(), shownEntities = new Set<string>(), shownSays = new Set<string>(), shownRelations = new Set<string>();
  const walk = (list: StagedNode[]) => {
    for (const n of list) {
      if (staged.has(n.id)) p.push(`staged ${n.id}: the id is used twice.`);
      staged.set(n.id, n);
      const where = `staged ${n.id}`;
      if (n.kind === 'object') {
        const r = resolve(n.of, where);
        if (r && isConnector(r.entity)) p.push(`${where}: ${r.entity} is a connector: it is shown by a link drawn as it ("as": "${r.entity}"), not as an object.`);
        else if (r) shownEntities.add(r.entity);
      }
      if (n.kind === 'text') { const c = changes.get(n.of); if (!c || c.op !== 'say') p.push(`${where}: of "${n.of}" is not a say change.`); else shownSays.add(n.of); }
      if (n.kind === 'link') {
        if (!relations.has(n.of)) p.push(`${where}: of "${n.of}" names no relation.`); else shownRelations.add(n.of);
        if (n.as !== undefined) { if (!entities.has(n.as)) p.push(`${where}: as "${n.as}" names no entity.`); else if (!isConnector(n.as)) p.push(`${where}: as "${n.as}" is not a connector.`); else shownEntities.add(n.as); }
      }
      if (n.kind === 'custom' && !missingIds.has(n.missing)) p.push(`${where}: missing "${n.missing}" names no missing request.`);
      if (n.kind !== 'link') for (const r of n.shows ?? []) { if (!relations.has(r)) p.push(`${where}: shows "${r}", which is no relation.`); else shownRelations.add(r); }
      if (n.children) walk(n.children);
    }
  };
  walk(doc.staging.nodes);
  // A node's `shows` must be made true by what it holds: never asserted.
  const parentOf = new Map<string, string>(), byEntity = new Map<string, string>();
  const index = (list: StagedNode[], up?: string) => { for (const n of list) { if (up) parentOf.set(n.id, up); if (n.kind === 'object' && !n.of.includes('.')) byEntity.set(n.of, n.id); if (n.children) index(n.children, n.id); } };
  index(doc.staging.nodes);
  const under = (node: string, holder: string) => { for (let q = parentOf.get(node); q; q = parentOf.get(q)) if (q === holder) return true; return false; };
  const relById = new Map(doc.semantic.relations.map(r => [r.id, r]));
  for (const n of staged.values()) {
    if (n.kind === 'link') continue;
    for (const id of n.shows ?? []) {
      const r = relById.get(id);
      if (!r) continue;
      const a = byEntity.get(r.from.split('.')[0]), b = byEntity.get(r.to.split('.')[0]), where = `staged ${n.id} shows ${id} (${r.kind})`;
      const kids = (n.children ?? []).map(k => k.id);
      if (r.kind === 'becomes') p.push(`${where}: a becomes is shown by its transform change, not by arrangement.`);
      else if (r.kind === 'contains' || r.kind === 'partOf' || r.kind === 'labels') {
        const inner = r.kind === 'contains' ? b : a;
        if (!inner || !(under(inner, n.id))) p.push(`${where}: ${inner ?? r.to} is not held by ${n.id}.`);
      } else if (r.kind === 'precedes') {
        if (!a || !b || !kids.includes(a) || !kids.includes(b)) p.push(`${where}: both must be children of ${n.id}.`);
        else if (kids.indexOf(a) > kids.indexOf(b)) p.push(`${where}: ${a} comes after ${b} in ${n.id}'s order.`);
      } else if (!a || !b || !under(a, n.id) || !under(b, n.id)) p.push(`${where}: both must be held by ${n.id}.`);
    }
  }
  for (const r of doc.semantic.relations) if (r.kind === 'becomes' && [...changes.values()].some(c => c.op === 'transform' && c.from === r.from && c.to === r.to)) shownRelations.add(r.id);
  const offstage = new Set((doc.staging.offstage ?? []).map(o => o.entity));
  for (const id of entities.keys()) if (!shownEntities.has(id) && !offstage.has(id)) p.push(`entity ${id} is neither shown by a staged object nor listed off-stage.`);
  for (const [ref, c] of changes) if (c.op === 'say' && !shownSays.has(ref)) p.push(`${ref}: the words "${c.text}" are shown by no staged text.`);
  for (const r of relations) if (!shownRelations.has(r)) p.push(`relation ${r} is shown by no link and no node's shows.`);
  for (const n of staged.values()) if (n.kind === 'link') for (const end of [n.from, n.to]) if (!staged.has(end.split('.')[0])) p.push(`staged ${n.id}: ${end} is no staged node.`);

  /** A staged target (`bars`, `bars.slot[3]`): the staged node and, through its `of`, the semantic ref it means. */
  /**
   * A staged target (`bars`, `bars.slot[3]`, `bars.item[v8]`, `bars.top` for anchors): the staged node, and through its
   * `of` the semantic ref it means, resolved so an out-of-range slot or unknown item or part is a problem wherever it is
   * used. A suffix on a node that shows no entity (text, group, link) is a problem too.
   */
  const target = (t: string, where: string, anchor = false) => {
    const [id, ...rest] = t.split('.');
    const n = staged.get(id);
    if (!n) { p.push(`${where}: "${id}" is no staged node.`); return null; }
    if (!rest.length) return { node: n, semantic: n.kind === 'object' ? n.of : n.kind === 'link' ? n.as : undefined };
    if (n.kind !== 'object') { if (!anchor) p.push(`${where}: "${t}": ${id} is a ${n.kind}, it has no parts.`); return { node: n, semantic: undefined }; }
    const suffix = rest.join('.');
    if (anchor) {
      const a = entities.get(n.of.split('.')[0])?.def?.anchors ?? ['center'];
      if (!a.includes(suffix)) p.push(`${where}: ${id} has no anchor "${suffix}" (it has: ${a.join(', ')}).`);
      return { node: n, semantic: n.of };
    }
    const semantic = `${n.of}.${suffix}`;
    return resolve(semantic, where) ? { node: n, semantic } : { node: n, semantic: undefined };
  };
  /** What a staged target means in the semantic layer: an entity ref for objects, the change for text, the relation for links (the connector entity, for a link drawn as one). */
  const meaning = (t: string) => {
    const [id, ...rest] = t.split('.');
    const n = staged.get(id);
    if (!n) return undefined;
    if (n.kind === 'object') return rest.length ? `${n.of}.${rest.join('.')}` : n.of;
    return n.kind === 'link' ? n.as ?? n.of : n.kind === 'text' ? n.of : undefined;
  };
  /** Whether a target is, or holds, a semantic ref (a staged node holding the entity counts: its stagger brings it on). */
  const covers = (t: string, ref: string) => {
    const m = meaning(t);
    if (m === ref) return true;
    const holder = staged.get(t.split('.')[0]), entity = byEntity.get(ref.split('.')[0]);
    if (!ref.includes('.') && holder && entity && (entity === holder.id || under(entity, holder.id))) return true;
    const link = holder?.kind === 'link' ? relById.get(holder.of) : undefined;
    return !!link && (link.from.split('.')[0] === ref.split('.')[0] || link.to.split('.')[0] === ref.split('.')[0]);
  };
  const describe = (c: Change) => c.op === 'swap' || c.op === 'compare' ? `${c.op} ${c.a} ↔ ${c.b}` : c.op === 'transform' ? `transform ${c.from} → ${c.to}` : c.op === 'say' ? `say "${c.text}"` : c.op === 'quiet' ? 'quiet' : `${c.op} ${'what' in c ? (Array.isArray(c.what) ? c.what.join(', ') : c.what) : ''}`;
  /** Null when the command can show the change; else what is wrong. The verbs each change can be shown by, on what. */
  const shows = (c: StagedCommand, ch: Change): string | null => {
    const v = c.verb, on = (ref: string) => covers(c.target, ref), allow = (verbs: string[]) => verbs.includes(v) ? null : `a ${v} cannot show a ${ch.op} (it is shown by ${verbs.join(' / ')})`;
    switch (ch.op) {
      case 'introduce': return allow(['appear']) ?? (ch.what.some(on) ? null : `${c.target} is none of ${ch.what.join(', ')} and holds none of them`);
      case 'remove': return allow(['vanish', 'fade']) ?? (ch.what.some(on) ? null : `${c.target} is not ${ch.what.join(', ')}`);
      case 'state': return allow(['set']) ?? (meaning(c.target) === ch.what && c.verb === 'set' && c.to === ch.to ? null : `it sets ${c.target} to "${c.verb === 'set' ? c.to : ''}", not ${ch.what} to "${ch.to}"`);
      case 'value': return allow(['value']) ?? (meaning(c.target) === ch.what && c.verb === 'value' && c.param === ch.param && c.to === ch.to ? null : `it is not ${ch.what}.${ch.param} to ${ch.to}`);
      case 'move': return allow(['move']) ?? (meaning(c.target) === ch.what ? null : `it moves ${c.target}, not ${ch.what}`);
      case 'compare': return allow(['set', 'highlight', 'unhighlight', 'focus']) ?? ([ch.a, ch.b].some(r => meaning(c.target) === r) ? null : `${c.target} is neither ${ch.a} nor ${ch.b}`);
      case 'swap': {
        if (c.verb !== 'swap') return allow(['swap']);
        const pair = [meaning(c.target), meaning(c.with)].sort().join(' '), want = [ch.a, ch.b].sort().join(' ');
        return pair === want ? null : `it swaps ${c.target} ↔ ${c.with}, not ${ch.a} ↔ ${ch.b}`;
      }
      case 'shift': {
        if (c.verb !== 'shift') return allow(['shift']);
        return c.by === ch.by && c.slots.map(meaning).join(' ') === ch.what.join(' ') ? null : `it shifts ${c.slots.join(', ')} by ${c.by}, not ${ch.what.join(', ')} by ${ch.by}`;
      }
      case 'travel': return allow(['move', 'flow', 'trace']) ?? (v === 'move' && meaning(c.target) !== ch.what ? `it moves ${c.target}, not ${ch.what}` : null);
      case 'emphasize': return allow(['highlight', 'focus']) ?? (meaning(c.target) === ch.what ? null : `it is on ${c.target}, not ${ch.what}`);
      case 'quiet': return allow(['dim', 'fade']);
      // An explode reveals what the node it pulls apart holds.
      case 'reveal': return allow(['focus', 'camera', 'explode']) ?? (v === 'camera' || meaning(c.target) === ch.what || (v === 'explode' && on(ch.what)) ? null : `it is on ${c.target}, not ${ch.what}`);
      case 'transform': return allow(['vanish', 'appear']) ?? ((v === 'vanish' ? on(ch.from) : on(ch.to)) ? null : `a ${v} for a transform must be on ${v === 'vanish' ? ch.from : ch.to}`);
      case 'say': {
        const n = staged.get(c.target);
        return allow(['appear', 'write']) ?? (n?.kind === 'text' && changes.get(n.of) === ch ? null : `${c.target} is not the text that shows these words`);
      }
    }
  };
  const realized = new Set<string>();
  doc.staging.timeline.forEach((c: StagedCommand, i) => {
    const where = `timeline[${i}] (${c.verb} ${c.target})`;
    if (c.at < 0 || c.at > doc.duration) p.push(`${where}: ${c.at} s is outside the scene.`);
    const hasRealizes = Array.isArray(c.realizes) && c.realizes.length > 0, hasPresentation = !!c.presentation?.kind && !!c.presentation?.why;
    if (hasRealizes === hasPresentation) p.push(`${where}: a command either realizes changes or states a presentation purpose (kind and why), not ${hasRealizes ? 'both' : 'neither'}.`);
    for (const ref of c.realizes ?? []) {
      const change = changes.get(ref);
      if (!change) { p.push(`${where}: realizes ${ref}, which is no change.`); continue; }
      const why = shows(c, change);
      if (why) p.push(`${where}: realizes ${ref} (${describe(change)}), but ${why}.`); else realized.add(ref);
    }
    if (c.verb === 'camera') return;
    if (c.verb === 'trace') { for (const a of c.through) target(a, where, true); return; }
    const t = target(c.target, where);
    if (c.verb === 'set' && t?.semantic) { const r = resolve(t.semantic, where); if (r && !statesOf(r).includes(c.to)) p.push(`${where}: "${c.to}" is not a state of ${c.target} (${statesOf(r).join(', ')}).`); }
    if (c.verb === 'swap') { const w = target(c.with, where); if (w && t && w.node.id !== t.node.id) p.push(`${where}: swap exchanges slots of one staged sequence.`); }
    if (c.verb === 'value' && t?.semantic) { const e = entities.get(t.semantic.split('.')[0]); const d = e?.def?.params[c.param]; if (!d || !('animatable' in d) || !d.animatable) p.push(`${where}: ${c.param} is not animatable.`); }
    if (c.verb === 'dim') for (const e of c.except) target(e, where);
    if (c.verb === 'shift') for (const sl of c.slots) { const x = target(sl, where); if (x && t && x.node.id !== t.node.id) p.push(`${where}: shift moves slots of the sequence it targets.`); }
    if (c.verb === 'move' && typeof c.to === 'string') target(c.to, where, true);
    if (c.verb === 'explode' && t && (t.node.kind === 'link' || t.node.layout?.type !== 'exploded')) p.push(`${where}: explode pulls apart an exploded layout; ${t.node.id} has ${t.node.kind !== 'link' && t.node.layout ? `a ${t.node.layout.type} layout` : 'none'}.`);
    if (c.verb === 'follow' && c.until !== undefined && !(c.until > c.at && c.until <= doc.duration)) p.push(`${where}: follow until ${c.until} s must be after ${c.at} s and within the scene.`);
    if (c.verb === 'flow' && t && t.node.kind !== 'link') p.push(`${where}: flow runs along a staged link; ${t.node.id} is a ${t.node.kind}.`);
  });
  // A path layout runs through anchors of other staged nodes.
  for (const n of staged.values()) if (n.kind !== 'link' && n.layout?.type === 'path') for (const a of n.layout.through) {
    if (a.split('.')[0] === n.id || under(a.split('.')[0], n.id)) p.push(`staged ${n.id}: its path runs through ${a}, which it lays out itself.`);
    else target(a, `staged ${n.id} path`, true);
  }
  for (const ref of changes.keys()) if (!realized.has(ref) && changes.get(ref)!.op !== 'say') p.push(`${ref} (${changes.get(ref)!.op}) is realized by no command.`);
  for (const ref of changes.keys()) if (changes.get(ref)!.op === 'say' && !realized.has(ref)) p.push(`${ref}: the words are shown, but no command brings them on (appear realizing ${ref}).`);

  p.push(...replayOccupancy(doc).problems);
  // One root cause, one line: the same problem found from several places is said once.
  return [...new Set(p)];
}
