// Edits the board's own look code in place (the board folder is the source: scripts/zip/look.tail.js is stale).
// usage: node --import tsx scripts/zip/look-edit.mjs <edits.mjs>   — the file exports `edits`: [[old, new], …], each old found once.
import path from 'node:path';
import { readGraph, writeGraph } from '../../tools/motion/project-files.ts';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), DIR = path.join(ROOT, 'storyboards/motion'), B = 'how-zip-works';
const { edits } = await import(path.resolve(process.argv[2]));
const motion = readGraph(DIR, B); let code = motion.lookPatch.code;
for (const [a, b] of edits) { const n = code.split(a).length - 1; if (n !== 1) throw new Error(`found ${n} times: ${a.slice(0, 80)}`); code = code.replace(a, () => b); }
new Function(code.replace(/^\s*(import|export)\b.*$/gm, ''));   // it still parses
motion.lookPatch = { ...motion.lookPatch, code, at: Date.now() }; writeGraph(DIR, B, motion);
console.log(`look: ${edits.length} edits · ${code.length} chars`);
