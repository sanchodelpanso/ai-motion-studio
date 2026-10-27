// npm run objects:scan -- <board> [look id]: scan a board's 2D look for the things its code draws
// (tools/objects/scan.ts), keep the scan in renders/objects-scan/, and print its families.
import { runScan } from '../tools/objects/scan.ts';

const [board, look] = process.argv.slice(2);
if (!board) { console.error('Usage: npm run objects:scan -- <board> [look id]'); process.exit(1); }
const t = performance.now(), scan = await runScan(board, look);
const { totals: n } = scan;
console.log(`${scan.board} / ${scan.look}: ${n.functions} functions (${n.drawing} draw), ${n.variants} distinct, ${n.families} families; ${n.inlinePaints} paints inline in scenes' draw; ${(n.chars / 1000).toFixed(0)} kB distinct code. ${((performance.now() - t) / 1000).toFixed(1)} s`);
for (const e of scan.errors) console.log(`  does not parse: ${e.source} ${e.error}`);
for (const f of scan.families) console.log(`  ${String(f.variants.length).padStart(3)} × ${f.label}${f.kind ? ` [${f.kind}]` : ''} · ${f.scenes.length} scenes${f.names.length > 1 ? ` · ${f.names.slice(0, 8).join(', ')}${f.names.length > 8 ? '…' : ''}` : ''}${f.differs.length ? ` · ${f.differs.join('; ')}` : ''}`);
console.log('By kind:');
for (const k of scan.kinds) console.log(`  ${String(k.variants.length).padStart(3)} × ${k.kind} · ${k.scenes.length} scenes · ${k.names.slice(0, 10).join(', ')}${k.names.length > 10 ? '…' : ''}`);
