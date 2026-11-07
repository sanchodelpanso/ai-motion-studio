// The component job (docs/motion-graph-plan.md, MG-07 and MG-13): one component type's drawing code written in the
// video's look, from the type's description and every node that places it. This file writes its brief and checks the
// code it gets back before it is drawn; tools/motion/component-agent.ts runs it and draws the specimen sheet.
import { styleCard } from '../storyboard/animatic.ts';
import { FIGURE_KIT_DOCS } from '../storyboard/kit-figures.ts';
import type { ComponentDef, Value } from './types.ts';

/** A node that places the type: what the code has to draw, in every case it is used. */
export interface ComponentUse {
  id: string; scene: string; about: string; params: Record<string, Value>; box: [number, number, number, number];
  /** What its clips do to the type's channels: "in 0 → 1 (enter)", "writes 0 → 1, then 1 → 2". */
  driven: string[];
  /** The moment it is in: what the voice says over the scene, so the drawing serves the idea, not only the node. */
  moment?: string;
  /** What else is on screen with it in that scene, a short line each: what it sits beside, turns into or answers. */
  beside?: string[];
  /** A set piece: it owns a whole change from its first state to its last, drawn as one continuous picture. */
  set?: boolean;
}
export interface ComponentPromptInput {
  type: string;
  def: ComponentDef;
  uses: ComponentUse[];
  look: { name: string; notes?: string; style: string };
  /** The base's code, for a type that extends another. */
  base?: { type: string; code: string };
  /** The video's other kinds of thing, what each is, and the code of the nearest ones (MG-21: one drawing per kind of thing, all of a piece). */
  siblings?: { type: string; about: string; code?: string }[];
  /** The reference pictures attached, by name, in order. */
  refs?: string[];
  /** How many of the creator's pictures of the video's look are attached after them (its plan's references). */
  pictures?: number;
  /** The board's traced things (vec()): each one's name, size and parts. */
  vectors?: { name: string; size: [number, number]; parts: string[] }[];
  /** How the video is shown (library/approaches, MG-20): its fidelity rules. */
  approach?: { name: string; body: string };
  /** The measure this part is drawn from (tools/motion/measures.ts): its name, size in the part's units and region lines; its map is the last picture attached. */
  measured?: { name: string; size: [number, number]; regions: string };
}

/** A part drawn by hand from a thing measured in the creator's picture: its regions as points to draw curves through. */
export function measuredSection(m: NonNullable<ComponentPromptInput['measured']>): string {
  return `# Measured from the creator's picture
This part is drawn from ${m.name}, measured in the creator's picture. The last picture attached is its map: the area as it is, then its regions of colour, numbered, both under your part's own units (lines every 50, labelled every 100; the thing's box fitted into the part's box, centred on (0, 0), ${Math.round(m.size[0])} × ${Math.round(m.size[1])}). Each line below is a region: its number, its colour, its share of the thing, then its outline as points in your units.
${m.regions}
Draw it by hand from them, instead of with the kit's figures: group the regions into the thing's parts (a head, a screen, an arm, a hand, a leg), and draw each part as a whole shape of smooth curves (quadraticCurveTo, bezierCurveTo) through the outline of the regions it is made of, carried on under whatever covers it, so a part that moves never leaves a hole. Biggest first, the smaller regions over them; each region in its own colour (its hex, even where P has none like it); soft shading as a shape or a gradient over its part. Each part that moves (a head, an arm, a forearm, a hand, a leg) is its own function drawn about its joint and turned by a channel or param, so the thing can be posed and its parts stay whole. What the measure missed (a piece its mask cut off, small marks, text) draw from the picture by eye.`;
}

