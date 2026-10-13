// Producing a video's scenes as scene graphs (tools/look2d-job.ts, for a 2D look with a graph): one scene per call,
// in the board's own copy of the look (GraphLook). What every scene of the look shares (the format, the theme as a
// card, the kit, a scene of the look as a worked example) is the system prompt, which the Claude CLI caches across
// calls; the scene's brief and the objects made for the video so far are the user message. A scene that does not
// evaluate goes back with its problems, answered with a patch.
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import type { Kit, Material, Prefab, SceneDoc, Theme } from '../../src/sg/types.ts';
import type { GraphLook } from '../../src/storyboard/types.ts';
import { subjectSection } from '../../src/storyboard/animatic.ts';
import { ROOT } from '../scene-store.ts';
import { card, compact, formatGuide, lean, patched, problemsIn, REPLY_GUIDE, take, withAdditions } from './format.ts';

const SG = path.join(ROOT, 'library', 'sg');
const json = async <T>(file: string): Promise<T> => JSON.parse(await readFile(file, 'utf8')) as T;

/** Global looks that have a graph version: their ids (`<library look>-<version>`). */
export async function graphLooks(): Promise<string[]> {
  const dir = path.join(SG, 'looks');
  return existsSync(dir) ? (await readdir(dir)).filter(d => existsSync(path.join(dir, d, 'theme.json'))).sort() : [];
}

/** A board's copy of a global graph look, to draw a video in: the theme and the kit as they are now, no objects yet. */
export async function copyGraphLook(look: string, version: string): Promise<GraphLook> {
  const from = `${look}-${version}`, file = path.join(SG, 'looks', from, 'theme.json');
  if (!existsSync(file)) throw Object.assign(new Error(`"${look}" ${version} has no scene graph version yet: rewrite the look first.`), { status: 400 });
  return { from, at: Date.now(), theme: await json<Theme>(file), kit: await json<Kit>(path.join(SG, 'kit.json')), objects: {} };
}

/** A scene of the global look to show as the worked example: an accepted one first, its latest version. */
async function exampleOf(from: string): Promise<SceneDoc | null> {
  const dir = path.join(SG, 'looks', from, 'scenes');
  if (!existsSync(dir)) return null;
  const files = (await readdir(dir)).filter(f => f.endsWith('.json')).sort();
  const review = existsSync(path.join(SG, 'looks', from, 'review.json')) ? await json<Record<string, { status: string }>>(path.join(SG, 'looks', from, 'review.json')) : {};
  const accepted = files.filter(f => review[f.slice(0, -5)]?.status === 'accepted');
  const pick = (accepted.length ? accepted : files).at(-1);
  return pick ? json<SceneDoc>(path.join(dir, pick)) : null;
}

