// Voice sync (docs/vo-sync-plan.md): every animation of a drawn scene lands on the word that names it.
// tools/look2d/events.ts finds a drawing's events (each window the motion kit's time helpers are asked about on the
// scene's own clock) and groups them into moments; a moment is anchored to a word; solveSync moves each moment onto its
// word and fits its length to the room before the next; bakeSync writes the windows into the scene's code as the table
// the kit reads (__sync in ANIMATIC_KIT, src/storyboard/animatic.ts). Nothing here changes how fast anything plays.
import { speakable } from '../voice/script.ts';

/** One window the drawing's time helpers are asked about, in scene seconds of the drawing as drawn. */
export interface SyncEvent {
  /** eventKey(from, to): the key the kit looks the window up by. */
  key: string;
  from: number;
  to: number;
  /** From the code: the call, variable or property it is under ('marketShareCard.in', 'camera'). */
  name: string;
  /** The comment over the line it is on, if any. */
  note?: string;
  /** Its line in the scene's own code (1-based). */
  line: number;
  moment: string;
}
/** Events that start together or run into each other: they move as one. */
export interface SyncMoment { id: string; from: number; to: number; events: string[]; name: string }
export interface SyncAnchor {
  moment: string;
  /** The narration part, and the word in its text (counted on spaces, from 0). */
  part: string;
  word: number;
  /** The word itself, to find it again when the sentence is reworded. */
  said: string;
  /** Which end of the moment lands on the word: its start (the default) or its end. */
  edge?: 'start' | 'end';
  /** Seconds the moment starts before its word (SYNC.lead when left out). */
  lead?: number;
  by: 'hand' | 'model';
  confidence?: number;
  /** Its word is gone from the sentence (reworded or removed): its moment rides free until it is anchored again. */
  lost?: boolean;
  /** The words either side of it when it was last found (bare), so a short word is only found again where it was. */
  near?: [string, string];
}
/** What the last solve did. Written for the creator and the report, never read back. */
export interface SyncSolved {
  at: number;
  /** The voice it was solved against (the scene's voiceTiming signature, hashed). */
  voice: string;
  moved: { moment: string; from: number; to: number; k: number; anchored: boolean }[];
  dropped: { moment: string; why: string }[];
  /** Stretches longer than SYNC.still in which nothing the drawing times moves, in voice seconds. */
  still: [number, number][];
}
/** A scene's sync, kept in storyboards/sync/<board>.json. */
export interface SceneSync {
  /** codeKey of the drawing as drawn (its code with no sync block) the events were found in. */
  code: string;
  /** How long the drawing as drawn runs, in its own seconds. */
  drawn: number;
  events: SyncEvent[];
  moments: SyncMoment[];
  anchors: SyncAnchor[];
  solved?: SyncSolved;
}

/** The limits a solve keeps (VS-07): lead, shortest and longest lengths, the still limit, the order gap. */
export const SYNC = { lead: .15, shortest: .6, minLength: .2, longest: 1.6, still: 1, gap: .05, end: .05 } as const;

/** The key a window is looked up by, in the kit as here: its ends in whole milliseconds. */
export const eventKey = (from: number, to: number) => `${Math.round(from * 1000)},${Math.round(to * 1000)}`;
const ms = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Events grouped into moments, in the drawing's order: an event joins the moment before it when it starts within
 * 0.6 s of that moment's last start or just as its last event ends, and within 1.6 s of the moment's own start.
 */
