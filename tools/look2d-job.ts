// Drawing a storyboard in a look, in 2D, in the API process so it carries on when the page closes. It is how the
// look library draws its showcase (a style written in the look, then each scene revised in it keeping its
// blocking), but on this video's own scenes, from its mock. A try draws a few scenes in a look, to compare looks
// by; the look the video is produced in is drawn scene by scene or whole, and its scenes connected so the cuts
// read as one video. Every piece is run in the sandbox and sent back with what failed until it runs, and every
// scene is saved as soon as it is drawn. Producing does all of it in one run: the direction, the style, every scene
// not drawn yet, then the cuts that carry something over. Staged anew (the default), a look is drawn from its
// direction (src/storyboard/direction.ts), written from the explanation: the sketch mock is for review only and
// none of it is sent. Only the mock's layout staging ('keep') sends its plan and frames.
import type { Look2DDone, Look2DJob, Look2DRequest, ShotEngine } from '../src/storyboard/api.ts';
import { ANIMATIC_SYSTEM, connectPrompt, extractCode, repairCodePrompt, scenePrompt, stylePrompt, transitionOf } from '../src/storyboard/animatic.ts';
import { DIRECTOR_SYSTEM, directionRepairPrompt, directorPrompt, readDirection, vocabularyLines, type Direction } from '../src/storyboard/direction.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { contentHash, contentParts } from '../src/storyboard/mock-plan.ts';
import { beatsOf, durationOf, earlierDrawings, noteWork, openNotes, pad2, type Look2D, type Look2DScene, type StoryboardDoc } from '../src/storyboard/types.ts';
import type { LookApplication } from '../src/looks/library.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { checkAnimaticCode, probeTimes, type CodeCheck } from './animatic-check.ts';
import { hold } from './busy.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { explainFailure } from './limits.ts';
import { readLibraryLook, versionOf } from './look-library-store.ts';
import { readRef } from './shot-agent.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { webglBusy } from './webgl-job.ts';
import { renamed } from './sg/format.ts';
import { copyGraphLook, drawGraphObjects, drawGraphScene, graphSystem } from './sg/produce.ts';
import type { SceneDoc } from '../src/sg/types.ts';
import { slidePictureKey, slidePictures } from './slide-pictures.ts';

/** Subject pictures sent with a direction, a style or a video's objects, beside the look's own. */
const MAX_SUBJECT_PICTURES = 12;
import { deleteRenders } from './webgl-store.ts';

/** Replies sent back with what failed before a piece is given up on. */
const REPAIRS = 2;
/** Look references a scene sees; the style sees them all. */
const SCENE_REFS = 2;
const AT_ONCE: Record<ShotEngine, number> = { claude: 3, codex: 3, gemini: 3, ollama: 1 };

interface Live extends Look2DJob { controller: AbortController; cost: number }

const jobs = new Map<string, Live>();
const lasts = new Map<string, Look2DDone>();

const publicJob = ({ controller: _, cost: __, ...j }: Live): Look2DJob => ({ ...j, drawing: [...j.drawing], done: [...j.done], failed: [...j.failed] });
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const picture = (dataUrl: string) => dataUrl.replace(/^data:image\/\w+;base64,/, '');

function clientFor(engine: ShotEngine, effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort);
  // Code comes back in a fenced block, not as JSON.
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort, false);
  if (engine === 'gemini') return new NodeGeminiClient(false);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

/** The storyboard as the prompts read it in the look: its words, pictures and parts in place of its own. */
const inLook = (doc: StoryboardDoc, l: Pick<Look2D, 'notes' | 'refs' | 'spec'>): StoryboardDoc => ({ ...doc, look: { notes: l.notes, refs: l.refs, ...(l.spec && { spec: l.spec }) } });

export interface Look2DJobInput extends Look2DRequest {
  doc: StoryboardDoc;
  client?: ChatClient;
}

