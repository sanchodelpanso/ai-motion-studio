#!/usr/bin/env node
// Build a sculta model the way blender_model.py builds a Blender one: same outputs, same names.
//
//   node scripts/model-trip/sculta_model.mjs sculta/models/<name> [--views iso,quad] [--size 900] [--blender]
//
// Reads sculta/models/<name>/<name>.sculta, evaluates it strictly with every named part (--scene), and writes
//   scenes/models/<name>-<stamp>.glb (+ .json sidecar)   the GLB a look loads with MODELS.load
//   sculta/models/<name>/latest.json                     {"glb": "/scenes/models/<name>-<stamp>.glb", "sculta": ...}
//   sculta/models/<name>/preview-<view>.png              sculta's own studio renders (default iso + quad)
// --blender also renders the GLB in the Cream Studio through preview.py (three + top views) into the model folder.
// Older exports of the same model are removed; the one before stays.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dirArg = args.find((a, i) => !a.startsWith('--') && !['--views', '--size'].includes(args[i - 1]));
if (!dirArg) { console.error('usage: sculta_model.mjs sculta/models/<name> [--views iso,quad] [--size 900] [--blender]'); process.exit(2); }
const DIR = path.resolve(ROOT, dirArg);
const NAME = path.basename(DIR);
const SRC = path.join(DIR, `${NAME}.sculta`);
if (!fs.existsSync(SRC)) { console.error(`no ${path.relative(ROOT, SRC)}`); process.exit(2); }
const SCULTA = process.env.SCULTA || 'sculta';

const outDir = path.join(ROOT, 'scenes/models');
const stamp = Date.now().toString(16).slice(-8);
const latest = path.join(DIR, 'latest.json');
const previous = fs.existsSync(latest) ? JSON.parse(fs.readFileSync(latest, 'utf8')).glb : null;
const glb = path.join(outDir, `${NAME}-${stamp}.glb`);

// Strict build + export + lint in one call; a failed invariant exits 3 and writes nothing.
try {
  process.stdout.write(execFileSync(SCULTA, ['eval', '--strict', '--critique', '--scene', '--out', glb, SRC], { encoding: 'utf8' }));
} catch (e) { process.stdout.write(e.stdout || ''); process.stderr.write(e.stderr || ''); process.exit(e.status || 1); }

const size = opt('--size', '900');
for (const view of opt('--views', 'iso,quad').split(',')) {
  execFileSync(SCULTA, ['render', '--scene', '--view', view, '--size', size, '-o', path.join(DIR, `preview-${view}.png`), SRC], { stdio: 'ignore' });
}

const rel = path.relative(ROOT, SRC);
fs.writeFileSync(path.join(outDir, `${NAME}-${stamp}.json`), JSON.stringify({ label: `${NAME.replace(/-/g, ' ')} (sculta)`, made: 'sculta', sculta: rel, at: Date.now() }));
fs.writeFileSync(latest, JSON.stringify({ glb: `/scenes/models/${NAME}-${stamp}.glb`, sculta: rel }));
console.log(`exported /scenes/models/${NAME}-${stamp}.glb (${(fs.statSync(glb).size / 1e3).toFixed(0)} KB)`);

const keep = new Set([`${NAME}-${stamp}`, previous ? path.basename(previous, '.glb') : '']);
for (const f of fs.readdirSync(outDir)) {
  const ext = path.extname(f), stem = path.basename(f, ext);
  if (stem.startsWith(`${NAME}-`) && stem.length === NAME.length + 9 && (ext === '.glb' || ext === '.json') && !keep.has(stem)) fs.rmSync(path.join(outDir, f));
}

if (args.includes('--blender')) {
  execFileSync('/Applications/Blender.app/Contents/MacOS/Blender', ['-b', '--factory-startup', '--python', path.join(ROOT, 'scripts/model-trip/preview.py'), '--', glb, DIR, '--views', 'three,top'], { stdio: 'ignore' });
  console.log(`blender previews in ${path.relative(ROOT, DIR)}/${NAME}-${stamp}-{three,top}.png`);
}
