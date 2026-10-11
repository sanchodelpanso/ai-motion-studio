// Distillation data: every scene Claude drew in a look, as the prompt a local model gets for it and Claude's code as
// the answer. Look-library applications (rebuilt with showcaseDoc) and storyboard 2D looks (with their direction).
// Only code that still runs on its style is kept, scenes seen twice are kept once, and the split is by look or
// storyboard, so the test set holds looks the model never trained on.
//
//   node --import tsx tools/distill/export.ts [--max-tokens 16000] [--no-system]
//   node --import tsx tools/distill/export.ts --add-to <export dir> --look <look id>[,<look id>…]
//
// --add-to adds looks drawn since an export to its training set, as that export was written (with or without the
// system prompt), leaving its held-out looks as they are: a new export would deal the looks out again, and a run
// continued on it (tools/distill/overnight.sh --continue) would then train on what it is tested with.
//
// --no-system leaves out the system prompt (the canvas rules and kit, the same in every example): the student learns
// them from the examples, trains on shorter sequences and reads less when it draws (tools/distill/eval.ts follows).
//
// Writes renders/distill/<stamp>/data/{train,valid,test}.jsonl (chat messages, the format mlx-vlm's LoRA trainer reads:
// it loads every .jsonl of that folder, so nothing else goes there), heldout.jsonl (for tools/distill/eval.ts) and
// manifest.json (where each record came from).
import { createHash } from 'node:crypto';
import { isClaude } from '../../src/agents/engines.ts';
import { readFileSync } from 'node:fs';
import { appendFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ANIMATIC_SYSTEM, scenePrompt, transitionOf } from '../../src/storyboard/animatic.ts';
import { showcaseDoc, type LibraryLook } from '../../src/looks/library.ts';
import { beatsOf, durationOf, type Look2D, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { checkAnimaticCode, probeTimes } from '../animatic-check.ts';
import { RENDERS_DIR, ROOT } from '../scene-store.ts';

const args = process.argv.slice(2);
const MAX_TOKENS = Number(args[args.indexOf('--max-tokens') + 1]) || 16_000;
const opt = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const ADD_TO = opt('--add-to'), ADD_LOOKS = new Set((opt('--look') ?? '').split(',').filter(Boolean).map(l => `look:${l}`));
if (ADD_TO && !ADD_LOOKS.size) throw new Error('--add-to needs --look <look id>[,<look id>…]');
interface Manifest { system: boolean; counts: { train: number }; records: { split: string; id: string; title: string; group: string; tokens: number }[]; added?: { at: string; looks: string[]; count: number }[] }
const into = ADD_TO ? JSON.parse(readFileSync(path.join(ADD_TO, 'manifest.json'), 'utf8')) as Manifest : undefined;
const SYSTEM = (into ? !into.system : args.includes('--no-system')) ? '' : ANIMATIC_SYSTEM;
/** Rough tokens of code and English prompts. */
const tokensOf = (text: string) => Math.ceil(text.length / 3.4);
const hash = (text: string) => createHash('sha1').update(text).digest('hex');

interface Record {
  group: string; source: 'library' | 'storyboard'; id: string; title: string; system: string; prompt: string; code: string;
  /** What the checker runs the scene with: an evaluation checks a model's code for it the same way. */
  check: { style: string; transition: string; d: number; probes: number[] };
}

const records: Record[] = [], seen = new Set<string>();
const skipped = { broken: 0, long: 0, duplicate: 0 };

function add(base: Omit<Record, 'check'>, doc: StoryboardDoc, index: number, style: string) {
  const scene = doc.scenes[index], d = durationOf(scene);
  const r: Record = { ...base, check: { style, transition: transitionOf(scene), d, probes: probeTimes(d, beatsOf(scene).map(([t]) => t)) } };
  const key = hash(`${style}\n${r.code}`);
  if (seen.has(key)) { skipped.duplicate++; return; }
  if (checkAnimaticCode(style, r.code, r.check.transition as ReturnType<typeof transitionOf>, r.check.d, r.check.probes).errors.length) { skipped.broken++; return; }
  if (tokensOf(r.system + r.prompt + r.code) > MAX_TOKENS) { skipped.long++; return; }
  seen.add(key);
  records.push(r);
}

// The look library: every version Claude drew, each application on its style.
const libDir = path.join(ROOT, 'library', 'looks');
for (const file of (await readdir(libDir)).filter(f => f.endsWith('.json'))) {
  const look = JSON.parse(await readFile(path.join(libDir, file), 'utf8')) as LibraryLook;
  for (const v of look.versions ?? []) {
    const sketch = v.sketch;
    if (!sketch || !isClaude(sketch.engine)) continue;
    const doc = showcaseDoc(look, v);
    v.applications.forEach((a, index) => {
      const code = sketch.scenes[a.id];
      if (!code) return;
      add({ group: `look:${look.id}`, source: 'library', id: `${look.id}/${v.id}/${a.id}`, title: a.title, system: SYSTEM,
        prompt: scenePrompt({ doc, index, style: sketch.style, styled: true }), code }, doc, index, sketch.style);
    });
  }
}

// Storyboards: every 2D look Claude drew, each scene in its look and, when staged anew, from its direction.
const boardDir = path.join(ROOT, 'storyboards');
for (const file of (await readdir(boardDir)).filter(f => f.endsWith('.json'))) {
  const doc = JSON.parse(await readFile(path.join(boardDir, file), 'utf8')) as StoryboardDoc;
  for (const look of (doc.looks2d ?? []) as Look2D[]) {
    if (!isClaude(look.engine) || !look.style) continue;
    const lookDoc: StoryboardDoc = { ...doc, look: { notes: look.notes, refs: look.refs, ...(look.spec && { spec: look.spec }) } };
    const shots = look.staging === 'free' ? look.direction?.scenes : undefined;
    doc.scenes.forEach((s, index) => {
      const code = look.scenes[s.id]?.code;
      if (!code) return;
      add({ group: `board:${doc.id}`, source: 'storyboard', id: `${doc.id}/${look.id}/${s.id}`, title: s.title, system: SYSTEM,
        prompt: scenePrompt({ doc: lookDoc, index, style: look.style, styled: true, ...(shots?.[s.id] && { shots }) }), code }, lookDoc, index, look.style);
    });
  }
}

// Split by look or storyboard: about one group in ten held out for test, one in ten for validation.
const groups = [...new Set(records.map(r => r.group))].sort((a, b) => hash(a).localeCompare(hash(b)));
const nHeld = Math.max(1, Math.round(groups.length / 10));
const test = new Set(groups.slice(0, nHeld)), valid = new Set(groups.slice(nHeld, nHeld * 2));
const splitOf = (r: Record) => test.has(r.group) ? 'test' : valid.has(r.group) ? 'valid' : 'train';

const line = (r: Record) => JSON.stringify({ messages: [
  ...(r.system ? [{ role: 'system', content: r.system }] : []), { role: 'user', content: r.prompt }, { role: 'assistant', content: `\`\`\`js\n${r.code}\n\`\`\`` },
] });

if (ADD_TO && into) {
  const have = new Set(into.records.map(r => r.id)), held = new Set(into.records.filter(r => r.split !== 'train').map(r => r.group));
  const clash = [...ADD_LOOKS].filter(g => held.has(g));
  if (clash.length) throw new Error(`${clash.join(', ')} is held out in that export: adding it to training would spoil its test.`);
  const added = records.filter(r => ADD_LOOKS.has(r.group) && !have.has(r.id));
  if (added.length) {
    await appendFile(path.join(ADD_TO, 'data', 'train.jsonl'), added.map(line).join('\n') + '\n');
    into.records.push(...added.map(r => ({ split: 'train', id: r.id, title: r.title, group: r.group, tokens: tokensOf(r.system + r.prompt + r.code) })));
    into.counts.train += added.length;
    (into.added ??= []).push({ at: new Date().toISOString(), looks: [...ADD_LOOKS], count: added.length });
    await writeFile(path.join(ADD_TO, 'manifest.json'), JSON.stringify(into, null, 2));
  }
  console.log(JSON.stringify({ added: added.map(r => r.id), train: into.counts.train, skipped }, null, 2));
  process.exit(0);
}

const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const out = path.join(RENDERS_DIR, 'distill', stamp);
await mkdir(path.join(out, 'data'), { recursive: true });
for (const split of ['train', 'valid', 'test'] as const) {
  await writeFile(path.join(out, 'data', `${split}.jsonl`), records.filter(r => splitOf(r) === split).map(line).join('\n') + '\n');
}
// The held-out scenes with what an evaluation needs: the prompt, Claude's code to compare with, and the check.
await writeFile(path.join(out, 'heldout.jsonl'), records.filter(r => splitOf(r) !== 'train')
  .map(r => JSON.stringify({ split: splitOf(r), id: r.id, title: r.title, group: r.group, system: r.system, prompt: r.prompt, claude: r.code, check: r.check })).join('\n') + '\n');
const count = (split: string) => records.filter(r => splitOf(r) === split).length;
const tokens = records.map(r => tokensOf(r.system + r.prompt + r.code)).sort((a, b) => a - b);
const manifest = {
  at: new Date().toISOString(), maxTokens: MAX_TOKENS, system: !!SYSTEM, skipped,
  counts: { train: count('train'), valid: count('valid'), test: count('test') },
  tokens: { median: tokens[Math.floor(tokens.length / 2)], p90: tokens[Math.floor(tokens.length * 0.9)], max: tokens.at(-1) },
  heldOut: { test: [...test], valid: [...valid] },
  records: records.map(r => ({ split: splitOf(r), id: r.id, title: r.title, group: r.group, tokens: tokensOf(r.system + r.prompt + r.code) })),
};
await writeFile(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(out);
console.log(JSON.stringify({ counts: manifest.counts, skipped, tokens: manifest.tokens, heldOut: manifest.heldOut }, null, 2));
