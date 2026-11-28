// The composition measures of a 3D take (docs/staging-checks/1-measures.md, A5–A8): no model, run when a take is made.
// The AI app v2 board was staged by a script that drew pictures and nothing else; the creator's 33 comments on its first
// 2:20 were a third overlaps, hidden things, subjects off the middle and sentences with nothing shown, and the review
// measures that existed were rectangles (two pieces side by side "overlapped") and never ran. Here each moment worth
// looking at is drawn with its owner map (src/mg/own.ts: who shows in every cell, who covers whom) and its attention map
// (src/mg/attention.ts: where the weight sits), the take's graph is sampled on the voice, and what reads wrong is said
// in a line with its numbers: things hidden, cut by the frame, under the held tag; the subject away from the middle,
// small, or outweighed by what the voice is not on; names far from what they name, arrows that stop short of the piece
// they reach; sentences with nothing new in the picture; things that pop or arrive together.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { evaluate } from '../../src/mg/evaluate.ts';
import { solveTiming } from '../../src/mg/time.ts';
import type { CoveredWord, ShownWord } from '../../src/mg/crossings.ts';
import type { FrameOwn } from '../../src/mg/render3d-page.ts';
import type { OwnNode } from '../../src/mg/own.ts';
import type { ComponentDef, Instance, LayerState, MotionDoc, MotionPart, NodeRel, Sequence } from '../../src/mg/types.ts';
import { durationOf, frameOf, type StoryScene, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { ROOT } from '../paths.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { readRules, type DesignRules } from './rules.ts';
import { componentsOf, readMotion, spanOf, takeVoice, takeWords } from './store.ts';
import { camMoves, clockOf, craftFound, watchScenes, watchSeq, type Sample, type Sig, type Snap, type Watched } from './watch.ts';

/** The measures' limits; a video's rulebook (look/rules.json limits) turns any of them. */
export const LIMITS = {
  /** a node counts as hidden by another when that one covers this share of its in-frame silhouette */
  hiddenMin: 0.06,
  /** under this share of it showing, its being hidden is hard even when the voice is not on it */
  hiddenHard: 0.35,
  /** cut by the frame: less than this share of it inside, and more than cutMin */
  cutShare: 0.97, cutMin: 0.05,
  /** pressed against an edge: its silhouette this share of the frame's width from it */
  edgeGap: 0.008,
  /** the held tag covering this share of something */
  heldCover: 0.05,
  /** the subject this far from the middle (shares of the width, the height), the other half this empty */
  offX: 0.17, offY: 0.2, emptyHalf: 0.15,
  /** the subject smaller than this share of the frame on both axes */
  smallShare: 0.2,
  /** something the voice is not on holding this share of the picture, and this many times the subject's */
  stolenShare: 0.25, stolenRatio: 1.2,
  /** a placeholder (rel.role slot) holding this share while the voice is not on it */
  slotShare: 0.04,
  /** the weight squeezed into this share of the frame, or one side third this empty while the other holds 30% */
  emptyBox: 0.22, emptyThird: 0.03,
  /** left on screen unchanged and unused: its weight, for how long, and not used in the next seconds */
  staleWeight: 0.06, staleFor: 8, staleNext: 4,
  /** a name this far from what it names: a share of the frame's height, or of the named thing's height (the larger);
   *  the creator's pictures set names at the piece's foot, nearly touching it */
  labelGap: 0.035, labelGapRel: 0.15,
  /** an arrow's tip short of the piece it reaches, or sunk into it, in world units (toward a crowd, six times as short) */
  linkShort: 12, linkDeep: 16,
  /** a logo tag shown longer than this (seconds) */
  logoStay: 4.5,
  /** what counts as something happening in the picture: a share of the frame (words alone, a smaller one); for the
   *  quiet stretches a smaller thing counts (a logo lighting up) */
  shownArea: 0.01, wordsArea: 0.005, quietArea: 0.004,
  /** stretches with the voice speaking and nothing new in the picture: in the opening, after it (seconds); the opening's length */
  quietOpening: 3, quiet: 6, opening: 60,
  /** still stretches (nothing on screen moving) this long are hard */
  stillHard: 3,
  /** how much a node's picture must change (mean ΔE of its small grid) to be something happening */
  stateDE: 8,
  /** a node travelling this share of the frame's width within a second */
  travel: 0.05,
};
export type Limits = typeof LIMITS;

export interface Finding {
  /** the same however moments and pixels move: "hidden|friends|phone", "unshown|stop-here|3" */
  key: string;
  kind: string;
  level: 'hard' | 'soft';
  /** whose it is in the review loop */
  spec: 'staging' | 'teacher' | 'art' | 'motion';
  scene: string;
  /** moments of the scene it holds at, seconds into the scene */
  at: number[];
  line: string;
  nodes: string[];
  /** allowed in the take (Sequence.allow), with this reason */
  allowed?: string;
}
export interface ComposeReport {
  key: string;
  findings: Finding[];
  text: string;
  pictures: { scene: string; t: number; jpeg: string; about: string }[];
  stats: { frames: number; ms: number; hard: number; soft: number; allowed: number };
  /** the first and the last view with something weighty in it, for a twin across takes (scripts/compose.ts) */
  edges?: { first?: Edge; last?: Edge; end: number };
  debug?: { events: { t: number; id: string; kind: string; area: number; held: boolean; words: boolean }[]; sentences: { scene: string; n: number; start: number; end: number; text: string }[]; frames: { t: number; settled: boolean; focus: string[]; declared: boolean }[] };
}
interface Edge { t: number; cam: number[]; nodes: { id: string; type: string; weight: number }[] }
export interface ComposeOpts {
  scenes?: string[]; from?: number; to?: number;
  pictures?: 'failing' | 'none'; most?: number;
  /** relations and focus laid over a take that has none (a fixture: docs/staging-checks/baseline-fixture.json) */
  rel?: Record<string, NodeRel>; focus?: Sequence['focus'];
  /** still stretches by the frames' brightness (sig, as a viewer sees them; the default) or by the graph */
  still?: 'sig' | 'graph';
  /** keep the report under renders/compose/<board>/<key>.json (true for a saved take) */
  save?: boolean;
  /** also the events, sentences and each frame's focus in the report (to tune the measures) */
  debug?: boolean;
}

/** A frame drawn with its maps, on the take's clock. */
export interface MeasuredFrame { t: number; scene: string; own?: FrameOwn; words?: ShownWord[]; covered?: CoveredWord[]; jpeg?: string; settled: boolean; focus: Focus }
interface Focus { ids: string[]; group: string[]; declared: boolean }
/** What the frame-level findings need beside the frames. */
export interface ComposeCtx {
  frame: [number, number]; limits: Limits; rel: Map<string, NodeRel>; types: Map<string, string>; means: Map<string, string | undefined>;
  /** a node's state at a moment of the take's clock (its place and params: arrow tips) */
  snapAt?: (id: string, t: number) => Snap | undefined;
  /** each node's placed scale and opacity: a link that is growing, shrinking or fading is on its way in or out */
  base?: Map<string, { sc: number; a: number }>;
  /** video time of the take's clock 0 */
  offset: number;
}

const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;
const pc = (v: number) => `${Math.round(v * 100)}%`;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const STOP = new Set(['this', 'that', 'with', 'from', 'your', 'have', 'into', 'only', 'what', 'when', 'they', 'them', 'then', 'than', 'more', 'most', 'each', 'every', 'just', 'also', 'over', 'here', 'there', 'were', 'will', 'which', 'about']);
/** Channels that run round and round (a crowd walking, beads riding): alive, never "something happening". */
const LOOPING = new Set(['walk', 'flow', 'busy', 'spin', 'steam', 'pulse', 'scroll', 'float', 'stream', 'caret', 'bob']);
/** Channels that bring a thing in. */
const REVEAL = ['in', 'count', 'rise', 'draw', 'write', 'type', 'photo', 'paper', 'open', 'fill'];
/** Types too common to be a twin when two show (a name, an arrow, a token). */
const GENERIC = new Set(['label', 'pill', 'track', 'path', 'token', 'status', 'logotile', 'block', 'crowd', 'photocard', 'slot', 'halo', 'table', 'tiles', 'title', 'paper', 'camera', 'group']);

const named = (ctx: Pick<ComposeCtx, 'types'>, id: string) => { const t = ctx.types.get(id); return t && t !== id ? `${id} (${t})` : id; };
const boxPct = (b: [number, number, number, number], [FW, FH]: [number, number]) => `x ${Math.round(b[0] / FW * 100)}–${Math.round((b[0] + b[2]) / FW * 100)}%, y ${Math.round(b[1] / FH * 100)}–${Math.round((b[1] + b[3]) / FH * 100)}%`;
const isWordsNode = (type: string | undefined, rel?: NodeRel) => type === 'label' || type === 'pill' || type === 'title' || rel?.role === 'name' || rel?.role === 'hud';
const isHeld = (n: OwnNode | undefined, rel?: NodeRel) => !!n?.held || rel?.role === 'hud';

// ── frame-level findings ──

/** One frame's findings (the hold rule and levels that need time are the caller's). */
function frameFindings(f: MeasuredFrame, ctx: ComposeCtx): Omit<Finding, 'scene' | 'at'>[] {
  const out: Omit<Finding, 'scene' | 'at'>[] = [], L = ctx.limits, own = f.own, [FW, FH] = ctx.frame;
  if (!own || !own.nodes.length) return out;
  const cells = own.grid[0] * own.grid[1], byId = new Map(own.nodes.map(n => [n.id, n]));
  const rel = (id: string) => ctx.rel.get(id);
  const field = (n: OwnNode) => rel(n.id)?.role === 'field' || (n.box[2] * n.box[3] >= 0.6 * FW * FH);
  const inFocus = (id: string) => f.focus.group.includes(id);
  const focusNote = f.focus.ids.length ? ` (focus ${f.focus.declared ? 'declared' : 'guessed'}: ${f.focus.ids.slice(0, 4).join(', ')})` : '';
  const add = (x: Omit<Finding, 'scene' | 'at'>) => out.push(x);

  // an arrow's ends: declared (rel from, to), else the pieces its start and tip touch (a take staged before rel)
  const endsOf = (id: string): string[] => {
    const r = rel(id); if (r?.from || r?.to) return [r.from, r.to].filter((x): x is string => !!x);
    const s = ctx.snapAt?.(id, f.t); if (!s || !own.foot || (s.type !== 'track' && s.type !== 'path')) return [];
    const tips = linkTips(s); if (!tips) return [];
    return Object.entries(own.foot).filter(([k, poly]) => k !== id && poly.length >= 3 && (signedDist(tips.tip, poly) < 30 || signedDist(tips.start, poly) < 30)).map(([k]) => k);
  };
  // hidden: a node another covers (words have their own findings below)
  for (const n of own.nodes) {
    if (isHeld(n, rel(n.id)) || field(n) || n.inFrame < 12 || isWordsNode(n.type, rel(n.id))) continue;
    const rn = rel(n.id), linkEnds = n.type === 'track' || n.type === 'path' || rn?.role === 'link' ? endsOf(n.id) : [];
    for (const [c, k] of Object.entries(n.by)) {
      const share = k / n.inFrame; if (share < L.hiddenMin) continue;
      const cn = byId.get(c), rc = rel(c);
      if (isHeld(cn, rc)) continue;                                        // the held tag: its own finding
      if (rn?.on === c || rc?.on === n.id) continue;                       // stands on it by design
      if (linkEnds.includes(c)) continue;                                // an arrow running under its own end
      if ((rc?.role === 'payload' || rc?.role === 'mark') && rc?.on === n.id) continue;
      if (rn?.role === 'payload' && rc?.role === 'payload' && rn.on && rn.on === rc.on) continue;   // a heap going into one container
      const showing = n.seen / n.inFrame, hard = true;
      add({ key: `hidden|${n.id}|${c}`, kind: 'hidden', level: hard ? 'hard' : 'soft', spec: 'staging', nodes: [n.id, c],
        line: `${named(ctx, n.id)} is ${pc(1 - showing)} hidden${Object.keys(n.by).length > 1 ? `, ${pc(share)} of it` : ''} behind ${named(ctx, c)}, ${boxPct(n.box, ctx.frame)}: move it clear, or take it out if this beat does not need it.${inFocus(n.id) ? ' The voice is on it.' : ''}` });
    }
  }
  // collision: a piece lying on a field (a cap in the roadmap's ring) spilling over the field's own pieces
  for (const n of own.nodes) {
    if (!field(n)) continue;
    for (const [c, k] of Object.entries(n.by)) {
      const cn = byId.get(c); if (!cn || rel(c)?.on !== n.id || cn.inFrame < 12) continue;
      const share = k / cn.inFrame; if (share < .12) continue;   // (under 12%: the iso depth overlap every cap in the field has with the one behind it)
      add({ key: `collide|${c}|${n.id}`, kind: 'hidden', level: 'hard', spec: 'staging', nodes: [c, n.id], line: `${named(ctx, c)} collides with ${named(ctx, n.id)}: ${pc(share)} of it lies over the field's own pieces, ${boxPct(cn.box, ctx.frame)}. Keep it inside its own place (size, height, turn).` });
    }
  }
  // words hidden or partly covered
  for (const w of f.covered ?? []) {
    const cn = byId.get(w.cover), rc = rel(w.cover), rw = rel(w.by);
    if (rw?.on === w.cover) continue;
    if (isHeld(cn, rc)) { add({ key: `held|${w.cover}|${w.by}`, kind: 'held', level: 'hard', spec: 'staging', nodes: [w.cover, w.by], line: `the held tag ${w.cover} covers "${clip(w.s, 40)}" (${w.by}): frame so the top band stays clear of words.` }); continue; }
    if (w.all) add({ key: `hid|${w.by}|${w.cover}`, kind: 'hid', level: 'hard', spec: 'staging', nodes: [w.by, w.cover], line: `"${clip(w.s, 40)}" (${w.by}) is hidden behind ${named(ctx, w.cover)}.` });
    else add({ key: `cover|${w.by}|${w.cover}`, kind: 'cover', level: 'hard', spec: 'staging', nodes: [w.by, w.cover], line: `"${clip(w.s, 40)}" (${w.by}) is partly covered by ${named(ctx, w.cover)}: about ${w.letters} of its ${w.of} letters, x ${Math.round(w.at[0] / FW * 100)}%, y ${Math.round(w.at[1] / FH * 100)}%.` });
  }
  // cut by the frame, pressed against it, under the held tag
  for (const n of own.nodes) {
    const rn = rel(n.id);
    if (isHeld(n, rn)) continue;
    const inside = n.inFrame / n.full;
    // active: in focus, or changing in this frame (lifting, lighting, turning): never cut, even mid-move or when it may bleed
    const active = inFocus(n.id) || (n.move ?? 0) > 0;
    if ((f.settled || active) && !field(n) && (!rn?.bleed || active) && inside < L.cutShare && inside > L.cutMin) {
      const b = n.box, side = b[0] < 0 ? 'left' : b[0] + b[2] > FW ? 'right' : b[1] < 0 ? 'top' : 'bottom';
      add({ key: `cut|${n.id}`, kind: 'cut', level: 'hard', spec: 'staging', nodes: [n.id], line: `${named(ctx, n.id)} is cut by the frame's ${side} edge: ${pc(1 - inside)} of it is outside.${inFocus(n.id) ? ' The voice is on it.' : active ? ' It is animating.' : ''}` });
    } else if (f.settled && !field(n) && !rn?.bleed && inside >= L.cutShare && n.seenBox) {
      const s = n.seenBox, g = [s[0], s[1], FW - s[0] - s[2], FH - s[1] - s[3]], k = g.findIndex(v => v < FW * L.edgeGap);
      if (k >= 0) add({ key: `edge|${n.id}`, kind: 'edge', level: 'hard', spec: 'staging', nodes: [n.id], line: `${named(ctx, n.id)} is pressed against the frame's ${['left', 'top', 'right', 'bottom'][k]} edge (${Math.round(Math.max(0, g[k]))} px).` });
    }
    for (const [c, k] of Object.entries(n.by)) {
      const cn = byId.get(c);
      if (!isHeld(cn, rel(c)) || field(n)) continue;
      if (k / n.inFrame >= L.heldCover) add({ key: `held|${c}|${n.id}`, kind: 'held', level: 'hard', spec: 'staging', nodes: [c, n.id], line: `the held tag ${c} covers ${pc(k / n.inFrame)} of ${named(ctx, n.id)}: frame lower, or keep the top band clear.` });
    }
  }
  // the subject: where it is, how big, and what outweighs it (a settled camera; a moving one is on its way)
  const att = own.attention;
  if (f.settled && att && att.total > 1) {
    const subj = f.focus.group.map(id => byId.get(id)).filter((n): n is OwnNode => !!n && !!n.seen && !isHeld(n, rel(n.id)));
    const focusW = subj.reduce((s, n) => s + (n.weight ?? 0), 0);
    if (subj.length) {
      const seen = subj.reduce((s, n) => s + n.seen, 0), cx = subj.reduce((s, n) => s + n.centre![0] * n.seen, 0) / seen, cy = subj.reduce((s, n) => s + n.centre![1] * n.seen, 0) / seen;
      const dx = cx / FW - 0.5, dy = cy / FH - 0.5, [gw, gh] = att.cell;
      // the weight in the half away from the subject (the held tag left out of the map)
      const half = (left: boolean) => { let a = 0, t = 0; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const v = att.grid[y * gw + x]; t += v; if ((x < gw / 2) === left) a += v; } return t ? a / t : 0; };
      const halfV = (top: boolean) => { let a = 0, t = 0; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const v = att.grid[y * gw + x]; t += v; if ((y < gh / 2) === top) a += v; } return t ? a / t : 0; };
      const other = Math.abs(dx) > L.offX ? half(dx > 0) : Math.abs(dy) > L.offY ? halfV(dy > 0) : 1;
      if (other < L.emptyHalf) {
        const where = Math.abs(dx) > L.offX ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'bottom' : 'top'), opp = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }[where];
        add({ key: `offcentre|${[...f.focus.ids].sort().join('+')}`, kind: 'offcentre', level: f.focus.declared ? 'hard' : 'soft', spec: 'staging', nodes: f.focus.ids,
          line: `the subject (${f.focus.ids.slice(0, 3).join(', ')}) sits at x ${Math.round(cx / FW * 100)}%, y ${Math.round(cy / FH * 100)}%; the ${opp} half of the frame holds ${pc(other)} of the picture. Centre it, or bring what it acts on into the frame.${focusNote}` });
      }
      const bx0 = Math.min(...subj.map(n => n.seenBox![0])), by0 = Math.min(...subj.map(n => n.seenBox![1])), bx1 = Math.max(...subj.map(n => n.seenBox![0] + n.seenBox![2])), by1 = Math.max(...subj.map(n => n.seenBox![1] + n.seenBox![3]));
      if ((bx1 - bx0) < L.smallShare * FW && (by1 - by0) < L.smallShare * FH)
        add({ key: `small|${[...f.focus.ids].sort().join('+')}`, kind: 'small', level: f.focus.declared ? 'hard' : 'soft', spec: 'staging', nodes: f.focus.ids, line: `the subject (${f.focus.ids.slice(0, 3).join(', ')}) is ${pc((by1 - by0) / FH)} of the frame's height and ${pc((bx1 - bx0) / FW)} of its width: frame closer.${focusNote}` });
    }
    if (f.focus.ids.length) {
      // what the voice is not on: by type (two placeholder blocks are one rival), and placeholders on their own
      const rivals = new Map<string, OwnNode[]>();
      for (const n of own.nodes) {
        const rn = rel(n.id);
        if (inFocus(n.id) || isHeld(n, rn) || field(n)) continue;
        if (rn?.role === 'slot' && (n.weight ?? 0) >= L.slotShare)
          add({ key: `slot|${n.id}`, kind: 'stolen', level: f.focus.declared ? 'hard' : 'soft', spec: 'staging', nodes: [n.id], line: `the placeholder ${named(ctx, n.id)} holds ${pc(n.weight ?? 0)} of the picture while the voice is on ${f.focus.ids.slice(0, 3).join(', ')}: a place to come should be quiet (a pale outline on the paper).${focusNote}` });
        (rivals.get(n.type) ?? rivals.set(n.type, []).get(n.type)!).push(n);
      }
      for (const [type, ns] of rivals) {
        const w = ns.reduce((s, n) => s + (n.weight ?? 0), 0);
        if (w >= L.stolenShare && w > L.stolenRatio * focusW)
          add({ key: `stolen|${type}`, kind: 'stolen', level: f.focus.declared ? 'hard' : 'soft', spec: 'staging', nodes: ns.map(n => n.id),
            line: `${ns.slice(0, 3).map(n => n.id).join(' and ')}${ns.length > 3 ? ` and ${ns.length - 3} more` : ''} (${type}) hold ${pc(w)} of the picture while the voice is on ${f.focus.ids.slice(0, 3).join(', ')} (${pc(focusW)}).${focusNote}` });
      }
    }
    // squeezed, or lopsided
    const area = att.box[2] * att.box[3] / (FW * FH), [l, , r] = att.thirds.x;
    if (area < L.emptyBox) add({ key: 'empty|frame', kind: 'empty', level: 'hard', spec: 'staging', nodes: [], line: `everything sits in ${boxPct(att.box, ctx.frame)} (${pc(area)} of the frame).` });
    else if ((l < L.emptyThird && r > 0.3) || (r < L.emptyThird && l > 0.3)) add({ key: 'empty|frame', kind: 'empty', level: 'hard', spec: 'staging', nodes: [], line: `the ${l < L.emptyThird ? 'left' : 'right'} third of the frame is empty (${pc(Math.min(l, r))} of the picture) while the ${l < L.emptyThird ? 'right' : 'left'} holds ${pc(Math.max(l, r))}.` });
  }
  // names far from what they name
  for (const g of own.gaps ?? []) {
    const rn = rel(g.a), nb = byId.get(g.b); if (rn?.role !== 'name' || !nb) continue;
    const limit = Math.max(L.labelGap * FH, L.labelGapRel * nb.box[3]);
    if (f.settled && g.px > limit) add({ key: `labelgap|${g.a}`, kind: 'labelgap', level: 'hard', spec: 'staging', nodes: [g.a, g.b], line: `${named(ctx, g.a)} lies ${g.px} px from ${g.b}, which it names: set it at ${g.b}'s front edge (within ${Math.round(limit)} px).` });
    else if (f.settled && g.behind) add({ key: `labelside|${g.a}`, kind: 'labelside', level: 'hard', spec: 'staging', nodes: [g.a, g.b], line: `${named(ctx, g.a)} lies behind ${g.b}, which it names: put it in front.` });
  }
  // arrows that stop short of the piece they reach, or run into it
  if (own.foot && ctx.snapAt) for (const n of own.nodes) {
    const rn = rel(n.id); if (!rn || !(rn.to || rn.from)) continue;
    const s = ctx.snapAt(n.id, f.t), b0 = ctx.base?.get(n.id); if (!s || (s.ch.draw ?? 1) < 0.98 || s.a < 0.98 || (b0 && Math.abs(s.sc - b0.sc) > 0.02 * Math.abs(b0.sc || 1))) continue;
    const tips = linkTips(s); if (!tips) continue;
    for (const [end, target] of [['to', rn.to], ['from', rn.from]] as const) {
      const poly = target ? own.foot[target] : undefined; if (!poly || poly.length < 3 || !byId.has(target!)) continue;
      const d = signedDist(end === 'to' ? tips.tip : tips.start, poly), loose = ctx.types.get(target!) === 'crowd' || !!rel(target!)?.bleed;
      if (d > L.linkShort * (loose ? 6 : 1)) add({ key: `linkend|${n.id}|${end}`, kind: 'linkend', level: 'hard', spec: 'staging', nodes: [n.id, target!], line: `${named(ctx, n.id)}'s ${end === 'to' ? 'arrowhead ends' : 'start lies'} ${Math.round(d)} mm short of ${target}: an arrow ${end === 'to' ? 'ends' : 'starts'} on the side of the piece it ${end === 'to' ? 'reaches' : 'leaves'}.` });
      else if (d < -L.linkDeep && ctx.types.get(target!) !== 'crowd' && !rel(target!)?.bleed) add({ key: `linkend|${n.id}|${end}`, kind: 'linkend', level: 'hard', spec: 'staging', nodes: [n.id, target!], line: `${named(ctx, n.id)}'s ${end === 'to' ? 'arrowhead' : 'start'} runs ${Math.round(-d)} mm into ${target}: end it on the piece's side.` });
    }
  }
  // the same words twice at once
  const tokens = new Map<string, Set<string>>();
  for (const w of f.words ?? []) for (const tok of w.s.toLowerCase().split(/[^a-z]+/)) if (tok.length >= 4 && !STOP.has(tok)) (tokens.get(tok) ?? tokens.set(tok, new Set()).get(tok)!).add(w.by);
  for (const [tok, by] of tokens) {
    if (by.size < 2) continue;
    const ids = [...by], kinds = new Set(ids.map(i => ctx.types.get(i))), linked = ids.some(a => ids.some(b => a !== b && rel(a)?.of === b));
    if (kinds.size > 1 || linked) add({ key: `twice|${tok}`, kind: 'twice', level: 'soft', spec: 'art', nodes: ids, line: `"${tok}" is on screen twice (${ids.slice(0, 3).join(', ')}): say it once.` });
  }
  return out;
}

