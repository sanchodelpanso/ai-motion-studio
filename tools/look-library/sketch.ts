// Drawing a version in 2D: the style once, then each application, a few at a time, each checked in the sandbox and
// sent back until it runs, and saved as soon as it does.
import { ANIMATIC_SYSTEM, extractCode, repairCodePrompt, scenePrompt, styleUseWarnings, stylePrompt, transitionOf, type SceneExample } from '../../src/storyboard/animatic.ts';
import { beatsOf, durationOf } from '../../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import { showcaseDoc, type LibraryLook, type LookApplication, type LookJob, type LookRunRequest, type LookSketch, type LookVersion } from '../../src/looks/library.ts';
import { checkAnimaticCode, probeTimes, type CodeCheck } from '../animatic-check.ts';
import { updateLibraryLook, versionOf } from '../look-library-store.ts';
import { hold } from '../busy.ts';
import { fail } from '../http.ts';
import { APP_REFS, REPAIRS, begin, clientFor, end, pictures, publicJob } from './runs.ts';

/** Worked examples a local model is shown per application, and the longest scene code shown as one. */
const EXAMPLES = 2;
const EXAMPLE_MAX = 9000;

export interface SketchInput extends LookRunRequest {
  look: LibraryLook;
  version: string;
  /** Draw it afresh: not revised from the drawing of the version it came from. */
  fresh?: boolean;
  /**
   * Draw every application anew on the style the version has (a redraw on a kept style): none is revised from the
   * code of the version it came from, which is shown only as examples of other applications.
   */
  redraw?: boolean;
  /**
   * Only its style, and none of its applications: what a video's parts are written on, in a minute or two rather than
   * the showcase's twenty. The applications are drawn by a later run, which carries on from the style.
   */
  styleOnly?: boolean;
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
  if (input.styleOnly && v.sketch?.style) throw fail(409, `${v.id} has its style drawn already.`);
  if (!v.applications.length && !input.styleOnly) throw fail(400, 'Plan the applications first.');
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
  // Local models are shown finished scenes of this look as worked examples. Only scenes that run on the style this
  // run draws on: the version's own when carrying on, the earlier version's when the style is kept, and the ones
  // this run has drawn. Those drawn in an earlier run come first (often by a stronger model).
  const examples = input.engine === 'ollama';
  const sameStyle = !!before && !!v.sketch && before.style === v.sketch.style;
  const drawnEarlier: Record<string, string> = resume ? { ...(sameStyle ? before!.scenes : {}), ...v.sketch!.scenes } : !restyle && before ? { ...before.scenes } : {};
  const drawnNow: Record<string, string> = {};
  const examplesFor = (app: LookApplication): SceneExample[] => {
    const pool = [...Object.entries(drawnEarlier).map(([id, code]) => ({ id, code, earlier: true })), ...Object.entries(drawnNow).map(([id, code]) => ({ id, code, earlier: false }))]
      .filter(e => e.id !== app.id && e.code.length <= EXAMPLE_MAX)
      .map(e => ({ ...e, app: v.applications.find(a => a.id === e.id) ?? prev?.applications.find(a => a.id === e.id) }))
      .filter(e => e.app);
    const score = (e: typeof pool[number]) => (e.app!.perspective === app.perspective ? 2 : 0) + (e.earlier ? 1 : 0) + Math.min(1, e.code.length / EXAMPLE_MAX);
    return pool.sort((a, b) => score(b) - score(a)).slice(0, EXAMPLES)
      .map(e => ({ title: e.app!.title, note: `${e.app!.perspective} · ${e.app!.domain}`, code: e.code }));
  };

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
  const checkApp = (style: string, code: string, index: number): CodeCheck => {
    const scene = doc.scenes[index], d = durationOf(scene);
    const run = checkAnimaticCode(style, code, transitionOf(scene), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
    return { errors: run.errors, warnings: [...run.warnings, ...styleUseWarnings(style, code)] };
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
    if (input.styleOnly) { await save(s => ({ ...s, ...(current.cost && { cost: current.cost }) })); return end(current, { ok: true }); }
    current.phase = 'applications';
    const queue = todo.map(a => a.id);
    const one = async (id: string) => {
      const index = doc.scenes.findIndex(s => s.id === id), app = v.applications[index];
      current.drawing.push(id);
      try {
        // Revised from its own code, keeping its blocking, unless its plan changed: then drawn afresh.
        const was = !input.redraw && before?.scenes[id] && same(app) ? before.scenes[id] : undefined;
        const direction = [ask, app.note ? `For this application: ${app.note}` : ''].filter(Boolean).join('\n\n');
        const looks = images(APP_REFS);
        const shown = examples ? examplesFor(app) : [];
        const prompt = scenePrompt({ doc, index, style, direction: direction || undefined, current: was, keepBlocking: !!was && !app.note, refs: looks.length, styled: true, ...(shown.length && { examples: shown }) });
        const code = await write([system, { role: 'user', content: prompt, ...(looks.length && { images: looks }) }], c => checkApp(style, c, index), 10_000);
        await save(s => ({ ...s, scenes: { ...s.scenes, [id]: code } }));
        drawnNow[id] = code;
        current.done.push(id);
      } catch (e) {
        if (current.controller.signal.aborted) throw e;
        current.failed.push({ scene: id, error: (e as Error).message });
        await save(s => ({ ...s, failed: [...(s.failed ?? []), { scene: id, error: (e as Error).message }] }));
      } finally {
        current.drawing = current.drawing.filter(x => x !== id);
      }
    };
    // One application at a time: each is shown the others already drawn, so drawing in parallel would have them
    // miss each other as worked examples and race to save the same version.
    for (let id = queue.shift(); id; id = queue.shift()) await one(id);
    await save(s => ({ ...s, ...(current.cost && { cost: current.cost }) }));
    end(current, current.done.length || !todo.length ? { ok: true } : { ok: false, error: 'No application could be drawn.' });
  })().catch(e => end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message })));
  return publicJob(current);
}

/**
 * A version's style written by hand (the chat porting the helpers of stills it drew, say): checked to run on its own
 * and to still run every application drawn on the version, then kept as its style. No model, nothing spent.
 */
export async function styleByHand(look: LibraryLook, version: string, code: string) {
  const v = versionOf(look, version), own = checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]);
  if (own.errors.length) throw fail(400, `The style does not run: ${own.errors.slice(0, 3).join(' ')}`);
  const doc = showcaseDoc(look, v);
  const broken = Object.entries(v.sketch?.scenes ?? {}).flatMap(([id, app]) => {
    const scene = doc.scenes.find(s => s.id === id);
    if (!scene) return [];
    const d = durationOf(scene), r = checkAnimaticCode(code, app, transitionOf(scene), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
    return r.errors.length ? [`${id}: ${r.errors[0]}`] : [];
  });
  if (broken.length) throw fail(400, `Applications drawn on ${v.id} fail on it: ${broken.slice(0, 4).join('; ')}.`);
  await updateLibraryLook(look.id, l => ({ ...l, versions: l.versions.map(x => x.id !== v.id ? x : { ...x, sketch: { scenes: {}, ...x.sketch, style: code, at: Date.now(), engine: 'hand', model: 'hand' } }) }));
  return { look: look.id, version: v.id, chars: code.length, ...(own.warnings.length && { warnings: own.warnings.slice(0, 6) }) };
}
