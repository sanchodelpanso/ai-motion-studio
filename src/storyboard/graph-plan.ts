// A plan written as the draft of a motion graph (docs/motion-graph-plan.md, MG-20): for every scene, its narration as
// one text with tags, and the things on screen. The tags say when: a pause is [pause 2], and what happens to a thing
// lands on the word that follows its tag ([in cpu] Every processor…, [cpu.lit] runs). Nothing is said in prose about the
// picture: the planner's draft is the backbone the sequence agent completes (positions, camera, lengths, the component
// contracts), so the plan is not written twice, once in English and once as a graph.
//
// This file reads and writes that text (parseScript, scriptOf), tells the planner the form (graphPlanningSystem,
// graphBoardPrompt) and turns what it wrote into a storyboard (normalizeGraphBoard). Times are worked out here from the
// words, as they are for every plan, until the voice is measured.
import { sourceHeading } from './markdown-source.ts';
import { GREYS, estimateSeconds, slug, speechRate, text, type BoardRequest, type PlanningGuidance } from './generate.ts';
import { LENGTH_TOLERANCE, SENTENCE_BREAK, SHORT_TOLERANCE, anchoredTimes, checkStoryboard, isPause, newPartId, timecode, type Cue, type DraftClip, type DraftNode, type Entity, type NarrationItem, type ProductionTarget, type SceneDraft, type StoryboardDoc, type StoryScene } from './types.ts';

/** Raised whenever the graph planner's instructions change, so a board says which ones planned it. */
export const GRAPH_PLANNING_VERSION = 9;
/** The kit's types a draft can place without naming them: the engine draws them in every look. */
export const DRAFT_KIT = ['text', 'media', 'tag', 'flow', 'focus', 'group'] as const;
/** The channels the kit's types have besides "in" (src/mg/kit.ts). */
const KIT_CHANNELS: Record<string, string[]> = { text: [], media: ['play'], tag: [], flow: ['run'], focus: [], group: [] };
/** How the video is shown, as an approach says it (library/approaches): all 2D, 2D and 3D worlds, or all 3D. */
export type Medium = '2d' | 'mixed' | '3d';

const ID = /^[a-z][a-z0-9-]{0,39}$/;
const CHANNEL = /^[a-z][a-z0-9-]{0,23}$/;
const PAUSE_DEFAULT = 1.5, PAUSE_MIN = 0.3, PAUSE_MAX = 20;
const round1 = (n: number) => Math.round(n * 10) / 10;

type Action = { verb: DraftClip['verb']; ids: string[]; channel?: string; to?: number } | { sfx: string };

/** One action of a tag: "in a b", "out a", "a.open", "a.count=2", "sfx a soft click". */
function readAction(src: string): Action | string {
  const t = src.trim();
  const io = /^(in|out)\s+(.+)$/i.exec(t);
  if (io) return { verb: io[1].toLowerCase() === 'in' ? 'enter' : 'exit', ids: io[2].split(/[\s,]+/).filter(Boolean) };
  const sfx = /^sfx\s+(.+)$/i.exec(t);
  if (sfx) return { sfx: sfx[1].trim() };
  const drive = /^([a-z][\w-]*)\.([a-z][\w-]*)(?:\s*=\s*(-?\d+(?:\.\d+)?))?$/i.exec(t);
  if (drive) return { verb: 'drive', ids: [drive[1]], channel: drive[2].toLowerCase(), ...(drive[3] !== undefined && { to: Number(drive[3]) }) };
  return `"[${t}]" is not a tag: write [pause 2], [in a b], [out a], [a.channel], [a.channel=2] or [sfx what is heard].`;
}

/** A pause tag: "pause", "pause 2", "pause 1.5s", "pause 2: in a; a.lit". */
function readPause(inner: string): { seconds: number; actions: string[] } | null {
  const m = /^pause(?:\s+(\d+(?:\.\d+)?)\s*s?)?\s*(?::\s*(.*))?$/i.exec(inner.trim());
  if (!m) return null;
  const asked = m[1] === undefined ? PAUSE_DEFAULT : Number(m[1]);
  return { seconds: round1(Math.min(PAUSE_MAX, Math.max(PAUSE_MIN, asked))), actions: (m[2] ?? '').split(';').map(a => a.trim()).filter(Boolean) };
}

export interface ParsedScript {
  narration: NarrationItem[];
  clips: DraftClip[];
  /** Sounds, each on the part it plays with. */
  sfx: { text: string; part: string; end?: true }[];
  errors: string[];
}

/**
 * A scene's narration with its tags, as parts and the clips that land on them. A tag lands on the word after it; one
 * after a sentence's last word lands as that word ends; actions written inside a pause ([pause 2: in a]) land in the
 * pause. Parts keep the ids of `known` where their words are the same, or where they stand in the same place (a
 * sentence reworded keeps its id, and so its voice clip and every anchor on it); everything else gets a new one.
 */
