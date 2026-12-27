// The four studio photos for "A Month of Content" v2 (Fernhill Studio, made up): local Qwen through tools/imagegen.ts,
// two seeds each, no people and no text. Run: npx tsx showcases/videos/month-of-content/make-photos.ts [name…]
// Writes assets/raw/<name>-<seed>.png; the picked seed is copied to assets/<name>.jpg by hand (sips).
import { mkdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { generatePictures } from '../../../tools/imagegen.ts';

const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), 'assets', 'raw');
const STYLE = 'documentary product photography in a small industrial design studio, soft north-window daylight, '
  + 'natural colour, shallow depth of field, 35mm, no people, no hands, no text, no letters, no logos, no labels';
const PHOTOS: Record<string, string> = {
  hinge: 'Close-up of a broken white 3D-printed plastic hinge prototype, a clean crack through its thin wall, '
    + 'lying on a grey felt workbench mat beside steel digital calipers and a second intact hinge, ' + STYLE,
  lamp: 'A minimalist matte sage-green desk lamp with a rounded shade standing on a pale oak shelf in a bright, calm '
    + 'homeware shop, a few ceramic objects softly blurred around it, ' + STYLE,
  // "hand-shaped" made the model carve hands (2026-12-17): the product is named instead.
  foam: 'About twenty rough carved pale yellow foam study models of a small rounded bluetooth speaker, each a slightly '
    + 'different shape, lined up in four rows on a wooden workbench, sanding blocks and foam dust around them, '
    + 'three-quarter view from above, ' + STYLE,
  cardboard: 'A rough cardboard and masking-tape prototype of a small household device on a workbench, raw cut edges, '
    + 'blobs of hot glue, a craft knife and a green cutting mat beside it, ' + STYLE,
};
const SEEDS = [11, 29];

const only = process.argv.slice(2);
await mkdir(DIR, { recursive: true });
for (const [name, prompt] of Object.entries(PHOTOS)) {
  if (only.length && !only.includes(name)) continue;
  const tmp = path.join(DIR, `.${name}`);
  await rm(tmp, { recursive: true, force: true });
  await mkdir(tmp, { recursive: true });
  const made = await generatePictures({ prompt, w: 1344, h: 1008, seeds: SEEDS, dir: tmp, say: l => console.log(name, l) });
  for (const m of made) await rename(m.file, path.join(DIR, `${name}-${m.seed}.png`));
  await rm(tmp, { recursive: true, force: true });
  console.log(name, 'done', made.length);
}
