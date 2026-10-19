// The things a canvas look draws (its director's vocabulary: each thing, how the look depicts it, its states) and the
// helper in the style that draws each. A thing's helper can be deleted (the style forgets it and the parts only it
// used) and written again from its depiction, with no scene to draw it in: a thing is the look's, not a scene's.
import { HELPER_MOTION } from './animatic.ts';
import { EDITS_FORMAT, functionSource, topLevel, withoutObjects } from './canvas-objects.ts';
import { depictsLine, helperOf, topFunctions } from './look-helpers.ts';
import type { Look2D, StoryboardDoc } from './types.ts';

export interface LookThing {
  /** The entity it is. */
  entity: string;
  name: string;
  /** How the look depicts it, and how each of its states shows. */
  depiction: string;
  states: Record<string, string>;
  /** The style's function that draws it; none: missing, to be written. */
  helper?: string;
  /** The library object its helper hands every call to, when it was lifted out. */
  handsTo?: string;
}

/** The look's things, from its director's vocabulary, each with the helper that draws it (if any). */
export function lookThings(doc: StoryboardDoc, look: Pick<Look2D, 'direction' | 'style'>): LookThing[] {
  const plain = withoutObjects(look.style);
  return (look.direction?.vocabulary ?? []).flatMap(v => {
    const e = doc.entities?.find(x => x.id === v.entity);
    if (!e) return [];
    const helper = helperOf(plain, e), alias = helper ? /^function\s+\w+\s*\(\.\.\.(\w+)\)\s*\{\s*return\s+(\w+)\(\.\.\.\1\);?\s*\}/.exec(functionSource(plain, helper)) : null;
    return [{ entity: e.id, name: e.name, depiction: v.depiction, states: v.states ?? {}, ...(helper && { helper }), ...(alias && { handsTo: alias[2] }) }];
  });
}

const camel = (s: string) => s.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+(.)/g, (_, c: string) => c.toUpperCase()).replace(/[^A-Za-z0-9]/g, '');
/** The name a new helper for a thing takes: after its id, as helperOf finds it, or its name if that is taken. */
export function helperNameFor(style: string, thing: { entity: string; name: string }): string {
  const taken = new Set(topLevel(style).map(t => t.name));
  for (const n of [camel(thing.entity), camel(thing.name), `${camel(thing.entity)}Thing`]) if (/^[a-z]/.test(n) && !taken.has(n)) return n;
  return `${camel(thing.entity)}${taken.size}`;
}

const ids = (text: string) => new Set([...text.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)/g)].map(m => m[1]));
/** The top-level names `code` reaches in `decls`, following each one's own code. */
function reach(decls: Map<string, string>, code: string[]): Set<string> {
  const seen = new Set<string>(), queue = [...code];
  while (queue.length) for (const id of ids(queue.shift()!)) if (decls.has(id) && !seen.has(id)) { seen.add(id); queue.push(decls.get(id)!); }
  return seen;
}

/**
 * The style without these helpers and the parts only they used: the declarations they reach that nothing else does
 * (the drawn scenes, the other things' helpers, the frame's own background and overlay, the look's base style).
 * Library objects only they used are named, to take off the board. The things' "// Depicts:" lines stay.
 */
export function removeHelpers(style: string, helpers: string[], keep: { scenes: string[]; helpers: string[]; base: Set<string> }): { style: string; removed: string[]; objects: string[] } {
  const all = topLevel(style), decls = new Map(all.map(t => [t.name, t.text]));
  const roots = [...keep.scenes, ...['background', 'overlay', 'P', 'LOOK', ...keep.helpers.filter(h => !helpers.includes(h)), ...keep.base].flatMap(n => decls.get(n) ?? [])];
  const still = reach(decls, roots);
  for (const n of ['background', 'overlay', 'P', 'LOOK', ...keep.base, ...keep.helpers.filter(h => !helpers.includes(h))]) still.add(n);
  const theirs = reach(decls, helpers.flatMap(h => decls.get(h) ?? []));
  const gone = new Set([...helpers, ...[...theirs].filter(n => !still.has(n))]);
  // Library objects are in the block at the end, written from the library: they are taken off the board, not cut here.
  const block = new Set(topLevel(style.slice(withoutObjects(style).length)).map(t => t.name));
  const objects = [...gone].filter(n => block.has(n)), cut = [...gone].filter(n => !block.has(n));
  let out = withoutObjects(style);
  const rest = style.slice(out.length);
  // Where each is, in order; cut from the last to the first, so each cut leaves the others where they are.
  const spans: { start: number; end: number }[] = [];
  let from = 0;
  for (const t of topLevel(out)) {
    const at = out.indexOf(t.text, from);
    if (at < 0) continue;
    from = at + t.text.length;
    if (cut.includes(t.name)) spans.push({ start: at, end: at + t.text.length });
  }
  for (const s of spans.sort((a, b) => b.start - a.start)) out = `${out.slice(0, s.start).replace(/[ \t]*$/, '')}${out.slice(s.end).replace(/^[ \t]*;?[ \t]*\n?/, '')}`;
  return { style: `${out.replace(/\n{3,}/g, '\n\n')}${rest}`, removed: cut, objects };
}

