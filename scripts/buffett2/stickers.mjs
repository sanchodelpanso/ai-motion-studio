// The collage look's stickers on the board (docs/buffett2/plan.md, "The look"): each picked prop
// (scripts/buffett2/props-gen.mjs) or real picture printed by scripts/buffett2/halftone.py, then put on the board as the
// asset cg-<name> in the folder Collage. Re-running replaces the files of the ones there.
//   node scripts/buffett2/stickers.mjs [name…]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), PROPS = path.join(ROOT, 'renders/buffett2/props'), OUT = path.join(ROOT, 'renders/buffett2/stickers');
const PY = path.join(os.homedir(), '.local/vtracer/.venv/bin/python'), HT = path.join(ROOT, 'scripts/buffett2/halftone.py');
const BOARD = 'buffett-legal-loophole', B = `${process.env.API ?? 'http://127.0.0.1:5845'}/api/storyboards/${BOARD}`, A = `${B}/assets`;
const ASSETS = path.join(ROOT, 'scenes/assets', BOARD);
const GEN = (what) => `Generated on this Mac (Qwen-Image 2.1 Turbo, scripts/buffett2/props-gen.mjs): ${what}; printed as a halftone sticker by scripts/buffett2/halftone.py.`;
// name → [source, style, width, flip, description, tone (>1 darker)]
const PICK = {
  car: ['car/cut-3.png', 'ink', 900, true, GEN('a 1960s sedan, side view')],
  wreck: ['wreck/cut-7.png', 'ink', 900, false, GEN('a crashed 1960s sedan')],
  safe: ['safe/cut-7.png', 'ink', 800, false, GEN('an old cast-iron safe'), 0.8],
  man: ['man/cut-v7.png', 'ink', 640, false, GEN('a driver, a 1960s man in a suit (no real person)'), 1.1],
  // more drivers and vehicles for the National Indemnity page, so no one repeats (the creator, 2026-12-05)
  'man-old': ['man-old/cut-13.png', 'ink', 640, false, GEN('a driver, an older 1960s man in glasses (no real person)'), 1.1],
  'man-young': ['man-young/cut-17.png', 'ink', 640, false, GEN('a driver, a young 1960s working man (no real person)'), 1.1],
  pickup: ['pickup/cut-13.png', 'ink', 900, false, GEN('a 1960s pickup truck, side view')],
  wagon: ['wagon/cut-13.png', 'ink', 900, true, GEN('a 1960s station wagon, side view')],
  woman: ['woman/cut-v3.png', 'ink', 640, false, GEN('a driver, a 1960s woman (no real person)'), 1.1],
  bank: ['bank/cut-v3.png', 'ink', 1000, false, GEN('a classical bank front'), 1.3],
  coin: ['coin/cut-7.png', 'yellow', 360, false, GEN('a plain coin')],
  coins: ['coins/cut-7.png', 'yellow', 700, false, GEN('a heap of plain coins')],
  policy: ['policy/cut-7.png', 'paper', 900, false, GEN('a blank engraved certificate; its words are typed in code')],
  ledger: ['ledger/cut-3.png', 'paper', 900, false, GEN('a blank ledger sheet')],
  kraft: ['kraft/cut-7.png', 'paper', 800, false, GEN('a torn piece of kraft paper')],
  paper: ['paper/gen_seed_7.png', 'map', 1536, false, GEN('the ground paper, levelled to mid grey so only its folds and fibre show (an overlay)')],
  // the balance as the other things are (the creator, 2026-12-06: "same style as other objects, not a cut-out colour
  // photo"): each piece in ink dots, a narrow die-cut edge, on its own canvas so the pieces still meet (look.tail bfBalance)
  'bal-stand': ['@bal-stand', 'ink', 400, false, 'The balance\'s stand (asset bal-stand) as an ink halftone sticker (scripts/buffett2/halftone.py).', 1, 'cell=6 edge=10 keep'],
  'bal-beam': ['@bal-beam', 'ink', 706, false, 'The balance\'s beam (asset bal-beam) as an ink halftone sticker.', 1, 'cell=6 edge=8 keep'],
  'bal-pan-l': ['@bal-pan-l', 'ink', 350, false, 'The balance\'s left pan (asset bal-pan-l) as an ink halftone sticker.', 1, 'cell=6 edge=8 keep'],
  'bal-pan-r': ['@bal-pan-r', 'ink', 345, false, 'The balance\'s right pan (asset bal-pan-r) as an ink halftone sticker.', 1, 'cell=6 edge=8 keep'],
  'bill-front': ['@bill-front', 'green', 620, false, 'The 1957 dollar\'s face (asset bill-front: Wikimedia Commons, public domain, National Numismatic Collection) as a green halftone sticker (scripts/buffett2/halftone.py).'],
  'bill-back': ['@bill-back', 'green', 620, false, 'The 1957 dollar\'s back (asset bill-back: Wikimedia Commons, public domain, National Numismatic Collection) as a green halftone sticker (scripts/buffett2/halftone.py).'],
};
// a pick can be overridden from the command line: name=seed (e.g. car=7)
const args = process.argv.slice(2), only = args.map(a => a.split('=')[0]);
for (const a of args) { const [n, s] = a.split('='); if (s && PICK[n]) PICK[n][0] = PICK[n][0].replace(/(cut-|gen_seed_)\d+/, `$1${s}`); }
const post = async (what, body) => { const r = await fetch(`${A}/${what}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(`${what}: ${j.error ?? r.status}`); return j; };
mkdirSync(OUT, { recursive: true });
let doc = await (await fetch(B)).json();
for (const [name, [src, style, width, flip, about, tone, more]] of Object.entries(PICK)) {
  if (only.length && !only.includes(name)) continue;
  let file = src.startsWith('@') ? path.join(ASSETS, path.basename(doc.assets.find(x => x.id === src.slice(1)).file.src)) : path.join(PROPS, src);
  if (!existsSync(file)) { console.log(name, 'not made yet:', src); continue; }
  const out = path.join(OUT, `${name}.${style === 'map' ? 'jpg' : 'png'}`);
  execFileSync(PY, [HT, file, out, style, String(width), ...(flip ? ['flip'] : []), ...(tone ? [`tone=${tone}`] : []), ...(more ? more.split(' ') : [])], { stdio: 'inherit' });
  const id = `cg-${name}`; let a = doc.assets.find(x => x.id === id);
  if (!a) {
    doc = await post('change', { folders: { add: ['Collage'] }, add: { name: id, kind: 'photo', format: style === 'map' ? 'jpg' : 'png', subject: id, scenes: [], query: id, folder: 'Collage', description: about } });
    a = doc.assets.find(x => x.id === id); if (!a) throw new Error(`no asset ${id} after adding it`);
  }
  const r = await fetch(`${A}/file?asset=${a.id}&how=upload`, { method: 'POST', headers: { 'content-type': style === 'map' ? 'image/jpeg' : 'image/png' }, body: readFileSync(out) });
  console.log(id, r.status, r.ok ? '' : (await r.text()).slice(0, 300));
}
