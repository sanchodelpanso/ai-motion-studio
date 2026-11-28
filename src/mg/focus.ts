// What the voice is on at a moment of a take, and what it has left behind (the Focus view, focus-view.ts). No drawing
// and no model: a take's declared beats (Sequence.focus) say which nodes a viewer should be looking at, stretch by
// stretch; a node that names, marks or stands on one of them goes with it. A node whose every use lies in the past
// and that still shows is left over: the last explanation staying on screen while the next one is told (2026-11-19, 57
// comments: the two biggest faults were that and stations in each other's frames). A take that declares no beats is
// guessed from what its clips change, and says so.
import type { Timing } from './time.ts';
import type { Clip, Instance, Sequence, Value } from './types.ts';

/** Channels that run round and round (a crowd walking, beads riding): alive, never "something happening". */
export const LOOPING = new Set(['walk', 'flow', 'busy', 'spin', 'steam', 'pulse', 'scroll', 'float', 'stream', 'caret', 'bob']);
/** Channels whose going to 0 is a thing leaving, not a thing used. */
const LEAVING = new Set(['at.a', 'at.sc', 'in']);
/** A guess's limits, as the composition measures guess (tools/motion/compose.ts): what moved in the last 1.2 s is the
 *  subject, held up to 6 s while nothing else moves; unused for 8 s is left over. */
const GUESS = { tail: 1.2, hold: 6, stale: 8 };

export interface FocusMark {
  /** focus: the voice is on it now. past: every use of it is over and it still shows. */
  kind: 'focus' | 'past';
  /** focus: the declared node it is, names, marks or is part of (they share a colour); past: itself */
  of: string;
  /** past: seconds since the voice left it */
  since?: number;
  /** past: the take it was carried in from, never used in this one */
  from?: string;
}
export interface FocusAt {
  /** from the take's declared beats (Sequence.focus); false: guessed from what its clips change */
  declared: boolean;
  /** the beat's own words for what the voice is on */
  why?: string;
  /** the nodes the voice is on */
  ids: string[];
  /** A node's mark (a part of a node, "<node>/<part>", takes its node's), or null: in use, to come, or the picture's ground. */
  mark(id: string): FocusMark | null;
}
export interface FocusPlan {
  declared: boolean;
  at(t: number): FocusAt;
  /** A steady place in the palette for a declared node, the same through the take. */
  slot(id: string): number;
}

export type Span = [number, number];
/** A built id's node: itself, or for a part ("<node>/<part>") the node it is a part of. */
export function nodeFinder(seq: Sequence): (id: string) => Instance | undefined {
  const byId = new Map(seq.instances.map(n => [n.id, n]));
  return id => { for (let k = id; k; k = k.slice(0, Math.max(0, k.lastIndexOf('/')))) { const n = byId.get(k); if (n) return n; } return undefined; };
}
/** The picture's ground and what is held on the frame: the camera, a field (the roadmap's tiles), the status tag. Never a subject, a leftover or a thing in the way. */
export const ground = (n: Instance) => n.type === 'camera' || n.type === 'tiles' || n.rel?.role === 'field' || n.rel?.role === 'hud' || n.params?.top === 1 || n.params?.top === true || n.params?.hud === 1 || n.params?.hud === true;
const same = (a: Value | undefined, b: Value | undefined) => JSON.stringify(a) === JSON.stringify(b);