/**
 * The style with a helper written for a thing: in place of the one it has, or added after the style's own code (before
 * the library objects), and its "// Depicts:" line taken from the reply. A reply without the helper, or one that
 * declares again what the style has, is refused.
 */
export function placeHelper(style: string, helper: string, thingName: string, reply: string): { style?: string; errors: string[] } {
  const depicts = reply.split('\n').find(l => /^\s*\/\/\s*Depicts:/i.test(l))?.trim();
  const body = reply.split('\n').filter(l => !/^\s*\/\/\s*Depicts:/i.test(l)).join('\n').trim();
  const fns = topFunctions(body), plain = withoutObjects(style), rest = style.slice(plain.length);
  if (!fns.some(f => f.name === helper)) return { errors: [`The reply has no top-level function ${helper}(c, x, y, sc = 1, o = {}): write the whole helper, starting at the beginning of a line.`] };
  const had = topFunctions(plain).find(f => f.name === helper), others = new Set(topLevel(plain).map(t => t.name).filter(n => n !== helper));
  const taken = topLevel(body).map(t => t.name).filter(n => others.has(n));
  if (taken.length) return { errors: [`The reply declares ${taken.map(n => `${n}`).join(', ')}, which the style has already: give anything of its own a new name, starting with ${helper}.`] };
  let next = had ? `${plain.slice(0, had.start)}${body}${plain.slice(had.end)}` : `${plain}\n\n${body}`;
  const was = depictsLine(next, thingName);
  if (depicts) next = was ? next.replace(was, depicts) : next.replace(/((?:^\/\/\s*Depicts:.*\n)+)/m, `$1${depicts}\n`);
  return { style: `${next}${rest}`, errors: [] };
}

/** What a thing's helper is drawn with on its own: its defaults, the scene's time as `t`, centred in the frame. */
export const thingSpecimen = (helper: string) => `function draw(c, s, d) {\n  ${helper}(c, 800, 450, 1, { t: s });\n}`;

/** A thing's demo: its entrance (a second), then each change of state in turn (0.8 s, held 0.8 s): how long it runs. */
export const demoLength = (states: string[]) => 1.4 + Math.max(0, states.length - 1) * 1.6 + .8;
/** The demo as a scene: o.in from 0 to 1, then o.from → o.state with o.k from 0 to 1 for each state after the first. */
export function thingDemo(helper: string, states: string[]): string {
  return `function draw(c, s, d) {
  const S = ${JSON.stringify(states)}, i = S.length ? Math.max(0, Math.min(S.length - 1, Math.floor((s - 1.4) / 1.6) + 1)) : 0;
  const at = 1.4 + (i - 1) * 1.6, o = { t: s, in: seg(s, 0, 1) };
  if (S.length) o.state = S[i];
  if (i > 0) { o.from = S[i - 1]; o.k = seg(s, at, at + .8); }
  ${helper}(c, 800, 450, 1, o);
}`;
}
/** Which part of the demo plays at a moment: the entrance, or a change of state. */
export function demoAt(states: string[], s: number): string {
  if (s < 1.4 || states.length < 2) return 'entrance';
  const i = Math.max(1, Math.min(states.length - 1, Math.floor((s - 1.4) / 1.6) + 1));
  return `${states[i - 1]} → ${states[i]}`;
}

/** A thing drawn in a state, on its own, with its own motion: to check a state draws. */
export const stateSpecimen = (helper: string, state: string) => `function draw(c, s, d) {\n  ${helper}(c, 800, 450, 1, { state: ${JSON.stringify(state)}, t: s });\n}`;

