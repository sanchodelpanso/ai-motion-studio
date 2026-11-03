// Changes to a storyboard's 2D looks outside a run: the look the video (or a scene) is produced in, looks combined by
// role, a look deleted, and earlier styles, drawings, cleared scenes and the chat's sketches put in place.
import { transitionOf } from '../../src/storyboard/animatic.ts';
import { keepObjects } from '../../src/storyboard/canvas-objects.ts';
import { contentHash, contentParts } from '../../src/storyboard/content-hash.ts';
import { compositionErrors, composeLook, type Composition } from '../../src/storyboard/look-compose.ts';
import { beatsOf, durationOf, earlierDrawings, sceneLookOf, type Look2D, type Look2DScene, type Look2DShared, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { copiedCode, ownCode, scenesOn, SHARE_AT, SHARED_ID, sharedAt, sharedCopies, sharedIn, sharedLine, syncShared } from '../../src/storyboard/shared-code.ts';
import { codeKey } from '../../src/storyboard/voice-timing.ts';
import { drawnStamp } from '../../src/storyboard/staleness.ts';
import { checkAnimaticCode, probeTimes } from '../animatic-check.ts';
import { readStoryboard, updateStoryboard } from '../storyboard-store.ts';
import { webglBusy } from '../webgl-job.ts';
import { deleteRenders } from '../webgl-store.ts';
import { fail } from '../http.ts';
import { checkSceneCode } from './check.ts';
import { dropRecord, newId, onBoard, recordOf, sceneFree } from './runs.ts';

/** Produce the video in this look from now on, or (null) in none. */
export async function useLook2D(board: string, id: string | null): Promise<StoryboardDoc> {
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    if (id && !doc.looks2d?.some(l => l.id === id)) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
    const { look2d: _, sceneLooks, ...rest } = doc;
    // A scene whose own look becomes the video's has no look of its own any more.
    const kept = Object.fromEntries(Object.entries(sceneLooks ?? {}).filter(([, l]) => l !== id));
    return id ? { ...rest, look2d: id, ...(Object.keys(kept).length && { sceneLooks: kept }) } : rest;
  })).doc;
}

/**
 * Combine the board's 2D looks by role into a new one (src/storyboard/look-compose.ts): no model call. Its style is
 * checked in the sandbox, and so is each scene carried over from the things look: one that does not run on the
 * composition is left to draw, with why.
 */
export async function composeLook2D(board: string, roles: Partial<Composition>): Promise<{ doc: StoryboardDoc; look: string; carried: number; failed: { scene: string; error: string }[] }> {
  const before = await readStoryboard(board), looks = before.looks2d ?? [];
  const errors = compositionErrors(looks, roles);
  if (errors.length) throw fail(400, errors.join(' '));
  const made = composeLook(looks, roles as Composition);
  const own = checkAnimaticCode(made.style, null, 'cut', 6, [0, 1.7, 5]);
  if (own.errors.length) throw fail(422, `These looks do not run together: ${own.errors[0]}`);
  const failed: { scene: string; error: string }[] = [];
  for (const [id, s] of Object.entries(made.scenes)) {
    const scene = before.scenes.find(x => x.id === id);
    if (!scene) { delete made.scenes[id]; continue; }
    const d = durationOf(scene), shot = made.staging === 'free' ? made.direction?.scenes[id] : undefined;
    const checked = checkAnimaticCode(made.style, s.code, transitionOf(scene, shot), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
    if (checked.errors.length) { delete made.scenes[id]; failed.push({ scene: id, error: checked.errors[0] }); }
  }
  const look: Look2D = { id: newId(), ...made, ...(failed.length && { failed }) };
  const { doc } = await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    // A look in the composition deleted or redrawn while it was checked: the creator combines again.
    if (compositionErrors(d.looks2d ?? [], roles).length) throw fail(409, 'A look in the combination changed meanwhile. Combine again.');
    return { ...d, looks2d: [look, ...(d.looks2d ?? [])] };
  });
  return { doc, look: look.id, carried: Object.keys(look.scenes).length, failed };
}

/** Draw, play and export a scene in another of the board's canvas looks; null (or the video's look) puts it back. */
export async function setSceneLook(board: string, scene: string, id: string | null): Promise<StoryboardDoc> {
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    if (!doc.scenes.some(s => s.id === scene)) throw fail(404, 'That scene is gone from this storyboard. Reload the page.');
    if (id && id !== doc.look2d) {
      const l = doc.looks2d?.find(x => x.id === id);
      if (!l) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
      if (l.graph || !l.style.trim()) throw fail(400, 'A scene can have a look of its own only in a look drawn as canvas code, with a style.');
    }
    const { [scene]: _, ...rest } = doc.sceneLooks ?? {}, next = id && id !== doc.look2d ? { ...rest, [scene]: id } : rest;
    const { sceneLooks: __, ...without } = doc;
    return Object.keys(next).length ? { ...without, sceneLooks: next } : without;
  })).doc;
}

