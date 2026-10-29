// The component job (docs/motion-graph-plan.md, MG-07 and MG-13): one component type's drawing code written in the
// video's look, from the type's description and every node that places it. This file writes its brief and checks the
// code it gets back before it is drawn; tools/motion/component-agent.ts runs it and draws the specimen sheet.
import { styleCard } from '../storyboard/animatic.ts';
import type { ComponentDef, Value } from './types.ts';

/** A node that places the type: what the code has to draw, in every case it is used. */
export interface ComponentUse {
  id: string; scene: string; about: string; params: Record<string, Value>; box: [number, number, number, number];
  /** What its clips do to the type's channels: "in 0 → 1 (enter)", "writes 0 → 1, then 1 → 2". */
  driven: string[];
}
export interface ComponentPromptInput {
  type: string;
  def: ComponentDef;
  uses: ComponentUse[];
  look: { name: string; notes?: string; style: string };
  /** The base's code, for a type that extends another. */
  base?: { type: string; code: string };
}

/** Styles longer than this are sent as their card (recipe and helper signatures), not whole. */
const WHOLE_STYLE = 40_000;

export function componentPrompt({ type, def, uses, look, base }: ComponentPromptInput): string {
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
${uses.map(u => `- ${u.id} (scene ${u.scene}): ${u.about}\n  params: ${JSON.stringify(u.params)} · box [x, y, w, h] from its origin: ${JSON.stringify(u.box)}${u.driven.length ? `\n  its clips: ${u.driven.join('; ')}` : ''}`).join('\n') || '- (none yet)'}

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
The motion kit also gives every component: W, H, clamp(v, a, b), lerp(a, b, p), ein, eout, eio, expo, bout (eases on 0..1), hash(a, b), rr(c, x, y, w, h, r) (a rounded-rectangle path), dot(c, x, y, r, o), FM(size, weight) and FD(size, weight) (the look's mono and display fonts), pic(c, id, x, y, w, h, o) (one of the video's pictures).

Reply with the code in one \`\`\`js block and nothing else.`;
}

/** What is wrong with the code before it is drawn: no draw, or something the contract rules out. */
export function codeProblems(code: string): string[] {
  const out: string[] = [];
  if (!/\bfunction\s+draw\s*\(\s*c\s*,\s*p\s*,\s*ch\s*,\s*x\s*\)/.test(code)) out.push('It defines no `function draw(c, p, ch, x)`.');
  for (const [re, what] of [[/\bDate\b|\bperformance\s*\./, 'reads the clock (Date, performance): time comes only as x.t'], [/Math\.random/, 'uses Math.random: use hash(a, b)'], [/\b(window|document|globalThis|localStorage)\b/, 'touches the page (window, document…)'], [/\bfunction\s+(background|overlay)\s*\(/, 'redefines the look\'s background or overlay']] as const)
    if (re.test(code)) out.push(`It ${what}.`);
  return out;
}