/** How a component is drawn to hold up in the video (MG-21): what the creator's comments on the first video asked of drawings. */
export const FIDELITY_RULES = `# Fidelity
- Recognisable without a caption: a real thing (a chip, a phone, a laptop, an app's window, a building) has the parts and proportions of the real one. A real interface is a faithful mock of it, never a prop picture.
- Solid, never outline-only: filled faces; in 2.5D or isometric, blocks with real thickness and their faces shaded; a layer has height.
- One model per thing: what opens, gets marked or lights up does it through its own channels (open, engrave, glow), never by being swapped for another part; its copies are the same component with other params. Its layers stay in order opening and closing, each always above the one under it.
- Wiring is real geometry: every trace starts and ends at a pin, a pad or a via, turns at 45 degrees and never crosses another; none painted into a ground's picture.
- Metal reads as metal: glossy, its markings cut in with a bump map rather than printed flat; small black chips carry faint laser-marked codes. Colour is scarce: dark matte parts, metal where metal is, muted copper rather than gold.
- One shadow for everything lifted off the page: soft and blurred (blur about 18–30 px, offset 6–8), never a hard offset shadow; nothing else casts its own kind.
- A brand's mark in its own colours (pic of the video's picture), never redrawn; a product's own mark beside its name, not the company's logo.
- Detail where the eye lands, at the size it is drawn: no texture or line too fine to read at 1600 × 900, no clutter round the part the words are about.
- Living things move: a channel or the ambient clock (x.t) keeps a feed, a screen, a running machine alive while it is on screen.`;

/** Styles longer than this are sent as their card (recipe and helper signatures), not whole. */
const WHOLE_STYLE = 40_000;

