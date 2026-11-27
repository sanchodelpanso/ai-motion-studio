// The sequence agent (docs/motion-graph-plan.md, MG-13): a scene of the storyboard written as a motion graph, with no
// code. Its nodes are described in words and placed on the board's frame (1600 × 900, or 900 × 1600 for a vertical
// video), its clips land on the narration's words (or on seconds, in a scene with music and no voice),
// and the component types it needs are named with their params and channels, for the component job to draw later.
// This file writes its brief and reads its reply; tools/motion/sequence-agent.ts runs it.
import { KIT_DEFS, SCREEN_KIT } from './kit.ts';
import { ANCHORS } from './validate.ts';
import type { ComponentDef, Sequence } from './types.ts';
import { frameOf, isPause, type DraftClip, type StoryboardDoc, type StoryScene } from '../storyboard/types.ts';
import { scriptOf } from '../storyboard/graph-plan.ts';

/** A sentence of the scene's voice, its words numbered as anchors count them (on the text's spaces) with their voice times. */
export interface PromptPart { id: string; start: number; end: number; say?: string; pause?: string; words: { i: number; text: string; t: number | null }[] }
export interface SequencePromptInput {
  doc: Pick<StoryboardDoc, 'title' | 'legend' | 'scenes'> & Partial<Pick<StoryboardDoc, 'entities' | 'assets' | 'frame'>>;
  scene: StoryScene;
  parts: PromptPart[];
  look: { name: string; notes?: string; spec?: unknown; style: string; dim?: '3d' };
  /** The board's component types it may reuse; a fresh take sees none. */
  components: Record<string, ComponentDef>;
  /** How the scene before ends in its graph, when it has one: the camera's view and each node still on screen, in a line. */
  before?: { key: string; view: [number, number, number]; nodes: string[] };
  /** The scene's stills the creator settled (the chat's set_stills): when each holds and what it shows; their pictures go with the brief. */
  stills?: { t: number; prompt: string }[];
  /** How the video is shown (library/approaches, MG-20): read beside the look's recipe. */
  approach?: { name: string; body: string };
}

/** How a take reads on screen (MG-21): what the creator's comments on the first video asked for again and again. */
export const ON_SCREEN_RULES = `# How it reads on screen
- Known things look as they did. A type the video already has is placed as it is, with its params and states; never a second type, or a new look, for a thing the viewer has met: that reads as a new concept. A thing carried from the scene before keeps its type, params and place.
- The world stays. In a take that runs on (a shot, a span), whatever stands in the world stays where it is from its first frame to its last: nothing is swapped, faded out or put back while the camera looks away. A thing opens, lights up or powers down in place, through its own channels.
- Light, not lines. A highlight is a soft glow round the thing's border in the highlight's own colour (neon), never a flat outline. Light that travels (signals, data, current) is many small points of light; its head and tail break into dots, never a straight edge across it, and only what is on is lit.
- Say what a thing is. When the picture alone does not tell what something means (a value held, a command, a part's name), a short flat label sits beside it on its word, briefly. Bits are shown lit and dark, never read out.
- One place to look. What the words are about is big enough to read (a phone's screen faces the camera; an interface fills enough of the frame to read its words); what the scene is not about recedes or leaves. Frame tight: no region of the frame sits empty while the voice talks.
- Room. Nothing within about 60 px of the frame's edge unless it runs off on purpose (a feed, a field, a map, made wider than the frame); no two labels touch; a label sits beside what it names, never across it; words fit inside their boxes.
- Words are read flat, for a second or two each, and come with a pictogram where one exists: no card of text alone. Never a sentence the voice says, never small print or a "Source:" line.
- Colour has one meaning for the whole video: right and wrong in the look's right and wrong; one colour for each recurring kind (a strength, a catch, a company), the same in every scene; the rest the look's ink and paper.
- Nothing frozen. Every few seconds while the voice speaks something changes on its words; a thing that lives (a feed, a game, a running machine, a waveform) keeps a channel moving to the scene's last frame, through every hold. No dashed placeholder in a finished frame.
- One camera move for one idea: a push toward what the words are about, a pan to the next part, a pull back to the whole; never a zoom and then another. A scene that carries on from the one before opens on its camera and its things where they were, and moves from there: move the camera rather than swap one drawing of a thing for another.
- A reveal lands on its word and stays until it is read; a label comes in after the thing it names; a change that makes the point is held before the next one.`;

