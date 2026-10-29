// A chapter written in the motion graph by the agents alone (MG-17 phase 4, the pilot): each scene's graph in order,
// carrying on from the one before, its new types made the board's so later scenes place them; then every type's code
// written in the look, once, seeing every node that uses it. Takes already written are kept, so it can be run again.
//   npm run mg:chapter -- <board> <chapter> [--take pilot] [--first <scene>@<take>] [--graphs-only] [--model …]
import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { resolveDefs, sequenceDefs } from '../src/mg/validate.ts';
import { KIT_DEFS } from '../src/mg/kit.ts';
import { existsSync } from 'node:fs';
import { mergeSpend, type Spend } from '../src/agents/spend.ts';
import { checkComponent, writeComponent } from '../tools/motion/component-agent.ts';
import { closeMgPage } from '../tools/motion/page.ts';
import { writeSequence } from '../tools/motion/sequence-agent.ts';
import { shareTypes } from '../tools/motion/share.ts';
import { codeFile, codePath, componentsOf, readMotion, sheetFile, writeMotion } from '../tools/motion/store.ts';
import { readStoryboard } from '../tools/storyboard-store.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const bool = (name: string) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const take = flag('--take') ?? 'pilot', first = flag('--first'), model = flag('--model'), graphsOnly = bool('--graphs-only');
const [board, chapter] = args;
if (!board || !chapter) throw new Error('Usage: npm run mg:chapter -- <board> <chapter> [--take pilot] [--first <scene>@<take>] [--graphs-only] [--model …]');

const doc = await readStoryboard(board), scenes = doc.scenes.filter(s => s.chapter === chapter);
if (!scenes.length) throw new Error(`"${doc.title}" has no chapter "${chapter}" (${[...new Set(doc.scenes.map(s => s.chapter))].join(', ')}).`);
let cost = 0, spend: Spend | undefined;
const keys: string[] = [];
try {
  for (const [i, scene] of scenes.entries()) {
    const key = `${scene.id}@${take}`;
    keys.push(key);
    const motion = await readMotion(board);
    if (motion?.sequences[key]) { console.log(`\n${key}: kept as it is.`); }
    else if (i === 0 && first) {
      // the chapter opens on a take already written: copied, its own types' code with it
      const from = motion?.sequences[first];
      if (!motion || !from) throw new Error(`No motion graph "${first}" to open the chapter with.`);
      if (from.scene !== scene.id) throw new Error(`${first} is a take of ${from.scene}, not of ${scene.id}.`);
      const seq = structuredClone(from);
      for (const [t, d] of Object.entries(seq.components ?? {})) if (d.code) {
        const file = codeFile(t, key);
        await mkdir(path.dirname(codePath(board, file)), { recursive: true });
        await copyFile(codePath(board, d.code.file), codePath(board, file));
        d.code = { ...d.code, file };
      }
      motion.sequences[key] = { ...seq, made: { ...seq.made!, notes: `${seq.made?.notes ?? ''} (copied from ${first})`.trim() } };
      await writeMotion(board, motion);
      console.log(`\n${key}: copied from ${first}.`);
    } else {
      console.log(`\n${key}: the sequence agent writes it…`);
      const r = await writeSequence({ board, scene: scene.id, take, model }, line => console.log(`  ${line}`));
      cost += r.cost; spend = mergeSpend(spend, r.spend);
      for (const p of r.problems) console.log(`  ${p.level}: ${p.where}: ${p.message}`);
      if (r.problems.some(p => p.level === 'error')) throw new Error(`${key} still has errors: look at it in the Motion graph workspace, then run this again.`);
      console.log(`  saved ($${r.cost.toFixed(2)}).`);
    }
    const s = await shareTypes(board, key);
    if (s.shared.length) console.log(`  now the board's: ${s.shared.join(', ')}`);
    for (const k of s.kept) console.log(`  ${k.type} stays the take's: ${k.why}`);
  }

  if (!graphsOnly) {
    // every type the chapter places with no code yet: the board's (a base before what extends it), then any a take kept;
    // code saved with no sheet (never drawn) is drawn first, and written again only if it does not pass
    const motion = (await readMotion(board))!, { defs, codes } = await componentsOf(board, motion);
    const coded = new Set(codes.map(k => k.type).filter(t => t in KIT_DEFS || existsSync(sheetFile(board, t))));
    const jobs: { type: string; key?: string }[] = [];
    const used = new Set(keys.flatMap(k => motion.sequences[k].instances.map(n => n.type)));
    const all = resolveDefs(defs), add = (t: string) => {
      if (t in KIT_DEFS || coded.has(t) || jobs.some(j => j.type === t && !j.key) || !all[t] || all[t].parts) return;
      if (all[t].extends) add(all[t].extends!);
      jobs.push({ type: t });
    };
    for (const t of used) if (t in motion.components) add(t);
    for (const k of keys) for (const [t, d] of Object.entries(motion.sequences[k].components ?? {}))
      if (!d.code && !resolveDefs(sequenceDefs(defs, motion.sequences[k]))[t]?.parts) jobs.push({ type: t, key: k });
    console.log(`\n${jobs.length} types to write: ${jobs.map(j => j.key ? `${j.type} (${j.key})` : j.type).join(', ') || 'none'}.`);
    for (const j of jobs) {
      if (!j.key && codes.some(k => k.type === j.type)) {
        const c = await checkComponent({ board, type: j.type });
        if (!c.problems.some(p => p.level === 'error')) { console.log(`\n${j.type}: its saved code passes its checks; sheet saved.`); continue; }
        console.log(`\n${j.type}: its saved code fails its checks (${c.problems.filter(p => p.level === 'error').map(p => p.message).join('; ')}).`);
      }
      console.log(`\n${j.type}${j.key ? ` (${j.key})` : ''}: the component job writes it…`);
      const r = await writeComponent({ board, type: j.type, key: j.key, model }, line => console.log(`  ${line}`));
      cost += r.cost; spend = mergeSpend(spend, r.spend);
      for (const p of r.problems) console.log(`  ${p.level}: ${p.where}: ${p.message}`);
      console.log(`  saved ${r.file} ($${r.cost.toFixed(2)}).`);
    }
  }
} finally {
  await closeMgPage();
  console.log(`\nChapter "${chapter}", take ${take}: ${keys.join(', ')}. This run: ${spend ? `${spend.calls} calls, ${spend.tokens.toLocaleString('en')} tokens (${spend.cached.toLocaleString('en')} read from the cache, ${spend.output.toLocaleString('en')} written)` : 'no model calls'} · ≈ $${cost.toFixed(2)} at API prices.`);
}
process.exit(0);
