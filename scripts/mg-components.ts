// The code of every type a take places that has none, written one after another (the chat's POST …/motion/components,
// from the command line), with how each went and what the whole used.
//   npm run mg:components -- <board> <scene>@<take>
import { componentsJobStatus, startComponentsJob } from '../tools/motion/components-job.ts';
import { closeMgPage } from '../tools/motion/page.ts';

const [board, key] = process.argv.slice(2);
if (!board || !key) throw new Error('Usage: npm run mg:components -- <board> <scene>@<take>');
try {
  const s = await startComponentsJob(board, key);
  console.log(s.started ? `Writing ${s.types.length} types: ${s.types.join(', ')}` : s.note);
  let shown = -1;
  for (;;) {
    const { running, last } = componentsJobStatus(board);
    if (running && running.done !== shown) { shown = running.done; console.log(`  ${running.done}/${running.types.length}${running.current ? ` · writing ${running.current}` : ''}`); }
    if (!running) {
      if (last) {
        console.log(`Written: ${last.written.join(', ') || 'none'}.`);
        for (const f of last.failed) console.log(`Not written: ${f.type}: ${f.error}`);
        if (last.spend) console.log(`${last.spend.calls} calls, ${last.spend.tokens.toLocaleString('en')} tokens (${last.spend.output.toLocaleString('en')} written) · ≈ $${last.cost.toFixed(2)} at API prices.`);
      }
      break;
    }
    await new Promise(r => setTimeout(r, 3000));
  }
} finally { await closeMgPage(); }
process.exit(0);