/** The planner's draft of a scene (MG-20), as the agent completes it: its nodes, its narration with tags, and each change on its word. */
/** The channels the whole video's drafts drive on a kind of thing (MG-20): what its contract needs, from its first scene on. */
export function videoChannels(doc: Pick<StoryboardDoc, 'scenes'>, type: string): string[] {
  const out = new Set<string>();
  for (const s of doc.scenes) for (const c of s.draft?.clips ?? []) if (c.verb === 'drive' && c.channel && s.draft!.nodes.find(n => n.id === c.target)?.type === type) out.add(c.channel);
  return [...out];
}

function draftBlock(scene: StoryScene, types: Map<string, string>, doc: Pick<StoryboardDoc, 'scenes'>): string {
  const d = scene.draft!, said = (c: DraftClip) => { const n = scene.narration.find(x => x.id === c.part); return !n || isPause(n) ? '(in the pause)' : `"${n.say.split(/\s+/)[c.word] ?? ''}"`; };
  const does = (c: DraftClip) => c.verb === 'enter' ? `enter ${c.target}` : c.verb === 'exit' ? `exit ${c.target}` : `drive ${c.target}.${c.channel} → ${c.to ?? 1}`;
  const named = [...new Set(d.nodes.map(n => n.type))].filter(t => types.has(t));
  const sets = d.nodes.filter(n => n.set);
  return `# The draft: the plan's backbone, where the scene starts
The planner wrote this scene as its nodes and its narration with tags. Start from every node (its id, its type, what it is) and every change, on the word its tag stands before. Yours to add: where each node sits and how big (at, box), its params, the camera and its moves, each change's length, ease and moment, the types' params and channels, and a node the staging needs (a group, a focus, a tag that points). Never a node that only decorates.
You may restage where the idea reads better another way: two nodes the draft swaps (one thing becoming another) made one node that owns the change; a thing that keeps moving through its words where the draft only brings it in; a node merged into the one it belongs to. Keep the draft's ids for what stays, and every event the narration names on its word.
${d.dim === '3d' ? 'This scene is a 3D world.\n' : ''}Its nodes:
${d.nodes.map(n => `- ${n.id} (${n.type})${n.set ? ' [set piece]' : ''}: ${n.about}${n.params ? ` · params ${JSON.stringify(n.params)}` : ''}`).join('\n')}
${sets.length ? `${sets.map(n => n.id).join(', ')} ${sets.length === 1 ? 'is a set piece' : 'are set pieces'}: one type that owns a whole change from its first state to its last (letters gathering into a shape, a grid opening out into a map, a figure crumbling into cells), drawn as one continuous picture by one programmer. Give it the room the whole change takes (it may fill the frame), its channels the stages of the change in order, and describe every stage in its "about", so the programmer draws the change, not two pictures to swap.\n` : ''}
${named.length ? `The kinds of thing, as the video names them (define each under "components" with this exact name, unless the video already has it; its channels are every change the whole video drives on it, listed here, so later scenes place it as it is):\n${named.map(t => { const ch = videoChannels(doc, t); return `- ${t}: ${types.get(t)}${ch.length ? ` · channels across the video: ${ch.join(', ')}` : ''}`; }).join('\n')}\n` : ''}The narration with its tags (a tag lands on the word after it; inside a pause, in the pause):
${scriptOf(scene)}
Its changes, each a clip starting on its word (the first clip of a moment on the word, the rest with it):
${d.clips.map(c => `- ${does(c)} · part ${c.part} word ${c.word} ${said(c)}${c.end ? ' as it ends' : ''}`).join('\n') || '- (none: everything is on screen from the start; give the voice changes of your own on its words)'}
Nodes with no "enter" are on screen from the first frame.`;
}

const spoken = (s: StoryScene) => s.narration.flatMap(n => isPause(n) ? [] : [n.say]);
const lastWords = (s: StoryScene) => `"${spoken(s).at(-1) ?? s.title}"`, firstWords = (s: StoryScene) => `"${spoken(s)[0] ?? s.title}"`;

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

