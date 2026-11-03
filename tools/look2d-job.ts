// Drawing a storyboard in a look, in 2D, in the API process so it carries on when the page closes. It is how the
// look library draws its showcase (a style written in the look, then each scene revised in it keeping its
// blocking), but on this video's own scenes, from its mock. A try draws a few scenes in a look, to compare looks
// by; the look the video is produced in is drawn scene by scene or whole, and its scenes connected so the cuts
// read as one video. Every piece is run in the sandbox and sent back with what failed until it runs, and every
// scene is saved as soon as it is drawn. Producing does all of it in one run: the direction, the style, every scene
// not drawn yet, then the cuts that carry something over. Staged anew (the default), a look is drawn from its
// direction (src/storyboard/direction.ts), written from the explanation: the sketch mock is for review only and
// none of it is sent. Only the mock's layout staging ('keep') sends its plan and frames, or, for a look drawn from the
// board's stills (fromStills), each scene's stills.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { EngineSpec, Look2DDone, Look2DJob, Look2DPart, Look2DPaused, Look2DRequest, ShotEngine } from '../src/storyboard/api.ts';
import { ANIMATIC_SYSTEM, chosenTransition, connectPrompt, convergeChange, extractCode, repairCodePrompt, restylePrompt, sceneSystem, scenePrompt, sharesStyle, styleAdditionPrompt, stylePrompt, transitionOf } from '../src/storyboard/animatic.ts';
import { callLines, callsHelper, depictionOf, depictsLine, spliceHelper, styleForScene, topFunctions } from '../src/storyboard/look-helpers.ts';
import { setupPrompt, splitSetupReply } from '../src/storyboard/setup.ts';
import { DIRECTOR_SYSTEM, directionRepairPrompt, directorPrompt, readDirection, thingsIn, vocabularyLines, type Direction } from '../src/storyboard/direction.ts';
import { addSpend, mergeSpend } from '../src/agents/spend.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { keepObjects } from '../src/storyboard/canvas-objects.ts';
import { contentHash, contentParts } from '../src/storyboard/content-hash.ts';
import { changedSinceDrawn } from '../src/storyboard/staleness.ts';
import { beatsOf, durationOf, earlierDrawings, pad2, sceneLookOf, type Cue, type Look2D, type Look2DScene, type StoryboardDoc } from '../src/storyboard/types.ts';
import { clashText, clashingRun } from '../src/storyboard/look-claims.ts';
import type { LookApplication } from '../src/looks/library.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { checkAnimaticCode, probeTimes, type CodeCheck } from './animatic-check.ts';
import { hold } from './busy.ts';
import { explainFailure, isLimit, limitResets } from './limits.ts';
import { readLibraryLook, versionOf } from './look-library-store.ts';
import { readRef } from './image-store.ts';
import { DATA_ROOT } from './paths.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { editPlan } from './plan-review.ts';
import { renamed } from './sg/format.ts';
import { drawGraphObjects, drawGraphScene, graphSystem } from './sg/produce.ts';
import type { SceneDoc } from '../src/sg/types.ts';
import { slidePictureKey, slidePictures } from './slide-pictures.ts';
import { lookThings } from '../src/storyboard/look-things.ts';
import { fail } from './http.ts';
import { RETRY_WAITS, clientFor, transient, waitFor } from './look2d/calls.ts';
import { planRun, unmade } from './look2d/plan.ts';
import { checkSceneCode, sceneOwes, type SceneCheck } from './look2d/check.ts';
import { noteCache } from './look2d/cache.ts';
import { drawWithAgents, type AgentRunner } from './look2d/agent.ts';
import { LOG_LINES, PAUSE, dropRecord, jobs, keepRecord, lasts, newId, onBoard, publicJob, queued, readJson, recordOf, runFile, writeWhole, type Live, type RunRecord, type RunRequest } from './look2d/runs.ts';

/** Subject pictures sent with a direction, a style or a video's objects, beside the look's own; fewer for a try. */
const MAX_SUBJECT_PICTURES = 12, TRY_SUBJECT_PICTURES = 3;
/** A try is for judging a look: an effort above this is brought down to it. */
const TRY_EFFORT = 'medium', ABOVE_TRY_EFFORT = ['high', 'xhigh', 'max'];

/** Replies sent back with what failed before a piece is given up on. */
const REPAIRS = 2;
/** Look references a scene sees; the style sees them all. */
const SCENE_REFS = 2;
/** A scene's stills sent when a look draws from them (Look2D.fromStills): at most this many. */
const SCENE_STILLS = 3;
const STILLS_DIR = path.join(DATA_ROOT, 'renders', 'stills');
const AT_ONCE: Record<ShotEngine, number> = { claude: 3, codex: 3, gemini: 3, ollama: 1 };

const picture = (dataUrl: string) => dataUrl.replace(/^data:image\/\w+;base64,/, '');

/** The storyboard as the prompts read it in the look: its words, pictures and parts in place of its own. */
const inLook = (doc: StoryboardDoc, l: Pick<Look2D, 'notes' | 'refs' | 'spec'>): StoryboardDoc => ({ ...doc, look: { notes: l.notes, refs: l.refs, ...(l.spec && { spec: l.spec }) } });

export interface Look2DJobInput extends Look2DRequest {
  doc: StoryboardDoc;
  client?: ChatClient;
  /** In place of the engine's CLI for an agent's sessions (Look2DRequest.agent): for tests, as `client` is. */
  agentRunner?: AgentRunner;
  /** Carrying on a run that ended with work left: what it was, and how far it got. */
  resume?: Pick<Look2DPaused, 'kind' | 'done' | 'log' | 'cost' | 'usage'>;
}