/** The creator deleting a 2D look: its drawings and its WebGL rerenders. */
export async function deleteLook2D(board: string, id: string): Promise<StoryboardDoc> {
  if (onBoard(board).some(j => j.look === id)) throw fail(409, 'That look is being drawn. Stop it first.');
  if (webglBusy({ kind: 'board', board, look: id })) throw fail(409, 'A WebGL rerender is running on that look. Stop it first.');
  if (recordOf(board)?.look === id) await dropRecord(board);
  const { doc } = await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const { look2d, looks2d: _, sceneLooks, ...rest } = doc, left = (doc.looks2d ?? []).filter(l => l.id !== id);
    // Scenes that had it as their own look go back to the video's.
    const kept = Object.fromEntries(Object.entries(sceneLooks ?? {}).filter(([, l]) => l !== id));
    return { ...rest, ...(left.length && { looks2d: left }), ...(look2d && look2d !== id && { look2d }), ...(Object.keys(kept).length && { sceneLooks: kept }) };
  });
  await deleteRenders({ kind: 'board', board, look: id });
  return doc;
}

/** Put back one of a look's earlier styles; the style it replaces is kept with them, to put back in turn. */
export async function restoreLook2DStyle(board: string, id: string, index = 0): Promise<StoryboardDoc> {
  if (onBoard(board).some(j => j.look === id)) throw fail(409, 'That look is being drawn. Stop it first.');
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (doc.looks2d ?? []).map(l => {
      if (l.id !== id) return l;
      const earlier = l.earlierStyles ?? [], back = earlier[index];
      if (!back) throw fail(404, 'There is no such earlier style to put back.');
      return { ...l, style: keepObjects(l, back.style), earlierStyles: [{ style: l.style, at: Date.now(), thing: back.thing, change: `Put back: the style from before “${back.change.slice(0, 120)}”.` }, ...earlier.filter((_, k) => k !== index)].slice(0, 8) };
    });
    return { ...doc, looks2d };
  })).doc;
}

/**
 * Clear scenes from a look, to draw them from scratch: each drawing (with every one before it) is set aside, and the
 * scene counts as left to draw. Nothing is lost: drawn again, it is kept with the earlier drawings; until then, put back.
 */
export async function clearLook2DScenes(board: string, id: string, scenes: string[]): Promise<StoryboardDoc> {
  await sceneFree(board, id, scenes);
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (doc.looks2d ?? []).map(l => {
      if (l.id !== id) return l;
      if (l.graph) throw fail(409, 'A scene graph look is redrawn scene by scene, not cleared.');
      const gone = scenes.filter(s => l.scenes[s]);
      if (!gone.length) throw fail(400, 'None of those scenes is drawn in this look.');
      const cleared = { ...(l.cleared ?? {}) }, kept = { ...l.scenes };
      for (const s of gone) {
        const now = kept[s], before = cleared[s];
        // Cleared twice without a drawing between: the one cleared before joins this one's earlier drawings.
        cleared[s] = before ? { ...now, earlier: [...earlierDrawings(now), { code: before.code, at: before.at, hash: before.hash, ...(before.run && { run: before.run }) }, ...earlierDrawings(before)] } : now;
        delete kept[s];
      }
      return { ...l, scenes: kept, cleared };
    });
    return { ...doc, looks2d };
  })).doc;
}

/**
 * Draw a look's scenes from the board's stills from now on (Look2D.fromStills), or from its director's staging again.
 * Only what the next drawings are sent changes: the scenes drawn now stay until they are drawn again.
 */
export async function setLook2DFromStills(board: string, id: string, on: boolean): Promise<StoryboardDoc> {
  if (onBoard(board).some(j => j.look === id)) throw fail(409, 'That look is being drawn. Stop it first.');
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    if (on && !Object.keys(doc.stills?.scenes ?? {}).length) throw fail(400, 'This storyboard has no stills to draw from yet.');
    const looks2d = (doc.looks2d ?? []).map(l => {
      if (l.id !== id) return l;
      if (l.graph) throw fail(400, 'Drawing from the stills is canvas code only.');
      if (on) return { ...l, staging: 'keep' as const, fromStills: true };
      const { fromStills: _, ...rest } = l;
      // Back to the director's staging where it wrote one; a look that kept the mock's layout before keeps it.
      return { ...rest, staging: l.direction ? 'free' as const : 'keep' as const };
    });
    if (!looks2d.some(l => l.id === id)) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
    return { ...doc, looks2d };
  })).doc;
}

