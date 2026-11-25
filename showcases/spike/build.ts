// The spike's build: no server and no studio, dist/ is the whole thing. The player is the app's (src/lesson).
//   node --import tsx showcases/spike/build.ts
// Each lesson's stage (its 3D look and the parts its take uses) is put together by the studio's own source builder
// (src/mg/source3d.ts) and written as a module, so a page never compiles code from a string; the lesson is written with
// its take beside it; the player is bundled; the pages and assets are copied. The checks the studio would make of a
// take are made here (validate, timing), and one more: a channel the learner owns is never driven by the take too.
import { build } from 'esbuild';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { look3dSource } from '../../src/mg/source3d.ts';
import { channelOf, validate } from '../../src/mg/validate.ts';
import { solveTiming } from '../../src/mg/time.ts';
import { KIT_DEFS } from '../../src/mg/kit.ts';
import type { ComponentDef, Sequence } from '../../src/mg/types.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url)), DIST = path.join(HERE, 'dist');
const read = (p: string) => readFile(path.join(HERE, p), 'utf8');
const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
const sized = (name: string, text: string | Uint8Array) => `${name.padEnd(28)} ${kb(text.length).padStart(10)} raw  ${kb(gzipSync(text).length).padStart(9)} gzip`;

await rm(DIST, { recursive: true, force: true });
await mkdir(path.join(DIST, 'stages'), { recursive: true });
await mkdir(path.join(DIST, 'lessons'), { recursive: true });
const report: string[] = [];

for (const file of (await readdir(path.join(HERE, 'lessons'))).filter(f => f.endsWith('.json')).sort()) {
  const lesson = JSON.parse(await read(`lessons/${file}`));
  const scene = JSON.parse(await read(lesson.stage.scene)) as { seq: Sequence; defs: Record<string, ComponentDef> };
  const defs = { ...KIT_DEFS, ...scene.defs };
  const errors = validate(scene.seq, defs).filter(p => p.level === 'error');
  if (errors.length) throw new Error(`${file}: ${errors.map(e => `${e.where}: ${e.message}`).join('; ')}`);
  solveTiming(scene.seq);
  for (const [name, knob] of Object.entries(lesson.knobs as Record<string, { drives: string[] }>)) {
    for (const d of knob.drives) {
      const [node, ch] = d.split('.'), inst = scene.seq.instances.find(n => n.id === node);
      if (!inst) throw new Error(`${file}: knob "${name}" drives ${d}, but the take has no node "${node}".`);
      if (!defs[inst.type]?.channels[ch]) throw new Error(`${file}: knob "${name}" drives ${d}, but a ${inst.type} has no channel "${ch}".`);
      const clash = scene.seq.clips.find(c => c.target === node && channelOf(c) === ch);
      if (clash) throw new Error(`${file}: knob "${name}" drives ${d}, and so does the take's clip "${clash.id}". A channel belongs to the learner or to the take, not both.`);
    }
  }
  const types = [...new Set(scene.seq.instances.map(n => n.type))].filter(t => !(t in KIT_DEFS));
  const codes = await Promise.all(types.map(async t => ({ type: t, code: await read(`parts/${t}.js`) })));
  const source = look3dSource(await read(lesson.stage.look), codes);
  const stage = `// ${lesson.id}: the look ${lesson.stage.look} and the parts ${types.join(', ')}, as one module (showcases/spike/build.ts)\nexport default function (THREE, LINES, MODELS, ADD) {\n${source}\n}\n`;
  await writeFile(path.join(DIST, 'stages', `${lesson.id}.js`), stage);
  const { stage: s, ...rest } = lesson;
  await writeFile(path.join(DIST, 'lessons', `${lesson.id}.json`), JSON.stringify({ ...rest, root: '../', stage: { module: `../stages/${lesson.id}.js`, frame: s.frame, scene } }));
  // how much of the stage is the 2D kit's overlay code, which a lesson with no 2D labels never runs (check A3)
  const overlay = source.indexOf('const __overlay'), style = source.indexOf(await read(lesson.stage.look));
  report.push(sized(`stages/${lesson.id}.js`, stage) + (overlay >= 0 && style > overlay ? `   (${kb(style - overlay)} of it the 2D kit's overlay)` : ''));
}

const result = await build({
  entryPoints: [path.join(HERE, '../../src/lesson/main.ts')], bundle: true, format: 'esm', target: 'es2022', minify: true,
  outfile: path.join(DIST, 'player.js'), metafile: true, legalComments: 'none', logLevel: 'warning',
  logOverride: { 'unsupported-dynamic-import': 'silent' },
});
await cp(path.join(HERE, 'assets'), path.join(DIST, 'assets'), { recursive: true });
// the player's own type travels beside it (src/lesson/main.ts declares it relative to itself)
await cp(path.join(HERE, '../../src/lesson/assets'), path.join(DIST, 'assets'), { recursive: true });
for (const f of await readdir(path.join(HERE, 'host'))) await cp(path.join(HERE, 'host', f), path.join(DIST, f));

const player = await readFile(path.join(DIST, 'player.js'));
report.unshift(sized('player.js', player));
const groups: Record<string, number> = {};
for (const [input, { bytesInOutput }] of Object.entries(Object.values(result.metafile!.outputs)[0].inputs)) {
  const g = input.includes('node_modules/three') ? 'three.js' : input.includes('src/storyboard') ? 'src/storyboard (the studio\'s kit and prompt strings)' : input.includes('src/mg') ? 'src/mg (evaluate, render3d, timing)' : input.includes('src/lesson') ? 'the player (src/lesson)' : input.split('/').slice(0, 2).join('/');
  groups[g] = (groups[g] ?? 0) + bytesInOutput;
}
const modules = Object.keys(Object.values(result.metafile!.outputs)[0].inputs).filter(i => !i.includes('node_modules'));
await writeFile(path.join(DIST, 'build-report.json'), JSON.stringify({ groups, modules }, null, 1));
console.log(report.join('\n'));
console.log('player.js by origin (minified, before gzip):');
for (const [g, n] of Object.entries(groups).sort((a, b) => b[1] - a[1])) console.log(`  ${kb(n).padStart(9)}  ${g}`);
const app = modules.filter(m => /src\/(?!mg\/|lesson\/|storyboard\/(animatic|kit-figures|generate|sync|types|assets|canvas-objects|look-helpers)\.ts)/.test(m) || /tools\/|react/.test(m));
console.log(app.length ? `studio modules outside the runtime in the bundle: ${app.join(', ')}` : 'no app code in the bundle: no React, nothing from tools/, no voice or agent code beyond the type helpers listed in build-report.json');
console.log(`dist: ${DIST}`);
