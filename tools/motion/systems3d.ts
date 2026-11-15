// 3D design systems (library/systems3d/<id>/, 2026-11-15): what every video made in one style shares, as a UI design
// system is for screens. Its tokens (tokens.json: colours and what each means, materials, form, lift, type, motion,
// camera, light), a theme for each video (themes/<name>.json: the tokens it changes), the code of the things every
// part builds (src/: materials, shapes, prints and type, circuit boards and chips, tags and readouts, the states every
// part shares) and its type as baked outlines (glyphs/<font>.json). A board names it in its look
// (look: { library, version, dim: '3d', system: { id, theme } }) and its code joins the look between the 3D look's own
// code and the board's turn (store.ts lookCodeOf), under one name, DS, so it never meets a look's own helpers.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from '../paths.ts';

export interface SystemRef { id: string; theme?: string; fonts?: string[] }
export interface System3D { id: string; name: string; version: number; notes: string; src: string[]; themes: string[] }
type Obj = Record<string, unknown>;

const dir = (id: string) => path.join(ROOT, 'library', 'systems3d', id);
const json = async <T>(file: string): Promise<T> => JSON.parse(await readFile(file, 'utf8')) as T;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
/** b over a: objects merged key by key, anything else replaced. */
export function deepMerge(a: Obj, b: Obj): Obj {
  const out: Obj = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = isObj(v) && isObj(out[k]) ? deepMerge(out[k] as Obj, v) : v;
  return out;
}

export async function readSystem3d(id: string): Promise<System3D> {
  return json<System3D>(path.join(dir(id), 'system.json')).catch(() => { throw new Error(`No 3D design system "${id}" in library/systems3d.`); });
}
export async function listSystems3d(): Promise<{ id: string; name: string; notes: string; themes: string[] }[]> {
  const ids = await readdir(path.join(ROOT, 'library', 'systems3d')).catch(() => [] as string[]);
  const all = await Promise.all(ids.map(id => readSystem3d(id).then(s => ({ id: s.id, name: s.name, notes: s.notes, themes: s.themes }), () => null)));
  return all.filter((s): s is NonNullable<typeof s> => !!s);
}
/** The system's tokens with a theme's over them (no theme: the system's own). */
export async function systemTokens(id: string, theme?: string): Promise<Obj> {
  const base = await json<Obj>(path.join(dir(id), 'tokens.json'));
  if (!theme) return base;
  const t = await json<{ tokens?: Obj }>(path.join(dir(id), 'themes', `${theme}.json`)).catch(() => { throw new Error(`The design system "${id}" has no theme "${theme}".`); });
  return deepMerge(base, t.tokens ?? {});
}

// the code is read again only when one of its files changed (a render asks for it every frame batch)
const cache = new Map<string, { stamp: string; code: string }>();
async function stampOf(id: string, files: string[]) {
  const s = await Promise.all(files.map(f => stat(path.join(dir(id), f)).then(x => `${f}:${x.mtimeMs}`, () => `${f}:-`)));
  return s.join('|');
}

/**
 * The system's code as it joins a look: `const DS = (function () { … })();` with the theme's tokens (T) and its fonts
 * (FONTS: the theme's type.font and any `fonts` asked for, as the type sheet does) inside, then its src files in order.
 */
export async function systemSource(ref: SystemRef): Promise<string> {
  const sys = await readSystem3d(ref.id), tokens = await systemTokens(ref.id, ref.theme);
  const font = String((tokens.type as Obj | undefined)?.font ?? ''), fonts = [...new Set([font, ...(ref.fonts ?? [])].filter(Boolean))];
  const files = ['system.json', 'tokens.json', ...(ref.theme ? [`themes/${ref.theme}.json`] : []), ...sys.src.map(f => `src/${f}`), ...fonts.map(f => `glyphs/${f}.json`)];
  const key = `${ref.id}|${ref.theme ?? ''}|${fonts.join(',')}`, stamp = await stampOf(ref.id, files), hit = cache.get(key);
  if (hit?.stamp === stamp) return hit.code;
  const glyphs = await Promise.all(fonts.map(async f => [f, await readFile(path.join(dir(ref.id), 'glyphs', `${f}.json`), 'utf8').catch(() => { throw new Error(`The design system "${ref.id}" has no font "${f}" baked (fonts/bake.py).`); })] as const));
  const src = await Promise.all(sys.src.map(async f => `// ── ${f} ──\n${await readFile(path.join(dir(ref.id), 'src', f), 'utf8')}`));
  const code = [
    `\n;// ── the design system: ${sys.name} v${sys.version}${ref.theme ? `, theme ${ref.theme}` : ''} (library/systems3d/${ref.id}) ──`,
    'const DS = (function () {',
    `const T = ${JSON.stringify(tokens)};`,
    `const FONTS = {${glyphs.map(([f, j]) => `${JSON.stringify(f)}: ${j}`).join(',\n')}};`,
    `const DS = { id: ${JSON.stringify(sys.id)}, version: ${sys.version}, theme: ${JSON.stringify(ref.theme ?? null)}, T };`,
    ...src,
    'return DS;',
    '})();\n',
  ].join('\n');
  cache.set(key, { stamp, code });
  return code;
}

/** A board's look names a system: its code for the look (none: ''). */
export async function systemOf(look: unknown): Promise<string> {
  const ref = isObj(look) && isObj(look.system) ? look.system as unknown as SystemRef : null;
  return ref?.id ? systemSource(ref) : '';
}