export function parseScript(script: string, nodes: DraftNode[], known: NarrationItem[] = []): ParsedScript {
  const errors: string[] = [], byId = new Map(nodes.map(n => [n.id, n]));
  type Run = { words: string[]; at: Map<number, { raw: string; action: Action }[]> };
  const seq: ({ run: Run } | { pause: number; actions: { raw: string; action: Action }[] })[] = [];
  let run: Run = { words: [], at: new Map() };
  const close = () => { if (run.words.length || run.at.size) seq.push({ run }); run = { words: [], at: new Map() }; };
  const actionsOf = (list: string[]) => list.flatMap(raw => { const a = readAction(raw); if (typeof a === 'string') { errors.push(a); return []; } return [{ raw, action: a }]; });
  for (const token of script.match(/\[[^\]]*\]|[^\s[\]]+/g) ?? []) {
    if (!token.startsWith('[')) { run.words.push(token); continue; }
    const inner = token.slice(1, -1).trim(), pause = readPause(inner);
    if (pause) { close(); seq.push({ pause: pause.seconds, actions: actionsOf(pause.actions) }); continue; }
    const list = run.at.get(run.words.length) ?? [];
    list.push(...actionsOf(inner.split(';')));
    run.at.set(run.words.length, list);
  }
  close();

  // The parts in order, each a sentence or a pause, with the actions that land on it.
  type Placed = { raw: string; action: Action; word: number; end?: true };
  const parts: ({ say: string; placed: Placed[] } | { pause: number; placed: Placed[] })[] = [];
  for (const item of seq) {
    if ('pause' in item) { parts.push({ pause: item.pause, placed: item.actions.map(a => ({ ...a, word: 0 })) }); continue; }
    const { words, at } = item.run;
    if (!words.length) { errors.push(`${[...at.values()].flat().map(a => `[${a.raw}]`).join(' ')} stands where no word follows: put it before a word, or inside a pause ([pause 1: ${[...at.values()].flat().map(a => a.raw).join('; ')}]).`); continue; }
    const sentences = words.join(' ').split(SENTENCE_BREAK).map(x => x.trim()).filter(Boolean);
    let first = 0;
    for (const say of sentences) {
      const n = say.split(/\s+/).length, placed: Placed[] = [];
      for (let w = 0; w < n; w++) for (const a of at.get(first + w) ?? []) placed.push({ ...a, word: w });
      if (first + n === words.length) for (const a of at.get(words.length) ?? []) placed.push({ ...a, word: n - 1, end: true });
      parts.push({ say, placed });
      first += n;
    }
  }

  // Ids: the same words keep their part's id, then a part in the same place keeps it, then a new one.
  const spokenKnown = known.filter(k => !isPause(k)), pausesKnown = known.filter(isPause);
  const used = new Set<string>(), taken = new Set(known.map(k => k.id));
  const fresh = () => { const id = newPartId(taken); taken.add(id); return id; };
  const sentences = parts.filter((p): p is { say: string; placed: Placed[] } => 'say' in p);
  const ids = new Map<object, string>();
  for (const p of sentences) { const k = spokenKnown.find(x => !used.has(x.id) && 'say' in x && x.say === p.say); if (k) { ids.set(p, k.id); used.add(k.id); } }
  sentences.forEach((p, i) => { if (ids.has(p)) return; const k = spokenKnown[i]; if (k && !used.has(k.id)) { ids.set(p, k.id); used.add(k.id); } });
  let pauseN = 0;
  const narration: NarrationItem[] = [], clips: DraftClip[] = [], sfx: ParsedScript['sfx'] = [];
  for (const p of parts) {
    let id: string;
    if ('say' in p) { id = ids.get(p) ?? fresh(); narration.push({ id, say: p.say }); }
    else { const k = pausesKnown[pauseN++]; id = k && !used.has(k.id) ? k.id : fresh(); used.add(id); narration.push({ id, pause: 'Hold', seconds: p.pause }); }
    for (const { raw, action, word, end } of p.placed) {
      if ('sfx' in action) { sfx.push({ text: action.sfx, part: id, ...(end && { end }) }); continue; }
      for (const target of action.ids) {
        const node = byId.get(target);
        if (!node) { errors.push(`[${raw}] names "${target}", which is not a node of the scene (its nodes: ${nodes.map(n => n.id).join(', ') || 'none'}).`); continue; }
        if (action.verb === 'drive') {
          if (action.channel === 'in') { errors.push(`[${raw}]: "in" is the node's entrance: write [in ${target}] or [out ${target}].`); continue; }
          if (!CHANNEL.test(action.channel!)) { errors.push(`[${raw}]: a channel is a short lowercase name ("open", "lit", "count").`); continue; }
          const kit = KIT_CHANNELS[node.type];
          if (kit && !kit.includes(action.channel!)) { errors.push(`[${raw}]: a ${node.type} has ${kit.length ? `only the channel ${kit.join(', ')}` : 'no channel but its entrance'}.`); continue; }
        }
        clips.push({ target, verb: action.verb, ...(action.channel && { channel: action.channel }), ...(action.to !== undefined && action.to !== 1 && { to: action.to }), part: id, word, ...(end && { end }) });
      }
    }
  }
  if (!narration.some(n => !isPause(n))) errors.push('The narration has no spoken sentence: a hold sits inside a narrated scene, as a pause.');
  return { narration, clips, sfx, errors };
}

