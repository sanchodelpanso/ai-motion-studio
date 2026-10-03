// Runs on the look library, in the dev server so they carry on when the page closes: proposing a version's
// showcase (its parts and ten applications, one text call), and drawing it in 2D (the style once, then each
// application, a few at a time, each checked in the sandbox and sent back until it runs, and saved as soon as it
// does). One run per look at a time.
//
// A drawn version is kept as it is. Iterating on it makes the next version: the style is redone with what the
// director asked and every application revised from its own code, keeping its blocking, so versions compare
// like for like; an application with a note of its own is revised with that note too.
import { ANIMATIC_SYSTEM, extractCode, repairCodePrompt, scenePrompt, stylePrompt, transitionOf } from '../src/storyboard/animatic.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { beatsOf, durationOf } from '../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { SHOWCASE_SIZE, normalizeApplications, showcaseDoc, specOf, type LibraryLook, type LookApplication, type LookJob, type LookJobDone, type LookJobStatus, type LookRunRequest, type LookSketch, type LookVersion } from '../src/looks/library.ts';
import { addPrompt, addSystem, proposePrompt, proposeSystem } from '../src/looks/propose.ts';
import { checkAnimaticCode, probeTimes, type CodeCheck } from './animatic-check.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { updateLibraryLook, versionOf } from './look-library-store.ts';
import { readRef } from './shot-agent.ts';
import { hold } from './busy.ts';

/** Replies sent back with what failed before an application is given up on. */
const REPAIRS = 2;
/** Look references an application being drawn sees; the style sees them all. */
const APP_REFS = 2;
const AT_ONCE: Record<string, number> = { claude: 3, codex: 3, ollama: 1 };

interface Live extends LookJob { controller: AbortController; cost: number }

const jobs = new Map<string, Live>();
const lasts = new Map<string, LookJobDone>();

const publicJob = ({ controller: _, cost: __, ...j }: Live): LookJob => ({ ...j, todo: [...j.todo], drawing: [...j.drawing], done: [...j.done], failed: [...j.failed] });
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

/** The chat client for an engine; Codex answers JSON when asked to, and code in a fenced block otherwise. */
function clientFor(r: LookRunRequest, json: boolean): ChatClient {
  if (r.engine === 'claude') return new NodeClaudeClient((r.effort ?? 'medium') as ClaudeEffort);
  if (r.engine === 'codex') return new NodeCodexClient((r.effort ?? 'medium') as CodexEffort, json);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

function begin(look: LibraryLook, version: string, kind: LookJob['kind'], r: LookRunRequest): Live {
  if (jobs.has(look.id)) throw fail(409, `"${look.name}" is already being worked on. Wait for it or stop it.`);
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, look: look.id, version, kind, engine: r.engine, model: r.model,
    started: Date.now(), phase: kind === 'sketch' ? 'style' : 'thinking', todo: [], drawing: [], done: [], failed: [], controller: new AbortController(), cost: 0,
  };
  jobs.set(look.id, current);
  lasts.delete(look.id);
  return current;
}

function end(current: Live, done: { ok: boolean; error?: string; suggestion?: LookApplication }) {
  lasts.set(current.look, {
    id: current.id, look: current.look, version: current.version, kind: current.kind, seconds: (Date.now() - current.started) / 1000,
    ...(current.cost && { cost: current.cost }), ...done,
  });
  jobs.delete(current.look);
}

const pictures = async (refs: string[]) => (await Promise.all(refs.map(readRef))).filter(r => r !== null);

export interface ProposeInput extends LookRunRequest { look: LibraryLook; version: string; ask?: string; keep?: string[]; topics?: boolean; client?: ChatClient }