/**
 * Scenes' drawings kept as they are for the scenes as they are now: each stamped as drawn for the plan it has today
 * (src/storyboard/staleness.ts, drawnStamp), so it stops reading as changed since it was drawn. For a drawing the creator
 * is happy with after its plan was edited (a hand-polished scene keeps the stamp of its first drawing). In the look
 * each scene plays in: `id`, or the scene's own look.
 */
export async function markLook2DCurrent(board: string, id: string, scenes: string[]): Promise<StoryboardDoc> {
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    if (!(doc.looks2d ?? []).some(l => l.id === id)) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
    const stamps = new Map<string, Map<string, ReturnType<typeof drawnStamp>>>();
    for (const sceneId of scenes) {
      const s = doc.scenes.find(x => x.id === sceneId), l = s && (sceneLookOf(doc, s.id) ?? doc.looks2d!.find(x => x.id === id));
      const d = l?.scenes[sceneId];
      if (!s || !l || !d) continue;
      if (!stamps.has(l.id)) stamps.set(l.id, new Map());
      stamps.get(l.id)!.set(sceneId, drawnStamp(s, d.code));
    }
    if (!stamps.size) throw fail(400, 'None of those scenes has a drawing to keep.');
    const looks2d = doc.looks2d!.map(l => {
      const mine = stamps.get(l.id);
      return mine ? { ...l, scenes: Object.fromEntries(Object.entries(l.scenes).map(([k, d]) => [k, mine.has(k) ? { ...d, ...mine.get(k)! } : d])) } : l;
    });
    return { ...doc, looks2d };
  })).doc;
}

/** Put a cleared scene's drawing back in its look, as it was. */
export async function putBackClearedScene(board: string, id: string, scene: string): Promise<StoryboardDoc> {
  await sceneFree(board, id, [scene]);
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (doc.looks2d ?? []).map(l => {
      if (l.id !== id) return l;
      const was = l.cleared?.[scene];
      if (!was) throw fail(404, 'That scene has no cleared drawing to put back.');
      if (l.scenes[scene]) throw fail(409, 'That scene has been drawn again since: its cleared drawing is with its earlier ones, to put back from there.');
      const { [scene]: _, ...rest } = l.cleared!;
      return { ...l, scenes: { ...l.scenes, [scene]: was }, cleared: Object.keys(rest).length ? rest : undefined };
    });
    return { ...doc, looks2d };
  })).doc;
}

/**
 * A sketch the creator liked becomes a scene's drawing as it is: its code is already draw(c, s, d) on the look's
 * style, and drawing the scene again from the plan would only come close to it. Checked as a drawn scene is; the
 * drawing it replaces is kept to put back. The cut into it is not connected: a connect run does that.
 */
export async function useSketchForScene(board: string, id: string, scene: string, code: string): Promise<StoryboardDoc> {
  await sceneFree(board, id, [scene]);
  const before = await readStoryboard(board), l = before.looks2d?.find(x => x.id === id), s = before.scenes.find(x => x.id === scene);
  if (!l) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (!s) throw fail(404, 'That scene is gone from this storyboard. Reload the page.');
  if (l.graph || !l.style.trim()) throw fail(400, 'A sketch is canvas code: it can be the drawing of a look drawn as canvas code, with a style.');
  const d = durationOf(s), shot = l.staging === 'free' ? l.direction?.scenes[scene] : undefined;
  const checked = checkAnimaticCode(l.style, code, transitionOf(s, shot), d, probeTimes(d, beatsOf(s).map(([t]) => t)));
  if (checked.errors.length) throw fail(422, `The sketch does not run as the scene: ${checked.errors[0]}`);
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const now = doc.scenes.find(x => x.id === scene);
    if (!now) throw fail(404, 'That scene is gone from this storyboard. Reload the page.');
    const looks2d = (doc.looks2d ?? []).map(look => {
      if (look.id !== id) return look;
      const was = look.scenes[scene] ?? look.cleared?.[scene];
      const { [scene]: _, ...cleared } = look.cleared ?? {};
      const next: Look2DScene = {
        code, hash: contentHash(now), drawnFor: contentParts(now), at: Date.now(),
        ...(was && { earlier: [{ code: was.code, at: was.at, hash: was.hash, ...(was.run && { run: was.run }), ...(was.shot && { shot: was.shot }) }, ...earlierDrawings(was)] }),
      };
      return { ...look, scenes: { ...look.scenes, [scene]: next }, cleared: Object.keys(cleared).length ? cleared : undefined };
    });
    return { ...doc, looks2d };
  })).doc;
}

