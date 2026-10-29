// The sequence agent from the command line: a scene written as a motion graph, kept as a take beside it.
//   npm run mg:sequence -- <board> <scene> [--take name] [--fresh] [--engine claude] [--model claude-opus-5-5] [--effort high]
import { writeSequence } from '../tools/motion/sequence-agent.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const bool = (name: string) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const take = flag('--take'), engine = flag('--engine'), model = flag('--model'), effort = flag('--effort'), fresh = bool('--fresh');
const [board, scene] = args;
if (!board || !scene) throw new Error('Usage: npm run mg:sequence -- <board> <scene> [--take name] [--fresh] [--engine claude] [--model …] [--effort …]');
const r = await writeSequence({ board, scene, take, fresh, engine, model, effort }, line => console.log(line));
for (const p of r.problems) console.log(`${p.level}: ${p.where}: ${p.message}`);
console.log(`Saved ${r.key} in storyboards/motion/${board}.json${r.cost ? ` ($${r.cost.toFixed(2)})` : ''}.`);
