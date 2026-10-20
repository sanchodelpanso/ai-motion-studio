// Extract: the approved candidates written as library functions, saved to the library and the board look's style, and
// each scene rewritten to call them.
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import { ANIMATIC_KIT, extractCode, transitionOf } from '../../src/storyboard/animatic.ts';
import { OBJECTS_SYSTEM, functionSource, applyEdits, rewriteRepairPrompt, definedIn, paramsOf, pieceOf, placementProblem, readFound, rewritePrompt, specimenCode, withObjects, withoutObjects, writePrompt, type Candidate, type CanvasObject, type ExtractRequest, type Found, type ObjectsJob, type WriteItem } from '../../src/storyboard/canvas-objects.ts';
import { extractJson } from '../../src/storyboard/generate.ts';
import { beatsOf, durationOf, earlierDrawings, type Look2DScene } from '../../src/storyboard/types.ts';
import { checkAnimaticCode, probeTimes } from '../animatic-check.ts';
import { explainFailure } from '../limits.ts';
import { updateStoryboard } from '../storyboard-store.ts';
import { fail } from '../http.ts';
import { FIND_BATCH, REPAIRS, baseNames, clientFor, launch, lookFor } from './runs.ts';
import { changeReview, readReview } from './review.ts';
import { addObjects, readObjects, syncObjects } from './library.ts';

const AT_ONCE = 3;

/** The effort a scene rewrite runs at: a step below the one chosen for writing the objects. */
export const rewriteEffort = (effort = 'medium') => effort === 'high' || effort === 'xhigh' ? 'medium' : 'low';

/**
 * Step two: the approved candidates become library objects, and the scenes that draw them call them. A candidate that
 * is an object the library has already costs no object, only the rewrite of its scene.
 */