/** Plan a draft version's showcase: its spec and its applications, around the ones the director keeps. */
export function startPropose(input: ProposeInput): LookJob {
  const { look } = input, v = versionOf(look, input.version);
  if (v.sketch) throw fail(409, `${v.id} is drawn and kept as it is: make a new version from it to change its applications.`);
  const kept = v.applications.filter(a => input.keep?.includes(a.id));
  const current = begin(look, v.id, 'propose', input);
  const client = input.client ?? clientFor(input, true);

  hold((async () => {
    const refs = await pictures(v.refs);
    const messages: ChatMessage[] = [
      { role: 'system', content: proposeSystem(!!input.topics) },
      { role: 'user', content: proposePrompt({ name: look.name, notes: v.notes, pictures: refs.length, ask: input.ask, keep: kept, topics: input.topics }), ...(refs.length && { images: refs.map(r => r.bytes.toString('base64')) }) },
    ];
    for (let attempt = 1; attempt <= 2; attempt++) {
      Object.assign(current, { phase: 'thinking' });
      const reply = await client.chat({
        model: input.model, messages, signal: current.controller.signal, temperature: 0.9, numCtx: 16_384, numPredict: 6_000,
        onStatus: s => { current.phase = s === 'writing' ? 'writing' : 'thinking'; },
        onToken: () => { current.phase = 'writing'; },
      });
      current.cost += reply.cost ?? 0;
      let problem: string;
      try {
        const raw = extractJson(reply.content);
        const made = normalizeApplications(raw, kept.map(a => a.id)).slice(0, SHOWCASE_SIZE - kept.length), spec = specOf(raw);
        if (made.length) {
          await updateLibraryLook(look.id, l => ({
            ...l, versions: l.versions.map(x => x.id !== v.id ? x : { ...x, applications: [...kept, ...made], ...(spec && { spec }) }),
          }));
          return end(current, { ok: true });
        }
        problem = 'It has no applications with a title and a brief.';
      } catch (e) {
        problem = (e as Error).message;
      }
      if (attempt === 2) throw new Error(`The applications could not be used: ${problem}`);
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${problem} Reply again with JSON only, as asked.` });
    }
  })().catch(e => end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message })));
  return publicJob(current);
}

export interface AddInput extends LookRunRequest {
  look: LibraryLook;
  version: string;
  domain: string;
  perspective?: string;
  ask?: string;
  /** The application to add as it is (a suggestion the director kept, maybe edited): nothing is planned. */
  app?: LookApplication;
  /** Only plan it: nothing is saved, and the run ends with it as its suggestion. */
  suggest?: boolean;
  /** The version was made for this run from a drawn one: removed again if nothing is added to it. */
  branched?: boolean;
  client?: ChatClient;
}

/**
 * One more application of a version, from the domain asked for: planned around the ones it has (or given), and
 * added. A version with a drawing (one made from a drawn version for this) then draws just the new one, in the
 * style it has. A suggestion is planned the same way and only handed back.
 */
export function startAdd(input: AddInput): LookJob {
  const { look } = input, v = versionOf(look, input.version);
  const current = begin(look, v.id, 'add', input);

  const plan = async (): Promise<LookApplication> => {
    const client = input.client ?? clientFor(input, true);
    const refs = await pictures(v.refs);
    const messages: ChatMessage[] = [
      { role: 'system', content: addSystem },
      { role: 'user', content: addPrompt({ name: look.name, notes: v.notes, pictures: refs.length, have: v.applications, domain: input.domain, perspective: input.perspective, ask: input.ask }), ...(refs.length && { images: refs.map(r => r.bytes.toString('base64')) }) },
    ];
    for (let attempt = 1; ; attempt++) {
      current.phase = 'thinking';
      const reply = await client.chat({
        model: input.model, messages, signal: current.controller.signal, temperature: 0.9, numCtx: 16_384, numPredict: 2_000,
        onStatus: s => { current.phase = s === 'writing' ? 'writing' : 'thinking'; },
        onToken: () => { current.phase = 'writing'; },
      });
      current.cost += reply.cost ?? 0;
      let problem: string;
      try {
        const [made] = normalizeApplications(extractJson(reply.content), v.applications.map(a => a.id));
        if (made) return { ...made, domain: input.domain.slice(0, 60), ...(input.perspective && { perspective: input.perspective.slice(0, 60) }) };
        problem = 'It has no application with a title and a brief.';
      } catch (e) {
        problem = (e as Error).message;
      }
      if (attempt === 2) throw new Error(`The application could not be used: ${problem}`);
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${problem} Reply again with JSON only, as asked.` });
    }
  };

  hold((async () => {
    const app = input.app ?? await plan();
    if (input.suggest) return end(current, { ok: true, suggestion: app });
    const saved = await updateLibraryLook(look.id, l => ({
      ...l, versions: l.versions.map(x => x.id !== v.id ? x : { ...x, applications: [...x.applications, ...normalizeApplications([app], x.applications.map(a => a.id))] }),
    }));
    end(current, { ok: true });
    if (versionOf(saved, v.id).sketch) startSketch({ engine: input.engine, model: input.model, ...(input.effort && { effort: input.effort }), look: saved, version: v.id });
  })().catch(async e => {
    if (input.branched) await updateLibraryLook(look.id, l => ({ ...l, versions: l.versions.filter(x => x.id !== v.id) })).catch(() => undefined);
    end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message });
  }));
  return publicJob(current);
}

