// A 3D design system's catalogue (library/systems3d/<id>/catalogue): each page drawn on each theme's own video, in
// that video's look and light, with the system in the theme. Nothing is written into the boards: the board's graph is
// read, given the system in memory only (look.system), and a take that is not in it is drawn.
//
//   node --import tsx scripts/system-catalogue.ts [system=studio] [theme…] [--page ds-type] [--t 2]
//   → renders/system/<system>/<theme>/<page>.jpg (a page with named cameras: <page>-<camera>.jpg)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, RENDERS_DIR } from '../tools/paths.ts';
import { readStoryboard } from '../tools/storyboard-store.ts';
import { readMotion } from '../tools/motion/store.ts';
import { drawSequenceFrames } from '../tools/motion/frames.ts';
import { closeMgPage } from '../tools/motion/page.ts';
import type { ComponentDef, MotionDoc, Sequence } from '../src/mg/types.ts';

const args = process.argv.slice(2), flag = (k: string) => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const onlyPage = flag('--page'), at = Number(flag('--t') ?? 2), width = Number(flag('--width') ?? 1600);
const system = args[0] && !args[0].includes('.') && !['v3', 'memory'].includes(args[0]) ? args.shift()! : 'studio';
const dir = path.join(ROOT, 'library', 'systems3d', system, 'catalogue');
const cat = JSON.parse(await readFile(path.join(dir, 'catalogue.json'), 'utf8')) as { themes: Record<string, { board?: string; look?: string }>; pages: Record<string, { about: string; orbit: number[] | Record<string, number[]>; fonts?: string[]; overlay?: string }> };
const themes = args.length ? args : Object.keys(cat.themes);
// a page's cameras: one orbit, or named ones (each drawn as <page>-<name>.jpg)
const shotsOf = (o: number[] | Record<string, number[]>) => Array.isArray(o) ? [['', o] as const] : Object.entries(o).map(([k, v]) => [`-${k}`, v] as const);

for (const theme of themes) {
  const t = cat.themes[theme];
  if (!t?.board && !t?.look) throw new Error(`The catalogue has no theme ${theme}.`);
  // a system no board uses yet (the pencil system, 2026-12-11) is drawn on a board of its own, in memory only: one
  // scene, no voice, its 3D look
  const doc = t.board ? await readStoryboard(t.board) : { id: `__system-${system}`, title: `The ${system} system`, frame: [1600, 900], scenes: [{ id: 'page', start: 0, end: 4 }] } as unknown as Awaited<ReturnType<typeof readStoryboard>>;
  const saved = t.board ? await readMotion(t.board) : { look: { library: t.look!, dim: '3d' }, sequences: {}, components: {} } as unknown as MotionDoc;
  const board = t.board ?? doc.id;
  if (!saved) throw new Error(`${board} has no motion graph.`);
  const out = path.join(RENDERS_DIR, 'system', system, theme);
  await mkdir(out, { recursive: true });
  for (const [page, p] of Object.entries(cat.pages)) {
    if (onlyPage && page !== onlyPage) continue;
    const look = typeof saved.look === 'object' ? saved.look : null;
    if (!look || look.dim !== '3d') throw new Error(`${board}'s look is not a 3D look.`);
    // the board's graph with the system named in its look, in memory only
    const motion: MotionDoc = { ...saved, look: { ...look, system: { id: system, theme, ...(p.fonts && { fonts: p.fonts }) } as { id: string; theme: string } } };
    const code = await readFile(path.join(dir, `${page}.js`), 'utf8');
    const def: ComponentDef = { type: page, about: p.about, size: [400, 300], params: {}, channels: {} } as ComponentDef;
    for (const [suffix, orbit] of shotsOf(p.orbit)) {
      const seq: Sequence = {
        scene: doc.scenes[0].id, length: 4, dim: '3d', transition: { kind: 'cut', length: 0 }, clips: [],
        instances: [
          { id: 'camera', type: 'camera', about: 'The catalogue camera.', params: { orbit }, ch: {}, at: { x: 0, y: 0, z: 0 } },
          { id: 'page', type: page, about: p.about, params: { theme }, ch: {}, at: { x: 0, y: 0, z: 0 } },
        ],
        made: { by: 'hand', at: Date.now(), notes: `The ${system} system's catalogue page ${page}.` },
      } as unknown as Sequence;
      const t0 = Date.now();
      // (a page may draw chips and captions over the picture: its overlay, draw(c, s, d, x) in frame px)
      const overlay = p.overlay ? (await readFile(path.join(dir, p.overlay), 'utf8')).replace(/__THEME__/g, theme).replace(/__SHOT__/g, suffix.slice(1) || 'home') : undefined;
      const [f] = await drawSequenceFrames(doc, motion, seq, { [page]: def }, [at], { width, codes: [{ type: page, code }], ...(overlay && { overlay }) });
      const file = path.join(out, `${page}${suffix}.jpg`);
      if (f?.jpeg) await writeFile(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
      console.log(`${theme} ${page}${suffix}: ${f?.error ? 'ERROR ' + f.error : file} (${Date.now() - t0} ms)`);
    }
  }
}
await closeMgPage();