export function groupMoments<E extends { key: string; from: number; to: number; name: string }>(events: E[]): { moments: SyncMoment[]; of: Map<string, string> } {
  const sorted = [...events].sort((a, b) => a.from - b.from || a.to - b.to);
  const groups: { from: number; to: number; last: number; events: E[] }[] = [];
  for (const e of sorted) {
    const g = groups.at(-1);
    if (g && e.from - g.from <= 1.6 && (e.from - g.last <= .6 || Math.abs(e.from - g.to) <= .05)) {
      g.events.push(e); g.last = e.from; g.to = Math.max(g.to, e.to);
    } else groups.push({ from: e.from, to: e.to, last: e.from, events: [e] });
  }
  const of = new Map<string, string>();
  const moments = groups.map(g => {
    const id = `m${Math.round(g.from * 1000)}`, names = [...new Set(g.events.map(e => e.name))];
    for (const e of g.events) of.set(e.key, id);
    return { id, from: ms(g.from), to: ms(g.to), events: g.events.map(e => e.key), name: names.slice(0, 3).join(', ') + (names.length > 3 ? ` +${names.length - 3}` : '') };
  });
  return { moments, of };
}

/**
 * The moments with each anchored id that is not one of them split off: an id `m<ms>` names the moment that starts at
 * that millisecond of the drawing, so an anchor on an event inside a moment (a card's slice after its slide) makes that
 * event and the ones after it in the moment a moment of their own, to land on a word of its own.
 */
export function splitMoments(moments: SyncMoment[], events: SyncEvent[], ids: string[]): SyncMoment[] {
  let out = [...moments];
  const byKey = new Map(events.map(e => [e.key, e]));
  for (const id of new Set(ids)) {
    if (out.some(m => m.id === id)) continue;
    const at = Number(id.slice(1)) / 1000;
    const host = out.find(m => m.events.some(k => Math.abs((byKey.get(k)?.from ?? NaN) - at) < .0005) && m.from < at);
    if (!host) continue;
    const before = host.events.filter(k => byKey.get(k)!.from < at - .0005), after = host.events.filter(k => !before.includes(k));
    const make = (mid: string, keys: string[]): SyncMoment => {
      const es = keys.map(k => byKey.get(k)!), names = [...new Set(es.map(e => e.name))];
      return { id: mid, from: ms(Math.min(...es.map(e => e.from))), to: ms(Math.max(...es.map(e => e.to))), events: keys, name: names.slice(0, 3).join(', ') + (names.length > 3 ? ` +${names.length - 3}` : '') };
    };
    out = out.flatMap(m => m === host ? [make(host.id, before), make(id, after)] : [m]);
  }
  return out;
}

/** A moment of the drawing; a fixed one (timed by hand, VS-06) is a fixed point: it plays at its anchor at its own length. */
export interface SolveMoment { id: string; from: number; to: number; events: { key: string; from: number; to: number }[]; fixed?: boolean }
/** A moment's edge on a voice time: `at` already has the lead taken off. */
export interface SolveAnchor { moment: string; at: number; edge: 'start' | 'end'; weight: number }
export interface SolveResult {
  /** The new window of every event that moved, by key. */
  windows: Map<string, [number, number]>;
  placed: { moment: string; from: number; to: number; k: number; anchored: boolean }[];
  dropped: { moment: string; why: string }[];
  still: [number, number][];
}

/** A piecewise-linear map through points that rise in x (held flat past both ends' slopes, extended at slope 1). */
function through(points: [number, number][], x: number): number {
  if (x <= points[0][0]) return points[0][1] + (x - points[0][0]);
  for (let i = 1; i < points.length; i++) {
    const [a, p] = points[i - 1], [b, q] = points[i];
    if (x <= b) return b > a ? p + (q - p) * (x - a) / (b - a) : q;
  }
  const [a, p] = points.at(-1)!;
  return p + (x - a);
}

/**
 * Moves each anchored moment onto its word and fits every moment's length to the room before the next one (VS-07),
 * on a scene `duration` seconds long whose drawing as drawn runs `drawn` seconds. A moment the drawing opens with (from
 * 0) stays where it is, so the scene still opens on the frame the scene before ends on. Free moments are placed in
 * proportion between their anchored neighbours. Lengths stay within SYNC.shortest–SYNC.longest of the drawn ones, a
 * moment is lengthened only to keep a still stretch under SYNC.still, and every moment ends before the scene does.
 * Where anchors cannot all be kept (they cross, or a moment cannot fit between two of them), the lighter one is let go.
 * A fixed moment is never stretched or squeezed: the free moment after it starts later, an anchored one lets go of its
 * word, and only two fixed moments may overlap.
 */
