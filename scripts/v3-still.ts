// Still time per scene: for every scene of a board, in the take it plays, how long no part is moving (only the
// camera, or nothing at all) and the longest such stretch. A scene whose picture sits still while the voice explains is
// the fault this measures (creator's review of Programming Languages v3, 2026-11-16).
//
//   npx tsx scripts/v3-still.ts [board id]
//
// Read it with care: a clip that loops on a clock (a runner going round, a strip ticking) counts as moving for as long
// as it runs, so a scene with one under it reads busier than it is; and movement is not explanation. It is a gate for
// "nothing happens", not a score.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGraph, carried } from '../tools/motion/project-files.ts';
import { takeVoice } from '../tools/motion/store.ts';
import { solveTiming } from '../src/mg/time.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'storyboards');
const board = process.argv[2] || 'every-programming-language-explained-v3';
const doc = JSON.parse(readFileSync(join(root, `${board}.json`), 'utf8'));
const graph: any = carried(readGraph(join(root, 'motion'), board)!);
const play: Record<string, string> = graph.play || {};

/** A clip that changes something: not a hold, not a value carried in from the take before. */
// STILL_IGNORE=id,id: clips not to count (a clock that only blinks lights, say)
const ignore = new Set((process.env.STILL_IGNORE || '').split(',').filter(Boolean));
const moving = (c: any) => {
  if (c.carried || ignore.has(c.id)) return false;
  if (c.verb === 'drive') return c.from !== c.to;
  if (c.verb === 'keys') { const vs = (c.keys || []).map((k: any) => JSON.stringify(k[1])); return vs[0] === 'null' || new Set(vs).size > 1; }
  return true;
};

const rows: string[] = [];
doc.scenes.forEach((sc: any, i: number) => {
  const key = play[sc.id];
  if (!key || !graph.sequences[key]) { rows.push(`${String(i + 1).padStart(2)} ${sc.id}: plays no take`); return; }
  const seq = graph.sequences[key], span: string[] = seq.span || [seq.scene];
  let off = 0;
  for (const s of span) { if (s === sc.id) break; const d = doc.scenes.find((x: any) => x.id === s); off += d ? d.end - d.start : 0; }
  const dur = sc.end - sc.start, { duration, wordAt } = takeVoice(doc, seq), solved = solveTiming(seq, { duration, wordAt }).solved;
  const cam = seq.instances.find((n: any) => n.type === 'camera')?.id ?? 'camera';
  const windows = (partsOnly: boolean) => {
    const w: [number, number][] = [];
    for (const c of seq.clips) {
      if (!moving(c) || (partsOnly && c.target === cam)) continue;
      const s = solved.get(c.id);
      if (!s || s[1] - s[0] < .08) continue;
      const a = Math.max(off, s[0]), b = Math.min(off + dur, s[1]);
      if (b > a) w.push([a, b]);
    }
    return w.sort((p, q) => p[0] - q[0]);
  };
  const still = (w: [number, number][]) => {
    let t = off, total = 0, longest = 0;
    for (const [a, b] of w) { if (a > t) { total += a - t; longest = Math.max(longest, a - t); } t = Math.max(t, b); }
    if (off + dur > t) { total += off + dur - t; longest = Math.max(longest, off + dur - t); }
    return [total, longest];
  };
  const [sp, lp] = still(windows(true)), [sa, la] = still(windows(false));
  rows.push(`${String(i + 1).padStart(2)} ${sc.id.padEnd(20)} ${dur.toFixed(1).padStart(5)} s   no part moving ${(sp / dur * 100).toFixed(0).padStart(3)}% (longest ${lp.toFixed(1)} s)   nothing at all ${(sa / dur * 100).toFixed(0).padStart(3)}% (longest ${la.toFixed(1)} s)   ${key}`);
});
console.log(rows.join('\n'));