const num = (n: number) => String(Math.round(n * 100) / 100);
/** A clip's action as a tag says it. */
const actionText = (c: DraftClip) => c.verb === 'enter' ? `in ${c.target}` : c.verb === 'exit' ? `out ${c.target}` : `${c.target}.${c.channel}${c.to !== undefined && c.to !== 1 ? `=${num(c.to)}` : ''}`;
/** Actions in the order written, the entrances and exits beside each other joined in one ("in a b"). */
function joined(clips: DraftClip[]): string[] {
  const out: { verb: string; text: string }[] = [];
  for (const c of clips) {
    const last = out.at(-1);
    if (last && c.verb !== 'drive' && last.verb === c.verb) last.text += ` ${c.target}`;
    else out.push({ verb: c.verb, text: actionText(c) });
  }
  return out.map(o => o.text);
}

/** A scene's narration with its tags: the text the planner wrote and the creator edits, worked out from its parts. */
export function scriptOf(s: Pick<StoryScene, 'narration' | 'draft' | 'sfx'>): string {
  const clips = s.draft?.clips ?? [], sounds = (s.sfx ?? []).filter(c => c[2]?.part);
  return s.narration.map(n => {
    const mine = clips.filter(c => c.part === n.id), heard = sounds.filter(c => c[2]!.part === n.id);
    if (isPause(n)) {
      const inside = [...joined(mine), ...heard.map(c => `sfx ${c[1]}`)];
      return `[pause ${num(n.seconds ?? PAUSE_DEFAULT)}${inside.length ? `: ${inside.join('; ')}` : ''}]`;
    }
    const words = n.say.split(/\s+/).filter(Boolean);
    const tags = (list: DraftClip[]) => joined(list).map(t => `[${t}]`);
    const at = words.map((w, i) => [...tags(mine.filter(c => c.word === i && !c.end)), ...(i === 0 ? heard.filter(c => c[2]!.at !== 'end').map(c => `[sfx ${c[1]}]`) : []), w].join(' '));
    const after = [...tags(mine.filter(c => c.end || c.word >= words.length)), ...heard.filter(c => c[2]!.at === 'end').map(c => `[sfx ${c[1]}]`)];
    return [...at, ...after].join(' ');
  }).join(' ');
}

/** A scene's draft as a line per node: what the Plan page and the chat show of it. */
export const draftLines = (s: Pick<StoryScene, 'draft'>) => (s.draft?.nodes ?? []).map(n => `${n.id} · ${n.type} · ${n.about}`);

/** The nodes a model wrote for a scene, checked: ids, a type the video names (or the kit's), what each is here. */
export function nodesFrom(v: unknown, types: Set<string>, where: string, errors: string[]): DraftNode[] {
  const raw = Array.isArray(v) ? v as Record<string, unknown>[] : [];
  if (!raw.length) { errors.push(`${where} has no "nodes": list the things on screen.`); return []; }
  const seen = new Set<string>(), nodes: DraftNode[] = [];
  for (const [k, n] of raw.entries()) {
    // A type is matched as "types" names it: slugged, so "company_tag" is the type "company-tag".
    const id = text(n?.id), type = slug(text(n?.type), 40), about = text(n?.about);
    if (!ID.test(id)) { errors.push(`${where}: node ${k + 1} needs an id in lowercase letters, digits and dashes ("cpu", "row-2").`); continue; }
    if (seen.has(id)) { errors.push(`${where}: two nodes are called "${id}".`); continue; }
    seen.add(id);
    if (!type || !(types.has(type) || (DRAFT_KIT as readonly string[]).includes(type))) errors.push(`${where}: node "${id}" is a "${type}", which is not in "types" nor one of the kit's (${DRAFT_KIT.join(', ')}).`);
    if (!about) errors.push(`${where}: node "${id}" needs "about": what it is here, in a sentence.`);
    const params = n?.params && typeof n.params === 'object' && !Array.isArray(n.params)
      ? Object.fromEntries(Object.entries(n.params as Record<string, unknown>).filter((e): e is [string, string | number | boolean] => ['string', 'number', 'boolean'].includes(typeof e[1]))) : undefined;
    nodes.push({ id, type, about: about.slice(0, 600), ...(params && Object.keys(params).length && { params }), ...(n?.set === true && { set: true }) });
  }
  const ids = new Set(nodes.map(n => n.id));
  for (const n of nodes) {
    const p = n.params ?? {};
    if (n.type === 'text' && !text(p.text)) errors.push(`${where}: text "${n.id}" needs params.text, the words it shows.`);
    if (n.type === 'media' && !text(p.asset)) errors.push(`${where}: media "${n.id}" needs params.asset, the picture's name.`);
    for (const k of n.type === 'flow' ? ['from', 'to'] : n.type === 'tag' || n.type === 'focus' ? ['to'] : []) {
      const ref = text(p[k]).split('.')[0];
      if (!ids.has(ref) || ref === n.id) errors.push(`${where}: ${n.type} "${n.id}" needs params.${k}, another node of the scene it points ${k}.`);
    }
  }
  return nodes;
}

/**
 * A scene as a model wrote it, at `start`: its nodes, its narration and tags parsed, timed by its words, the kit's
 * text nodes listed as its words on screen. The fields a plan in prose had are left empty.
 */