/** A track's or path's start and tip in world x, z (a track's arrowhead reaches 0.6 of its width past its last point). */
function linkTips(s: Snap): { start: [number, number]; tip: [number, number] } | null {
  const pts = s.params.points as [number, number][] | undefined;
  if (!Array.isArray(pts) || pts.length < 2) return null;
  const w = Number(s.params.w) || 34, isTrack = s.type === 'track', c = Math.cos(s.rot), sn = Math.sin(s.rot);
  const world = ([x, z]: [number, number]): [number, number] => [s.x + (x * c + z * sn) * s.sc, s.z + (-x * sn + z * c) * s.sc];
  const a = pts.at(-2)!, b = pts.at(-1)!, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ext = isTrack ? 0.6 * w : 0;
  const tip: [number, number] = [b[0] + (b[0] - a[0]) / L * ext, b[1] + (b[1] - a[1]) / L * ext];
  const p0 = pts[0], p1 = pts[1], L0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, ext0 = isTrack && s.params.heads === 'both' ? 0.6 * w : 0;
  const start: [number, number] = [p0[0] - (p1[0] - p0[0]) / L0 * ext0, p0[1] - (p1[1] - p0[1]) / L0 * ext0];
  return { start: world(start), tip: world(tip) };
}
/** How far a point lies outside a polygon (negative: inside, by how far from its edge). */
function signedDist(p: [number, number], poly: [number, number][]): number {
  let best = Infinity, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2)), d = Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dz);
    if (d < best) best = d;
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside ? -best : best;
}