/** A scene's brief from its canvas prompt: what it shows and how it is directed, without the canvas parts. */
function graphBrief(prompt: string): string {
  const canvasOnly = /^## (The video's style|The style's helpers|Write it|Look references|The mock\b)/;
  return prompt.split(/\n\n(?=## )/).filter(part => !canvasOnly.test(part)).join('\n\n');
}

export async function startLook2DJob(input: Look2DJobInput): Promise<Look2DJob> {
  const { doc } = input;
  if (jobs.has(doc.id)) throw fail(409, 'A look is already being drawn for this storyboard. Wait for it or stop it.');
  const kind: Look2DJob['kind'] = input.produce ? 'produce' : input.notes?.length ? 'fix' : input.connect ? 'connect' : input.look ? 'draw' : 'try';
  let ids = doc.scenes.filter(s => input.scenes.includes(s.id)).map(s => s.id);
  if (!ids.length && kind !== 'produce' && kind !== 'fix') throw fail(400, 'Pick the scenes to draw.');

  // The look it draws in: one drawn already, or a new try in a library look or the storyboard's art direction.
  let look: Look2D, reference: string | undefined;
  if (input.look) {
    const found = doc.looks2d?.find(l => l.id === input.look);
    if (!found) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
    look = found;
  } else if (input.source?.library) {
    const lib = await readLibraryLook(input.source.library.look), v = versionOf(lib, input.source.library.version);
    // Drawn as scene graphs: the board takes its own copy of the look's graph version, kept as it is now.
    const graph = input.graph ? await copyGraphLook(lib.id, v.id) : undefined;
    look = { id: newId(), name: lib.name, library: { look: lib.id, version: v.id }, notes: v.notes, refs: [...v.refs], ...(v.spec && { spec: v.spec }), ...(graph && { graph }), staging: input.staging ?? 'free', style: '', scenes: {}, at: Date.now(), engine: input.engine, model: input.model };
    reference = v.sketch?.style;
  } else {
    const own = doc.look;
    if (!own?.notes.trim() && !own?.refs.length && !own?.spec) throw fail(400, 'Write an art direction or add look references first, or pick a look from the library.');
    look = { id: newId(), name: 'Art direction', notes: own.notes, refs: [...own.refs], ...(own.spec && { spec: own.spec }), staging: input.staging ?? 'free', style: '', scenes: {}, at: Date.now(), engine: input.engine, model: input.model };
  }
  if ((kind === 'draw' || kind === 'connect' || kind === 'fix') && !look.style && !look.graph) throw fail(409, 'This look has no style yet: try it first.');
  if (kind === 'connect' && look.graph) throw fail(400, 'Connecting cuts is not there yet for a scene graph look: each scene opens on its own transition.');
  // Fixing notes touches only what they are about: per scene, the notes to revise it for, and the notes on its cut in.
  const fixing = kind === 'fix' ? openNotes(doc).filter(n => input.notes!.includes(n.id)).map(n => ({ note: n, ...noteWork(doc, n) })) : [];
  const reviseFor: Record<string, string[]> = {}, cutFor: Record<string, string[]> = {};
  for (const { note, revise, cuts } of fixing) {
    for (const r of revise) (reviseFor[r.scene] ??= []).push(`- Note ${note.n}, ${r.from.toFixed(1)}–${r.to.toFixed(1)} s into this scene: ${note.text}`);
    for (const c of cuts) (cutFor[c] ??= []).push(`- Note ${note.n}: ${note.text}`);
  }
  if (kind === 'fix') {
    if (!fixing.length) throw fail(400, 'Those notes are addressed already, or gone.');
    ids = doc.scenes.filter(s => reviseFor[s.id] || cutFor[s.id]).map(s => s.id);
    const undrawn = doc.scenes.flatMap((s, i) => (reviseFor[s.id] && !look.scenes[s.id]) || (cutFor[s.id] && (!look.scenes[s.id] || !look.scenes[doc.scenes[i - 1]?.id])) ? [`SC ${pad2(i + 1)}`] : []);
    if (undrawn.length) throw fail(400, `Draw ${undrawn.join(', ')} in this look first (or the scene before a cut): a note fixes a drawing.`);
  }
  // Producing draws every scene not drawn in the look yet, or changed since; then it connects the cuts.
  if (kind === 'produce') ids = doc.scenes.filter(s => !look.scenes[s.id] || look.scenes[s.id].hash !== contentHash(s)).map(s => s.id);
  if (kind === 'connect') {
    const missing = ids.filter(id => { const i = doc.scenes.findIndex(s => s.id === id); return i < 1 || !look.scenes[id] || !look.scenes[doc.scenes[i - 1].id]; });
    if (missing.length) throw fail(400, `To connect a scene, it and the scene before it must be drawn in this look first (${missing.join(', ')}).`);
  }

  const current: Live = {
    id: newId(), board: doc.id, look: look.id, name: look.name, kind, engine: input.engine, model: input.model, started: Date.now(),
    phase: !look.graph && (kind === 'try' || (kind === 'produce' && !look.style)) ? 'style' : 'scenes', scenes: ids, drawing: [], done: [], failed: [], repairs: 0, controller: new AbortController(), cost: 0,
    ...(kind === 'try' && input.next?.length && { queued: input.next.length }),
  };
  jobs.set(doc.id, current);
  lasts.delete(doc.id);
  const client = input.client ?? clientFor(input.engine, input.effort);
  const direction = input.direction?.trim() ?? '';
  const lookDoc = inLook(doc, look), staging = look.staging ?? 'keep';

  const finish = (done: Pick<Look2DDone, 'ok' | 'error'>) => {
    lasts.set(doc.id, { id: current.id, board: doc.id, look: look.id, kind, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, drawn: current.done.length, failed: [...current.failed], ...(current.cost && { cost: current.cost }), ...done });
    jobs.delete(doc.id);
    // The next look queued is tried on the storyboard as it is now, unless this one was stopped.
    const [then, ...rest] = kind === 'try' && !current.controller.signal.aborted ? input.next ?? [] : [];
    if (then) readStoryboard(doc.id).then(fresh => startLook2DJob({ ...input, doc: fresh, source: { library: then }, next: rest }))
      .catch(e => console.warn(`Trying the next look on "${doc.id}" did not start: ${(e as Error).message}`));
  };
  /** Change this look on the storyboard as it is now; a try is added the first time, and every try is kept until the creator deletes it. */
  const save = (change: (l: Look2D) => Look2D) => updateStoryboard(doc.id, board => {
    if (!board) throw new Error(`The storyboard "${doc.id}" is gone.`);
    const all = board.looks2d ?? [], was = all.find(l => l.id === look.id);
    if (!was && kind !== 'try' && !(kind === 'produce' && !input.look)) throw new Error('This look was deleted while it was being drawn.');
    const next = change(was ?? look), rest = all.filter(l => l.id !== look.id);
    // Producing makes it the look the video is produced in from its first save.
    return { ...board, looks2d: [next, ...rest], ...(kind === 'produce' && { look2d: look.id }) };
  });

  /** Ask for code until it runs: errors are always sent back, warnings while there are repairs left. */
  const write = async (messages: ChatMessage[], check: (code: string) => CodeCheck, numPredict: number) => {
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 32_768, numPredict });
      current.cost += reply.cost ?? 0;
      const code = extractCode(reply.content);
      const { errors, warnings } = code ? check(code) : { errors: ['The reply has no code in it.'], warnings: [] };
      if (!errors.length && (!warnings.length || attempt >= REPAIRS)) return code;
      if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
      current.repairs++;
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairCodePrompt([...errors, ...warnings]) }];
    }
  };
  const checkScene = (style: string, code: string, index: number) => {
    const scene = doc.scenes[index], d = durationOf(scene);
    return checkAnimaticCode(style, code, transitionOf(scene), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
  };
  /** A style on its own, and with the mock's scenes, which the scenes not drawn in the look yet run on. */
  const checkStyle = (code: string): CodeCheck => {
    const own = checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]);
    if (own.errors.length) return own;
    const broken = doc.scenes.flatMap((s, i) => {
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
    subjectRead ??= input.engine === 'ollama' ? { images: [], slides: [] } : await slidePictures(doc.brief?.presentation, MAX_SUBJECT_PICTURES);
    return { images: subjectRead.images, about: subjectRead.images.length ? { count: subjectRead.images.length, key: slidePictureKey(subjectRead.slides, after + 1) } : undefined };
  };
  const directVideo = async (refs: string[]): Promise<Direction> => {
    const spent = current.cost;
    const subject = await subjectPictures(refs.length);
    const prompt = directorPrompt(doc, { name: look.name, notes: look.notes, ...(look.spec && { spec: look.spec }), pictures: refs.length, examples: await examplesOf(), ...(subject.about && { subjects: subject.about }) });
    const images = [...refs, ...subject.images];
    let messages: ChatMessage[] = [{ role: 'system', content: DIRECTOR_SYSTEM }, { role: 'user', content: prompt, ...(images.length && { images }) }];
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 32_768, numPredict: 16_000 });
      current.cost += reply.cost ?? 0;
      let raw: unknown = null;
      try { raw = extractJson(reply.content); } catch { /* sent back below */ }
      const read = raw ? readDirection(raw, doc, { engine: input.engine, model: input.model, at: Date.now() }) : { errors: ['The reply is not one JSON object.'] };
      if ('direction' in read && read.direction) return { ...read.direction, ...(current.cost > spent && { cost: current.cost - spent }) };
      if (attempt >= REPAIRS) throw new Error(`The direction could not be written: ${read.errors.slice(0, 2).join(' ')}`);
      current.repairs++;
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: directionRepairPrompt(read.errors) }];
    }
  };

  hold((async () => {
    const system: ChatMessage = { role: 'system', content: ANIMATIC_SYSTEM };
    const refs = (await Promise.all(look.refs.map(readRef))).filter(r => r !== null).map(r => r.bytes.toString('base64'));
    // Staged anew, a look is drawn from its direction, written first when it has none.
    if (staging === 'free' && !look.direction && kind !== 'connect') {
      current.phase = 'direction';
      const made = await directVideo(refs);
      look = { ...look, direction: made };
      await save(l => ({ ...l, direction: made }));
    }
    const shots = staging === 'free' ? look.direction?.scenes : undefined;
    let style = look.style;
    // A scene graph look has no style to write: its theme is the board's copy of the look's.
    const graphSystemPrompt = look.graph ? await graphSystem(look.graph) : '';
    let graphNow = look.graph;
    if (!look.graph && (kind === 'try' || (kind === 'produce' && !style))) {
      current.phase = 'style';
      // The sketch's own style is sent only to keep the mock's layout: staged anew, nothing of the mock is.
      const d = look.direction, directed = shots && d ? { vocabulary: vocabularyLines(doc, d), views: Object.fromEntries(Object.entries(d.scenes).map(([id, x]) => [id, x.view])) } : undefined;
      // Staged anew, the style draws the video's things: it sees the subject's own pictures, as the director did.
      const subject = directed ? await subjectPictures(refs.length) : { images: [], about: undefined };
      const prompt = stylePrompt({ doc: lookDoc, direction: direction || undefined, ...(staging === 'keep' && doc.animatic?.style && { current: doc.animatic.style }), pictures: refs.length, restyle: 'scenes', ...(reference && { reference }), ...(directed && { directed }), ...(subject.about && { subjects: subject.about }) });
      const images = [...refs, ...subject.images];
      style = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], checkStyle, 12_000);
      const made = style;
      await save(l => ({ ...l, style: made, at: Date.now(), engine: input.engine, model: input.model, failed: [] }));
    } else await save(l => ({ ...l, failed: [] }));
    // A scene graph look makes the video's objects first, from the direction, so every scene places the same ones.
    if (look.graph && graphNow && look.direction && (kind === 'try' || kind === 'produce') && !Object.keys(graphNow.objects).length) {
      current.phase = 'objects';
      const subject = await subjectPictures(0);
      const made = await drawGraphObjects({ client, model: input.model, signal: current.controller.signal, system: graphSystemPrompt, g: graphNow, vocabulary: vocabularyLines(doc, look.direction), ...(subject.about && { subject: { images: subject.images, ...subject.about } }) });
      current.cost += made.cost;
      await save(l => { graphNow = { ...l.graph!, objects: { ...made.prefabs, ...l.graph!.objects }, materials: { ...made.materials, ...l.graph!.materials } }; return { ...l, graph: graphNow }; });
    }
    current.phase = kind === 'connect' ? 'connect' : 'scenes';

    // Each scene's code as it is now, for connecting: what the look had, and what this run draws.
    const codes: Record<string, { code: string; connected?: boolean }> = Object.fromEntries(Object.entries(look.scenes).map(([id, x]) => [id, { code: x.code, ...(x.connected && { connected: true }) }]));
    const keep = async (id: string, code: string, connected: boolean) => {
      const scene = doc.scenes.find(s => s.id === id)!;
      await save(l => {
        const was = l.scenes[id];
        // The drawing it replaces is kept, with every one before it.
        const next: Look2DScene = {
          code, hash: contentHash(scene), drawnFor: contentParts(scene), at: Date.now(), ...(was && { earlier: [{ code: was.code, at: was.at, hash: was.hash }, ...earlierDrawings(was)] }),
          ...((connected || (was?.connected && was.hash === contentHash(scene))) && { connected: true }),
        };
        return { ...l, scenes: { ...l.scenes, [id]: next } };
      });
      codes[id] = { code, ...(connected && { connected: true }) };
      if (current.scenes.includes(id) && !current.done.includes(id)) current.done.push(id);
    };
    const failed = async (id: string, e: unknown) => {
      if (current.controller.signal.aborted) throw e;
      const error = explainFailure((e as Error).message);
      current.failed.push({ scene: id, error });
      await save(l => ({ ...l, failed: [...(l.failed ?? []).filter(f => f.scene !== id), { scene: id, error }] }));
    };
    /** Connect each of these scenes to the one before, in order: one may carry on from a scene just connected. */
    const revised = new Set<string>();
    /** Notes a revision declined, by number: why. They stay open, with the reason shown. */
    const declined = new Map<number, string>();
    const connectAll = async (which: string[], pictures: boolean) => {
      for (const id of which) {
        const index = doc.scenes.findIndex(s => s.id === id), prev = doc.scenes[index - 1].id;
        current.drawing = [id];
        try {
          const images = pictures ? (input.frames?.[id]?.frames ?? []).slice(0, 2).map(picture) : [];
          const prompt = connectPrompt({ doc: lookDoc, index, style, code: codes[id].code, before: codes[prev].code, pictures: images.length > 0, ...(shots && { shots }),
            ...(cutFor[id] && { note: cutFor[id].join('\n') }), ...(revised.has(prev) && { revisedBefore: true }) });
          const code = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], c => checkScene(style, c, index), 10_000);
          await keep(id, code, true);
        } catch (e) { await failed(id, e); }
        current.drawing = [];
      }
    };

    if (kind === 'connect') await connectAll(ids, true);
    else {
      // Fixing notes revises the scenes they lie in, from their code as drawn, then connects the cuts they span.
      const queue = kind === 'fix' ? ids.filter(id => reviseFor[id]) : [...ids];
      /** A scene drawn as a scene graph, with the objects it made added to the board's look. */
      const oneGraph = async (id: string, index: number) => {
        const scene = doc.scenes[index], d = durationOf(scene), was = look.scenes[id];
        const brief = graphBrief(scenePrompt({ doc: lookDoc, index, style: '', direction: direction || undefined, styled: true, ...(shots?.[id] && { shots }) }));
        const drawn = await drawGraphScene({
          client, model: input.model, signal: current.controller.signal, system: graphSystemPrompt, brief, g: graphNow!,
          id, title: scene.title, duration: d, transition: transitionOf(scene), times: probeTimes(d, beatsOf(scene).map(([t]) => t)),
          ...(kind === 'fix' && was && { current: JSON.parse(was.code) as SceneDoc, change: `What the creator said about this scene, watching the video:\n${reviseFor[id]!.join('\n')}` }),
        });
        current.cost += drawn.cost; current.repairs += drawn.repairs;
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
      const one = async (id: string) => {
        const index = doc.scenes.findIndex(s => s.id === id);
        current.drawing.push(id);
        if (look.graph) {
          try { await oneGraph(id, index); } catch (e) { await failed(id, e); }
          finally { current.drawing = current.drawing.filter(x => x !== id); }
          return;
        }
        try {
          // Staged anew: the scene's direction and its neighbours' boundaries. The mock's layout: its plan and frames.
          const directed = !!shots?.[id];
          const plan = !directed && staging === 'keep' && doc.animatic?.compiled ? doc.mockPlan?.scenes[id]?.plan : undefined;
          const mock = !directed && staging === 'keep' && !plan ? doc.animatic?.scenes[id] : undefined;
          const shown = staging === 'keep' ? input.frames?.[id] : undefined;
          const fix = kind === 'fix' ? `What the creator said about this scene, watching the video. It wins over the defaults above, the colour language and this scene's Must keep: where a note contradicts a Must keep line, follow the note and change only what it asks. It never changes the beats, their times or the words on screen. If you still cannot make a note's change, keep the code otherwise as it is and put a first line \`// Declined note <n>: <one plain sentence why>\`, one such line per note you declined:\n${reviseFor[id].join('\n')}${direction ? `\n\n${direction}` : ''}` : '';
          const prompt = fix ? scenePrompt({ doc: lookDoc, index, style, direction: fix, styled: true, refs: Math.min(SCENE_REFS, refs.length), current: codes[id].code, ...(directed && { shots }) }) : scenePrompt({
            doc: lookDoc, index, style, direction: direction || undefined, styled: true, refs: Math.min(SCENE_REFS, refs.length),
            ...(directed && { shots }), ...(plan && { plan: JSON.stringify(plan), stage: staging }), ...(mock && { current: mock, keepBlocking: true }),
            ...(shown?.frames.length && { frames: shown.at.slice(0, shown.frames.length) }),
          });
          const images = [...(shown?.frames ?? []).map(picture), ...refs.slice(0, SCENE_REFS)];
          const code = await write([system, { role: 'user', content: prompt, ...(images.length && { images }) }], c => checkScene(style, c, index), 10_000);
          // A scene drawn again is drawn on its own: it is no longer connected, unless it is connected again.
          await keep(id, code, false);
          revised.add(id);
          for (const m of code.matchAll(/^\s*\/\/\s*Declined note (\d+):\s*(.+)$/gm)) declined.set(Number(m[1]), m[2].trim());
        } catch (e) { await failed(id, e); }
        finally { current.drawing = current.drawing.filter(x => x !== id); }
      };
      await Promise.all(Array.from({ length: Math.min(AT_ONCE[input.engine], queue.length) }, async () => {
        for (let id = queue.shift(); id; id = queue.shift()) await one(id);
      }));
      // Producing ends on the cuts the direction carries something across, where either side was just drawn or
      // they were never connected: from the code and the boundaries, as no frames are drawn in this process.
      if (kind === 'produce' && shots && !look.graph) {
        const cuts = doc.scenes.flatMap((s, i) => i > 0 && shots[s.id]?.carries?.length && codes[s.id] && codes[doc.scenes[i - 1].id]
          && (ids.includes(s.id) || ids.includes(doc.scenes[i - 1].id) || !codes[s.id].connected) ? [s.id] : []);
        if (cuts.length) { current.phase = 'connect'; await connectAll(cuts, false); }
      }
      if (kind === 'fix') {
        const cuts = look.graph ? [] : ids.filter(id => cutFor[id]);
        if (cuts.length) { current.phase = 'connect'; await connectAll(cuts, true); }
        // A note is addressed once everything it touched was redrawn; it says what was done, and can be reopened.
        const failed = new Set(current.failed.map(f => f.scene)), sc = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
        const fixed = new Map(fixing.filter(w => !declined.has(w.note.n) && [...w.revise.map(r => r.scene), ...w.cuts].every(id => !failed.has(id))).map(w => [w.note.id,
          `In 2D, ${look.name}: ${[...w.revise.map(r => `revised ${sc(r.scene)} at ${r.from.toFixed(1)}–${r.to.toFixed(1)} s`), ...w.cuts.map(c => `connected ${sc(c)} to the scene before`)].join('; ')}.`]));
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
    await save(l => ({ ...l, cost: (l.cost ?? 0) + current.cost }));
    const made = current.done.length || (kind === 'produce' && !ids.length);
    finish(made ? { ok: true } : { ok: false, error: kind === 'connect' || kind === 'fix' ? 'Nothing could be redrawn for it.' : 'No scene could be drawn in the look.' });
  })().catch(e => finish({ ok: false, error: current.controller.signal.aborted ? 'Stopped.' : explainFailure((e as Error).message) })));
  return publicJob(current);
}

