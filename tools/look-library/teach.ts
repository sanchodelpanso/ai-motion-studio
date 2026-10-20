// Teaching a version's style the look's manner, learnt from its drawn applications.
import { ANIMATIC_SYSTEM, extractCode, missingSkills, repairCodePrompt, teachStylePrompt, transitionOf, type SceneExample } from '../../src/storyboard/animatic.ts';
import { beatsOf, durationOf } from '../../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import { showcaseDoc, type LibraryLook, type LookJob, type LookRunRequest } from '../../src/looks/library.ts';
import { checkAnimaticCode, probeTimes, type CodeCheck } from '../animatic-check.ts';
import { updateLibraryLook, versionOf } from '../look-library-store.ts';
import { hold } from '../busy.ts';
import { fail } from '../http.ts';
import { REPAIRS, begin, clientFor, end, publicJob } from './runs.ts';

export interface TeachInput extends LookRunRequest { look: LibraryLook; version: string; client?: ChatClient }

/** Scenes a style is taught from: the version's longest drawn applications, its fullest use of the look. */
const TEACH_EXAMPLES = 3;

/**
 * Extend a version's style with the look's manner (helpers every scene can compose, and a recipe), learnt from its
 * drawn applications. Run on a version just branched from a drawn one with its drawing: its scenes are kept, and
 * must still run on the extended style. It is removed again if the style cannot be taught.
 */
export function startTeach(input: TeachInput): LookJob {
  const { look } = input, v = versionOf(look, input.version), sketch = v.sketch;
  if (!sketch) throw fail(400, 'Draw it in 2D first: a style is taught from its drawn applications.');
  const current = begin(look, v.id, 'teach', input);
  const client = input.client ?? clientFor(input, false);
  const doc = showcaseDoc(look, v);
  const examples: SceneExample[] = v.applications.filter(a => sketch.scenes[a.id]).sort((a, b) => sketch.scenes[b.id].length - sketch.scenes[a.id].length)
    .slice(0, TEACH_EXAMPLES).map(a => ({ title: a.title, note: `${a.perspective} · ${a.domain}`, code: sketch.scenes[a.id] }));
  const check = (code: string): CodeCheck => {
    const own = checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]);
    const lacking = missingSkills(code);
    const broken = doc.scenes.flatMap((sc, i) => {
      const was = sketch.scenes[sc.id], d = durationOf(sc);
      const { errors } = was ? checkAnimaticCode(code, was, transitionOf(sc), d, probeTimes(d, beatsOf(sc).map(([t]) => t))) : { errors: [] };
      return errors.length ? [`Application ${sc.id}, which runs on this style unchanged, fails with it: ${errors[0]}`] : [];
    });
    return { errors: [...own.errors, ...(lacking.length ? [`The style does not define ${lacking.join(', ')}.`] : []), ...broken.slice(0, 6)], warnings: own.warnings };
  };
  hold((async () => {
    let messages: ChatMessage[] = [{ role: 'system', content: ANIMATIC_SYSTEM }, { role: 'user', content: teachStylePrompt({ name: look.name, notes: v.notes, style: sketch.style, examples }) }];
    let style = '';
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.4, numCtx: 32_768, numPredict: 16_000,
        onStatus: st => { current.phase = st === 'writing' ? 'writing' : 'thinking'; } });
      current.cost += reply.cost ?? 0;
      const code = extractCode(reply.content);
      const { errors, warnings } = code ? check(code) : { errors: ['The reply has no code in it.'], warnings: [] };
      if (!errors.length && (!warnings.length || attempt >= REPAIRS)) { style = code; break; }
      if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairCodePrompt([...errors, ...warnings]) }];
    }
    await updateLibraryLook(look.id, l => ({ ...l, versions: l.versions.map(x => x.id !== v.id || !x.sketch ? x : {
      ...x, sketch: { ...x.sketch, style, taught: { engine: input.engine, model: input.model, at: Date.now() }, ...(current.cost && { cost: (x.sketch.cost ?? 0) + current.cost }) } }) }));
    end(current, { ok: true });
  })().catch(async e => {
    await updateLibraryLook(look.id, l => ({ ...l, versions: l.versions.filter(x => x.id !== v.id) })).catch(() => undefined);
    end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message });
  }));
  return publicJob(current);
}
