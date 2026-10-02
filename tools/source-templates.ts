// Starting points for a build from source: the five files every video and look showcase has (surface.py,
// form.py, motion.py, lib.py, world.py), made from the templates in tools/blender/templates and filled in from
// the look's spec, the colour language and the shots. The setup session then revises a source that already
// builds instead of writing it from nothing. Only missing files are written: a look's layers seeded into a
// storyboard, or what an earlier run wrote, are kept.
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { familyOf, type StoryboardDoc } from '../src/storyboard/types.ts';
import { ROOT } from './scene-store.ts';

const TEMPLATES = path.join(ROOT, 'tools', 'blender', 'templates');
export const LAYER_TEMPLATES = ['surface.py', 'form.py', 'motion.py', 'lib.py', 'world.py'] as const;
/** Metres between stations: far enough that one set never shows in another's frame. */
const STATION_GAP = 30;

const exists = (p: string) => stat(p).then(() => true, () => false);
const py = (s: string) => JSON.stringify(s);
const comment = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 100);

/** A meaning's name from a legend label or an ink's role: its first word ("Sage: the right answer" → "sage"). */
function slugs(labels: string[], taken: Set<string>): string[] {
  return labels.map((label, i) => {
    const base = (label.split(/[:,(—–-]/)[0].trim().toLowerCase().match(/[a-z0-9]+/)?.[0] ?? `meaning${i + 1}`);
    let name = base;
    for (let k = 2; taken.has(name); k++) name = `${base}${k}`;
    taken.add(name);
    return name;
  });
}

/** What fills the templates for this doc. */
function fills(doc: StoryboardDoc, showcase: boolean): Record<string, string> {
  const family = familyOf(doc), spec = doc.look?.spec;
  const paper = spec?.palette?.paper ?? '#F4EFE6';
  const inks = spec?.palette?.inks?.length ? spec.palette.inks : doc.legend.map(l => ({ color: l.color, role: l.label }));
  const inkNames = slugs(inks.map(i => i.role), new Set(['paper', 'card', 'ink']));
  const legend = doc.legend.filter(l => !l.ghost);
  const meaningNames = slugs(legend.map(l => l.label), new Set(['paper', 'card', 'ink']));
  const treat = (name: string, color: string) => ({
    print: `meaning(${py(name)}, ink_material(${py(`Look | ${name}`)}, ${py(color)}, fill=0.7, shade=0.22, paper=PAPER))`,
    toon: `meaning(${py(name)}, toon_material(${py(`Look | ${name}`)}, ${py(color)}))`,
    flat: `meaning(${py(name)}, flat_material(${py(`Look | ${name}`)}, ${py(color)}))`,
    realistic: `meaning(${py(name)}, hex=${py(color)})`,
  })[family];
  const stylised = family !== 'realistic';
  const form: [string, unknown, string][] = [
    ['bevel', stylised ? 0.02 : 0.05, 'rounding of box edges, metres'],
    ['segments', 3, 'bevel segments'],
    ['extrude', stylised ? 0 : 0.03, stylised ? 'type is flat in a stylised look' : 'depth of body type'],
    ['title_extrude', stylised ? 0 : 0.06, stylised ? 'flat headlines too' : 'depth of headline type'],
    ['text_bevel', 0, 'keep 0 when the look draws Freestyle lines'],
    ['font', '/System/Library/Fonts/Supplemental/Arial Black.ttf', 'headline face'],
    ['label_font', '/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf', 'label face'],
    ['mono_font', '/System/Library/Fonts/Menlo.ttc', 'code and numbers'],
  ];
  return {
    MEDIUM: comment(spec?.medium ?? doc.look?.notes ?? `${family} look`),
    PAPER: paper,
    INKS: inks.map((ink, i) => `    ${py(inkNames[i])}: ${py(ink.color)},  # ${comment(ink.role)}`).join('\n') || `    "ink": "#1E2430",`,
    INK: inkNames[0] ?? 'ink',
    MEANINGS: legend.length
      ? `# The colour language: one meaning per legend colour. Map each to the look's own inks when they differ.\n${legend.map((l, i) => `${treat(meaningNames[i], l.color)}  # ${comment(l.label)}`).join('\n')}`
      : '',
    FORM: form.map(([k, v, why]) => `    ${py(k)}: ${typeof v === 'string' ? py(v) : v},  # ${why}`).join('\n'),
    WORLD: showcase
      ? `Each application stands alone at its station, ${STATION_GAP} m apart: no floor or set carries between them.\nTEMPLATE: add what the stations share (a sheet, a plinth), and nothing that would show in another's frame.`
      : `One world, a station per idea. TEMPLATE: the stations stand in a row ${STATION_GAP} m apart; move them to make the\nworld, give shots that continue an idea one station, and add the floor and the props that recur.`,
    STATIONS: doc.scenes.map((s, i) => `    ${i + 1}: (${(i * STATION_GAP).toFixed(1)}, 0.0, 0.0),  # ${s.id}`).join('\n'),
  };
}

/** The template for a file, filled in. */
export async function sourceTemplate(file: typeof LAYER_TEMPLATES[number], doc: StoryboardDoc, o: { showcase?: boolean } = {}): Promise<string> {
  const name = file === 'surface.py' ? `surface.${familyOf(doc)}.py` : file;
  const text = await readFile(path.join(TEMPLATES, name), 'utf8');
  const values = fills(doc, !!o.showcase);
  return text.replace(/\{\{(\w+)\}\}/g, (_, k: string) => values[k] ?? '').replace(/\n{3,}/g, '\n\n');
}

/** Write the templates for the layer files `src` is missing. Returns the files written. */
export async function seedSource(src: string, doc: StoryboardDoc, o: { showcase?: boolean } = {}): Promise<string[]> {
  await mkdir(src, { recursive: true });
  const written: string[] = [];
  for (const f of LAYER_TEMPLATES) {
    const target = path.join(src, f);
    if (await exists(target)) continue;
    await writeFile(target, await sourceTemplate(f, doc, o));
    written.push(f);
  }
  return written;
}