/** A scene's brief from its canvas prompt: what it shows and how it is directed, without the canvas parts. */
function graphBrief(prompt: string): string {
  const canvasOnly = /^## (The video's style|The style's helpers|Write it|Look references|The mock\b)/;
  return prompt.split(/\n\n(?=## )/).filter(part => !canvasOnly.test(part)).join('\n\n');
}

export async function startLook2DJob(input: Look2DJobInput): Promise<Look2DJob> {
  const { doc } = input;
  const { kind, others, ids, reference, toStills, quickExamples, inVideo, owns, otherBefore, restaging, fixing, reviseFor, cutFor, noteImages, pointedFor, restyle, staging, quick, setup, undirected, needsDirection, needsStyle, plan, claim, ...planned } = await planRun(input);
  let look = planned.look;
  // What it holds is checked against the runs going now, with no wait between this and joining them.
  const clashing = clashingRun(onBoard(doc.id), claim);
  if (clashing) throw fail(409, clashText(doc, clashing, claim));
  // Carried on, it shows the scenes drawn before it stopped as done, and draws the rest.
  const before = input.resume ? doc.scenes.filter(s => input.resume!.done.includes(s.id) && !ids.includes(s.id) && look.scenes[s.id]).map(s => s.id) : [];
  const current: Live = {
    id: newId(), board: doc.id, look: look.id, name: look.name, ...(look.library && { library: look.library }), kind, engine: input.engine, model: input.model, started: Date.now(),
    phase: plan[0], scenes: doc.scenes.filter(s => before.includes(s.id) || ids.includes(s.id)).map(s => s.id), drawing: [], done: before, failed: [], repairs: 0,
    plan, live: {}, log: [...(input.resume?.log ?? [])], resumable: !others.length && (kind === 'try' || kind === 'produce' || kind === 'draw'), claim,
    controller: new AbortController(), cost: 0, before: input.resume?.cost ?? 0, ...(input.resume?.usage && { spentBefore: input.resume.usage }),
    ...(kind === 'try' && input.next?.length && { queued: input.next.length }),
  };
  jobs.set(current.id, current);
  if (!others.length) lasts.delete(doc.id);
  // A try runs at most at medium effort: it is for judging the look, and high effort thinks for far longer.
  const capped = kind === 'try' && (input.engine === 'claude' || input.engine === 'codex') && ABOVE_TRY_EFFORT.includes(input.effort ?? '');
  const client = input.client ?? clientFor(input.engine, capped ? TRY_EFFORT : input.effort);
  // Each part of the run on its own model, where the request gives one: the direction on the most careful, say, and
  // the many scenes on a faster one. A part given none runs on the run's engine and model.
  const specOf = (part: Look2DPart): EngineSpec => input.models?.[part] ?? { engine: input.engine, model: input.model, ...(input.effort && { effort: capped ? TRY_EFFORT : input.effort }) };
  const partClients = new Map<string, ChatClient>();
  const clientOf = (part: Look2DPart): ChatClient => {
    if (input.client || !input.models?.[part]) return client;
    const s = specOf(part), key = `${s.engine}/${s.effort ?? ''}`;
    if (!partClients.has(key)) partClients.set(key, clientFor(s.engine, s.effort));
    return partClients.get(key)!;
  };
  /** The part a call belongs to, by its key: the direction, the style or objects, or a scene (the cuts while connecting). */
  const partOf = (key: string): Look2DPart => key === 'direction' ? 'direction' : key === 'style' || key === 'setup' || key === 'objects' ? 'style' : current.phase === 'connect' ? 'connect' : 'scenes';
  const direction = input.direction?.trim() ?? '';
  const lookDoc = inLook(doc, look);
  const scn = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;

  /** The run's record as it is now; while it goes it says so, which is how a run cut off is told from one that ended. */
  const record = (status: RunRecord['status'], why: Look2DPaused['why'] = 'interrupted', reason?: string): RunRecord => ({
    id: current.id, board: doc.id, look: look.id, name: look.name, kind, engine: input.engine, model: input.model, started: current.started, at: Date.now(), why,
    ...(reason && { reason }), phase: current.phase, plan, scenes: [...current.scenes], done: [...current.done], failed: [...current.failed], log: [...current.log],
    ...(current.before + current.cost > 0 && { cost: current.before + current.cost }), ...(mergeSpend(current.spentBefore, current.spent) && { usage: mergeSpend(current.spentBefore, current.spent) }), status, pid: process.pid,
  });
  const persist = () => { if (current.resumable && jobs.get(current.id) === current) void keepRecord(record('running')); };
  /** A line in the run's log: what the page shows under its progress. */
  const say = (text: string, tone?: 'ok' | 'warn' | 'error') => {
    current.log.push({ at: Date.now(), text, ...(tone && { tone }) });
    if (current.log.length > LOG_LINES) current.log.splice(0, current.log.length - LOG_LINES);
    persist();
  };
  const enter = (phase: Look2DJob['phase']) => { current.phase = phase; persist(); };
  /** Between two pieces of work: a pause asked for takes effect here, with everything before it saved. */
  const checkpoint = () => { if (current.pausing) throw PAUSE; };
  /** The client for one piece (a scene, or a phase's one call), so the page sees what its call is doing. */
  // A call cut off by the connection (or a busy provider) is sent again after a wait, a few times, before it fails.
  const watched = (key: string): ChatClient => ({
    chat: async req => {
      for (let again = 0; ; again++) {
        const attempt = (current.live[key]?.attempt ?? 0) + 1;
        const set = (state: 'thinking' | 'writing', chars: number) => {
          const was = current.live[key];
          current.live[key] = was?.state === state ? { ...was, chars: was.chars + chars } : { state, chars, attempt, since: Date.now() };
        };
        current.live[key] = { state: 'waiting', chars: 0, attempt, since: Date.now() };
        const started = Date.now();
        try {
          const part = partOf(key), reply = await clientOf(part).chat({ ...req, model: specOf(part).model,
            onStatus: status => { set(status, 0); req.onStatus?.(status); },
            onThinking: (delta, text) => { set('thinking', delta.length); req.onThinking?.(delta, text); },
            onToken: (delta, text) => { set('writing', delta.length); req.onToken?.(delta, text); },
          });
          current.spent = addSpend(current.spent, reply);
          // A look's style sent as the shared system prompt is cached an hour from this call's start, for the page to say.
          const sys = req.messages[0], spec = specOf(part);
          if (sys?.role === 'system' && sharesStyle(sys.content)) noteCache({ board: doc.id, look: look.id, engine: spec.engine, model: spec.model, ...(spec.effort && { effort: spec.effort }), system: sys.content, at: started, read: reply.cachedTokens });
          return reply;
        } catch (e) {
          const message = (e as Error).message;
          if (current.controller.signal.aborted || !transient(message) || again >= RETRY_WAITS.length) throw e;
          const what = doc.scenes.some(s => s.id === key) ? scn(key) : `The ${key}`;
          say(`${what}: ${explainFailure(message).slice(0, 120)} · sent again in ${RETRY_WAITS[again] / 1000} s (${again + 1} of ${RETRY_WAITS.length}).`, 'warn');
          await waitFor(RETRY_WAITS[again], current.controller.signal);
        }
      }
    },
  });
  if (current.resumable) {
    const { doc: _, client: __, resume: ___, agentRunner: ____, ...request } = input;
    void queued(doc.id, () => writeWhole(runFile(doc.id, 'request'), request satisfies RunRequest));
  } else if (!others.length) void dropRecord(doc.id);
  say(input.resume ? `Carried on with ${input.engine === 'claude' ? 'Claude' : input.engine} ${input.model}: ${ids.length || 'no'} scene${ids.length === 1 ? '' : 's'} left to draw.`
    : `Started with ${input.engine === 'claude' ? 'Claude' : input.engine} ${input.model}: ${plan.map(p => PHASE_NAME[p]).join(', then ')}.`);
  if (capped) say(`Effort ${input.effort} is brought down to ${TRY_EFFORT} for a try: it is for judging the look. Producing uses the effort chosen.`);
  if (input.models && Object.keys(input.models).length) say(`Models: ${(Object.entries(input.models) as [Look2DPart, EngineSpec][]).map(([part, m]) => `${PHASE_NAME[part === 'scenes' ? 'scenes' : part]} on ${m.engine} ${m.model}${m.effort ? ` (${m.effort})` : ''}`).join(', ')}.`);

  /**
   * The run's end. With work left (`kept`: why it stopped) its record stays, to carry it on; a pause is not an
   * ending to report, so it leaves no last run.
   */
  /** What the run's agents said as they ended, for the page and the chat. */
  const agentNotes: NonNullable<Look2DDone['notes']> = [];
  const finish = (done: Pick<Look2DDone, 'ok' | 'error'>, kept?: { why: Look2DPaused['why']; reason?: string }) => {
    const held = kept && current.resumable ? kept : undefined;
    if (held?.why === 'paused' || held?.why === 'limit' || held?.why === 'stopped') lasts.delete(doc.id);
    else lasts.set(doc.id, { id: current.id, board: doc.id, look: look.id, kind, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, drawn: current.done.length, failed: [...current.failed], ...(current.cost && { cost: current.cost }), ...(current.spent && { usage: current.spent }), ...(agentNotes.length && { notes: [...agentNotes] }), ...done });
    current.live = {};
    // The record is the run's that started alone: a try beside it never touches it.
    if (held) void keepRecord(record('ended', held.why, held.reason)); else if (current.resumable || onBoard(doc.id).length === 1) void dropRecord(doc.id);
    jobs.delete(current.id);
    // The next look queued is tried on the storyboard as it is now, unless this one was stopped or paused.
    const [then, ...rest] = kind === 'try' && !current.controller.signal.aborted && !held ? input.next ?? [] : [];
    if (then) readStoryboard(doc.id).then(fresh => { const { resume: _, look: __, ...first } = input; return startLook2DJob({ ...first, doc: fresh, source: { library: then }, next: rest }); })
      .catch(e => console.warn(`Trying the next look on "${doc.id}" did not start: ${(e as Error).message}`));
  };
  /** Change this look on the storyboard as it is now; a try is added the first time, and every try is kept until the creator deletes it. */
  const save = (change: (l: Look2D) => Look2D) => updateStoryboard(doc.id, board => {
    if (!board) throw new Error(`The storyboard "${doc.id}" is gone.`);
    const all = board.looks2d ?? [], was = all.find(l => l.id === look.id);
    if (!was && kind !== 'try' && !(kind === 'produce' && !input.look)) throw new Error('This look was deleted while it was being drawn.');
    const next = change(was ?? look), rest = all.filter(l => l.id !== look.id);
    // A try made for a scene (or its chapter) becomes the look of the scenes it draws from its first save, whether or
    // not the video has a look yet.
    const forScenes = !was && kind === 'try' && input.forScene && board.look2d !== look.id ? input.scenes.filter(id => board.scenes.some(s => s.id === id)) : [];
    // Producing makes it the look the video is produced in from its first save.
    return { ...board, looks2d: [next, ...rest], ...(kind === 'produce' && { look2d: look.id }), ...(forScenes.length && { sceneLooks: { ...board.sceneLooks, ...Object.fromEntries(forScenes.map(id => [id, look.id])) } }) };
  });

  // A try is for judging the look: code that runs is kept with its warnings (logged), and only errors are sent back.
  // The warnings are worth a repair once the video is produced in it, not on a few scenes to compare looks by; the
  // same for scenes drawn again in a try.
  const rough = kind === 'try' || (kind === 'draw' && doc.look2d !== look.id);
  /**
   * Ask for code until it runs: errors are always sent back, warnings while there are repairs left (none in a try). A
   * thing drawn its own way rather than with the style's helper is noted only: the scene may mean it.
   */
  const write = async (messages: ChatMessage[], check: (code: string) => CodeCheck & Partial<SceneCheck>, numPredict: number, key: string, label: string) => {
    for (let attempt = 0; ; attempt++) {
      const reply = await watched(key).chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 32_768, numPredict });
      current.cost += reply.cost ?? 0;
      const code = extractCode(reply.content);
      const { errors, warnings, ownWay = [] } = code ? check(code) : { errors: ['The reply has no code in it.'], warnings: [] };
      if (!errors.length && (!warnings.length || attempt >= REPAIRS || rough)) {
        if (warnings.length) say(`${label}: kept with ${warnings.length} warning${warnings.length === 1 ? '' : 's'}${rough && attempt < REPAIRS ? ' (a try repairs errors only)' : ''} · ${warnings[0].slice(0, 140)}`, 'warn');
        if (ownWay.length) say(`${label}: draws ${ownWay.map(o => `${o.name} its own way, not with ${o.helper}()`).join('; ')}.`);
        return code;
      }
      if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
      current.repairs++;
      say(`${label}: sent back to fix (${attempt + 1} of ${REPAIRS}) · ${[...errors, ...warnings][0].slice(0, 160)}`, 'warn');
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairCodePrompt([...errors, ...warnings]) }];
    }
  };
  const checkScene = (style: string, code: string, index: number): SceneCheck => checkSceneCode(doc, look, style, code, index);
  /** A style on its own, and with the mock's scenes, which the scenes not drawn in the look yet run on. */
  const checkStyle = (code: string): CodeCheck => {
    const own = checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]);
    if (own.errors.length) return own;
    const broken = doc.scenes.flatMap((s, i) => {
      // A try is judged on its scenes: the other mocks are not its concern.
      if (kind === 'try' && !ids.includes(s.id)) return [];
      const mock = doc.animatic?.scenes[s.id];
      const { errors } = mock ? checkScene(code, mock, i) : { errors: [] };
      return errors.length ? [`Scene ${s.id}'s mock, which runs on this style until it is drawn in the look, fails with it: ${errors[0]}`] : [];
    });
    return { errors: broken.slice(0, 6), warnings: own.warnings };
  };

  /** The library look's showcase, as examples of how it depicts things: their titles, perspectives and briefs. */
  const examplesOf = async (): Promise<LookApplication[]> => {
    if (!look.library) return [];
    try { return versionOf(await readLibraryLook(look.library.look), look.library.version).applications; } catch { return []; }
  };
  /** The visual director's one call for the whole video, from the explanation and the look; sent back once if incomplete. */
  /**
   * The subject as its source shows it: the slides of the presentation the board was planned from, attached after
   * the look's pictures wherever a thing's depiction is decided or drawn. A local model is not sent them.
   */
  let subjectRead: Awaited<ReturnType<typeof slidePictures>> | undefined;
  const subjectPictures = async (after: number) => {
    subjectRead ??= input.engine === 'ollama' ? { images: [], slides: [] } : await slidePictures(doc.brief?.presentation, kind === 'try' ? TRY_SUBJECT_PICTURES : MAX_SUBJECT_PICTURES);
    return { images: subjectRead.images, about: subjectRead.images.length ? { count: subjectRead.images.length, key: slidePictureKey(subjectRead.slides, after + 1) } : undefined };
  };
  const directVideo = async (refs: string[]): Promise<Direction> => {
    const spent = current.cost;
    // Every scene still to direct, in one call: a try's, or (producing) all the rest at once.
    // Staged anew, its scenes leave the direction kept, so the director writes them again from the plan and the note.
    const fixed = look.direction && (restaging ? { ...look.direction, scenes: Object.fromEntries(Object.entries(look.direction.scenes).filter(([id]) => !undirected.includes(id))) } : look.direction);
    const before = restaging && input.restage!.revise && look.direction ? Object.fromEntries(undirected.flatMap(id => look.direction!.scenes[id] ? [[id, look.direction!.scenes[id]]] : [])) : undefined;
    const scope = { only: undirected, ...(fixed && { fixed }), things: thingsIn(doc, undirected, fixed), ...(input.restage?.note?.trim() && { note: input.restage.note }), ...(before && { before }) };
    const subject = await subjectPictures(refs.length);
    const prompt = directorPrompt(doc, { name: look.name, notes: look.notes, ...(look.spec && { spec: look.spec }), pictures: refs.length, examples: await examplesOf(), ...(subject.about && { subjects: subject.about }) }, scope);
    const images = [...refs, ...subject.images];
    let messages: ChatMessage[] = [{ role: 'system', content: DIRECTOR_SYSTEM }, { role: 'user', content: prompt, ...(images.length && { images }) }];
    for (let attempt = 0; ; attempt++) {
      const reply = await watched('direction').chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 32_768, numPredict: 16_000 });
      current.cost += reply.cost ?? 0;
      let raw: unknown = null;
      try { raw = extractJson(reply.content); } catch { /* sent back below */ }
      const read = raw ? readDirection(raw, doc, { engine: input.engine, model: input.model, at: Date.now() }, scope) : { errors: ['The reply is not one JSON object.'] };
      const total = (look.direction?.cost ?? 0) + current.cost - spent;
      if ('direction' in read && read.direction) return { ...read.direction, ...(total > 0 && { cost: total }) };
      if (attempt >= REPAIRS) throw new Error(`The direction could not be written: ${read.errors.slice(0, 2).join(' ')}`);
      current.repairs++;
      say(`The direction: sent back to fix (${attempt + 1} of ${REPAIRS}) · ${read.errors[0].slice(0, 160)}`, 'warn');
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: directionRepairPrompt(read.errors) }];
    }
  };

  /** The thing a restyle drew anew in the style, once it is saved. */
  let restyled = '';
  const run = async () => {
    const system: ChatMessage = { role: 'system', content: ANIMATIC_SYSTEM };
    const refs = (await Promise.all(look.refs.map(readRef))).filter(r => r !== null).map(r => r.bytes.toString('base64'));
    if (toStills) {
      await save(l => ({ ...l, staging: 'keep', fromStills: true }));
      say(`${look.name} is drawn from the stills from now on: its style and helpers are kept, every scene is drawn again from its stills.`, 'ok');
    }
    if (setup && reference) {
      enter('setup');
      const things = thingsIn(doc, ids), scope = { only: ids, things };
      const subject = await subjectPictures(refs.length), images = [...refs, ...subject.images];
      const prompt = setupPrompt({ doc: lookDoc, look: { name: look.name, notes: look.notes, ...(look.spec && { spec: look.spec }), pictures: refs.length, examples: await examplesOf(), ...(subject.about && { subjects: subject.about }) }, scope, base: reference });
      let messages: ChatMessage[] = [{ role: 'system', content: ANIMATIC_SYSTEM }, { role: 'user', content: prompt, ...(images.length && { images }) }];
      let made: Direction | undefined, added: string | undefined;
      // What fails is sent back alone: a direction that does not read, or code that does not run, never both again.
      for (let attempt = 0; ; attempt++) {
        const reply = await watched('setup').chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 32_768, numPredict: 24_000 });
        current.cost += reply.cost ?? 0;
        const got = splitSetupReply(reply.content), asks: string[] = [];
        if (!made) {
          const read = got.json !== undefined ? readDirection(got.json, doc, { engine: input.engine, model: input.model, at: Date.now() }, scope) : { errors: ['The reply has no ```json block with the direction.'] };
          if ('direction' in read && read.direction) made = read.direction; else asks.push(directionRepairPrompt(read.errors).replace('as one JSON object, nothing else', 'in one ```json block'));
        }
        if (!added) {
          const check = got.code ? checkStyle(`${reference}\n\n${got.code}`) : { errors: ['The reply has no ```js block with what is added to the style.'], warnings: [] };
          if (!check.errors.length) added = got.code; else asks.push(repairCodePrompt(check.errors));
        }
        if (made && added) break;
        if (attempt >= REPAIRS) throw new Error(`The setup could not be written: ${asks.join(' ').slice(0, 300)}`);
        current.repairs++;
        say(`The setup: sent back to fix (${attempt + 1} of ${REPAIRS}) · ${made ? 'the code' : added ? 'the direction' : 'both'}`, 'warn');
        messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: `${asks.join('\n\n')}\n\nReply with only ${asks.length > 1 ? 'the two blocks' : 'that block'} again.` }];
      }
      const names = things.map(t => doc.entities?.find(e => e.id === t)?.name ?? t);
      const style = `${reference}\n\n// ── Added for this video${names.length ? `: ${names.join(', ')}` : ''} ──\n${added}`;
      look = { ...look, direction: made, style, made: things };
      await save(l => ({ ...l, direction: made, style, made: things, at: Date.now(), engine: input.engine, model: input.model, failed: [] }));
      delete current.live.setup;
      say(`Set up in one call: how the look shows ${things.length} thing${things.length === 1 ? '' : 's'} and frames ${ids.map(scn).join(', ')}, with helpers for them on the look's own style.`, 'ok');
      checkpoint();
    }
    // Staged anew, a look is drawn from its direction, written first when it has none.
    if (needsDirection) {
      enter('direction');
      const extending = !!look.direction, made = await directVideo(refs);
      look = { ...look, direction: made };
      // A drawing staged anew keeps the staging it was drawn from until it is drawn again, to put back together.
      await save(l => ({ ...l, direction: made, ...(restaging && { scenes: Object.fromEntries(Object.entries(l.scenes).map(([id, sc]) =>
        [id, undirected.includes(id) && l.direction?.scenes[id] && !sc.shot ? { ...sc, shot: l.direction.scenes[id] } : sc])) }) }));
      delete current.live.direction;
      const left = doc.scenes.length - Object.keys(made.scenes).length, named = undirected.map(scn).join(', ');
      say(restaging ? `${named} ${undirected.length === 1 ? 'is' : 'are'} staged anew, keeping how the look shows each thing decided already.` : extending ? `The direction is extended to ${named}, keeping how the look shows each thing.`
        : `The direction is written: how the look shows ${made.vocabulary.length} thing${made.vocabulary.length === 1 ? '' : 's'}, and ${named}${left ? `; the other ${left} scene${left === 1 ? ' is' : 's are'} directed when drawn` : ''}.`, 'ok');
      checkpoint();
    }
    const shots = staging === 'free' ? look.direction?.scenes : undefined;
    let style = look.style;
    // A scene graph look has no style to write: its theme is the board's copy of the look's.
    const graphSystemPrompt = look.graph ? await graphSystem(look.graph) : '';
    let graphNow = look.graph;
    // A thing drawn anew in the look: its helper rewritten, kept only once the style runs and so does every drawn
    // scene that calls it. The style it replaces is kept, to put back.
    if (restyle) {
      enter('style');
      const r = input.restyle!, { entity, helper } = restyle, said = look.direction?.vocabulary.find(v => v.entity === entity.id);
      const users = doc.scenes.flatMap((s, i) => look.scenes[s.id] && callsHelper(look.scenes[s.id].code, helper) ? [i] : []);
      const calls = [...new Set(users.flatMap(i => callLines(look.scenes[doc.scenes[i].id].code, helper, 2)))].slice(0, 12);
      const source = r.from ? doc.scenes.findIndex(s => s.id === r.from) : -1;
      const image = r.image ? await readRef(r.image) : null, images = image ? [image.bytes.toString('base64')] : [];
      const line = depictsLine(style, entity.name);
      const prompt = restylePrompt({ doc: lookDoc, style, thing: entity.name, helper, depiction: said?.depiction ?? (line && depictionOf(line)), states: said?.states, change: r.change,
        ...(source >= 0 && { from: { label: `${scn(r.from!)} ${doc.scenes[source].title}`, code: look.scenes[r.from!].code } }), calls, pictures: images.length });
      const base = style;
      const check = (reply: string): CodeCheck => {
        const next = spliceHelper(base, helper, entity.name, reply);
        if (!next.style) return { errors: next.errors, warnings: [] };
        const own = checkAnimaticCode(next.style, null, 'cut', 6, [0, 1.7, 5]);
        if (own.errors.length) return own;
        const broken = users.flatMap(i => {
          const { errors } = checkScene(next.style!, look.scenes[doc.scenes[i].id].code, i);
          return errors.length ? [`${scn(doc.scenes[i].id)} calls ${helper}() and fails with the new one: ${errors[0]}`] : [];
        });
        return { errors: broken.slice(0, 6), warnings: own.warnings };
      };
      const reply = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], check, 12_000, 'style', `${entity.name} in the style`);
      const next = spliceHelper(base, helper, entity.name, reply);
      style = next.style!;
      const depiction = next.depicts ? depictionOf(next.depicts) : undefined;
      const redirect = (d: Look2D['direction']) => d && depiction ? { ...d, vocabulary: d.vocabulary.map(v => v.entity === entity.id ? { ...v, depiction } : v) } : d;
      look = { ...look, style, direction: redirect(look.direction) };
      await save(l => ({ ...l, style, direction: redirect(l.direction), earlierStyles: [{ style: base, at: Date.now(), thing: entity.id, change: r.change.slice(0, 2000) }, ...(l.earlierStyles ?? [])].slice(0, 8), failed: [] }));
      delete current.live.style;
      restyled = entity.name;
      say(`${entity.name} is drawn anew in the style: the ${users.length} scene${users.length === 1 ? '' : 's'} calling ${helper}() draw it so now${ids.length ? `; ${ids.length} that draw it their own way are brought onto it next` : ''}.`, 'ok');
      checkpoint();
    }
    if (needsStyle) {
      enter('style');
      const d = look.direction, had = look.style;
      // Helpers for the things the scenes drawn here show, and only those not made already.
      const things = d && shots ? thingsIn(doc, ids, d) : [], missing = look.style ? things.filter(t => unmade(doc, look, look.style, t)) : things;
      const depicted = d ? vocabularyLines(doc, { ...d, vocabulary: d.vocabulary.filter(v => missing.includes(v.entity)) }) : [];
      // Staged anew, the style draws the video's things: it sees the subject's own pictures, as the director did.
      const subject = d && shots ? await subjectPictures(refs.length) : { images: [], about: undefined };
      const images = [...refs, ...subject.images];
      // A style there already (this look's, or the library look's own showcase style) is kept: only what it lacks is written on top.
      const base = look.style || (shots && d ? reference ?? '' : '');
      if (base) {
        const views = Object.fromEntries(ids.flatMap(id => d?.scenes[id] ? [[id, d.scenes[id].view] as const] : []));
        const prompt = styleAdditionPrompt({ doc: lookDoc, base, things: depicted, scenes: ids, views, pictures: refs.length, ...(subject.about && { subjects: subject.about }) });
        const added = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], code => checkStyle(`${base}\n\n${code}`), 8_000, 'style', look.style ? 'The added helpers' : 'The style');
        const names = missing.map(t => doc.entities?.find(e => e.id === t)?.name ?? t);
        // Every thing added says how the look depicts it, as the style's own things do: scenes draw a "// Depicts:" thing with its helper.
        const depicts = missing.flatMap((t, k) => depictsLine(added, names[k]) ? [] : [`// Depicts: ${names[k]} as ${(d?.vocabulary.find(v => v.entity === t)?.depiction ?? names[k]).replace(/\s+/g, ' ')}`]);
        style = `${base}\n\n// ── Added for this video${names.length ? `: ${names.join(', ')}` : ''} ──\n${[...depicts, added].join('\n')}`;
      } else {
        // The sketch's own style is sent only to keep the mock's layout: staged anew, nothing of the mock is.
        const directed = shots && d ? { vocabulary: depicted, views: Object.fromEntries(Object.entries(d.scenes).map(([id, x]) => [id, x.view])) } : undefined;
        const prompt = stylePrompt({ doc: lookDoc, direction: direction || undefined, ...(staging === 'keep' && doc.animatic?.style && { current: doc.animatic.style }), pictures: refs.length, restyle: 'scenes', ...(directed && { directed }), ...(directed && subject.about && { subjects: subject.about }) });
        style = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], checkStyle, 12_000, 'style', 'The style');
      }
      const made = style, covered = shots && d ? [...new Set([...(look.made ?? []), ...missing])] : undefined;
      look = { ...look, style: made, ...(covered && { made: covered }) };
      // A style written anew keeps the library objects the board copied into the old one.
      await save(l => ({ ...l, style: keepObjects(l, made), ...(covered && { made: covered }), at: Date.now(), engine: input.engine, model: input.model, failed: [] }));
      delete current.live.style;
      say(base ? `${had ? 'The style is kept' : 'The look\'s own style is kept'}, with helpers added for ${missing.length} thing${missing.length === 1 ? '' : 's'}.` : 'The style is written.', 'ok');
      checkpoint();
    } else await save(l => ({ ...l, failed: [] }));
    // A scene graph look makes the video's objects first, from the direction, so every scene places the same ones.
    if (look.graph && graphNow && look.direction && (kind === 'try' || kind === 'produce') && !Object.keys(graphNow.objects).length) {
      enter('objects');
      const subject = await subjectPictures(0);
      const made = await drawGraphObjects({ client: watched('objects'), model: input.model, signal: current.controller.signal, system: graphSystemPrompt, g: graphNow, vocabulary: vocabularyLines(doc, kind === 'try' ? { ...look.direction, vocabulary: look.direction.vocabulary.filter(v => thingsIn(doc, ids, look.direction).includes(v.entity)) } : look.direction), ...(subject.about && { subject: { images: subject.images, ...subject.about } }) });
      current.cost += made.cost;
      await save(l => { graphNow = { ...l.graph!, objects: { ...made.prefabs, ...l.graph!.objects }, materials: { ...made.materials, ...l.graph!.materials } }; return { ...l, graph: graphNow }; });
      delete current.live.objects;
      const names = Object.keys(made.prefabs);
      say(names.length ? `Made ${names.length} object${names.length === 1 ? '' : 's'} for the video: ${names.slice(0, 8).join(', ')}${names.length > 8 ? '…' : ''}.` : 'The look draws everything already: no object was made.', 'ok');
      checkpoint();
    }
    enter(kind === 'connect' ? 'connect' : plan.includes('scenes') ? 'scenes' : current.phase);

    // Each scene's code as it is now, for connecting: what the look had, and what this run draws.
    const codes: Record<string, { code: string; connected?: boolean }> = Object.fromEntries(Object.entries(look.scenes).map(([id, x]) => [id, { code: x.code, ...(x.connected && { connected: true }) }]));
    // A scene the video plays in another look is that look's drawing: what a cut from it starts from.
    for (const s of doc.scenes) { const o = inVideo && !owns(s.id) ? sceneLookOf(doc, s.id)?.scenes[s.id] : undefined; if (o) codes[s.id] = { code: o.code }; }
    const keep = async (id: string, code: string, connected: boolean) => {
      const scene = doc.scenes.find(s => s.id === id)!;
      await save(l => {
        // A scene cleared to be drawn from scratch: its drawing joins the earlier ones, and it is cleared no more.
        const was = l.scenes[id] ?? l.cleared?.[id];
        if (l.cleared?.[id]) { const { [id]: _, ...rest } = l.cleared; l = { ...l, cleared: Object.keys(rest).length ? rest : undefined }; }
        // The drawing it replaces is kept, with every one before it.
        const next: Look2DScene = {
          code, hash: contentHash(scene), drawnFor: contentParts(scene), at: Date.now(), run: current.id,
          ...(was && { earlier: [{ code: was.code, at: was.at, hash: was.hash, ...(was.run && { run: was.run }), ...(was.shot && { shot: was.shot }) }, ...earlierDrawings(was)] }),
          ...((connected || (was?.connected && !changedSinceDrawn(scene, was.hash, was.code))) && { connected: true }),
        };
        return { ...l, scenes: { ...l.scenes, [id]: next } };
      });
      codes[id] = { code, ...(connected && { connected: true }) };
      if (current.scenes.includes(id) && !current.done.includes(id)) current.done.push(id);
      const live = current.live[id];
      say(`${scn(id)} ${connected ? 'connected to the scene before' : 'drawn'}${live && live.attempt > 1 ? ` on try ${live.attempt}` : ''} · ${current.done.length} of ${current.scenes.length}.`, 'ok');
    };
    const failed = async (id: string, e: unknown) => {
      if (current.controller.signal.aborted) throw e;
      // The engine's allowance running out is not this scene failing: the run pauses, to be carried on when it resets.
      if (current.resumable && isLimit((e as Error).message)) {
        if (!current.limit) {
          current.limit = (e as Error).message; current.pausing = true;
          say(`The engine's usage limit was reached${limitResets(current.limit) ? ` (it resets ${limitResets(current.limit)})` : ''}: pausing here. Nothing drawn is lost.`, 'warn');
        }
        return;
      }
      const error = explainFailure((e as Error).message);
      say(`${scn(id)} could not be drawn: ${error.slice(0, 200)}`, 'error');
      current.failed.push({ scene: id, error });
      await save(l => ({ ...l, failed: [...(l.failed ?? []).filter(f => f.scene !== id), { scene: id, error }] }));
    };
    /** Connect each of these scenes to the one before, in order: one may carry on from a scene just connected. */
    const revised = new Set<string>();
    /** Notes a revision declined, by number: why. They stay open, with the reason shown. */
    const declined = new Map<number, string>();
    /** A note declined for one more reason: every reason is kept, not only the last. */
    const decline = (n: number, why: string) => declined.set(n, declined.has(n) ? `${declined.get(n)} ${why}` : why);
    /** New states of a helper a revision asked for, a note needing a thing drawn another way only where it asks. */
    const asked: { n: number; helper: string; name: string; means: string }[] = [];
    /** Notes made by adding a state: what was added. */
    const stated = new Map<number, string>();
    /** What a revision made untrue in its scene's plan, by beat index: the beat's words and its staging as drawn now. */
    const replanned = new Map<string, { beats: Map<number, string>; staged: Map<number, string> }>();
    /** Scenes whose plan was brought up to their drawing. */
    const planned = new Set<string>();
    /**
     * The beats a fix run made untrue, rewritten in the plan (a revision of it) and in the look's direction, so a run
     * that later draws the scene from them (connecting a cut, another fix) does not bring back what a note took away.
     * The drawing stays current: it is the drawing of the new words.
     */
    const replan = async () => {
      for (const [id, p] of replanned) {
        const fresh = await readStoryboard(doc.id), scene = fresh.scenes.find(s => s.id === id);
        if (!scene) continue;
        const notes = fixing.filter(w => w.revise.some(r => r.scene === id)).map(w => w.note.n);
        try {
          const was = contentHash(scene);
          let now = scene;
          if (p.beats.size) {
            const beats = beatsOf(scene).map((c, k): Cue => p.beats.has(k) ? (c[2] ? [c[0], p.beats.get(k)!, c[2]] : [c[0], p.beats.get(k)!]) : c);
            const r = await editPlan(doc.id, { parent: fresh.review?.revision ?? 0, scene: id, edit: { beats }, author: 'creator',
              note: `${notes.length === 1 ? 'Comment' : 'Comments'} ${notes.join(', ')} drawn: the beats say what the scene draws now.` });
            now = r.doc.scenes.find(s => s.id === id) ?? scene;
          }
          await save(l => {
            const sc = l.scenes[id], shot = l.direction?.scenes[id];
            return { ...l,
              ...(sc && sc.hash === was && { scenes: { ...l.scenes, [id]: { ...sc, hash: contentHash(now), drawnFor: contentParts(now) } } }),
              ...(l.direction && shot && p.staged.size && { direction: { ...l.direction, scenes: { ...l.direction.scenes, [id]: { ...shot, beats: shot.beats.map((b, k) => p.staged.get(k) ?? b) } } } }),
            };
          });
          planned.add(id);
          say(`${scn(id)}: its plan now says what ${notes.length === 1 ? 'comment' : 'comments'} ${notes.join(', ')} changed (${p.beats.size + p.staged.size} line${p.beats.size + p.staged.size === 1 ? '' : 's'}).`, 'ok');
        } catch (e) {
          say(`${scn(id)}: its plan could not be brought up to the drawing (${explainFailure((e as Error).message).slice(0, 160)}): a run drawing it from its plan may undo ${notes.length === 1 ? 'comment' : 'comments'} ${notes.join(', ')}.`, 'warn');
        }
      }
    };
    /**
     * The states revisions asked for, added to their helpers (the library object or the style) on the look as it is
     * now, the note's picture showing what is meant. A state that cannot be added declines its note as a look change.
     */
    const addStates = async () => {
      const { writeState } = await import('./objects-job.ts');
      for (const a of asked) {
        if (current.controller.signal.aborted) return;
        const note = fixing.find(w => w.note.n === a.n)?.note;
        const fresh = await readStoryboard(doc.id), now = fresh.looks2d?.find(l => l.id === look.id);
        const thing = now?.library ? lookThings(fresh, now).find(t => t.helper === a.helper) : undefined;
        if (!now?.library || !thing) { decline(a.n, `This changes how the look draws what ${a.helper}() draws: apply it to the look.`); continue; }
        if (thing.states[a.name]) { stated.set(a.n, `${thing.name} drawn in its state "${a.name}"`); continue; }
        try {
          const image = note?.image ? (await readRef(note.image))?.bytes.toString('base64') : undefined;
          await writeState({ board: doc.id, doc: fresh, look: now, libraryLook: now.library.look, thing, name: a.name, means: a.means, ...(image && { image }), say,
            chat: async (messages, numPredict) => {
              const reply = await watched('state').chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.2, numCtx: 131_072, numPredict });
              current.cost += reply.cost ?? 0;
              return reply.content;
            } });
          stated.set(a.n, `added the state "${a.name}" to ${thing.name}`);
          say(`${thing.name} has the state "${a.name}" now, for note ${a.n}.`, 'ok');
        } catch (e) {
          if (current.controller.signal.aborted) return;
          const why = explainFailure((e as Error).message);
          say(`The state "${a.name}" of ${thing.name} could not be added: ${why.slice(0, 200)}`, 'error');
          decline(a.n, `This changes how the look draws ${thing.name}: apply it to the look. (A state "${a.name}" for it could not be added: ${why.slice(0, 160)})`);
        }
      }
    };
    const connectAll = async (which: string[], pictures: boolean) => {
      for (const id of which) {
        checkpoint();
        const index = doc.scenes.findIndex(s => s.id === id), prev = doc.scenes[index - 1].id;
        current.drawing = [id];
        try {
          const frames = pictures ? (input.frames?.[id]?.frames ?? []).slice(0, 2).map(picture) : [];
          // The pictures attached to the notes on this cut, after the frames.
          const notePictures = cutFor[id] ? (await Promise.all((noteImages[id] ?? []).slice(0, 2).map(readRef))).filter((r): r is NonNullable<typeof r> => r !== null).map(r => r.bytes.toString('base64')) : [];
          const images = [...frames, ...notePictures];
          const from = otherBefore(index);
          const prompt = connectPrompt({ doc: lookDoc, index, style, code: codes[id].code, before: codes[prev].code, pictures: frames.length > 0, sharedStyle: true, owed: sceneOwes(doc, look, style, id), ...(shots && { shots }),
            ...(cutFor[id] && { note: cutFor[id].join('\n'), notePictures: notePictures.length }), ...(revised.has(prev) && { revisedBefore: true }),
            ...(from && { across: { name: from.name, notes: from.notes, ...(from.spec && { spec: from.spec }), ...(from.direction?.scenes[prev] && { closes: from.direction.scenes[prev].closes }) } }) });
          const code = await write([{ role: 'system', content: sceneSystem(style) }, { role: 'user', content: prompt, ...(images.length && { images }) }], c => checkScene(style, c, index), 10_000, id, `${scn(id)}'s cut`);
          await keep(id, code, true);
          // Between two looks, the cut's transition is the connect's to choose: kept as this scene's own.
          const chosen = from ? chosenTransition(code) : undefined;
          if (chosen) {
            await save(l => l.direction?.scenes[id] ? { ...l, direction: { ...l.direction, scenes: { ...l.direction.scenes, [id]: { ...l.direction.scenes[id], transition: chosen } } } } : l);
            say(`${scn(id)} opens from ${from!.name} on a ${chosen}.`, 'ok');
          }
        } catch (e) { await failed(id, e); }
        delete current.live[id];
        current.drawing = [];
      }
    };

    if (kind === 'connect') await connectAll(ids, true);
    else {
      // Fixing notes revises the scenes they lie in, from their code as drawn, then connects the cuts they span.
      const queue = kind === 'fix' ? ids.filter(id => reviseFor[id]) : [...ids];
      /** A scene's stills (Look2D.fromStills), as frames at their seconds, with each one's brief; none where a file is gone. */
      const stillsOf = async (id: string) => {
        const read = await Promise.all((doc.stills?.scenes[id]?.frames ?? []).slice(0, SCENE_STILLS).map(f =>
          readFile(path.join(STILLS_DIR, doc.id, path.basename(f.file))).then(b => ({ f, b64: b.toString('base64') }), () => null)));
        const got = read.filter(r => r !== null);
        return { at: got.map(r => r.f.t), frames: got.map(r => r.b64), briefs: got.map(r => r.f.prompt.trim()) };
      };
      /** For a revision: the other scenes its notes point to, as drawn now. */
      const pointed = (id: string) => {
        const shown = (pointedFor[id] ?? []).filter(p => codes[p]).slice(0, 2);
        return shown.length ? `\n\n## Scenes the notes point to, as drawn now\nWhere a note asks for something as another scene shows it, take it from that scene's code: the same drawing, brought into this scene. A thing the style has a helper for is still drawn with the helper.\n\n${shown.map(p => `### ${scn(p)} ${doc.scenes.find(s => s.id === p)!.title}\n\`\`\`js\n${codes[p].code}\n\`\`\``).join('\n\n')}` : '';
      };
      /** A scene drawn as a scene graph, with the objects it made added to the board's look. */
      const oneGraph = async (id: string, index: number) => {
        const scene = doc.scenes[index], d = durationOf(scene), was = look.scenes[id];
        const brief = graphBrief(scenePrompt({ doc: lookDoc, index, style: '', direction: direction || undefined, styled: true, ...(shots?.[id] && { shots }) }));
        const drawn = await drawGraphScene({
          client: watched(id), model: input.model, signal: current.controller.signal, system: graphSystemPrompt, brief, g: graphNow!,
          id, title: scene.title, duration: d, transition: transitionOf(scene, shots?.[id]), times: probeTimes(d, beatsOf(scene).map(([t]) => t)), ...(rough && { rough }),
          ...(kind === 'fix' && was && { current: JSON.parse(was.code) as SceneDoc, change: `What the creator said about this scene, watching the video:\n${reviseFor[id]!.join('\n')}` }),
        });
        current.cost += drawn.cost; current.repairs += drawn.repairs;
        if (drawn.problems.length) say(`${scn(id)}: kept with ${drawn.problems.length} problem${drawn.problems.length === 1 ? '' : 's'} left after ${drawn.repairs} repair${drawn.repairs === 1 ? '' : 's'} · ${drawn.problems[0].slice(0, 140)}`, 'warn');
        // New objects join the board's look; a name another scene took meanwhile is given a new one.
        let names: Record<string, string> = {};
        await save(l => {
          const g = l.graph!, objects = { ...g.objects }, materials = { ...g.materials };
          names = {};
          for (const [k, p] of Object.entries(drawn.prefabs)) {
            let n = k;
            if (objects[n] && JSON.stringify(objects[n]) === JSON.stringify(p)) continue;
            for (let i = 2; objects[n] || g.theme.prefabs[n] || g.kit.prefabs[n]; i++) n = `${k}-${i}`;
            if (n !== k) names[k] = n;
            objects[n] = p;
          }
          for (const [k, m] of Object.entries(drawn.materials)) if (!materials[k] && !g.theme.materials[k]) materials[k] = m;
          graphNow = { ...g, objects, materials };
          return { ...l, graph: graphNow };
        });
        await keep(id, JSON.stringify(renamed(drawn.doc, names)), false);
        revised.add(id);
      };
      /**
       * A scene's request and its pictures: drawn anew, revised for notes, staged anew or brought onto a thing drawn
       * anew. An agent (Look2DRequest.agent) declines a note and rewrites a beat with its tools rather than with lines
       * in the code, and is given the notes on the cut into the scene with the scene's own: it draws the cut itself.
       */
      const piecesOf = async (id: string, index: number, agent = false) => {
        // Staged anew: the scene's direction and its neighbours' boundaries. The mock's layout: its plan and frames.
        const directed = !!shots?.[id];
        const plan = !directed && staging === 'keep' && doc.animatic?.compiled ? doc.mockPlan?.scenes[id]?.plan : undefined;
        const mock = !directed && staging === 'keep' && !plan ? doc.animatic?.scenes[id] : undefined;
        // A still the chat drew of the scene is how the creator chose it should look: drawn anew, it is drawn close to it.
        const sketched = kind !== 'fix' && !restyle && !(restaging && input.restage!.revise) && doc.stills?.scenes[id]?.writer === 'chat';
        const shown: { at: number[]; frames: string[]; briefs?: string[] } | undefined = (staging === 'keep' && look.fromStills) || sketched ? await stillsOf(id) : staging === 'keep' ? input.frames?.[id] : undefined;
        // A look from the library can take a new state of a thing: the scene asks for it, and it is added after.
        const lookChangeRule = agent
          ? 'If a note asks to change how such a thing itself looks, beyond what its helper\'s options do, that is a change to the look, not to this scene: decline it with decline_note, saying "This changes how the look draws <thing>: apply it to the look."'
          : look.library && !look.graph
            ? 'If a note asks to change how such a thing itself looks, beyond what its helper\'s options do, do not draw it yourself: its helper gets a new state for it, written after you reply, which only the scenes asking for it show. Ask for it on a first line `// New state for note <n>: <helper>, "<state name>": <how the thing looks in it, from the note and any picture attached, in one to three sentences>` with a short state name the helper has not got, and call the helper with state: \'<state name>\' wherever the note wants the thing shown that way. Make the note\'s other changes as usual.'
            : 'If a note asks to change how such a thing itself looks, beyond what its helper\'s options do, that is a change to the look, not to this scene: decline it with `// Declined note <n>: This changes how the look draws <thing>: apply it to the look.`';
        // Later runs draw the scene from its beats: one still saying what a note took away would bring it back.
        const replanRule = agent
          ? `Runs after this one (another note, a redraw) draw the scene from its beats${directed ? ' and their staging' : ''}, and would bring back whatever a beat still says. Where your change makes a beat above say what the scene no longer draws, rewrite it with edit_beat: the beat in its own words, changed only so it says what the scene draws now${directed ? ', and its "staged:" line where that no longer holds' : ''}. Only what the notes changed: the plan stays the plan.`
          : `Runs after this one (connecting a cut, another note) draw the scene from its beats${directed ? ' and their staging' : ''}, and would bring back whatever a beat still says. Where your change makes a beat above say what the scene no longer draws, put a first line \`// Plan beat <its seconds>: <the beat in its own words, changed only so it says what the scene draws now>\`${directed ? `, and where its "staged:" line no longer holds, \`// Staged beat <its seconds>: <that line, changed the same way>\`` : ''}, one per line that changes. Only what the notes changed: the plan stays the plan.`;
        const cannot = agent ? 'If you still cannot make a note\'s change, keep the code otherwise as it is and decline the note with decline_note, in one plain sentence.'
          : 'If you still cannot make a note\'s change, keep the code otherwise as it is and put a first line `// Declined note <n>: <one plain sentence why>`, one such line per note you declined.';
        const notes = [...(reviseFor[id] ?? []), ...(agent && cutFor[id] ? ['On the cut into this scene, how it opens from the scene before as that one ends:', ...cutFor[id]] : [])];
        const fix = kind === 'fix' ? `What the creator said about this scene, watching the video. It wins over the defaults above, the colour language and this scene's Must keep: where a note contradicts a Must keep line, follow the note and change only what it asks. It never moves a beat or changes the words on screen. A thing the style has a helper for (its "// Depicts:" lines) is drawn with that helper here as in every scene, never with a drawing of this scene's own, even where a note or another scene draws it otherwise: change it through the helper's options (state, label, size). ${lookChangeRule} ${cannot} ${replanRule}\n${notes.join('\n')}${direction ? `\n\n${direction}` : ''}${pointed(id)}`
          : restyle ? `${convergeChange({ thing: restyle.entity.name, helper: restyle.helper, functions: topFunctions(codes[id].code).map(f => f.name).filter(n => n !== 'draw') })}${direction ? `\n\n${direction}` : ''}` : '';
        // Staged anew to change only what the note asks: a drawn scene is revised from its code to its new staging.
        const revise = restaging && input.restage!.revise && codes[id] ? `The creator asked for this change, and the scene's staging above was revised for it:\n${input.restage!.note?.trim() || 'Follow the staging above.'}\nChange only what this asks; keep everything else as it is drawn: what is where, every beat at its time, the camera and the type.` : '';
        // The whole style goes in the system prompt, the same for every scene, where the prompt cache reads it; a note's
        // revision is shown only the helpers its scene calls, in its request.
        const shared = kind !== 'fix';
        const prompt = revise ? scenePrompt({ doc: lookDoc, index, style, direction: revise, styled: true, refs: Math.min(SCENE_REFS, refs.length), current: codes[id].code, sharedStyle: true, ...(directed && { shots }) })
          : fix ? scenePrompt({ doc: lookDoc, index, direction: fix, styled: true, current: codes[id].code, ...(directed && { shots }),
            // A note's revision is shown only the helpers it calls, and no look references: the scene is drawn in the look already.
            ...(kind === 'fix' ? { style: styleForScene(style, codes[id].code, fix) } : { style, refs: Math.min(SCENE_REFS, refs.length), sharedStyle: true }) }) : scenePrompt({
          doc: lookDoc, index, style, direction: direction || undefined, styled: true, refs: Math.min(SCENE_REFS, refs.length), sharedStyle: true,
          ...(directed && { shots }), ...(plan && { plan: JSON.stringify(plan), stage: staging }), ...(mock && { current: mock, keepBlocking: true }),
          ...(shown?.frames.length && { frames: shown.at.slice(0, shown.frames.length), ...(shown.briefs && { stills: shown.briefs }) }),
          // A quick try on a local model sees finished scenes of the look, as the look library shows them.
          ...(quick && input.engine === 'ollama' && quickExamples.length && { examples: quickExamples }),
        });
        const noteRefs = (noteImages[id] ?? []).slice(0, 2);
        const notePictures = (await Promise.all(noteRefs.map(readRef))).filter((r): r is NonNullable<typeof r> => r !== null).map(r => r.bytes.toString('base64'));
        const images = [...(shown?.frames ?? []).map(picture), ...(kind === 'fix' ? [] : refs.slice(0, SCENE_REFS)), ...notePictures];
        return { prompt, images, shared };
      };
      const one = async (id: string) => {
        const index = doc.scenes.findIndex(s => s.id === id);
        current.drawing.push(id);
        if (look.graph) {
          try { await oneGraph(id, index); } catch (e) { await failed(id, e); }
          finally { current.drawing = current.drawing.filter(x => x !== id); delete current.live[id]; }
          return;
        }
        try {
          const { prompt, images, shared } = await piecesOf(id, index);
          const code = await write([shared ? { role: 'system', content: sceneSystem(style) } : system, { role: 'user', content: prompt, ...(images.length && { images }) }], c => checkScene(style, c, index), 10_000, id, scn(id));
          // A scene drawn again is drawn on its own: it is no longer connected, unless it is connected again.
          await keep(id, code, false);
          revised.add(id);
          for (const m of code.matchAll(/^\s*\/\/\s*Declined note (\d+):\s*(.+)$/gm)) declined.set(Number(m[1]), m[2].trim());
          if (kind === 'fix') for (const m of code.matchAll(/^\s*\/\/\s*New state for note (\d+):\s*([A-Za-z_$][\w$]*)\(?\)?,\s*"([^"]{1,60})":\s*(.+)$/gm)) {
            if (!asked.some(a => a.n === Number(m[1]) && a.helper === m[2] && a.name === m[3])) asked.push({ n: Number(m[1]), helper: m[2], name: m[3].trim(), means: m[4].trim() });
          }
          // The beats it made untrue, by the seconds the prompt showed them at (to a tenth).
          if (kind === 'fix') {
            const beats = beatsOf(doc.scenes[index]), p = { beats: new Map<number, string>(), staged: new Map<number, string>() };
            for (const m of code.matchAll(/^\s*\/\/\s*(Plan|Staged) beat (\d+(?:\.\d+)?)\s*s?:\s*(.+)$/gm)) {
              const k = beats.findIndex(([t]) => Math.abs(t - Number(m[2])) < 0.06), words = m[3].trim().slice(0, 600);
              // A line carried over from an earlier fix, saying what the plan says already, changes nothing.
              if (k < 0 || !words || words === (m[1] === 'Plan' ? beats[k][1] : shots?.[id]?.beats[k])) continue;
              (m[1] === 'Plan' ? p.beats : p.staged).set(k, words);
            }
            if (p.beats.size || p.staged.size) replanned.set(id, p);
          }
        } catch (e) { await failed(id, e); }
        finally { current.drawing = current.drawing.filter(x => x !== id); delete current.live[id]; }
      };
      // Drawn by agents: every scene of the run, a fix run's cuts with them, each agent looking at the end of the scene
      // before as it draws, so no cut is connected after.
      if (input.agent) {
        await drawWithAgents({
          doc, look: () => look, style: () => style, run: current.id, scenes: kind === 'fix' ? [...ids] : queue, mode: input.agent, kind,
          engine: input.engine, model: input.model, ...(input.effort && { effort: input.effort }), ...(input.agentRunner && { runner: input.agentRunner }), signal: current.controller.signal,
          pausing: () => !!current.pausing, say, scn, pieces: async id => { const p = await piecesOf(id, doc.scenes.findIndex(s => s.id === id), true); return { ...p, images: [...new Set(p.images)] }; },
          drawnAs: id => {
            const i = doc.scenes.findIndex(s => s.id === id), code = codes[id]?.code, other = i >= 0 && inVideo && !owns(id) ? sceneLookOf(doc, id) : undefined;
            return code ? { code, style: other?.style ?? style } : undefined;
          },
          keep: async (id, code, connected) => { await keep(id, code, connected); revised.add(id); },
          failed, notes: Object.fromEntries(ids.map(id => [id, fixing.filter(w => w.revise.some(r => r.scene === id) || w.cuts.includes(id)).map(w => w.note.n)])),
          decline, beat: (id, k, words, staged) => {
            const p = replanned.get(id) ?? { beats: new Map<number, string>(), staged: new Map<number, string>() };
            (staged ? p.staged : p.beats).set(k, words);
            replanned.set(id, p);
          },
          note: (scenes, text) => { agentNotes.push({ scenes, text }); },
          live: (id, state) => { if (state) current.live[id] = state; else delete current.live[id]; },
          drawing: now => { current.drawing = now; },
          spent: (cost, usage) => {
            current.cost += cost ?? 0;
            if (usage) current.spent = addSpend(current.spent, { inputTokens: usage.input + usage.cached + (usage.cacheWrite ?? 0), cachedTokens: usage.cached, evalCount: usage.output });
          },
        });
      } else {
        // A pause asked for lets the scenes in hand finish, and starts no other.
        await Promise.all(Array.from({ length: Math.min(AT_ONCE[input.engine], queue.length) }, async () => {
          while (!current.pausing) { const id = queue.shift(); if (!id) break; await one(id); }
        }));
      }
      checkpoint();
      // Producing ends on the cuts the direction carries something across, where either side was just drawn or
      // they were never connected: from the code and the boundaries, as no frames are drawn in this process.
      // Staged anew, the cuts into and out of the scenes staged carry over what their new direction says.
      if ((kind === 'produce' || restaging) && shots && !look.graph && !input.agent) {
        const cuts = doc.scenes.flatMap((s, i) => i > 0 && owns(s.id) && shots[s.id]?.carries?.length && codes[s.id] && codes[doc.scenes[i - 1].id]
          && (ids.includes(s.id) || (ids.includes(doc.scenes[i - 1].id) && !(restaging && undirected.includes(s.id))) || (kind === 'produce' && !codes[s.id].connected)) ? [s.id] : []);
        if (cuts.length) { enter('connect'); await connectAll(cuts, false); }
      }
      // Drawn, then connected as asked: the cut into each scene drawn now whose scene before is drawn too.
      if (kind === 'draw' && input.thenConnect && !look.graph && !input.agent) {
        const failedNow = new Set(current.failed.map(f => f.scene));
        const cuts = doc.scenes.flatMap((s, i) => i > 0 && ids.includes(s.id) && !failedNow.has(s.id) && codes[s.id] && codes[doc.scenes[i - 1].id] ? [s.id] : []);
        if (cuts.length) { enter('connect'); await connectAll(cuts, false); }
      }
      if (kind === 'fix') {
        const cuts = look.graph || input.agent ? [] : ids.filter(id => cutFor[id]);
        if (cuts.length) { enter('connect'); await connectAll(cuts, true); }
        if (asked.length) await addStates();
        if (replanned.size) await replan();
        // A note is addressed once everything it touched was redrawn; it says what was done, and can be reopened.
        const failed = new Set(current.failed.map(f => f.scene)), sc = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
        const fixed = new Map(fixing.filter(w => !declined.has(w.note.n) && [...w.revise.map(r => r.scene), ...w.cuts].every(id => !failed.has(id))).map(w => [w.note.id,
          `In 2D, ${look.name}: ${[...(stated.has(w.note.n) ? [stated.get(w.note.n)!] : []), ...w.revise.map(r => `revised ${sc(r.scene)} at ${r.from.toFixed(1)}–${r.to.toFixed(1)} s${planned.has(r.scene) ? ' and its plan to match' : ''}`), ...w.cuts.map(c => `connected ${sc(c)} to the scene before`)].join('; ')}.`]));
        if (fixed.size || declined.size) await updateStoryboard(doc.id, b => {
          if (!b?.sequence?.notes) return b!;
          const at = Date.now();
          return { ...b, sequence: { ...b.sequence, notes: b.sequence.notes.map(n => {
            if (n.done) return n;
            if (fixed.has(n.id)) { const { declined: _, ...rest } = n; return { ...rest, done: { at, reply: fixed.get(n.id)! } }; }
            return declined.has(n.n) && fixing.some(w => w.note.id === n.id) ? { ...n, declined: { at, reason: `In 2D, ${look.name}: ${declined.get(n.n)!}` } } : n;
          }) } };
        });
      }
    }
  };

  hold((async () => {
    let paused = false, thrown: Error | undefined;
    try { await run(); } catch (e) { if (e === PAUSE) paused = true; else thrown = e as Error; }
    const stopped = current.controller.signal.aborted;
    // What it spent is the look's, however it ended.
    if (current.cost || current.spent) await save(l => ({ ...l, ...(current.cost && { cost: (l.cost ?? 0) + current.cost }), ...(current.spent && { usage: mergeSpend(l.usage, current.spent) }) })).catch(() => undefined);
    const left = current.scenes.filter(id => !current.done.includes(id)).length, at = `${current.done.length} of ${current.scenes.length} scenes drawn`;
    if (thrown) {
      const message = thrown.message, limited = !stopped && isLimit(message);
      say(stopped ? `Stopped: ${at}.` : limited ? `The engine's usage limit was reached${limitResets(message) ? ` (it resets ${limitResets(message)})` : ''}: ${at}.` : `It stopped: ${explainFailure(message).slice(0, 240)}`, stopped ? 'warn' : limited ? 'warn' : 'error');
      return finish({ ok: false, error: stopped ? 'Stopped.' : explainFailure(message) }, { why: stopped ? 'stopped' : limited ? 'limit' : 'failed', ...(!stopped && { reason: message }) });
    }
    // Paused with nothing left to draw or connect, it has simply finished.
    if (paused && (left || kind === 'produce')) {
      say(current.limit ? `Paused at the usage limit: ${at}.` : `Paused: ${at}.`, 'warn');
      return finish({ ok: true }, { why: current.limit ? 'limit' : 'paused', ...(current.limit && { reason: current.limit }) });
    }
    const made = current.done.length || (kind === 'produce' && !ids.length) || !!restyled;
    say(!made ? 'Nothing could be drawn.' : restyled ? `Finished: ${restyled} is drawn anew in the style${current.scenes.length ? `, and ${current.done.length} of ${current.scenes.length} scenes are brought onto it` : ''}${current.failed.length ? `; ${current.failed.length} could not be` : ''}.`
      : `Finished: ${at}${current.failed.length ? `, ${current.failed.length} could not be drawn` : ''}.`, made && !current.failed.length ? 'ok' : 'warn');
    finish(made ? { ok: true } : { ok: false, error: kind === 'connect' || kind === 'fix' ? 'Nothing could be redrawn for it.' : 'No scene could be drawn in the look.' },
      current.failed.length ? { why: 'failed', reason: `${current.failed.length} scene${current.failed.length === 1 ? '' : 's'} could not be drawn.` } : undefined);
  })());
  return publicJob(current);
}