export function solveSync({ moments, anchors, duration, drawn, limits = SYNC }: { moments: SolveMoment[]; anchors: SolveAnchor[]; duration: number; drawn: number; limits?: typeof SYNC }): SolveResult {
  const ordered = [...moments].sort((a, b) => a.from - b.from || a.to - b.to);
  const len = (m: SolveMoment) => Math.max(0, m.to - m.from);
  const pinned = (m: SolveMoment) => m.from <= .02 && !m.fixed;
  const dropped: SolveResult['dropped'] = [];
  const active = new Map<string, SolveAnchor>();
  for (const a of anchors) {
    const m = ordered.find(x => x.id === a.moment);
    if (!m) { dropped.push({ moment: a.moment, why: 'no such moment in the drawing' }); continue; }
    if (pinned(m)) { dropped.push({ moment: a.moment, why: 'the scene opens on it, so it stays at the start' }); continue; }
    const was = active.get(a.moment);
    if (!was || a.weight > was.weight) active.set(a.moment, a);
  }
  const latest = (m: SolveMoment) => Math.max(0, duration - limits.end - len(m) * limits.shortest);
  const targetOf = (m: SolveMoment) => {
    const a = active.get(m.id)!;
    return Math.min(latest(m), Math.max(0, a.edge === 'end' ? a.at - len(m) : a.at));
  };
  const minK = (m: SolveMoment) => len(m) > 0 ? Math.max(limits.shortest, Math.min(1, limits.minLength / len(m))) : 1;

  for (let pass = 0; pass <= ordered.length + 1; pass++) {
    // 1. The heaviest set of anchors that keeps the drawing's order, with the moments the scene opens on.
    const items = ordered.filter(m => pinned(m) || active.has(m.id)).map(m => ({ m, t: pinned(m) ? m.from : targetOf(m), w: pinned(m) ? 1e9 : active.get(m.id)!.weight }));
    const best = items.map(() => 0), from = items.map(() => -1);
    items.forEach((it, i) => {
      best[i] = it.w;
      for (let j = 0; j < i; j++) if (items[j].t + limits.gap <= it.t && best[j] + it.w > best[i]) { best[i] = best[j] + it.w; from[i] = j; }
    });
    const kept = new Set<string>();
    for (let i = best.indexOf(Math.max(...best, 0)); i >= 0 && items.length; i = from[i]) kept.add(items[i].m.id);
    for (const it of items) if (!kept.has(it.m.id) && !pinned(it.m)) {
      const crossed = items.find(o => kept.has(o.m.id) && !pinned(o.m) && (o.m.from < it.m.from ? o.t + limits.gap > it.t : o.t < it.t + limits.gap));
      dropped.push({ moment: it.m.id, why: crossed ? `out of order with ${crossed.m.id}` : 'out of order' });
      active.delete(it.m.id);
    }

    // 2. Place: the kept anchors are fixed points of drawing time → voice time; the rest go in proportion between them.
    const fixed: [number, number][] = items.filter(it => kept.has(it.m.id)).map(it => [it.m.from, it.t]);
    if (!fixed.length || fixed[0][0] > 0) fixed.unshift([0, 0]);
    const tail = Math.max(drawn, ...ordered.map(m => m.to));
    if (tail > fixed.at(-1)![0]) fixed.push([tail, Math.max(fixed.at(-1)![1], duration)]);
    const start = new Map<string, number>(), k = new Map<string, number>();
    for (const m of ordered) { start.set(m.id, kept.has(m.id) ? fixed.find(p => p[0] === m.from)![1] : Math.max(0, through(fixed, m.from))); k.set(m.id, 1); }

    // 3. Fit lengths: a moment ends by the next one's start (or as far into it as the drawing ran over), and the
    // last by the scene's end. One that cannot fit lets go of the lighter anchor that squeezes it, and all is placed again.
    let conflict: string | null = null;
    for (let i = 0; i < ordered.length && !conflict; i++) {
      const m = ordered[i], next = ordered[i + 1], L = len(m), S = start.get(m.id)!;
      if (!(L > 0)) continue;
      const end = next ? start.get(next.id)! + Math.max(0, m.to - next.from) : duration - limits.end;
      const room = end - S;
      if (L <= room) continue;
      if (m.fixed) {
        // what comes after a fixed moment gives way: a free one starts later, an anchored one lets go of its word
        if (next && !next.fixed && kept.has(next.id) && active.has(next.id)) { conflict = next.id; dropped.push({ moment: next.id, why: `${m.id}, timed by hand, runs into it` }); }
        else if (next && !next.fixed) start.set(next.id, S + L - Math.max(0, m.to - next.from));
        continue;
      }
      if (room / L >= minK(m)) { k.set(m.id, room / L); continue; }
      // A free moment has no word to keep: it starts earlier instead, as far as the moment before it allows.
      if (!kept.has(m.id)) {
        const prev = ordered[i - 1], earliest = prev ? start.get(prev.id)! + limits.gap : 0, S2 = Math.max(earliest, end - L);
        if (S2 < S && (end - S2) / L >= minK(m)) { start.set(m.id, S2); k.set(m.id, Math.min(1, (end - S2) / L)); continue; }
      }
      const squeeze = [m, next].filter((x): x is SolveMoment => !!x && !x.fixed && active.has(x.id) && kept.has(x.id));
      if (!squeeze.length) {
        if (!next) start.set(m.id, Math.max(0, duration - limits.end - L * minK(m)));
        // (two free moments squeezed by anchors further out run as short as they may, and overlap a little)
        k.set(m.id, minK(m));
        continue;
      }
      const light = squeeze.sort((a, b) => active.get(a.id)!.weight - active.get(b.id)!.weight)[0];
      conflict = light.id;
      dropped.push({ moment: light.id, why: light === m ? `no room for it before ${next ? next.id : 'the end'}, even at ${limits.shortest}×` : `${m.id} had no room before it, even at ${limits.shortest}×` });
    }
    if (conflict) { active.delete(conflict); continue; }

    // 4. A still stretch over the limit: the moment before it runs longer, up to SYNC.longest.
    const windowOf = (m: SolveMoment, e: { from: number; to: number }): [number, number] => {
      const S = start.get(m.id)!, kk = k.get(m.id)!;
      return [S + (e.from - m.from) * kk, S + (e.to - m.from) * kk];
    };
    const stills = () => {
      const spans = ordered.flatMap(m => m.events.map(e => windowOf(m, e))).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
      const out: { from: number; to: number; before: number }[] = [];
      let reach = 0, at = -1;
      spans.forEach(([a, b], i) => { if (a - reach > limits.still) out.push({ from: reach, to: a, before: at }); if (b > reach) { reach = b; at = i; } });
      if (duration - reach > limits.still) out.push({ from: reach, to: duration, before: at });
      return { out, spans };
    };
    const owner = (b: number) => ordered.reduce<SolveMoment | null>((best2, m) => {
      const e = start.get(m.id)! + len(m) * k.get(m.id)!;
      return Math.abs(e - b) < 1e-6 && (!best2 || start.get(best2.id)! < start.get(m.id)!) ? m : best2;
    }, null);
    for (const s of stills().out) {
      const m = s.from > 0 ? owner(s.from) : null;
      if (!m || !(len(m) > 0) || m.fixed) continue;
      const kk = k.get(m.id)!, grown = Math.min(len(m) * limits.longest, len(m) * kk + (s.to - s.from - limits.still));
      if (grown > len(m) * kk) k.set(m.id, grown / len(m));
    }

    const windows = new Map<string, [number, number]>();
    for (const m of ordered) for (const e of m.events) {
      const [a, b] = windowOf(m, e);
      if (Math.abs(a - e.from) >= .0005 || Math.abs(b - e.to) >= .0005) windows.set(e.key, [ms(a), ms(b)]);
    }
    return {
      windows,
      placed: ordered.map(m => ({ moment: m.id, from: ms(start.get(m.id)!), to: ms(start.get(m.id)! + len(m) * k.get(m.id)!), k: ms(k.get(m.id)!), anchored: kept.has(m.id) && !pinned(m) })),
      dropped,
      still: stills().out.map(s => [ms(s.from), ms(s.to)] as [number, number]),
    };
  }
  throw new Error('The sync did not settle.');
}