/** Put back one of a scene's earlier drawings in a look (0: the newest); the drawing it replaces joins the earlier ones. */
export async function restoreLook2DScene(board: string, id: string, scene: string, index = 0): Promise<StoryboardDoc> {
  await sceneFree(board, id, [scene]);
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (doc.looks2d ?? []).map(l => {
      const s = l.scenes[scene];
      if (l.id !== id) return l;
      const earlier = s ? earlierDrawings(s) : [], back = earlier[index];
      if (!s || !back) throw fail(404, 'There is no such earlier drawing of that scene to put back.');
      const { connected: _, previous: __, run: ___, shot: ____, ...was } = s;
      // A drawing from before the scene was staged anew brings its staging back, and the staging now goes with the drawing now.
      const staged = back.shot && l.direction ? l.direction.scenes[scene] : undefined, shot = s.shot ?? staged;
      const next: Look2DScene = {
        ...was, code: back.code, at: back.at || s.at, hash: back.hash ?? s.hash, ...(back.run && { run: back.run }),
        earlier: [{ code: s.code, at: s.at, hash: s.hash, ...(s.run && { run: s.run }), ...(shot && { shot }) }, ...earlier.filter((_, k) => k !== index)],
      };
      const direction = back.shot && l.direction ? { ...l.direction, scenes: { ...l.direction.scenes, [scene]: back.shot } } : l.direction;
      return { ...l, scenes: { ...l.scenes, [scene]: next }, ...(direction && { direction }) };
    });
    return { ...doc, looks2d };
  })).doc;
}

/** A change to code by hand: find copied exactly from it, found there once, and what replaces it. */
export interface TextEdit { find: string; replace: string }

/** The edits made in order, or why one cannot be: its find missing, or found more than once. */
export function applyTextEdits(text: string, edits: TextEdit[]): { text: string } | { error: string } {
  for (const [k, e] of edits.entries()) {
    const at = e.find ? text.indexOf(e.find) : -1;
    if (at < 0) return { error: `Edit ${k + 1}: its find is not in the code.` };
    if (text.indexOf(e.find, at + 1) >= 0) return { error: `Edit ${k + 1}: its find is in the code more than once: take in more lines around it.` };
    text = text.slice(0, at) + e.replace + text.slice(at + e.find.length);
  }
  return { text };
}

/**
 * Change a look's style by hand: edits to it, or a whole new style. It must run on its own and run every scene drawn
 * in the look that ran before; the style it replaces is kept with the earlier ones, to put back.
 */
export async function editLook2DStyle(board: string, id: string, change: string, edits?: TextEdit[], whole?: string): Promise<StoryboardDoc> {
  if (onBoard(board).some(j => j.look === id)) throw fail(409, 'That look is being drawn. Stop it first.');
  const before = await readStoryboard(board), look = before.looks2d?.find(l => l.id === id);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (look.graph || !look.style.trim()) throw fail(400, 'Only a look drawn as canvas code has a style to edit.');
  const made = whole ?? (edits ? applyTextEdits(look.style, edits) : { error: 'Send edits or the whole style.' });
  if (typeof made !== 'string' && 'error' in made) throw fail(400, `${made.error} Nothing was changed.`);
  const style = typeof made === 'string' ? made : made.text;
  const own = checkAnimaticCode(style, null, 'cut', 6, [0, 1.7, 5]);
  if (own.errors.length) throw fail(422, `The style does not run: ${own.errors[0]} Nothing was changed.`);
  // A scene that ran before and fails now is broken by the change; one broken already is not its fault.
  const broken: string[] = [];
  for (const [i, s] of before.scenes.entries()) {
    const drawn = look.scenes[s.id];
    if (!drawn) continue;
    const d = durationOf(s), shot = look.staging === 'free' ? look.direction?.scenes[s.id] : undefined, at = probeTimes(d, beatsOf(s).map(([t]) => t));
    const now = checkAnimaticCode(style, drawn.code, transitionOf(s, shot), d, at);
    if (now.errors.length && !checkAnimaticCode(look.style, drawn.code, transitionOf(s, shot), d, at).errors.length) broken.push(`${String(i + 1).padStart(2, '0')} ${s.id}: ${now.errors[0]}`);
  }
  if (broken.length) throw fail(422, `The change breaks ${broken.length} drawn scene${broken.length === 1 ? '' : 's'}, so nothing was changed:\n${broken.slice(0, 6).join('\n')}`);
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (doc.looks2d ?? []).map(l => {
      if (l.id !== id) return l;
      if (l.style !== look.style) throw fail(409, 'The style changed while this was checked. Read it again and edit that.');
      return { ...l, style, earlierStyles: [{ style: l.style, at: Date.now(), thing: 'by hand', change }, ...(l.earlierStyles ?? [])] };
    });
    return { ...doc, looks2d };
  })).doc;
}

