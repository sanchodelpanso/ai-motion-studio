// The semantic → staging draft compiler: from a semantic layer and a presentation profile, a default staging that
// `validateSceneV1` accepts. Every semantic change becomes default commands with `realizes` filled in, timed inside
// its beat; the writer then owns the result (adjusts timing, layout and command choice, keeping or deliberately
// remapping the references). What it cannot stage well is said in `notes`, never hidden.
//
// Default staging: one staged node per entity, its id the entity's; entities nested by `contains` / `partOf` and a
// label under what it `labels`; the top-level ones side by side in a stage group, ordered by `precedes`; words placed
// by purpose; a link per connects / flowsTo / pointsTo relation, shown once both its ends are. Things a change brings
// on (introduce, the result of a transform) start hidden. Every command falls inside its beat's window.
import { resolveDef } from './validate-v1.ts';
import type { Beat, Change, ChangeRef, ObjectDefV1, ObjectRef, PartDef, PresentationProfile, Semantic, StagedCommand, StagedNode, Staging } from './schema-v1.ts';
import type { Ease, Vec } from './types.ts';

/** Seconds between a beat's changes, at most; a crowded beat gets less, never more than its window allows. */
const STEP_MAX = 0.45;
const LINKED = new Set(['connects', 'flowsTo', 'pointsTo']);
const WORDS_AT: Record<string, Vec> = { heading: [800, 120], label: [800, 820], caption: [800, 860], callout: [800, 780] };
const r2 = (x: number) => Math.round(x * 100) / 100;

export interface Draft { staging: Staging; notes: string[] }

/** Typed command constructors: every command the draft makes has the shape its verb requires. */
type Base = { at: number; realizes: [ChangeRef, ...ChangeRef[]]; dur?: number; ease?: Ease };
const cmd = {
  appear: (b: Base, target: string, stagger?: number): StagedCommand => ({ ...b, verb: 'appear', target, ...(stagger !== undefined && { stagger }) }),
  vanish: (b: Base, target: string): StagedCommand => ({ ...b, verb: 'vanish', target }),
  set: (b: Base, target: string, to: string): StagedCommand => ({ ...b, verb: 'set', target, to }),
  value: (b: Base, target: string, param: string, to: number): StagedCommand => ({ ...b, verb: 'value', target, param, to }),
  move: (b: Base, target: string, to: string): StagedCommand => ({ ...b, verb: 'move', target, to }),
  highlight: (b: Base, target: string, on: boolean): StagedCommand => ({ ...b, verb: on ? 'highlight' : 'unhighlight', target }),
  focus: (b: Base, target: string): StagedCommand => ({ ...b, verb: 'focus', target }),
  swap: (b: Base, target: string, other: string): StagedCommand => ({ ...b, verb: 'swap', target, with: other, hop: true }),
  shift: (b: Base, target: string, slots: string[], by: number): StagedCommand => ({ ...b, verb: 'shift', target, slots, by }),
  dim: (b: Base, target: string, except: string[]): StagedCommand => ({ ...b, verb: 'dim', target, except }),
};

