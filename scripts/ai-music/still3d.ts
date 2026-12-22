// A look still for the AI-music video, drawn in a 3D design system on no board (as scripts/system-catalogue.ts draws
// its pages): one component file, one camera, one frame. Nothing is saved to a board.
//
//   node --import tsx scripts/ai-music/still3d.ts <file in scripts/ai-music/stills> [--system pencil] [--theme ai]
//     [--orbit x,y,z,yaw,pitch,dist,lens,ortho] [--width 1600]
//   → renders/art-direction/ai-music/<name>.jpg
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, RENDERS_DIR } from '../../tools/paths.ts';
import { drawSequenceFrames } from '../../tools/motion/frames.ts';
import { closeMgPage } from '../../tools/motion/page.ts';
import type { ComponentDef, MotionDoc, Sequence } from '../../src/mg/types.ts';

const args = process.argv.slice(2), flag = (k: string) => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const system = flag('--system') ?? 'pencil', theme = flag('--theme') ?? 'ai', width = Number(flag('--width') ?? 1600);
const orbit = (flag('--orbit') ?? '0,250,0,0,0,3000,20,900').split(',').map(Number);
const file = args[0]; if (!file) throw new Error('still3d.ts <file>');
const name = path.basename(file).replace(/\.js$/, '');
const code = await readFile(path.join(ROOT, 'scripts/ai-music/stills', path.basename(file)), 'utf8');
const doc = { id: '__ai-music-still', title: 'AI music still', frame: [1600, 900], scenes: [{ id: 'still', start: 0, end: 4 }] } as never;
const motion = { look: { library: system, dim: '3d', system: { id: system, theme } }, sequences: {}, components: {} } as unknown as MotionDoc;
const type = 'still';
const def = { type, about: name, size: [400, 300], params: {}, channels: {} } as unknown as ComponentDef;
const seq = {
  scene: 'still', length: 4, dim: '3d', transition: { kind: 'cut', length: 0 }, clips: [],
  instances: [
    { id: 'camera', type: 'camera', about: 'The still camera.', params: { orbit }, ch: {}, at: { x: 0, y: 0, z: 0 } },
    { id: 'still', type, about: name, params: {}, ch: {}, at: { x: 0, y: 0, z: 0 } },
  ],
  made: { by: 'hand', at: Date.now(), notes: `AI music look still ${name}.` },
} as unknown as Sequence;
const out = path.join(RENDERS_DIR, 'art-direction', 'ai-music');
await mkdir(out, { recursive: true });
const t0 = Date.now();
const [f] = await drawSequenceFrames(doc, motion, seq, { [type]: def }, [2], { width, codes: [{ type, code }] });
if (f?.jpeg) await writeFile(path.join(out, `${name}.jpg`), Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
console.log(`${name}: ${f?.error ? 'ERROR ' + f.error : path.join(out, `${name}.jpg`)} (${Date.now() - t0} ms)`);
if (f && (f as { warnings?: unknown }).warnings) console.log('warnings', JSON.stringify((f as { warnings?: unknown }).warnings));
await closeMgPage();
process.exit(0); // the studio server it started keeps node alive otherwise