/**
 * The edits made in order, keeping the ones that can be made: an edit whose find is missing, or found more than once,
 * is left out and said why, and the edits after it are made on the code without it.
 */
export function applyTextEditsKeeping(text: string, edits: TextEdit[]): { text: string; made: number; missed: { at: number; error: string; find: string }[] } {
  const missed: { at: number; error: string; find: string }[] = [];
  for (const [k, e] of edits.entries()) {
    const one = applyTextEdits(text, [e]);
    if ('error' in one) missed.push({ at: k, error: one.error.replace(/^Edit 1/, `Edit ${k + 1}`), find: e.find });
    else text = one.text;
  }
  return { text, made: edits.length - missed.length, missed };
}

/** Why an edit to a scene's own code missed, where its find is in the scene's copy of shared code. */
function missedWhy(full: string, m: { error: string; find: string }): string {
  const at = full.indexOf(m.find), id = at >= 0 ? sharedAt(full, at) : undefined;
  return id ? `${m.error.replace(/ its find is not in the code\./, '')} its find is in the shared code "${id}", which the scene's code shows folded to one line: change it with edit_shared.` : m.error;
}

/**
 * A scene's drawing in a look made `code` by hand, on the storyboard as it is now: the drawing it replaces joins the
 * earlier ones, and the clock mapping the code it replaces onto the voice follows the new code. Not a clock that stops
 * short of the scene's length now: the scene was retimed after it, and code written since is timed to the scene as it
 * is, so that clock would hold everything past its end on one frame.
 */
function drawnByHand(d: StoryboardDoc, l: Look2D, index: number, code: string, connected: boolean, keep = true): { look: Look2D; scenes: StoryboardDoc['scenes'] } {
  const s = d.scenes[index], now = l.scenes[s.id];
  const next: Look2DScene = now && !keep ? { ...compactEarlier(now), code }
    : now ? { ...now, code, at: Date.now(), earlier: [{ code: now.code, at: now.at, hash: now.hash, ...(now.run && { run: now.run }), ...(now.shot && { shot: now.shot }) }, ...earlierDrawings(now)] }
    : { code, hash: contentHash(s), drawnFor: contentParts(s), at: Date.now() };
  const { connected: _, ...rest } = next;
  const clock = now && s.visualClocks?.find(c => c.code === codeKey(now.code));
  const current = clock && Math.abs((clock.points.at(-1)?.[1] ?? 0) - durationOf(s)) < 0.05;
  const scenes = current && !s.visualClocks!.some(c => c.code === codeKey(code))
    ? d.scenes.map((x, i) => (i === index ? { ...x, visualClocks: [...x.visualClocks!, { ...clock, code: codeKey(code) }] } : x)) : d.scenes;
  return { look: { ...l, scenes: { ...l.scenes, [s.id]: connected ? { ...rest, connected: true } : rest } }, scenes };
}

