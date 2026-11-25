// A lesson board's lesson as the player reads it, and what is wrong with it. A lesson board is a board like a video's
// (showcases/PLAN.md): its scenes are the lesson's steps, one take spanning them all is the stage, and its folder holds
// lesson.json besides: what the learner does in each step. A step rests at the end of its scene, the camera move into
// it. Pure: the API (tools/storyboard-api/lesson.ts) reads the files and hands them here; so can an export.
import { KIT_DEFS } from '../mg/kit.ts';
import { solveTiming } from '../mg/time.ts';
import { channelOf, validate } from '../mg/validate.ts';
import type { ComponentDef, Sequence } from '../mg/types.ts';
import type { Knob, Lesson, Pin, Step } from './types.ts';

/** The player's view of the stage, in frame px, when the lesson does not say otherwise. */
export const LESSON_FRAME: [number, number] = [912, 492];
export const LESSON_FILE = 'lesson.json';

/**
 * A board's lesson.json: what the learner does, and the steps themselves: the board's scenes follow them (stepScenes),
 * each as long as the camera's move into its step, and the stage's take spans them all.
 */
export interface LessonFile {
  /** The take that is the stage, spanning every step's scene. */
  take: string;
  /** Pictures parts print (globalThis.__ASSETS), by id: paths in the board's asset folder. */
  assets?: Record<string, string>;
  knobs?: Record<string, Knob>;
  pins?: Record<string, Pin>;
  steps: (Omit<Step, 'at' | 'title'> & {
    /** Its scene's title too (the scene's own when left out). */
    title?: string;
    /** Seconds of its scene: the camera's move into the step, which then rests (the scene's length when left out; STEP_MOVE for a new one). */
    move?: number;
    /** Where it rests on the take's clock, when not at its scene's end. */
    at?: number;
  })[];
}

/** A new step's scene, when its move is not given: seconds. */
export const STEP_MOVE = 1.2;
/** A step's id, which names its scene: lowercase letters, digits and dashes. */
export const STEP_ID = /^[a-z0-9][a-z0-9-]*$/;

/**
 * The board's scenes as the lesson's steps say: one per step, in their order, each as long as its move (the scene's
 * length as it is when the step does not say), titled as the step is. A scene a step keeps keeps its other fields;
 * a new step's is made by `fresh`. Null when they are so already.
 */
export function stepScenes<S extends LessonScene & { short: string }>(scenes: S[], file: LessonFile, fresh: (id: string, title: string) => S): { scenes: S[]; duration: number } | null {
  let t = 0;
  const next = file.steps.map(st => {
    const was = scenes.find(s => s.id === st.id), title = st.title ?? was?.title ?? st.id;
    const len = Math.max(.1, st.move ?? (was ? was.end - was.start : STEP_MOVE));
    const s: S = { ...(was ?? fresh(st.id, title)), title, short: was && was.short !== was.title ? was.short : title, start: r3(t), end: r3(t + len) };
    t += len;
    return s;
  });
  const same = next.length === scenes.length && next.every((s, i) => s.id === scenes[i].id && s.title === scenes[i].title && s.short === scenes[i].short && s.start === scenes[i].start && s.end === scenes[i].end);
  return same ? null : { scenes: next, duration: r3(t) };
}

export interface LessonScene { id: string; title: string; start: number; end: number }

const LAYOUTS = ['lab', 'split'];
const r3 = (t: number) => Math.round(t * 1000) / 1000;

/**
 * The lesson the player reads (null when it cannot play) and every problem found, each a sentence that names where.
 * `scenes` are the board's, in order; `defs` the components the take may place; `module` the URL of the stage module.
 */