function sceneFrom(s: Record<string, unknown>, i: number, place: { id: string; chapter: string; start: number; types: Set<string>; medium?: Medium; known?: StoryScene }): { scene: StoryScene; errors: string[] } {
  const errors: string[] = [], where = `Scene "${place.id}"`;
  const nodes = nodesFrom(s.nodes, place.types, where, errors);
  const script = typeof s.narration === 'string' ? s.narration : Array.isArray(s.narration) ? (s.narration as unknown[]).filter(x => typeof x === 'string').join(' ') : '';
  if (!script.trim()) errors.push(`${where} has no "narration": the script read aloud, as one text with its tags.`);
  const parsed = parseScript(script, nodes, place.known?.narration);
  errors.push(...parsed.errors.map(e => `${where}: ${e}`));
  const dim = place.medium === '3d' || (place.medium !== '2d' && s.dim === '3d') ? '3d' as const : undefined;
  const duration = Math.round(Math.min(120, Math.max(4, estimateSeconds(parsed.narration))) * 2) / 2;
  const title = text(s.title) || `Scene ${i + 1}`;
  const draft: SceneDraft = { nodes, clips: parsed.clips, ...(dim && { dim }) };
  const base: StoryScene = {
    id: place.id, title, short: text(s.short) || title.split(/\s+/).slice(0, 2).join(' '),
    start: place.start, end: place.start + duration, category: place.chapter, chapter: place.chapter,
    camera: { shot: '', angle: '', move: '', transition: i ? 'Cut' : 'Fade up from black' },
    narration: parsed.narration, visuals: [], motion: [], composition: '',
    onScreen: nodes.filter(n => n.type === 'text').map(n => String(n.params?.text ?? '')).filter(Boolean),
    thumb: 0.5, draft,
  };
  const sfx: Cue[] = anchoredTimes(base, parsed.sfx.map((x): Cue => [0, x.text, { part: x.part, ...(x.end && { at: 'end' as const }) }])).sort((a, b) => a[0] - b[0]);
  return { scene: { ...base, ...(sfx.length && { sfx }) }, errors };
}

/** The kinds of thing the video shows, as the model named them: {"server": "what it is"} or [{id, means}]. */
function typesFrom(v: unknown): Entity[] {
  const list = Array.isArray(v) ? (v as Record<string, unknown>[]).map(e => [text(e?.id) || text(e?.name), text(e?.means) || text(e?.about)] as const)
    : v && typeof v === 'object' ? Object.entries(v as Record<string, unknown>).map(([k, m]) => [k, typeof m === 'string' ? m.trim() : text((m as Record<string, unknown>)?.means)] as const) : [];
  const seen = new Set<string>();
  return list.flatMap(([raw, means]) => {
    const id = slug(raw, 40);
    if (!id || seen.has(id) || (DRAFT_KIT as readonly string[]).includes(id)) return [];
    seen.add(id);
    return [{ id, name: raw.replace(/[-_]+/g, ' ').replace(/^\w/, c => c.toUpperCase()), means }];
  });
}

export interface GraphNormalizeOptions {
  /** The approach's medium: "2d" leaves every scene flat, "3d" makes every one a world, "mixed" keeps what the planner marked. */
  medium?: Medium;
  /** The script the creator wrote (brief.script): a plan whose narration is not its words is refused. */
  script?: string;
  look?: string;
  target?: ProductionTarget;
  /** The scenes of the plan it revises: a scene it keeps keeps the ids of the narration parts it keeps. */
  known?: StoryScene[];
  /** Problems the plan it revises already had: a revision may carry them on but not add to them. */
  excused?: Set<string>;
}

/**
 * What a model wrote, as a storyboard planned as a graph: chapters, the kinds of thing it shows (its entities), and
 * every scene's draft, timed one after another from its words. The timeline colours scenes by chapter.
 */
export function normalizeGraphBoard(raw: unknown, id: string, o: GraphNormalizeOptions = {}): { doc?: StoryboardDoc; errors: string[] } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawScenes = Array.isArray(r.scenes) ? r.scenes as Record<string, unknown>[] : [];
  if (!rawScenes.length) return { errors: ['There are no scenes.'] };
  const chapters: StoryboardDoc['chapters'] = (Array.isArray(r.chapters) ? r.chapters as Record<string, unknown>[] : [])
    .map(c => ({ id: slug(text(c?.id) || text(c?.name)), name: text(c?.name) || text(c?.title), title: text(c?.title) || text(c?.name) }))
    .filter(c => c.id && c.name && c.title);
  if (!chapters.length) chapters.push({ id: 'main', name: 'Main', title: text(r.title) || 'Main' });
  const entities = typesFrom(r.types ?? r.entities), types = new Set(entities.map(e => e.id)), problems: string[] = [];
  if (!entities.length) problems.push('"types" is missing or empty: name every kind of thing the video shows, once, with what it is.');
  if (entities.some(e => !e.means)) problems.push(`"types" must say what each kind of thing is: ${entities.filter(e => !e.means).map(e => `"${e.id}"`).join(', ')} ${entities.filter(e => !e.means).length === 1 ? 'has' : 'have'} nothing.`);
  const was = new Map((o.known ?? []).map(s => [s.id, s]));
  const ids = new Set<string>();
  let start = 0;
  const scenes = rawScenes.map((s, i) => {
    let sceneId = slug(text(s.id) || text(s.title)) || `scene-${i + 1}`;
    while (ids.has(sceneId)) sceneId = `${sceneId}-${i + 1}`;
    ids.add(sceneId);
    let chapter = slug(text(s.chapter));
    if (!chapters.some(c => c.id === chapter)) chapter = chapters.at(-1)!.id;
    const { scene, errors } = sceneFrom(s, i, { id: sceneId, chapter, start, types, medium: o.medium, ...(was.get(sceneId) && { known: was.get(sceneId) }) });
    problems.push(...errors);
    start = scene.end;
    return scene;
  });
  if (o.script?.trim()) problems.push(...scriptKept(o.script, scenes));
  const used = chapters.filter(c => scenes.some(s => s.chapter === c.id));
  const doc: StoryboardDoc = {
    version: 1, id, title: text(r.title) || 'Untitled storyboard', source: 'Planned as a motion graph',
    duration: start, legend: [],
    categories: Object.fromEntries(used.map((c, k) => [c.id, { label: c.name, color: GREYS[k % GREYS.length] }])),
    chapters: used, scenes, entities, plan: 'graph',
    ...(o.target && { target: o.target }),
    ...(o.look?.trim() && { look: { notes: o.look.trim(), refs: [] } }),
  };
  const { errors } = checkStoryboard(doc), left = [...problems, ...errors].filter(e => !o.excused?.has(e));
  return left.length ? { errors: left } : { doc, errors: [] };
}