export interface SketchInput extends LookRunRequest {
  look: LibraryLook;
  version: string;
  /** Draw it afresh: not revised from the drawing of the version it came from. */
  fresh?: boolean;
  client?: ChatClient;
}

/**
 * Draw a draft version's showcase in 2D. A draft made from a drawn version revises that version's drawing: the
 * style redone with what was asked (or in the changed words), and each application from its own code, keeping
 * its blocking. One that is new, or whose plan changed, is drawn afresh.
 */
export function startSketch(input: SketchInput): LookJob {
  const { look } = input, v = versionOf(look, input.version);
  // A drawing that stopped part way carries on with the applications it is missing, on the style it has.
  const resume = !!v.sketch, missing = v.applications.filter(a => !v.sketch?.scenes[a.id]);
  if (resume && !missing.length) throw fail(409, `${v.id} is drawn already: iterate on it to make the next version.`);
  if (!v.applications.length) throw fail(400, 'Plan the applications first.');
  const prev: LookVersion | undefined = v.from && !input.fresh ? look.versions.find(x => x.id === v.from) : undefined;
  const before = prev?.sketch;
  const doc = showcaseDoc(look, v);
  const ask = v.ask?.trim() ?? '';
  const wordsChanged = !!prev && (prev.notes !== v.notes || prev.refs.join() !== v.refs.join());
  // Unchanged since the version it came from: same plan, no note of its own, nothing asked of the whole look.
  const same = (a: LookApplication) => {
    const was = prev?.applications.find(x => x.id === a.id);
    return !!was && was.title === a.title && was.brief === a.brief && was.perspective === a.perspective && JSON.stringify(was.beats) === JSON.stringify(a.beats) && JSON.stringify(was.type ?? []) === JSON.stringify(a.type ?? []);
  };
  const restyle = !resume && (!before || !!ask || wordsChanged);
  const todo = resume ? missing : v.applications.filter(a => restyle || !!a.note || !same(a) || !before?.scenes[a.id]);
  const current = begin(look, v.id, 'sketch', input);
  current.phase = restyle ? 'style' : 'applications';
  current.todo = todo.map(a => a.id);
  const client = input.client ?? clientFor(input, false);
  const meta = { at: Date.now(), engine: input.engine, model: input.model };

  /** Ask for code until it runs: errors are always sent back, warnings while there are repairs left. */
  const write = async (messages: ChatMessage[], check: (code: string) => CodeCheck, numPredict: number) => {
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 32_768, numPredict });
      current.cost += reply.cost ?? 0;
      const code = extractCode(reply.content);
      const { errors, warnings } = code ? check(code) : { errors: ['The reply has no code in it.'], warnings: [] };
      if (!errors.length && (!warnings.length || attempt >= REPAIRS)) return code;
      if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairCodePrompt([...errors, ...warnings]) }];
    }
  };
  const save = (change: (s: LookSketch) => LookSketch) => updateLibraryLook(look.id, l => ({
    ...l, versions: l.versions.map(x => x.id !== v.id ? x : { ...x, sketch: change(x.sketch ?? { style: '', scenes: {}, ...meta }) }),
  }));
  const checkApp = (style: string, code: string, index: number) => {
    const scene = doc.scenes[index], d = durationOf(scene);
    return checkAnimaticCode(style, code, transitionOf(scene), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
  };
  /** The style on its own, and with every application it keeps as it was drawn: they run on it unrevised. */
  const checkStyle = (code: string): CodeCheck => {
    const own = checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]);
    if (!before || own.errors.length) return own;
    const broken = doc.scenes.flatMap((s, i) => {
      const was = before.scenes[s.id];
      const { errors } = was && !todo.some(a => a.id === s.id) ? checkApp(code, was, i) : { errors: [] };
      return errors.length ? [`Application ${s.id}, which runs on this style unrevised, fails with it: ${errors[0]}`] : [];
    });
    return { errors: broken.slice(0, 6), warnings: own.warnings };
  };

  hold((async () => {
    const system: ChatMessage = { role: 'system', content: ANIMATIC_SYSTEM };
    const refs = await pictures(v.refs);
    const images = (n: number) => refs.slice(0, n).map(r => r.bytes.toString('base64'));
    let style = resume ? v.sketch!.style : before?.style ?? '';
    if (restyle) {
      const direction = [ask, wordsChanged ? 'The art direction has changed since this style was written: redo the look in the words and pictures as they are now.' : ''].filter(Boolean).join('\n\n');
      const prompt = stylePrompt({ doc, direction: direction || undefined, current: before?.style, pictures: refs.length, restyle: 'scenes' });
      style = await write([system, { role: 'user', content: prompt, ...(refs.length && { images: images(refs.length) }) }], checkStyle, 12_000);
    }
    // The applications it keeps as they were, then the style they run on.
    const kept = Object.fromEntries(v.applications.filter(a => !todo.includes(a) && before?.scenes[a.id]).map(a => [a.id, before!.scenes[a.id]]));
    await save(s => resume ? { ...s, failed: [] } : { ...s, ...meta, style, scenes: kept, failed: [] });
    current.phase = 'applications';
    const queue = todo.map(a => a.id);
    const one = async (id: string) => {
      const index = doc.scenes.findIndex(s => s.id === id), app = v.applications[index];
      current.drawing.push(id);
      try {
        // Revised from its own code, keeping its blocking, unless its plan changed: then drawn afresh.
        const was = before?.scenes[id] && same(app) ? before.scenes[id] : undefined;
        const direction = [ask, app.note ? `For this application: ${app.note}` : ''].filter(Boolean).join('\n\n');
        const looks = images(APP_REFS);
        const prompt = scenePrompt({ doc, index, style, direction: direction || undefined, current: was, keepBlocking: !!was && !app.note, refs: looks.length, styled: true });
        const code = await write([system, { role: 'user', content: prompt, ...(looks.length && { images: looks }) }], c => checkApp(style, c, index), 10_000);
        await save(s => ({ ...s, scenes: { ...s.scenes, [id]: code } }));
        current.done.push(id);
      } catch (e) {
        if (current.controller.signal.aborted) throw e;
        current.failed.push({ scene: id, error: (e as Error).message });
        await save(s => ({ ...s, failed: [...(s.failed ?? []), { scene: id, error: (e as Error).message }] }));
      } finally {
        current.drawing = current.drawing.filter(x => x !== id);
      }
    };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE[input.engine] ?? 1, queue.length) }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) await one(id);
    }));
    await save(s => ({ ...s, ...(current.cost && { cost: current.cost }) }));
    end(current, current.done.length || !todo.length ? { ok: true } : { ok: false, error: 'No application could be drawn.' });
  })().catch(e => end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message })));
  return publicJob(current);
}

export async function cancelLookJob(look: string) {
  const job = jobs.get(look);
  if (!job) return false;
  job.controller.abort();
  return true;
}

export function lookJobStatus(look: string): LookJobStatus {
  const job = jobs.get(look);
  return { job: job ? publicJob(job) : null, last: lasts.get(look) ?? null };
}

export const lookBusy = (look: string) => jobs.has(look);

