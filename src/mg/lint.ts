// The checks a take passes before anyone looks at it (docs/motion-graph-plan.md, MG-21), with no model: half of the
// creator's comments on the first video were hygiene a rule can see. Each is a warning with where and when, sent back
// to the sequence agent once with its take, and listed in the Motion graph workspace beside validate's problems.
//   - a node that runs off the frame at a moment it is on screen (a thing as big as the frame is a field: let go);
//   - words on screen that overlap other words, or overflow their box;
//   - a stretch of more than STILL seconds while the voice speaks in which nothing changes;
//   - a scene that carries on from the one before but opens elsewhere: a node of the same id and type, or the camera,
//     not where the scene before left it;
//   - a placeholder left in a finished frame.
import { evaluate } from './evaluate.ts';
import { KIT_DEFS } from './kit.ts';
import type { Timing } from './time.ts';
import type { ComponentDef, LayerState, Sequence, View } from './types.ts';
import type { Problem } from './validate.ts';
import type { SceneDraft } from '../storyboard/types.ts';

const MARGIN = 14;
/** Seconds of the voice with nothing moving on screen before it is said. */
export const STILL = 3;
type Rect = [number, number, number, number];

/** How the scene before ends, as the scene after carries on from it: its camera, and each node still drawn where it is. */
export interface EndState { view: View; nodes: { id: string; type: string; x: number; y: number }[] }

export interface LintEnv {
  timing: Timing;
  defs: Record<string, ComponentDef>;
  duration: number;
  /** When the voice speaks in the scene: the first word's start and the last word's end (seconds into it). */
  speech?: [number, number];
  /** How the scene before ends, when this one carries on from it (no cut). */
  before?: EndState;
  /** The board's frame in frame px (StoryboardDoc.frame): 1600 × 900 when left out. */
  frame?: [number, number];
}

const r1 = (v: number) => Math.round(v * 10) / 10;
/** About how wide a line of words is in the look's type: a little over half the size a character. */
const textWidth = (text: string, size: number) => Math.max(1, text.length) * size * 0.56;

/** The words a layer shows and the rectangle they take on the frame (kit text and tags), or null. */
function wordsBox(l: LayerState, at: Rect): Rect | null {
  if (l.type !== 'text' && l.type !== 'tag') return null;
  const words = String(l.params.text ?? '');
  if (!words) return null;
  const size = Number(l.params.size) || (l.type === 'tag' ? 26 : 56), label = l.type === 'tag' || l.params.role === 'label';
  const w = textWidth(words, label ? size * .55 : size) + (label ? size * .55 * 1.6 : 0), h = (label ? size * .55 * 1.9 : size * 1.15);
  const [x, y, bw] = at, align = String(l.params.align ?? 'center');
  const cx = l.type === 'tag' ? x + bw / 2 : align === 'left' ? x + w / 2 : align === 'right' ? x + bw - w / 2 : x + bw / 2;
  return [cx - w / 2, at[1] + at[3] / 2 - h / 2, w, h];
}

const overlap = (a: Rect, b: Rect) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));

/** Every layer on screen at a moment, with the rectangle its box takes on the frame. */
function placed(seq: Sequence, t: number, env: LintEnv): { l: LayerState; r: Rect }[] {
  const frame = evaluate(seq, t, { timing: env.timing, defs: env.defs }), [vx, vy, zoom] = frame.view, out: { l: LayerState; r: Rect }[] = [], [W, H] = env.frame ?? [1600, 900];
  const walk = (l: LayerState, ox: number, oy: number, sc: number, a: number, top: boolean) => {
    const alpha = a * l.at.a * Math.min(1, Math.max(0, l.ch.in ?? 1));
    if (!(alpha > 0.05)) return;
    const k = top && l.space === 'world' ? zoom : 1;
    const x = top && l.space === 'world' ? (l.at.x - vx) * zoom + W / 2 : ox + l.at.x * sc, y = top && l.space === 'world' ? (l.at.y - vy) * zoom + H / 2 : oy + l.at.y * sc;
    const s = (top ? k : sc) * l.at.sc, [bx, by, bw, bh] = l.box;
    if (l.type !== 'group' && l.type !== 'camera' && bw > 0 && bh > 0) out.push({ l, r: [x + bx * s, y + by * s, bw * s, bh * s] });
    for (const c of l.children) walk(c, x, y, s, alpha, false);
  };
  for (const l of frame.layers) walk(l, 0, 0, 1, 1, true);
  return out;
}