export function componentPrompt({ type, def, uses, look, base, siblings, refs, pictures, vectors, approach, measured }: ComponentPromptInput): string {
  const params = Object.entries(def.params ?? {}).map(([k, p]) => `- ${k} (${p.kind}${p.default !== undefined ? `, default ${JSON.stringify(p.default)}` : ''})${p.about ? `: ${p.about}` : ''}`).join('\n') || '- (none)';
  const channels = Object.entries(def.channels).map(([k, c]) => `- ${k} (${c.kind}, rests at ${c.default}): ${c.about}`).join('\n') || '- (none)';
  const style = look.style.length <= WHOLE_STYLE ? `Its code, the style every component runs in (call its helpers):\n\`\`\`js\n${look.style}\n\`\`\`` : `${styleCard(look.style)}`;
  return `You write the drawing code for one component of an explainer video, in the video's look, as JavaScript on the HTML Canvas 2D API. The video's scenes are graphs of nodes; every node of type "${type}" is drawn by your code, in every scene that places one.

# The component: ${type}
${def.about}
Its box at scale 1: ${def.size.join(' × ')} px, centred on its origin (a node may give its own box, listed below).
Params:
${params}
Channels:
${channels}
${base ? `It extends "${base.type}": \`base(c, p, ch, x)\` draws that one (its code is below). Draw the base, then what this type adds.\n\`\`\`js\n${base.code}\n\`\`\`\n` : ''}
# Every node that places it
${uses.map(u => `- ${u.id} (scene ${u.scene})${u.set ? ' [set piece]' : ''}: ${u.about}\n  params: ${JSON.stringify(u.params)} · box [x, y, w, h] from its origin: ${JSON.stringify(u.box)}${u.driven.length ? `\n  its clips: ${u.driven.join('; ')}` : ''}${u.moment ? `\n  the moment: the voice says "${u.moment}"` : ''}${u.beside?.length ? `\n  on screen with it: ${u.beside.join('; ')}` : ''}`).join('\n') || '- (none yet)'}
${uses.some(u => u.set) ? `\nA set piece owns a whole change, from its first state to its last: draw every stage its channels pass through as one continuous picture (the same parts moving, gathering, opening, breaking), never one picture cut to another.\n` : ''}${uses.some(u => u.moment) ? `Draw it for its moments: what the voice says is what the drawing has to make plain, and what is on screen with it is what it sits beside or turns into.\n` : ''}
${siblings?.length ? `# The video's other kinds of thing
Every kind of thing in the video is drawn by one component, and they are drawn as one family: the same line, radius, type, shadow and level of detail. Where this one is a kind of thing another one also shows (a phone, a window, an engine), draw it the same way.
${siblings.map(k => `- ${k.type}: ${k.about}`).join('\n')}
${siblings.filter(k => k.code).map(k => `\nThe code of ${k.type}, for the family's hand:\n\`\`\`js\n${k.code}\n\`\`\``).join('\n')}

` : ''}${refs?.length ? `# Reference pictures
The pictures attached show the real thing (${refs.join(', ')}). Draw it from them: its shape, parts, proportions and details, in the look's hand and palette, so it is recognisable without a caption.

` : ''}${vectors?.length ? `# The board's traced things
Traced from the creator's picture, in its own shapes and colours: where this component is one of them, draw it with vec() and move its parts with pose, never by hand.
${vectors.map(v => `- ${v.name} (${Math.round(v.size[0])} × ${Math.round(v.size[1])}${v.parts.length ? `, parts: ${v.parts.join(', ')}` : ', no parts named'})`).join('\n')}

` : ''}${pictures ? `${picturesSection(pictures)}

` : ''}${measured ? `${measuredSection(measured)}

` : ''}${FIDELITY_RULES}
${approach?.body.trim() ? `\n# The approach: ${approach.name}\n${approach.body.trim()}\n` : ''}
# The contract
- Define \`function draw(c, p, ch, x)\`. Helper functions of your own may sit beside it, in the same code.
- c is a Canvas 2D context already placed at the node's origin, the centre of its box, with its scale and opacity applied. Draw in the node's own px round (0, 0), inside its box (a glow or shadow may spill over a little). Save and restore any state you change.
- p: the node's params (its own values, else the defaults above). ch: every channel's value now. x.t: the ambient clock in seconds, only for the thing's own idle motion (a slow turn, a hum); never for anything a channel times.
- Pure: the same p and ch draw the same pixels. No Date, no Math.random (hash(a, b) gives steady noise), no globals written, nothing kept between calls.
- 0 and 1 are rest states. At in = 0 draw nothing; at 1 the thing is whole, drawing on the way the look brings things in. Each channel draws its "before" at 0 and its "after" at 1, smoothly between; a number channel steps through whole values (2.5: the third step halfway).
- Draw it in the look: its palette P (colours only from P), LOOK, and its helpers (call a helper that draws what you need instead of redrawing it). Match the nodes' descriptions: shape, parts, states, the text they show.
- Show only text the params give or a description says it shows.

# The look: ${look.name}
${look.notes ?? ''}
${style}
The motion kit also gives every component: W, H, clamp(v, a, b), lerp(a, b, p), ein, eout, eio, expo, bout (eases on 0..1), hash(a, b), rr(c, x, y, w, h, r) (a rounded-rectangle path), dot(c, x, y, r, o), FM(size, weight) and FD(size, weight) (the look's mono and display fonts), pic(c, id, x, y, w, h, o) (one of the video's pictures), and:
${FIGURE_KIT_DOCS}
A character or a creature is a rig: its parts drawn with shaded() as curved paths, its gestures as poses its channels blend between.

Reply with the code in one \`\`\`js block and nothing else.`;
}

/** The creator's pictures of the video's look, attached to a component's brief: draw the thing as it is there, and say where. */
function picturesSection(n: number): string {
  const one = n === 1;
  return `# The creator's picture${one ? '' : 's'}
The last ${one ? 'picture' : `${n} pictures`} attached ${one ? 'is the creator\'s picture' : 'are the creator\'s pictures'} of how the video looks. Where this thing is in ${one ? 'it' : 'them'}, draw it as it is there: its silhouette, parts and proportions, its pose, its colours and how it is shaded, in the look's palette. Then begin the code with one line saying where it is: \`// ref: <picture> x <left>–<right>, y <top>–<bottom>\`, in percent of that picture (${one ? 'picture 1' : `picture 1 to ${n}, in the order attached`}), a tight box round it. Your drawing is laid beside that area of the picture and over it, to check it. Leave the line out when the thing is not in ${one ? 'it' : 'them'}.`;
}

