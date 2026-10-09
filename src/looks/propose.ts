// Proposing a look's showcase: one text call that reads the art direction (words and pictures), writes its parts
// as a spec, and plans ten applications of it, each a moment of an explainer from another subject, seen another
// way, so the look is tried on everything a video might show before any video uses it.
import { SPEC_SHAPE } from '../storyboard/look-spec.ts';
import { SHOWCASE_SIZE, type LookApplication } from './library.ts';
import { TOPICS } from './topics.ts';

/** The ways of seeing a showcase spreads over: no two applications share one while there are unused ones. */
export const PERSPECTIVES = [
  'isometric diorama', 'flat front-on 2D', 'top-down plan', '3D perspective at eye level', 'low-angle hero close-up',
  'wide establishing shot', 'cutaway or cross-section', 'macro detail', 'screen or interface', 'typography-led title card',
  'character moment', 'chart or data graphic',
];

/** Subjects a showcase spreads over, beyond the one the look was made for. */
export const DOMAINS = [
  'computer science', 'biology', 'physics', 'chemistry', 'economics', 'finance', 'history', 'geography and earth science',
  'mathematics', 'medicine', 'psychology', 'engineering', 'music and the arts', 'everyday life',
];

/** Optional machine-facing reasoning style: preserve the checks, remove conversational narration. */
export const compactReasoning = `

PRIVATE REASONING STYLE
Reason fully, but keep the private reasoning as terse working notes rather than prose for a reader. Do not address anyone, narrate the process, restate the request, or explain obvious checks. Record only constraints, decisions, comparisons that could change the decision, and concrete problems and corrections. Do not skip validation or reduce care. Then return the requested JSON.`;

/** Where the applications come from: any subject, or only the videos planned this quarter. */
const spread = (topics: boolean) => topics
  ? `- Every application is a moment from a different one of the studio's videos this quarter, listed below: computing, software, networks and AI only, never general maths, biology, physics, chemistry, finance or history. Spread over the list (hardware, memory and storage, networks and the web, data and databases, systems and scale, security, code and tools, AI) rather than taking several from one corner, and favour the ideas a moving 3D explainer shows best: machines with insides, data flowing between parts, structures that build up or change.
${TOPICS.map(t => `  - ${t}`).join('\n')}`
  : `- Every application comes from a different subject. Spread over: ${DOMAINS.join('; ')}. One or two may come from the subject the look was made for, if the words say.`;

export const proposeSystem = (topics = false) => `You are the art director of a studio that makes short educational explainer videos. Before an art direction is used on any video, you plan its showcase: ${SHOWCASE_SIZE} applications of it, each one moment of an explainer, that together show what the look does to anything a video might need to show.

An application is a 3 to 8 second moment with a clear subject and a little motion: what is on screen, how it is seen, what happens in it, and at most a few words on screen. It is drawn in the look as a short 2D animation first, and later built in 3D, so it is concrete and buildable: name the objects, the layout and the moves.

THE SPREAD
- Every application is seen a different way. Use these, one each, before repeating any: ${PERSPECTIVES.join('; ')}.
${spread(topics)}
- Mix what is shown: objects, diagrams, a process over time, data, type, a character, a place. Include at least one dense scene and one sparse one, one with type as the hero, and one that moves the camera.
- Each application tests something about the look: how it draws glass or metal, small type, a crowd of similar parts, a dark scene, a big empty space, a gradient of meaning in colour.

THE PARTS
Read the art direction (and its pictures, if attached) closely and write its parts as a spec: the family, the palette with hex colours sampled from the pictures, and the 3 to 5 signatures that make it this look, each a trait you could check in one still.

Reply with JSON only:
{
  ${SPEC_SHAPE.replace(/\n/g, '\n  ')},
  "applications": [
    {"title": "two to five words", "perspective": "one of the ways of seeing above", "domain": "${topics ? 'the video it comes from, its title as listed' : 'the subject'}", "brief": "what is on screen, how it is laid out and how it moves, in one or two sentences", "d": <seconds, 3 to 8>, "beats": [[<seconds>, "what happens then"], …3 or 4], "type": [[<seconds>, "AT MOST FOUR WORDS"]]}
  ]
}`;

export interface ProposeRequest {
  name: string;
  notes: string;
  /** How many reference pictures are attached. */
  pictures: number;
  /** What the director wants the applications to explore. */
  ask?: string;
  /** Applications kept from before: the rest are planned around them. */
  keep?: LookApplication[];
  /** Take every application from this quarter's videos (TOPICS). */
  topics?: boolean;
}

export function proposePrompt(r: ProposeRequest): string {
  const keep = r.keep ?? [], want = SHOWCASE_SIZE - keep.length;
  return [
    `# The look: ${r.name}`,
    r.notes.trim() ? `## The art direction\n${r.notes.trim()}` : '## The art direction\nNone written: the pictures are the look.',
    r.pictures ? `## Its pictures\n${r.pictures === 1 ? 'The picture attached is' : `The ${r.pictures} pictures attached are`} the look: take the palette, medium, line, texture, light and type from ${r.pictures === 1 ? 'it' : 'them'}.` : '',
    keep.length ? `## Applications kept\nThe director keeps these: plan the others around them, seen other ways and from other ${r.topics ? 'videos' : 'subjects'}.\n${keep.map(a => `- ${a.title} (${a.perspective}, ${a.domain}): ${a.brief}`).join('\n')}` : '',
    `## Asked for\n${want} application${want === 1 ? '' : 's'}${keep.length ? ' (not repeating the kept ones)' : ''}, and the spec.${r.ask?.trim() ? ` The director wants them to explore: ${r.ask.trim()}` : ''}`,
  ].filter(Boolean).join('\n\n');
}

