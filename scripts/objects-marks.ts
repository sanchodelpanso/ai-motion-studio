// npm run objects:marks -- <board> [look id]: the merge plan of the groups marked on a board's 2D look's objects
// (tools/objects/marks.ts): each group's standard and every copy to make match it, where each is written, how each
// was drawn scene by scene, and what calls each.
import { mergePlan, readMarks } from '../tools/objects/marks.ts';
import { readScan } from '../tools/objects/scan.ts';
import { readStoryboard } from '../tools/storyboard-store.ts';

const [board, lookArg] = process.argv.slice(2);
if (!board) { console.error('Usage: npm run objects:marks -- <board> [look id]'); process.exit(1); }
const doc = await readStoryboard(board), look = lookArg || doc.look2d || doc.looks2d?.[0]?.id || '';
const scan = await readScan(board, look);
if (!scan) { console.error(`No scan of ${board} / ${look}: npm run objects:scan -- ${board}`); process.exit(1); }
const plan = mergePlan(scan, await readMarks(board, look));
if (!plan.length) console.log('No groups marked yet.');
const drawn = (d: { scene: string; size: [number, number]; shadow: number; radii: number[]; fonts: string[] }[]) => d.map(x => `${x.scene} ${x.size.join('×')}${x.shadow >= .5 ? ' shadow' : ''}${x.radii.length ? ` r${x.radii.join('/')}` : ''}${x.fonts.length ? ` ${x.fonts.slice(0, 2).join(',')}` : ''}`).join('; ') || 'not seen drawn';
// The groups to act on first: decided to merge; then those still open, kept apart, merged.
const ORDER = { merge: 0, open: 1, keep: 2, merged: 3 } as const, LABEL = { merge: 'TO MERGE', open: 'open: the creator has not decided', keep: 'kept apart', merged: 'merged' };
plan.sort((a, b) => ORDER[a.state] - ORDER[b.state]);
console.log(Object.entries(ORDER).map(([s]) => `${plan.filter(g => g.state === s).length} ${LABEL[s as keyof typeof LABEL]}`).join(' · '));
for (const g of plan) {
  console.log(`\n== ${g.name} (${g.copies.length} copies) · ${LABEL[g.state]}${g.note ? `\n   the creator: ${g.note}` : ''}${g.why ? `\n   why open: ${g.why}` : ''}`);
  if (g.state === 'merged' || g.state === 'keep') continue;
  const show = (tag: string, f: NonNullable<typeof g.keep>) => console.log(`  ${tag} ${f.id} lines ${f.lines.join('–')} (${f.params.join(', ')})\n      drawn: ${drawn(f.drawn)}\n      called by: ${f.callers.slice(0, 8).join(', ') || 'nothing found'}${f.callers.length > 8 ? '…' : ''}`);
  if (g.keep) show('KEEP', g.keep); else console.log('  no standard chosen yet');
  for (const c of g.copies) show('copy', c);
}