/** The frame-level findings of frames already drawn with own, words and covered (the look tool, the review gate), each with its moments. */
export function composeFrames(frames: MeasuredFrame[], ctx: ComposeCtx): Finding[] {
  const found = new Map<string, Finding>();
  for (const f of frames) for (const x of frameFindings(f, ctx)) {
    const k = `${f.scene}|${x.key}`, e = found.get(k);
    if (e) { if (!e.at.includes(f.t)) e.at.push(f.t); if (x.level === 'hard') e.level = 'hard'; }
    else found.set(k, { ...x, scene: f.scene, at: [f.t] });
  }
  return [...found.values()];
}

// ── the take ──

interface Sentence { scene: string; n: number; text: string; start: number; end: number }
interface Ev { t: number; id: string; kind: 'enter' | 'exit' | 'travel' | 'state' | 'reveal'; held: boolean; words: boolean; area: number }

/**
 * A take's voice on its clock, its words where they are known: the voice's alignment (clip-<id>.align.json), else the
 * words the audio analysis estimated (analysis/<clip>.<hash>.json: VoxCPM2 voices give no alignment). Only the
 * measures read the estimate: the takes' clips are solved on what the store gives, so no video moves.
 */
function partsOf(doc: StoryboardDoc, seq: Sequence): MotionPart[] {
  const dir = path.join(ROOT, 'renders', 'voice', doc.id, 'analysis'), files = existsSync(dir) ? readdirSync(dir) : [];
  return takeWords(doc, seq).map(p => {
    if (p.words.length || !p.say) return p;
    const clipId = `${p.scene ?? seq.scene}__${p.id}`, mine = files.filter(f => f.startsWith(`${clipId}.`)).sort((a, b) => statSync(path.join(dir, b)).mtimeMs - statSync(path.join(dir, a)).mtimeMs);
    if (!mine.length) return p;
    try {
      const a = JSON.parse(readFileSync(path.join(dir, mine[0]), 'utf8')) as { words?: { text: string; start: number; end: number }[] };
      return { ...p, words: (a.words ?? []).map(w => ({ text: w.text, start: r2(p.start + w.start), end: r2(p.start + w.end) })) };
    } catch { return p; }
  });
}

