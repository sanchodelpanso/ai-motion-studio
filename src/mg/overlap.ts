// What does not fit in a frame (the Overlap view, overlap-view.ts): a thing hiding part of another, and a thing the
// frame's edge cuts. No drawing here: which pairs are meant (a payload on its server, an arrow under its own end), and
// when a thing is not judged at all. A thing coming in, going out or travelling crosses others and the frame's edge on
// its way, and while the camera travels everything crosses the edge: the creator asked for both to be marked "only when
// objects are not in animation of into scene or outro" (2026-11-28), so neither is. The limits are the composition
// measures' (tools/motion/compose.ts), which judge the same two things when a take is made.
import { LOOPING, ground, nodeFinder, type Span } from './focus.ts';
import type { Timing } from './time.ts';
import type { NodeRel, Sequence, Value } from './types.ts';

/** hiddenMin: the share of a node another must cover to count; cutShare: under this share of it inside, the frame cuts it. */
export const OVERLAP_LIMITS = { hiddenMin: 0.06, cutShare: 0.97 };
/** How much of the frame is drawn round it, on every side, to show what lies past its edge. */
export const OVERLAP_PAD = 0.14;

/** Channels that bring a thing in, take it out or carry it: while one changes, the thing is on its way. */
const TRANSIT = new Set(['at.x', 'at.y', 'at.z', 'at.sc', 'at.a', 'at.rot', 'at.rx', 'at.rz', 'in', 'rise', 'draw', 'write', 'type', 'photo', 'paper', 'open', 'fill']);
/** A moment either side of a change still counts as it (an ease starts and ends slowly). */
const EDGE = 0.12;
/** The camera travels when its view shifts by more than this share of the frame a second: a slow drift does not count. */
const TRAVEL = 0.03;

/**
 * Whether `c` hiding part of `n` is meant, from what they are to each other: one stands on the other, an arrow runs
 * under its own end (`linkEnds`: n's ends, when it is a link), a payload or mark lies on what it is on, two payloads
 * go into one container.
 */
export function hidingMeant(n: string, c: string, rn: NodeRel | undefined, rc: NodeRel | undefined, linkEnds: string[] = []): boolean {
  if (rn?.on === c || rc?.on === n) return true;
  if (linkEnds.includes(c)) return true;
  if ((rc?.role === 'payload' || rc?.role === 'mark') && rc?.on === n) return true;
  return rn?.role === 'payload' && rc?.role === 'payload' && !!rn.on && rn.on === rc.on;
}

export interface OverlapPlan {
  /** Coming in, going out or travelling at t, or riding on something that is: not judged. */
  moving(id: string, t: number): boolean;
  /** The camera is travelling at t: nothing is judged against the frame's edge. */
  travelling(t: number): boolean;
  /** `front` hiding part of `behind` is meant, or they are parts of one thing. */
  meant(behind: string, front: string): boolean;
  /** The picture's ground or held on the frame: never judged. */
  ground(id: string): boolean;
  /** Meant to run past the frame's edge (a crowd, a field). */
  bleeds(id: string): boolean;
}

const same = (a: Value | undefined, b: Value | undefined) => JSON.stringify(a) === JSON.stringify(b);
const inAny = (list: Span[] | undefined, t: number) => !!list?.some(([a, b]) => t >= a && t <= b);
const dist = (a: number[], b: number[], from: number, n: number) => Math.hypot(...Array.from({ length: n }, (_, i) => (b[from + i] ?? 0) - (a[from + i] ?? 0)));

/** How far a camera's view shifts between two keys, in shares of what the frame shows: travel, turn and zoom together. */
function viewShift(channel: string, a: number[], b: number[]): number {
  const zoomed = (s0: number, s1: number) => (s0 > 0 && s1 > 0 ? Math.abs(Math.log(s1 / s0)) : 0);
  if (channel === 'view') { const s0 = 900 / (a[2] || 1), s1 = 900 / (b[2] || 1); return dist(a, b, 0, 2) / ((s0 + s1) / 2) + zoomed(s0, s1); }
  const lens = (v: number[]) => 2 * Math.tan((v[6] || 35) * Math.PI / 360);
  if (channel === 'orbit') {
    const span = (v: number[]) => ((v[7] ?? 0) > 0 ? v[7] : (v[5] || 1) * lens(v)), s0 = span(a), s1 = span(b);
    return dist(a, b, 0, 3) / ((s0 + s1) / 2) + (Math.abs(b[3] - a[3]) + Math.abs(b[4] - a[4])) / 45 + zoomed(s0, s1);
  }
  const span = (v: number[]) => ((v[7] ?? 0) > 0 ? v[7] : (Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]) || 1) * lens(v)), s0 = span(a), s1 = span(b);
  return (dist(a, b, 0, 3) + dist(a, b, 3, 3)) / 2 / ((s0 + s1) / 2) + zoomed(s0, s1);
}

