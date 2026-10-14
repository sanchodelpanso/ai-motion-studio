// Lifting the objects out of a canvas 2D look's scenes into the look library (src/storyboard/canvas-objects.ts), in the
// API process so it carries on when the page closes. First a model reads the scenes picked and writes the things they
// draw as library functions, each checked in the sandbox on its own; they are saved to the library and copied into the
// board look's style. Then each scene is rewritten to call them, checked, and saved, its previous code kept to put
// back. A scene that cannot be rewritten keeps its code, which still runs.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { ANIMATIC_KIT, extractCode, repairCodePrompt, transitionOf } from '../src/storyboard/animatic.ts';
import {
  MAX_OBJECT_CODE, OBJECTS_SYSTEM, definedIn, findPrompt, paramsOf, readFound, revisePrompt, rewritePrompt, specimenCode, withObjects, withoutObjects,
  type CanvasObject, type ObjectProposal, type ReviseRequest, type Found, type ObjectLibrary, type Reused, type ObjectsDone, type ObjectsJob, type ObjectsRequest,
} from '../src/storyboard/canvas-objects.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { beatsOf, durationOf, earlierDrawings, type Look2DScene, type StoryboardDoc } from '../src/storyboard/types.ts';
import { checkAnimaticCode, probeTimes } from './animatic-check.ts';
import { during } from './activity.ts';
import { hold } from './busy.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { explainFailure } from './limits.ts';
import { look2DJobStatus } from './look2d-job.ts';
import { DATA_ROOT } from './scene-store.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';

export const OBJECTS_DIR = path.join(DATA_ROOT, 'library', 'objects');
/** Replies sent back with what failed before a piece is given up on. */
const REPAIRS = 2;
/** Scene code read in one find call, in characters: about 40k tokens. */
const FIND_BATCH = 150_000;
const AT_ONCE = 3;
const LOG_LINES = 60;

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const LOOK_NAME = /^[a-z0-9][a-z0-9-]{0,80}$/;

function clientFor(engine: ObjectsRequest['engine'], effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort);
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort, false);
  if (engine === 'gemini') return new NodeGeminiClient(false);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

// The library: one file per library look, written whole, one write at a time.
const libraryFile = (look: string) => {
  if (!LOOK_NAME.test(look)) throw fail(400, `Invalid library look "${look}".`);
  return path.join(OBJECTS_DIR, `${look}.json`);
};
export async function readObjects(look: string): Promise<ObjectLibrary> {
  try { return JSON.parse(await readFile(libraryFile(look), 'utf8')) as ObjectLibrary; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { look, objects: [] }; throw e; }
}
let writing: Promise<unknown> = Promise.resolve();
function addObjects(look: string, objects: CanvasObject[]): Promise<ObjectLibrary> {
  const run = writing.then(async () => {
    const lib = await readObjects(look), file = libraryFile(look), tmp = `${file}.${process.pid}.tmp`;
    const next = { look, objects: [...lib.objects.filter(o => !objects.some(n => n.name === o.name)), ...objects] };
    await mkdir(OBJECTS_DIR, { recursive: true });
    await writeFile(tmp, `${JSON.stringify(next, null, 2)}\n`);
    await rename(tmp, file);
    return next;
  });
  writing = run.catch(() => undefined);
  return run;
}

/**
 * Copy the library's objects into a board look's style: the ones named (with what it has already), or all of them.
 * The block is written from the library each time, so an object changed there arrives here too.
 */
export async function syncObjects(board: string, lookId: string, names?: string[]): Promise<StoryboardDoc> {
  const doc = await readStoryboard(board), look = doc.looks2d?.find(l => l.id === lookId);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (!look.library) throw fail(409, 'Only a look from the look library has library objects.');
  const lib = await readObjects(look.library.look), want = new Set([...(look.objects ?? []), ...(names ?? lib.objects.map(o => o.name))]);
  const objects = lib.objects.filter(o => want.has(o.name));
  return (await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    return { ...d, looks2d: d.looks2d!.map(l => l.id !== lookId ? l : { ...l, style: withObjects(l.style, objects), ...(objects.length ? { objects: objects.map(o => o.name) } : { objects: undefined }) }) };
  })).doc;
}

interface Live extends ObjectsJob { controller: AbortController }
const jobs = new Map<string, Live>();
const lasts = new Map<string, ObjectsDone>();
const publicJob = ({ controller: _, ...j }: Live): ObjectsJob => ({ ...j, scenes: [...j.scenes], found: [...j.found], done: [...j.done], failed: [...j.failed], log: [...j.log] });

export const objectsJobStatus = (board: string) => {
  const job = jobs.get(board);
  return { job: job ? publicJob(job) : null, last: lasts.get(board) ?? null };
};
export function cancelObjectsJob(board: string) {
  const job = jobs.get(board);
  if (!job) return false;
  job.controller.abort();
  return true;
}
/** Whether objects are being lifted out of this look: a 2D run waits for it. */
export const objectsBusy = (board: string, look: string) => jobs.get(board)?.look === look;