export function lint(seq: Sequence, env: LintEnv): Problem[] {
  if (seq.dim === '3d') return continuity(seq, env);
  const out: Problem[] = [], seen = new Set<string>();
  const warn = (key: string, where: string, message: string) => { if (!seen.has(key)) { seen.add(key); out.push({ level: 'warning', where, message }); } };
  // the moments to look at: just after each change settles, and the scene's last frame
  const times = [...new Set([...[...env.timing.solved.values()].map(([, b]) => r1(Math.min(env.duration - .05, b + .05))), r1(env.duration - .05)])].filter(t => t >= 0).sort((a, b) => a - b);
  for (const t of times) {
    let frame: { l: LayerState; r: Rect }[];
    try { frame = placed(seq, t, env); } catch { return out; }
    const words: { id: string; r: Rect }[] = [], [W, H] = env.frame ?? [1600, 900];
    for (const { l, r } of frame) {
      const huge = r[2] >= W * .9 || r[3] >= H * .9;
      if (!huge && (r[0] < -MARGIN || r[1] < -MARGIN || r[0] + r[2] > W + MARGIN || r[1] + r[3] > H + MARGIN))
        warn(`off ${l.id}`, `node ${l.id}`, `runs off the frame at ${t} s (its box spans x ${Math.round(r[0])}–${Math.round(r[0] + r[2])}, y ${Math.round(r[1])}–${Math.round(r[1] + r[3])} of ${W} × ${H}): bring it inside, with room, unless it is meant to run off (then make it span the frame).`);
      const wb = wordsBox(l, r);
      if (wb) {
        words.push({ id: l.id, r: wb });
        if (l.type === 'text' && wb[2] > r[2] + 4) warn(`over ${l.id}`, `node ${l.id}`, `its words ("${String(l.params.text).slice(0, 40)}") are about ${Math.round(wb[2])} px wide, wider than its box (${Math.round(r[2])} px): widen the box, make the type smaller or say less.`);
      }
      if (l.type === 'placeholder' && t >= env.duration - .1) warn(`ph ${l.id}`, `node ${l.id}`, 'a placeholder stays in the scene\'s last frame: an empty box reads as unfinished. Take it out, or make it the thing it stands for.');
    }
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
      const a = words[i], b = words[j], o = overlap(a.r, b.r);
      if (o > Math.min(a.r[2] * a.r[3], b.r[2] * b.r[3]) * .08) warn(`ov ${a.id} ${b.id}`, `nodes ${a.id}, ${b.id}`, `their words overlap at ${t} s: move one, or let one go before the other comes.`);
    }
  }
  // stillness while the voice talks
  if (env.speech) {
    const spans = [...env.timing.solved.values()].sort((a, b) => a[0] - b[0]);
    let last = env.speech[0];
    for (const [a, b] of spans) {
      if (a - last > STILL && a > env.speech[0] && last < env.speech[1]) warn(`still ${r1(last)}`, 'timing', `nothing changes from ${r1(last)} s to ${r1(Math.min(a, env.speech[1]))} s while the voice speaks: land a change on a word there, or keep a living thing moving (a channel driven slowly through it).`);
      last = Math.max(last, b);
    }
    if (env.speech[1] - last > STILL) warn(`still ${r1(last)}`, 'timing', `nothing changes from ${r1(last)} s to ${r1(env.speech[1])} s while the voice speaks: land a change on a word there, or keep a living thing moving.`);
  }
  return [...out, ...continuity(seq, env)];
}

/** A scene that carries on from the one before opens where that one ended: the same things where they were. */
function continuity(seq: Sequence, env: LintEnv): Problem[] {
  const before = env.before;
  if (!before || seq.transition?.kind === 'cut') return [];
  const out: Problem[] = [];
  let frame;
  try { frame = evaluate(seq, 0, { timing: env.timing, defs: env.defs }); } catch { return out; }
  if (seq.dim !== '3d') {
    const [x0, y0, z0] = before.view, [x1, y1, z1] = frame.view;
    if (Math.hypot(x1 - x0, y1 - y0) > 40 * Math.max(1, 1 / z0) || Math.abs(z1 / z0 - 1) > .08)
      out.push({ level: 'warning', where: 'camera', message: `the scene before ends with the camera at [${before.view.map(v => r1(v)).join(', ')}] and this one opens at [${frame.view.map(v => r1(v)).join(', ')}]: open where it ended and move from there, or make it a cut.` });
  }
  for (const n of before.nodes) {
    const l = frame.layers.find(x => x.id === n.id && x.type === n.type);
    if (l && !(l.type in KIT_DEFS) && Math.hypot(l.at.x - n.x, l.at.y - n.y) > 24)
      out.push({ level: 'warning', where: `node ${n.id}`, message: `the scene before ends with it at (${r1(n.x)}, ${r1(n.y)}); here it opens at (${r1(l.at.x)}, ${r1(l.at.y)}): start it where it was, then move it.` });
  }
  return out;
}

/**
 * What a take completed from a draft (MG-20) left out of it: a node of the draft missing or of another type, or a
 * change the draft lands on a word that no clip of the take makes. The agent may add; it keeps what the planner wrote.
 */
export function draftKept(seq: Sequence, draft: SceneDraft): Problem[] {
  const out: Problem[] = [], byId = new Map(seq.instances.map(n => [n.id, n]));
  for (const n of draft.nodes) {
    const got = byId.get(n.id);
    if (!got) out.push({ level: 'warning', where: `node ${n.id}`, message: `the draft has "${n.id}" (${n.type}: ${n.about}), and the take does not: place it, unless the take shows it as part of another node (a set piece that owns the change), which is right.` });
    else if (got.type !== n.type) out.push({ level: 'warning', where: `node ${n.id}`, message: `the draft makes "${n.id}" a ${n.type}; the take makes it a ${got.type}: keep the draft's type, so it is drawn as the video's ${n.type} everywhere.` });
  }
  for (const c of draft.clips) {
    const channel = c.verb === 'drive' ? c.channel : 'in';
    const made = seq.clips.some(k => k.target === c.target && (k.verb === c.verb || (k.verb === 'drive' && c.verb !== 'drive' && k.channel === 'in')) && (c.verb !== 'drive' || k.channel === channel));
    if (!made && byId.has(c.target)) out.push({ level: 'warning', where: `node ${c.target}`, message: `the draft ${c.verb === 'enter' ? 'brings it in' : c.verb === 'exit' ? 'takes it out' : `drives its "${c.channel}"`} on its word, and no clip of the take does: add that clip on the word.` });
  }
  return out;
}
