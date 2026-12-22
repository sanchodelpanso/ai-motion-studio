// The Sim look's stills, one per scene (docs/ai-music-explained/plans/sim-stills.md), on board ai-music-explained-sim.
// Each still is a file sNN-<scene>.js here: one-off 3D code (build / update) that draws the whole frame in one print
// with the look's still kit (library/looks3d/sim-sheet/look.js). Its first line, "// about: …", is its brief.
//   node --import tsx scripts/ai-music/sim/stills/make.mjs draw [s01 s08 …]   draw (all when none named): renders/sim-stills/sNN.jpg
//   node --import tsx scripts/ai-music/sim/stills/make.mjs sheet              a contact sheet of every still drawn
//   node --import tsx scripts/ai-music/sim/stills/make.mjs place [s01 …]      show them as the scenes' stills (the Stills view)
// assets.json keeps each scene's asset, so drawing again replaces it instead of adding one.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { contentHash } from '../../../../src/storyboard/content-hash.ts';

const BOARD = 'ai-music-explained-sim', API = 'http://localhost:5845', HERE = 'scripts/ai-music/sim/stills';
const OUT = 'renders/sim-stills', ASSETS = path.join(HERE, 'assets.json');
const CAMERA = { orbit: [0, 0, 0, 0, 0, 2400, 24, 900] };
const [cmd = 'draw', ...only] = process.argv.slice(2);
const files = readdirSync(HERE).filter(f => /^s\d\d-[\w-]+\.js$/.test(f)).sort().filter(f => !only.length || only.includes(f.slice(0, 3)));
const assets = existsSync(ASSETS) ? JSON.parse(readFileSync(ASSETS, 'utf8')) : {};
const call = async (method, url, body) => {
  const r = await fetch(API + url, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${url}: ${r.status} ${t.slice(0, 600)}`);
  return JSON.parse(t);
};
mkdirSync(OUT, { recursive: true });

if (cmd === 'draw') {
  for (const f of files) {
    const n = f.slice(0, 3), scene = f.slice(4, -3), code = readFileSync(path.join(HERE, f), 'utf8');
    const about = /^\/\/ about: (.*)$/m.exec(code)?.[1] ?? scene, type = `still-${n}`;
    const t0 = Date.now();
    try {
      const r = await call('POST', `/api/storyboards/${BOARD}/motion/still`, {
        scene, title: `${n.toUpperCase()} ${scene} (Sim look still)`, about, camera: CAMERA,
        nodes: [{ id: 'still', type, at: { x: 0, y: 0, z: 0 } }],
        oneoffs: [{ type, about, code, size: [1600, 900] }],
        ...(assets[scene] && { replace: assets[scene] }),
      });
      assets[scene] = r.asset; writeFileSync(ASSETS, JSON.stringify(assets, null, 1));
      writeFileSync(path.join(OUT, `${n}.jpg`), Buffer.from(r.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
      console.log(`${n} ${scene}: ${r.asset} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    } catch (e) { console.log(`${n} ${scene}: FAILED ${e.message}`); }
  }
}

if (cmd === 'sheet') {
  const shots = readdirSync(OUT).filter(f => /^s\d\d\.jpg$/.test(f)).sort();
  for (let k = 0; k < shots.length; k += 6) {
    const part = shots.slice(k, k + 6), inputs = part.flatMap(f => ['-i', path.join(OUT, f)]);
    const lab = part.map((f, i) => `[${i}]scale=800:-2,drawbox=x=0:y=0:w=86:h=34:color=black@0.8:t=fill,drawtext=text='${f.slice(0, 3).toUpperCase()}':x=10:y=7:fontsize=22:fontcolor=white[v${i}]`).join(';');
    const pad = part.length % 2 ? `;color=c=0x222222:s=800x450[v${part.length}]` : '', m = part.length + (part.length % 2);
    const rows = Array.from({ length: m / 2 }, (_, j) => `[v${j * 2}][v${j * 2 + 1}]hstack[r${j}]`).join(';');
    const all = `${lab}${pad};${rows};${Array.from({ length: m / 2 }, (_, j) => `[r${j}]`).join('')}${m / 2 > 1 ? `vstack=${m / 2}` : 'null'}`;
    const out = path.join(OUT, `sheet-${k / 6 + 1}.jpg`);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', all, '-frames:v', '1', '-q:v', '3', out]);
    console.log(out);
  }
}

if (cmd === 'place') {
  const doc = await call('GET', `/api/storyboards/${BOARD}`), dir = path.join('renders', 'stills', BOARD);
  mkdirSync(dir, { recursive: true });
  for (const f of files) {
    const n = f.slice(0, 3), scene = f.slice(4, -3), s = doc.scenes.find(x => x.id === scene), a = doc.assets?.find(x => x.id === assets[scene]);
    if (!s || !a?.file?.src) { console.log(`${n} ${scene}: no scene or no drawn asset`); continue; }
    const about = /^\/\/ about: (.*)$/m.exec(readFileSync(path.join(HERE, f), 'utf8'))?.[1] ?? scene;
    const file = `${scene}-chat-0-${Date.now().toString(36)}.jpg`;
    copyFileSync(a.file.src, path.join(dir, file));
    await call('POST', `/api/storyboards/${BOARD}/stills/place`, { scene, stills: { frames: [{ t: 0, file, prompt: about }], hash: contentHash(s), at: Date.now(), model: 'chat', writer: 'chat' } });
    console.log(`${n} ${scene}: placed`);
  }
}
