// A lesson board's lesson as the player reads it, and what is wrong with it. A lesson board is a board like a video's
// (showcases/PLAN.md): its scenes are the lesson's steps, one take spanning them all is the stage, and its folder holds
// lesson.json besides: what the learner does in each step. A step rests at the end of its scene, the camera move into
// it. Pure: the API (tools/storyboard-api/lesson.ts) reads the files and hands them here; so can an export.
import { KIT_DEFS } from '../mg/kit.ts';
import { solveTiming } from '../mg/time.ts';
import { channelOf, validate } from '../mg/validate.ts';
import type { ComponentDef, Sequence } from '../mg/types.ts';
import type { Counter, EdLine, Knob, Lesson, Line, Move, Pin, Step, Track } from './types.ts';
import { frameFor, isViewport, VIEWPORT_MAX, VIEWPORT_MIN } from './size.ts';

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
  moves?: Record<string, Move>;
  /** Spoken lines by id: files in the board's asset folder, their words and when each is said. */
  audio?: Record<string, Line>;
  /** The interface's design tokens (Lesson.theme). */
  theme?: Record<string, string>;
  /** How the lesson is framed and the time its story runs to (Lesson.chrome, Lesson.deadline); an editorial one's own things. */
  chrome?: 'card' | 'immersive' | 'editorial' | 'atlas' | 'camera';
  /** The atlas chrome's skin (Lesson.skin) and its words (Lesson.drafting). */
  skin?: 'drafting';
  drafting?: Lesson['drafting'];
  /** The card's size, [width, height] in CSS px (Lesson.viewport): its chrome's own when left out. */
  viewport?: [number, number];
  /** The card takes its page's shape (Lesson.fill). */
  fill?: boolean;
  /** How long a flight between views may take, [least, most] s (Lesson.flight). */
  flight?: [number, number];
  camera?: Lesson['camera'];
  deadline?: { label: string; at: string };
  editorial?: Lesson['editorial'];
  /** Any step opens from the chapter menu (Lesson.free); the room's tone under the lesson (Lesson.ambience). */
  free?: boolean;
  ambience?: Lesson['ambience'];
  /** An explore lesson (Lesson.mode): its home step, its ambient moves, counters and journeys. */
  mode?: 'explore';
  home?: string;
  brand?: string;
  nav?: { label: string; go?: string; match?: string }[];
  actions?: { label: string; id: string; tone?: 'dark' | 'outline' }[];
  sound?: 'off';
  ambient?: string[];
  counters?: Counter[];
  tracks?: Record<string, Track>;
  /** The atlas chrome's guided tour and quote form (Lesson.tour, Lesson.quote). */
  tour?: Lesson['tour'];
  quote?: Lesson['quote'];
  /** The Export workspace's settings, as last used (tools/lesson-export.ts): the player never reads them. */
  export?: Record<string, unknown>;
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

  const knobs = file.knobs ?? {}, pins = file.pins ?? {}, moves = file.moves ?? {}, audio = file.audio ?? {};
  const node = (id: string) => seq.instances.find(n => n.id === id);
  /** A channel the lesson drives (a knob's, a move's): one the take's nodes have, and the take's clips leave alone. */
  const drives = (who: string, d: string) => {
    const [id, ch] = d.split('.'), inst = node(id);
    if (!inst) { problems.push(`${who} drives ${d}, but the take has no node "${id}".`); return; }
    if (!defs[inst.type]?.channels?.[ch]) { problems.push(`${who} drives ${d}, but a ${inst.type} has no channel "${ch}".`); return; }
    const clash = seq.clips.find(c => c.target === id && channelOf(c) === ch);
    if (clash) problems.push(`${who} drives ${d}, and so does the take's clip "${clash.id}". A channel belongs to the lesson or to the take, not both.`);
  };
  for (const [name, k] of Object.entries(knobs)) {
    if (!Array.isArray(k.stops) || k.stops.length < 2) { problems.push(`Knob "${name}" needs at least two stops.`); continue; }
    if (k.start !== undefined && !k.stops.includes(k.start)) problems.push(`Knob "${name}" starts at "${k.start}", which is not one of its stops.`);
    for (const d of k.drives ?? []) drives(`Knob "${name}"`, d);
  }
  const knobbed = new Set(Object.values(knobs).flatMap(k => k.drives ?? []));
  for (const [name, m] of Object.entries(moves)) {
    if (!Array.isArray(m.keys) || !m.keys.length || m.keys.some(k => !Array.isArray(k) || typeof k[0] !== 'number' || typeof k[1] !== 'number')) problems.push(`Move "${name}" needs keys: [[seconds, value], …].`);
    for (const d of m.drives ?? []) { if (knobbed.has(d)) problems.push(`Move "${name}" drives ${d}, which a knob drives: give the move a channel of its own that the part adds.`); else drives(`Move "${name}"`, d); }
  }
  for (const [id, p] of Object.entries(pins)) {
    if (!node(p.on)) problems.push(`Pin "${id}" is on "${p.on}", which the take has no node of.`);
    if (p.card?.button && !file.steps.some(x => x.id === p.card!.button!.go)) problems.push(`Pin "${id}"'s button opens step "${p.card.button.go}", which there is none of.`);
  }
  for (const m of file.ambient ?? []) if (!moves[m]) problems.push(`The ambient move "${m}" is not one of lesson.json's moves.`);
  for (const t of file.nav ?? []) if (t.go && !file.steps.some(x => x.id === t.go)) problems.push(`The top bar's tab "${t.label}" opens step "${t.go}", which there is none of.`);
  for (const c of file.counters ?? []) for (const k of c.knobs ?? []) if (!knobs[k]) problems.push(`The counter "${c.label}" reads the knob "${k}", and there is none of that name.`);
  for (const [id, tr] of Object.entries(file.tracks ?? {})) for (const st of tr.stops ?? []) if (!file.steps.some(x => x.id === st.step)) problems.push(`The journey "${id}" stops at step "${st.step}", which there is none of.`);
  if (file.home && !file.steps.some(x => x.id === file.home)) problems.push(`lesson.json's home is step "${file.home}", which there is none of.`);
  for (const t of file.tour ?? []) if (!file.steps.some(x => x.id === t.step)) problems.push(`The guided tour goes to step "${t.step}", which there is none of.`);
  for (const [id, p] of Object.entries(file.pins ?? {})) if (p.go && !file.steps.some(x => x.id === p.go)) problems.push(`The pin "${id}" opens step "${p.go}", which there is none of.`);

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
    for (const [n, v] of Object.entries(s.set ?? {})) for (const x of Array.isArray(v) ? v : [v]) if (!knobs[n]?.stops.includes(x)) problems.push(`${where} sets ${n} to "${x}", which is not one of its stops.`);
    const g = s.goal;
    if (g?.kind === 'clicked') { if (!node(g.on)) problems.push(`${where}'s goal is a click on "${g.on}", which the take has no node of.`); }
    else if (g?.kind === 'find') {
      if (!g.items?.length) problems.push(`${where}'s find task has nothing to find.`);
      for (const it of g.items ?? []) if (!pins[it.pin]) problems.push(`${where}'s find task asks for the pin "${it.pin}", and there is none of that name.`); else if (!s.pins?.includes(it.pin)) problems.push(`${where}'s find task asks for the pin "${it.pin}", which the step does not show (add it to its pins).`);
    }
    else if (g?.kind === 'listen') { if (!s.phrases?.length) problems.push(`${where}'s listening task needs phrases to hear.`); }
    else if (g?.kind === 'dialogue') { if (!s.dialogue?.length) problems.push(`${where}'s goal is its conversation, and it has no dialogue.`); }
    else if (g?.kind === 'speak') { if (!s.speak) problems.push(`${where}'s goal is the speech check, and it has no speak.`); }
    else if (g?.kind === 'rounds') { if (!s.rounds?.length) problems.push(`${where}'s goal is its game, and it has no rounds.`); }
    else if (g?.kind === 'build') { if (!s.build?.length) problems.push(`${where}'s goal is building sentences, and it has none to build.`); }
    else if (g?.kind === 'talk') { if (!s.talk) problems.push(`${where}'s goal is a live conversation, and it has no talk.`); else if (!s.talk.goals?.length) problems.push(`${where}'s conversation has no tasks for the learner.`); }
    else if (g?.kind === 'total') { for (const k of Object.keys(g.parts ?? {})) if (!knobs[k]) problems.push(`${where}'s total counts the knob "${k}", and there is none of that name.`); }
    else if (g?.kind === 'flow') { if (!s.ed) problems.push(`${where}'s goal is its own task, and it has no editorial layout (ed).`); }
    else if (g?.kind === 'choice') {
      if (!g.options?.length) problems.push(`${where}'s choice has no answers.`);
      else if (g.answer !== undefined) { if (!g.options.includes(g.answer)) problems.push(`${where}'s right answer "${g.answer}" is not one of its answers.`); }
      else if (!g.knob || !knobs[g.knob]) problems.push(`${where}'s choice needs its right answer: \`answer\`, or a knob whose stop is the answer.`);
      else if (g.options.some(o => !knobs[g.knob!].stops.includes(o))) problems.push(`${where}'s answers must be stops of ${g.knob}.`);
    }
    else if (g && !knobs[g.knob]) problems.push(`${where}'s goal is on the knob "${g.knob}", and there is none of that name.`);
    else if (g) {
      const stops = knobs[g.knob].stops, off = (v: string) => !stops.includes(v);
      if (g.kind === 'equals' && off(g.value)) problems.push(`${where}'s goal is ${g.knob} at "${g.value}", which is not one of its stops.`);
      if (g.kind === 'range' && (off(g.from) || off(g.to))) problems.push(`${where}'s goal runs from "${g.from}" to "${g.to}", which are not both stops of ${g.knob}.`);
      if (g.kind === 'visited' && g.stops?.some(off)) problems.push(`${where}'s goal visits ${g.stops.join(', ')}, which are not all stops of ${g.knob}.`);
      if (g.kind === 'visited' && !g.stops?.length && !((g.count ?? 3) >= 1 && (g.count ?? 3) <= stops.length)) problems.push(`${where}'s goal visits ${g.count} stops of ${g.knob}, which has ${stops.length}.`);
    }
    // what it says: every line one the lesson has, every move a line plays one it has
    const lines = [...(s.say ?? []), ...(s.passSay ?? []), ...(s.dialogue ?? [])];
    // an editorial step's lines: the agent's, the learner's model ones, an announcement
    const ed = s.ed, edLines = ed ? [...(ed.say ?? []), ed.reply, ed.brisk, ed.under, ed.blunt?.react, ed.callback?.line, ...(ed.things ?? []).map(t => t.say), ...(ed.replies ?? []).map(r => r.react), ...(ed.asks ?? []).map(a => a.answer)].filter((l): l is EdLine => !!l?.audio).map(l => l.audio).concat([ed.audio, ed.phrase?.audio, ed.blunt?.audio, ed.drill?.audio, ...(ed.props ?? []).map(i => i.word), ...(ed.sentences ?? []).map(b => b.audio), ...(ed.pairs ?? []).flatMap(p => [p.a.audio, p.b.audio]), ...(ed.vocab ?? []).map(v => v.audio), ...(ed.phrases ?? []).map(x => x.audio), ...(ed.asks ?? []).map(a => a.audio)].filter((x): x is string => !!x)) : [];
    if (file.chrome === 'editorial' && !ed) problems.push(`${where} has no editorial layout (ed): an editorial lesson's steps each need one.`);
    for (const id of [...edLines, ...lines.map(l => l.audio),...lines.flatMap(l => (l.choose ?? []).flatMap(o => [o.audio, ...(o.reply ? [o.reply] : [])])), ...(s.phrases ?? []).map(p => p.audio), ...(s.speak ? [s.speak.audio] : []), ...(g?.kind === 'find' ? g.items.map(i => i.audio).filter((a): a is string => !!a) : [])]) if (!audio[id]) problems.push(`${where} says the line "${id}", and lesson.json's audio has none of that name.`);
    for (const l of lines) if (l.move && !moves[l.move]) problems.push(`${where}'s line "${l.audio}" plays the move "${l.move}", and there is none of that name.`);
    if (s.speaker && !node(s.speaker.on)) problems.push(`${where}'s speech points at "${s.speaker.on}", which the take has no node of.`);
    for (const b of s.balloons ?? []) if (!node(b.on)) problems.push(`${where}'s balloon "${b.text}" is on "${b.on}", which the take has no node of.`);
    if (s.sheet) { if (!node(s.sheet.on)) problems.push(`${where}'s drawing is on "${s.sheet.on}", which the take has no node of.`); if (!knobs[s.sheet.knob]?.stops.includes(s.sheet.stop)) problems.push(`${where}'s drawing shows at ${s.sheet.knob} "${s.sheet.stop}", which is not one of its stops.`); }
    for (const hd of s.handles ?? []) { if (!knobs[hd.knob]) problems.push(`${where} draws a handle for the knob "${hd.knob}", and there is none of that name.`); if (!node(hd.on)) problems.push(`${where}'s handle is on "${hd.on}", which the take has no node of.`); }
    if (s.taps) { if (!node(s.taps.on)) problems.push(`${where}'s taps are on "${s.taps.on}", which the take has no node of.`); for (const [piece, m] of Object.entries(s.taps.map)) if (!knobs[m.knob]) problems.push(`${where}: a tap on "${piece}" turns the knob "${m.knob}", and there is none of that name.`); else if (m.to !== undefined && !knobs[m.knob].stops.includes(m.to)) problems.push(`${where}: a tap on "${piece}" sets ${m.knob} to "${m.to}", which is not one of its stops.`); }
    for (const [k, r] of (s.rounds ?? []).entries()) {
      const lines = Array.isArray(r.audio) ? r.audio : [r.audio], answers = Array.isArray(r.answer) ? r.answer : [r.answer];
      for (const id of lines) if (!audio[id]) problems.push(`${where}'s round ${k + 1} plays "${id}", and lesson.json's audio has none of that name.`);
      if (answers.length !== (Array.isArray(r.audio) ? lines.length : 1) || answers.some(a => !(a >= 0 && a < r.chips.length))) problems.push(`${where}'s round ${k + 1} needs one right chip for each line, among its ${r.chips.length} chips.`);
    }
    for (const [k, b] of (s.build ?? []).entries()) if (!audio[b.audio]) problems.push(`${where}'s sentence ${k + 1} plays "${b.audio}", and lesson.json's audio has none of that name.`);
    if (s.clock && !/^\d{1,2}:\d{2}$/.test(s.clock)) problems.push(`${where}'s clock "${s.clock}" is a time as hh:mm.`);
    for (const it of s.pack?.items ?? []) { if (!knobs[it.knob]) problems.push(`${where} packs "${it.label}" with the knob "${it.knob}", and there is none of that name.`); if (it.img && !file.assets?.[it.img]) problems.push(`${where} shows "${it.label}" as the picture "${it.img}", which lesson.json's assets have none of.`); }
    for (const [what, k] of [['ring', s.ring?.knob], ['meter', s.meter?.knob], ['comparison', s.compare?.knob], ['viewfinder', s.viewfinder?.knob]] as const) if (k !== undefined && !knobs[k]) problems.push(`${where}'s ${what} is for the knob "${k}", and there is none of that name.`);
    if (s.meter && knobs[s.meter.knob] && !knobs[s.meter.knob].stops.includes(s.meter.zero)) problems.push(`${where}'s meter reads 0 EV at "${s.meter.zero}", which is not a stop of ${s.meter.knob}.`);
    if (s.compare && knobs[s.compare.knob] && !knobs[s.compare.knob].stops.includes(s.compare.with)) problems.push(`${where} compares with "${s.compare.with}", which is not a stop of ${s.compare.knob}.`);
    for (const id of [s.ring?.on, s.hover?.on, ...(s.viewfinder?.reticles ?? []).map(r => r.on)]) if (id && !node(id)) problems.push(`${where} points at "${id}", which the take has no node of.`);
    for (const m of [...(s.enter ?? []), ...(s.onPass ?? []), ...(s.idle ? [s.idle] : []), ...(s.hover ? [s.hover.move] : [])]) if (!moves[m]) problems.push(`${where} plays the move "${m}", and there is none of that name.`);
    for (const v of s.views ?? []) if (!file.steps.some(x => x.id === v.step)) problems.push(`${where}'s view "${v.label}" is step "${v.step}", which there is none of.`);
    if (s.track && !file.tracks?.[s.track]) problems.push(`${where} is a stop of the journey "${s.track}", which lesson.json's tracks have none of.`);
    if (s.secondary && !(s.secondary.id && !s.secondary.go) && !file.steps.some(x => x.id === s.secondary!.go)) problems.push(`${where}'s button "${s.secondary.label}" opens step "${s.secondary.go}", which there is none of.`);
    steps.push({ ...s, title: s.title ?? scene?.title ?? s.id, at: s.at ?? (scene ? r3(scene.end - t0) : 0) } as Step);
  });
  if (!steps.length) problems.push('lesson.json has no steps.');
  if (file.viewport !== undefined && !isViewport(file.viewport)) problems.push(`lesson.json's viewport is [width, height] in whole px, from ${VIEWPORT_MIN.join(' × ')} to ${VIEWPORT_MAX.join(' × ')}: the chrome's own size is used.`);
  const order = steps.map(s => a.scenes.findIndex(x => x.id === s.id)).filter(k => k >= 0);
  if (order.some((k, i) => i && k < order[i - 1])) problems.push('The steps are not in the order of their scenes on the board.');
  for (const s of a.scenes) if (span.includes(s.id) && !file.steps.some(x => x.id === s.id)) problems.push(`The scene "${s.id}" has no step in lesson.json.`);

  const used = new Set(seq.instances.map(n => n.type));
  const stageDefs = Object.fromEntries(Object.entries(a.defs).filter(([t]) => used.has(t)));
  const lesson: Lesson = {
    id: a.id, title: a.title, root: a.root,
    // the picture's frame: its place on the card (size.ts), the whole card for an immersive lesson
    stage: { module: a.module, frame: frameFor(file), scene: { seq, defs: stageDefs } },
    ...(isViewport(file.viewport) && { viewport: file.viewport }), ...(file.fill && { fill: true }), ...(Array.isArray(file.flight) && file.flight.length === 2 && file.flight.every(n => typeof n === 'number' && n > 0) && { flight: file.flight }),
    ...(file.assets && { assets: file.assets }),
    knobs, pins, ...(file.moves && { moves: file.moves }), ...(file.audio && { audio: file.audio }), ...(file.theme && { theme: file.theme }),
    ...(file.mode && { mode: file.mode }), ...(file.home && { home: file.home }), ...(file.brand && { brand: file.brand }), ...(file.nav && { nav: file.nav }), ...(file.actions && { actions: file.actions }), ...(file.sound && { sound: file.sound }), ...(file.ambient && { ambient: file.ambient }), ...(file.counters && { counters: file.counters }), ...(file.tracks && { tracks: file.tracks }), ...(file.tour && { tour: file.tour }), ...(file.quote && { quote: file.quote }),
    ...(file.chrome && { chrome: file.chrome }), ...(file.skin && { skin: file.skin }), ...(file.drafting && { drafting: file.drafting }), ...(file.camera && { camera: file.camera }), ...(file.deadline && { deadline: file.deadline }), ...(file.editorial && { editorial: file.editorial }), ...(file.free && { free: true }), ...(file.ambience && { ambience: file.ambience }),
    steps,
  };
  return { lesson: steps.length ? lesson : null, problems };
}