/** The system prompt for every scene of a video in this look. */
export async function graphSystem(g: GraphLook): Promise<string> {
  const types = await readFile(path.join(ROOT, 'src', 'sg', 'types.ts'), 'utf8'), example = await exampleOf(g.from);
  return `You draw one scene of an explanation video as a scene graph: data a renderer draws, in the look described below. The storyboard decides what the viewer learns, what is shown, the exact words on screen and the timing; the look decides how everything is depicted.

${formatGuide(types)}
# Rules
- No code anywhere: only the format.
- Draw with the look: its palette keys, its prefabs and the kit's. Every frame must look like the worked example below: the same finish, materials, type and craft.
- The look decides how things are drawn, never what they are. Its prefabs are the things it was made to show for other subjects, and its staging (grounds, connectors, labels, callouts): use one only for what it is. A thing of this video with a real form the audience knows (an organ, a cell, a molecule, a body, a device) is drawn as itself, its true silhouette, proportions and parts simplified in the look's manner; never as a box, a drum or another of the look's objects standing in for it.
- Something the look has no prefab for: add it as a new prefab (data with params and anchors) in the additions block, drawn in the look's manner, so every scene of this video can use it. Never redefine an existing prefab or material: add a new name.
- The theme's background and overlay are drawn for you: do not draw them again.
- Every beat at its time; where the brief has no beat, nothing moves. The last beat holds to the end of the scene.
- Every label, number and sign has clear space of its own, inside title safe (x 80–1520, y 45–855). The words on screen exactly as given, in the same letter case.
- If the scene draws the same composite thing more than once, make it a prefab.

# Reply
${REPLY_GUIDE}

# The look: ${g.theme.name ?? g.from}
## Its theme (prefabs as a card: what each is and takes, not its parts)
\`\`\`json
${compact({ ...g.theme, prefabs: undefined, source: undefined })}
\`\`\`
${card(g.theme.prefabs)}

## The shared kit's prefabs
${card(g.kit.prefabs)}
${example ? `
## A worked example: a scene drawn in this look (for another subject: match its craft, not its content)
\`\`\`json
${compact({ ...example, root: lean(example.root) })}
\`\`\`` : ''}`;
}

export interface GraphDrawn { doc: SceneDoc; prefabs: Record<string, Prefab>; materials: Record<string, Material>; cost: number; repairs: number; problems: string[] }

export interface GraphDrawInput {
  client: ChatClient; model: string; signal: AbortSignal; system: string;
  /** The scene's brief, from its storyboard entry and direction. */
  brief: string;
  /** The look as it is now on the board, with the objects made so far. */
  g: GraphLook;
  id: string; title: string; duration: number; transition: SceneDoc['transition']; times: number[];
  /** Revising: the scene as drawn now, and what to change. */
  current?: SceneDoc; change?: string;
  repairs?: number;
  /** Keep a scene that evaluates at every time asked, with its warnings: only errors are sent back (a try). */
  rough?: boolean;
}

/** One scene as a scene graph, sent back with its problems until it evaluates cleanly (or the repairs run out). */
export async function drawGraphScene(o: GraphDrawInput): Promise<GraphDrawn> {
  const base: Theme = { ...o.g.theme, prefabs: { ...o.g.objects, ...o.g.theme.prefabs }, materials: { ...o.g.materials, ...o.g.theme.materials } };
  const objects = Object.keys(o.g.objects).length ? `## This video's objects (made for it: draw its things with these, as every scene of the video does; add a prefab only for a one-off thing none of them is)\n${card(o.g.objects)}` : '';
  const ask = [
    o.brief, objects,
    o.current ? `## The scene as drawn now\n\`\`\`json\n${compact(o.current)}\n\`\`\`\n## What to change\n${o.change ?? ''}\nAnswer with a patch; keep everything the change does not touch.` : '',
    o.current ? '' : `## Write it\nIts SceneDoc: id "${o.id}", title "${o.title}", look "${o.g.from}", duration ${o.duration}, transition "${o.transition}". The root is {id:"scene",children:[…]}.`,
  ].filter(Boolean).join('\n\n');
  let messages: ChatMessage[] = [{ role: 'system', content: o.system }, { role: 'user', content: ask }];
  let current = o.current ?? null, theme = base, cost = 0, repairs = 0;
  let best: GraphDrawn | null = null;
  const added = { prefabs: {} as Record<string, Prefab>, materials: {} as Record<string, Material> };
  for (let attempt = 0; ; attempt++) {
    const r = await o.client.chat({ model: o.model, messages, signal: o.signal, temperature: 0.6, numCtx: 32_768, numPredict: 16_000 });
    cost += r.cost ?? 0;
    const reply = take(r.content), merged = withAdditions(theme, reply.additions);
    let problems = [...reply.problems, ...merged.problems], doc = reply.doc;
    if (!doc && reply.patch && current) { const p = patched(current, reply.patch); doc = p.doc; problems = [...problems, ...p.problems]; }
    else if (!doc && reply.patch) problems.push('There is no scene yet to patch: send the scene block whole.');
    if (doc) {
      doc = { ...doc, sg: 1, id: o.id, title: o.title, look: o.g.from, duration: o.duration, transition: o.transition };
      Object.assign(added.prefabs, reply.additions.prefabs); Object.assign(added.materials, reply.additions.materials);
      theme = merged.theme; current = doc;
      problems = [...problems, ...problemsIn(doc, theme, o.g.kit, o.times)];
      if (!best || problems.length <= best.problems.length) best = { doc, prefabs: { ...added.prefabs }, materials: { ...added.materials }, cost, repairs, problems };
    }
    if (best) best.cost = cost;
    if (!problems.length && best) return best;
    if (o.rough && doc && !problems.some(p => /^at \d/.test(p))) return { doc, prefabs: { ...added.prefabs }, materials: { ...added.materials }, cost, repairs, problems };
    if (attempt >= (o.repairs ?? 2)) {
      if (best && !best.problems.some(p => /^at \d/.test(p))) return best;
      throw new Error(problems.slice(0, 2).join(' '));
    }
    repairs++;
    messages = [...messages, { role: 'assistant', content: r.content }, { role: 'user', content: `Evaluated, the scene has these problems. Repair them with a patch${current ? '' : ' (there is no scene yet: send the scene block whole)'}:\n${problems.map(p => `- ${p}`).join('\n')}` }];
  }
}