/** A scene in the planner's own form: what a revision is written against, and what the creator edits as text. */
export function graphSceneForPrompt(s: StoryScene) {
  return { id: s.id, title: s.title, short: s.short, chapter: s.chapter, ...(s.draft?.dim && { dim: s.draft.dim }), nodes: s.draft?.nodes ?? [], narration: scriptOf(s) };
}

/** The plan in the planner's own form. */
export function graphPlanForPrompt(doc: StoryboardDoc, chapters?: string[]) {
  const full = (s: StoryScene) => !chapters?.length || chapters.includes(s.chapter);
  return {
    title: doc.title, chapters: doc.chapters, types: Object.fromEntries((doc.entities ?? []).map(e => [e.id, e.means])),
    scenes: doc.scenes.map(s => full(s) ? graphSceneForPrompt(s) : { id: s.id, title: s.title, chapter: s.chapter, outline: true, seconds: Math.round(s.end - s.start), says: s.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' ').slice(0, 240) }),
  };
}

/**
 * One scene rewritten by a model, in the place of scene `index`: its id kept, its chapter unless it names one the
 * board has, the ids of the narration parts it kept.
 */
export function normalizeGraphScene(raw: unknown, doc: StoryboardDoc, index: number): { scene?: StoryScene; errors: string[] } {
  const was = doc.scenes[index];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { errors: ['The reply is not one scene as a JSON object.'] };
  const s = raw as Record<string, unknown>, chapter = slug(text(s.chapter));
  const medium: Medium | undefined = was.draft?.dim ? undefined : doc.scenes.every(x => !x.draft?.dim) ? '2d' : undefined;
  const { scene, errors } = sceneFrom(s, index, { id: was.id, start: was.start, known: was, types: new Set((doc.entities ?? []).map(e => e.id)), medium, chapter: doc.chapters.some(c => c.id === chapter) ? chapter : was.chapter });
  return errors.length ? { errors } : { scene: { ...scene, thumb: was.thumb, camera: was.camera }, errors };
}

/** The graph planner's instructions: the form, then the evidence cards, the planning procedure and the approach. */
export function graphPlanningSystem(g: PlanningGuidance, approach?: { name: string; body: string }): string {
  return [
    GRAPH_PLAN_SYSTEM,
    g.cards.length ? `EVIDENCE-BASED RULES (follow each within its boundary)\n${g.cards.map(c => `- [${c.id}@${c.version}] ${c.title}. ${c.rule} Boundary: ${c.boundary}`).join('\n')}` : '',
    g.skill.trim() ? `THE PLANNING PROCEDURE\n${g.skill.trim()}` : '',
    approach?.body.trim() ? `THE APPROACH: ${approach.name}\nHow this video is shown, and so what you stage in each scene's draft:\n${approach.body.trim()}` : '',
  ].filter(Boolean).join('\n\n');
}