export function overlapPlan(seq: Sequence, timing: Timing): OverlapPlan {
  const nodeOf = nodeFinder(seq), byId = new Map(seq.instances.map(n => [n.id, n])), cam = seq.instances.find(n => n.type === 'camera')?.id ?? 'camera';
  const busy = new Map<string, Span[]>(), travel: Span[] = [];
  const add = (id: string, a: number, b: number) => { (busy.get(id) ?? busy.set(id, []).get(id)!).push([a - EDGE, b + EDGE]); };
  for (const c of seq.clips) {
    const w = timing.solved.get(c.id) ?? timing.laid.get(c.id);
    if (!w) continue;
    const L = w[1] - w[0], keys = c.keys ?? [];
    if (c.target === cam) {
      for (let i = 1; i < keys.length; i++) {
        const [f0, v0] = keys[i - 1], [f1, v1] = keys[i], dt = (f1 - f0) * L;
        if (!Array.isArray(v0) || !Array.isArray(v1) || same(v0, v1)) continue;
        // (two keys at one moment are a cut: the frames either side of it are still)
        if (dt > 0.02 && viewShift(c.channel ?? 'view', v0 as number[], v1 as number[]) / dt > TRAVEL) travel.push([w[0] + f0 * L - EDGE, w[0] + f1 * L + EDGE]);
      }
      continue;
    }
    if (c.verb === 'enter' || c.verb === 'exit') { add(c.target, w[0], w[1]); continue; }
    const ch = c.channel ?? '';
    if (!TRANSIT.has(ch) || LOOPING.has(ch)) continue;
    if (c.verb !== 'keys') { add(c.target, w[0], w[1]); continue; }
    for (let i = 1; i < keys.length; i++) { const [f0, v0] = keys[i - 1], [f1, v1] = keys[i]; if (!same(v0, v1)) add(c.target, w[0] + f0 * L, w[0] + f1 * L); }
  }
  /** What a node moves with: the nodes it is inside, and the one it stands on. */
  const carriers = (id: string): string[] => {
    const out: string[] = [], n = nodeOf(id);
    for (let p = n, k = 0; p && k < 16; p = p.parent ? byId.get(p.parent) : undefined, k++) { out.push(p.id); if (p.rel?.on) out.push(p.rel.on); }
    return out;
  };
  /** Whether node `a` is inside node `b` (its parent, or further up). */
  const isInside = (a: string, b: string) => { for (let p = byId.get(a)?.parent, k = 0; p && k < 16; p = byId.get(p)?.parent, k++) if (p === b) return true; return false; };
  /** Parts of one thing: the same node, or one inside the other. */
  const related = (a: string, b: string) => { const x = nodeOf(a), y = nodeOf(b); return !x || !y || x.id === y.id || isInside(x.id, y.id) || isInside(y.id, x.id); };
  return {
    moving: (id, t) => carriers(id).some(x => inAny(busy.get(x), t)),
    travelling: t => inAny(travel, t),
    meant: (behind, front) => {
      if (related(behind, front)) return true;
      const n = nodeOf(behind)!, c = nodeOf(front)!, ends = [n.rel?.from, n.rel?.to].filter((x): x is string => !!x);
      // (two crowds, or a crowd and a field: masses that run into each other and past the frame by design)
      if (n.rel?.bleed && c.rel?.bleed) return true;
      return hidingMeant(n.id, c.id, n.rel, c.rel, ends);
    },
    ground: id => { const n = nodeOf(id); return !n || ground(n); },
    bleeds: id => !!nodeOf(id)?.rel?.bleed,
  };
}

/** What a frame shows that does not fit, measured (overlap-view.ts). */
export interface OverlapReport {
  t: number;
  /** the camera is still: things are judged against the frame's edge */
  settled: boolean;
  /** one node hiding part of another: the share of the hidden one's shape in the frame, and where (frame px) */
  hidden: { behind: string; front: string; share: number; box: [number, number, number, number] }[];
  /** a node the frame's edge cuts: the share of it outside (of what the margin shows), the edges it crosses, where it is (frame px) */
  cut: { id: string; outside: number; sides: string[]; box: [number, number, number, number] }[];
  /** nodes that overlap or are cut but are coming in, going out or travelling: not judged */
  moving: string[];
}

/** An Overlap frame in words, for an agent that reads the numbers beside the picture: places in percent of the frame. */
export function overlapText(rep: OverlapReport, [FW, FH]: [number, number]): string {
  const pc = (v: number) => `${Math.round(v * 100)}%`, at = (b: [number, number, number, number]) => `x ${Math.round(b[0] / FW * 100)}–${Math.round((b[0] + b[2]) / FW * 100)}%, y ${Math.round(b[1] / FH * 100)}–${Math.round((b[1] + b[3]) / FH * 100)}%`;
  const lines: string[] = [];
  lines.push(rep.hidden.length ? `Overlaps (pink: the hidden part): ${rep.hidden.slice(0, 12).map(h => `${h.behind} is ${pc(h.share)} hidden behind ${h.front} (${at(h.box)})`).join('; ')}${rep.hidden.length > 12 ? `; and ${rep.hidden.length - 12} smaller` : ''}.` : 'Nothing hides part of another thing.');
  if (!rep.settled) lines.push('The camera is travelling: nothing is judged against the frame\'s edge.');
  else lines.push(rep.cut.length ? `Cut by the frame (orange: the part outside): ${rep.cut.slice(0, 12).map(k => `${k.id}, ${pc(k.outside)} of it past the ${k.sides.join(' and ')} edge`).join('; ')}${rep.cut.length > 12 ? `; and ${rep.cut.length - 12} more` : ''}.` : 'Nothing is cut by the frame\'s edge.');
  if (rep.moving.length) lines.push(`Coming in, going out or travelling, so not judged: ${rep.moving.slice(0, 10).join(', ')}${rep.moving.length > 10 ? '…' : ''}.`);
  return lines.join('\n');
}
