// The collage props of the recut's new look (docs/buffett2/plan.md, "The look"): generic things photographed on a plain
// ground by the image model on this Mac (tools/imagegen.ts, Qwen-Image 2.1 Turbo), a few seeds each, then lifted from
// the ground (tools/imagegen/cutout.py). scripts/buffett2/halftone.py prints the picked ones as halftone stickers.
// Real people, logos and products are never generated (they are found); every word on screen is typed in code.
//   node --import tsx scripts/buffett2/props-gen.mjs [name…]     → renders/buffett2/props/<name>/gen_seed_<n>.png + cut-<n>.png
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { generatePictures, cutOutPicture } from '../../tools/imagegen.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), OUT = path.join(ROOT, 'renders/buffett2/props');
const PHOTO = 'black and white archival photograph, sharp, high contrast, studio lighting, isolated on a plain flat light grey background, no text, no logo, no lettering, no watermark';
const OBJ = 'isolated on a plain flat light grey background, studio product photograph, soft even light, no text, no logo, no lettering, no watermark';
// [name, prompt, w, h, seeds, mask]
const JOBS = [
  ['car', `side view of a 1960s American four-door sedan car, whole car in frame, ${PHOTO}`, 1344, 768, [3, 7, 11], 'vision'],
  ['wreck', `a crashed 1960s American sedan car, front crumpled from a collision, three-quarter view, whole car in frame, ${PHOTO}`, 1344, 768, [3, 7, 11], 'vision'],
  ['safe', `a heavy old cast iron bank safe with a round combination dial and a handle, front view, door closed, whole safe in frame, ${PHOTO}`, 1024, 1024, [3, 7, 11], 'vision'],
  ['safe-open', `a heavy old cast iron bank safe with its door wide open, stacks of banknotes inside, three-quarter view, whole safe in frame, ${PHOTO}`, 1024, 1024, [3, 7], 'vision'],
  ['man', `head and shoulders portrait of an ordinary 1960s American man in a suit and tie, neutral friendly expression, facing camera, ${PHOTO}`, 1024, 1024, [3, 7, 11], 'vision'],
  ['woman', `head and shoulders portrait of an ordinary 1960s American woman in a blouse, short hair, neutral friendly expression, facing camera, ${PHOTO}`, 1024, 1024, [3, 7, 11], 'vision'],
  // more drivers and cars, so the National Indemnity page doesn't repeat one man and one car (the creator's note, 2026-12-05)
  ['man-old', `head and shoulders portrait of an ordinary older 1960s American man, grey hair, horn-rimmed glasses, cardigan over a shirt and tie, neutral friendly expression, facing camera, ${PHOTO}`, 1024, 1024, [13, 17], 'vision'],
  ['man-young', `head and shoulders portrait of an ordinary young 1960s American working man, short wavy hair, a work jacket over an open-collar shirt, no tie, slight smile, facing camera, ${PHOTO}`, 1024, 1024, [13, 17], 'vision'],
  ['pickup', `side view of a 1960s American pickup truck, whole truck in frame, ${PHOTO}`, 1344, 768, [13, 17], 'vision'],
  ['wagon', `side view of a 1960s American station wagon car, whole car in frame, ${PHOTO}`, 1344, 768, [13, 17], 'vision'],
  ['bank', `the front of a classical stone bank building with six columns and a triangular pediment and wide steps, straight-on view, whole building in frame, plain blank frieze, ${PHOTO}`, 1344, 768, [3, 7, 11], 'vision'],
  ['coin', `one plain gold coin with a raised rim and a blank smooth face, seen at a slight angle, ${OBJ}`, 1024, 1024, [3, 7, 11], 'auto'],
  ['coins', `a small heap of plain gold coins with blank smooth faces, ${OBJ}`, 1024, 1024, [3, 7], 'auto'],
  ['policy', `a single old blank printed certificate paper with an ornate engraved guilloche border, aged cream paper, empty inside the border, top-down flat lay, ${OBJ}`, 1024, 1344, [3, 7], 'key'],
  ['ledger', `a single sheet of old accounting ledger paper with ruled columns, empty, slightly yellowed and creased, top-down flat lay, ${OBJ}`, 1024, 1344, [3, 7], 'key'],
  ['kraft', `a single torn piece of old brown kraft paper, creased, top-down flat lay, ${OBJ}`, 1024, 1024, [3, 7], 'key'],
  ['paper', 'a sheet of plain old cream coloured paper filling the whole frame edge to edge, faint fold creases, a few tiny ink speckles, subtle paper fibre texture, even soft light, top-down, no text, no shadow', 1536, 864, [3, 7], null],
];

const only = process.argv.slice(2);
for (const [name, prompt, w, h, seeds, mask] of JOBS) {
  if (only.length && !only.includes(name)) continue;
  const dir = path.join(OUT, name); mkdirSync(dir, { recursive: true });
  const todo = seeds.filter(s => !existsSync(path.join(dir, `gen_seed_${s}.png`)));
  if (todo.length) {
    const t0 = Date.now();
    const made = await generatePictures({ prompt, w, h, seeds: todo, dir, say: (l) => console.log(name, l) });
    console.log(name, made.length, 'made in', ((Date.now() - t0) / 1000).toFixed(0), 's');
  }
  if (!mask) continue;
  for (const f of readdirSync(dir).filter(f => /^gen_seed_\d+\.png$/.test(f))) {
    const seed = f.match(/\d+/)[0], out = path.join(dir, `cut-${seed}.png`);
    if (existsSync(out)) continue;
    const r = await cutOutPicture(path.join(dir, f), out, mask);
    console.log(name, seed, r ? `${r.how} ${(r.coverage * 100).toFixed(0)}%` : 'nothing cut');
  }
}
