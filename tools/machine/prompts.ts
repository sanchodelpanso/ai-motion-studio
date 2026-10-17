// What the machine authoring run (tools/machine/run.ts) says to the model. The guide and a finished machine are the
// system prompt, the same for every call of every run, so the CLI caches them; each call's own words are short.
import JSON5 from 'json5';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import type { AuditFinding } from '../../src/machine/audit.ts';
import type { Machine, MachineProposal, MachineVersion, Part } from '../../src/machine/types.ts';

export const MACHINE_GUIDE = `You build machines for explainer videos. A machine explains an idea by being a real, working object whose parts map onto the idea one to one: a cache key as a lock's key, a load balancer as a marble sorter that sends each ball down the lightest lane. Not boxes and arrows with labels: an object someone could build, that reads at a glance and rewards a closer look. A video's look skins it later; you never choose colours, only each part's tone.

## Space and size
x runs along the machine, y toward the viewer's left in the isometric view, z up. The ground is z = 0 and the machine's middle stands on the origin. Make it about 900 long, 300 deep and 250–350 tall. The camera turns all the way round, from front-on (x across, z up) to a plan view from above: build it whole, with nothing left open at the back, and with nothing hiding the parts that matter from the front and the isometric view.

## Parts: 30 to 60, a repeat counted once
{id, group, tone, means?, on, through?, shape?, at?, turn?, repeat?, if?, opacity?, face?, style?, mask?, pieces?, explode?, litAs?, note?}
- group: base, structure, mechanism, controls or subject (what the idea is about, often what moves).
- on: the part it stands on, or "ground". It must touch it: feet on the ground, a bed on the feet, a post on the bed.
- tone: lo for the base (darkest), mid for structure, hi for the subject (brightest), faint for grooves and quiet detail, cavity for openings; or an expression naming one ("=m.busy[i] ? 'lit' : 'hi'"). lit is the one part the eye goes to; the instance's lit prop lights a part by its id (or its litAs).
- means: what it stands for in the idea, on the parts that stand for something; each such part is named by a row of maps.
- through: parts it passes into by design (a rod in its bushing).
- pieces: drawn with the part and moving with it, in order: what lies on its faces and its top (dials on a panel, the token on a column). Their places are from the part's point. A piece is not checked for mounts or overlaps, so anything that is its own solid in the idea is a part.
- face: +x -x +y -y +z -z for a mark or a word on that face of its part: hidden when the face turns away; a word lies in the face and runs along it. camera for a word that always faces the camera (labels that must read from anywhere).
- shapes: {kind:"box",w,d,h} stands on its point (x and y centred, up from z); {kind:"cylinder",r,h,top:true} upright; {kind:"poly",points:[[x,y,z],…]} a flat mark; {kind:"line",points:[[x,y,z],…]}; {kind:"ellipse",r} a disc on the ground plane at its point; {kind:"text",text,size,font:"mono"|"display",weight,align}. Solids take their tone. Marks and words take a style: fill or stroke and width, in the palette's keys ink, muted, dim, bg, bg2, accent.
- turn: [degrees about x, y, z] turns a solid and its pieces; cylinders turn about z only.
- repeat: {count, as:"i"} makes copies; their expressions read i.

## Expressions
Any number may be an expression, and any text that starts with = ("=str(m.count)"): arithmetic, comparisons, && || !, a ? b : c, indexing (m.queue[i]), and min max clamp lerp seg abs floor ceil round fract sqrt pow exp sin cos atan2 hash str fixed textw eio eout ein bout smooth. In scope: the instance's props, m (the model's state now), facts, t (seconds into the scene) and repeat indices. seg(t, a, b) runs 0 → 1 from a to b.

## The model
{facts, init, held, states, step, tests}. step is "function step(s, ev, t, dt, f, rand) { … return s; }": s is a copy of the last state, ev the events firing this step ([{name, args}]), f the facts, rand a seeded random. It runs ahead of time at 60 steps a second, and the parts read it as m. A var is a number, a fixed-length list of numbers, or text; held lists the vars that jump (indices, counts, times, text) rather than glide. The inputs are the events scenes drive it with ([seconds, name, args]); states are named starting points (init overridden). tests: [{name, drive, duration, start?, expect:[{t, v, value, tol?}]}], v a var or "list.index". The numbers are illustrative, for teaching: plausible, in agreement with the script, the same from scene to scene. Nothing is measured.
Motion comes from the state: the model records what happens and when (m.born[i], m.cutAt), and a part's place, size or tone reads it, easing with t between those moments (a token flying from where it was made to its place over 0.5 s after m.born[i]).

## Props, ports, readouts
params: the instance's props a director animates, with defaults: always lit ("") and explode (0), and your own (open, lift…). ports: named points [x,y,z] others move to. displays: readouts that face the camera, tied to a point: {id, at:[x,y,z], if?, children:[{space:"plane", …scene graph entities with rect and text shapes}]}. enclosure: a casing drawn over the parts (an app around its engine).

## What is checked
30–60 parts; every row of maps names a part, and every part with means is in a row; every part stands on its on and touches it; no two parts pass into each other (but through, and a part and what it stands on); from 24 camera angles, at rest and at the end of each test, the drawing order is right, which it is when parts are solids that do not pass into each other; the tests reach their values.

## Writing
Data is JSON5: keys bare, compact, no comments, in \`\`\`json blocks as asked.`;

