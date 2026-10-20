// Changes to a storyboard's 2D looks outside a run: the look the video (or a scene) is produced in, looks combined by
// role, a look deleted, and earlier styles, drawings, cleared scenes and the chat's sketches put in place.
import { transitionOf } from '../../src/storyboard/animatic.ts';
import { keepObjects } from '../../src/storyboard/canvas-objects.ts';
import { contentHash, contentParts } from '../../src/storyboard/mock-plan.ts';
import { compositionErrors, composeLook, type Composition } from '../../src/storyboard/look-compose.ts';
import { beatsOf, durationOf, earlierDrawings, type Look2D, type Look2DScene, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { checkAnimaticCode, probeTimes } from '../animatic-check.ts';
import { readStoryboard, updateStoryboard } from '../storyboard-store.ts';
import { webglBusy } from '../webgl-job.ts';
import { deleteRenders } from '../webgl-store.ts';
import { fail } from '../http.ts';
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
