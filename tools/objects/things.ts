// A look's things, each drawn by a helper in the style: deleted when it is not good enough, and written (again) from
// how the look depicts the thing, with no scene to draw it in. Each change keeps the style before it to put back.
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import { extractCode, transitionOf } from '../../src/storyboard/animatic.ts';
import { OBJECTS_SYSTEM, objectCodeProblem, functionSource, applyEdits, withObjects, withoutObjects, type HelpersRequest, type ObjectsJob } from '../../src/storyboard/canvas-objects.ts';
import { beatsOf, durationOf, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { checkAnimaticCode, probeTimes } from '../animatic-check.ts';
import { explainFailure } from '../limits.ts';
import { readStoryboard, updateStoryboard } from '../storyboard-store.ts';
import { callsHelper } from '../../src/storyboard/look-helpers.ts';
import { helperNameFor, helperPrompt, lookThings, placeHelper, removeHelpers, stateSpecimen, statePrompt, thingSpecimen, type LookThing } from '../../src/storyboard/look-things.ts';
import { callLines } from '../../src/storyboard/look-helpers.ts';
import { fail } from '../http.ts';
import { REPAIRS, baseNames, clientFor, launch, lookFor } from './runs.ts';
import { readObjects } from './library.ts';
import { keepObject } from './revise.ts';

/** Delete things' helpers from the style, with what only they used; a thing a drawn scene calls is refused. */
export async function removeThings(board: string, lookId: string, entities: string[]): Promise<StoryboardDoc> {
  const { doc, look, libraryLook } = await lookFor(board, lookId);
  const things = lookThings(doc, look), gone = things.filter(t => entities.includes(t.entity) && t.helper);
  if (!gone.length) throw fail(400, 'None of those things has a helper to delete.');
  const drawn = doc.scenes.flatMap((s, i) => look.scenes[s.id] ? [{ i, code: look.scenes[s.id].code }] : []);
  const calling = gone.flatMap(t => drawn.filter(x => callsHelper(x.code, t.helper!)).map(x => `${t.name} in SC ${String(x.i + 1).padStart(2, '0')}`));
  if (calling.length) throw fail(409, `Drawn scenes still call it: ${calling.slice(0, 6).join(', ')}. Clear those scenes first, or keep it.`);
  const cut = removeHelpers(look.style, gone.map(t => t.helper!), { scenes: drawn.map(x => x.code), helpers: things.flatMap(t => t.helper ? [t.helper] : []), base: await baseNames(look.library!) });
  const objects = (look.objects ?? []).filter(n => !cut.objects.includes(n));
  const lib = (await readObjects(libraryLook)).objects.filter(o => objects.includes(o.name));
  const style = withObjects(cut.style, lib);
  return (await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    return { ...d, looks2d: d.looks2d!.map(l => {
      if (l.id !== look.id) return l;
      if (l.style !== look.style) throw fail(409, 'The style changed meanwhile. Reload the page and try again.');
      return { ...l, style, objects: objects.length ? objects : undefined,
        earlierStyles: [{ style: look.style, at: Date.now(), thing: gone.map(t => t.entity).join(','), change: `Deleted the helper${gone.length === 1 ? '' : 's'} of ${gone.map(t => t.name).join(', ')}` }, ...(l.earlierStyles ?? [])].slice(0, 8) };
    }) };
  })).doc;
}

/**
 * Write things' helpers from how the look depicts them: the missing ones, or with `again` those named anew. Each is
 * checked to draw on its own on the style (and every drawn scene calling it to still run) before it goes in.
 */
