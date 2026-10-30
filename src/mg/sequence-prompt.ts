// The sequence agent (docs/motion-graph-plan.md, MG-13): a scene of the storyboard written as a motion graph, with no
// code. Its nodes are described in words and placed on the 1600 × 900 frame, its clips land on the narration's words,
// and the component types it needs are named with their params and channels, for the component job to draw later.
// This file writes its brief and reads its reply; tools/motion/sequence-agent.ts runs it.
import { KIT_DEFS } from './kit.ts';
import { ANCHORS } from './validate.ts';
import type { ComponentDef, Sequence } from './types.ts';
import type { StoryboardDoc, StoryScene } from '../storyboard/types.ts';

/** A sentence of the scene's voice, its words numbered as anchors count them (on the text's spaces) with their voice times. */
export interface PromptPart { id: string; start: number; end: number; say?: string; pause?: string; words: { i: number; text: string; t: number | null }[] }
export interface SequencePromptInput {
  doc: Pick<StoryboardDoc, 'title' | 'legend' | 'scenes'>;
  scene: StoryScene;
  parts: PromptPart[];
  look: { name: string; notes?: string; spec?: unknown; style: string; dim?: '3d' };
  /** The board's component types it may reuse; a fresh take sees none. */
  components: Record<string, ComponentDef>;
  /** How the scene before ends in its graph, when it has one: the camera's view and each node still on screen, in a line. */
  before?: { key: string; view: [number, number, number]; nodes: string[] };
  /** The scene's stills the creator settled (the chat's set_stills): when each holds and what it shows; their pictures go with the brief. */
  stills?: { t: number; prompt: string }[];
}

