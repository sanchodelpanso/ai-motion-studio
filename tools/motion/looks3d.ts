// 3D looks (docs/motion-graph-plan.md, MG-19): library/looks3d/<id>/, its name and notes (look.json), its code (look.js:
// the palette, materials, sun and sky, and the helpers its components build with), and example components (examples/,
// as a 2D look has its showcase) that show the component agent how its components are written; and, if it has its own,
// the 2D style its labels are drawn in over the picture (labels.js: P, LOOK, the kit's text, tags and flows drawn in it).
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { MotionDoc } from '../../src/mg/types.ts';
import { ANIMATIC_KIT } from '../../src/storyboard/animatic.ts';
import { readLibraryLook, versionOf } from '../look-library-store.ts';
import { ROOT } from '../paths.ts';

export interface Look3D { id: string; name: string; notes: string; style: string; labels?: string; examples: { type: string; code: string }[] }
const dir = (id: string) => path.join(ROOT, 'library', 'looks3d', id);

/**
 * A 3D look that draws with a 2D look's own canvas code (look.json "kit2d": {look, version, names}; the pencil look,
 * 2026-12-11): the motion kit and that version's style in a scope of their own, before the look's code, as KIT2D with
 * the names asked for (its palette, its helpers). The 2D look stays the one owner of that drawing; with "labels" true
 * its style is also the look's labels, the 2D style the kit's types draw in over the picture (labels.js after it).
 */
interface Kit2D { look: string; version: string; names: string[]; labels?: boolean }
async function kit2dStyle(k: Kit2D): Promise<string> {
  const style = versionOf(await readLibraryLook(k.look), k.version).sketch?.style;
  if (!style) throw new Error(`The library look ${k.look} ${k.version} has no style drawn, which the 3D look draws with.`);
  return style;
}
const kit2dSource = (k: Kit2D, style: string) => `const KIT2D = (function () {\n${ANIMATIC_KIT}\n${style}\n;return { ${k.names.join(', ')} };\n})();\n`;

export async function readLook3d(id: string): Promise<Look3D> {
  const meta = JSON.parse(await readFile(path.join(dir(id), 'look.json'), 'utf8').catch(() => { throw new Error(`No 3D look "${id}" in library/looks3d.`); })) as { name: string; notes: string; examples?: string[]; kit2d?: Kit2D };
  const ex = path.join(dir(id), 'examples');
  const examples = await Promise.all((await readdir(ex).catch(() => [] as string[])).filter(f => f.endsWith('.js')).map(async f => ({ type: f.slice(0, -3), code: await readFile(path.join(ex, f), 'utf8') })));
  const own = await readFile(path.join(dir(id), 'labels.js'), 'utf8').catch(() => undefined);
  const kit = meta.kit2d ? await kit2dStyle(meta.kit2d) : '';
  const labels = meta.kit2d?.labels ? `${kit}\n${own ?? ''}` : own;
  // the look's own order first (look.json "examples": the ones that show its form best), then the rest by name
  const rank = (t: string) => { const i = (meta.examples ?? []).indexOf(t); return i < 0 ? Infinity : i; };
  examples.sort((a, b) => rank(a.type) - rank(b.type) || a.type.localeCompare(b.type));
  const style = (meta.kit2d ? kit2dSource(meta.kit2d, kit) : '') + await readFile(path.join(dir(id), 'look.js'), 'utf8');
  return { id, name: meta.name, notes: meta.notes, style, ...(labels && { labels }), examples };
}

/**
 * The look's examples for writing `type`: one of the same kind first (its name, or a name sharing a word with it, as
 * "chip" for "language-chip"), then the look's own order. The component agent is shown the first two.
 */
export function examplesFor(look: Look3D, type: string): Look3D['examples'] {
  const words = new Set(type.split('-')), near = (t: string) => t === type ? 2 : t.split('-').some(w => words.has(w)) ? 1 : 0;
  return [...look.examples].sort((a, b) => near(b.type) - near(a.type));
}

/** The colours of a look's palette `const P = {…}`, in its order (the first eight), for a picker's swatches. */
const paletteOf = (code: string): string[] => {
  const m = /const P = \{([\s\S]*?)\};/.exec(code);
  return m ? [...new Set(m[1].match(/#[0-9a-fA-F]{6}\b/g) ?? [])].slice(0, 8) : [];
};

/** The 3D looks in the library, by id, with their names and notes (what a storyboard can be made in). */
export async function listLooks3d(): Promise<{ id: string; name: string; notes: string; palette: string[] }[]> {
  const ids = await readdir(path.join(ROOT, 'library', 'looks3d')).catch(() => [] as string[]);
  const all = await Promise.all(ids.map(id => readLook3d(id).then(l => ({ id: l.id, name: l.name, notes: l.notes, palette: paletteOf(l.style) }), () => null)));
  return all.filter((l): l is NonNullable<typeof l> => !!l).sort((a, b) => a.name.localeCompare(b.name));
}
/** Whether a motion graph is drawn in 3D: its look is a 3D look. */
export const is3d = (motion: Pick<MotionDoc, 'look'>) => typeof motion.look === 'object' && motion.look.dim === '3d';
