// Continuity across cuts and copies (2026-11-15): what the board depends on and whether it still holds.
//   cutJumps:   at every cut between two takes, each thing on screen on both sides that is not where (or what) it was:
//               the last frame of the take before against the first of the take after, as the players evaluate them
//   depsReport: the board's copies (tools/motion/lineage.ts) and what changed since, its live links (carry, extends,
//               a take's own copy of a board part), and the cut jumps, as lines for an agent
import path from 'node:path';
import { evaluate } from '../../src/mg/evaluate.ts';
import type { LayerState, MotionDoc, Sequence, Value } from '../../src/mg/types.ts';
import { durationOf, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { STORYBOARDS_DIR, readStoryboard } from '../storyboard-store.ts';
import { liveLinks, status, type LinkStatus } from './lineage.ts';
import { componentsOf, readMotion, spanOf, timingOf } from './store.ts';

export const MOTION_DIR = path.join(STORYBOARDS_DIR, 'motion');
const nn = (doc: StoryboardDoc, id: string) => `SC${String(doc.scenes.findIndex(s => s.id === id) + 1).padStart(2, '0')}`;
const canon = (v: unknown): string => (Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().map(k => `${k}:${canon((v as Record<string, unknown>)[k])}`).join(',')}}` : JSON.stringify(v) ?? 'null');
const short = (v: Value | undefined) => { const t = v === undefined ? 'none' : JSON.stringify(v); return t.length > 48 ? `${t.slice(0, 45)}…` : t; };
const r1 = (n: number) => String(Math.round(n * 10) / 10);

type Cam = { eye: number[]; dir: number[]; right: number[]; up: number[]; tan: number; dist: number } | null;
function cameraOf(f: ReturnType<typeof evaluate>): Cam {
  if (!f.view3d) return null;
  const [ex, ey, ez, tx, ty, tz, lens] = f.view3d, d = [tx - ex, ty - ey, tz - ez], dist = Math.hypot(d[0], d[1], d[2]) || 1, dir = d.map(x => x / dist);
  const u0 = f.up3d ?? [0, 1, 0], cr = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const right = cr(dir, u0), rl = Math.hypot(right[0], right[1], right[2]) || 1, r = right.map(x => x / rl);
  return { eye: [ex, ey, ez], dir, right: r, up: cr(r, dir), tan: Math.tan((lens * Math.PI / 180) / 2), dist };
}
/** Is a point in the picture (16:9, a little margin)? A 2D take's frame counts everything as seen. */
function seen(c: Cam, l: LayerState): boolean {
  if (!c) return true;
  const v = [l.at.x - c.eye[0], l.at.y - c.eye[1], (l.at.z ?? 0) - c.eye[2]], dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const depth = dot(v, c.dir);
  if (depth <= 0) return false;
  return Math.abs(dot(v, c.up) / depth) <= c.tan * 1.1 && Math.abs(dot(v, c.right) / depth) <= c.tan * (16 / 9) * 1.1;
}

export interface CutJump { from: string; to: string; scenes: [string, string]; label: string; nodes: { id: string; what: string[] }[] }

/** A take's frame at t on its clock, with its own and the board's parts. */
async function frameAt(board: string, doc: StoryboardDoc, motion: MotionDoc, key: string, t: number) {
  const seq = motion.sequences[key] as Sequence, { defs } = await componentsOf(board, motion);
  const all = { ...defs, ...Object.fromEntries(Object.entries(seq.components ?? {}).map(([k, d]) => [k, { ...d, type: k }])) };
  return evaluate(seq, t, { timing: timingOf(doc, motion, key), defs: all as never });
}

export async function cutJumps(board: string, docIn?: StoryboardDoc, motionIn?: MotionDoc | null): Promise<{ cuts: number; jumps: CutJump[]; errors: string[] }> {
  const doc = docIn ?? await readStoryboard(board), motion = motionIn === undefined ? await readMotion(board) : motionIn;
  const out: CutJump[] = [], errors: string[] = [];
  if (!motion) return { cuts: 0, jumps: out, errors };
  const play = motion.play ?? {};
  let cuts = 0;
  for (let i = 0; i + 1 < doc.scenes.length; i++) {
    const sa = doc.scenes[i], sb = doc.scenes[i + 1], ka = play[sa.id], kb = play[sb.id];
    if (!ka || !kb || ka === kb || !motion.sequences[ka] || !motion.sequences[kb]) continue;
    cuts++;
    try {
      const qa = motion.sequences[ka], qb = motion.sequences[kb];
      const atA = spanOf(doc, qa).find(x => x.scene.id === sa.id), atB = spanOf(doc, qb).find(x => x.scene.id === sb.id);
      if (!atA || !atB) continue;
      const fa = await frameAt(board, doc, motion, ka, Math.max(0, atA.at + durationOf(sa) - 1 / 60)), fb = await frameAt(board, doc, motion, kb, atB.at);
      const ca = cameraOf(fa), cb = cameraOf(fb), tol = Math.max(.5, .003 * Math.min(ca?.dist ?? 0, cb?.dist ?? 0));
      const byId = new Map(fb.layers.map(l => [l.id, l])), nodes: CutJump['nodes'] = [];
      for (const a of fa.layers) {
        const b = byId.get(a.id);
        if (!b || a.at.a < .02 || b.at.a < .02 || !seen(ca, a) || !seen(cb, b) || !seen(ca, b) || !seen(cb, a)) continue;
        const what: string[] = [];
        if (a.type !== b.type) what.push(`type ${a.type} → ${b.type}`);
        for (const k of ['x', 'y', 'z'] as const) if (Math.abs((a.at[k] ?? 0) - (b.at[k] ?? 0)) > tol) what.push(`${k} ${r1(a.at[k] ?? 0)} → ${r1(b.at[k] ?? 0)}`);
        if (Math.abs(a.at.sc - b.at.sc) > .01) what.push(`sc ${r1(a.at.sc * 100) }% → ${r1(b.at.sc * 100)}%`);
        if (Math.abs(a.at.rot - b.at.rot) > .01) what.push(`rot ${r1(a.at.rot * 180 / Math.PI)}° → ${r1(b.at.rot * 180 / Math.PI)}°`);
        if (Math.abs(a.at.a - b.at.a) > .05) what.push(`a ${r1(a.at.a)} → ${r1(b.at.a)}`);
        // (a param the take after sets over a carried node on purpose is no jump)
        const meant = qb.carry?.from === ka ? qb.carry.params?.[a.id] ?? {} : {};
        for (const k of new Set([...Object.keys(a.params), ...Object.keys(b.params)])) if (!(k in meant) && canon(a.params[k]) !== canon(b.params[k])) what.push(`${k} ${short(a.params[k])} → ${short(b.params[k])}`);
        for (const k of new Set([...Object.keys(a.ch), ...Object.keys(b.ch)])) if (Math.abs((a.ch[k] ?? 0) - (b.ch[k] ?? 0)) > 1e-3) what.push(`${k} ${r1(a.ch[k] ?? 0)} → ${r1(b.ch[k] ?? 0)}`);
        if (what.length) nodes.push({ id: a.id, what });
      }
      if (nodes.length) out.push({ from: ka, to: kb, scenes: [sa.id, sb.id], label: `${nn(doc, sa.id)} ${sa.id} → ${nn(doc, sb.id)} ${sb.id} (${ka} → ${kb})`, nodes });
    } catch (e) { errors.push(`${nn(doc, sa.id)} → ${nn(doc, sb.id)} (${ka} → ${kb}): not evaluated: ${(e as Error).message}`); }
  }
  return { cuts, jumps: out, errors };
}

const ACT: Record<string, string> = {
  behind: 'the original changed, the copy did not: studio deps apply <id> brings it over',
  diverged: 'both changed: studio deps diff <id> shows the original\'s change; apply <id> merges it (conflicts come back to settle by hand, then ack <id>)',
  'script-changed': 'the script changed since it wrote this take: write it again if the change concerns it',
  'hand-edited': 'edited by hand since its script wrote it: the script refuses to write it again; port the edits into the script if they should last',
  'source-gone': 'the original is gone: studio deps drop <id>',
  'copy-gone': 'the copy is gone: studio deps drop <id>',
};

/** Everything the board's continuity depends on, as lines: copies needing a look first, then live links, then cut jumps. */
export async function depsReport(board: string, o: { cuts?: boolean } = {}): Promise<{ lines: string[]; links: LinkStatus[]; jumps: CutJump[] }> {
  const doc = await readStoryboard(board), motion = await readMotion(board);
  const links = status(MOTION_DIR, board), lines: string[] = [];
  const need = links.filter(l => l.state in ACT && l.state !== 'hand-edited'), held = links.filter(l => !(l.state in ACT) || l.state === 'hand-edited');
  lines.push(`COPIES (${links.length}; lineage.json)${links.length ? '' : ': none recorded. Copy a part or a take with motion/fork or motion/copy, or record a copy made by hand with studio deps add <original> <copy>.'}`);
  for (const l of need) lines.push(`! ${l.id} · ${l.kind} · ${l.source} → ${l.copy} · ${l.state}: ${ACT[l.state].replace(/<id>/g, l.id)}`);
  for (const l of held) lines.push(`  ${l.id} · ${l.kind} · ${l.source} → ${l.copy} · ${l.state}${l.state === 'hand-edited' ? `: ${ACT[l.state]}` : ''}`);
  const live = motion ? liveLinks(motion as never) : [];
  const forked = new Set(links.filter(l => l.kind === 'fork').map(l => l.copy));
  if (live.length) {
    lines.push('', `LIVE LINKS (${live.length}; from the graph)`);
    for (const x of live) {
      let hint = '';
      if (x.kind === 'shadow') {
        const take = x.to.replace('take ', ''), type = x.from.replace('part ', ''), mine = motion!.sequences[take]?.components?.[type]?.code?.file, theirs = motion!.components[type]?.code?.file;
        if (mine && theirs && !forked.has(`storyboards/motion/${board}/${mine}`)) hint = ` (copied before copies were tracked; to follow the board's changes: studio deps add ${theirs} ${mine})`;
      }
      lines.push(`  ${x.kind} · ${x.from} → ${x.to}: ${x.note}${hint}`);
    }
  }
  let jumps: CutJump[] = [];
  if (o.cuts !== false && motion) {
    const r = await cutJumps(board, doc, motion);
    jumps = r.jumps;
    lines.push('', `CUTS (${r.cuts} between takes; ${jumps.length} with something on screen on both sides that jumps)`);
    for (const j of jumps) {
      lines.push(`! ${j.label}: ${j.nodes.length} node${j.nodes.length === 1 ? '' : 's'}${motion.sequences[j.to]?.carry?.from === j.from ? '' : ` (${j.to} could carry them: "carry": {"from": "${j.from}", "ids": [...]})`}`);
      for (const n of j.nodes.slice(0, 12)) lines.push(`    ${n.id}: ${n.what.slice(0, 6).join('; ')}${n.what.length > 6 ? `; +${n.what.length - 6}` : ''}`);
      if (j.nodes.length > 12) lines.push(`    … ${j.nodes.length - 12} more`);
    }
    for (const e of r.errors) lines.push(`  ${e}`);
  }
  return { lines, links, jumps };
}