/** The graph's form on the board's frame. */
const graph2d = ([W, H]: [number, number]) => `# The graph
The frame is ${W} × ${H} px; (0, 0) is its top left. Everything is a node:
- id: short, unique in the scene ("cpu", "memory", "sum").
- type: a component type (below).
- about: what this node is and exactly how it looks here, in the look's language: shape, parts, colours by role, the text it shows, its states. Two or three full sentences. This is all the programmer drawing it will see of it.
- means: what it stands for in the explanation (optional).
- at: { "x", "y" }: its origin on the frame when the scene starts, the centre of its box. Optional "sc" (scale), "rot" (radians) and "a" (opacity).
- box: [x, y, w, h], its own px from its origin, whenever it does not draw centred in its type's size. A thing drawn between points it is given (a link, an arrow, a path) is placed at its first point, its points given from there, and its box covers them: never at (0, 0) with a tiny size.
- params: its values for its type's params ({ "text": "12" }).
- parent: the id of a "group" node it sits inside, to move or fade several things as one (optional).
- space: "screen" for something fixed to the frame whatever the camera does (rare); "world" by default.
The camera is a node too: { "id": "camera", "type": "camera", "about": "...", "at": { "x": 0, "y": 0 }, "params": { "view": [x, y, zoom] } }, view being the frame's centre on the stage and the zoom when the scene starts ([${W / 2}, ${H / 2}, 1] shows the frame as laid out).`;
/** What a vertical frame asks of the composition. */
const vertical = ([W, H]: [number, number]) => `# The frame is vertical
The video is ${W} × ${H} (9:16), watched on a phone held upright. Compose for the tall frame: one subject at a time, things stacked up the frame rather than spread across it, height and depth used (a room's ceiling and floor, a tower's top and foot). In a 3D world the lens is wider than for a wide frame (about 50–65° vertical), so the frame holds a room's height, and the camera keeps its horizon level. Keep the top eighth and the bottom fifth of the frame free of anything that must be read: the app's buttons and captions sit there.
`;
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
- rel: what it is to the other nodes, for the checks of how the frame reads (optional, but give it to every name, logo, arrow and marker): { "of": "<node it names, stands for or marks>" }, or for an arrow or path { "from": "<node>", "to": "<node>" }; "role": name | logo | link | slot | hud | mark | aside | payload | field; "on": "<node it stands on by design>"; "bleed": true when it is meant to run past the frame's edge.
The graph also lists "focus": one stretch per beat, [{ "at": [from, to] seconds, "ids": ["<the node the sentence is about>", …], "why": "<the words>" }]: what the viewer should be looking at. The checks measure the frame against it (that thing in the middle, the largest, nothing else holding more of the eye).
The camera is a node too, placed by angles round what it looks at: { "id": "camera", "type": "camera", "about": "...", "at": { "x": 0, "y": 0 }, "params": { "orbit": [target x, target y, target z, yaw, pitch, distance, lens] } }: yaw in degrees is where it looks from (0 from +z, the front; 90 from +x; 180 from behind), pitch in degrees how far above the ground (0 level, 35.26 true isometric, 90 straight down onto the target, the picture's top then the far side), distance from the target, lens its vertical field of view in degrees. It moves only with keys on "orbit" ([[0, [the 7 numbers]], [1, [the 7 numbers], "eio"]]): keys in angles arc round the target, so a turn round the world is the yaw changing (by 90, or 360 for a whole turn), a tilt from isometric to overhead is the pitch going from 35.26 to 90, and moving in is the distance shrinking or the target moving onto the thing. Frame the scene so what matters fills the picture.
An isometric camera (orthographic: no perspective, parallel edges stay parallel) takes an eighth number, how many world units the picture shows from top to bottom: [target…, yaw, pitch, distance, lens, height]; coming closer is that height shrinking (the distance then only keeps the eye clear of the world: about 200). Keep one kind of camera through the scene: every key with the eighth number if the camera has it.
Keys move nodes too: "at.x", "at.y", "at.z", "at.rot", "at.rx", "at.rz", "at.sc", "at.a": a whole node turns, tips, grows and fades this way, with no code; what changes inside it (a lid opening, a part sliding out, one shape becoming another) is a channel of its type.`;

export const CLIP_RULES = `Clips make things happen. Each: { "id", "target" (a node id, "camera" for the camera), "verb", "start", "length" (seconds), "ease"?, "moment", "by": "model" }.
- verb "enter" (drives "in" 0 → 1), "exit" (1 → 0), "drive" (a channel: "channel", "from"?, "to"?, 0 → 1 by default; leave "from" out to carry on from where it is), "keys" (a property: "channel" "at.x", "at.y", "at.sc", "at.rot" or "at.a", or "view" on the camera, or one of the node's type's own channels for a curve through its values, a head's tilt over a gesture; "keys": [[fraction of the clip, value, ease into it?], …], e.g. [[0, 800], [1, 422, "eio"]]).
- ease: linear (the default), ein, eout, eio, expo, bout.
- start, one of: { "at": seconds } · { "with": "<clip id>", "offset"?: seconds } · { "after": "<clip id>", "gap"?: seconds } · a word: { "part": "<part id>", "word": <its number above>, "said": "<the word exactly as listed>", "by": "model", "at": <seconds> }.
- A moment is clips that happen together and move together: give each the same "moment" name. The first clip of each moment starts on the word it should land on; the moment's other clips start with or after clips of the same moment. A word start's "at" is where you lay it out, about 0.15 s before the word's time above.`;

/**
 * The graph's format as a person writing it by hand reads it (the chat's workspace, GRAPH.md): the frame and its
 * nodes, the kit's types, how clips start and move. The same words the sequence agent is given.
 */
export function graphFormat(frame: [number, number], dim?: '3d'): string {
  const kit = Object.values(KIT_DEFS).filter(k => (dim === '3d' ? SCREEN_KIT.has(k.type) : k.type !== 'camera')).map(k => defLine(k.type, k)).join('\n');
  return `${dim === '3d' ? GRAPH_3D : graph2d(frame)}\nKit types, drawn by the engine (no code to write):\n${kit}\ntag, flow and focus point at other nodes by id ("to": "chart", or "chart.top": ${ANCHORS.join(', ')}).\n\n${CLIP_RULES.replace(/"by": "model"/g, '"by": "hand"').replace('its number above', 'its number in voice/<scene>.txt').replace('the word exactly as listed', 'the word exactly as voice/<scene>.txt lists it').replace('the word\'s time above', 'the word\'s time there')}\n- Timing like a good explainer: entrances 0.3–0.8 s, moves 0.6–1.2 s, a hold after each change so it reads.\n`;
}

const defLine = (type: string, d: Omit<ComponentDef, 'type'>) =>
  `- ${type}: ${d.about} Size ${d.size.join(' × ')}. Params: ${Object.entries(d.params ?? {}).map(([k, p]) => `${k} (${p.kind}${p.default !== undefined ? `, default ${JSON.stringify(p.default)}` : ''})`).join(', ') || 'none'}. Channels: ${Object.entries(d.channels).map(([k, c]) => `${k} (${c.kind}, rests at ${c.default}: ${c.about})`).join('; ') || 'none'}.`;

export function sequencePrompt({ doc, scene, parts, look, components, before, stills, approach }: SequencePromptInput): string {
  const i = doc.scenes.findIndex(s => s.id === scene.id), prev = doc.scenes[i - 1], next = doc.scenes[i + 1];
  const { recipe, helpers } = lookVocabulary(look.style);
  const d = Math.round((scene.end - scene.start) * 1000) / 1000;
  const voice = parts.map(p => p.pause
    ? `- pause ${p.id} (${p.start.toFixed(2)}–${p.end.toFixed(2)} s): ${p.pause}`
    : `- part ${p.id} (${p.start.toFixed(2)}–${p.end.toFixed(2)} s): "${p.say}"\n  words: ${p.words.map(w => `${w.i} ${w.text}${w.t != null ? ` @${w.t.toFixed(2)}` : ''}`).join(' · ')}`).join('\n');
  const list = (xs: unknown[] | undefined) => (xs ?? []).map(x => `- ${Array.isArray(x) ? `${x[0]} s: ${x[1]}` : String(x)}`).join('\n') || '- (none)';
  const own = Object.entries(components).filter(([t]) => !(t in KIT_DEFS));
  const types = new Map((doc.entities ?? []).map(e => [e.id, e.means]));
  const pictures = (doc.assets ?? []).filter(a => a.file && a.status !== 'rejected').slice(0, 60);
  const drafted = !!scene.draft, frame = frameOf(doc), [W, H] = frame;
  // a scene with no words in its voice (a lab, a reel to music): timed in seconds, not on words
  const silent = !parts.some(p => !p.pause);
  return `You write one scene of an explainer video as a motion graph: data, not code. The graph says what is on screen and when it moves; programmers will later write each component's drawing code in the video's look, working only from what you write. So describe everything in words, place it on the frame, and time it on the narration.

# The video and this scene
Video: "${doc.title}". Scene ${i + 1} of ${doc.scenes.length}: "${scene.title}" (id ${scene.id}), ${d} s on the voice.
${drafted ? '' : `Purpose: ${scene.purpose || '(none given)'}
${scene.composition ? `Composition: ${scene.composition}\n` : ''}Camera: ${[scene.camera.shot, scene.camera.angle, scene.camera.move].filter(Boolean).join(', ') || '(free)'}; it opens with: ${scene.camera.transition || 'a cut'}.
`}Before it: ${prev ? `"${prev.title}", which ends on: ${drafted ? lastWords(prev) : (prev.visuals ?? []).at(-1) ?? prev.title}` : 'nothing: the video opens on this scene.'}
After it: ${next ? `"${next.title}": ${drafted ? firstWords(next) : (next.visuals ?? [])[0] ?? ''}` : 'nothing: the video ends here.'}
${drafted ? '' : `What the viewer learns: ${(scene.establishes ?? []).join('; ') || '(not given)'}`}
${before ? `
How the scene before ends in its graph (${before.key}): the camera at view ${JSON.stringify(before.view)}, and on screen:
${before.nodes.map(n => `- ${n}`).join('\n') || '- (nothing)'}
When this scene opens on a cut, compose it afresh as the storyboard says. When it carries on the same picture (no cut, a match, or the storyboard keeps something on screen), start those things where they end above, as nodes of this scene with the same type, params and place, so nothing jumps across the join.
` : ''}
${silent ? `This scene has no voice: it plays to music alone. Time every clip in seconds ({ "at": seconds }, or with or after another clip), never on a word. What plays over it:
${parts.map(p => `- ${p.start.toFixed(2)}–${p.end.toFixed(2)} s: ${p.pause}`).join('\n')}` : `The narration, every word numbered as anchors count them, with the time it is spoken (scene seconds):
${voice}`}
${H > W ? `\n${vertical(frame)}` : ''}
${stills?.length ? `The scene's stills, settled with the creator (their pictures are attached, in this order): the design of its key moments. Stage the graph so the picture at each of these moments looks like its still (what is on screen, where, how big), drawn in the look:
${stills.map((s, i) => `- picture ${i + 1}, from ${s.t} s: ${s.prompt}`).join('\n')}

` : ''}${drafted ? draftBlock(scene, types, doc) : `What is shown, as the storyboard has it (times are the plan's, before the voice):
${list(scene.visuals)}
Beats:
${list((scene.beats ?? []).map(b => [b[0], b[1]]))}
Text on screen (show exactly this text and no other words, apart from labels the "must keep" list asks for):
${list(scene.onScreen)}
Must keep:
${list(scene.keep)}`}
${doc.legend?.length ? `The video's colour language:\n${doc.legend.map(l => `- ${l.color}: ${l.label}`).join('\n')}\n` : ''}
${approach?.body.trim() ? `# The approach: ${approach.name}\n${approach.body.trim()}\n\n` : ''}# The look: ${look.name}
${look.notes ? `${look.notes}\n` : ''}${recipe ? `Its recipe:\n${recipe}\n` : ''}What its code can already draw (describe your nodes in these terms where they fit):
${helpers.map(h => `- ${h}`).join('\n')}

${look.dim === '3d' ? GRAPH_3D : graph2d(frame)}
Component types say what a kind of thing is in any scene, its params and its channels. ${look.dim === '3d' ? `In a 3D world the kit has "group" (a plain container whose children move, turn, scale and fade as one) and the camera; every other thing in the world is a type of your own, its "size" its footprint [w, d] in world units.
Words on screen are the kit's 2D types, drawn over the picture by the engine in the look's type (no code to write): titles, labels, tags with a leader line to what they name, arrows from one thing to another, a focus round one. They are placed in frame px (${W} × ${H}, (0, 0) its top left: "at": { "x", "y" }), never in world units, and stand inside no group. To ride on a thing of the world, pin one to it ("pin": "<node id>" or "<id>.top" and the other anchors): its x, y are then px from where that node is in the picture, and it follows the node as it moves and as the camera turns. tag, flow and focus point at nodes of the world by id, found where the camera sees them.
${Object.values(KIT_DEFS).filter(k => SCREEN_KIT.has(k.type)).map(k => defLine(k.type, k)).join('\n')}
Use them for what the storyboard says is written on screen, and no more.` : `Kit types, always there, drawn in the look by the engine (no code to write): place them like any type.
${Object.values(KIT_DEFS).filter(k => k.type !== 'camera').map(k => defLine(k.type, { ...k, params: Object.fromEntries(Object.entries(k.params ?? {}).filter(([p]) => p !== 'pin')) })).join('\n')}
tag, flow and focus point at other nodes by id ("to": "chart", or "chart.top" for a point of its box: ${ANCHORS.join(', ')}), and follow them as they move.`}
${own.length ? `Types the video already has (reuse them, with these exact params and channels, wherever they fit):\n${own.map(([t, k]) => defLine(t, k)).join('\n')}\n` : ''}${pictures.length ? `The video's pictures (its assets): a "media" node shows one, and a type of a real thing names those that show it in "refs", for the programmer to draw it from:\n${pictures.map(a => `- ${a.id}: ${a.name}`).join('\n')}\n` : ''}Define every other type you need under "components": { "<type>": { "about", "size": [w, h], "refs"?: ["<asset id>", …], "params": { "<name>": { "kind": "text" | "number" | "choice" | "asset" | "list", "default"?, "about"? } }, "channels": { "<name>": { "kind": "progress" | "number", "default", "about" } } } }.
- One type per kind of thing, reused by every node of that kind: four numbers moving about are four nodes of one "token" type, not four types.
- A channel is every motion a word could land on: "in" (its entrance, 0 = not drawn, 1 = whole), and its own ("open", "lit", "drop", "writes"). 0 and 1 are rest states: at 0 it is before, at 1 after. A number channel can count steps (writes: 0, 1, 2 = values written so far).
- A type may extend another ("extends": "<type>": a variant with more params or channels), or be made of parts ("parts": [nodes of other types inside it, each with "wire": { "<part channel>": "<its channel>" }]) when it is several things that always go together.
- Name types by what they are ("memory-row", "op-arrow"), never by the scene.${own.length ? '\n- Never define a type with the name of one the video already has: to vary one, extend it under a new name.' : ''}

${CLIP_RULES}
${silent ? `- Lay the whole scene out over its ${d} s, in seconds: nothing past ${d} s, and something always moving (the camera at least), so no frame stands still.` : `- Every event the narration names lands on its word. Lay the whole scene out on the voice's times: nothing past ${d} s, nothing still for long while the voice talks about it, and things on screen before the narration names them only when the storyboard says so.`}
- Timing like a good explainer: entrances 0.3–0.8 s, moves 0.6–1.2 s, a hold after each change so it reads.

${ON_SCREEN_RULES}

Compose it like the look's recipe${approach ? ' and the approach say' : ' says'}. Keep it to what the ${drafted ? 'draft' : 'storyboard'} shows: about 5–15 nodes and 20–60 clips. Do not add hooks, payoffs, labels or decorations the ${drafted ? 'draft' : 'storyboard'} does not ask for.

Reply with one JSON object and nothing else:
{ "notes": "two or three sentences on how the scene is staged",
  "components": { … the types you define … },
  "sequence": { "length": <seconds the layout runs>, "instances": [ …nodes, the camera first… ], "clips": [ … ]${drafted ? `, "transition": { "kind": "cut" | "fade" | "dissolve" | "zoom", "length": seconds, "at"?: [x, y] }: how it opens from the scene before (a cut only for a new place or question; carry on from how the scene before ends otherwise)` : ''} } }`;
}

/** The reply as a sequence of the scene, with the types it defines for itself; a reply that is not one is an error saying why. */
export function readSequenceReply(json: unknown, scene: string): { sequence: Sequence; notes: string } {
  const o = json as { notes?: unknown; components?: unknown; sequence?: { length?: unknown; instances?: unknown; clips?: unknown; transition?: unknown } };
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
  // how it opens from the scene before, when the agent says (a draft leaves it to the agent)
  const tr = s.transition as Sequence['transition'] | undefined, transition = tr && typeof tr === 'object' && typeof tr.kind === 'string' && typeof tr.length === 'number' ? tr : undefined;
  return { sequence: { scene, length, instances, clips, components, ...(transition && { transition }) }, notes: typeof o.notes === 'string' ? o.notes : '' };
}
