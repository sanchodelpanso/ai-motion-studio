// Fieldhouse Homes: the shared kit spliced into every part of the board (2026-11-29). Each part's file is its header,
// LAYOUT, kit.js and then its own code (after the kit's last line, "// ==== the part's own code follows"); the parts'
// own code is edited on the board itself since the review passes, so make-board.ts is no longer rerun (it would lay
// the lesson out again from its old tables). Change kit.js, then:
//   node --import tsx showcases/homes/board/sync-kit.ts [--save]
// --save also copies each part's own code back to this folder (<part>.js), as the record of the board's code.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PARTS = path.resolve(HERE, '../../../storyboards/motion/fieldhouse-homes/parts');
const MARK = "// ==== the part's own code follows";
const kit = (await readFile(path.join(HERE, 'kit.js'), 'utf8')).trimEnd();
if (!kit.endsWith(MARK)) throw new Error(`kit.js must end with ${MARK}`);
const save = process.argv.includes('--save');
for (const id of (await readdir(PARTS)).sort()) {
  const file = path.join(PARTS, id, `${id}.js`);
  const text = await readFile(file, 'utf8').catch(() => null);
  if (text === null) continue;
  const at = text.indexOf(MARK);
  if (at < 0) { console.log(`${id}: no kit in it, left alone`); continue; }
  const lines = text.split('\n'), head = lines.slice(0, 2).join('\n'), own = text.slice(at + MARK.length);
  if (!lines[1].startsWith('const LAYOUT')) throw new Error(`${id}: its second line is not LAYOUT`);
  const next = `${head}\n${kit}${own}`;
  if (next !== text) { await writeFile(file, next); console.log(`${id}: kit spliced in`); } else console.log(`${id}: unchanged`);
  if (save) await writeFile(path.join(HERE, `${id}.js`), own.replace(/^\n+/, ''));
}