const bare = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}']+/gu, '');
/**
 * Each anchor on its word in the narration as it is now (`says`, the sentences by part id): the word where it was, else
 * the same word nearest its old place in the sentence, else set aside as lost. A lost anchor whose word is back is found.
 */
export function reattachAnchors(anchors: SyncAnchor[], says: Map<string, string>): SyncAnchor[] {
  return anchors.map(a => {
    const words = (says.get(a.part) ?? '').split(/\s+/).filter(Boolean), want = bare(a.said);
    const beside = (i: number): [string, string] => [bare(words[i - 1] ?? ''), bare(words[i + 1] ?? '')];
    const { lost: _, ...found } = a;
    if (want && bare(words[a.word] ?? '') === want) return { ...found, said: words[a.word], near: beside(a.word) };
    // Elsewhere in the sentence, a short word ("one", "it") counts only beside a word it stood beside before: the
    // same word in another phrase is not where the animation belongs.
    const fits = (i: number) => bare(words[i]) === want && (want.length >= 5 || !a.near || beside(i).some((w, k) => !!w && w === a.near![k]));
    const at = words.map((_, i) => i).filter(fits).sort((x, y) => Math.abs(x - a.word) - Math.abs(y - a.word))[0];
    return at === undefined ? { ...a, lost: true } : { ...found, word: at, said: words[at], near: beside(at) };
  });
}

