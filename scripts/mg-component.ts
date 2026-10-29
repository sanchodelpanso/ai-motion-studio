// The component job from the command line: one type's drawing code written in the look, checked on a specimen sheet.
//   npm run mg:component -- <board> <type> [--key <scene>@<take>] [--model …] [--no-review]
import { closeMgPage } from '../tools/motion/page.ts';
import { writeComponent } from '../tools/motion/component-agent.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const bool = (name: string) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const key = flag('--key'), engine = flag('--engine'), model = flag('--model'), effort = flag('--effort'), noReview = bool('--no-review');
const [board, type] = args;
if (!board || !type) throw new Error('Usage: npm run mg:component -- <board> <type> [--key <scene>@<take>] [--model …] [--no-review]');
try {
  const r = await writeComponent({ board, type, key, engine, model, effort, noReview }, line => console.log(line));
  for (const p of r.problems) console.log(`${p.level}: ${p.where}: ${p.message}`);
  console.log(`Saved ${r.file}${r.sheet ? `, its sheet at ${r.sheet}` : ''}${r.cost ? ` ($${r.cost.toFixed(2)})` : ''}.`);
} finally { await closeMgPage(); }
process.exit(0);