/** Where a part says it is in the creator's pictures, by its \`// ref:\` line: the picture (from 0) and the area as fractions [x0, y0, x1, y1]. */
export function refLine(code: string): { picture: number; area: [number, number, number, number] } | null {
  const n = '(\\d+(?:\\.\\d+)?)\\s*%?', to = '\\s*(?:[–—-]|to)\\s*';
  const m = new RegExp(`^[ \\t]*\\/\\/[ \\t]*ref:[ \\t]*(?:picture[ \\t]*)?(\\d+)?[ \\t]*,?[ \\t]*x[ \\t]*${n}${to}${n}[ \\t]*,?[ \\t]*y[ \\t]*${n}${to}${n}`, 'im').exec(code);
  if (!m) return null;
  const [x0, x1, y0, y1] = [m[2], m[3], m[4], m[5]].map(v => Math.min(100, Math.max(0, Number(v))) / 100);
  if (!(x1 > x0) || !(y1 > y0)) return null;
  return { picture: Math.max(0, Number(m[1] ?? 1) - 1), area: [x0, y0, x1, y1] };
}

/** How a component's fixes come back: only what changes, as search and replace blocks (the whole code when most of it changes). */
export const CODE_EDITS = `Reply with only what changes, as search and replace blocks, one per change:
<<<<<<< SEARCH
lines copied exactly from your code, enough of them to match one place only
=======
the lines to put there instead (empty to remove them)
>>>>>>> REPLACE
Each SEARCH is matched against the code with the blocks before it applied. Only when most of the code changes, reply with the whole code in one \`\`\`js block instead.`;