/**
 * Where a narration word lands among its clip's words. A clip speaks its sentence as speakable() writes it (years and
 * long numbers as words), so a word's place is the number of clip words the sentence has before it.
 */
export function clipWord(say: string, word: number, numbers = true): number {
  const words = say.split(/\s+/).filter(Boolean);
  if (word <= 0) return 0;
  return speakable(words.slice(0, word).join(' '), { numbers }).split(/\s+/).filter(Boolean).length;
}

/** The voice time a moment's edge lands on for an anchor: the word's start (or end) in its part, less the lead. */
export function anchorAt(partStart: number, words: { start: number; end: number }[], index: number, edge: 'start' | 'end' = 'start', lead: number = SYNC.lead): number | null {
  const w = words[Math.min(index, words.length - 1)];
  if (!w) return null;
  return ms(partStart + (edge === 'end' ? w.end : w.start) - (edge === 'end' ? 0 : lead));
}

const OPEN = '// ===== voice sync', CLOSE = '// ===== end of voice sync =====';
/** The code as drawn: without the block a sync baked into it. */
export function stripSync(code: string): string {
  const a = code.indexOf(OPEN);
  if (a < 0) return code;
  const b = code.indexOf(CLOSE, a);
  if (b < 0) return code;
  const nl = code.indexOf('\n', b);
  return code.slice(0, a) + code.slice(nl < 0 ? code.length : nl + 1);
}
/** The code with the sync's windows baked in at its top, for the kit to play; with none, the code as drawn. */
export function bakeSync(code: string, windows: Map<string, [number, number]>, note = ''): string {
  const bare = stripSync(code);
  if (!windows.size) return bare;
  const rows = [...windows].sort(([a], [b]) => Number(a.split(',')[0]) - Number(b.split(',')[0]) || a.localeCompare(b))
    .map(([key, [a, b]]) => `  ['${key}', [${ms(a)}, ${ms(b)}]]`).join(',\n');
  return `${OPEN}: each animation on its word (src/storyboard/sync.ts${note ? `; ${note}` : ''}). Generated: change the anchors, not this =====\n`
    + `if (typeof __sync !== 'undefined') __sync = new Map([\n${rows}\n]);\n${CLOSE}\n${bare}`;
}