export async function startHelpersJob(board: string, input: HelpersRequest, client: ChatClient = clientFor(input.engine, input.effort)): Promise<ObjectsJob> {
  const ready = await lookFor(board, input.look), { doc, look } = ready;
  if (input.state) return addState(board, ready, input, client);
  const things = lookThings(doc, look), todo = things.filter(t => input.things.includes(t.entity) && (input.again || !t.helper));
  if (!todo.length) throw fail(400, input.again ? 'Pick things to write again.' : 'Those things have helpers already: delete one first, or write it again.');
  return launch('helpers', board, ready, todo.map(t => t.entity), input, client, `Writing ${todo.length} of the look's things`, async ({ current, say, chat, signal }) => {
    const drawn = doc.scenes.filter(s => look.scenes[s.id]);
    const queue = [...todo];
    const one = async (thing: (typeof todo)[number]) => {
      const now = (await readStoryboard(board)).looks2d!.find(l => l.id === look.id)!;
      const helper = thing.helper ?? helperNameFor(now.style, thing);
      say(`Writing ${thing.name} as ${helper}()…`);
      let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: helperPrompt({
        title: doc.title, style: withoutObjects(now.style), thing, helper, again: !!thing.helper,
        others: things.filter(t => t.entity !== thing.entity && t.helper).map(t => `${t.name}: ${t.helper}()`),
      }) }];
      for (let attempt = 0; ; attempt++) {
        const content = await chat(messages, 24_000);
        const placed = placeHelper(now.style, helper, thing.name, extractCode(content));
        const problems = placed.style ? [
          ...checkAnimaticCode(placed.style, thingSpecimen(helper), 'cut', 2, [0, 1, 2]).errors.map(e => `On its own: ${e}`),
          ...drawn.filter(s => callsHelper(look.scenes[s.id].code, helper)).flatMap(s => {
            const d = durationOf(s), transition = transitionOf(s, look.staging === 'free' ? look.direction?.scenes[s.id] : undefined);
            return checkAnimaticCode(placed.style!, look.scenes[s.id].code, transition, d, probeTimes(d, beatsOf(s).map(([t]) => t))).errors.slice(0, 1).map(e => `${s.title} calls it and now fails: ${e}`);
          }),
        ] : placed.errors;
        if (!problems.length) {
          await updateStoryboard(board, d => {
            if (!d) throw new Error(`The storyboard "${board}" is gone.`);
            return { ...d, looks2d: d.looks2d!.map(l => {
              if (l.id !== look.id) return l;
              // Placed again on the style as it is now: another thing may have gone in meanwhile.
              const again = placeHelper(l.style, helper, thing.name, extractCode(content));
              if (!again.style) throw new Error(again.errors.join(' '));
              return { ...l, style: again.style, earlierStyles: [{ style: l.style, at: Date.now(), thing: thing.entity, change: `${thing.helper ? 'Wrote anew' : 'Wrote'} ${helper}(), drawing ${thing.name}` }, ...(l.earlierStyles ?? [])].slice(0, 8) };
            }) };
          });
          current.found.push(helper); current.done.push(thing.entity);
          say(`${thing.name}: ${helper}() written · ${current.done.length} of ${todo.length}.`, 'ok');
          return;
        }
        if (attempt >= REPAIRS) throw new Error(problems.slice(0, 2).join(' '));
        messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `That could not be used:\n${problems.slice(0, 6).map(p => `- ${p}`).join('\n')}\n\nReply with the whole corrected block: the Depicts line and the helper.` }];
      }
    };
    // One at a time: each is written on the style with the ones before it in.
    for (let t = queue.shift(); t; t = queue.shift()) {
      if (signal.aborted) throw new Error('Stopped.');
      try { await one(t); } catch (e) {
        if (signal.aborted) throw new Error('Stopped.');
        const error = explainFailure((e as Error).message);
        current.failed.push({ scene: t.entity, error });
        say(`${t.name} could not be written: ${error.slice(0, 200)}`, 'error');
      }
    }
  });
}

/**
 * Add a state to one thing: its function (the library object its helper hands to, or the helper) gets the state as
 * edits, every state it has keeping its code, checked to draw in the new state and in every scene calling it. The
 * state joins the thing's in the look's vocabulary, so scenes are told of it; a scene shows it by asking for it.
 */
async function addState(board: string, ready: Awaited<ReturnType<typeof lookFor>>, input: HelpersRequest, client: ChatClient): Promise<ObjectsJob> {
  const { doc, look, libraryLook } = ready, state = input.state!;
  const name = state.name.trim().slice(0, 60), means = state.means.trim().slice(0, 2000);
  if (!name || !means) throw fail(400, 'Name the state and say how it looks.');
  const thing = lookThings(doc, look).find(t => t.entity === input.things[0]);
  if (!thing?.helper) throw fail(409, 'That thing has no helper in the style to add a state to: write it first.');
  if (thing.states[name]) throw fail(409, `${thing.name} has a state "${name}" already.`);
  return launch('helpers', board, ready, [thing.entity], input, client, `Adding the state "${name}" to ${thing.name}`, async ({ current, say, chat }) => {
    const fn = await writeState({ board, doc, look, libraryLook, thing, name, means, chat, say });
    current.found.push(fn); current.done.push(thing.entity);
    say(`${thing.name} has the state "${name}" now. A scene shows it by asking for it: apply its comment again.`, 'ok');
  });
}

/**
 * The state written into the thing's function (its library object, or its helper in the style) and kept: checked to
 * draw in the new state, and every drawn scene calling the thing to still run. `image` (base64) shows what is meant.
 * Its function's name is returned. Used by the job above, and by a 2D fix whose comment needs a new state.
 */