export function draftStaging(semantic: Semantic, profile: PresentationProfile, defs: ObjectDefV1[], duration: number): Draft {
  const notes: string[] = [], library = new Map(defs.map(d => [`${d.id}@${d.version}` as ObjectRef, d]));
  const def = new Map(semantic.entities.map(e => [e.id, resolveDef(e.is, library, notes)?.def ?? null]));
  const entityOf = (ref: string) => ref.split('.')[0];
  const whole = (ref: string) => !ref.includes('.');

  // Who holds whom: contains / partOf, and a label under what it labels. The holder shows the relation.
  const parent = new Map<string, string>(), heldBy = new Map<string, string>();
  for (const r of semantic.relations) {
    const [outer, inner] = r.kind === 'contains' ? [r.from, r.to] : r.kind === 'partOf' ? [r.to, r.from] : r.kind === 'labels' ? [r.to, r.from] : [null, null];
    if (!outer || !inner || !whole(outer) || !whole(inner)) continue;
    if (parent.has(inner)) { notes.push(`${inner} is held by both ${parent.get(inner)} and ${outer}: staged under ${parent.get(inner)}; relation ${r.id} needs the writer.`); continue; }
    parent.set(inner, outer); heldBy.set(inner, r.id);
  }
  // Hidden at first: whatever a change brings on.
  const broughtOn = new Set(semantic.beats.flatMap(b => b.changes.flatMap(c => c.op === 'introduce' ? c.what.filter(whole) : c.op === 'transform' && whole(c.to) ? [c.to] : [])));

  // Siblings ordered by `precedes` where both are siblings (a stable topological order), else as the entities are listed.
  const order = (ids: string[]) => {
    const before = semantic.relations.filter(r => r.kind === 'precedes' && ids.includes(r.from) && ids.includes(r.to));
    const out: string[] = [], left = [...ids];
    while (left.length) {
      const next = left.find(id => !before.some(r => r.to === id && left.includes(r.from)));
      if (!next) { notes.push(`precedes relations among ${left.join(', ')} form a cycle: left as listed.`); out.push(...left); break; }
      out.push(next); left.splice(left.indexOf(next), 1);
    }
    return out;
  };
  const nodeOf = (id: string): StagedNode => {
    const kids = order(semantic.entities.filter(e => parent.get(e.id) === id).map(e => e.id)).map(nodeOf);
    const shows = kids.map(k => heldBy.get(k.id)!).filter(Boolean);
    return { kind: 'object', id, of: id, at: [0, 0], ...(broughtOn.has(id) && { shown: false }), ...(kids.length && { children: kids, layout: { type: 'row', gap: 60 } }), ...(shows.length && { shows }) };
  };
  const topIds = order(semantic.entities.filter(e => !parent.has(e.id)).map(e => e.id));
  // Arrangement relations claimed only where the arrangement makes them true: precedes as ordered, compares when the
  // two stand next to each other. Becomes is shown by its transform change; anything else is left to the writer.
  const claims: string[] = [];
  for (const r of semantic.relations) {
    if (r.kind === 'precedes' && whole(r.from) && whole(r.to)) {
      const i = topIds.indexOf(r.from), j = topIds.indexOf(r.to);
      if (i >= 0 && j >= 0 && i < j) claims.push(r.id); else if (!(parent.get(r.from) && parent.get(r.from) === parent.get(r.to))) notes.push(`precedes ${r.id} (${r.from} → ${r.to}) is not shown by arrangement: the writer stages it.`);
    }
  }
  // Nested siblings ordered by precedes show it through their holder.
  const nodes: StagedNode[] = [{ kind: 'group', id: 'stage', at: [800, 470], layout: { type: 'row', gap: 120 }, children: topIds.map(nodeOf), ...(claims.length && { shows: claims }) }];
  const addNestedPrecedes = (list: StagedNode[]) => { for (const n of list) { const kids = (n.children ?? []).map(k => k.id); for (const r of semantic.relations) if (r.kind === 'precedes' && kids.includes(r.from) && kids.includes(r.to) && kids.indexOf(r.from) < kids.indexOf(r.to) && n.kind !== 'link') n.shows = [...(n.shows ?? []), r.id]; if (n.children) addNestedPrecedes(n.children); } };
  addNestedPrecedes(nodes[0].children!);
  // Compares: claimed by whichever node holds the two side by side (the stage, or a container), else left to the writer.
  const findHolder = (list: StagedNode[], holder: StagedNode, a: string, b: string): StagedNode | null => {
    const kids = list.map(k => k.id), i = kids.indexOf(a), j = kids.indexOf(b);
    if (i >= 0 && j >= 0) return Math.abs(i - j) === 1 ? holder : null;
    for (const k of list) { const found = k.children ? findHolder(k.children, k, a, b) : null; if (found) return found; }
    return null;
  };
  for (const r of semantic.relations) {
    if (r.kind !== 'compares') continue;
    const holder = findHolder(nodes[0].children!, nodes[0], entityOf(r.from), entityOf(r.to));
    if (holder && holder.kind !== 'link') holder.shows = [...(holder.shows ?? []), r.id];
    else notes.push(`compares ${r.id} (${r.from}, ${r.to}): the two are not side by side, the writer stages it.`);
  }

  // Words: each `say` once, placed by purpose, stacked when several share one.
  const placed = new Map<string, number>();
  semantic.beats.forEach(b => b.changes.forEach((c, i) => {
    if (c.op !== 'say') return;
    const n = placed.get(c.purpose) ?? 0;
    placed.set(c.purpose, n + 1);
    const [x, y] = WORDS_AT[c.purpose];
    nodes.push({ kind: 'text', id: `words-${b.id}-${i}`, of: `${b.id}.${i}`, role: c.purpose === 'heading' ? 'title' : c.purpose === 'caption' ? 'note' : 'label', at: [x, y + (c.purpose === 'heading' ? 60 : -40) * n], shown: false });
  }));

  // Commands: each beat's changes spread inside its window, never past the next beat.
  const partOf = (ref: string): PartDef | undefined => { const m = /^([\w-]+)\.([a-z][\w-]*)/.exec(ref); return m ? def.get(m[1])?.parts[m[2]] : undefined; };
  const timeline: StagedCommand[] = [];
  /** When each whole entity first becomes visible, and by which change: a link waits for both its ends. */
  const visibleAt = new Map<string, { at: number; by: ChangeRef }>();
  for (const e of semantic.entities) if (!broughtOn.has(e.id)) visibleAt.set(e.id, { at: 0, by: '' as ChangeRef });
  const beats = [...semantic.beats].sort((a, b) => a.at - b.at);
  beats.forEach((b: Beat, bi) => {
    const end = beats[bi + 1]?.at ?? duration, window = Math.max(0.05, end - b.at);
    const n = Math.max(1, b.changes.length), step = Math.min(STEP_MAX, (window * 0.9) / n);
    if ((window * 0.9) / n < 0.12) notes.push(`beat ${b.id} is crowded: ${b.changes.length} changes in ${window.toFixed(2)} s, ${(step * 1000).toFixed(0)} ms apart.`);
    const slot = (i: number, frac = 0) => r2(b.at + i * step + frac * step);
    b.changes.forEach((c: Change, i) => {
      const realizes: [ChangeRef] = [`${b.id}.${i}`], base = (frac = 0): Base => ({ at: slot(i, frac), realizes, dur: r2(Math.min(0.6, step * 0.85)) });
      switch (c.op) {
        case 'introduce': {
          const ids = c.what.filter(whole), roots = ids.filter(id => !ids.includes(parent.get(id) ?? ''));
          roots.forEach((id, k) => timeline.push(cmd.appear(base((k / roots.length) * 0.5), id, c.order === 'together' ? undefined : c.order === 'one-by-one' ? 0.25 : 0.1)));
          const shownAll = (id: string): string[] => [id, ...semantic.entities.filter(e => parent.get(e.id) === id).flatMap(e => shownAll(e.id))];
          for (const id of roots.flatMap(shownAll)) if (!visibleAt.has(id)) visibleAt.set(id, { at: slot(i), by: realizes[0] });
          break;
        }
        case 'remove': c.what.forEach(w => timeline.push(cmd.vanish(base(), w))); break;
        case 'state': timeline.push(cmd.set(base(), c.what, c.to)); break;
        case 'value': timeline.push(cmd.value(base(), c.what, c.param, c.to)); break;
        case 'move': {
          const dest = c.into ?? c.onto ?? c.to!, a = def.get(entityOf(dest))?.anchors ?? ['center'];
          timeline.push(cmd.move(base(), c.what, `${entityOf(dest)}.${c.into && a.includes('inside') ? 'inside' : c.onto && a.includes('top') ? 'top' : 'center'}`));
          break;
        }
        case 'compare':
          // On the two compared: their "compared" state if they have one, else a highlight; back before the next change.
          for (const ref of [c.a, c.b]) {
            const states = partOf(ref)?.states ?? def.get(entityOf(ref))?.states ?? [];
            const has = states.includes('compared');
            timeline.push(has ? cmd.set(base(), ref, 'compared') : cmd.highlight(base(), ref, true));
            timeline.push(has ? cmd.set(base(0.9), ref, states[0]) : cmd.highlight(base(0.9), ref, false));
          }
          break;
        case 'swap': timeline.push(cmd.swap(base(0.1), c.a, c.b)); break;
        case 'shift': timeline.push(cmd.shift(base(), entityOf(c.what[0]), c.what, c.by)); break;
        case 'travel': c.along.forEach((stop, k) => timeline.push({ ...cmd.move(base(k / c.along.length), c.what, `${entityOf(stop)}.center`), dur: r2(step / c.along.length) })); break;
        case 'emphasize': timeline.push(c.how === 'focus' ? cmd.focus(base(), c.what) : cmd.highlight(base(), c.what, true)); break;
        case 'quiet': timeline.push(cmd.dim(base(), 'stage', [...new Set(c.except.map(entityOf))])); break;
        case 'reveal': timeline.push(cmd.focus(base(), c.what)); break;
        case 'transform':
          timeline.push(cmd.vanish(base(), c.from), cmd.appear(base(0.3), c.to));
          if (whole(c.to) && !visibleAt.has(c.to)) visibleAt.set(c.to, { at: slot(i, 0.3), by: realizes[0] });
          break;
        case 'say': timeline.push(cmd.appear(base(), `words-${b.id}-${i}`)); break;
      }
    });
  });

  // Links: shown from the start when both ends are, else brought on once, when the later end has come on.
  for (const r of semantic.relations) {
    if (!LINKED.has(r.kind)) continue;
    const from = entityOf(r.from), to = entityOf(r.to);
    const side = (id: string, s: 'left' | 'right') => `${id}.${(def.get(id)?.anchors ?? []).includes(s) ? s : 'center'}`;
    const a = visibleAt.get(from), b = visibleAt.get(to);
    const atStart = a?.at === 0 && !a.by && b?.at === 0 && !b.by;
    nodes.push({ kind: 'link', id: `link-${r.id}`, of: r.id, from: side(from, 'right'), to: side(to, 'left'), ...(!atStart && { shown: false }) });
    if (atStart) continue;
    if (!a || !b) { notes.push(`link for ${r.id}: ${!a ? from : to} never comes on, so neither does the link.`); continue; }
    const later = a.at >= b.at ? a : b;
    // At the moment the later end comes on: inside that change's beat, realizing the change that brought it.
    if (later.by) timeline.push(cmd.appear({ at: later.at, realizes: [later.by] }, `link-${r.id}`));
  }
  timeline.sort((x, y) => x.at - y.at);
  return { staging: { profile, nodes, timeline }, notes };
}
