// One HTML file that plays a bean shot anywhere (no studio server): three.js,
// the rig, the player, the shot file and its generated motion, all inlined.
//
//   node scripts/bean/build-player.mjs array [take]  → renders/bean/player/array.html
// (the shot from library/characters/bean/shots/, its take — the one it plays,
// unless named — from renders/characters/bean/<shot>/)
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const name = process.argv[2] ?? 'array';

const shot = JSON.parse(readFileSync(join(root, 'library/characters/bean/shots', `${name}.json`), 'utf8'));
const take = process.argv[3] ?? shot.take;
if (!take) throw new Error(`shot ${name} has no take yet`);
const clip = JSON.parse(readFileSync(join(root, 'renders/characters/bean', name, `${take}.json`), 'utf8'));

// keep only the joints the rig reads, to a millimetre
const KEEP = ['Hips', 'Neck1', ...['Left', 'Right'].flatMap(s => ['Leg', 'Shin', 'Foot', 'ToeBase', 'Arm', 'ForeArm', 'Hand'].map(j => s + j))];
const at = KEEP.map(j => {
  const i = clip.joints.indexOf(j);
  if (i < 0) throw new Error(`take ${take} has no joint ${j}`);
  return i;
});
const r3 = v => Math.round(v * 1000) / 1000;
const slim = {
  ...clip,
  joints: KEEP,
  frames: clip.frames.map(f => at.map(i => f[i].map(r3))),
  footContacts: undefined,
};

const out = await build({
  entryPoints: [join(here, 'player.js')],
  bundle: true,
  format: 'esm',
  minify: true,
  write: false,
  target: 'es2022',
  legalComments: 'none',
});
const js = out.outputFiles[0].text;

const data = { shot: name, shots: { [name]: { ...shot, take } }, clips: { [name]: slim } };
// nothing inlined may close its <script> early
const safe = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
let html = readFileSync(join(here, 'player.html'), 'utf8');
html = html
  .replace('<!--bean-data-->', `<script>window.BEAN_DATA = ${safe(JSON.stringify(data))};</script>`)
  .replace('<script type="module" src="/scripts/bean/player.js"></script>', () => `<script type="module">${safe(js)}</script>`)
  .replace('<title>Bean — shot player</title>', `<title>Bean — ${name}</title>`);
if (html.includes('src="/scripts/')) throw new Error('player script was not inlined');

const file = join(root, 'renders/bean/player', `${name}.html`);
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, html);
console.log(`${file}  ${(html.length / 1024).toFixed(0)} KB`);