export const GRAPH_PLAN_SYSTEM = `You plan visual explanations: short videos that make one idea clear, in any field. You write the whole plan for one video as a single JSON object: its chapters, the kinds of thing it shows, and for every scene the narration and the draft of its motion graph, the things on screen and when each changes, landing on the words.

The plan is data the video is made from, not a document anyone reads: no prose about the picture, no purpose or summary fields. A sequence agent later places each thing on the frame, moves the camera, times every change and writes the components' contracts; programmers draw each kind of thing in the video's look. So you decide what is on screen, what each thing is, and on which word it appears, changes or leaves. You never say where a thing sits, how big it is, how it is drawn or how the camera moves.

THE JSON
{
  "title": "…",
  "chapters": [{"id": "spread", "name": "Spread", "title": "Spreading the load"}, …],
  "types": {"balancer": "the load balancer: one box that takes every request and hands it on", "server": "one server: a rack unit with a light, holding the requests it serves", "request": "one call from a client, a small numbered card"},
  "scenes": [ { one object per scene, in order, like the example below } ]
}

A SCENE (an example of the form, not of the content):
{
  "id": "round-robin", "title": "Taking turns", "short": "Turns", "chapter": "spread",
  "nodes": [
    {"id": "lb", "type": "balancer", "about": "the balancer, requests arriving at it"},
    {"id": "s1", "type": "server", "about": "server 1, empty"},
    {"id": "s2", "type": "server", "about": "server 2, empty"},
    {"id": "s3", "type": "server", "about": "server 3, empty"},
    {"id": "r1", "type": "request", "about": "request 1"},
    {"id": "r4", "type": "request", "about": "request 4"},
    {"id": "f4", "type": "flow", "about": "request 4's way back to server 1", "params": {"from": "lb", "to": "s1"}},
    {"id": "rule", "type": "text", "about": "the rule's name", "params": {"text": "Round robin"}}
  ],
  "narration": "[in lb s1 s2 s3] The balancer hands each [in r1] new request to the next server [in rule] in line. [pause 2: in r4 f4; f4.run] Every server gets the [s1.load] [s2.load] [s3.load] same share, and none sits idle."
}

THE NARRATION AND ITS TAGS
- "narration" is the scene's script read aloud, as one text: short spoken sentences in plain words, numbers written as a viewer would say them. Tags in square brackets sit between the words; the voice never reads them.
- [pause 2] is a silence of 2 seconds (0.3 to 20). Nothing else: no reason, no description. What happens in it is written inside it: [pause 2: in r4; r4.sent].
- A tag lands on the word that follows it. One after the last word of a sentence lands as that word ends.
- [in a b] brings nodes in; [out a] takes them away; [a.open] drives a channel of node a from 0 to 1, [a.count=3] to 3. A channel is a short name for one change the thing goes through ("open", "lit", "fills", "count"): the programmers draw it at 0 and at 1. A node with no [in …] is on screen from the scene's first frame.
- [sfx a soft click] is a sound, only where the explanation needs one.
- Several actions on the same word: several tags side by side, or one tag with actions split by ";".

THE NODES
- Every thing on screen is a node: "id" (short, lowercase, unique in the scene), "type", "about".
- "type" is a key of "types", or one of the kit's: text (words on screen: params.text), media (one of the video's pictures: params.asset), tag (a label with a line to another node: params.text, params.to), flow (a line or arrow from one node to another: params.from, params.to, and its channel "run", a packet travelling it), focus (brackets or a ring round another node: params.to), group (a container whose children move as one).
- "about" is what this one is here, in a sentence: its state, its value, the words it shows. Never where it sits, its size or colour, or how it moves.
- "params" holds the values a thing shows that its type does not fix (a number, a name): plain strings, numbers or true/false.
- One type per kind of thing for the whole video: name it once in "types" with what it is, and place it in every scene that shows that thing. The same thing in another state is the same type with another "about" or another channel, never a new type.
- A set piece: where the explanation turns one thing into another (letters gathering into a shape, a grid opening out into a map, a figure crumbling into cells, a drawing becoming the real part), make it one node that owns the whole change, with "set": true, its channels the stages of the change in order and its "about" every stage, rather than one node that leaves as another comes in. One programmer draws the whole change as one continuous picture.

RULES
- Reply with the JSON object only: no markdown fence, no commentary.
- Every scene has at least one spoken sentence; a hold sits inside a narrated scene, as a pause. A scene lasts as long as its words and pauses.
- The length the request asks for is a limit on the whole plan: choose what fits it and leave the rest out, rather than cover everything briefly or run long.
- Narration never reads out words on screen, and nothing written on screen repeats what the voice says. Narration has no stage directions, no "In this video", no term before it is introduced.
- Every number, count and fact is correct and agrees with the creator's notes and with every other scene: work out the arithmetic before you write it. Nothing is invented.
- Every tag names a node of its scene. Every node is there for a sentence: it shows what is said, or the eye needs it to place what is said.`;

export interface GraphBoardRequest extends BoardRequest {
  /** The approach the video is shown in: its medium decides which scenes may be 3D worlds. */
  approach?: { name: string; medium: Medium };
  /** The creator's reference pictures attached after the slides' pictures: the first one's number, and each one's note. */
  refPictures?: { first: number; notes: string[] };
}

/** "picture 3 (the living room, 4 m wide); picture 4": the reference pictures by number, with the creator's notes. */
const refKey = (r: { first: number; notes: string[] }) => r.notes.map((n, i) => `picture ${r.first + i}${n.trim() ? ` (${n.trim()})` : ''}`).join('; ');

const listOf = (items: string[] = []) => items.map(x => `- ${x}`).join('\n');