/** Planning one more application of a look, from a subject the director picks, around the ones it has. */
export const addSystem = `You are the art director of a studio that makes short educational explainer videos. A look's showcase is a set of applications of its art direction, each one moment of an explainer, that together show what the look does to anything a video might need to show. The director wants one more.

An application is a 3 to 8 second moment with a clear subject and a little motion: what is on screen, how it is seen, what happens in it, and at most a few words on screen. It is drawn in the look as a short 2D animation first, and later built in 3D, so it is concrete and buildable: name the objects, the layout and the moves.

- It comes from the subject the director names, and shows an idea from it that a moving explainer shows well.
- It is seen the way the director names; if none is named, a way the showcase does not use yet, from: ${PERSPECTIVES.join('; ')}.
- It tests something about the look the others do not: a material, small type, a crowd of similar parts, a dark scene, a big empty space.

Choose one suitable concept and develop it. Check it once against the subject, art direction, unused perspective, and output format; revise only concrete problems found in that check.
Return exactly one application. In beats and type, each number is an absolute timestamp in seconds from the start, not a duration. Start beats at 0 and keep timestamps increasing and below d. Use 3 or 4 beats and at most 2 text cues; each text cue contains at most four words. These small timing choices do not require comparing multiple alternatives.

Reply with JSON only:
{"applications": [{"title": "two to five words", "perspective": "the way it is seen", "domain": "the subject", "brief": "what is on screen, how it is laid out and how it moves, in one or two sentences", "d": <seconds, 3 to 8>, "beats": [[<seconds>, "what happens then"], …3 or 4], "type": [[<seconds>, "AT MOST FOUR WORDS"]]}]}`;

export interface AddRequest {
  name: string;
  notes: string;
  pictures: number;
  /** The showcase as it is: the new one is planned around it. */
  have: LookApplication[];
  /** The subject it comes from: one of DOMAINS, one of the quarter's videos (TOPICS), or the director's own. */
  domain: string;
  perspective?: string;
  ask?: string;
}

export function addPrompt(r: AddRequest): string {
  const video = TOPICS.includes(r.domain);
  return [
    `# The look: ${r.name}`,
    r.notes.trim() ? `## The art direction\n${r.notes.trim()}` : '## The art direction\nNone written: the pictures are the look.',
    r.pictures ? `## Its pictures\n${r.pictures === 1 ? 'The picture attached is' : `The ${r.pictures} pictures attached are`} the look.` : '',
    r.have.length ? `## The showcase so far\n${r.have.map(a => `- ${a.title} (${a.perspective}, ${a.domain}): ${a.brief}`).join('\n')}` : '',
    `## Asked for\nOne application from ${video ? `the studio's video "${r.domain}": a moment of that video` : `the subject: ${r.domain}`}, seen ${r.perspective ? `as: ${r.perspective}` : 'a way the showcase does not use yet'}, not repeating any above.${r.ask?.trim() ? ` The director wants it to show: ${r.ask.trim()}` : ''}`,
  ].filter(Boolean).join('\n\n');
}

/** Mixing two or three of the library's looks into a new one: its art direction in words and its parts, no pictures. */
export const mixSystem = `You are the art director of a studio that makes short educational explainer videos. You make a new look for the studio's library by mixing two or three of its looks into one.

A look is an art direction: words, sometimes pictures, and its parts written as a spec. The mix has no pictures of its own, on purpose: a parent's pictures would pull it back toward that parent. Its words and spec are all it is, so where a parent's pictures are attached, put what they show into words.

- Decide what the mix takes from each parent: one's craft and rendering, another's palette and ground, a third's type or line. The result is one coherent look a single illustrator could draw, never two styles side by side in one frame.
- Where the director says what to take from each, follow it.
- Name it for what it is, in two or three words, not the parents' names joined.
- The notes say, by name, what comes from each parent, then describe the look as one art direction: medium, palette with hex colours, texture, light and shadow, line, composition and type.

Reply with JSON only:
{
  "name": "two or three words",
  "notes": "the art direction, 80 to 160 words",
  ${SPEC_SHAPE.replace(/\n/g, '\n  ')}
}`;

export interface MixParent { name: string; notes: string; spec?: unknown; pictures: number }

export function mixPrompt(parents: MixParent[], ask?: string): string {
  return [
    `# Mix ${parents.map(p => p.name).join(' × ')}`,
    ...parents.map((p, i) => [
      `## Parent ${i + 1}: ${p.name}`,
      p.notes.trim() ? `### Its art direction\n${p.notes.trim()}` : '### Its art direction\nNone written: its pictures and parts are the look.',
      p.spec ? `### Its parts\n${JSON.stringify(p.spec, null, 2)}` : '',
      p.pictures ? `### Its pictures\nThe ${p.pictures === 1 ? 'next picture attached is' : `next ${p.pictures} pictures attached are`} ${p.name}, in the order the parents are listed.` : '',
    ].filter(Boolean).join('\n\n')),
    `## Asked for\nThe mix's name, notes and spec.${ask?.trim() ? ` The director wants: ${ask.trim()}` : ''}`,
  ].join('\n\n');
}
