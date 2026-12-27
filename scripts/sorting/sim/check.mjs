// node scripts/sorting/sim/check.mjs [seed] : every sort on every kind of input, comparisons each; the race's facts
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('./sorts.js', import.meta.url), 'utf8');
const { SORT_INPUT, SORT_RUN, SORTS, SORT_PLACED } = new Function(`${src}; return { SORT_INPUT, SORT_RUN, SORTS, SORT_PLACED };`)();
const seed = Number(process.argv[2] ?? 5), N = Number(process.argv[3] ?? 32);   // node check.mjs [seed] [values]: the race is 32 values, seed 5
for (const kind of ['shuffled', 'almost', 'nearly', 'reversed']) {
  const inp = SORT_INPUT(N, seed, kind), res = SORTS.map(s => SORT_RUN(s, inp));
  for (const r of res) for (let k = 0; k <= r.ticks; k++) { const row = r.frames.subarray(k * N, k * N + N); if (new Set(row).size !== N) throw new Error(`${r.name} repeats a value at ${k}`); }
  const order = [...res].sort((x, y) => x.ticks - y.ticks);
  console.log(`${kind.padEnd(9)} ${order.map(r => `${r.name} ${r.ticks}`).join(' · ')}`);
  if (kind === 'shuffled') { const first = order[0]; console.log(`  when ${first.name} is done (tick ${first.ticks}): ` + res.map(r => `${r.name} ${SORT_PLACED(r, first.ticks)} placed, ${Math.round(100 * first.ticks / r.ticks)}% of its work`).join(' · ')); }
}