export function cancelLook2DJob(board: string) {
  const job = jobs.get(board);
  if (!job) return false;
  job.controller.abort();
  return true;
}

export const look2DJobStatus = (board: string) => {
  const job = jobs.get(board);
  return { job: job ? publicJob(job) : null, last: lasts.get(board) ?? null };
};

/** Produce the video in this look from now on, or (null) in none. */
export async function useLook2D(board: string, id: string | null): Promise<StoryboardDoc> {
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    if (id && !doc.looks2d?.some(l => l.id === id)) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
    const { look2d: _, ...rest } = doc;
    return id ? { ...rest, look2d: id } : rest;
  })).doc;
}

/** The creator deleting a 2D look: its drawings and its WebGL rerenders. */
export async function deleteLook2D(board: string, id: string): Promise<StoryboardDoc> {
  if (jobs.get(board)?.look === id) throw fail(409, 'That look is being drawn. Stop it first.');
  if (webglBusy({ kind: 'board', board, look: id })) throw fail(409, 'A WebGL rerender is running on that look. Stop it first.');
  const { doc } = await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const { look2d, looks2d: _, ...rest } = doc, left = (doc.looks2d ?? []).filter(l => l.id !== id);
    return { ...rest, ...(left.length && { looks2d: left }), ...(look2d && look2d !== id && { look2d }) };
  });
  await deleteRenders({ kind: 'board', board, look: id });
  return doc;
}

/** Put back one of a scene's earlier drawings in a look (0: the newest); the drawing it replaces joins the earlier ones. */
export async function restoreLook2DScene(board: string, id: string, scene: string, index = 0): Promise<StoryboardDoc> {
  if (jobs.get(board)?.look === id) throw fail(409, 'That look is being drawn. Stop it first.');
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const looks2d = (doc.looks2d ?? []).map(l => {
      const s = l.scenes[scene];
      if (l.id !== id) return l;
      const earlier = s ? earlierDrawings(s) : [], back = earlier[index];
      if (!s || !back) throw fail(404, 'There is no such earlier drawing of that scene to put back.');
      const { connected: _, previous: __, ...was } = s;
      const next: Look2DScene = {
        ...was, code: back.code, at: back.at || s.at, hash: back.hash ?? s.hash,
        earlier: [{ code: s.code, at: s.at, hash: s.hash }, ...earlier.filter((_, k) => k !== index)],
      };
      return { ...l, scenes: { ...l.scenes, [scene]: next } };
    });
    return { ...doc, looks2d };
  })).doc;
}

