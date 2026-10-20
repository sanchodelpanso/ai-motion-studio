// Revising one object from the creator's note: proposed first, kept or dropped by the creator. A version kept goes to
// the library (the one it replaces joins its earlier versions) and into this board's style; other boards in the look
// take it with Update from the library.
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import { ANIMATIC_KIT, extractCode, transitionOf } from '../../src/storyboard/animatic.ts';
import { MAX_OBJECT_CODE, OBJECTS_SYSTEM, objectCodeProblem, definedIn, paramsOf, revisePrompt, specimenCode, withObjects, withoutObjects, type CanvasObject, type ObjectProposal, type ReviseRequest } from '../../src/storyboard/canvas-objects.ts';
import { beatsOf, durationOf, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { checkAnimaticCode, probeTimes } from '../animatic-check.ts';
import { explainFailure } from '../limits.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { fail } from '../http.ts';
import { REPAIRS, clientFor } from './runs.ts';
import { addObjects, readObjects, syncObjects } from './library.ts';

/** The board look's style with `object` in place of the library's version of it. */
async function styleWith(board: string, lookId: string, object?: Pick<CanvasObject, 'name' | 'code' | 'params'>) {
  const doc = await readStoryboard(board), look = doc.looks2d?.find(l => l.id === lookId);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (!look.library) throw fail(409, 'Only a look from the look library has library objects.');
  const lib = await readObjects(look.library.look), had = lib.objects.find(o => o.name === object?.name);
  if (object && !had) throw fail(404, `There is no object "${object.name}" in the library look ${look.library.look}.`);
  const on = lib.objects.filter(o => look.objects?.includes(o.name) || o.name === object?.name).map(o => o.name === object?.name ? { ...o, ...object } : o);
  return { doc, look, lib, had: had!, style: withObjects(look.style, on) };
}

/** What stops a version of an object: it does not draw on its own, or a scene calling it no longer runs. */
function objectProblems(doc: StoryboardDoc, look: NonNullable<StoryboardDoc['looks2d']>[number], style: string, name: string): string[] {
  const own = checkAnimaticCode(style, specimenCode(name), 'cut', 1, [0, 1]).errors.map(e => `On its own: ${e}`);
  const callers = doc.scenes.flatMap((scene, i) => {
    const code = look.scenes[scene.id]?.code;
    if (!code || !new RegExp(`(^|[^\\w.$])${name}\\s*\\(`).test(code)) return [];
    const d = durationOf(scene), transition = transitionOf(scene, look.staging === 'free' ? look.direction?.scenes[scene.id] : undefined);
    return checkAnimaticCode(style, code, transition, d, probeTimes(d, beatsOf(scene).map(([t]) => t))).errors.slice(0, 1).map(e => `Scene ${i + 1} (${scene.title}) calls it and now fails: ${e}`);
  });
  return [...own, ...callers];
}

export async function reviseObject(board: string, input: ReviseRequest, client: ChatClient = clientFor(input.engine, input.effort)): Promise<ObjectProposal> {
  if (!input.note.trim()) throw fail(400, 'Say what to change.');
  const { doc, look, had } = await styleWith(board, input.look, { name: input.name, code: '', params: '' });
  const styleNames = [...new Set([...definedIn(ANIMATIC_KIT), ...definedIn(withoutObjects(look.style))])];
  // How scenes call it: one line each, a dozen at most.
  const calls = [...new Set(doc.scenes.flatMap(s => (look.scenes[s.id]?.code ?? '').split('\n').filter(l => new RegExp(`(^|[^\\w.$])${input.name}\\s*\\(`).test(l)).map(l => l.trim().slice(0, 200))))].slice(0, 12);
  const picture = input.picture && input.engine !== 'ollama' ? /^data:image\/(?:png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(input.picture)?.[1] : undefined;
  let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: revisePrompt({ lookName: look.name, notes: look.notes, styleNames, object: had, calls, note: input.note, picture: !!picture }), ...(picture && { images: [picture] }) }];
  let cost = 0;
  try {
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: input.model, messages, temperature: 0.3, numCtx: 65_536, numPredict: 16_000 });
      cost += reply.cost ?? 0;
      const code = extractCode(reply.content).trim();
      const named = new RegExp(`^\\s*function\\s+${input.name}\\s*\\(`).test(code) && code.length <= MAX_OBJECT_CODE;
      const params = paramsOf(code, input.name);
      const problems = named ? objectProblems(doc, look, (await styleWith(board, input.look, { name: input.name, code, params })).style, input.name) : [`Reply with one function declaration named ${input.name}.`];
      if (!problems.length) return { name: input.name, code, params, note: input.note.trim(), ...(cost && { cost }) };
      if (attempt >= REPAIRS) throw fail(422, `The revision could not be used: ${problems.slice(0, 3).join(' ')}`);
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: `That could not be used:\n${problems.slice(0, 8).map(p => `- ${p}`).join('\n')}\n\nReply with the whole corrected function, nothing else.` }];
    }
  } catch (e) {
    const err = e as Error & { status?: number };
    throw Object.assign(new Error(explainFailure(err.message)), { status: err.status ?? 502 });
  }
}

/** Keep a version of an object, checked again: the library's version joins its earlier ones, and this board takes it. */
export async function keepObject(board: string, lookId: string, p: Pick<ObjectProposal, 'name' | 'code' | 'note'>): Promise<StoryboardDoc> {
  const code = p.code.trim(), params = paramsOf(code, p.name);
  const bad = objectCodeProblem(code, p.name);
  if (bad) throw fail(400, bad);
  const { doc, look, had, style } = await styleWith(board, lookId, { name: p.name, code, params });
  const problems = objectProblems(doc, look, style, p.name);
  if (problems.length) throw fail(422, problems.slice(0, 3).join(' '));
  await addObjects(look.library!.look, [{ ...had, code, params, at: Date.now(), ...(p.note && { note: p.note }),
    earlier: [{ code: had.code, params: had.params, at: had.at, ...(had.note && { note: had.note }) }, ...(had.earlier ?? [])].slice(0, 8) }]);
  return syncObjects(board, lookId, [p.name]);
}

/** Put the version before back; the one it replaces becomes the version to go back to. */
export async function putBackObject(board: string, lookId: string, name: string): Promise<StoryboardDoc> {
  const { look, had } = await styleWith(board, lookId, { name, code: '', params: '' });
  const [back, ...rest] = had.earlier ?? [];
  if (!back) throw fail(404, `"${name}" has no earlier version to put back.`);
  const { doc, style } = await styleWith(board, lookId, { name, code: back.code, params: back.params });
  const problems = objectProblems(doc, look, style, name);
  if (problems.length) throw fail(422, `The earlier version no longer fits the scenes that call it: ${problems.slice(0, 2).join(' ')}`);
  await addObjects(look.library!.look, [{ ...had, code: back.code, params: back.params, at: Date.now(), note: 'Put back the version before.',
    earlier: [{ code: had.code, params: had.params, at: had.at, ...(had.note && { note: had.note }) }, ...rest].slice(0, 8) }]);
  return syncObjects(board, lookId, [name]);
}
