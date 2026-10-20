// Analyze: a model reads the scenes picked, or the style's own helpers, and names the things they draw and the code
// that draws each. Nothing is written to the library: the candidates go to the review.
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import { ANIMATIC_KIT } from '../../src/storyboard/animatic.ts';
import { OBJECTS_SYSTEM, analyzePrompt, stylePrompt, videoHelpers, definedIn, readCandidates, type Candidate, type ObjectsJob, type ObjectsRequest } from '../../src/storyboard/canvas-objects.ts';
import { extractJson } from '../../src/storyboard/generate.ts';
import { fail } from '../http.ts';
import { FIND_BATCH, REPAIRS, baseNames, clientFor, launch, lookFor } from './runs.ts';
import { changeReview } from './review.ts';
import { readObjects } from './library.ts';

/** Scenes in groups whose code is read in one call. */
function batched(ids: string[], size: (id: string) => number): string[][] {
  const batches: string[][] = [];
  for (const id of ids) {
    const last = batches.at(-1);
    if (last && last.reduce((n, s) => n + size(s), 0) + size(id) <= FIND_BATCH) last.push(id); else batches.push([id]);
  }
  return batches;
}

/**
 * Step one: a model names the things these scenes draw and the code that draws each. Written nowhere but the review,
 * for the page to measure and the creator to go through. `client` stands in for the engine in tests.
 */
export async function startAnalyzeJob(board: string, input: ObjectsRequest, client: ChatClient = clientFor(input.engine, input.effort)): Promise<ObjectsJob> {
  const ready = await lookFor(board, input.look), { doc, look, libraryLook } = ready;
  if (input.from === 'style') return analyzeStyle(board, ready, input, client);
  const scenes = doc.scenes.filter(s => input.scenes.includes(s.id) && look.scenes[s.id]?.code.trim()).map(s => s.id);
  if (!scenes.length) throw fail(400, 'Pick scenes drawn in this look.');
  return launch('analyze', board, ready, scenes, input, client, `Reading ${scenes.length} scene${scenes.length === 1 ? '' : 's'} for objects`, async ({ current, say, chat, signal }) => {
    const lib = await readObjects(libraryLook), base = look.style, styleNames = [...new Set([...definedIn(ANIMATIC_KIT), ...definedIn(base)])];
    const taken = new Set([...styleNames, ...lib.objects.map(o => o.name)]), inLibrary = new Set(lib.objects.map(o => o.name));
    const sources = Object.fromEntries(scenes.map(id => [id, { code: look.scenes[id].code, style: base }]));
    const own = await baseNames(look.library!);
    const batches = batched(scenes, id => look.scenes[id].code.length), named: Candidate[] = [];
    for (const [k, batch] of batches.entries()) {
      say(`Reading ${batch.length} scene${batch.length === 1 ? '' : 's'} for objects${batches.length > 1 ? ` (part ${k + 1} of ${batches.length})` : ''}…`);
      let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: analyzePrompt({
        lookName: look.name, notes: look.notes, styleNames, library: lib.objects,
        entities: (doc.entities ?? []).map(e => ({ id: e.id, name: e.name, means: e.means })),
        scenes: batch.map(id => ({ id, title: doc.scenes.find(s => s.id === id)!.title, code: look.scenes[id].code, style: base, helpers: videoHelpers(look.scenes[id].code, base, own) })),
      }) }];
      for (let attempt = 0; ; attempt++) {
        const content = await chat(messages, 16_000);
        let read: ReturnType<typeof readCandidates>, broken = '';
        try { read = readCandidates(extractJson(content), { scenes: Object.fromEntries(batch.map(id => [id, sources[id]])), taken, library: inLibrary }); if (/no "candidates" list/.test(read.dropped[0] ?? '')) broken = read.dropped[0]; }
        catch (e) { read = { candidates: [], dropped: [] }; broken = `The reply is not JSON: ${(e as Error).message}`; }
        if (!broken || attempt >= REPAIRS) {
          named.push(...read.candidates);
          if (read.candidates.length) say(`Named ${[...new Set(read.candidates.map(c => c.name))].join(', ')}.`, 'ok');
          if (broken) say(`Left out: ${broken}`, 'warn');
          else if (read.dropped.length) say(`Left out: ${read.dropped.slice(0, 3).join(' ')}`, 'warn');
          break;
        }
        messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `That could not be used: ${broken}\n\nReply with the whole JSON object again.` }];
      }
      if (signal.aborted) throw new Error('Stopped.');
    }
    const candidates = named.map((c, i) => ({ ...c, id: `c${i + 1}` }));
    await changeReview(board, look.id, () => ({ board, look: look.id, run: current.id, at: Date.now(), scenes, sceneAt: Object.fromEntries(scenes.map(id => [id, look.scenes[id].at])), candidates }));
    current.found = [...new Set(candidates.map(c => c.name))];
    say(candidates.length ? `${candidates.length} candidate${candidates.length === 1 ? '' : 's'} to review: nothing is written to the library until you approve them.` : 'No object worth lifting out was found.', candidates.length ? 'ok' : 'warn');
  });
}

