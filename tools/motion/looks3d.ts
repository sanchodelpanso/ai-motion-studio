// 3D looks (docs/motion-graph-plan.md, MG-19): library/looks3d/<id>/, its name and notes (look.json), its code (look.js:
// the palette, materials, sun and sky, and the helpers its components build with), and example components (examples/,
// as a 2D look has its showcase) that show the component agent how its components are written.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { MotionDoc } from '../../src/mg/types.ts';
import { ROOT } from '../paths.ts';

export interface Look3D { id: string; name: string; notes: string; style: string; examples: { type: string; code: string }[] }
const dir = (id: string) => path.join(ROOT, 'library', 'looks3d', id);

export async function readLook3d(id: string): Promise<Look3D> {
  const meta = JSON.parse(await readFile(path.join(dir(id), 'look.json'), 'utf8').catch(() => { throw new Error(`No 3D look "${id}" in library/looks3d.`); })) as { name: string; notes: string };
  const ex = path.join(dir(id), 'examples');
  const examples = await Promise.all((await readdir(ex).catch(() => [] as string[])).filter(f => f.endsWith('.js')).map(async f => ({ type: f.slice(0, -3), code: await readFile(path.join(ex, f), 'utf8') })));
  return { id, name: meta.name, notes: meta.notes, style: await readFile(path.join(dir(id), 'look.js'), 'utf8'), examples };
}
/** Whether a motion graph is drawn in 3D: its look is a 3D look. */
export const is3d = (motion: Pick<MotionDoc, 'look'>) => typeof motion.look === 'object' && motion.look.dim === '3d';