/** A scene's own code, its copies of shared code folded to their ids: what tells two drawings of it apart. */
const ownOnly = (code: string) => ownCode(code).replace(/^\/\/ ===== shared: ([a-z0-9-]+) \(\d+ lines[^\n]*$/gm, '// shared $1');
/**
 * A scene's earlier drawings without those that differ from the drawing after them only in their copies of shared
 * code: a change to the shared code is kept with the shared code, not once in every scene on it.
 */
function compactEarlier(sc: Look2DScene): Look2DScene {
  const earlier = earlierDrawings(sc);
  if (!earlier.length) return sc;
  let last = ownOnly(sc.code);
  const kept = earlier.filter(e => { const own = ownOnly(e.code); if (own === last) return false; last = own; return true; });
  return kept.length === earlier.length ? sc : { ...sc, earlier: kept };
}

/** A warning when the scene's own code copies code other scenes of the look draw with: it belongs in shared code. */
function copiedWarning(look: Look2D, scene: string, code: string): string[] {
  const copied = copiedCode(look, scene, code);
  if (copied.chars < SHARE_AT) return [];
  return [`${copied.names.length} definitions here (${copied.names.slice(0, 8).join(', ')}${copied.names.length > 8 ? ', …' : ''}; ${copied.chars} characters) are the same, word for word, in ${copied.scenes.join(', ')}. Code several scenes draw with is kept once as shared code: edit_shared with that code and join those scenes, so the next change to it is made once.`];
}

/**
 * Change a scene's drawing by hand: edits to its own code (each copy of shared code folded to its first line, as the
 * chat reads it), or its whole code. It must run on the look's style; the drawing it replaces is kept with the
 * earlier ones, to put back. It stays the drawing of the scene as it was drawn for. An edit whose find is missing is
 * left out and said why, while the others still make code that runs; none made, nothing is changed. A copy of shared
 * code in it (folded or not) is the shared code as it is. `cut` says whether it now opens on the scene before
 * (connected); left out, edits keep what was so and whole code is not connected. The comments in `notes` (by number)
 * are marked done with `change`, as a fix run marks them. The warnings a run would send it back on come back with it.
 */
export async function editLook2DSceneCode(board: string, id: string, scene: string, edits?: TextEdit[], whole?: string, o: { cut?: boolean; notes?: number[]; change?: string } = {}): Promise<{ doc: StoryboardDoc; warnings: string[]; missed?: string[] }> {
  await sceneFree(board, id, [scene]);
  const before = await readStoryboard(board), look = before.looks2d?.find(l => l.id === id), index = before.scenes.findIndex(s => s.id === scene);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (index < 0) throw fail(404, 'That scene is gone from this storyboard. Reload the page.');
  if (look.graph || !look.style.trim()) throw fail(400, 'Only a look drawn as canvas code has scene code to edit.');
  const was = look.scenes[scene];
  if (!was && !whole) throw fail(400, 'The scene is not drawn in this look yet: send its whole code.');
  let made: string, missed: string[] = [];
  if (whole !== undefined) made = whole;
  else if (edits) {
    const r = applyTextEditsKeeping(ownCode(was!.code), edits);
    missed = r.missed.map(m => missedWhy(was!.code, m));
    if (!r.made) throw fail(400, `${missed.join(' ')} Nothing was changed.`);
    made = r.text;
  } else throw fail(400, 'Send edits or the whole code.');
  const unshared = sharedCopies(made).filter(c => !look.shared?.[c.id]).map(c => c.id);
  if (unshared.length) throw fail(400, `The look has no shared code "${unshared[0]}". Nothing was changed.`);
  const code = syncShared(made, look.shared);
  const checked = checkSceneCode(before, look, look.style, code, index);
  if (checked.errors.length) throw fail(422, missed.length
    ? `${missed.join(' ')} Without ${missed.length === 1 ? 'it' : 'them'} the other edits do not run (${checked.errors[0]}), so nothing was changed.`
    : `It does not run, so nothing was changed: ${checked.errors[0]}`);
  if (o.cut && index === 0) throw fail(400, 'The first scene has no scene before it to open on (cut).');
  const unknown = (o.notes ?? []).filter(n => !before.sequence?.notes?.some(x => x.n === n));
  if (unknown.length) throw fail(400, `No comment ${unknown.join(', ')} on this storyboard. Nothing was changed.`);
  const connected = o.cut ?? (whole === undefined && !!was?.connected);
  const reply = `In 2D, ${look.name}: ${o.change?.trim() || `changed SC ${String(index + 1).padStart(2, '0')} by hand`}.`;
  const doc = (await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    let scenes = d.scenes;
    const looks2d = (d.looks2d ?? []).map(l => {
      if (l.id !== id) return l;
      if (l.scenes[scene]?.code !== was?.code) throw fail(409, 'The drawing changed while this was checked. Read it again and edit that.');
      const r = drawnByHand(d, l, index, code, connected);
      scenes = r.scenes;
      return r.look;
    });
    // The comments it carries out are addressed, as a fix run addresses them.
    const notes = o.notes?.length && d.sequence?.notes ? { sequence: { ...d.sequence, notes: d.sequence.notes.map(n => {
      if (n.done || !o.notes!.includes(n.n)) return n;
      const { declined: __, ...open } = n;
      return { ...open, done: { at: Date.now(), reply } };
    }) } } : {};
    return { ...d, scenes, looks2d, ...notes };
  })).doc;
  return { doc, warnings: [...checked.warnings, ...copiedWarning(look, scene, code)], ...(missed.length && { missed }) };
}