/** `client` stands in for the engine in tests. */
export async function startObjectsJob(board: string, input: ObjectsRequest, client: ChatClient = clientFor(input.engine, input.effort)): Promise<ObjectsJob> {
  if (jobs.has(board)) throw fail(409, 'Objects are already being lifted out of this storyboard. Wait for it or stop it.');
  const doc = await readStoryboard(board), look = doc.looks2d?.find(l => l.id === input.look);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (look.graph) throw fail(409, 'A scene graph look keeps its objects already: see them in Objects.');
  if (!look.library) throw fail(409, 'Objects go to the look library under the library look this one came from; this look did not come from one.');
  if (look2DJobStatus(board).jobs.some(j => j.look === look.id)) throw fail(409, 'That look is being drawn. Wait for it, or stop it, first.');
  const scenes = doc.scenes.filter(s => input.scenes.includes(s.id) && look.scenes[s.id]?.code.trim()).map(s => s.id);
  if (!scenes.length) throw fail(400, 'Pick scenes drawn in this look.');
  const libraryLook = look.library.look;
  const current: Live = { id: newId(), board, look: look.id, started: Date.now(), phase: 'find', scenes, found: [], done: [], failed: [], log: [], controller: new AbortController() };
  jobs.set(board, current);
  lasts.delete(board);
  const signal = current.controller.signal;
  const say = (text: string, tone?: 'ok' | 'warn' | 'error') => { current.log = [...current.log, { at: Date.now(), text, ...(tone && { tone }) }].slice(-LOG_LINES); };
  const chat = async (messages: ChatMessage[], numPredict: number) => {
    const reply = await client.chat({ model: input.model, messages, signal, temperature: 0.2, numCtx: 131_072, numPredict });
    current.cost = (current.cost ?? 0) + (reply.cost ?? 0);
    return reply.content;
  };
  const finish = (done: Pick<ObjectsDone, 'ok' | 'error'>) => {
    lasts.set(board, { id: current.id, board, found: current.found, done: current.done, failed: current.failed, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, ...(current.cost && { cost: current.cost }), ...done });
    jobs.delete(board);
  };

  const run = async () => {
    // Phase one: what the scenes draw, as library functions, a batch of scenes a call.
    const lib = await readObjects(libraryLook);
    const base = look.style, styleNames = [...new Set([...definedIn(ANIMATIC_KIT), ...definedIn(base)])];
    const taken = new Set([...styleNames, ...lib.objects.map(o => o.name)]);
    const batches: string[][] = [];
    for (const id of scenes) {
      const last = batches.at(-1), size = (b: string[]) => b.reduce((n, s) => n + look.scenes[s].code.length, 0);
      if (last && size(last) + look.scenes[id].code.length <= FIND_BATCH) last.push(id); else batches.push([id]);
    }
    const kept: CanvasObject[] = [], uses = new Map<string, Set<string>>();
    // Library objects that scenes still draw themselves (a scene a run before could not rewrite, say).
    const reused = new Map<string, Set<string>>(), existing = new Set(lib.objects.map(o => o.name));
    // A scene with its own function of that name draws it itself, whatever it calls.
    const calls = (code: string, name: string) => new RegExp(`(^|[^\\w.$])${name}\\s*\\(`).test(code) && !new RegExp(`function\\s+${name}\\s*\\(`).test(code);
    const scn = (id: string) => `SC ${String(doc.scenes.findIndex(s => s.id === id) + 1).padStart(2, '0')}`;
    for (const [k, batch] of batches.entries()) {
      say(`Reading ${batch.length} scene${batch.length === 1 ? '' : 's'} for objects${batches.length > 1 ? ` (part ${k + 1} of ${batches.length})` : ''}…`);
      let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: findPrompt({
        lookName: look.name, notes: look.notes, styleNames, library: lib.objects, found: kept,
        entities: (doc.entities ?? []).map(e => ({ id: e.id, name: e.name, means: e.means })),
        scenes: batch.map(id => ({ id, title: doc.scenes.find(s => s.id === id)!.title, code: look.scenes[id].code })),
      }) }];
      for (let attempt = 0; ; attempt++) {
        const content = await chat(messages, 32_000);
        let found: Found[] = [], again: Reused[] = [], problems: string[] = [];
        try { ({ found, reused: again, dropped: problems } = readFound(extractJson(content), new Set([...taken, ...kept.map(o => o.name)]), batch, existing)); }
        catch (e) { problems = [`The reply is not JSON: ${(e as Error).message}`]; }
        // Each one must compile on the style with the others and draw on its own with its defaults.
        const good: Found[] = [];
        for (const f of found) {
          const style = withObjects(base, [...lib.objects, ...kept, ...good.map(g => ({ ...g.object, from: { board, look: look.id, scenes: g.scenes }, at: 0 })), { ...f.object, from: { board, look: look.id, scenes: [] }, at: 0 }]);
          const { errors } = checkAnimaticCode(style, specimenCode(f.object.name), 'cut', 1, [0, 1]);
          if (errors.length) problems.push(`${f.object.name} does not draw on its own: ${errors.slice(0, 2).join(' ')}`); else good.push(f);
        }
        for (const g of good) { kept.push({ ...g.object, from: { board, look: look.id, scenes: g.scenes }, at: Date.now() }); uses.set(g.object.name, new Set(g.scenes)); }
        if (good.length) say(`Found ${good.map(g => g.object.name).join(', ')}.`, 'ok');
        // Checked before any call: a scene that already calls the object has nothing to rewrite for it.
        for (const r of again) for (const id of r.scenes) if (!calls(look.scenes[id].code, r.name)) reused.set(r.name, new Set([...(reused.get(r.name) ?? []), id]));
        const broken = problems.filter(p => / does not draw on its own|not JSON|no "objects"/.test(p));
        if (!broken.length || attempt >= REPAIRS) { if (broken.length) say(`Left out: ${broken.slice(0, 3).join(' ')}`, 'warn'); break; }
        messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `These could not be used:\n${broken.map(p => `- ${p}`).join('\n')}\n\nReply with the whole JSON object again: the objects kept as they were, the broken ones fixed or left out.` }];
        kept.splice(kept.length - good.length, good.length);
      }
      if (signal.aborted) throw new Error('Stopped.');
    }
    if (reused.size) say(`Still drawn by hand: ${[...reused].map(([n, ids]) => `${n} in ${[...ids].map(scn).join(', ')}`).join('; ')}.`);
    if (!kept.length && !reused.size) { say('No object worth lifting out was found, and every scene calls the ones the library has.', 'warn'); return; }

    // Saved to the library, and copied into this look's style beside what it has.
    if (kept.length) {
      await addObjects(libraryLook, kept);
      current.found = kept.map(o => o.name);
      say(`${kept.length} object${kept.length === 1 ? '' : 's'} saved to the library look ${libraryLook}.`, 'ok');
    }
    const synced = await syncObjects(board, look.id, [...kept.map(o => o.name), ...reused.keys()]);
    const style = synced.looks2d!.find(l => l.id === look.id)!.style;

    // Phase two: each scene that draws one, rewritten to call it.
    current.phase = 'rewrite';
    const all = [...lib.objects, ...kept];
    const todo = scenes.filter(id => kept.some(o => uses.get(o.name)?.has(id)) || [...reused.values()].some(ids => ids.has(id)));
    for (const id of scenes.filter(s => !todo.includes(s))) say(`${scn(id)} draws none of them: left as it is.`);
    const queue = [...todo];
    const one = async (id: string) => {
      const index = doc.scenes.findIndex(s => s.id === id), scene = doc.scenes[index], was = look.scenes[id], d = durationOf(scene);
      const objects = all.filter(o => uses.get(o.name)?.has(id) || reused.get(o.name)?.has(id) || (!kept.includes(o) && new RegExp(`\\b${o.name}\\b`).test(was.code)));
      const transition = transitionOf(scene, look.staging === 'free' ? look.direction?.scenes[id] : undefined);
      let messages: ChatMessage[] = [{ role: 'system', content: OBJECTS_SYSTEM }, { role: 'user', content: rewritePrompt({ title: scene.title, code: was.code, objects }) }];
      for (let attempt = 0; ; attempt++) {
        const content = await chat(messages, Math.max(12_000, Math.ceil(was.code.length / 2)));
        const code = extractCode(content);
        const { errors, warnings } = code ? checkAnimaticCode(style, code, transition, d, probeTimes(d, beatsOf(scene).map(([t]) => t))) : { errors: ['The reply has no code in it.'], warnings: [] };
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
        messages = [...messages, { role: 'assistant', content }, { role: 'user', content: repairCodePrompt([...errors, ...warnings]) }];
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
    if (signal.aborted) throw new Error('Stopped.');
  };

  hold(during(board, `Lifting objects out of ${scenes.length} scene${scenes.length === 1 ? '' : 's'} into the library`, run)
    .then(() => finish({ ok: true }))
    .catch(e => finish({ ok: false, error: signal.aborted ? 'Stopped.' : explainFailure((e as Error).message) })));
  return publicJob(current);
}

// Revising one object from the creator's note: proposed first, kept or dropped by the creator. A version kept goes to
// the library (the one it replaces joins its earlier versions) and into this board's style; other boards in the look
// take it with Update from the library.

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
  if (!new RegExp(`^\\s*function\\s+${p.name}\\s*\\(`).test(code) || code.length > MAX_OBJECT_CODE) throw fail(400, `Keep one function declaration named ${p.name}.`);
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