/** A stage's look and parts (one source, src/mg/source3d.ts) as the module the player imports: nothing is compiled from a string. */
export const stageModule = (name: string, source: string) => `// ${name}: the stage's look and parts as one module (src/lesson/build.ts)\nexport default function (THREE, LINES, MODELS, ADD) {\n${source}\n}\n`;

/**
 * A comment's last line on a lesson, as the Lesson workspace writes it and reads it back: the step, the knobs' stops,
 * where on the 960 × 600 card (percent) and what is there.
 */
export function lessonNoteLine(w: { step: string; index: number; title: string; knobs: Record<string, string> }, at: { x: number; y: number; on: string; area?: LessonArea }): string {
  const pct = (v: number) => Math.round(v * 100), a = at.area;
  const area = a ? `; area x ${pct(a.x)}–${pct(a.x + a.w)}%, y ${pct(a.y)}–${pct(a.y + a.h)}%` : '';
  const knobs = Object.entries(w.knobs).map(([n, v]) => `, ${n} ${v}`).join('');
  return `[Lesson: step ${w.index + 1} “${w.title}” (${w.step})${knobs}; at x ${Math.round(at.x * 100)}%, y ${Math.round(at.y * 100)}% of the lesson${area}; on ${at.on}]`;
}

/** A part of the lesson's card dragged over for a comment, as fractions of it. */
export interface LessonArea { x: number; y: number; w: number; h: number }

/** A lesson comment's state read back from its text, or null when it is not on a lesson. */
export function lessonNoteState(text: string, knobNames: string[]): { step: string; knobs: Record<string, string>; x: number; y: number; area?: LessonArea } | null {
  const m = /\[Lesson: step \d+ “[^”]*” \(([^)]+)\)([^;]*); at x (\d+)%, y (\d+)% of the lesson/.exec(text);
  if (!m) return null;
  const knobs: Record<string, string> = {};
  for (const name of knobNames) { const k = new RegExp(`, ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} ([^,;]+)`).exec(m[2]); if (k) knobs[name] = k[1].trim(); }
  const a = /% of the lesson; area x (\d+)–(\d+)%, y (\d+)–(\d+)%/.exec(text);
  const area = a ? { x: +a[1] / 100, y: +a[3] / 100, w: (+a[2] - +a[1]) / 100, h: (+a[4] - +a[3]) / 100 } : undefined;
  return { step: m[1], knobs, x: +m[3] / 100, y: +m[4] / 100, ...(area && { area }) };
}
/** A comment's words without its lesson line. */
export const lessonNoteWords = (text: string) => text.replace(/\n?\[Lesson:[^\]]*\]\s*$/, '').trim();