/** The words of a script or of narration as they are compared: tags out, lower case, punctuation off the ends of words. */
const wordsOf = (s: string) => s.replace(/\[[^\]]*\]/g, ' ').toLowerCase().replace(/[’‘]/g, "'").split(/\s+/)
  .map(w => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter(Boolean);
/** The seconds of silence a script's [pause n] tags ask for. */
const pausesOf = (s: string) => [...s.matchAll(/\[pause(?:\s+(\d+(?:\.\d+)?))?/gi)].reduce((n, m) => n + Math.min(PAUSE_MAX, Math.max(PAUSE_MIN, m[1] === undefined ? PAUSE_DEFAULT : Number(m[1]))), 0);
/** How far words may stray from a script before the plan is sent back: a few, for a number respelt or a slip. */
const SCRIPT_SLACK = 0.01;
/** How far ahead a script's word is looked for in the narration before it counts as dropped. */
const SCRIPT_WINDOW = 40;

/**
 * Whether a plan kept the script the creator wrote (brief.script): its narration's words against the script's, as a
 * problem the planner is sent back with when more than a few words are missing or added. Tags, case, punctuation
 * and how the sentences are split into scenes do not count.
 */
export function scriptKept(script: string, scenes: Pick<StoryScene, 'narration'>[]): string[] {
  const want = wordsOf(script), got = wordsOf(scenes.map(s => s.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' ')).join(' '));
  if (!want.length) return [];
  // Greedy alignment: each word of the script is looked for a little ahead in the narration; what it skips was added,
  // what is not found was dropped. Runs of each are kept to show.
  const dropped: string[][] = [], added: string[][] = [];
  let j = 0, run: string[] | null = null;
  for (const w of want) {
    let k = -1;
    for (let d = 0; d < SCRIPT_WINDOW && j + d < got.length; d++) if (got[j + d] === w) { k = j + d; break; }
    if (k < 0) { if (run) run.push(w); else dropped.push(run = [w]); continue; }
    run = null;
    if (k > j) added.push(got.slice(j, k));
    j = k + 1;
  }
  if (j < got.length) added.push(got.slice(j));
  const lost = dropped.reduce((n, r) => n + r.length, 0), extra = added.reduce((n, r) => n + r.length, 0);
  const slack = Math.max(3, Math.round(want.length * SCRIPT_SLACK));
  if (lost <= slack && extra <= slack) return [];
  const show = (runs: string[][]) => runs.slice(0, 4).map(r => `"${r.slice(0, 10).join(' ')}${r.length > 10 ? ' …' : ''}"`).join(', ');
  return [`The narration is not the script: ${lost} of its ${want.length} words are missing${lost ? ` (${show(dropped)})` : ''} and ${extra} words were added${extra ? ` (${show(added)})` : ''}. Keep every sentence of the script word for word, in its order, across the scenes; add only the tags and the things on screen.`];
}

/** The request as the graph planner reads it: what the video explains, its sources, the notes, the medium, the length. */
export function graphBoardPrompt(r: GraphBoardRequest, stage: 'plan' | 'revise' = 'plan'): string {
  const seconds = Math.round(r.minutes * 60), b = r.brief, rate = speechRate(b?.language);
  const pres = r.presentation ?? b?.presentation;
  // The notes, and what an older brief said in its lists (an objective, facts, misconceptions, what to leave out).
  const notes = [
    ...(b?.notes ?? []),
    ...(b?.objective ? [`The viewer can afterwards: ${b.objective.replace(/\n+/g, '; ')}`] : []),
    ...(b?.misconceptions ?? []).map(m => `Correct this mistaken idea: ${m}`),
    ...(b?.facts ?? []).map(f => `Agree with this fact: ${f.statement}${f.source ? ` (${f.source})` : ''}`),
    ...(b?.leaveOut ?? []).map(l => `Leave out: ${l}`),
  ];
  const medium = r.approach?.medium;
  const script = b?.script?.trim();
  const scriptWords = script ? wordsOf(script).length : 0, scriptSeconds = script ? Math.round(scriptWords / rate + pausesOf(script)) : 0;
  const language = b?.language?.trim() && !/^english$/i.test(b.language.trim())
    ? `LANGUAGE: write the title, chapter names, scene titles, narration, "about" and words on screen in ${b.language.trim()}. Keep every id, type and tag in lowercase English ASCII with dashes.` : '';
  return [
    `Plan this video: ${(b?.topic ?? r.prompt).trim()}`,
    pres && `${sourceHeading(pres)}:\n${pres.summaryText}\n\nGround the video in the source's structure, facts and progression, adapted into narration and the things on screen.${r.slidePictures?.count ? `\n\nTHE SLIDES' PICTURES: the ${r.slidePictures.count === 1 ? 'picture attached is a picture' : `${r.slidePictures.count} pictures attached are the pictures`} from the slides, in order (${r.slidePictures.key}). Take their facts, their structure and the real things they show (name those as types, and say in "types" what each physically is); their layout, colours and style are not the video's.` : ''}`,
    script && `THE SCRIPT (the creator's narration, word for word)\n${script}\n\nThe script is the narration: every sentence of it, in its order, as written, and nothing said that it does not say. Split it into scenes where its subject turns (a new place, a new question, a number landed), one to four sentences a scene; keep its [pause] tags where they are, adding one only where a reveal needs it; and write the tags for what is on screen between its words. The planning procedure's rules on what the narration says and how (its opening, its joins, its wording, its numbers) are met by the script as it is: do not reword, cut, merge or add a sentence to meet them, even where you would write it otherwise. Numbers stay as the script spells them. A plan whose words are not the script's is sent back.`,
    notes.length && `THE CREATOR'S NOTES (follow every one)\n${listOf(notes)}`,
    b?.audience && `FOR: ${b.audience.name}${b.audience.knows.length ? `, who know: ${b.audience.knows.join('; ')}` : ''}`,
    r.approach && `THE APPROACH: ${r.approach.name}. ${medium === '3d' ? 'Every scene is a 3D world: things stand in a space the camera moves through, so stage what scale, place and how parts fit together show. Its ground has no edges: the camera travels over it from thing to thing. When the words go inside a thing (what it is made of, what happens in it), it comes apart as an exploded view, its layers lifting into an even stack (its open channel on that word), then closing or dived into.' : medium === 'mixed' ? 'Scenes are 2D, except those a 3D world explains better (scale, place, how parts fit in space, going inside a thing): give those "dim": "3d". Words, interfaces and charts stay 2D.' : 'Every scene is 2D: no "dim".'}`,
    r.refPictures?.notes.length && `THE REFERENCE PICTURES: ${refKey(r.refPictures)} ${r.refPictures.notes.length === 1 ? 'is the creator\'s reference' : 'are the creator\'s references'} for the things this video shows: how they look, how big they are and where they stand. Name every thing they show that the video needs as a type, and in each such type's description say, besides what it is, its real size and its size against the others as the pictures show (e.g. "the lounge chair: a boucle armchair on oak legs, about 80 cm tall, as wide as the side table is tall"); where the pictures show things together, keep them together and in that order in the scenes that show them. Sizes in "types" are the one exception to never saying how big a thing is; a node's "about" still never says it. Their colours and drawing style are the look's, not the plan's.`,
    b?.research && 'RESEARCH: you can search the web and read pages. Before you rely on a fact that could have changed or that a viewer could dispute (who makes or runs what, dates, prices, records, "the biggest", "the first"), check it against a primary source or a reputable report, and leave out what you cannot confirm.',
    script
      ? `LENGTH: the script's. Its ${scriptWords} words run about ${timecode(scriptSeconds)} at ${rate} words a second with its pauses, so plan about ${Math.max(3, Math.round(scriptSeconds / 20))} to ${Math.max(4, Math.round(scriptSeconds / 13))} scenes. Nothing is cut or added to meet the ${r.minutes} minutes the form asked for.`
      : stage === 'revise'
      ? `LENGTH: the brief first asked for ${r.minutes} minute${r.minutes === 1 ? '' : 's'} (${seconds} seconds). That was the first plan's target, not a limit: since then the length is the creator's call. A change takes the time it needs. The plan is timed from its words: narration at ${rate} words a second, and each pause at its seconds.`
      : `LENGTH: ${r.minutes} minute${r.minutes === 1 ? '' : 's'} (${seconds} seconds) in total, which is about ${Math.round(seconds * rate * 0.92)} words of narration over ${Math.max(3, Math.round(seconds / 20))} to ${Math.max(4, Math.round(seconds / 13))} scenes. The plan is timed from its words: narration at ${rate} words a second, and each pause at its seconds. When the material does not fit, cover less of it rather than run long; when it falls short, give the creator's own points the depth they ask for. A plan more than ${Math.round((LENGTH_TOLERANCE - 1) * 100)}% over is sent back to be cut, and one more than ${Math.round((1 - SHORT_TOLERANCE) * 100)}% short is sent back to be filled.`,
    language,
  ].filter(Boolean).join('\n\n');
}

/** A rewrite of one scene of a graph plan: the plan around it, the scene as it is, and the creator's note. */
export function graphRewritePrompt(r: GraphBoardRequest, doc: StoryboardDoc, index: number, note: string): string {
  const outline = doc.scenes.map((x, i) => `${i === index ? '→' : ' '} ${String(i + 1).padStart(2, '0')} "${x.id}" ${x.title}: ${x.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' ').slice(0, 200)}`).join('\n');
  return [
    graphBoardPrompt(r, 'revise'),
    `THE TYPES\n${(doc.entities ?? []).map(e => `- "${e.id}": ${e.means}`).join('\n')}`,
    `THE PLAN SO FAR\n${outline}`,
    `THE SCENE TO REWRITE\n${JSON.stringify(graphSceneForPrompt(doc.scenes[index]), null, 1)}`,
    `WHAT THE CREATOR WANTS CHANGED\n${note.trim()}`,
    'Rewrite only this scene, keeping its id, so it still fits between its neighbours. Use the types above; reword sentences rather than replace them where the change allows (a sentence kept word for word keeps its voice). Reply with that one scene as a JSON object in the same form, nothing else.',
  ].join('\n\n');
}

/**
 * Scenes a model wrote to stand in for a stretch of a graph plan (a version of it, versions.ts): ids of their own that
 * no scene in `taken` has, the board's chapters (else the stretch's), timed one after another from `start`.
 */
export function normalizeGraphStretch(raw: unknown, doc: StoryboardDoc, o: { start: number; chapter: string; taken: Set<string> }): { scenes: StoryScene[]; errors: string[] } {
  const rawScenes = Array.isArray(raw) ? raw.filter((s): s is Record<string, unknown> => !!s && typeof s === 'object' && !Array.isArray(s)) : [];
  if (!rawScenes.length) return { scenes: [], errors: ['A version needs at least one scene.'] };
  const types = new Set((doc.entities ?? []).map(e => e.id)), taken = new Set(o.taken), errors: string[] = [];
  const medium: Medium | undefined = doc.scenes.every(x => !x.draft?.dim) ? '2d' : doc.scenes.every(x => x.draft?.dim) ? '3d' : undefined;
  let start = o.start;
  const scenes = rawScenes.map((s, i) => {
    const base = slug(text(s.id) || text(s.title)) || `scene-${i + 1}`;
    let id = base;
    for (let n = 2; taken.has(id); n++) id = `${base.slice(0, 36)}-${n}`;
    taken.add(id);
    const chapter = slug(text(s.chapter));
    const { scene, errors: wrong } = sceneFrom(s, i + 1, { id, start, types, medium, chapter: doc.chapters.some(c => c.id === chapter) ? chapter : o.chapter });
    errors.push(...wrong);
    start = scene.end;
    return scene;
  });
  return { scenes, errors };
}