/** When each node changes, on the take's clock: its clips' windows, a keys clip's between keys that differ; leaving and looping left out. */
function activity(seq: Sequence, timing: Timing): Map<string, Span[]> {
  const out = new Map<string, Span[]>(), cam = seq.instances.find(n => n.type === 'camera')?.id ?? 'camera';
  const add = (id: string, a: number, b: number) => { (out.get(id) ?? out.set(id, []).get(id)!).push([a, b]); };
  for (const c of seq.clips as Clip[]) {
    if (c.carried || c.target === cam || c.verb === 'exit') continue;
    const w = timing.solved.get(c.id) ?? timing.laid.get(c.id), ch = c.verb === 'enter' ? 'in' : c.channel ?? '';
    if (!w || LOOPING.has(ch)) continue;
    if (c.verb !== 'keys') { if (!(LEAVING.has(ch) && (c.to ?? 1) === 0)) add(c.target, w[0], w[1]); continue; }
    const keys = c.keys ?? [], L = w[1] - w[0];
    for (let i = 1; i < keys.length; i++) {
      const [f0, v0] = keys[i - 1], [f1, v1] = keys[i];
      if (same(v0, v1) || (LEAVING.has(ch) && v1 === 0)) continue;
      add(c.target, w[0] + f0 * L, w[0] + f1 * L);
    }
  }
  for (const [id, list] of out) {
    list.sort((p, q) => p[0] - q[0]);
    const merged: Span[] = [];
    for (const s of list) { const last = merged.at(-1); if (last && s[0] <= last[1] + GUESS.tail) last[1] = Math.max(last[1], s[1]); else merged.push([s[0], s[1]]); }
    out.set(id, merged);
  }
  return out;
}

export function focusPlan(seq: Sequence, timing: Timing): FocusPlan {
  const byId = new Map(seq.instances.map(n => [n.id, n])), declared = !!seq.focus?.length;
  const beats: { at: Span; ids: string[]; why?: string }[] = declared
    ? [...seq.focus!].sort((p, q) => p.at[0] - q.at[0])
    : [...activity(seq, timing)].flatMap(([id, list]) => list.map(([a, b]) => ({ at: [a, b + GUESS.tail] as Span, ids: [id] }))).sort((p, q) => p.at[0] - q.at[0]);
  const slots = new Map<string, number>();
  for (const b of beats) for (const id of b.ids) if (!slots.has(id)) slots.set(id, slots.size);
  const nodeOf = nodeFinder(seq);
  /** What a node goes with: the nodes it is inside, and the one it names, marks, stands for or carries. */
  const withOf = (n: Instance): string[] => {
    const out: string[] = [];
    for (let p = n.parent && byId.get(n.parent), k = 0; p && k < 16; p = p.parent && byId.get(p.parent), k++) out.push(p.id);
    if (n.rel?.of && ['name', 'mark', 'logo', 'payload'].includes(n.rel.role ?? 'name')) out.push(n.rel.of);
    return out;
  };
  /** Every node whose use is a use of this one too: those it goes with, what it stands on, a link's two ends. */
  const usedWith = (n: Instance) => [n.id, ...withOf(n), ...[n.rel?.of, n.rel?.on, n.rel?.from, n.rel?.to].filter((x): x is string => !!x)];
  const uses = new Map<string, Span[]>();
  const usesOf = (n: Instance) => {
    let u = uses.get(n.id);
    if (!u) { const mine = new Set(usedWith(n)); u = beats.filter(b => b.ids.some(id => mine.has(id))).map(b => b.at); uses.set(n.id, u); }
    return u;
  };
  return {
    declared,
    slot: id => slots.get(id) ?? 0,
    at(t) {
      let now = beats.filter(b => t >= b.at[0] && t < b.at[1]);
      // a guess holds what last moved while nothing else does
      if (!now.length && !declared) { const end = Math.max(-Infinity, ...beats.filter(b => b.at[1] <= t).map(b => b.at[1])); if (t - end <= GUESS.hold) now = beats.filter(b => b.at[1] <= t && b.at[1] >= end - 0.05); }
      const ids = [...new Set(now.flatMap(b => b.ids))], on = new Set(ids), why = now.map(b => b.why).filter(Boolean).join(' · ');
      const seen = new Map<string, FocusMark | null>();
      const one = (id: string): FocusMark | null => {
        const n = nodeOf(id);
        if (!n || ground(n)) return null;
        const of = on.has(n.id) ? n.id : withOf(n).find(x => on.has(x));
        if (of) return { kind: 'focus', of };
        const u = usesOf(n);
        if (!u.length) return n.carried ? { kind: 'past', of: n.id, since: t, from: n.carried.split('#')[0] } : null;
        // in use now (it goes with what the voice is on, as a link or what it stands on), or used again later
        if (u.some(([, b]) => b > t)) return null;
        const since = t - Math.max(...u.map(x => x[1]));
        return !declared && since < GUESS.stale ? null : { kind: 'past', of: n.id, since };
      };
      return { declared, ...(why && { why }), ids, mark: id => { if (!seen.has(id)) seen.set(id, one(id)); return seen.get(id)!; } };
    },
  };
}