/** A scene put on shared code: the part of its code between the lines with `from` and `to` (its own copy) becomes the copy, or the copy goes first. */
export interface SharedJoin { scene: string; from?: string; to?: string }

/** Where the line with `at` in it starts, and where it ends (past its line break). */
const lineStart = (text: string, at: number) => text.lastIndexOf('\n', at - 1) + 1;
const lineEnd = (text: string, at: number) => { const nl = text.indexOf('\n', at); return nl < 0 ? text.length : nl + 1; };

function joined(code: string, id: string, j: SharedJoin): string | { error: string } {
  if (sharedIn(code).includes(id)) return { error: `${j.scene} runs on it already.` };
  if (!j.from && !j.to) return `${sharedLine(id)}\n${code}`;
  if (!j.from || !j.to) return { error: `${j.scene}: send both from and to (the first and the last line of its own copy), or neither.` };
  const a = code.indexOf(j.from);
  if (a < 0 || code.indexOf(j.from, a + 1) >= 0) return { error: `${j.scene}: from ${a < 0 ? 'is not in its code' : 'is in its code more than once'}.` };
  const b = code.indexOf(j.to, a);
  if (b < 0) return { error: `${j.scene}: to is not in its code after from.` };
  if (code.indexOf(j.to, b + 1) >= 0) return { error: `${j.scene}: to is in its code more than once after from: take in more of the copy's last lines.` };
  return `${code.slice(0, lineStart(code, a))}${sharedLine(id)}\n${code.slice(lineEnd(code, b + j.to.length - 1))}`;
}

/**
 * Change a look's shared code `id` by hand, or make it: edits to its code (each find copied exactly and found once),
 * or its whole code, and what it draws (about). join puts scenes on it, their own copy of it (from its first line to
 * its last) replaced by the shared one. Every scene that runs on it gets it as changed, at once; one it breaks (that
 * ran before, or joins) refuses the whole change. Each scene's drawing before is kept, and the shared code before.
 */
export async function editLook2DShared(board: string, lookId: string, id: string, o: { edits?: TextEdit[]; code?: string; about?: string; join?: SharedJoin[]; change: string }): Promise<{ doc: StoryboardDoc; scenes: string[]; warnings: string[] }> {
  if (!SHARED_ID.test(id)) throw fail(400, 'A shared code\'s id is a short name in lower case: "city".');
  const before = await readStoryboard(board), look = before.looks2d?.find(l => l.id === lookId);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (look.graph || !look.style.trim()) throw fail(400, 'Only a look drawn as canvas code has code to share.');
  const was = look.shared?.[id], about = (o.about ?? was?.about ?? '').replace(/\s+/g, ' ').trim();
  if (!was && o.code === undefined) throw fail(400, `The look has no shared code "${id}" yet: send its whole code to make it.`);
  if (!about) throw fail(400, 'Say what it draws, in a line (about).');
  // Only join: the shared code as it is.
  const made = o.code ?? (o.edits ? applyTextEdits(was!.code, o.edits) : o.join?.length && was ? { text: was.code } : { error: 'Send edits or the whole code.' });
  if (typeof made !== 'string' && 'error' in made) throw fail(400, `${made.error} Nothing was changed.`);
  const code = (typeof made === 'string' ? made : made.text).trimEnd();
  if (sharedCopies(code).length) throw fail(400, 'Shared code holds no copy of shared code. Nothing was changed.');
  const own = checkAnimaticCode(`${look.style}\n${code}`, null, 'cut', 6, [0, 1.7, 5]);
  if (own.errors.length) throw fail(422, `It does not run on the look's style: ${own.errors[0]} Nothing was changed.`);
  const next: Look2DShared = { about, code, at: Date.now(), ...(was && (was.code === code ? was.earlier && { earlier: was.earlier } : { earlier: [{ code: was.code, at: was.at, change: o.change }, ...(was.earlier ?? [])].slice(0, 20) })) };
  const shared = { ...look.shared, [id]: next }, after: Look2D = { ...look, shared };
  // Every scene on it, and those that join: each with the shared code as it is now.
  const codes = new Map<string, string>();
  for (const scene of scenesOn(look, id)) codes.set(scene, look.scenes[scene].code);
  for (const j of o.join ?? []) {
    const drawn = look.scenes[j.scene];
    if (!drawn) throw fail(400, `${j.scene} is not drawn in ${look.name}. Nothing was changed.`);
    const r = joined(drawn.code, id, j);
    if (typeof r !== 'string') throw fail(400, `${r.error} Nothing was changed.`);
    codes.set(j.scene, r);
  }
  await sceneFree(board, lookId, [...codes.keys()]);
  const broken: string[] = [], changed = new Map<string, string>(), joins = new Set((o.join ?? []).map(j => j.scene));
  for (const [scene, base] of codes) {
    const index = before.scenes.findIndex(s => s.id === scene), now = syncShared(base, shared);
    if (index < 0 || now === look.scenes[scene].code) continue;
    const checked = checkSceneCode(before, after, look.style, now, index);
    if (checked.errors.length && (joins.has(scene) || !checkSceneCode(before, look, look.style, look.scenes[scene].code, index).errors.length)) broken.push(`${String(index + 1).padStart(2, '0')} ${scene}: ${checked.errors[0]}`);
    else changed.set(scene, now);
  }
  if (broken.length) throw fail(422, `The change breaks ${broken.length} scene${broken.length === 1 ? '' : 's'}, so nothing was changed:\n${broken.slice(0, 6).join('\n')}`);
  const doc = (await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    let scenes = d.scenes;
    const looks2d = (d.looks2d ?? []).map(l => {
      if (l.id !== lookId) return l;
      if (l.shared?.[id]?.code !== was?.code || [...changed.keys()].some(s => l.scenes[s]?.code !== look.scenes[s]?.code)) throw fail(409, 'The shared code or a scene on it changed while this was checked. Read it again and edit that.');
      let out: Look2D = { ...l, shared: { ...l.shared, [id]: next } };
      for (const [scene, now] of changed) {
        const index = d.scenes.findIndex(s => s.id === scene);
        const r = drawnByHand({ ...d, scenes }, out, index, now, !!l.scenes[scene].connected, joins.has(scene));
        out = r.look; scenes = r.scenes;
      }
      return out;
    });
    return { ...d, scenes, looks2d };
  })).doc;
  return { doc, scenes: [...changed.keys()], warnings: [] };
}