/**
 * The video's own objects, before any scene: one prefab for each recurring thing the director depicts that the
 * look has no object for, so every scene places the same ones. Each is drawn on its own to check it.
 */
export async function drawGraphObjects(o: {
  client: ChatClient; model: string; signal: AbortSignal; system: string; g: GraphLook; vocabulary: string[]; repairs?: number;
  /** The subject's own pictures (the source slides), attached: base64, how many, and which slide each is from. */
  subject?: { images: string[]; count: number; key: string };
}): Promise<{ prefabs: Record<string, Prefab>; materials: Record<string, Material>; cost: number }> {
  const ask = `# The video's objects
Before any scene is drawn, make the objects this video's scenes will share. The director decided how this look depicts each thing the video talks about:
${o.vocabulary.map(v => `- ${v}`).join('\n')}

For each of them that the look's prefabs and the kit do not draw already, add one prefab, drawn in the look's manner: its states as params (a fill level, a highlight, a label, a count), its size as params with sensible defaults, anchors where things attach. A thing the look draws already needs nothing new; one that is the look's prefab with other params needs nothing new either. That holds only where the look's prefab is the thing itself: a real thing (an organ, a cell, a device) gets a prefab of its own, built from paths that trace its true silhouette and parts, never the look's box, drum or token with a label. Name each after the thing (skill-pill, area-tray, liver), not after a scene.${o.subject ? `

${subjectSection(o.subject, 0)}` : ''}
Reply with one \`\`\`json additions block: {prefabs:{…},materials:{…}}, compact, and nothing else.`;
  let messages: ChatMessage[] = [{ role: 'system', content: o.system }, { role: 'user', content: ask, ...(o.subject?.images.length && { images: o.subject.images }) }], cost = 0;
  const base: Theme = { ...o.g.theme, prefabs: { ...o.g.objects, ...o.g.theme.prefabs }, materials: { ...o.g.materials, ...o.g.theme.materials } };
  for (let attempt = 0; ; attempt++) {
    const r = await o.client.chat({ model: o.model, messages, signal: o.signal, temperature: 0.6, numCtx: 32_768, numPredict: 16_000 });
    cost += r.cost ?? 0;
    const reply = take(r.content), merged = withAdditions(base, reply.additions);
    const prefabs = reply.additions.prefabs ?? {}, materials = reply.additions.materials ?? {};
    const problems = [...reply.problems.filter(p => !/No .*scene or patch block/.test(p)), ...merged.problems];
    for (const name of Object.keys(prefabs)) {
      const doc: SceneDoc = { sg: 1, id: 'specimen', look: o.g.from, duration: 4, transition: 'cut', root: { id: 'scene', children: [{ id: 'it', use: name, ground: [800, 470] }] } };
      problems.push(...problemsIn(doc, merged.theme, o.g.kit, [0, 1, 3]).map(p => `${name}: ${p}`));
    }
    if (!problems.length || attempt >= (o.repairs ?? 1)) return { prefabs: problems.length ? Object.fromEntries(Object.entries(prefabs).filter(([n]) => !problems.some(p => p.startsWith(`${n}:`)))) : prefabs, materials, cost };
    messages = [...messages, { role: 'assistant', content: r.content }, { role: 'user', content: `Checked, each drawn on its own with its defaults, these problems. Send the additions block again, whole, with them fixed:\n${problems.map(p => `- ${p}`).join('\n')}` }];
  }
}
