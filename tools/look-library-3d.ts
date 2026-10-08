// A look's showcase built in 3D: the version's applications as the shots of a small project built from source
// (library/looks/<look>/<version>/src → showcase.blend), guided by their 2D drawings in the look, then a still of
// every application and short loops of a few, rendered with no further tokens spent.
//
// A version made from one built in 3D starts from a copy of its source and file: a layer restyled (surface, form,
// motion), applications revised with their notes, or every application revised to the version's new drawing.
import { constants } from 'node:fs';
import { copyFile, cp, mkdir, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { TAKE_PRESETS } from '../src/storyboard/api.ts';
import { RESTYLE_LAYERS } from '../src/storyboard/prompt.ts';
import { BLENDER_FPS, familyEngine, pad2, sequenceFrames, sequenceShots, shotCues, type LookFamily, type RestyleLayer } from '../src/storyboard/types.ts';
import { showcaseDoc, type LibraryLook } from '../src/looks/library.ts';
import { runSourceSessions, type SessionOptions, type SourceStep } from './blender-shot-agent.ts';
import { encodePreview, renderBlend, renderSetup } from './blender-shot-render.ts';
import { cutSession, srcHasWorld, srcShots, type ShotSetup } from './blender-shot-store.ts';
import { BlenderSession } from './blender.ts';
import { showcaseFile, showcaseRenders, showcaseSource, versionOf } from './look-library-store.ts';
import { DATA_ROOT } from './scene-store.ts';
import type { ShotResult } from './shot-agent.ts';

/** Told to a session that takes over applications a session cut off part way had started. */
const CUT = 'A session building this was cut off before it finished (its run was stopped, or the process running it): its file is as far as it got. Read it, finish it, and check it through the camera.';
/** Applications one session builds: enough to share a session's reading, few enough to keep its context small. */
const PER_SESSION = 5;
/** Stills render at this width, with Cycles for a realistic look and EEVEE for a stylised one. */
const STILL_WIDTH = 1280;

/** What every brief of a showcase says first: it is not a video. */
export const SHOWCASE_ABOUT = `## This is a look's showcase, not a video
Its shots are ten unrelated applications of one art direction, each from another subject and seen another way, built to show what the look does to anything an explainer might need. They share the look (surface.py, form.py, motion.py and the parts in lib.py) and nothing else: give each its own station in world.py, far from the others, with no floor or set that carries between them, and a camera of its own. No narration is spoken over them: their beats and the words on screen are all there is. Each was drawn in the look in 2D first; those drawings are their animatic.`;

export interface ShowcaseOptions extends Omit<SessionOptions, 'doc' | 'direction' | 'notes' | 'fresh'> {
  look: LibraryLook;
  version: string;
  /** Applications to render as loops, by id. */
  loops: string[];
  /** A layer of the look to restyle, what to change, and notes on applications: a version made from a built one. */
  layer?: RestyleLayer;
  ask?: string;
  notes?: Record<string, string>;
  /** Only render the stills and loops again. */
  renderOnly?: boolean;
  /** Build it from nothing: not started from the 3D of the version it came from. */
  fresh?: boolean;
  /** Build only these applications, by id: one tried in 3D before the rest. */
  only?: string[];
  /** Told how far rendering has got. */
  onRendered?(what: { stills: Record<string, string>; loops: Record<string, string> }): void;
}

export interface ShowcaseResult extends ShotResult { stills: Record<string, string>; loops: Record<string, string>; unbuilt: string[] }

const exists = (p: string) => stat(p).then(() => true, () => false);
const rel = (p: string) => path.relative(DATA_ROOT, p).split(path.sep).join('/');

export async function runShowcaseBuild(o: ShowcaseOptions): Promise<ShowcaseResult> {
  const started = performance.now(), { look } = o, v = versionOf(look, o.version), doc = showcaseDoc(look, v);
  const src = showcaseSource(look.id, v.id), file = showcaseFile(look.id, v.id), family = v.spec?.family ?? 'realistic';
  if (!v.applications.length) throw new Error('Plan the applications first.');

  // A version made from one built in 3D starts from its source and file.
  const prev = v.from && !o.fresh ? look.versions.find(x => x.id === v.from) : undefined;
  if (!await exists(src) && prev?.blender && await exists(showcaseSource(look.id, prev.id))) {
    await mkdir(path.dirname(file), { recursive: true });
    await cp(showcaseSource(look.id, prev.id), src, { recursive: true });
    if (await exists(showcaseFile(look.id, prev.id))) await copyFile(showcaseFile(look.id, prev.id), file, constants.COPYFILE_FICLONE);
    o.onEvent?.({ type: 'text', text: `Starting from ${prev.id}'s 3D showcase.` });
  }
  await mkdir(path.dirname(file), { recursive: true });

  const shots = sequenceShots(doc);
  const setup: ShotSetup = {
    path: file, name: `${look.id}-${v.id}`, fps: BLENDER_FPS, frames: sequenceFrames(doc), width: 1920, height: 1080, src, family,
    shots: shots.map((s, i) => ({ ...s, cues: shotCues(doc.scenes[i], s.start) })),
  };

  let text = '', calls: ShowcaseResult['calls'] = [], cost: number | undefined;
  if (!o.renderOnly) {
    const plan = await planOf(o, src);
    if (plan.length) {
      const r = await runSourceSessions({ ...o, doc, direction: o.ask ?? '', notes: [], fresh: false }, { src, setup, about: SHOWCASE_ABOUT, inLook: !!v.sketch }, plan);
      ({ text, calls, cost } = r);
    }
  }

  // Only what was built is rendered: an application with no file has no camera, and would film the world at large.
  const built = await srcShots(src);
  const unbuilt = doc.scenes.flatMap((s, i) => built.has(i + 1) ? [] : [s.id]);
  if (unbuilt.length) o.onEvent?.({ type: 'text', text: `Not built, so not rendered: ${unbuilt.join(', ')}.` });
  const apps = doc.scenes.flatMap((s, i) => built.has(i + 1) ? [{ id: s.id, start: shots[i].start, frames: shots[i].frames, thumb: s.thumb }] : []);
  const rendered = apps.length ? await renderShowcase(o, setup, apps, family) : { stills: {}, loops: {} };
  return {
    unbuilt,
    name: setup.name, written: await exists(file), text, summary: text.trim() || `Rendered ${Object.keys(rendered.stills).length} stills and ${Object.keys(rendered.loops).length} loops.`, gaps: [],
    calls, seconds: (performance.now() - started) / 1000, cost, ...rendered,
  };

  /** The sessions this build needs: everything for a first build, or what was asked of a version made from one. */
  async function planOf(o: ShowcaseOptions, src: string): Promise<SourceStep[]> {
    const n = v.applications.length, batches = (indices: number[], direction?: string): SourceStep[] =>
      Array.from({ length: Math.ceil(indices.length / PER_SESSION) }, (_, k) => {
        const part = indices.slice(k * PER_SESSION, (k + 1) * PER_SESSION);
        return { kind: 'shot', indices: part, title: `Applications ${part.map(i => pad2(i + 1)).join(', ')} of ${n}`, ...(direction && { direction }) };
      });
    const all = v.applications.map((_, i) => i).filter(i => !o.only?.length || o.only.includes(v.applications[i].id));
    // A session cut off part way: its setup is done again, or its applications, half written, are finished.
    const cut = await cutSession(src), redo = new Set(cut?.kind === 'shot' ? cut.indices : []);
    if (!await srcHasWorld(src) || cut?.kind === 'setup') return [{ kind: 'setup', title: 'The look and the stations' }, ...batches(all)];
    const build = (indices: number[]) => [...batches(indices.filter(i => redo.has(i)), CUT), ...batches(indices.filter(i => !redo.has(i)))];
    const written = await srcShots(src), missing = all.filter(i => !written.has(i + 1) || redo.has(i));
    if (o.only?.length) return build(missing);
    const plan: SourceStep[] = [];
    if (o.layer) plan.push({ kind: 'restyle', layer: o.layer, title: `Restyle: ${RESTYLE_LAYERS[o.layer].label.toLowerCase()}`, ...(o.ask && { direction: o.ask }) });
    const noted = all.filter(i => o.notes?.[v.applications[i].id]?.trim());
    if (noted.length) {
      const direction = [o.ask && !o.layer ? o.ask : '', ...noted.map(i => `Application ${pad2(i + 1)} (${v.applications[i].title}): ${o.notes![v.applications[i].id].trim()}`)].filter(Boolean).join('\n');
      plan.push(...batches(noted, direction));
    }
    // Asked something with no layer and no notes: every application revised with it.
    if (!o.layer && !noted.length && o.ask?.trim()) plan.push(...batches(all, o.ask));
    // Nothing asked, on a version made from one built in 3D: it changed in words or in its 2D drawing.
    if (!plan.length && prev) {
      const words = prev.notes !== v.notes || prev.refs.join() !== v.refs.join();
      const drawn = !!v.sketch && v.sketch.at !== prev.sketch?.at;
      if (words) plan.push({ kind: 'restyle', layer: 'surface', title: 'Restyle: the art direction changed', direction: 'The art direction changed since this showcase was built: bring the look to the words and pictures as they are now.' });
      if (words || drawn) plan.push(...batches(all, `The ${words ? 'art direction' : "look's 2D drawings"} changed${v.ask ? ` (asked: ${v.ask})` : ''}: revise each application to follow ${drawn ? 'its new drawing' : 'the look as it is now'}.`));
    }
    const left = missing.filter(i => !plan.some(s => s.indices?.includes(i)));
    if (left.length) plan.push(...build(left));
    return plan;
  }
}

/** A still of every application at its card moment, and loops of the ones asked for. */
async function renderShowcase(o: ShowcaseOptions, setup: ShotSetup, apps: { id: string; start: number; frames: number; thumb: number }[], family: LookFamily) {
  const out = showcaseRenders(o.look.id, o.version), stills: Record<string, string> = {}, loops: Record<string, string> = {};
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const engine = family === 'realistic' ? 'CYCLES' : 'EEVEE';
  o.onEvent?.({ type: 'text', text: `Rendering ${apps.length} stills with ${engine === 'CYCLES' ? 'Cycles' : 'EEVEE'}.` });

  const session = new BlenderSession();
  try {
    const open = await session.request('shot_open', { ...setup, fresh: false });
    if (!open.ok) throw new Error(`The showcase could not be opened: ${open.error}`);
    const dir = await mkdtempIn(out);
    for (let k = 0; k < apps.length; k += 6) {
      if (o.signal?.aborted) throw new Error('Stopped.');
      const part = apps.slice(k, k + 6), frames = part.map(a => a.start + Math.min(a.frames - 1, Math.round(a.thumb * a.frames)));
      const r = await session.request('view', { frames, width: STILL_WIDTH, dir, format: 'png', ...(engine === 'CYCLES' && { engine: 'CYCLES' }) }, 900_000);
      if (!r.ok) throw new Error(`The stills did not render: ${r.error}`);
      for (const img of (r.images ?? []) as { frame: number; data: string }[]) {
        const app = part[frames.indexOf(img.frame)];
        if (!app) continue;
        const target = path.join(out, `${app.id}.png`);
        await writeFile(target, Buffer.from(img.data, 'base64'));
        stills[app.id] = rel(target);
      }
      o.onRendered?.({ stills: { ...stills }, loops: { ...loops } });
    }
    await rm(dir, { recursive: true, force: true });
  } finally {
    session.close();
  }
  o.onEvent?.({ type: 'text', text: `Rendered ${Object.keys(stills).length} stills.` });

  const base = TAKE_PRESETS.draft, preset = { ...base, engine: familyEngine(family, base.engine) };
  for (const id of o.loops) {
    const app = apps.find(a => a.id === id);
    if (!app) continue;
    if (o.signal?.aborted) throw new Error('Stopped.');
    o.onEvent?.({ type: 'text', text: `Rendering the loop of ${id} (${app.frames} frames).` });
    const frames = path.join(out, 'loops', id);
    await mkdir(frames, { recursive: true });
    await renderBlend(setup.path, renderSetup(preset, app.frames, frames, app.start), { signal: o.signal });
    // Blender numbers frames by their place on the timeline: the encoder wants them from 0001.
    const names = (await readdir(frames)).filter(f => /^\d{4}\.jpg$/.test(f)).sort();
    for (const [k, f] of names.entries()) await rename(path.join(frames, f), path.join(frames, `x${String(k + 1).padStart(4, '0')}.jpg`));
    for (const [k] of names.entries()) await rename(path.join(frames, `x${String(k + 1).padStart(4, '0')}.jpg`), path.join(frames, `${String(k + 1).padStart(4, '0')}.jpg`));
    if (!names.length) throw new Error(`The loop of ${id} did not render.`);
    await encodePreview(frames, 'jpg');
    const target = path.join(out, 'loops', `${id}.mp4`);
    await rename(path.join(frames, 'preview.mp4'), target);
    await rm(frames, { recursive: true, force: true });
    loops[id] = rel(target);
    o.onRendered?.({ stills: { ...stills }, loops: { ...loops } });
  }
  return { stills, loops };
}

async function mkdtempIn(dir: string) {
  const d = path.join(dir, `.stills-${process.pid}-${Date.now().toString(36)}`);
  await mkdir(d, { recursive: true });
  return d;
}