export function lessonOf(a: { id: string; title: string; file: LessonFile; seq: Sequence | null; defs: Record<string, ComponentDef>; scenes: LessonScene[]; module: string; root: string }): { lesson: Lesson | null; problems: string[] } {
  const problems: string[] = [], { file, seq } = a;
  if (!seq) return { lesson: null, problems: [`lesson.json names the take "${file.take}", and the board has no take of that name.`] };
  const defs = { ...KIT_DEFS, ...a.defs };
  for (const p of validate(seq, defs)) if (p.level === 'error') problems.push(`The take: ${p.where}: ${p.message}`);
  try { solveTiming(seq); } catch (e) { problems.push(`The take's timing: ${(e as Error).message}`); }

  const knobs = file.knobs ?? {}, pins = file.pins ?? {};
  for (const [name, k] of Object.entries(knobs)) {
    if (!Array.isArray(k.stops) || k.stops.length < 2) { problems.push(`Knob "${name}" needs at least two stops.`); continue; }
    if (k.start !== undefined && !k.stops.includes(k.start)) problems.push(`Knob "${name}" starts at "${k.start}", which is not one of its stops.`);
    for (const d of k.drives ?? []) {
      const [node, ch] = d.split('.'), inst = seq.instances.find(n => n.id === node);
      if (!inst) { problems.push(`Knob "${name}" drives ${d}, but the take has no node "${node}".`); continue; }
      if (!defs[inst.type]?.channels?.[ch]) { problems.push(`Knob "${name}" drives ${d}, but a ${inst.type} has no channel "${ch}".`); continue; }
      const clash = seq.clips.find(c => c.target === node && channelOf(c) === ch);
      if (clash) problems.push(`Knob "${name}" drives ${d}, and so does the take's clip "${clash.id}". A channel belongs to the learner or to the take, not both.`);
    }
  }
  for (const [id, p] of Object.entries(pins)) if (!seq.instances.some(n => n.id === p.on)) problems.push(`Pin "${id}" is on "${p.on}", which the take has no node of.`);

  // the take's clock starts where its first scene does; each step rests where its scene ends
  const span = seq.span ?? [seq.scene], first = a.scenes.find(s => s.id === span[0]), t0 = first?.start ?? 0;
  const steps: Step[] = [];
  file.steps.forEach(({ move: _move, ...s }, i) => {
    const where = `Step ${i + 1} ("${s.id}")`, scene = a.scenes.find(x => x.id === s.id);
    if (!STEP_ID.test(s.id)) problems.push(`${where}: a step's id is lowercase letters, digits and dashes (it names its scene).`);
    else if (file.steps.findIndex(x => x.id === s.id) !== i) problems.push(`${where}: another step has the same id.`);
    if (!scene) problems.push(`${where} has no scene on the board yet.`);
    else if (!span.includes(s.id)) problems.push(`${where}: the take ${file.take} does not span its scene.`);
    if (!LAYOUTS.includes(s.layout)) problems.push(`${where}: layout is "lab" or "split".`);
    for (const c of s.controls ?? []) if (!knobs[c]) problems.push(`${where} shows the control "${c}", and no knob has that name.`);
    for (const p of s.pins ?? []) if (!pins[p]) problems.push(`${where} shows the pin "${p}", and there is no pin of that name.`);
    for (const [n, v] of Object.entries(s.set ?? {})) if (!knobs[n]?.stops.includes(v)) problems.push(`${where} sets ${n} to "${v}", which is not one of its stops.`);
    const g = s.goal;
    if (g && !knobs[g.knob]) problems.push(`${where}'s goal is on the knob "${g.knob}", and there is none of that name.`);
    else if (g?.kind === 'equals' && !knobs[g.knob].stops.includes(g.value)) problems.push(`${where}'s goal is ${g.knob} at "${g.value}", which is not one of its stops.`);
    else if (g?.kind === 'visited' && !(g.count >= 1 && g.count <= knobs[g.knob].stops.length)) problems.push(`${where}'s goal visits ${g.count} stops of ${g.knob}, which has ${knobs[g.knob].stops.length}.`);
    steps.push({ ...s, title: s.title ?? scene?.title ?? s.id, at: s.at ?? (scene ? r3(scene.end - t0) : 0) } as Step);
  });
  if (!steps.length) problems.push('lesson.json has no steps.');
  const order = steps.map(s => a.scenes.findIndex(x => x.id === s.id)).filter(k => k >= 0);
  if (order.some((k, i) => i && k < order[i - 1])) problems.push('The steps are not in the order of their scenes on the board.');
  for (const s of a.scenes) if (span.includes(s.id) && !file.steps.some(x => x.id === s.id)) problems.push(`The scene "${s.id}" has no step in lesson.json.`);

  const used = new Set(seq.instances.map(n => n.type));
  const stageDefs = Object.fromEntries(Object.entries(a.defs).filter(([t]) => used.has(t)));
  const lesson: Lesson = {
    id: a.id, title: a.title, root: a.root,
    stage: { module: a.module, frame: LESSON_FRAME, scene: { seq, defs: stageDefs } },
    ...(file.assets && { assets: file.assets }),
    knobs, pins, steps,
  };
  return { lesson: steps.length ? lesson : null, problems };
}

/** A stage's look and parts (one source, src/mg/source3d.ts) as the module the player imports: nothing is compiled from a string. */
export const stageModule = (name: string, source: string) => `// ${name}: the stage's look and parts as one module (src/lesson/build.ts)\nexport default function (THREE, LINES, MODELS, ADD) {\n${source}\n}\n`;

/**
 * A comment's last line on a lesson, as the Lesson workspace writes it and reads it back: the step, the knobs' stops,
 * where on the 960 × 600 card (percent) and what is there.
 */
export function lessonNoteLine(w: { step: string; index: number; title: string; knobs: Record<string, string> }, at: { x: number; y: number; on: string }): string {
  const knobs = Object.entries(w.knobs).map(([n, v]) => `, ${n} ${v}`).join('');
  return `[Lesson: step ${w.index + 1} “${w.title}” (${w.step})${knobs}; at x ${Math.round(at.x * 100)}%, y ${Math.round(at.y * 100)}% of the lesson; on ${at.on}]`;
}

/** A lesson comment's state read back from its text, or null when it is not on a lesson. */
export function lessonNoteState(text: string, knobNames: string[]): { step: string; knobs: Record<string, string>; x: number; y: number } | null {
  const m = /\[Lesson: step \d+ “[^”]*” \(([^)]+)\)([^;]*); at x (\d+)%, y (\d+)% of the lesson/.exec(text);
  if (!m) return null;
  const knobs: Record<string, string> = {};
  for (const name of knobNames) { const k = new RegExp(`, ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} ([^,;]+)`).exec(m[2]); if (k) knobs[name] = k[1].trim(); }
  return { step: m[1], knobs, x: +m[3] / 100, y: +m[4] / 100 };
}
/** A comment's words without its lesson line. */
export const lessonNoteWords = (text: string) => text.replace(/\n?\[Lesson:[^\]]*\]\s*$/, '').trim();
