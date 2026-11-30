// Shorts picked from a video's YouTube retention and recut by review passes, with no one at the app (tools/shorts.ts):
// the same runs as the Shorts workspace's, in their own process, so a restart of the API (any change to tools/ or src/)
// does not cut them off. What they make shows in the workspace as it is kept. Prints its progress; Ctrl-C stops it.
//   npm run shorts -- <board> [--count 3] [--passes 3] [--engine claude] [--model opus] [--effort high] [--note "…"] [--loop]
//   npm run shorts -- <board> --loop-of <short id> [--engine …] [--model …] [--effort …] [--note "…"]
//   npm run shorts -- <board> --review <short id> [--passes 3] [--engine …] [--model …] [--effort …] [--note "…"]
import type { ShotEngine } from '../src/storyboard/api.ts';
import { closeMgPage } from '../tools/motion/page.ts';
import { makeLoop } from '../tools/shorts-loop.ts';
import { reviewShort, suggestShorts, type RunContext } from '../tools/shorts.ts';
import { ENGINES } from '../tools/storyboard-api/common.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const count = Number(flag('--count') ?? 3), passes = Number(flag('--passes') ?? 3), review = flag('--review'), loopOf = flag('--loop-of'), note = flag('--note');
const engine = (flag('--engine') ?? 'claude') as ShotEngine, model = flag('--model') ?? 'opus', effort = flag('--effort') ?? 'high';
const looped = args.includes('--loop') && !!args.splice(args.indexOf('--loop'), 1);
const [board] = args;
if (!board || !ENGINES.includes(engine)) throw new Error('Usage: npm run shorts -- <board> [--count 3] [--passes 3] [--review <id>] [--engine claude|codex|gemini|ollama] [--model opus] [--effort high] [--note "…"]');

const abort = new AbortController(), started = Date.now();
let cost = 0;
process.on('SIGINT', () => { console.log('Stopping…'); abort.abort(); });
const ctx: RunContext = {
  signal: abort.signal, spend: c => { cost += c; }, spent: () => cost,
  step: s => console.log(`${new Date().toLocaleTimeString('en-GB')} ${s}${cost ? ` ($${cost.toFixed(2)} so far)` : ''}`),
};
try {
  const request = { engine, model, effort, ...(note && { note }) };
  const made = loopOf ? await makeLoop(board, { ...request, id: loopOf }, ctx) : review ? await reviewShort(board, { ...request, id: review, passes }, ctx) : await suggestShorts(board, { ...request, count, passes, ...(looped && { loop: true }) }, ctx);
  console.log(`${loopOf ? 'Loop voiced' : review ? `${made} pass${made === 1 ? '' : 'es'} made` : `${made} Short${made === 1 ? '' : 's'} made`} in ${Math.round((Date.now() - started) / 1000)} s, $${cost.toFixed(2)}. Open the board's Shorts workspace.`);
} finally { await closeMgPage(); }
process.exit(0);