/** A finished machine, as the system prompt shows it: the format by example. */
export function exampleMachine(m: Machine): string {
  const v = m.versions.find(x => x.id === m.current) ?? m.versions[0];
  const { id, explains, maps, params, ports, parts, enclosure, displays, truth } = v;
  return `## A finished machine (another idea), to learn the format from\n\`\`\`json\n${JSON5.stringify({ id, explains, maps, params, ports, parts, enclosure, displays, truth: { model: truth.model, tests: truth.tests } })}\n\`\`\``;
}

/** The storyboard scenes a machine is for, as the run reads them. */
export function scenesContext(doc: StoryboardDoc, scenes: string[]): string {
  const picked = doc.scenes.filter(s => scenes.includes(s.id));
  if (!picked.length) return '';
  const say = (s: StoryboardDoc['scenes'][number]) => (s.narration ?? []).map(n => ('say' in n ? n.say : '')).filter(Boolean).join(' ');
  return `## The video: ${doc.title}\n${picked.map(s => `### ${s.title} (${(s.end - s.start).toFixed(1)} s)\nNarration: ${say(s)}\nOn screen: ${(s.visuals ?? []).join(' · ')}${(s.keep ?? []).length ? `\nMust stay true: ${(s.keep ?? []).join('; ')}` : ''}`).join('\n\n')}`;
}

export function inventPrompt(request: string, context: string): string {
  return `Build a machine for this idea: ${request}
${context ? `\n${context}\n` : ''}
First write its truth: the model of what happens in it, the inputs a scene drives it with, and tests. Then propose three different machines whose working maps onto the idea, each a real object with its own silhouette: {id, name, silhouette, maps}. silhouette: two sentences, what it looks like and how it moves. maps: [{concept, part, how}], the parts named by the ids they would have. Make the three differ in kind, not in detail.
Reply with one \`\`\`json block: {truth:{facts, init, held, states, step, tests}, inputs:{name:{means, args}}, proposals:[three]}.`;
}

export function truthOnlyPrompt(request: string, context: string, proposals: MachineProposal[]): string {
  return `Write the model of what happens for this idea: ${request}
${context ? `\n${context}\n` : ''}
The machines proposed for it (one will be built on this model): ${proposals.map(p => `${p.name}: ${p.silhouette}`).join(' / ')}
Write its truth: the model of what happens in it, the inputs a scene drives it with, and tests that pass. Reply with one \`\`\`json block: {truth:{facts, init, held, states, step, tests}, inputs:{name:{means, args}}}.`;
}

export function truthRepairPrompt(problems: string[]): string {
  return `It does not pass its tests yet:\n${problems.map(p => `- ${p}`).join('\n')}\nFix the step or the tests, whichever is wrong, and keep everything that passes as it is: the same vars and inputs. A test names a var as "count", an item of a list as "queue.2". Send the whole truth again, corrected, as one \`\`\`json block {truth:{facts, init, held, states, step, tests}} (the proposals stand).`;
}

export function buildPrompt(v: MachineVersion, proposal: MachineProposal, inputs: unknown): string {
  return `Build ${proposal.name}: ${proposal.silhouette}
Its idea: ${v.request}
Its map: ${proposal.maps.map(m => `${m.concept} → ${m.part} (${m.how})`).join('; ')}
Its model, which the parts read as m: init ${JSON5.stringify(v.truth.model.init)}; held ${JSON5.stringify(v.truth.model.held ?? [])}; states ${JSON5.stringify(v.truth.model.states ?? {})}; inputs ${JSON5.stringify(inputs ?? {})}; its tests drive it so: ${v.truth.tests.map(tc => `${tc.name}: ${JSON5.stringify(tc.drive)}`).join('; ')}.
Write the machine as one \`\`\`json block: {explains, params, ports, parts, enclosure?, displays?, maps}. 30–60 parts. Every part stands on another and touches it; no two pass into each other.`;
}