const PHASE_NAME: Record<Look2DJob['phase'], string> = { setup: 'the setup (direction and helpers, one call)', direction: 'the direction', style: 'the style', objects: 'the video\'s objects', scenes: 'the scenes', connect: 'the cuts' };

/** Carry on the run on `board` that ended with work left, from what it saved; with another engine when one is given. */
export async function resumeLook2DJob(board: string, engine?: { engine: ShotEngine; model: string; effort?: string }, client?: ChatClient): Promise<Look2DJob> {
  if (onBoard(board).length) throw fail(409, 'A look is being drawn for this storyboard already.');
  const was = recordOf(board), asked = readJson<RunRequest>(runFile(board, 'request'));
  if (!was || !asked) throw fail(404, 'There is no paused run to carry on for this storyboard.');
  const doc = await readStoryboard(board);
  // Its look is on the storyboard once anything of it was saved; before that, it starts again as it was asked.
  const there = doc.looks2d?.some(l => l.id === was.look);
  const left = was.scenes.filter(id => !was.done.includes(id) && doc.scenes.some(s => s.id === id));
  return startLook2DJob({
    ...asked, ...(engine ? { ...engine, models: undefined } : {}), doc, ...(client && { client }),
    ...(there ? { look: was.look, source: undefined, scenes: was.kind === 'produce' ? asked.scenes : left } : {}),
    resume: { kind: was.kind, done: was.done, log: was.log, ...(was.cost && { cost: was.cost }), ...(was.usage && { usage: was.usage }) },
  });
}

export { transient } from './look2d/calls.ts';
export { cancelLook2DJob, discardLook2DRun, look2DJobStatus, pauseLook2DJob } from './look2d/runs.ts';
export { clearLook2DScenes, compactShared, composeLook2D, deleteLook2D, editLook2DSceneCode, editLook2DShared, editLook2DStyle, markLook2DCurrent, putBackClearedScene, undoLook2DShared, restoreLook2DScene, restoreLook2DStyle, setLook2DFromStills, setSceneLook, useLook2D, useSketchForScene } from './look2d/looks.ts';
