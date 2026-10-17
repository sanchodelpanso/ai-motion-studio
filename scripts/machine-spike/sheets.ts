// Sheets of the chapter's scenes, through the dev server's scene graph page:
// node --import tsx scripts/machine-spike/sheets.ts [look…] [scene…]
// Each scene drawn at its beats and between them, in each look's theme with the machine as its object, to
// renders/machine-spike/<look>/<scene>.jpg. With no look named, every look written; with no scene, every scene.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeFrames, renderRewrite, sheet } from '../../tools/sg/frames.ts';
import { compileMachine } from '../../src/machine/compile.ts';
import { currentMachine } from '../../src/machine/types.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const base = path.join(ROOT, 'renders/machine-spike/scenes'), looks = readdirSync(base).filter(d => !d.includes('.'));
const args = process.argv.slice(2), pick = args.filter(a => looks.includes(a)), only = args.filter(a => !looks.includes(a));
const prefab = compileMachine(currentMachine(JSON.parse(readFileSync(path.join(ROOT, 'library/machines/token-engine.json'), 'utf8'))));
const kit = JSON.parse(readFileSync(path.join(ROOT, 'library/sg/kit.json'), 'utf8'));
const times: Record<string, number[]> = {
  'app-not-model': [0.8, 2.0, 4.8, 6.5, 9.0, 12.5, 14.5, 17.5, 19.5, 21.8],
  tokens: [0.6, 2.0, 3.2, 4.6, 6.9, 7.4, 9.5, 12.3],
  'next-token': [0.5, 1.4, 3.0, 7.8, 8.3, 9.6, 11.0, 12.6],
  weights: [0.3, 1.6, 3.5, 6.0, 9.0, 10.8, 11.8, 13.5],
  'raw-to-chat': [0.4, 2.9, 4.5, 6.9, 8.4, 9.4, 11.0, 14.4],
};
for (const look of pick.length ? pick : looks) {
const dir = path.join(base, look), out = path.join(ROOT, 'renders/machine-spike', look);
mkdirSync(out, { recursive: true });
const files = readdirSync(dir).filter(f => f.endsWith('.json') && (!only.length || only.includes(f.replace(/\.json$/, ''))));
for (const f of files) {
  const doc = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
  const theme = JSON.parse(readFileSync(path.join(ROOT, 'library/sg/looks', doc.look, 'theme.json'), 'utf8'));
  theme.prefabs = { ...theme.prefabs, 'machine:token-engine': prefab };
  const ts = times[doc.id] ?? [0.5, doc.duration / 2, doc.duration - 0.1];
  const res = await renderRewrite(doc, theme, kit, ts, 800);
  const rows = [{ label: doc.id, frames: res.frames.slice(0, 4) }, { label: '', frames: res.frames.slice(4, 8) }, ...(res.frames.length > 8 ? [{ label: '', frames: res.frames.slice(8) }] : [])];
  const img = await sheet(rows, ts.slice(0, 4).map((t: number) => `${t.toFixed(1)} s`), 800);
  writeFileSync(path.join(out, `${doc.id}.jpg`), Buffer.from(img, 'base64'));
  console.log(look, doc.id, [...res.warnings, ...res.errors.map((e: string) => `ERROR ${e}`)].slice(0, 10));
}
}
await closeFrames();
