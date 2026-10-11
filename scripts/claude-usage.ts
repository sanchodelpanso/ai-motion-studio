// Prints where Claude CLI tokens went: by hour of day, weekday, model and job.
//   npm run claude:usage            (all history)
//   npm run claude:usage -- 7       (last 7 days)
import { groupUsage, readUsage, usageFile } from '../tools/claude-usage.ts';

const days = Number(process.argv[2]) || 0;
const rows = readUsage().filter(r => !days || r.ts >= Date.now() - days * 864e5);
if (!rows.length) { console.log(`No usage recorded in ${usageFile()}`); process.exit(0); }
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const table = (title: string, groups: ReturnType<typeof groupUsage>) => {
  console.log(`\n${title}`);
  const max = Math.max(...groups.map(g => g.tokens), 1);
  for (const g of groups) console.log(`  ${g.key.padEnd(24)} ${String(g.requests).padStart(5)} req ${g.tokens.toLocaleString().padStart(12)} tok  out ${g.output.toLocaleString().padStart(9)}  $${g.cost.toFixed(2).padStart(7)}  ${'█'.repeat(Math.round(g.tokens / max * 24))}`);
};
const total = groupUsage(rows, () => 'total')[0];
console.log(`${rows.length} requests, ${total.tokens.toLocaleString()} tokens (${total.output.toLocaleString()} output), $${total.cost.toFixed(2)} notional`);
table('By hour', groupUsage(rows, e => String(e.hour).padStart(2, '0') + ':00'));
table('By weekday', groupUsage(rows, e => WEEK[e.dow]).sort((a, b) => WEEK.indexOf(a.key) - WEEK.indexOf(b.key)));
table('By model', groupUsage(rows, e => `${e.engine ?? 'claude'} ${e.model}${e.effort ? ` / ${e.effort}` : ''}`));
table('By job', groupUsage(rows, e => e.job || '(none)').sort((a, b) => b.tokens - a.tokens).slice(0, 15));
