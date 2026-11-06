// What a 2D look run will do, worked out before it starts, and what of the look it holds while it goes.
import type { Look2DJob } from '../../src/storyboard/api.ts';
import type { SceneExample } from '../../src/storyboard/animatic.ts';
import { depictsLine, helperOf } from '../../src/storyboard/look-helpers.ts';
import { thingsIn } from '../../src/storyboard/direction.ts';
import { changedSinceDrawn } from '../../src/storyboard/staleness.ts';
import { noteImages, noteWork, openNotes, pad2, sceneLookOf, scenesPointedTo, type Entity, type Look2D, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { clashText, clashingRun, withCutsBefore, type Look2DClaim } from '../../src/storyboard/look-claims.ts';
import { readLibraryLook, versionOf } from '../look-library-store.ts';
import { copyGraphLook } from '../sg/produce.ts';
import { fail } from '../http.ts';
import type { Look2DJobInput } from '../look2d-job.ts';
import { newId, onBoard } from './runs.ts';

/** A quick try's examples from the look's showcase: at most this many, each at most this long (as the look library's). */
const QUICK_EXAMPLES = 2;
const QUICK_EXAMPLE_MAX = 9000;

/** A thing the style has no helper for: one the look did not make, and with no "// Depicts:" line (a style made elsewhere says so for its own). */
export const unmade = (doc: StoryboardDoc, look: Look2D, style: string, t: string) => !look.made?.includes(t) && !depictsLine(style, doc.entities?.find(e => e.id === t)?.name ?? t);

/**
 * What a run will do: its kind, the look it draws in (found, or new for a try), the scenes it draws and the notes it
 * fixes, and the phases it goes through. A request that cannot be done is refused here, before anything runs.
 */
export async function planRun(input: Look2DJobInput) {
  const { doc } = input;
  // A try carried on is still a try, though its look is on the storyboard by now.
  const kind: Look2DJob['kind'] = input.resume?.kind ?? (input.restyle ? 'restyle' : input.produce ? 'produce' : input.notes?.length ? 'fix' : input.connect ? 'connect' : input.look ? 'draw' : 'try');
  // Runs go side by side on other scenes or other looks: what this one holds is checked once its work is known.
  // One carried on reads the storyboard's one record of a run, so it goes alone.
  const others = onBoard(doc.id);
  if (input.resume && others.length) throw fail(409, 'A look is already being drawn for this storyboard. Wait for it or stop it.');
  // The scenes asked for, at least, in a look being drawn: told before the look is looked up (a try's is not saved yet).
  const wanted: Look2DClaim | undefined = input.look ? { look: input.look, whole: !!(input.produce || input.restyle), scenes: input.scenes } : undefined;
  const early = wanted && clashingRun(others, wanted);
  if (early) throw fail(409, clashText(doc, early, wanted!));
  // The same try twice at once is one too many: the same library version, on the same engine and model.
  const lib = input.source?.library, same = lib && others.find(j => j.kind === 'try' && j.library?.look === lib.look && j.library.version === lib.version && j.engine === input.engine && j.model === input.model);
  if (same) throw fail(409, `“${same.name}” is being tried with ${input.engine} ${input.model} already.`);
  let ids = doc.scenes.filter(s => input.scenes.includes(s.id)).map(s => s.id);
  if (!ids.length && kind !== 'produce' && kind !== 'fix' && kind !== 'restyle' && !input.resume) throw fail(400, 'Pick the scenes to draw.');

  // The look it draws in: one drawn already, or a new try in a library look or the storyboard's art direction.
  let look: Look2D, reference: string | undefined, toStills = false;
  /** A quick try's finished examples from the look's showcase, for a local model (as the look library gives them). */
  let quickExamples: SceneExample[] = [];
  if (input.look) {
    const found = doc.looks2d?.find(l => l.id === input.look);
    if (!found) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
    look = found;
    // Switched to drawing from the stills: its style and helpers are kept, its director's staging is no longer read.
    if (input.fromStills && !look.fromStills) {
      if (look.graph) throw fail(400, 'Drawing from the stills is canvas code only.');
      if (!Object.keys(doc.stills?.scenes ?? {}).length) throw fail(400, 'This storyboard has no stills to draw from yet.');
      look = { ...look, staging: 'keep', fromStills: true };
      toStills = true;
    }
    // A library look with no style yet (its setup did not finish) gets one written on the library's own style.
    if (look.library && !look.style && !look.graph) reference = await readLibraryLook(look.library.look).then(lib => versionOf(lib, look.library!.version).sketch?.style, () => undefined);
  } else if (input.source?.library) {
    const lib = await readLibraryLook(input.source.library.look), v = versionOf(lib, input.source.library.version);
    // Drawn as scene graphs: the board takes its own copy of the look's graph version, kept as it is now.
    const graph = input.graph ? await copyGraphLook(lib.id, v.id) : undefined;
    look = { id: newId(), name: lib.name, library: { look: lib.id, version: v.id }, notes: v.notes, refs: [...v.refs], ...(v.spec && { spec: v.spec }), ...(graph && { graph }), staging: input.staging ?? 'free', style: '', scenes: {}, at: Date.now(), engine: input.engine, model: input.model };
    reference = v.sketch?.style;
    // From the stills: the look's own style as it is, its scenes in the stills' layout, with no visual direction.
    if (input.fromStills) {
      if (graph) throw fail(400, 'Drawing from the stills is canvas code only: switch to Canvas.');
      if (!reference) throw fail(400, `“${lib.name}” ${v.id} is not drawn in 2D yet: drawing from the stills draws on its showcase style. Draw its showcase first.`);
      if (!Object.keys(doc.stills?.scenes ?? {}).length) throw fail(400, 'This storyboard has no stills to draw from yet.');
      look = { ...look, staging: 'keep', fromStills: true, style: reference };
    }
    // Quick: the look's showcase style as it is, and its scenes drawn on it as the library draws an example.
    if (input.quick && !graph) {
      if (!reference) throw fail(400, `“${lib.name}” ${v.id} is not drawn in 2D yet: a quick try draws on its showcase style. Draw its showcase first, or try it in full.`);
      look = { ...look, style: reference };
      quickExamples = Object.entries(v.sketch!.scenes).filter(([, code]) => code.length <= QUICK_EXAMPLE_MAX).sort(([, a], [, b]) => b.length - a.length).slice(0, QUICK_EXAMPLES)
        .map(([id, code]) => { const a = v.applications.find(x => x.id === id); return { title: a?.title ?? id, ...(a && { note: `${a.perspective} · ${a.domain}` }), code }; });
    }
  } else {
    const own = doc.look;
    if (!own?.notes.trim() && !own?.refs.length && !own?.spec) throw fail(400, 'Write an art direction or add look references first, or pick a look from the library.');
    look = { id: newId(), name: 'Art direction', notes: own.notes, refs: [...own.refs], ...(own.spec && { spec: own.spec }), staging: input.staging ?? 'free', style: '', scenes: {}, at: Date.now(), engine: input.engine, model: input.model };
  }
  // Drawing in a look whose style was never written (its setup was cut off) writes it first, as producing does.
  if ((kind === 'connect' || kind === 'fix' || kind === 'restyle') && !look.style && !look.graph) throw fail(409, 'This look has no style yet: draw a scene in it first.');
  if (kind === 'connect' && look.graph) throw fail(400, 'Connecting cuts is not there yet for a scene graph look: each scene opens on its own transition.');
  if (input.agent && look.graph) throw fail(400, 'Agents draw canvas code only: this look is drawn as scene graphs.');
  // A look of the video (the one it is produced in, or one a scene has of its own) draws only its own scenes, and a
  // cut from a scene in another look reads that scene as that look draws it.
  const inVideo = look.id === doc.look2d || Object.values(doc.sceneLooks ?? {}).includes(look.id);
  const owns = (id: string) => !inVideo || sceneLookOf(doc, id)?.id === look.id;
  /** The look the scene before scene `i` plays in, when that is another look than this one. */
  const otherBefore = (i: number) => { const p = i > 0 ? (inVideo ? sceneLookOf(doc, doc.scenes[i - 1].id) : look) : undefined; return p && p.id !== look.id ? p : undefined; };
  // Staged anew: its scenes are directed again before they are drawn. Carried on, the staging is written already.
  if (input.restage && kind !== 'draw') throw fail(400, 'Scenes are staged anew in a look drawn already, on their own.');
  if (input.restage && (look.staging === 'keep' || !look.direction)) throw fail(400, 'This look keeps the mock\'s layout: it has no staging to write again.');
  const restaging = !!input.restage && !input.resume;
  // Fixing notes touches only what they are about: per scene, the notes to revise it for, and the notes on its cut in.
  const fixing = kind === 'fix' ? openNotes(doc).filter(n => input.notes!.includes(n.id)).map(n => ({ note: n, ...noteWork(doc, n) })) : [];
  const reviseFor: Record<string, string[]> = {}, cutFor: Record<string, string[]> = {};
  const noteImages_: Record<string, string[]> = {};
  /** Per scene revised, the other scenes its notes point to ("as in SC 03", "the scene before"): their code goes with it. */
  const pointedFor: Record<string, string[]> = {};
  for (const { note, revise, cuts } of fixing) {
    for (const r of revise) {
      const at = doc.scenes.findIndex(s => s.id === r.scene);
      for (const i of scenesPointedTo(doc, at, note.text)) if (!(pointedFor[r.scene] ??= []).includes(doc.scenes[i].id)) pointedFor[r.scene].push(doc.scenes[i].id);
      const pics = noteImages(note);
      (reviseFor[r.scene] ??= []).push(`- Note ${note.n}, ${r.from.toFixed(1)}–${r.to.toFixed(1)} s into this scene: ${note.text}${pics.length ? ` (${pics.length > 1 ? `${pics.length} attached reference images` : 'attached reference image'} provided)` : ''}`);
      if (pics.length) (noteImages_[r.scene] ??= []).push(...pics);
    }
    for (const c of cuts) {
      const pics = noteImages(note);
      (cutFor[c] ??= []).push(`- Note ${note.n}: ${note.text}${pics.length ? ` (${pics.length > 1 ? `${pics.length} attached reference images` : 'attached reference image'} provided)` : ''}`);
      if (pics.length) (noteImages_[c] ??= []).push(...pics);
    }
  }
  if (kind === 'fix') {
    if (!fixing.length) throw fail(400, 'Those notes are addressed already, or gone.');
    ids = doc.scenes.filter(s => reviseFor[s.id] || cutFor[s.id]).map(s => s.id);
    const undrawn = doc.scenes.flatMap((s, i) => (reviseFor[s.id] && !look.scenes[s.id]) || (cutFor[s.id] && (!look.scenes[s.id] || !look.scenes[doc.scenes[i - 1]?.id])) ? [`SC ${pad2(i + 1)}`] : []);
    if (undrawn.length) throw fail(400, `Draw ${undrawn.join(', ')} in this look first (or the scene before a cut): a note fixes a drawing.`);
  }
  // Changing a thing in the look rewrites its helper in the style; the scenes asked for are brought onto it after.
  let restyle: { entity: Entity; helper: string } | undefined;
  if (kind === 'restyle') {
    const r = input.restyle!, entity = doc.entities?.find(e => e.id === r.thing);
    if (!entity) throw fail(400, 'That thing is not one of this video\'s.');
    if (look.graph) throw fail(400, 'Changing a thing in the look is not there yet for a scene graph look.');
    const helper = helperOf(look.style, entity);
    if (!helper) throw fail(400, `The look's style has no helper that draws ${entity.name}, so there is no one place to change it.`);
    if (r.from && !look.scenes[r.from]) throw fail(400, 'The scene to take it from is not drawn in this look.');
    ids = ids.filter(id => look.scenes[id]);
    restyle = { entity, helper };
  }
  // Producing draws every scene not drawn in the look yet, or changed since; then it connects the cuts.
  // Switched to the stills, every scene is drawn again from them.
  if (kind === 'produce') ids = doc.scenes.filter(s => owns(s.id) && (toStills || !look.scenes[s.id] || changedSinceDrawn(s, look.scenes[s.id].hash, look.scenes[s.id].code))).map(s => s.id);
  if (kind === 'connect') {
    // The first scene has no cut into it: asked with the others, it is left out.
    ids = ids.filter(id => doc.scenes.findIndex(s => s.id === id) > 0);
    if (!ids.length) throw fail(400, 'The first scene has no cut into it: name the scenes after a cut.');
    const missing = ids.filter(id => { const i = doc.scenes.findIndex(s => s.id === id); return i < 1 || !look.scenes[id] || !(otherBefore(i) ?? look).scenes[doc.scenes[i - 1].id]; });
    if (missing.length) throw fail(400, `To connect a scene, it and the scene before it must be drawn in this look first (${missing.join(', ')}).`);
  }

  const staging = look.staging ?? 'keep';
  // Quick: a new try of a library look, or a redraw in a look, drawn straight on its style from the plan, with no
  // visual direction and no helpers written first.
  const quick = (kind === 'try' || kind === 'draw') && !!input.quick && !look.graph && !!look.style;
  // What this run has to do, in order: the page shows it as steps. A try carried on keeps the style it wrote.
  // A new try of a library look in canvas code sets up in one call: its scenes' direction, with the helpers for their
  // things written on top of the look's own style.
  const setup = kind === 'try' && staging === 'free' && !look.graph && !look.direction && !look.style && !!reference;
  // Directed only where it draws: a try directs its scenes (and their things), a later run the scenes it adds.
  const undirected = restaging ? ids : staging === 'free' && kind !== 'connect' && kind !== 'restyle' && !setup && !quick ? ids.filter(id => !look.direction?.scenes[id]) : [];
  const needsDirection = undirected.length > 0;
  // Staged anew, only the scenes asked for are drawn now; the others wait with their new staging.
  if (restaging && input.restage!.draw) ids = ids.filter(id => input.restage!.draw!.includes(id));
  // A style written for some things only gets helpers for the rest when scenes that show them are drawn.
  const extendStyle = !quick && !look.graph && !!look.style && (kind === 'draw' || kind === 'produce') && thingsIn(doc, ids, look.direction).some(t => unmade(doc, look, look.style, t));
  const needsStyle = !setup && !quick && !look.graph && !(look.fromStills && look.style) && ((kind === 'try' && !(input.resume && look.style)) || ((kind === 'produce' || kind === 'draw') && !look.style) || extendStyle);
  const needsObjects = !!look.graph && (kind === 'try' || kind === 'produce') && !Object.keys(look.graph.objects).length && (needsDirection || !!look.direction);
  const plan: Look2DJob['phase'][] = [
    ...(setup ? ['setup' as const] : []), ...(needsDirection ? ['direction' as const] : []), ...(needsStyle || kind === 'restyle' ? ['style' as const] : []), ...(needsObjects ? ['objects' as const] : []),
    ...(kind !== 'connect' && !(kind === 'restyle' && !ids.length) ? ['scenes' as const] : []),
    // An agent draws the cut into each of its scenes with the scene: it has no cuts left to connect after.
    ...(!input.agent && (kind === 'connect' || (kind === 'draw' && input.thenConnect && !look.graph) || (kind === 'fix' && !look.graph && Object.keys(cutFor).length) || ((kind === 'produce' || restaging) && !look.graph && staging === 'free')) ? ['connect' as const] : []),
  ];
  // What it holds (src/storyboard/look-claims.ts): the scenes it draws, and the scene before each cut it connects; the
  // whole look when it writes the look's direction, style or objects, or produces the video.
  const claim: Look2DClaim = {
    look: look.id, whole: kind === 'produce' || kind === 'restyle' || plan.some(p => p !== 'scenes' && p !== 'connect'),
    scenes: plan.includes('connect') ? withCutsBefore(doc, ids, kind === 'fix' ? ids.filter(id => cutFor[id]) : ids) : [...ids],
  };
  return { kind, others, ids, look, reference, toStills, quickExamples, inVideo, owns, otherBefore, restaging, fixing, reviseFor, cutFor, noteImages: noteImages_, pointedFor, restyle, staging, quick, setup, undirected, needsDirection, needsStyle, plan, claim };
}