export function revisePrompt(v: MachineVersion, note: string): string {
  return `Here is the machine as it is:\n\`\`\`json\n${JSON5.stringify({ explains: v.explains, params: v.params, ports: v.ports, parts: v.parts, enclosure: v.enclosure, displays: v.displays, maps: v.maps })}\n\`\`\`\nThe creator asks: ${note}\nAnswer with a patch (below). Change what the note asks and what that change needs, nothing else.\n${PATCH_GUIDE}`;
}

export const PATCH_GUIDE = `A patch is one \`\`\`json patch block: {set:[part,…], add:[{under?:"part id", part},…], remove:["id",…], params?, ports?, maps?, displays?}. set replaces, whole, the part or piece with the same id; add puts a new part at the top level, or a new piece last under the part named; remove takes parts or pieces out; params, ports, maps and displays replace those whole. Do not send the machine again.`;

export function repairPrompt(findings: AuditFinding[], warnings: string[]): string {
  const lines = [...findings.slice(0, 40).map(f => `- ${f.check}${f.parts?.length ? ` (${f.parts.join(', ')})` : ''}: ${f.detail}${f.seen?.length ? ` Seen: ${f.seen.slice(0, 2).join('; ')}.` : ''}`), ...warnings.slice(0, 20).map(w => `- the scene graph: ${w}`)];
  return `The checks found:\n${lines.join('\n')}\nFix them with a patch.\n${PATCH_GUIDE}`;
}

export function lookPrompt(proposal: MachineProposal, views: string[]): string {
  return `Here is your machine, ${proposal.name}, drawn plainly: ${views.join('; ')}. Look hard. Does it read at a glance as a real object, and is each part plainly the thing it stands for? Is anything floating, sunk, hidden behind something, cut off, too small to read, or wrong for the idea? Fix what you find with a patch; if it reads well, reply GOOD.\n${PATCH_GUIDE}`;
}

/** A machine version with a patch applied, and what in the patch names nothing. */
export function applyPatch(v: MachineVersion, p: { set?: Part[]; add?: { under?: string; part: Part }[]; remove?: string[]; params?: Record<string, unknown>; ports?: MachineVersion['ports']; maps?: MachineVersion['maps']; displays?: MachineVersion['displays'] }): { version: MachineVersion; problems: string[] } {
  const problems: string[] = [], set = new Map((p.set ?? []).map(x => [x.id, x])), gone = new Set(p.remove ?? []), seen = new Set<string>();
  const walk = (list: Part[]): Part[] => list.flatMap(x => {
    if (gone.has(x.id)) { seen.add(x.id); return []; }
    if (set.has(x.id)) { seen.add(x.id); return [set.get(x.id)!]; }
    const pieces = x.pieces ? walk(x.pieces) : undefined;
    const added = (p.add ?? []).filter(a => a.under === x.id).map(a => { seen.add(`+${x.id}`); return a.part; });
    return [{ ...x, ...((pieces || added.length) && { pieces: [...(pieces ?? []), ...added] }) }];
  });
  const parts = [...walk(v.parts), ...(p.add ?? []).filter(a => !a.under).map(a => a.part)];
  const enclosure = v.enclosure ? walk(v.enclosure) : undefined;
  for (const id of set.keys()) if (!seen.has(id)) problems.push(`The patch sets "${id}", which is not a part or piece.`);
  for (const id of gone) if (!seen.has(id)) problems.push(`The patch removes "${id}", which is not a part or piece.`);
  for (const a of p.add ?? []) if (a.under && !seen.has(`+${a.under}`)) problems.push(`The patch adds under "${a.under}", which is not a part.`);
  return { version: { ...v, parts, ...(enclosure && { enclosure }), ...(p.params && { params: p.params }), ...(p.ports && { ports: p.ports }), ...(p.maps && { maps: p.maps }), ...(p.displays && { displays: p.displays }) }, problems };
}

/** The ```json blocks of a reply, parsed leniently; and whether it says the machine reads well. */
export function blocksOf(text: string): { blocks: Record<string, unknown>[]; problems: string[]; good: boolean } {
  const problems: string[] = [], blocks: Record<string, unknown>[] = [];
  for (const m of text.matchAll(/```(?:json5?|js)?[ \t]*\w*[^\n]*\n([\s\S]*?)(?:```|$)/g)) {
    if (!m[1].trim()) continue;
    try { blocks.push(JSON5.parse(m[1]) as Record<string, unknown>); } catch (e) { problems.push(`A json block does not parse: ${(e as Error).message}`); }
  }
  return { blocks, problems, good: !blocks.length && /\bGOOD\b/.test(text) };
}
