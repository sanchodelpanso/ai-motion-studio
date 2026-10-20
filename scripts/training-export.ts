// Writes the drawing code agents wrote, as training samples (tools/training-export.ts), to
// renders/training/export/code-samples.jsonl: one line per sketch or set of stills drawn from code, with what the
// creator asked, the pictures it drew and what became of it. Run it again any time: the file is written anew.
//   npm run training:export
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { sketchCode } from '../tools/chat/index.ts';
import { readStoryboard } from '../tools/storyboard-store.ts';
import { codeSamples } from '../tools/training-export.ts';
import { codeHash, OUTCOMES_FILE, TRAINING_DIR, type TrainingOutcome, type TrainingRecord } from '../tools/training-log.ts';
import { DATA_ROOT } from '../tools/scene-store.ts';

const lines = async (file: string) => (await readFile(file, 'utf8').catch(() => '')).split('\n').slice(0, -1).flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } });
const records: TrainingRecord[] = [];
for (const f of (await readdir(TRAINING_DIR).catch(() => [] as string[])).filter(f => /^\d{4}-\d\d\.jsonl$/.test(f)).sort()) records.push(...await lines(path.join(TRAINING_DIR, f)));
const outcomes: TrainingOutcome[] = await lines(OUTCOMES_FILE());

// A sketch recorded before its picture was: the asset's file, while the asset still shows that very code.
const known = new Map<string, string | undefined>();
for (const r of records) for (const b of [r.board, (r.input as { board?: string })?.board]) if (b && !known.has(b)) known.set(b, undefined);
const docs = new Map(await Promise.all([...known.keys()].map(async b => [b, await readStoryboard(b).catch(() => null)] as const)));
const current = new Map<string, string>();
for (const [b, doc] of docs) for (const a of doc?.assets ?? []) {
  const code = await sketchCode(b, a.id);
  if (code && a.file?.src) current.set(`${b}/${a.id}`, `${codeHash(code.replace(/^\/\/ [^\n]*\n\/\/ Drawn in [^\n]*\n/, ''))} ${a.file.src}`);
}
const samples = codeSamples(records, outcomes, (b, asset, code) => {
  const [hash, src] = current.get(`${b}/${asset}`)?.split(' ') ?? [];
  return hash === codeHash(code) && existsSync(path.join(DATA_ROOT, src)) ? `../../${src}` : undefined;
});

const dir = path.join(TRAINING_DIR, 'export');
await mkdir(dir, { recursive: true });
await writeFile(path.join(dir, 'code-samples.jsonl'), samples.map(s => JSON.stringify(s)).join('\n') + (samples.length ? '\n' : ''));
const count = (k: string) => samples.filter(s => s.verdict === k).length;
console.log(`${samples.length} code samples from ${records.length} calls in ${path.join(dir, 'code-samples.jsonl')}: ${count('approved')} approved, ${count('replaced')} replaced, ${count('undone')} undone, ${count('failed')} failed, ${count('none')} not judged; ${samples.filter(s => s.images.length).length} with their pictures.`);
