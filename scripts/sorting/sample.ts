// Samples of video 1's set (docs/channel-design-system-plan.md, phase 2 after Gate B): a take written in a sample file
// is drawn on the sorting board's graph in memory, on a scene of its own with no voice, and never saved. A sample shows
// a part, a preset or a template working before phase 4's script stages it for real.
//
//   node --import tsx scripts/sorting/sample.ts <name> [--step 1] [--t0 0] [--t1 L] [--at 1.2,3.4] [--width 1600]
//   → renders/sorting/samples/<name>/<t>.jpg, and with no --at a contact sheet <name>-strip.jpg (each frame's time and
//     the sample's own note for that moment under it)
//
// A sample file (scripts/sorting/samples/<name>.mjs) exports `length` (s) and `build(S)`, where S is the take kit
// without words: S.node(o), S.key(id, ch, t, v, e), S.go(id, ch, t0, t1, a, b, e), S.note(t, text), S.L, S.SIM (the
// sorting simulation). Parts are the board's own (push them first: node --import tsx scripts/sorting/stage.mjs part …).
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { ROOT, RENDERS_DIR } from '../../tools/paths.ts';
import { readStoryboard } from '../../tools/storyboard-store.ts';
import { componentsOf, readMotion } from '../../tools/motion/store.ts';
import { drawSequenceFrames } from '../../tools/motion/frames.ts';
import { closeMgPage } from '../../tools/motion/page.ts';
import { take as sorted } from './sample-kit.mjs';

const BOARD = 'every-sorting-algorithm-raced';
const args = process.argv.slice(2), flag = (k: string) => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const step = Number(flag('--step') ?? 1), width = Number(flag('--width') ?? 1600), at = flag('--at'), t0 = flag('--t0'), t1 = flag('--t1');
const name = args[0]; if (!name) throw new Error('sample.ts <name>');
const mod = await import(path.join(ROOT, 'scripts/sorting/samples', `${name}.mjs`) + `?${Date.now()}`);
const S = sorted(mod.length), seq = mod.build(S) ?? S.done(`sample ${name}`);
const doc0 = await readStoryboard(BOARD), motion = await readMotion(BOARD);
if (!motion) throw new Error(`${BOARD} has no motion graph`);
// the sample's own scene: its length, no voice
const doc = { ...doc0, scenes: [{ id: '__sample', title: name, start: 0, end: mod.length, narration: [] }] } as unknown as typeof doc0;
const { defs } = await componentsOf(BOARD, motion);
const L = mod.length, times = at ? at.split(',').map(Number) : (() => { const a = Number(t0 ?? 0), b = Number(t1 ?? L), out: number[] = []; for (let t = a + .1; t < b; t += step) out.push(+t.toFixed(2)); return out; })();
const out = path.join(RENDERS_DIR, 'sorting', 'samples', name); mkdirSync(out, { recursive: true });
if (!at) for (const f of readdirSync(out).filter(n => n.endsWith('.jpg'))) unlinkSync(path.join(out, f));
const t00 = Date.now();
for (let k = 0; k < times.length; k += 8) {
  const fr = await drawSequenceFrames(doc, motion, { ...seq, scene: '__sample', dim: '3d' }, defs, times.slice(k, k + 8), { width });
  for (const f of fr) {
    if (f.error) console.log(`${f.t.toFixed(2)} ERROR ${f.error}`);
    if (f.jpeg) writeFileSync(path.join(out, `${f.t.toFixed(2).padStart(6, '0')}.jpg`), Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
  }
}
console.log(`${name}: ${times.length} frames in ${((Date.now() - t00) / 1000).toFixed(1)} s → ${out}`);
if (!at) {
  const notes: [number, string][] = S.NOTES, cap = times.map(t => [...notes].reverse().find(([nt]) => nt <= t + 1e-6)?.[1] ?? '');
  const sheet = path.join(RENDERS_DIR, 'sorting', 'samples', `${name}-strip.jpg`);
  execFileSync(path.join(process.env.HOME!, '.local/vtracer/.venv/bin/python'), [path.join(ROOT, 'scripts/ai-app-v2/strip.py'), out, sheet, JSON.stringify(times.map((t, i) => [t, cap[i]]))], { stdio: 'inherit' });
  console.log(sheet);
}
await closeMgPage();