/**
 * The prompt that adds a state to a thing's function, as edits to it: every state it has keeps its code, so every scene
 * drawing the thing in one of them draws it as before; only a scene that asks for the new state sees it.
 */
export function statePrompt(o: { thing: LookThing; fn: string; code: string; state: { name: string; means: string }; calls: string[]; picture?: boolean }): string {
  const states = Object.entries(o.thing.states);
  return [
    `## The thing: ${o.thing.name}\nHow the look depicts it: ${o.thing.depiction}${states.length ? `\nIts states now, and how each shows:\n${states.map(([k, v]) => `- ${k}: ${v}`).join('\n')}` : ''}`,
    `## The function that draws it\n\`\`\`js\n${o.code}\n\`\`\``,
    o.calls.length ? `## How scenes call it (each must keep drawing exactly as now)\n${o.calls.map(c => `- \`${c}\``).join('\n')}` : '',
    `## Add a state: "${o.state.name}"\n${o.state.means.trim()}`,
    o.picture ? `## Reference\nThe picture attached shows what the creator means by "${o.state.name}": take its shape, parts and detail, drawn in the look's own palette, line and texture.` : '',
    `## How
- Add the state "${o.state.name}" to ${o.fn}(): drawn when o.state is "${o.state.name}". It is the same thing (${o.thing.name}) shown another way, in the look's palette, line and texture, at about the same size.
- Every state it has now, and its default, keeps its code exactly: no scene that does not ask for "${o.state.name}" may change.
- It animates itself as the look's things do, each option defaulting to whole and still:
${HELPER_MOTION.replace(/^/gm, '  ')}
  The change into "${o.state.name}" from another state (o.from = that state, o.k from 0 to 1) is one worth watching; any motion it has inside (inputs flowing in, knobs turning) runs on o.t.
- Any function or constant it needs of its own goes inside ${o.fn}().

${EDITS_FORMAT.replace(/the scene/g, `${o.fn}()`)}`,
  ].filter(Boolean).join('\n\n');
}

/** The prompt that writes a thing's helper from how the look depicts it, on the look's style. */
export function helperPrompt(o: { title: string; style: string; thing: LookThing; helper: string; others: string[]; again: boolean }): string {
  const states = Object.entries(o.thing.states);
  return [
    `# ${o.title}`,
    `## The look's style\nEvery scene of the video runs on it: its palette P, LOOK and drawing helpers.\n\`\`\`js\n${o.style}\n\`\`\``,
    o.others.length ? `## The look's other things, each drawn by its helper above\n${o.others.join(', ')}` : '',
    `## The thing: ${o.thing.name}\nHow this look depicts it: ${o.thing.depiction}${states.length ? `\nIts states, and how each shows:\n${states.map(([k, v]) => `- ${k}: ${v}`).join('\n')}` : ''}`,
    `## Write its helper${o.again ? ' anew (the one it had was not good enough: do not copy it)' : ''}
Reply with one \`\`\`js block, nothing else:
- First line: \`// Depicts: ${o.thing.name} as <how the look draws it, in one line>\`.
- Then \`function ${o.helper}(c, x, y, sc = 1, o = {})\`: it draws ${o.thing.name} as depicted, centred on x, y, at the size of the look's other things at sc = 1 (about 200–400 px across), in the look's palette, line and texture, with the style's helpers (sline, markerFill, letter and the rest).${states.length ? `\n- Its state is o.state, one of ${states.map(([k]) => JSON.stringify(k)).join(', ')} (the first by default), and each draws as described.` : ''}
- It animates itself, so every scene brings it in and changes it the same way; the scenes only say when. Each option's default draws it whole and still:
${HELPER_MOTION}${states.length > 1 ? `\n  Make each change between its states (${states.map(([k]) => k).join(' → ')}) one worth watching, in the look's hand.` : ''}
- Labels and the like are options in o with defaults, so \`${o.helper}(c, 800, 450)\` alone draws it finished.
- A real thing (a device, an engine, a document) is drawn as itself: its true silhouette and parts, simplified in the look's hand, never a primitive shape.
- Any function or constant of its own goes in the same block, its name starting with ${o.helper}. Change nothing else in the style.`,
  ].filter(Boolean).join('\n\n');
}