/** The look's recipe (the comment its style opens with) and what each of its helpers depicts, from the style's comments. */
export function lookVocabulary(style: string): { recipe: string; helpers: string[] } {
  const recipe = /^\s*\/\*([\s\S]*?)\*\//.exec(style)?.[1].replace(/^\s*\* ?/gm, '').trim() ?? '';
  const helpers: string[] = [], lines = style.split('\n');
  lines.forEach((line, i) => {
    const fn = /^function ([A-Za-z_$][\w$]*)\s*\(/.exec(line);
    if (!fn || fn[1].startsWith('_')) return;
    const above = lines[i - 1]?.trim() ?? '', note = above.startsWith('//') ? above.replace(/^\/\/\s*/, '') : '';
    helpers.push(note ? `${fn[1]}: ${note}` : fn[1]);
  });
  return { recipe, helpers };
}

/** The graph's form on a 1600 × 900 frame. */
const GRAPH_2D = `# The graph
The frame is 1600 × 900 px; (0, 0) is its top left. Everything is a node:
- id: short, unique in the scene ("cpu", "memory", "sum").
- type: a component type (below).
- about: what this node is and exactly how it looks here, in the look's language: shape, parts, colours by role, the text it shows, its states. Two or three full sentences. This is all the programmer drawing it will see of it.
- means: what it stands for in the explanation (optional).
- at: { "x", "y" }: its origin on the frame when the scene starts, the centre of its box. Optional "sc" (scale), "rot" (radians) and "a" (opacity).
- box: [x, y, w, h], its own px from its origin, whenever it does not draw centred in its type's size. A thing drawn between points it is given (a link, an arrow, a path) is placed at its first point, its points given from there, and its box covers them: never at (0, 0) with a tiny size.
- params: its values for its type's params ({ "text": "12" }).
- parent: the id of a "group" node it sits inside, to move or fade several things as one (optional).
- space: "screen" for something fixed to the frame whatever the camera does (rare); "world" by default.
The camera is a node too: { "id": "camera", "type": "camera", "about": "...", "at": { "x": 0, "y": 0 }, "params": { "view": [x, y, zoom] } }, view being the frame's centre on the stage and the zoom when the scene starts ([800, 450, 1] shows the frame as laid out).`;
/** The graph's form in a 3D world (MG-19). */
const GRAPH_3D = `# The graph: a 3D world
The scene is a world in 3D, in world units of about a metre: x runs across, y is up, z towards the camera's side; the ground is y = 0, and the scene spreads on x and z round the origin. Everything is a node:
- id: short, unique in the scene ("farm", "field3", "lane").
- type: a component type (below).
- about: what this node is and exactly how it looks here, in the look's language: its shape and parts, its materials by palette role, its size in units, its states. Two or three full sentences. This is all the programmer building it will see of it.
- means: what it stands for in the explanation (optional).
- at: { "x", "y", "z" }: where it stands when the scene starts (y 0: on the ground). Optional "rot" (radians, turned about the vertical), "rx" and "rz" (tipped), "sc" (scale) and "a" (opacity).
- params: its values for its type's params; a thing laid along a path takes its points as a param ([[x, z], …] in world units, from its own origin).
- parent: the id of a "group" node it stands in, to move, turn or fade several things as one (optional).
The camera is a node too: { "id": "camera", "type": "camera", "about": "...", "at": { "x": 0, "y": 0 }, "params": { "view3d": [eye x, eye y, eye z, target x, target y, target z, lens] } }: where the eye is, what it looks at, and its vertical field of view in degrees, when the scene starts. It moves only with keys on "view3d" ([[0, [7 numbers]], [1, [7 numbers], "eio"]]), as the look's recipe allows. Frame the scene so what matters fills the picture: keep the eye well back and above for an aerial look.
Keys move nodes too: "at.x", "at.y", "at.z", "at.rot", "at.sc", "at.a".`;

const defLine = (type: string, d: Omit<ComponentDef, 'type'>) =>
  `- ${type}: ${d.about} Size ${d.size.join(' × ')}. Params: ${Object.entries(d.params ?? {}).map(([k, p]) => `${k} (${p.kind}${p.default !== undefined ? `, default ${JSON.stringify(p.default)}` : ''})`).join(', ') || 'none'}. Channels: ${Object.entries(d.channels).map(([k, c]) => `${k} (${c.kind}, rests at ${c.default}: ${c.about})`).join('; ') || 'none'}.`;

export function sequencePrompt({ doc, scene, parts, look, components, before, stills }: SequencePromptInput): string {
  const i = doc.scenes.findIndex(s => s.id === scene.id), prev = doc.scenes[i - 1], next = doc.scenes[i + 1];
  const { recipe, helpers } = lookVocabulary(look.style);
  const d = Math.round((scene.end - scene.start) * 1000) / 1000;
  const voice = parts.map(p => p.pause
    ? `- pause ${p.id} (${p.start.toFixed(2)}–${p.end.toFixed(2)} s): ${p.pause}`
    : `- part ${p.id} (${p.start.toFixed(2)}–${p.end.toFixed(2)} s): "${p.say}"\n  words: ${p.words.map(w => `${w.i} ${w.text}${w.t != null ? ` @${w.t.toFixed(2)}` : ''}`).join(' · ')}`).join('\n');
  const list = (xs: unknown[] | undefined) => (xs ?? []).map(x => `- ${Array.isArray(x) ? `${x[0]} s: ${x[1]}` : String(x)}`).join('\n') || '- (none)';
  const own = Object.entries(components).filter(([t]) => !(t in KIT_DEFS));
  return `You write one scene of an explainer video as a motion graph: data, not code. The graph says what is on screen and when it moves; programmers will later write each component's drawing code in the video's look, working only from what you write. So describe everything in words, place it on the frame, and time it on the narration.

# The video and this scene
Video: "${doc.title}". Scene ${i + 1} of ${doc.scenes.length}: "${scene.title}" (id ${scene.id}), ${d} s on the voice.
Purpose: ${scene.purpose || '(none given)'}
${scene.composition ? `Composition: ${scene.composition}\n` : ''}Camera: ${[scene.camera.shot, scene.camera.angle, scene.camera.move].filter(Boolean).join(', ') || '(free)'}; it opens with: ${scene.camera.transition || 'a cut'}.
Before it: ${prev ? `"${prev.title}", which ends on: ${(prev.visuals ?? []).at(-1) ?? prev.title}` : 'nothing: the video opens on this scene.'}
After it: ${next ? `"${next.title}": ${(next.visuals ?? [])[0] ?? ''}` : 'nothing: the video ends here.'}
What the viewer learns: ${(scene.establishes ?? []).join('; ') || '(not given)'}
${before ? `
How the scene before ends in its graph (${before.key}): the camera at view ${JSON.stringify(before.view)}, and on screen:
${before.nodes.map(n => `- ${n}`).join('\n') || '- (nothing)'}
When this scene opens on a cut, compose it afresh as the storyboard says. When it carries on the same picture (no cut, a match, or the storyboard keeps something on screen), start those things where they end above, as nodes of this scene with the same type, params and place, so nothing jumps across the join.
` : ''}
The narration, every word numbered as anchors count them, with the time it is spoken (scene seconds):
${voice}

${stills?.length ? `The scene's stills, settled with the creator (their pictures are attached, in this order): the design of its key moments. Stage the graph so the picture at each of these moments looks like its still (what is on screen, where, how big), drawn in the look:
${stills.map((s, i) => `- picture ${i + 1}, from ${s.t} s: ${s.prompt}`).join('\n')}

` : ''}What is shown, as the storyboard has it (times are the plan's, before the voice):
${list(scene.visuals)}
Beats:
${list((scene.beats ?? []).map(b => [b[0], b[1]]))}
Text on screen (show exactly this text and no other words, apart from labels the "must keep" list asks for):
${list(scene.onScreen)}
Must keep:
${list(scene.keep)}
${doc.legend?.length ? `The video's colour language:\n${doc.legend.map(l => `- ${l.color}: ${l.label}`).join('\n')}\n` : ''}
# The look: ${look.name}
${look.notes ? `${look.notes}\n` : ''}${recipe ? `Its recipe:\n${recipe}\n` : ''}What its code can already draw (describe your nodes in these terms where they fit):
${helpers.map(h => `- ${h}`).join('\n')}

${look.dim === '3d' ? GRAPH_3D : GRAPH_2D}
Component types say what a kind of thing is in any scene, its params and its channels. ${look.dim === '3d' ? 'In a 3D world the kit has only "group" (a plain container whose children move, turn, scale and fade as one) and the camera: every other thing is a type of your own, its "size" its footprint [w, d] in world units.' : `Kit types, always there, drawn in the look by the engine (no code to write): place them like any type.
${Object.values(KIT_DEFS).filter(k => k.type !== 'camera').map(k => defLine(k.type, k)).join('\n')}
tag, flow and focus point at other nodes by id ("to": "chart", or "chart.top" for a point of its box: ${ANCHORS.join(', ')}), and follow them as they move.`}
${own.length ? `Types the video already has (reuse them, with these exact params and channels, wherever they fit):\n${own.map(([t, k]) => defLine(t, k)).join('\n')}\n` : ''}Define every other type you need under "components": { "<type>": { "about", "size": [w, h], "params": { "<name>": { "kind": "text" | "number" | "choice" | "asset" | "list", "default"?, "about"? } }, "channels": { "<name>": { "kind": "progress" | "number", "default", "about" } } } }.
- One type per kind of thing, reused by every node of that kind: four numbers moving about are four nodes of one "token" type, not four types.
- A channel is every motion a word could land on: "in" (its entrance, 0 = not drawn, 1 = whole), and its own ("open", "lit", "drop", "writes"). 0 and 1 are rest states: at 0 it is before, at 1 after. A number channel can count steps (writes: 0, 1, 2 = values written so far).
- A type may extend another ("extends": "<type>": a variant with more params or channels), or be made of parts ("parts": [nodes of other types inside it, each with "wire": { "<part channel>": "<its channel>" }]) when it is several things that always go together.
- Name types by what they are ("memory-row", "op-arrow"), never by the scene.${own.length ? '\n- Never define a type with the name of one the video already has: to vary one, extend it under a new name.' : ''}

Clips make things happen. Each: { "id", "target" (a node id, "camera" for the camera), "verb", "start", "length" (seconds), "ease"?, "moment", "by": "model" }.
- verb "enter" (drives "in" 0 → 1), "exit" (1 → 0), "drive" (a channel: "channel", "from"?, "to"?, 0 → 1 by default; leave "from" out to carry on from where it is), "keys" (a property: "channel" "at.x", "at.y", "at.sc", "at.rot" or "at.a", or "view" on the camera; "keys": [[fraction of the clip, value, ease into it?], …], e.g. [[0, 800], [1, 422, "eio"]]).
- ease: linear (the default), ein, eout, eio, expo, bout.
- start, one of: { "at": seconds } · { "with": "<clip id>", "offset"?: seconds } · { "after": "<clip id>", "gap"?: seconds } · a word: { "part": "<part id>", "word": <its number above>, "said": "<the word exactly as listed>", "by": "model", "at": <seconds> }.
- A moment is clips that happen together and move together: give each the same "moment" name. The first clip of each moment starts on the word it should land on; the moment's other clips start with or after clips of the same moment. A word start's "at" is where you lay it out, about 0.15 s before the word's time above.
- Every event the narration names lands on its word. Lay the whole scene out on the voice's times: nothing past ${d} s, nothing still for long while the voice talks about it, and things on screen before the narration names them only when the storyboard says so.
- Timing like a good explainer: entrances 0.3–0.8 s, moves 0.6–1.2 s, a hold after each change so it reads.

Compose it like the look's recipe says. Keep it to what the storyboard shows: about 5–15 nodes and 20–60 clips. Do not add hooks, payoffs, labels or decorations the storyboard does not ask for.

Reply with one JSON object and nothing else:
{ "notes": "two or three sentences on how the scene is staged",
  "components": { … the types you define … },
  "sequence": { "length": <seconds the layout runs>, "instances": [ …nodes, the camera first… ], "clips": [ … ] } }`;
}

/** The reply as a sequence of the scene, with the types it defines for itself; a reply that is not one is an error saying why. */
export function readSequenceReply(json: unknown, scene: string): { sequence: Sequence; notes: string } {
  const o = json as { notes?: unknown; components?: unknown; sequence?: { length?: unknown; instances?: unknown; clips?: unknown } };
  if (!o || typeof o !== 'object') throw new Error('The reply is not a JSON object.');
  const s = o.sequence;
  if (!s || typeof s !== 'object') throw new Error('The reply has no "sequence" object.');
  if (!Array.isArray(s.instances) || !s.instances.length) throw new Error('"sequence.instances" is not a list of nodes.');
  if (!Array.isArray(s.clips)) throw new Error('"sequence.clips" is not a list of clips.');
  const components = o.components && typeof o.components === 'object' ? o.components as Sequence['components'] : {};
  const clips = (s.clips as Sequence['clips']).map(c => ({
    ...c, by: c.by ?? 'model',
    ...(c.start && 'part' in c.start ? { start: { ...c.start, by: c.start.by ?? 'model' } } : {}),
  }));
  const instances = (s.instances as Sequence['instances']).map(n => ({ ...n, at: n.at ?? { x: 0, y: 0 } }));
  const length = typeof s.length === 'number' && s.length > 0 ? s.length : Math.max(0, ...clips.map(c => ('at' in (c.start ?? {}) ? (c.start as { at: number }).at : 0) + (c.length ?? 0)));
  return { sequence: { scene, length, instances, clips, components }, notes: typeof o.notes === 'string' ? o.notes : '' };
}