export async function writeState({ board, doc, look, libraryLook, thing, name, means, image, chat, say }: {
  board: string; doc: StoryboardDoc; look: NonNullable<StoryboardDoc['looks2d']>[number]; libraryLook: string; thing: LookThing; name: string; means: string; image?: string;
  chat(messages: ChatMessage[], numPredict: number, step?: 'think' | 'edit'): Promise<string>; say(text: string, tone?: 'ok' | 'warn' | 'error'): void;
}): Promise<string> {
  // Lifted to the library: the object is what draws it, and is what changes (for every video in the look).
  const lib = await readObjects(libraryLook), object = thing.handsTo ? lib.objects.find(o => o.name === thing.handsTo) : undefined;
  if (thing.handsTo && !object) throw new Error(`${thing.helper}() hands its calls to ${thing.handsTo}, which the library does not have.`);
  const fn = object?.name ?? thing.helper!, code = object?.code ?? functionSource(withoutObjects(look.style), fn);
  const drawn = doc.scenes.filter(s => look.scenes[s.id]);
  const calls = [...new Set(drawn.flatMap(s => callLines(look.scenes[s.id].code, thing.helper!, 2)))].slice(0, 8);
  say(`Adding "${name}" to ${thing.name}, in ${fn}()${object ? ' (the library object)' : ''}…`);
  let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: statePrompt({ thing, fn, code, state: { name, means }, calls, picture: !!image }), ...(image && { images: [image] }) }];
  for (let attempt = 0; ; attempt++) {
    const content = await chat(messages, 16_000, 'think');
    const edited = applyEdits(code, content);
    const next = edited ? edited.code : extractCode(content);
    let problems = edited?.problems ?? [];
    if (!problems.length && !new RegExp(`^\\s*function\\s+${fn}\\s*\\(`).test(next)) problems = [`The reply has no edits to ${fn}(), nor the whole function.`];
    if (!problems.length && object) { const bad = objectCodeProblem(next, fn); if (bad) problems = [bad]; }
    // The style with it, so the new state draws on its own and every drawn scene calling the thing still runs.
    const style = problems.length ? '' : object
      ? withObjects(look.style, lib.objects.filter(o => look.objects?.includes(o.name)).map(o => o.name === fn ? { ...o, code: next } : o))
      : placeHelper(look.style, fn, thing.name, next).style ?? '';
    if (!problems.length && !style) problems = ['It could not be put in the style.'];
    if (!problems.length) problems = [
      ...checkAnimaticCode(style, stateSpecimen(thing.helper!, name), 'cut', 2, [0, 1, 2]).errors.map(e => `In "${name}": ${e}`),
      ...drawn.filter(s => callsHelper(look.scenes[s.id].code, thing.helper!)).flatMap(s => {
        const d = durationOf(s), transition = transitionOf(s, look.staging === 'free' ? look.direction?.scenes[s.id] : undefined);
        return checkAnimaticCode(style, look.scenes[s.id].code, transition, d, probeTimes(d, beatsOf(s).map(([t]) => t))).errors.slice(0, 1).map(e => `${s.title} calls it and now fails: ${e}`);
      }),
    ];
    // Kept in the library: what it checks again (on its own, in every scene calling it) is sent back like the rest.
    if (!problems.length && object) {
      try { await keepObject(board, look.id, { name: fn, code: next, note: `Added the state "${name}": ${means.slice(0, 200)}` }); }
      catch (e) { problems = [(e as Error).message]; }
    }
    if (!problems.length) {
      await updateStoryboard(board, d => {
        if (!d) throw new Error(`The storyboard "${board}" is gone.`);
        return { ...d, looks2d: d.looks2d!.map(l => {
          if (l.id !== look.id) return l;
          const direction = l.direction && { ...l.direction, vocabulary: l.direction.vocabulary.map(v => v.entity === thing.entity ? { ...v, states: { ...(v.states ?? {}), [name]: means } } : v) };
          if (object) return { ...l, ...(direction && { direction }) };
          const placed = placeHelper(l.style, fn, thing.name, next);
          if (!placed.style) throw new Error(placed.errors.join(' '));
          return { ...l, style: placed.style, ...(direction && { direction }), earlierStyles: [{ style: l.style, at: Date.now(), thing: thing.entity, change: `Added the state "${name}" to ${thing.name}` }, ...(l.earlierStyles ?? [])].slice(0, 8) };
        }) };
      });
      return fn;
    }
    if (attempt >= REPAIRS) throw new Error(problems.slice(0, 2).join(' '));
    messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `That could not be used:\n${problems.slice(0, 6).map(p => `- ${p}`).join('\n')}\n\nReply with all the edits again, fixed, against the function as it was first shown.` }];
  }
}
