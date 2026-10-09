// Which item occupies which slot, beat by beat, replayed from the starting order through every swap and shift: the v1
// occupancy check (a removed item empties its slot). A sequence has `capacity` slots when its entity says so, else one per item; items fill slots 0… in
// order at the start; empty slots hold null. Every operation is checked before it is applied (a failed one changes
// nothing): slots exist, belong to one sequence, a shift's run is contiguous and ascending, its destinations are in
// range and empty or vacated by the run. A compare must agree with the values its slots hold; an item marked "sorted"
// must sit where its value belongs in sorted order (equal values are interchangeable).
import type { Item, SceneDocV1 } from './schema-v1.ts';

const SLOT = /^([\w-]+)\.slot\[(-?\d+)\]$/, ITEM = /^([\w-]+)\.item\[([\w-]+)\]$/;

export interface Occupancy { problems: string[]; final: Record<string, (string | null)[]> }

export function replayOccupancy(doc: SceneDocV1): Occupancy {
  const problems: string[] = [], slots: Record<string, (string | null)[]> = {}, items: Record<string, Map<string, Item>> = {};
  for (const e of doc.semantic.entities) {
    const list = e.params?.items as Item[] | undefined;
    if (!Array.isArray(list)) continue;
    const capacity = typeof e.params?.capacity === 'number' ? e.params.capacity : list.length;
    if (capacity < list.length) problems.push(`${e.id}: capacity ${capacity} is less than its ${list.length} items.`);
    const ids = list.map(i => i.id);
    if (new Set(ids).size !== ids.length) problems.push(`${e.id}: item ids repeat (${ids.join(', ')}).`);
    slots[e.id] = Array.from({ length: Math.max(capacity, list.length) }, (_, i) => ids[i] ?? null);
    items[e.id] = new Map(list.map(i => [i.id, i]));
  }

  /** A slot ref resolved, or a problem said and null. */
  const slot = (ref: string, where: string) => {
    const m = SLOT.exec(ref);
    if (!m) { problems.push(`${where}: "${ref}" is not a slot (list.slot[n]).`); return null; }
    const list = m[1], i = Number(m[2]);
    if (!slots[list]) { problems.push(`${where}: "${list}" is not a sequence with items.`); return null; }
    if (i < 0 || i >= slots[list].length) { problems.push(`${where}: slot ${i} is outside ${list}'s ${slots[list].length} slots.`); return null; }
    return { list, i };
  };
  const item = (ref: string, where: string) => {
    const m = ITEM.exec(ref);
    if (!m) return null;
    if (!items[m[1]]) { problems.push(`${where}: "${m[1]}" is not a sequence with items.`); return null; }
    if (!items[m[1]].has(m[2])) { problems.push(`${where}: ${m[1]} has no item "${m[2]}".`); return null; }
    return { list: m[1], id: m[2] };
  };
  const value = (list: string, id: string | null) => (id === null ? undefined : items[list].get(id)?.value);

  for (const beat of doc.semantic.beats) beat.changes.forEach((c, k) => {
    const where = `${beat.id}.${k}`;
    if (c.op === 'swap') {
      const a = slot(c.a, where), b = slot(c.b, where);
      if (!a || !b) return;
      if (a.list !== b.list) { problems.push(`${where}: swap across sequences (${a.list}, ${b.list}): move items between sequences instead.`); return; }
      const s = slots[a.list];
      [s[a.i], s[b.i]] = [s[b.i], s[a.i]];
    } else if (c.op === 'shift') {
      const run = c.what.map(r => slot(r, where));
      if (!run.length || run.some(x => !x)) return;
      const list = run[0]!.list, idx = run.map(x => x!.i);
      if (run.some(x => x!.list !== list)) { problems.push(`${where}: a shift moves slots of one sequence.`); return; }
      if (idx.some((v, j) => j > 0 && v !== idx[j - 1] + 1)) { problems.push(`${where}: a shift moves a contiguous run of slots in ascending order (got ${idx.join(', ')}).`); return; }
      if (!Number.isInteger(c.by) || c.by === 0) { problems.push(`${where}: shift by must be a non-zero whole number.`); return; }
      const s = slots[list], inRun = new Set(idx);
      for (const i of idx) {
        const to = i + c.by;
        if (to < 0 || to >= s.length) { problems.push(`${where}: shifting slot ${i} by ${c.by} leaves ${list}'s ${s.length} slots.`); return; }
        if (!inRun.has(to) && s[to] !== null) { problems.push(`${where}: shifting slot ${i} by ${c.by} lands on slot ${to}, held by ${s[to]}: shift that one too, or empty it first.`); return; }
      }
      const moved = idx.map(i => s[i]);
      for (const i of idx) s[i] = null;
      idx.forEach((i, j) => { s[i + c.by] = moved[j]; });
    } else if (c.op === 'remove') {
      // An item removed from a sequence leaves its slot empty.
      for (const ref of c.what) {
        const it = item(ref, where);
        if (!it) continue;
        const at = slots[it.list].indexOf(it.id);
        if (at < 0) problems.push(`${where}: ${it.id} is in no slot of ${it.list} to remove.`); else slots[it.list][at] = null;
      }
    } else if (c.op === 'compare') {
      const a = slot(c.a, where) ?? item(c.a, where), b = slot(c.b, where) ?? item(c.b, where);
      if (!a || !b) return;
      const va = 'i' in a ? value(a.list, slots[a.list][a.i]) : value(a.list, a.id), vb = 'i' in b ? value(b.list, slots[b.list][b.i]) : value(b.list, b.id);
      if (va === undefined || vb === undefined) { problems.push(`${where}: compare reads an empty slot.`); return; }
      if (c.result === 'greater' || c.result === 'less' || c.result === 'equal') {
        if (typeof va !== 'number' || typeof vb !== 'number') { problems.push(`${where}: compare ${c.result} needs numeric values (${va}, ${vb}).`); return; }
        const actual = va > vb ? 'greater' : va < vb ? 'less' : 'equal';
        if (actual !== c.result) problems.push(`${where}: compare says ${c.result}, but the values are ${va} and ${vb}.`);
      }
    } else if (c.op === 'state' && ITEM.test(c.what)) {
      const it = item(c.what, where);
      if (!it || c.to !== 'sorted') return;
      const s = slots[it.list], at = s.indexOf(it.id);
      if (at < 0) { problems.push(`${where}: ${it.id} is in no slot of ${it.list}.`); return; }
      const sorted = s.filter((x): x is string => x !== null).map(x => value(it.list, x)).sort((p, q) => Number(p) - Number(q));
      if (sorted[at] !== value(it.list, it.id)) problems.push(`${where}: ${it.id} (${value(it.list, it.id)}) is marked sorted in slot ${at}, where ${sorted[at]} belongs.`);
    } else if (c.op === 'state' && SLOT.test(c.what)) slot(c.what, where);
  });
  return { problems, final: slots };
}