export async function startExtractJob(board: string, input: ExtractRequest, client?: ChatClient): Promise<ObjectsJob> {
  const ready = await lookFor(board, input.look), { doc, look, libraryLook } = ready;
  const review = await readReview(board, look.id);
  if (!review) throw fail(409, 'Analyze the scenes first, and approve what to lift out.');
  const approved = review.candidates.filter(c => c.status === 'approved');
  if (!approved.length) throw fail(400, 'Approve at least one object.');
  // What was read of a scene that has been drawn again since no longer says where its code is.
  const stale = new Set(approved.filter(c => !look.scenes[c.scene] || look.scenes[c.scene].at !== review.sceneAt[c.scene]).map(c => c.scene));
  const use = approved.filter(c => !stale.has(c.scene) && [c.at, ...(c.also ?? [])].every(p => !placementProblem(p, look.scenes[c.scene].code, look.style)));
  if (!use.length) throw fail(409, 'The scenes were drawn again since they were read: analyze them again.');
  const scenes = doc.scenes.filter(s => use.some(c => c.scene === s.id)).map(s => s.id);
  // Writing the objects takes the effort chosen; rewriting scenes to call them is mechanical, and runs a step lower.
  const writer = client ?? clientFor(input.engine, input.effort), rewriter = client ?? clientFor(input.engine, rewriteEffort(input.effort));
  return launch('extract', board, ready, scenes, input, writer, `Lifting ${[...new Set(use.map(c => c.name))].length} objects out of ${scenes.length} scene${scenes.length === 1 ? '' : 's'} into the library`, async ({ current, say, chat, signal }) => {
    const lib = await readObjects(libraryLook);
    const base = look.style, styleNames = [...new Set([...definedIn(ANIMATIC_KIT), ...definedIn(base)])];
    const taken = new Set([...styleNames, ...lib.objects.map(o => o.name)]), existing = new Set(lib.objects.map(o => o.name));
    const scn = (id: string) => `SC ${String(doc.scenes.findIndex(s => s.id === id) + 1).padStart(2, '0')}`;
    const own = await baseNames(look.library!);
    // A scene with its own function of that name draws it itself, whatever it calls.
    const calls = (code: string, name: string) => new RegExp(`(^|[^\\w.$])${name}\\s*\\(`).test(code) && !new RegExp(`function\\s+${name}\\s*\\(`).test(code);
    for (const id of stale) say(`${scn(id)} was drawn again since it was read: its candidates are left in the review.`, 'warn');

    // Library objects the scenes still draw by hand, and objects still to write.
    const reused = new Map<string, Set<string>>(), items = new Map<string, WriteItem>(), uses = new Map<string, Set<string>>();
    // A candidate that is a helper of the style: the helper will hand its calls to the object, no scene is rewritten.
    const plain = withoutObjects(base), hands = new Map<string, string>(), handScenes = new Map<string, string[]>();
    const drawnCalling = (name: string) => doc.scenes.filter(s => look.scenes[s.id]?.code.trim() && calls(look.scenes[s.id].code, name)).map(s => s.id);
    for (const c of use) {
      const code = look.scenes[c.scene].code;
      if (existing.has(c.name)) { if (!calls(code, c.name)) reused.set(c.name, new Set([...(reused.get(c.name) ?? []), c.scene])); continue; }
      const item = items.get(c.name) ?? { name: c.name, means: c.means, pieces: [] };
      const helper = c.at.fn && !c.also?.length && !functionSource(code, c.at.fn) && functionSource(plain, c.at.fn) ? c.at.fn : undefined;
      for (const at of [c.at, ...(c.also ?? [])]) item.pieces.push({ ...pieceOf({ scene: c.scene, at }, doc.scenes.find(s => s.id === c.scene)!.title, code, base, own), ...(helper && { hands: paramsOf(plain, helper) }) });
      items.set(c.name, item);
      if (helper) { hands.set(c.name, helper); handScenes.set(c.name, drawnCalling(helper)); continue; }
      uses.set(c.name, new Set([...(uses.get(c.name) ?? []), c.scene]));
    }
    if (reused.size) say(`Still drawn by hand: ${[...reused].map(([n, ids]) => `${n} in ${[...ids].map(scn).join(', ')}`).join('; ')}.`);

    // Phase one: the approved objects, written as library functions, a batch of them a call.
    const kept: CanvasObject[] = [];
    const sizeOf = (it: WriteItem) => it.pieces.reduce((n, p) => n + p.code.length + (p.sceneCode?.length ?? 0), 0);
    const groups: WriteItem[][] = [];
    for (const it of items.values()) { const last = groups.at(-1); if (last && last.reduce((n, x) => n + sizeOf(x), 0) + sizeOf(it) <= FIND_BATCH) last.push(it); else groups.push([it]); }
    for (const [k, group] of groups.entries()) {
      say(`Writing ${group.map(g => g.name).join(', ')}${groups.length > 1 ? ` (part ${k + 1} of ${groups.length})` : ''}…`);
      const wanted = new Set(group.map(g => g.name));
      let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: writePrompt({ lookName: look.name, notes: look.notes, styleNames, library: lib.objects, written: kept, items: group }) }];
      for (let attempt = 0; ; attempt++) {
        const content = await chat(messages, 32_000);
        let found: Found[] = [], problems: string[] = [];
        try { ({ found, dropped: problems } = readFound(extractJson(content), new Set([...taken, ...kept.map(o => o.name)]), new Set([...wanted].filter(n => !kept.some(o => o.name === n))))); }
        catch (e) { problems = [`The reply is not JSON: ${(e as Error).message}`]; }
        // Each one must compile on the style with the others and draw on its own with its defaults.
        const good: CanvasObject[] = [];
        for (const f of found) {
          const object: CanvasObject = { ...f.object, from: { board, look: look.id, scenes: [...(uses.get(f.object.name) ?? handScenes.get(f.object.name) ?? [])] }, at: Date.now() };
          const style = withObjects(base, [...lib.objects, ...kept, ...good, object]);
          const { errors } = checkAnimaticCode(style, specimenCode(f.object.name), 'cut', 1, [0, 1]);
          if (errors.length) problems.push(`${f.object.name} does not draw on its own: ${errors.slice(0, 2).join(' ')}`); else good.push(object);
        }
        kept.push(...good);
        if (good.length) say(`Wrote ${good.map(g => g.name).join(', ')}.`, 'ok');
        const missing = [...wanted].filter(n => !kept.some(o => o.name === n));
        const broken = problems.filter(p => / does not draw on its own|not JSON|no "objects"/.test(p));
        if (!missing.length || attempt >= REPAIRS) { if (missing.length) say(`Not written: ${missing.join(', ')}${broken.length ? `. ${broken.slice(0, 3).join(' ')}` : ''}`, 'warn'); break; }
        messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `These could not be used:\n${(broken.length ? broken : missing.map(n => `${n} is missing from the reply.`)).map(p => `- ${p}`).join('\n')}\n\nReply with the JSON object again holding only the objects not written yet, fixed.` }];
      }
      if (signal.aborted) throw new Error('Stopped.');
    }
    if (!kept.length && !reused.size) { say('Nothing could be written, so nothing changed. The candidates stay in the review.', 'warn'); return; }

    // Saved to the library, and copied into this look's style beside what it has.
    if (kept.length) {
      await addObjects(libraryLook, kept);
      current.found = kept.map(o => o.name);
      say(`${kept.length} object${kept.length === 1 ? '' : 's'} saved to the library look ${libraryLook}.`, 'ok');
    }
    const synced = await syncObjects(board, look.id, [...kept.map(o => o.name), ...reused.keys()]);
    let style = synced.looks2d!.find(l => l.id === look.id)!.style;

    // Each helper of the style written as an object hands its calls to it: kept only if every scene calling it still runs.
    const handed: string[] = [], before = style;
    for (const o of kept) {
      const helper = hands.get(o.name), src = helper && functionSource(withoutObjects(style), helper);
      if (!helper || !src) continue;
      const next = style.replace(src, `function ${helper}(...a) { return ${o.name}(...a); } // handed to the library object ${o.name}`);
      const callers = handScenes.get(o.name) ?? [];
      const problems = callers.flatMap(id => {
        const sc = doc.scenes.find(s => s.id === id)!, d = durationOf(sc), transition = transitionOf(sc, look.staging === 'free' ? look.direction?.scenes[id] : undefined);
        return checkAnimaticCode(next, look.scenes[id].code, transition, d, probeTimes(d, beatsOf(sc).map(([t]) => t))).errors.slice(0, 1).map(e => `${scn(id)}: ${e}`);
      });
      if (problems.length) { say(`${helper}() keeps its own drawing: with ${o.name} in its place, ${problems[0].slice(0, 200)}`, 'warn'); continue; }
      style = next; handed.push(o.name);
      say(`${helper}() now draws with ${o.name}: the ${callers.length} scene${callers.length === 1 ? '' : 's'} calling it still run, unchanged.`, 'ok');
    }
    if (style !== before) {
      let moved = false;
      await updateStoryboard(board, b => {
        if (!b) throw new Error(`The storyboard "${board}" is gone.`);
        return { ...b, looks2d: b.looks2d!.map(l => {
          if (l.id !== look.id) return l;
          if (l.style !== before) { moved = true; return l; }
          return { ...l, style, earlierStyles: [{ style: before, at: Date.now(), thing: 'objects', change: `Handed ${handed.map(n => `${hands.get(n)}() to ${n}`).join(', ')} in the library` }, ...(l.earlierStyles ?? [])].slice(0, 8) };
        }) };
      });
      if (moved) { say('The style changed meanwhile: its helpers keep their own drawing.', 'warn'); handed.length = 0; style = before; }
    }

    // Phase two: each scene that draws one, rewritten to call it.
    current.phase = 'rewrite';
    const all = [...lib.objects, ...kept];
    const todo = scenes.filter(id => kept.some(o => uses.get(o.name)?.has(id)) || [...reused.values()].some(ids => ids.has(id)));
    for (const id of scenes.filter(s => !todo.includes(s) && !use.some(c => c.scene === s && hands.has(c.name)))) say(`${scn(id)} draws none of them: left as it is.`);
    const queue = [...todo];
    const one = async (id: string) => {
      const index = doc.scenes.findIndex(s => s.id === id), scene = doc.scenes[index], was = look.scenes[id], d = durationOf(scene);
      const objects = all.filter(o => uses.get(o.name)?.has(id) || reused.get(o.name)?.has(id) || (!kept.includes(o) && new RegExp(`\\b${o.name}\\b`).test(was.code)));
      const transition = transitionOf(scene, look.staging === 'free' ? look.direction?.scenes[id] : undefined);
      let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: rewritePrompt({ title: scene.title, code: was.code, objects }) }];
      for (let attempt = 0; ; attempt++) {
        const content = await chat(messages, 16_000, 'edit');
        // The model found no object reproduces the scene's drawing: the scene keeps its code, and says why.
        const none = /^\s*(?:`{3}\w*\s*)?NO CHANGES\b[\s:.-]*([\s\S]*)/i.exec(content);
        if (none) throw new Error(`Left as it is: no object draws it as the scene does. ${none[1].trim().split('\n')[0].slice(0, 300)}`);
        // Edits to the scene as it was; a reply that is the whole scene is taken as it is.
        const edited = applyEdits(was.code, content);
        if (edited?.problems.length) {
          if (attempt >= REPAIRS) throw new Error(edited.problems.slice(0, 2).join(' '));
          messages = [...messages, { role: 'assistant', content }, { role: 'user', content: rewriteRepairPrompt(edited.problems) }];
          continue;
        }
        // No edits, and not a whole scene either: what came back was neither, so it is told the format again.
        if (!edited && !/\bfunction\s+draw\s*\(/.test(extractCode(content))) {
          if (attempt >= REPAIRS) throw new Error(`The reply had no edit blocks in it (it began: ${JSON.stringify(content.trim().slice(0, 120))}).`);
          messages = [...messages, { role: 'assistant', content }, { role: 'user', content: rewriteRepairPrompt(['The reply has no edit blocks in it. Write each change as <<<<<<< SEARCH, the lines, =======, the new lines, >>>>>>> REPLACE.']) }];
          continue;
        }
        const code = edited ? edited.code : extractCode(content);
        const { errors, warnings } = code && code !== was.code ? checkAnimaticCode(style, code, transition, d, probeTimes(d, beatsOf(scene).map(([t]) => t))) : { errors: [code ? 'The edits change nothing.' : 'The reply has no edits in it.'], warnings: [] };
        if (!errors.length && (!warnings.length || attempt >= REPAIRS)) {
          const called = objects.filter(o => new RegExp(`(^|[^\\w.$])${o.name}\\s*\\(`).test(code));
          if (!called.length) { say(`${scn(id)}: the rewrite calls no object, so the scene is left as it was.`, 'warn'); return; }
          let moved = false;
          await updateStoryboard(board, b => {
            if (!b) throw new Error(`The storyboard "${board}" is gone.`);
            return { ...b, looks2d: b.looks2d!.map(l => {
              const now = l.scenes[id];
              if (l.id !== look.id || !now) return l;
              // Drawn again meanwhile: that drawing wins, and this rewrite of the one before it is dropped.
              if (now.code !== was.code) { moved = true; return l; }
              // Only the code changes: the scene it was drawn for is the same. What it replaces can be put back.
              const next: Look2DScene = { ...now, code, at: Date.now(), run: current.id, earlier: [{ code: now.code, at: now.at, hash: now.hash, ...(now.run && { run: now.run }) }, ...earlierDrawings(now)] };
              return { ...l, scenes: { ...l.scenes, [id]: next } };
            }) };
          });
          if (moved) { say(`${scn(id)} was drawn again meanwhile: left as it is now.`, 'warn'); return; }
          current.done.push(id);
          say(`${scn(id)} calls ${called.map(o => o.name).join(', ')} · ${current.done.length} of ${todo.length}.`, 'ok');
          return;
        }
        if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
        messages = [...messages, { role: 'assistant', content }, { role: 'user', content: rewriteRepairPrompt([`With them applied, the scene failed when it was run: ${[...errors, ...warnings].slice(0, 6).join(' ')}`]) }];
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        if (signal.aborted) return;
        try { await one(id); } catch (e) {
          if (signal.aborted) return;
          const error = explainFailure((e as Error).message);
          current.failed.push({ scene: id, error });
          say(`${scn(id)} kept its code: ${error.slice(0, 200)}`, 'error');
        }
      }
    }));

    // What was lifted is no longer a candidate; what was not (a scene that kept its code, an object not written) stays.
    const lifted = (c: Candidate) => handed.includes(c.name) || ((kept.some(o => o.name === c.name) || reused.get(c.name)?.has(c.scene)) && current.done.includes(c.scene));
    await changeReview(board, look.id, was => was && { ...was, candidates: was.candidates.filter(c => !(c.status === 'approved' && use.some(u => u.id === c.id) && lifted(c))) });
    if (signal.aborted) throw new Error('Stopped.');
  }, rewriter);
}
