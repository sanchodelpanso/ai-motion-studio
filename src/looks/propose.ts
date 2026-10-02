// Proposing a look's showcase: one text call that reads the art direction (words and pictures), writes its parts
// as a spec, and plans ten applications of it, each a moment of an explainer from another subject, seen another
// way, so the look is tried on everything a video might show before any video uses it.
import { SPEC_SHAPE } from '../storyboard/look-spec.ts';
import { SHOWCASE_SIZE, type LookApplication } from './library.ts';

/** The ways of seeing a showcase spreads over: no two applications share one while there are unused ones. */
export const PERSPECTIVES = [
  'isometric diorama', 'flat front-on 2D', 'top-down plan', '3D perspective at eye level', 'low-angle hero close-up',
  'wide establishing shot', 'cutaway or cross-section', 'macro detail', 'screen or interface', 'typography-led title card',
  'character moment', 'chart or data graphic',
];

/** Subjects a showcase spreads over, beyond the one the look was made for. */
export const DOMAINS = [
  'computer science', 'biology', 'physics', 'chemistry', 'economics and finance', 'history', 'geography and earth science',
  'mathematics', 'medicine', 'engineering', 'music and the arts', 'everyday life',
];

export const PROPOSE_SYSTEM = `You are the art director of a studio that makes short educational explainer videos. Before an art direction is used on any video, you plan its showcase: ${SHOWCASE_SIZE} applications of it, each one moment of an explainer, that together show what the look does to anything a video might need to show.

An application is a 3 to 8 second moment with a clear subject and a little motion: what is on screen, how it is seen, what happens in it, and at most a few words on screen. It is drawn in the look as a short 2D animation first, and later built in 3D, so it is concrete and buildable: name the objects, the layout and the moves.

THE SPREAD
- Every application is seen a different way. Use these, one each, before repeating any: ${PERSPECTIVES.join('; ')}.
- Every application comes from a different subject. Spread over: ${DOMAINS.join('; ')}. One or two may come from the subject the look was made for, if the words say.
- Mix what is shown: objects, diagrams, a process over time, data, type, a character, a place. Include at least one dense scene and one sparse one, one with type as the hero, and one that moves the camera.
- Each application tests something about the look: how it draws glass or metal, small type, a crowd of similar parts, a dark scene, a big empty space, a gradient of meaning in colour.

THE PARTS
Read the art direction (and its pictures, if attached) closely and write its parts as a spec: the family, the palette with hex colours sampled from the pictures, and the 3 to 5 signatures that make it this look, each a trait you could check in one still.

Reply with JSON only:
{
  ${SPEC_SHAPE.replace(/\n/g, '\n  ')},
  "applications": [
    {"title": "two to five words", "perspective": "one of the ways of seeing above", "domain": "the subject", "brief": "what is on screen, how it is laid out and how it moves, in one or two sentences", "d": <seconds, 3 to 8>, "beats": [[<seconds>, "what happens then"], …3 or 4], "type": [[<seconds>, "AT MOST FOUR WORDS"]]}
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
}

export function proposePrompt(r: ProposeRequest): string {
  const keep = r.keep ?? [], want = SHOWCASE_SIZE - keep.length;
  return [
    `# The look: ${r.name}`,
    r.notes.trim() ? `## The art direction\n${r.notes.trim()}` : '## The art direction\nNone written: the pictures are the look.',
    r.pictures ? `## Its pictures\n${r.pictures === 1 ? 'The picture attached is' : `The ${r.pictures} pictures attached are`} the look: take the palette, medium, line, texture, light and type from ${r.pictures === 1 ? 'it' : 'them'}.` : '',
    keep.length ? `## Applications kept\nThe director keeps these: plan the others around them, seen other ways and from other subjects.\n${keep.map(a => `- ${a.title} (${a.perspective}, ${a.domain}): ${a.brief}`).join('\n')}` : '',
    `## Asked for\n${want} application${want === 1 ? '' : 's'}${keep.length ? ' (not repeating the kept ones)' : ''}, and the spec.${r.ask?.trim() ? ` The director wants them to explore: ${r.ask.trim()}` : ''}`,
  ].filter(Boolean).join('\n\n');
}