/** What is wrong with the code before it is drawn: no draw, or something the contract rules out. */
export function codeProblems(code: string): string[] {
  const out: string[] = [];
  if (!/\bfunction\s+draw\s*\(\s*c\s*,\s*p\s*,\s*ch\s*,\s*x\s*\)/.test(code)) out.push('It defines no `function draw(c, p, ch, x)`.');
  for (const [re, what] of [[/\bDate\b|\bperformance\s*\./, 'reads the clock (Date, performance): time comes only as x.t'], [/Math\.random/, 'uses Math.random: use hash(a, b)'], [/\b(window|document|globalThis|localStorage)\b/, 'touches the page (window, document…)'], [/\bfunction\s+(background|overlay)\s*\(/, 'redefines the look\'s background or overlay']] as const)
    if (re.test(code)) out.push(`It ${what}.`);
  return out;
}

/** The component job in a 3D world (MG-19): the type's Three.js code in the 3D look, from its description and its nodes. */
export function component3dPrompt({ type, def, uses, look, examples, refs, approach }: Omit<ComponentPromptInput, 'base'> & { examples: { type: string; code: string }[] }): string {
  const params = Object.entries(def.params ?? {}).map(([k, p]) => `- ${k} (${p.kind}${p.default !== undefined ? `, default ${JSON.stringify(p.default)}` : ''})${p.about ? `: ${p.about}` : ''}`).join('\n') || '- (none)';
  const channels = Object.entries(def.channels).map(([k, c]) => `- ${k} (${c.kind}, rests at ${c.default}): ${c.about}`).join('\n') || '- (none)';
  return `You write the code for one component of an explainer video set in a 3D world, in the video's 3D look, as JavaScript with Three.js. The video's scenes are graphs of nodes; every node of type "${type}" is built and moved by your code, in every scene that places one.

# The component: ${type}
${def.about}
Its footprint at scale 1: ${def.size.join(' × ')} world units (about a metre each), centred on its origin, standing on y = 0 (y is up).
Params:
${params}
Channels:
${channels}

# Every node that places it
${uses.map(u => `- ${u.id} (scene ${u.scene})${u.set ? ' [set piece]' : ''}: ${u.about}\n  params: ${JSON.stringify(u.params)}${u.driven.length ? `\n  its clips: ${u.driven.join('; ')}` : ''}${u.moment ? `\n  the moment: the voice says "${u.moment}"` : ''}${u.beside?.length ? `\n  in the world with it: ${u.beside.join('; ')}` : ''}`).join('\n') || '- (none yet)'}
${uses.some(u => u.set) ? `\nA set piece owns a whole change, from its first state to its last: build every stage its channels pass through as one continuous change of the same parts (moving, gathering, opening, breaking), never one object swapped for another.\n` : ''}
${refs?.length ? `# Reference pictures
The pictures attached show the real thing (${refs.join(', ')}). Build it from them: its shape, parts and proportions, low-poly in the look's materials, recognisable without a caption.

` : ''}${FIDELITY_RULES}
${approach?.body.trim() ? `\n# The approach: ${approach.name}\n${approach.body.trim()}\n` : ''}
# The contract
- Define \`function build(p, x)\`: it returns a THREE.Object3D (a THREE.Group of meshes) for a node with params p, standing on y = 0 round its origin, about its footprint. Keep in obj.userData what update needs (the meshes it shows or moves, their places along a path).
- Define \`function update(obj, p, ch, x)\`: it sets the object from its channels, every frame: what shows, how far it has risen, drawn on or grown. Cheap: never make geometry or materials in update; only set visible, scale, position, rotation, an InstancedMesh's count.
- The engine places, turns, scales and fades the whole object from the node's transform: do not move obj itself; move its parts.
- Pure: the same p and ch give the same picture. No Math.random (rng(seed) from the look gives steady noise; seed it from a param), no Date, nothing kept outside obj. x.t (the ambient clock, seconds) only for the thing's own idle motion, never for anything a channel times.
- 0 and 1 are rest states: at in = 0 (or a channel's 0) nothing of it shows; at 1 it is whole. Between, it comes in the way the look's recipe says (rising out of the ground, drawing on along its length, growing), smoothly.
- Build in the look: its palette P (colours only from P), its materials (mat(P.role)), and its helpers (call one that builds what you need instead of building it again). Low-poly and flat-shaded; the engine makes every mesh cast and take shadows.
- Match the nodes' descriptions: parts, proportions, colours by role, states.

# The look: ${look.name}
${look.notes ?? ''}
Its code, which runs before yours (THREE is in scope; call its helpers):
\`\`\`js
${look.style}
\`\`\`
${examples.length ? `\n# Two of the look's own components, for the form\n${examples.slice(0, 2).map(e => `${e.type}:\n\`\`\`js\n${e.code}\n\`\`\``).join('\n')}\n` : ''}
Reply with the code in one \`\`\`js block and nothing else.`;
}

/** What is wrong with a 3D component's code before it is built: no build, or something the contract rules out. */
export function code3dProblems(code: string): string[] {
  const out: string[] = [];
  if (!/\bfunction\s+build\s*\(/.test(code)) out.push('It defines no `function build(p, x)`.');
  for (const [re, what] of [[/\bDate\b|\bperformance\s*\./, 'reads the clock (Date, performance): time comes only as x.t'], [/Math\.random/, 'uses Math.random: use rng(seed)'], [/\b(window|document|globalThis|localStorage)\b/, 'touches the page (window, document…)'], [/\bfunction\s+setup\s*\(/, 'redefines the look\'s setup']] as const)
    if (re.test(code)) out.push(`It ${what}.`);
  const upd = /function\s+update\s*\([^)]*\)\s*\{([\s\S]*?)\n\}/.exec(code)?.[1] ?? '';
  if (/new\s+THREE\.\w*(Geometry|Material)\b/.test(upd)) out.push('It makes geometry or materials in update: build them once, in build, and only set them in update.');
  return out;
}