/** Drop the earlier drawings of the scenes on shared code `id` that differ from the next only in its copy. */
export async function compactShared(board: string, lookId: string, id: string): Promise<{ doc: StoryboardDoc; dropped: number }> {
  let dropped = 0;
  const doc = (await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (d.looks2d ?? []).map(l => {
      if (l.id !== lookId) return l;
      if (!l.shared?.[id]) throw fail(404, `The look has no shared code "${id}".`);
      const scenes = { ...l.scenes };
      for (const scene of scenesOn(l, id)) { const was = earlierDrawings(scenes[scene]).length, now = compactEarlier(scenes[scene]); dropped += was - earlierDrawings(now).length; scenes[scene] = now; }
      return { ...l, scenes };
    });
    return { ...d, looks2d };
  })).doc;
  return { doc, dropped };
}

/**
 * Take back a change to shared code: the shared code put back to `was`, its code before (null: the change made it, so
 * it goes); a scene that joined it put back to its drawing before, and every other scene it changed made the shared
 * code as it was again, each while still as the change left it.
 */
export async function undoLook2DShared(board: string, lookId: string, id: string, left: { code: string; was: string | null; scenes: { scene: string; code: string; joined?: boolean }[] }): Promise<StoryboardDoc> {
  for (const s of left.scenes.filter(x => x.joined)) {
    if ((await readStoryboard(board)).looks2d?.find(l => l.id === lookId)?.scenes[s.scene]?.code === s.code) await restoreLook2DScene(board, lookId, s.scene, 0);
  }
  return (await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (d.looks2d ?? []).map(l => {
      const s = l.shared?.[id];
      if (l.id !== lookId || !s || s.code !== left.code || left.was === left.code) return l;
      const { [id]: _, ...rest } = l.shared!, [back, ...older] = s.earlier ?? [];
      const shared = left.was === null ? rest
        : { ...rest, [id]: { about: s.about, code: left.was, at: Date.now(), ...(back?.code === left.was ? older.length && { earlier: older } : s.earlier && { earlier: s.earlier }) } };
      const scenes = { ...l.scenes };
      for (const x of left.scenes) if (!x.joined && scenes[x.scene]?.code === x.code) scenes[x.scene] = { ...scenes[x.scene], code: syncShared(x.code, shared) };
      return { ...l, scenes, shared: Object.keys(shared).length ? shared : undefined };
    });
    return { ...d, looks2d };
  })).doc;
}