/** A take's sentences on its clock, each numbered in its scene. */
function sentencesOf(parts: MotionPart[], seq: Sequence): Sentence[] {
  const out: Sentence[] = [], count = new Map<string, number>();
  const push = (scene: string, text: string, start: number, end: number) => { const n = (count.get(scene) ?? 0) + 1; count.set(scene, n); out.push({ scene, n, text, start, end }); };
  for (const p of parts) {
    const scene = p.scene ?? seq.scene;
    if (!p.words.length) { if (p.say) push(scene, p.say, p.start, p.end); continue; }
    let cur: typeof p.words = [];
    for (const w of p.words) { cur.push(w); if (/[.?!]["'”’)\]]*$/.test(w.text)) { push(scene, cur.map(x => x.text).join(' '), cur[0].start, cur.at(-1)!.end); cur = []; } }
    if (cur.length) push(scene, cur.map(x => x.text).join(' '), cur[0].start, cur.at(-1)!.end);
  }
  return out;
}

/** The names a node goes by, for guessing what the voice is on: its id's words, its type, the words it prints. */
function namesOf(n: Instance): string[] {
  const p = n.params ?? {}, words = [n.id, n.type, ...['text', 'title', 'name', 'top', 'front', 'query', 'caption'].map(k => (typeof p[k] === 'string' ? p[k] as string : ''))].join(' ');
  return [...new Set(words.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 4).map(w => w.replace(/(ies)$/, 'y').replace(/s$/, '')))];
}

/** The nodes that are a field (the roadmap's tiles: the ground of the picture, not a thing in it). */
const fieldsOf = (seq: Sequence) => new Set(seq.instances.filter(n => n.rel?.role === 'field' || n.type === 'tiles').map(n => n.id));
/** The nodes held on the frame whatever the camera does (the status tag). */
const heldOf = (seq: Sequence) => new Set(seq.instances.filter(n => n.rel?.role === 'hud' || n.params?.top === 1 || n.params?.top === true || n.params?.hud === true || n.params?.hud === 1).map(n => n.id));
/** Whether the camera is still at a moment (not travelling the tenth of a second either side). */
const settledMaker = (S: Sample[], dt: number) => (t: number) => { const k = Math.round(t / dt); return !(S[k - 1] && S[k] && camMoves(S[k - 1], S[k])) && !(S[k] && S[k + 1] && camMoves(S[k], S[k + 1])); };
/**
 * What the voice is on at a moment of the take's clock: its declared focus (Sequence.focus), else a guess, what moved
 * in the last 1.2 s and what is named about then; with each node that names, marks or stands for one of them.
 */
function focusMaker(seq: Sequence, S: Sample[], dt: number, spoken: { text: string; start: number }[]): (t: number) => Focus {
  const nameMap = new Map(seq.instances.map(n => [n.id, namesOf(n)])), fields = fieldsOf(seq), heldIds = heldOf(seq);
  const sampleAt = (t: number) => S[Math.max(0, Math.min(S.length - 1, Math.round(t / dt)))];
  let lastGuess: { t: number; ids: string[] } | null = null;
  return (t: number): Focus => {
    const decl = (seq.focus ?? []).filter(x => t >= x.at[0] && t < x.at[1]).flatMap(x => x.ids);
    let ids: string[], declared = decl.length > 0;
    if (declared) ids = [...new Set(decl)];
    else {
      const k1 = Math.round(t / dt), k0 = Math.max(1, k1 - Math.round(1.2 / dt)), moved = new Set<string>();
      for (let k = k0; k <= k1 && k < S.length; k++) for (const [id, s] of S[k].nodes) {
        if (id === 'camera' || heldIds.has(id) || fields.has(id) || !s.shown) continue;
        const p = S[k - 1].nodes.get(id); if (!p) continue;
        if (Math.abs(p.x - s.x) > 0.4 || Math.abs(p.z - s.z) > 0.4 || Math.abs(p.y - s.y) > 0.4 || Math.abs(p.sc - s.sc) > 0.002 || p.shown !== s.shown || Object.keys(s.ch).some(c => !LOOPING.has(c) && Math.abs((p.ch[c] ?? 0) - (s.ch[c] ?? 0)) > 0.002)) moved.add(id);
      }
      const said = spoken.filter(x => x.start >= t - 1.5 && x.start <= t + 0.5).flatMap(x => x.text.toLowerCase().split(/[^a-z0-9]+/).filter(v => v.length >= 4).map(v => v.replace(/(ies)$/, 'y').replace(/s$/, '')));
      const now = sampleAt(t);
      const namedNow = [...nameMap].filter(([id, ns]) => now?.nodes.get(id)?.shown && !heldIds.has(id) && ns.some(n => said.includes(n))).map(([id]) => id);
      ids = [...new Set([...moved, ...namedNow])];
      if (!ids.length && lastGuess && t - lastGuess.t <= 6) ids = lastGuess.ids;
      if (ids.length) lastGuess = { t, ids };
    }
    // a name, a mark, a logo or a payload of what the voice is on is part of the subject
    const group = [...new Set([...ids, ...seq.instances.filter(n => n.rel?.of && ids.includes(n.rel.of) && ['name', 'mark', 'logo', 'payload'].includes(n.rel.role ?? 'name')).map(n => n.id)])];
    return { ids, group, declared };
  };
}

/** Draws frames of a take with everything the measures read; `seq` need not be saved (the board's code for its types). */
async function drawMeasured(doc: StoryboardDoc, motion: MotionDoc, seq: Sequence, defs: Record<string, ComponentDef>, times: number[], pairs: [string, string][]) {
  const { drawSequenceFrames } = await import('./frames.ts');
  const out: Awaited<ReturnType<typeof drawSequenceFrames>> = [];
  for (let k = 0; k < times.length; k += 12) out.push(...await drawSequenceFrames(doc, motion, seq, defs, times.slice(k, k + 12), { width: 640, crossings: true, words: true, owners: { motion: 0.2, foot: true, ...(pairs.length && { pairs }) } }));
  return out;
}

/**
 * The frame-level findings of frames a caller drew itself with own, words and covered (the chat's look tool, the review
 * gate): `frames` on the take's clock. Each finding's moments stay on the take's clock.
 */
export async function composeLines(doc: StoryboardDoc, motion: MotionDoc, key: string, frames: { t: number; own?: FrameOwn; words?: ShownWord[]; covered?: CoveredWord[] }[]): Promise<Finding[]> {
  const seq = motion.sequences[key]; if (!seq || seq.dim !== '3d' || !frames.length) return [];
  const { defs } = await componentsOf(doc.id, motion), rules = await readRules(doc.id).catch(() => null), L: Limits = { ...LIMITS, ...(rules?.limits as Partial<Limits> | undefined) };
  const w = watchSeq(doc, seq, defs, key), S = w.samples, dt = w.dt, span = spanOf(doc, seq), parts = partsOf(doc, seq);
  const focusAt = focusMaker(seq, S, dt, parts.flatMap(p => p.words)), settledAt = settledMaker(S, dt);
  const sceneAt = (t: number) => [...span].reverse().find(x => t >= x.at - 1e-6)?.scene.id ?? seq.scene;
  const ctx: ComposeCtx = { frame: frameOf(doc), limits: L, rel: new Map(seq.instances.filter(n => n.rel).map(n => [n.id, n.rel!])), types: new Map(seq.instances.map(n => [n.id, n.type])), means: new Map(seq.instances.map(n => [n.id, n.means])), base: new Map(seq.instances.map(n => [n.id, { sc: n.at?.sc ?? 1, a: n.at?.a ?? 1 }])), snapAt: (id, t) => S[Math.max(0, Math.min(S.length - 1, Math.round(t / dt)))]?.nodes.get(id), offset: span[0].scene.start };
  return composeFrames([...frames].sort((a, b) => a.t - b.t).map(f => ({ t: f.t, scene: sceneAt(f.t), own: f.own, words: f.words, covered: f.covered, settled: settledAt(f.t), focus: focusAt(f.t) })), ctx);
}

/** A take that is saved, by key. */
export async function composeTake(board: string, key: string, o: ComposeOpts = {}): Promise<ComposeReport> {
  const doc = await readStoryboard(board), motion = await readMotion(board);
  const seq = motion?.sequences[key];
  if (!motion || !seq) throw Object.assign(new Error(`No take "${key}".`), { status: 404 });
  if (seq.dim !== '3d') throw Object.assign(new Error(`${key} is a 2D take: the composition measures are for 3D takes.`), { status: 400 });
  const { defs } = await componentsOf(board, motion);
  return composeSeq(doc, motion, seq, defs, { save: true, ...o }, key);
}

/** A take, saved or not (the sequence agent's candidate): its findings, the report and its pictures. */
export async function composeSeq(doc: StoryboardDoc, motion: MotionDoc, given: Sequence, defs: Record<string, ComponentDef>, o: ComposeOpts = {}, key = `${given.scene}@candidate`): Promise<ComposeReport> {
  const t0 = Date.now(), rules = await readRules(doc.id).catch(() => null), L: Limits = { ...LIMITS, ...(rules?.limits as Partial<Limits> | undefined) };
  const seq: Sequence = { ...given, instances: given.instances.map(n => (o.rel?.[n.id] ? { ...n, rel: { ...n.rel, ...o.rel[n.id] } } : n)), ...(o.focus && { focus: o.focus }) };
  const FR = frameOf(doc), span = spanOf(doc, seq), offset = span[0].scene.start;
  const w: Watched = watchSeq(doc, seq, defs, key), S = w.samples, dt = w.dt;
  const snapAt = (id: string, t: number) => S[Math.max(0, Math.min(S.length - 1, Math.round(t / dt)))]?.nodes.get(id);
  const sampleAt = (t: number) => S[Math.max(0, Math.min(S.length - 1, Math.round(t / dt)))];
  const rel = new Map(seq.instances.filter(n => n.rel).map(n => [n.id, n.rel!])), types = new Map(seq.instances.map(n => [n.id, n.type])), means = new Map(seq.instances.map(n => [n.id, n.means]));
  const ctx: ComposeCtx = { frame: FR, limits: L, rel, types, means, snapAt, offset, base: new Map(seq.instances.map(n => [n.id, { sc: n.at?.sc ?? 1, a: n.at?.a ?? 1 }])) };
  const scenes = span.filter(x => (!o.scenes || o.scenes.includes(x.scene.id))).map(x => ({ scene: x.scene, a0: x.at, a1: x.at + durationOf(x.scene) }))
    .filter(x => (o.from === undefined || x.a1 > o.from) && (o.to === undefined || x.a0 < o.to));
  const sceneOf = (t: number) => scenes.find(x => t >= x.a0 - 1e-6 && t < x.a1) ?? scenes.at(-1)!;
  const inRange = (t: number) => scenes.some(x => t >= x.a0 && t < x.a1) && (o.from === undefined || t >= o.from) && (o.to === undefined || t <= o.to);
  const parts = partsOf(doc, seq), sentences = sentencesOf(parts, seq).filter(s => scenes.some(x => x.scene.id === s.scene));
  const spoken = parts.flatMap(p => p.words);
  // the watch's words too, where the store had none (said and shown, the stills' captions)
  if (!w.words.length) w.words = parts.flatMap(p => p.words.map(x => ({ text: x.text, start: x.start, end: x.end, part: p.id, scene: p.scene ?? seq.scene })));
  // a node exactly at a moment (the samples are a tenth of a second apart: too coarse to tell a pop from a grow)
  const timingX = solveTiming(seq, takeVoice(doc, seq)), all = defs;
  const exactAt = (id: string, t: number): { sc: number; a: number; x: number; y: number; z: number; ch: Record<string, number> } | undefined => {
    const find = (ls: LayerState[]): LayerState | undefined => { for (const l of ls) { if (l.id === id) return l; const k = find(l.children); if (k) return k; } return undefined; };
    try { const l = find(evaluate(seq, t, { timing: timingX, defs: all }).layers); return l && { sc: l.at.sc, a: l.at.a, x: l.at.x, y: l.at.y, z: l.at.z, ch: l.ch }; } catch { return undefined; }
  };

  const fields = fieldsOf(seq), heldIds = heldOf(seq), focusAt = focusMaker(seq, S, dt, spoken), settledAt = settledMaker(S, dt);

  // ── what changes, from the graph: runs of change per node (looping channels left out) ──
  const runs: { id: string; a: number; b: number; what: 'show' | 'hide' | 'move' | 'ch'; delta: number }[] = [];
  {
    const open = new Map<string, { a: number; b: number; what: 'move' | 'ch'; delta: number }>();
    for (let k = 1; k < S.length; k++) {
      const prev = S[k - 1], cur = S[k], t = cur.t, touched = new Set<string>();
      for (const [id, s] of cur.nodes) {
        if (id === 'camera') continue;
        const p = prev.nodes.get(id); if (!p) continue;
        const was = p.shown && p.a >= 0.3, is = s.shown && s.a >= 0.3;
        if (!was && is) runs.push({ id, a: prev.t, b: t, what: 'show', delta: 1 });
        if (was && !is) runs.push({ id, a: prev.t, b: t, what: 'hide', delta: 1 });
        if (!was && !is) continue;
        const moved = Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) > 0.4 || Math.abs(p.sc - s.sc) > 0.004 || Math.abs(p.rot - s.rot) > 0.004;
        let dch = 0; for (const c of Object.keys(s.ch)) if (!LOOPING.has(c) && !defs[s.type]?.channels?.[c]?.about?.includes('loops')) dch = Math.max(dch, Math.abs((p.ch[c] ?? 0) - (s.ch[c] ?? 0)));
        for (const [what, on, d] of [['move', moved, 1], ['ch', dch > 0.003, dch]] as const) {
          const k2 = `${id}|${what}`;
          if (on) { touched.add(k2); const r = open.get(k2); if (r) { r.b = t; r.delta += d; } else open.set(k2, { a: prev.t, b: t, what, delta: d }); }
        }
      }
      for (const [k2, r] of open) if (!touched.has(k2)) { runs.push({ id: k2.slice(0, k2.lastIndexOf('|')), ...r }); open.delete(k2); }
    }
    for (const [k2, r] of open) runs.push({ id: k2.slice(0, k2.lastIndexOf('|')), ...r });
  }
  const camRuns: { a: number; b: number }[] = [];
  for (let k = 1, a = -1; k <= S.length; k++) { const mv = k < S.length && camMoves(S[k - 1], S[k]); if (mv && a < 0) a = S[k - 1].t; if (!mv && a >= 0) { camRuns.push({ a, b: S[k - 1].t }); a = -1; } }

  // ── the moments drawn ──
  const { settledMoments, changingMoments } = await import('./frames.ts');
  const want = new Set<number>(), q = (t: number) => Math.round(t * 20) / 20;
  for (const x of scenes) {
    const mine: number[] = [], extra: number[] = [];
    const pushIn = (arr: number[], t: number) => { if (t >= x.a0 + 0.05 && t < x.a1 - 0.05 && inRange(t)) arr.push(q(t)); };
    for (const t of settledMoments(doc, seq, 400)) pushIn(extra, t);
    for (const t of changingMoments(doc, seq, 200)) pushIn(extra, t);
    for (const s of sentences.filter(z => z.scene === x.scene.id)) { pushIn(mine, s.start + 0.1); pushIn(mine, (s.start + s.end) / 2); pushIn(mine, s.end + 0.3); }
    // change groups: just before and just after, so a frame either side can say whether a viewer sees it
    const rs = runs.filter(r => r.b > x.a0 && r.a < x.a1).sort((a, b) => a.a - b.a), groups: { a: number; b: number }[] = [];
    for (const r of rs) { const g = groups.at(-1); if (g && r.a <= g.b + 0.5) g.b = Math.max(g.b, r.b); else groups.push({ a: r.a, b: r.b }); }
    for (const g of groups) { pushIn(mine, g.a - 0.1); pushIn(mine, Math.min(g.b, g.a + 1.2) + 0.25); }
    for (const c of camRuns.filter(c => c.b > x.a0 && c.a < x.a1)) { pushIn(mine, c.a - 0.1); pushIn(mine, c.b + 0.15); }
    for (let t = x.a0 + 0.3; t < x.a1; t += 1.5) pushIn(extra, t);
    const most = Math.max(24, Math.round((x.a1 - x.a0) / 0.9)), all = [...new Set(mine)].sort((a, b) => a - b);
    const kept: number[] = []; for (const t of all) if (!kept.some(u => Math.abs(u - t) < 0.2)) kept.push(t);
    const rest = [...new Set(extra)].sort((a, b) => a - b).filter(t => !kept.some(u => Math.abs(u - t) < 0.4));
    while (kept.length < most && rest.length) kept.push(rest.splice(Math.floor(rest.length / 2), 1)[0]);
    (kept.length > most * 1.6 ? kept.filter((_, i) => i % Math.ceil(kept.length / (most * 1.6)) === 0) : kept).forEach(t => want.add(t));
  }
  const pairs: [string, string][] = seq.instances.filter(n => n.rel?.role === 'name' && n.rel.of).map(n => [n.id, n.rel!.of!]);
  const times = [...want].sort((a, b) => a - b);
  const toMeasured = (f: Awaited<ReturnType<typeof drawMeasured>>[number]): MeasuredFrame => ({ t: f.t, scene: sceneOf(f.t).scene.id, own: f.own, words: f.words, covered: f.covered, jpeg: f.jpeg, settled: settledAt(f.t), focus: focusAt(f.t) });
  const frames = (await drawMeasured(doc, motion, seq, defs, times, pairs)).filter(f => !f.error).map(toMeasured).sort((a, b) => a.t - b.t);

  // ── frame findings, held 0.3 s either side when seen once ──
  let found = composeFrames(frames, ctx);
  const lone = [...new Set(found.filter(f => f.at.length === 1).map(f => f.at[0]))];
  if (lone.length) {
    const near = lone.flatMap(t => [r2(t - 0.3), r2(t + 0.3)]).filter(t => t >= 0 && t <= w.samples.at(-1)!.t && !frames.some(f => Math.abs(f.t - t) < 0.02));
    const extra = near.length ? (await drawMeasured(doc, motion, seq, defs, [...new Set(near)], pairs)).filter(f => !f.error).map(toMeasured) : [];
    const keysAt = new Map(extra.map(f => [r2(f.t), new Set(frameFindings(f, ctx).map(x => x.key))]));
    found = found.filter(f => f.at.length > 1 || [r2(f.at[0] - 0.3), r2(f.at[0] + 0.3)].filter(x => keysAt.has(x)).every(x => keysAt.get(x)!.has(f.key)));
  }
  // levels that need time: the subject away from the middle hard when declared and held a second; outweighed, two
  for (const f of found) {
    const spanT = f.at.length ? Math.max(...f.at) - Math.min(...f.at) : 0;
    if (f.kind === 'offcentre' && f.level === 'hard' && spanT < 1) f.level = 'soft';
    if (f.kind === 'stolen' && f.level === 'hard' && spanT < 2) f.level = 'soft';
  }
  // ── stale: unchanged, weighty and unused for long ──
  for (const x of scenes) {
    const fs = frames.filter(f => f.scene === x.scene.id && f.own);
    const since = new Map<string, { t: number; sig?: number[] }>();
    for (const f of fs) for (const n of f.own!.nodes) {
      if ((n.weight ?? 0) < L.staleWeight || f.focus.group.includes(n.id) || isHeld(n, rel.get(n.id)) || fields.has(n.id)) { since.delete(n.id); continue; }
      const p = since.get(n.id);
      if (!p || !n.sig || !p.sig || sigDE(p.sig, n.sig) > 4) { since.set(n.id, { t: f.t, sig: n.sig }); continue; }
      if (f.t - p.t >= L.staleFor && !frames.some(g => g.t > f.t && g.t <= f.t + L.staleNext && g.focus.group.includes(n.id)) && !found.some(z => z.key === `stale|${n.id}` && z.scene === x.scene.id))
        found.push({ key: `stale|${n.id}`, kind: 'stale', level: 'soft', spec: 'staging', scene: x.scene.id, at: [r2(f.t)], nodes: [n.id], line: `${named(ctx, n.id)} has not changed for ${r1(f.t - p.t)} s, holds ${pc(n.weight ?? 0)} of the picture, and this beat does not use it: clear it.` });
    }
  }

  // ── what happens in the picture: events, with how much of the frame they take ──
  // how much of the frame a node takes: its cells, or for words the box they fill (a word's ink is thin, its reading is not)
  const seenShare = (f: MeasuredFrame, id: string) => { const n = f.own?.nodes.find(m => m.id === id); if (!n || !f.own) return 0; if (isWordsNode(n.type, rel.get(id)) && n.seenBox) return n.seenBox[2] * n.seenBox[3] / (FR[0] * FR[1]); return n.seen / (f.own.grid[0] * f.own.grid[1]); };
  const areaNear = (id: string, a: number, b: number) => { const fs = frames.filter(f => f.t >= a - 0.05 && f.t <= b + 0.05 && f.own); return fs.length ? Math.max(...fs.map(f => seenShare(f, id))) : -1; };
  const events: Ev[] = [];
  // (an aside is held in the frame's corner, and is the picture of its sentence: its changes count)
  const kindOf = (id: string) => ({ held: heldIds.has(id) && rel.get(id)?.role !== 'aside', words: isWordsNode(types.get(id), rel.get(id)) });
  // a long run of change is several things happening: judged a second and a bit at a time (three filters tapped in turn)
  const pieces = runs.flatMap(r => (r.what !== 'ch' || r.b - r.a <= 1.4 ? [r] : Array.from({ length: Math.ceil((r.b - r.a) / 1.2) }, (_, k) => ({ ...r, a: r.a + k * 1.2, b: Math.min(r.b, r.a + (k + 1) * 1.2), delta: r.delta / Math.ceil((r.b - r.a) / 1.2) }))));
  // what moved on screen in each drawn frame (its cells changed since 0.2 s before, the camera still): a change seen
  for (const f of frames) if (f.settled && f.own) {
    for (const n of f.own.nodes) if ((n.move ?? 0) >= L.quietArea * .5 && !fields.has(n.id) || (fields.has(n.id) && (n.move ?? 0) >= L.quietArea)) events.push({ t: f.t, id: n.id, kind: 'state', ...kindOf(n.id), area: n.move ?? 0 });
    // (light and shadows moving, no node's: a glow spreading across the paper)
    const lm = f.own.attention?.looseMove ?? 0; if (lm >= L.quietArea) events.push({ t: f.t, id: '(light)', kind: 'state', held: false, words: false, area: lm });
  }
  for (const r of pieces) {
    if (r.what === 'show') events.push({ t: r.b, id: r.id, kind: 'enter', ...kindOf(r.id), area: areaNear(r.id, r.b, r.b + 1.2) });
    else if (r.what === 'hide') events.push({ t: r.a, id: r.id, kind: 'exit', ...kindOf(r.id), area: areaNear(r.id, r.a - 1.2, r.a) });
    else if (r.what === 'move') {
      const s0 = sampleAt(r.a), s1 = sampleAt(Math.min(r.b, r.a + 1)), n0 = s0?.nodes.get(r.id), n1 = s1?.nodes.get(r.id), ortho = Number(s0?.cam[7]) || 0;
      if (!n0 || !n1) continue;
      const far = Math.hypot(n1.x - n0.x, n1.z - n0.z, n1.y - n0.y), grew = Math.abs(n1.sc - n0.sc) > 0.15;
      if ((ortho > 0 && far >= L.travel * ortho * FR[0] / FR[1]) || grew) events.push({ t: r.a, id: r.id, kind: 'travel', ...kindOf(r.id), area: areaNear(r.id, r.a - 0.6, r.b + 0.6) });
    } else {
      // a channel changed: something happening when its picture changes (two frames either side), or by a lot
      const fa = [...frames].reverse().find(f => f.t <= r.a + 0.02 && f.t >= r.a - 0.8), fb = frames.find(f => f.t >= Math.min(r.b, r.a + 1.2) && f.t <= r.b + 1.6);
      const na = fa?.own?.nodes.find(n => n.id === r.id), nb = fb?.own?.nodes.find(n => n.id === r.id);
      // (the share of its grid that changed: a filter chip lighting on a phone is a sixteenth of the phone, not all of it)
      // (without a settled frame either side, a channel's change alone counts as a small one: a glow turning off while the
      // camera travels is not the picture of a sentence)
      let happened = r.delta >= 0.5, part = 1 / 16;
      if (na?.sig && nb?.sig && fa!.settled && fb!.settled) { part = sigPart(na.sig, nb.sig, L.stateDE); happened = part > 0 || (!na.seen !== !nb.seen); }
      else if (!na !== !nb && (na || nb)) { happened = true; part = 1; }
      if (happened) events.push({ t: r.a, id: r.id, kind: 'state', ...kindOf(r.id), area: (Math.max(fa ? seenShare(fa, r.id) : 0, fb ? seenShare(fb, r.id) : 0) * Math.max(part, 1 / 16)) || -1 });
    }
  }
  // the camera's travel shows something new when the weighty things before and after it differ
  for (const c of camRuns) {
    const fa = [...frames].reverse().find(f => f.t <= c.a && f.t >= c.a - 1.2 && f.own), fb = frames.find(f => f.t >= c.b && f.t <= c.b + 1.2 && f.own);
    if (!fa || !fb) continue;
    const big = (f: MeasuredFrame) => new Set(f.own!.nodes.filter(n => (n.weight ?? 0) >= 0.05 && !n.held).map(n => n.id)), A = big(fa), B = big(fb), fresh = [...B].filter(id => !A.has(id));
    if (fresh.length) events.push({ t: c.b, id: fresh[0], kind: 'reveal', held: false, words: false, area: fresh.reduce((s, id) => s + seenShare(fb, id), 0) });
  }
  events.sort((a, b) => a.t - b.t);
  const picture = (e: Ev) => !e.held && !e.words && (e.area < 0 || e.area >= L.shownArea);

  // ── voice: every sentence its picture; the opening never rests ──
  for (const s of sentences) {
    if (s.end - s.start < 1.5 || !inRange(s.start)) continue;
    const near = events.filter(e => e.t >= s.start - 0.3 && e.t <= s.end + 0.3), sc = scenes.find(x => x.scene.id === s.scene)!, at = [r2(s.start - sc.a0)];
    const when = `(${clockOf(offset + s.start)}–${clockOf(offset + s.end)})`;
    // something big enough, or several small things together (seven coins popping one after another)
    const small = near.filter(e => !e.held && !e.words && e.area >= 0), smallIds = new Set(small.map(e => e.id));
    if (near.some(picture) || [...smallIds].reduce((sum, id) => sum + Math.max(...small.filter(e => e.id === id).map(e => e.area)), 0) >= L.shownArea) continue;
    const wordsEv = near.filter(e => e.words && !e.held && (e.area < 0 || e.area >= L.wordsArea));
    if (wordsEv.length) found.push({ key: `wordsonly|${s.scene}|${s.n}`, kind: 'wordsonly', level: 'soft', spec: 'teacher', scene: s.scene, at, nodes: [...new Set(wordsEv.map(e => e.id))], line: `"${clip(s.text, 90)}" ${when}: only words appear (${[...new Set(wordsEv.map(e => e.id))].slice(0, 3).join(', ')}). Show the thing.` });
    else {
      const heldOnly = near.filter(e => e.held).map(e => e.id);
      const tiny = [...smallIds];
      found.push({ key: `unshown|${s.scene}|${s.n}`, kind: 'unshown', level: 'hard', spec: 'teacher', scene: s.scene, at, nodes: tiny, line: `"${clip(s.text, 90)}" ${when}: nothing in the picture changes${tiny.length ? ` but small things (${tiny.slice(0, 4).join(', ')}${tiny.length > 4 ? ', …' : ''}, under ${pc(L.shownArea)} of the frame together)` : ''}${heldOnly.length ? `${tiny.length ? ' and' : ' but'} ${[...new Set(heldOnly)].join(', ')}, a held tag` : ''}. Show what the sentence says.` });
    }
  }
  {
    const speech: { a: number; b: number }[] = [];
    for (const wd of spoken.filter(x => inRange(x.start)).sort((a, b) => a.start - b.start)) { const g = speech.at(-1); if (g && wd.start <= g.b + 0.6) g.b = Math.max(g.b, wd.end); else speech.push({ a: wd.start, b: wd.end }); }
    const marks = events.filter(e => !e.held && !e.words && (e.area < 0 || e.area >= L.quietArea)).map(e => e.t);
    for (const g of speech) {
      const inside = [g.a, ...marks.filter(t => t > g.a && t < g.b), g.b];
      for (let i = 1; i < inside.length; i++) {
        const a = inside[i - 1], b = inside[i], opening = offset + a < L.opening, limit = opening ? L.quietOpening : L.quiet;
        if (b - a <= limit) continue;
        const sc = sceneOf(a), said = spoken.filter(x => x.start >= a && x.start < b).map(x => x.text).join(' ');
        found.push({ key: `quiet|${sc.scene.id}|${r1(a - sc.a0)}`, kind: 'quiet', level: opening ? 'hard' : 'soft', spec: 'teacher', scene: sc.scene.id, at: [r2(a - sc.a0)], nodes: [],
          line: `${clockOf(offset + a)}–${clockOf(offset + b)} (${r1(b - a)} s): nothing new enters or changes in the picture while the voice says "${clip(said, 80)}".${opening ? ' This is the opening: something new every three seconds.' : ''}` });
      }
    }
  }
  // still stretches, said and shown, endings, across the cuts (watch.ts)
  {
    let sigs: Sig[] | undefined;
    if (o.still !== 'graph') {
      const { drawSequenceFrames } = await import('./frames.ts'), ts = scenes.flatMap(x => Array.from({ length: Math.floor((x.a1 - x.a0) / 0.25) + 1 }, (_, k) => r2(x.a0 + Math.min(x.a1 - x.a0 - 0.04, k * 0.25))));
      sigs = [];
      for (let k = 0; k < ts.length; k += 300) sigs.push(...(await drawSequenceFrames(doc, motion, seq, defs, ts.slice(k, k + 300), { width: 320, sig: true })).flatMap(f => (f.sig ? [{ t: f.t, sig: f.sig }] : [])));
    }
    const secs = (line: string, sc: { a0: number }) => [...line.matchAll(/(\d+):(\d{2}(?:\.\d)?)/g)].map(m => r2(Number(m[1]) * 60 + Number(m[2]) - offset - sc.a0));
    for (const sw of watchScenes(doc, w, scenes.map(x => x.scene.id), sigs)) {
      const sc = scenes.find(x => x.scene.id === sw.scene)!;
      for (const l of sw.stills) { const [a, b] = secs(l, sc); const opening = offset + sc.a0 + (a ?? 0) < L.opening; found.push({ key: `still|${sw.scene}|${r1(a ?? 0)}`, kind: 'still', level: opening || (b ?? 0) - (a ?? 0) >= L.stillHard ? 'hard' : 'soft', spec: 'motion', scene: sw.scene, at: [a ?? 0], nodes: [], line: l }); }
      for (const l of sw.sync) { const q2 = /^"([^"]+)"/.exec(l)?.[1] ?? l.slice(0, 30); found.push({ key: `sync|${sw.scene}|${q2}`, kind: 'sync', level: 'soft', spec: 'teacher', scene: sw.scene, at: secs(l, sc).slice(0, 1), nodes: [], line: l }); }
      for (const l of sw.endings) if (/too short|no hold|no beat|needs about a second/.test(l)) found.push({ key: `ending|${sw.scene}|${/question/.test(l) ? 'question' : 'end'}`, kind: 'ending', level: 'soft', spec: 'motion', scene: sw.scene, at: secs(l, sc).slice(0, 1), nodes: [], line: l });
      for (const l of sw.cuts) found.push({ key: `cutin|${sw.scene}`, kind: 'cutin', level: 'soft', spec: 'motion', scene: sw.scene, at: [0], nodes: [], line: l });
    }
  }

  // ── the graph alone: symbols, logos that stay, names of nothing, things that pop or arrive together ──
  const atScene = (t: number) => { const sc = sceneOf(t); return { scene: sc.scene.id, at: [r2(t - sc.a0)] }; };
  for (const sym of (rules as DesignRules | null)?.symbols ?? []) for (const n of seq.instances) {
    if (n.type !== sym.type || (sym.param && n.params?.[sym.param] !== sym.value)) continue;
    const first = S.find(s => s.nodes.get(n.id)?.shown && (s.nodes.get(n.id)?.a ?? 0) >= 0.3); if (!first || !inRange(first.t)) continue;
    if ((n.means ?? '').toLowerCase() !== sym.means.toLowerCase()) found.push({ key: `symbol|${n.id}`, kind: 'symbol', level: 'hard', spec: 'art', ...atScene(first.t), nodes: [n.id], line: `${named(ctx, n.id)} uses the ${sym.type}${sym.param ? ` ${sym.param} ${JSON.stringify(sym.value)}` : ''}${n.means ? ` for "${n.means}"` : ' with no meaning given'}; the rulebook keeps it for "${sym.means}".` });
  }
  for (const n of seq.instances.filter(x => x.rel?.role === 'logo')) {
    let a = -1;
    for (const s of [...S, { t: Infinity, nodes: new Map(), cam: [] } as Sample]) {
      const on = !!s.nodes.get(n.id)?.shown && (s.nodes.get(n.id)?.a ?? 0) >= 0.3;
      if (on && a < 0) a = s.t;
      if (!on && a >= 0) { const b = Math.min(s.t, S.at(-1)!.t); if (b - a > L.logoStay && inRange(a)) found.push({ key: `logostay|${n.id}`, kind: 'logostay', level: 'soft', spec: 'art', ...atScene(a), nodes: [n.id], line: `${named(ctx, n.id)} stays ${r1(b - a)} s: a logo tag floats in, is read, and leaves.` }); a = -1; }
    }
  }
  const anyRel = seq.instances.some(n => n.rel);
  for (const n of seq.instances) {
    const p = (n.params ?? {}) as Record<string, unknown>, isWord = n.type === 'label' || (n.type === 'pill' && !p.top);
    if (!isWord || p.top) continue;
    const first = S.find(s => s.nodes.get(n.id)?.shown); if (!first || !inRange(first.t)) continue;
    const rot = Number(n.at?.rot ?? 0), askew = Math.abs(Math.sin(2 * rot)) > 0.05;
    if (p.stand) found.push({ key: `plane|${n.id}`, kind: 'plane', level: 'hard', spec: 'art', ...atScene(first.t), nodes: [n.id], line: `${named(ctx, n.id)} stands up in the air: lay it flat on the paper at the front edge of what it names, along one of the grid's two directions (or print it on its object's face).` });
    else if (askew) found.push({ key: `plane|${n.id}`, kind: 'plane', level: 'hard', spec: 'art', ...atScene(first.t), nodes: [n.id], line: `${named(ctx, n.id)} lies askew to the paper's grid: turn it to run along one of the grid's two directions.` });
  }
  if (anyRel) for (const n of seq.instances.filter(x => x.type === 'label' && !x.rel)) {
    const first = S.find(s => s.nodes.get(n.id)?.shown); if (!first || !inRange(first.t)) continue;
    found.push({ key: `unnamed|${n.id}`, kind: 'unnamed', level: 'soft', spec: 'staging', ...atScene(first.t), nodes: [n.id], line: `${n.id} names nothing: give it rel.of (what it names) or a role.` });
  } else if (scenes.length) found.push({ key: 'norel|take', kind: 'norel', level: 'soft', spec: 'staging', scene: scenes[0].scene.id, at: [0], nodes: [], line: 'no node of this take says what it names, marks or joins (rel): names, links and markers are judged on guesses or not at all.' });
  if (!seq.focus?.length && scenes.length) found.push({ key: 'nobeats|take', kind: 'nobeats', level: 'soft', spec: 'staging', scene: scenes[0].scene.id, at: [0], nodes: [], line: 'this take declares no beats (focus): the composition is judged on guesses of what the voice is on.' });
  // pops: shown in one frame with nothing bringing it in
  {
    const timing = solveTiming(seq, takeVoice(doc, seq));
    for (const c of seq.clips) {
      if (c.verb !== 'keys' || c.channel !== 'at.a' || !Array.isArray(c.keys)) continue;
      const win = timing.solved.get(c.id); if (!win) continue;
      const ks = c.keys as [number, unknown, string?][];
      for (let i = 1; i < ks.length; i++) {
        const [f0, v0] = ks[i - 1], [f1, v1] = ks[i], ta = win[0] + (win[1] - win[0]) * f0, tb = win[0] + (win[1] - win[0]) * f1;
        if (typeof v0 !== 'number' || typeof v1 !== 'number' || !(v0 <= 0.05 && v1 >= 0.9) || tb - ta > 1 / 24 + 1e-6 || tb < 0.05 || !inRange(tb)) continue;
        const a = exactAt(c.target, tb + 0.02), b = exactAt(c.target, tb + 0.25); if (!a || !b) continue;
        // brought in: growing, a reveal channel rising, or arriving (dropped from above, slid in)
        const revealing = (a.sc < 0.5 && b.sc > a.sc + 0.05) || REVEAL.some(k => a.ch[k] !== undefined && a.ch[k] < 0.5 && (b.ch[k] ?? 0) > a.ch[k] + 0.05) || Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) >= 30;
        if (!revealing) found.push({ key: `pops|${c.target}`, kind: 'pops', level: 'hard', spec: 'motion', ...atScene(tb), nodes: [c.target], line: `${named(ctx, c.target)} appears in one frame at ${clockOf(offset + tb)}: bring it in over several.` });
      }
    }
    // entrances and exits eased linearly (typing, drawing, flowing, walking and the camera's creep are meant to be)
    const seen = new Set<string>();
    for (const c of seq.clips) {
      if (c.verb !== 'keys' || (c.channel !== 'in' && c.channel !== 'at.sc') || !Array.isArray(c.keys)) continue;
      // (a part that eases its own entrance is keyed linearly on purpose: its in channel says so)
      if (defs[types.get(c.target) ?? '']?.channels?.[c.channel]?.eased) continue;
      const win = timing.solved.get(c.id); if (!win) continue;
      const ks = c.keys as [number, unknown, string?][];
      for (let i = 1; i < ks.length; i++) {
        const [f0, v0] = ks[i - 1], [f1, v1, e] = ks[i], ta = win[0] + (win[1] - win[0]) * f0, tb = win[0] + (win[1] - win[0]) * f1;
        if (typeof v0 !== 'number' || typeof v1 !== 'number' || Math.abs(v1 - v0) < 0.3 || tb - ta < 0.1 || (e && e !== 'linear') || !inRange(ta)) continue;
        const k2 = `linear|${c.target}|${c.channel}`; if (seen.has(k2)) continue; seen.add(k2);
        found.push({ key: k2, kind: 'linear', level: 'soft', spec: 'motion', ...atScene(ta), nodes: [c.target], line: `${named(ctx, c.target)} ${v1 > v0 ? 'comes in' : 'goes'} at a constant rate (${c.channel}, ${r1(tb - ta)} s): ease it (out for an entrance, in for an exit).` });
      }
    }
    // several of a kind arriving in the same tenth of a second
    const enters = events.filter(e => e.kind === 'enter'), byType = new Map<string, Ev[]>();
    for (const e of enters) (byType.get(`${types.get(e.id)}|${r1(e.t)}`) ?? byType.set(`${types.get(e.id)}|${r1(e.t)}`, []).get(`${types.get(e.id)}|${r1(e.t)}`)!).push(e);
    for (const [k2, es] of byType) if (es.length >= 4 && inRange(es[0].t)) { const [type] = k2.split('|'); found.push({ key: `together|${type}|${r1(es[0].t)}`, kind: 'together', level: 'soft', spec: 'motion', ...atScene(es[0].t), nodes: es.map(e => e.id), line: `${es.length} ${type} enter in the same tenth of a second at ${clockOf(offset + es[0].t)}: stagger them as a wave (0.06–0.12 s apart).` }); }
  }
  // twin: the camera leaves a thing for another of its kind
  {
    const fs = frames.filter(f => f.own && f.settled);
    for (let i = 0; i < fs.length; i++) for (const n of fs[i].own!.nodes) {
      if ((n.weight ?? 0) < 0.1 || GENERIC.has(n.type) || n.held) continue;
      for (let j = i + 1; j < fs.length && fs[j].t <= fs[i].t + 6; j++) {
        const m = fs[j].own!.nodes.find(x => x.type === n.type && x.id !== n.id && (x.weight ?? 0) >= 0.1);
        if (!m || fs[j].own!.nodes.some(x => x.id === n.id && (x.weight ?? 0) >= 0.02)) continue;
        const ca = sampleAt(fs[i].t).cam, cb = sampleAt(fs[j].t).cam, ortho = Number(ca[7]) || 1, moved = Math.hypot(ca[3] - cb[3], ca[5] - cb[5]);
        if (moved < ortho * FR[0] / FR[1]) continue;
        if (!found.some(z => z.key === `twin|${n.type}|${n.id}|${m.id}`)) found.push({ key: `twin|${n.type}|${n.id}|${m.id}`, kind: 'twin', level: 'soft', spec: 'staging', scene: fs[j].scene, at: [r2(fs[j].t - sceneOf(fs[j].t).a0)], nodes: [n.id, m.id], line: `the camera leaves ${n.id} for another ${n.type}, ${m.id}: the first could stay and the rest clear round it.` });
        break;
      }
    }
  }

  // words too small to read on a phone (watch.ts's measure, on these frames' words)
  for (const x of scenes) {
    const fs = frames.filter(f => f.scene === x.scene.id && f.words?.length);
    for (const c of craftFound(fs.map(f => ({ t: f.t, words: f.words })), FR, new Set(), false, { skip: ['over', 'onto', 'hang', 'edge', 'bedge', 'offboard'] }))
      found.push({ key: c.key, kind: 'tiny', level: 'soft', spec: 'art', scene: x.scene.id, at: c.at, nodes: [c.key.split('|')[1]], line: c.line });
  }

  // ── allowed, sorted, said ──
  for (const f of found) { const a = seq.allow?.find(x => x.key === f.key); if (a) f.allowed = a.why; }
  // moments as seconds into the scene (frame findings carry the take's clock until here)
  for (const f of found) if (['hidden', 'hid', 'cover', 'held', 'cut', 'edge', 'offcentre', 'small', 'stolen', 'empty', 'labelgap', 'labelside', 'linkend', 'twice', 'stale', 'tiny'].includes(f.kind)) { const sc = scenes.find(x => x.scene.id === f.scene)!; f.at = [...new Set(f.at.map(t => r2(t - sc.a0)))].sort((a, b) => a - b); }
  const order = (f: Finding) => (f.allowed ? 2 : f.level === 'hard' ? 0 : 1);
  found.sort((a, b) => order(a) - order(b) || scenes.findIndex(x => x.scene.id === a.scene) - scenes.findIndex(x => x.scene.id === b.scene) || (a.at[0] ?? 0) - (b.at[0] ?? 0));
  const text = reportText(key, scenes, found, frames, offset, FR, o.most ?? 24);
  const pictures = o.pictures === 'none' ? [] : await picturesOf(scenes, found, frames, offset, FR, spoken);
  const edges = edgesOf(frames, w, sampleAt);
  const debug = o.debug ? { events: events.map(e => ({ t: r2(e.t), id: e.id, kind: e.kind, area: Math.round(e.area * 10000) / 10000, held: e.held, words: e.words })), sentences: sentences.map(z => ({ scene: z.scene, n: z.n, start: r2(z.start), end: r2(z.end), text: z.text })), frames: frames.map(f => ({ t: f.t, settled: f.settled, focus: f.focus.ids, declared: f.focus.declared })) } : undefined;
  const report: ComposeReport = { key, findings: found, text, pictures, ...(debug && { debug }), stats: { frames: frames.length, ms: Date.now() - t0, hard: found.filter(f => f.level === 'hard' && !f.allowed).length, soft: found.filter(f => f.level === 'soft' && !f.allowed).length, allowed: found.filter(f => f.allowed).length }, edges };
  if (o.save && !o.scenes && o.from === undefined && o.to === undefined) {
    const dir = path.join(ROOT, 'renders', 'compose', doc.id);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${key.replace(/[@/]/g, '_')}.json`), `${JSON.stringify({ key, at: Date.now(), stats: report.stats, findings: found, edges }, null, 1)}\n`);
  }
  return report;
}

/** The share of a node's small colour grid that changed by at least `de` (ΔE) between two frames. */
function sigPart(a: number[], b: number[], de: number): number {
  let k = 0, n = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i += 3) { if (a[i] < 0 && b[i] < 0) continue; n++; if (a[i] < 0 || b[i] < 0 || Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) >= de) k++; }
  return n ? k / n : 0;
}
/** How different two of a node's small colour grids are: the mean ΔE over the cells both have. */
function sigDE(a: number[], b: number[]): number {
  let s = 0, n = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i += 3) { if (a[i] < 0 || b[i] < 0) continue; s += Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]); n++; }
  return n ? s / n : 0;
}

/** The first and the last view with something weighty in it (a twin across takes: the camera leaves a phone for the next take's phone). */
function edgesOf(frames: MeasuredFrame[], w: Watched, sampleAt: (t: number) => Sample): ComposeReport['edges'] {
  const L = w.samples.at(-1)!.t, heavy = (f: MeasuredFrame) => (f.own?.nodes ?? []).filter(n => (n.weight ?? 0) >= 0.1 && !n.held && !GENERIC.has(n.type)).map(n => ({ id: n.id, type: n.type, weight: n.weight ?? 0 }));
  const first = frames.find(f => f.t <= 4 && heavy(f).length), last = [...frames].reverse().find(f => f.t >= L - 8 && heavy(f).length);
  const edge = (f?: MeasuredFrame): Edge | undefined => f && { t: r2(f.t), cam: sampleAt(f.t).cam.map(v => r1(v)), nodes: heavy(f) };
  return { first: edge(first), last: edge(last), end: r2(L) };
}

function reportText(key: string, scenes: { scene: StoryScene; a0: number; a1: number }[], found: Finding[], frames: MeasuredFrame[], offset: number, FR: [number, number], most: number): string {
  const lines: string[] = [];
  let left = most;
  for (const x of scenes) {
    const mine = found.filter(f => f.scene === x.scene.id), hard = mine.filter(f => f.level === 'hard' && !f.allowed), soft = mine.filter(f => f.level === 'soft' && !f.allowed), allowed = mine.filter(f => f.allowed);
    const fs = frames.filter(f => f.scene === x.scene.id), decl = fs.some(f => f.focus.declared);
    lines.push(`${key} · ${x.scene.id} (${clockOf(offset + x.a0)}–${clockOf(offset + x.a1)}) · ${hard.length} hard, ${soft.length} soft${allowed.length ? `, ${allowed.length} allowed` : ''} · focus ${decl ? 'declared' : 'guessed'}`);
    for (const f of [...hard, ...soft]) {
      if (left-- <= 0) continue;
      const when = f.at.length ? (f.at.length > 1 ? `${clockOf(offset + x.a0 + Math.min(...f.at))}–${clockOf(offset + x.a0 + Math.max(...f.at))}` : clockOf(offset + x.a0 + f.at[0])) : '';
      lines.push(`${f.level === 'hard' ? 'HARD' : 'soft'} ${f.key.padEnd(30)} ${when.padEnd(13)} ${f.line}`);
    }
    if (allowed.length) lines.push(`Allowed, with the reason: ${allowed.map(f => `${f.key} (${f.allowed})`).join('; ')}.`);
    // one line of numbers: the last settled frame of the scene
    const nf = [...fs].reverse().find(f => f.settled && f.own?.attention);
    if (nf?.own?.attention) {
      const a = nf.own.attention, top = [...nf.own.nodes].sort((p, q) => (q.weight ?? 0) - (p.weight ?? 0)).slice(0, 5);
      lines.push(top.length ? `  attention at ${clockOf(offset + nf.t)}: ${top.map(n => `${n.id}${n.held ? ' (held)' : ''} ${pc(n.weight ?? 0)}`).join(', ')}, loose ${pc(a.loose)} · centre x ${Math.round(a.centre[0] / FR[0] * 100)}% y ${Math.round(a.centre[1] / FR[1] * 100)}% · thirds ${a.thirds.x.map(v => Math.round(v * 100)).join(' / ')}` : `  attention at ${clockOf(offset + nf.t)}: nothing in the frame (on the way to the next station)`);
    }
  }
  const total = found.filter(f => !f.allowed).length;
  if (total > most) lines.push(`… and ${total - most} more (the JSON report has them all).`);
  lines.push('The measures do not judge whether a part looks like its reference, whether motion feels good, or whether a symbol is understood: reviewers and the creator do.');
  return lines.join('\n');
}

const PRIORITY = ['hid', 'hidden', 'unshown', 'offcentre', 'stolen', 'held', 'cut', 'labelgap', 'linkend', 'cover', 'plane', 'edge', 'labelside', 'empty', 'quiet', 'pops', 'symbol', 'still'];
async function picturesOf(scenes: { scene: StoryScene; a0: number; a1: number }[], found: Finding[], frames: MeasuredFrame[], offset: number, FR: [number, number], spoken: { text: string; start: number; end: number }[]): Promise<ComposeReport['pictures']> {
  const { annotateFrame } = await import('./frames.ts');
  const out: ComposeReport['pictures'] = [];
  for (const x of scenes) {
    if (out.length >= 3) break;
    const hard = found.filter(f => f.scene === x.scene.id && f.level === 'hard' && !f.allowed).sort((a, b) => (PRIORITY.indexOf(a.kind) + 99) % 99 - (PRIORITY.indexOf(b.kind) + 99) % 99);
    const f = hard[0]; if (!f) continue;
    const t = x.a0 + (f.at[0] ?? 0), fr = frames.filter(z => z.jpeg && z.own).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
    if (!fr || Math.abs(fr.t - t) > 1.5) continue;
    const nodes = fr.own!.nodes, boxes: { rect: [number, number, number, number]; label: string; style: 'focus' | 'rival' | 'hidden' | 'word' }[] = [];
    for (const id of fr.focus.group) { const n = nodes.find(m => m.id === id); if (n?.seenBox) boxes.push({ rect: n.seenBox, label: `voice: ${id}`, style: 'focus' }); }
    for (const id of f.nodes) { const n = nodes.find(m => m.id === id); if (n && !fr.focus.group.includes(id)) boxes.push({ rect: n.box, label: id, style: f.kind === 'stolen' ? 'rival' : 'hidden' }); }
    const said = spoken.filter(w => w.start >= fr.t - 1.2 && w.start <= fr.t + 0.4).map(w => w.text).join(' ');
    try {
      const jpeg = await annotateFrame({ jpeg: fr.jpeg!, frame: FR, heat: fr.own!.attention ? { cell: fr.own!.attention.cell, grid: fr.own!.attention.grid } : undefined, boxes, centre: fr.own!.attention?.centre, caption: `${clockOf(offset + fr.t)} · "${said}" · ${f.key}: ${f.line}` });
      out.push({ scene: x.scene.id, t: r2(fr.t - x.a0), jpeg, about: `${f.key} at ${clockOf(offset + fr.t)}` });
    } catch { /* a picture never stops the report */ }
  }
  return out;
}