/**
 * Step one, from the style: the helpers written into the board's style for this video (not the look's base style,
 * not library objects) that scenes call, read for the things they draw. Each candidate is shown in the first scene
 * that calls its helper; extracted, the helper hands its calls to the object, and no scene is rewritten.
 */
async function analyzeStyle(board: string, ready: Awaited<ReturnType<typeof lookFor>>, input: ObjectsRequest, client: ChatClient): Promise<ObjectsJob> {
  const { doc, look, libraryLook } = ready;
  const own = await baseNames(look.library!), drawn = doc.scenes.filter(s => look.scenes[s.id]?.code.trim()).map(s => s.id);
  const callers = (name: string) => drawn.filter(id => new RegExp(`(^|[^\\w.$])${name}\\s*\\(`).test(look.scenes[id].code));
  const helpers = videoHelpers(drawn.map(id => look.scenes[id].code).join('\n'), look.style, own, 4000).map(h => ({ ...h, callers: callers(h.name) })).filter(h => h.callers.length);
  if (!helpers.length) throw fail(400, 'The style has no helpers of its own that the scenes call: nothing to read.');
  const scenes = drawn.filter(id => helpers.some(h => h.callers.includes(id)));
  return launch('analyze', board, ready, scenes, input, client, `Reading the style's ${helpers.length} own helpers for objects`, async ({ current, say, chat }) => {
    const lib = await readObjects(libraryLook), styleNames = [...new Set([...definedIn(ANIMATIC_KIT), ...definedIn(look.style)])];
    const taken = new Set([...styleNames, ...lib.objects.map(o => o.name)]), inLibrary = new Set(lib.objects.map(o => o.name));
    say(`Reading the ${helpers.length} helpers written into the style for this video…`);
    let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: stylePrompt({
      lookName: look.name, notes: look.notes, styleNames, library: lib.objects,
      entities: (doc.entities ?? []).map(e => ({ id: e.id, name: e.name, means: e.means })),
      helpers: helpers.map(h => ({ name: h.name, code: h.code, scenes: h.callers.length })),
    }) }];
    let named: Candidate[] = [];
    for (let attempt = 0; ; attempt++) {
      const content = await chat(messages, 16_000);
      let broken = '', list: Record<string, unknown>[] = [];
      try { const raw = (extractJson(content) as { candidates?: unknown })?.candidates; if (Array.isArray(raw)) list = raw as Record<string, unknown>[]; else broken = 'The reply has no "candidates" list.'; }
      catch (e) { broken = `The reply is not JSON: ${(e as Error).message}`; }
      if (!broken || attempt >= REPAIRS) {
        // Each in the first scene that calls its helper, pointing at it.
        const read = readCandidates({ candidates: list.map(x => ({ ...x, scene: helpers.find(h => h.name === x.helper)?.callers[0] ?? '', at: { fn: String(x.helper ?? '') } })) },
          { scenes: Object.fromEntries(scenes.map(id => [id, { code: look.scenes[id].code, style: look.style }])), taken, library: inLibrary });
        named = read.candidates;
        if (named.length) say(`Named ${named.map(c => `${c.name} (${c.at.fn})`).join(', ')}.`, 'ok');
        if (broken || read.dropped.length) say(`Left out: ${broken || read.dropped.slice(0, 3).join(' ')}`, 'warn');
        break;
      }
      messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `That could not be used: ${broken}\n\nReply with the whole JSON object again.` }];
    }
    const candidates = named.map((c, i) => ({ ...c, id: `c${i + 1}` }));
    await changeReview(board, look.id, () => ({ board, look: look.id, run: current.id, at: Date.now(), scenes, sceneAt: Object.fromEntries(scenes.map(id => [id, look.scenes[id].at])), candidates }));
    current.found = [...new Set(candidates.map(c => c.name))];
    say(candidates.length ? `${candidates.length} object${candidates.length === 1 ? '' : 's'} in the style to review: nothing is written to the library until you approve them.` : 'No helper of the style draws an object.', candidates.length ? 'ok' : 'warn');
  });
}