/** One marked node as the frame shows it. */
export interface FocusBlob {
  id: string; kind: 'focus' | 'past';
  /** focus: the declared node it is or goes with; past: itself */
  of: string;
  /** its fill, and that colour's name for a report */
  colour: string; name: string;
  /** the bounds and the middle of what shows of it, frame px */
  box: [number, number, number, number]; centre: [number, number];
  /** the share of the frame it shows in */
  share: number;
  since?: number; from?: string;
}
export interface FocusReport {
  t: number; declared: boolean; why?: string;
  /** the nodes the voice is on, and those of them the frame does not show */
  ids: string[]; missing: string[];
  blobs: FocusBlob[];
  /** everything in focus taken together: its middle (frame px), its share of the frame, and whether that middle is in the centre zone */
  subject: { centre: [number, number]; share: number; centred: boolean } | null;
}

/** The centre zone: how far from the frame's middle the subject's middle may sit (LIMITS.offX, offY in tools/motion/compose.ts). */
export const CENTRE_ZONE = { x: 0.17, y: 0.2 };

/** A Focus frame in words, for an agent that reads the numbers beside the picture: positions in percent of the frame. */
export function focusText(rep: FocusReport, [FW, FH]: [number, number]): string {
  const pc = (v: number, of: number) => `${Math.round(v / of * 100)}%`, share = (v: number) => `${v >= 0.1 ? Math.round(v * 100) : Math.round(v * 1000) / 10}% of the frame`;
  const lines: string[] = [];
  lines.push(rep.declared ? (rep.ids.length ? `The voice is on (declared beat${rep.why ? `: "${rep.why}"` : ''}): ${rep.ids.join(', ')}.` : 'No beat is declared at this moment: nothing is marked as the subject.')
    : rep.ids.length ? `The take declares no beats (focus): guessed from what moves, the subject is ${rep.ids.join(', ')}.` : 'The take declares no beats (focus) and nothing moves here: no subject to mark.');
  const subjects = [...new Set(rep.blobs.filter(b => b.kind === 'focus').map(b => b.of))];
  if (subjects.length) lines.push(`In focus: ${subjects.map(id => {
    const mine = rep.blobs.filter(b => b.kind === 'focus' && b.of === id), a = mine.reduce((s, b) => s + b.share, 0), big = mine.sort((p, q) => q.share - p.share)[0];
    return `${id} (${big.name}) middle x ${pc(big.centre[0], FW)}, y ${pc(big.centre[1], FH)}, ${share(a)}`;
  }).join('; ')}.`);
  if (rep.missing.length) lines.push(`Not in the frame (hidden, off the frame's edge or not shown yet): ${rep.missing.join(', ')}.`);
  if (rep.subject) lines.push(`The subject's middle (the ring): x ${pc(rep.subject.centre[0], FW)}, y ${pc(rep.subject.centre[1], FH)}, ${rep.subject.centred ? 'inside' : 'OUTSIDE'} the centre zone (x ${Math.round((0.5 - CENTRE_ZONE.x) * 100)}–${Math.round((0.5 + CENTRE_ZONE.x) * 100)}%, y ${Math.round((0.5 - CENTRE_ZONE.y) * 100)}–${Math.round((0.5 + CENTRE_ZONE.y) * 100)}%); everything in focus is ${share(rep.subject.share)}.`);
  const left = rep.blobs.filter(b => b.kind === 'past').sort((p, q) => q.share - p.share);
  if (left.length) lines.push(`Left over (hatched amber: every use of it is over and it still shows): ${left.slice(0, 14).map(b => `${b.id} ${b.from ? `carried from ${b.from}, never used here` : `unused ${Math.round((b.since ?? 0) * 10) / 10} s`} (${share(b.share)})`).join('; ')}${left.length > 14 ? `; and ${left.length - 14} smaller` : ''}.`);
  else lines.push('Nothing left over shows.');
  return lines.join('\n');
}
