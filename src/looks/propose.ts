// Proposing a look's showcase: one text call that reads the art direction (words and pictures), writes its parts
// as a spec, and plans ten applications of it, each a moment of an explainer from another subject, seen another
// way, so the look is tried on everything a video might show before any video uses it.
import { SPEC_SHAPE } from '../storyboard/look-spec.ts';
import { beatsOf, durationOf, pad2, timecode, type StoryboardDoc } from '../storyboard/types.ts';
import { BOARD_APPLICATIONS, DECK_APPLICATIONS, MAX_DECK_TEXT, SHOWCASE_SIZE, type LibraryLook, type LookApplication } from './library.ts';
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

/** What the library's showcases already show: each subject or video, with the titles of the moments taken from it. */
export type ShowcaseIndex = Record<string, string[]>;

const sameSubject = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The index of every look's applications, but for the version being planned (its own are replaced or listed as kept). */
export function showcaseIndex(looks: LibraryLook[], skip?: { look: string; version: string }): ShowcaseIndex {
  const index: ShowcaseIndex = {};
  for (const l of looks) for (const v of l.versions) {
    if (skip && l.id === skip.look && v.id === skip.version) continue;
    for (const a of v.applications) {
      const key = Object.keys(index).find(k => sameSubject(k, a.domain)) ?? a.domain.trim();
      // A palette variation carries its parent's applications: one title counts once.
      if (key && !(index[key] ??= []).some(t => sameSubject(t, a.title))) index[key].push(a.title);
    }
  }
  return index;
}

const shownIn = (index: ShowcaseIndex, subject: string) => Object.entries(index).find(([k]) => sameSubject(k, subject))?.[1] ?? [];

/**
 * What a new showcase is steered by: the subjects the library has shown least (twice as many as are wanted, so
 * there is a choice), and the moments already taken from them, which are not planned again.
 */
function unseen(index: ShowcaseIndex, topics: boolean, want: number, kept: LookApplication[], domain?: string): string {
  if (domain) {
    // One subject or video: nothing to choose between, only its moments already taken.
    const shown = shownIn(index, domain).filter(t => !kept.some(a => sameSubject(a.title, t)));
    return shown.length ? `## Already in the library\nOther looks already show these moments of ${TOPICS.includes(domain) ? 'this video' : 'this subject'}: ${shown.join('; ')}. Pick other ideas from it: a different object, mechanism or step each, never one of these under a new title.` : '';
  }
  const pool = (topics ? TOPICS : DOMAINS).filter(s => !kept.some(a => sameSubject(a.domain, s)));
  // Ties in a random order: two looks proposed one after the other do not get the same list.
  const fresh = pool.map(s => ({ s, n: shownIn(index, s).length, r: Math.random() })).sort((a, b) => a.n - b.n || a.r - b.r).slice(0, Math.max(want * 2, 6));
  if (!fresh.some(f => f.n) && !Object.keys(index).length) return '';
  const what = topics ? 'videos' : 'subjects';
  return [
    `## Already in the library
Other looks have showcases too, and together they should cover everything the studio makes, so this one shows what they have not. Take the applications from these ${what}, the ones the library has shown least, at most one from each:`,
    fresh.map(f => `- ${f.s}${f.n ? ` (already shown: ${shownIn(index, f.s).join('; ')})` : ' (never shown)'}`).join('\n'),
    `Where a ${topics ? 'video' : 'subject'} lists moments already shown, pick another idea from it: a different object, mechanism or step, never the same moment under a new title.`,
  ].join('\n');
}

/** Optional machine-facing reasoning style: preserve the checks, remove conversational narration. */
export const compactReasoning = `

PRIVATE REASONING STYLE
Reason fully, but keep the private reasoning as terse working notes rather than prose for a reader. Do not address anyone, narrate the process, restate the request, or explain obvious checks. Record only constraints, decisions, comparisons that could change the decision, and concrete problems and corrections. Do not skip validation or reduce care. Then return the requested JSON.`;

/** Where the applications come from: any subject, only the videos planned this quarter, the one the director picked, a presentation, or a storyboard. */
const spread = (topics: boolean, domain: string, deck: boolean, board: boolean) => deck
  ? `- Every application is a moment of the presentation below, taken from its content: a different idea from a different slide or part of its argument each (a thing, a mechanism, a process over time, a comparison, a number), spread over the whole deck rather than its opening slides. What a slide lists, an application shows happening. Words on screen are in the deck's own language; everything else you write is in English.`
  : board
  ? `- Every application is a moment of the video planned in the storyboard below, taken from its scenes: a different scene each, spread over the whole video from its opening to its close, keeping what the scene must keep true (counts, order, values, the words that must read). Words on screen are in the video's own language; everything else you write is in English.`
  : domain
  ? TOPICS.includes(domain)
    ? `- Every application is a different moment of one of the studio's videos, "${domain}": another object, mechanism or step of it each, spread over the whole video from its opening idea to its last, never two takes on one moment.`
    : `- Every application comes from the one subject the director picked, ${domain}: another idea from it each (a different object, mechanism, process or scale), spread over the whole subject rather than taking several from one corner of it.`
  : topics
  ? `- Every application is a moment from a different one of the studio's videos this quarter, listed below: computing, software, networks and AI only, never general maths, biology, physics, chemistry, finance or history. Spread over the list (hardware, memory and storage, networks and the web, data and databases, systems and scale, security, code and tools, AI) rather than taking several from one corner, and favour the ideas a moving 3D explainer shows best: machines with insides, data flowing between parts, structures that build up or change.
${TOPICS.map(t => `  - ${t}`).join('\n')}`
  : `- Every application comes from a different subject. Spread over: ${DOMAINS.join('; ')}. One or two may come from the subject the look was made for, if the words say.`;

export const proposeSystem = (topics = false, domain = '', deck = false, board = false) => `You are the art director of a studio that makes short educational explainer videos. Before an art direction is used on any video, you plan its showcase: ${SHOWCASE_SIZE} applications of it, each one moment of an explainer, that together show what the look does to anything a video might need to show.

An application is a 3 to 8 second moment with a clear subject and a little motion: what is on screen, how it is seen, what happens in it, and at most a few words on screen. It is drawn in the look as a short 2D animation first, and later built in 3D, so it is concrete and buildable: name the objects, the layout and the moves.

THE SPREAD
- Every application is seen a different way. Use these, one each, before repeating any: ${PERSPECTIVES.join('; ')}.
${spread(topics, domain, deck, board)}
- Mix what is shown: objects, diagrams, a process over time, data, type, a character, a place. Include at least one dense scene and one sparse one, one with type as the hero, and one that moves the camera.
- Each application tests something about the look: how it draws glass or metal, small type, a crowd of similar parts, a dark scene, a big empty space, a gradient of meaning in colour.

THE PARTS
Read the art direction (and its pictures, if attached) closely and write its parts as a spec: the family, the palette with hex colours sampled from the pictures, and the 3 to 5 signatures that make it this look, each a trait you could check in one still.

Reply with JSON only:
{
  ${SPEC_SHAPE.replace(/\n/g, '\n  ')},${deck ? `\n  "topic": "what the presentation is about, in two to five words",` : ''}
  "applications": [
    {"title": "two to five words", "perspective": "one of the ways of seeing above", "domain": "${deck ? 'the topic above' : board ? 'the video\'s title' : domain ? 'the one the director picked, as named' : topics ? 'the video it comes from, its title as listed' : 'the subject'}", "brief": "what is on screen, how it is laid out and how it moves, in one or two sentences", "d": <seconds, 3 to 8>, "beats": [[<seconds>, "what happens then"], …3 or 4], "type": [[<seconds>, "AT MOST FOUR WORDS"]]}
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
  /** Take every application from this one subject or video, rather than spreading over many. */
  domain?: string;
  /** What the rest of the library already shows: the new ones come from what it has shown least. */
  index?: ShowcaseIndex;
  /**
   * Take every application from this presentation: its words, its topic if known, how many of its slides' pictures
   * are attached after the look's, and whether the look's own pictures are slides of it too (a look read from it).
   */
  deck?: { filename: string; text: string; topic?: string; pictures: number; shared?: boolean };
  /** Take every application from this storyboard's scenes. */
  board?: StoryboardDoc;
}

/** How many applications a proposal plans: the showcase filled up, or from a presentation or a storyboard, a few more. */
export const proposeCount = (kept: number, from?: 'deck' | 'board') =>
  Math.max(0, from ? Math.min(from === 'deck' ? DECK_APPLICATIONS : BOARD_APPLICATIONS, SHOWCASE_SIZE - kept) : SHOWCASE_SIZE - kept);

/** A presentation's content for a model: its words, as much as one call reads, and its pictures as content, not look. */
function deckContent(d: NonNullable<ProposeRequest['deck']>, after: number): string {
  const text = d.text.trim().slice(0, MAX_DECK_TEXT);
  return [
    `## The presentation${d.filename ? ` "${d.filename}"` : ''}`,
    text ? `Its words, slide by slide. Where a slide's content is in its picture, read it there.\n\n${text}` : 'No words could be read from its slides: its content is in its pictures.',
    d.shared ? `The look's own pictures are pictures from this presentation too: read them for what it says and shows as well.` : '',
    d.pictures ? `${after ? `The last ${d.pictures === 1 ? 'picture' : `${d.pictures} pictures`} attached ${d.pictures === 1 ? 'is a picture' : 'are pictures'}` : `The ${d.pictures === 1 ? 'picture' : `${d.pictures} pictures`} attached ${d.pictures === 1 ? 'is a picture' : 'are pictures'}`} from its slides, in slide order: read them for what the deck says and shows, never for the look.` : '',
  ].filter(Boolean).join('\n\n');
}

export function proposePrompt(r: ProposeRequest): string {
  const keep = r.keep ?? [], want = proposeCount(keep.length, r.deck ? 'deck' : r.board ? 'board' : undefined), domain = r.deck || r.board ? undefined : r.domain?.trim();
  const look = r.deck?.pictures && r.pictures ? `The first ${r.pictures === 1 ? 'picture' : `${r.pictures} pictures`} attached ${r.pictures === 1 ? 'is' : 'are'}` : r.pictures === 1 ? 'The picture attached is' : `The ${r.pictures} pictures attached are`;
  return [
    `# The look: ${r.name}`,
    r.notes.trim() ? `## The art direction\n${r.notes.trim()}` : '## The art direction\nNone written: the pictures are the look.',
    r.pictures ? `## Its pictures\n${look} the look: take the palette, medium, line, texture, light and type from ${r.pictures === 1 ? 'it' : 'them'}.` : '',
    r.deck ? deckContent(r.deck, r.pictures) : '',
    r.board ? `# The storyboard\n\n${boardPlan(r.board)}` : '',
    keep.length ? `## Applications kept\nThe director keeps these: plan the others around them, seen other ways and ${r.board ? 'from other scenes' : domain || r.deck ? 'showing other ideas' : `from other ${r.topics ? 'videos' : 'subjects'}`}.\n${keep.map(a => `- ${a.title} (${a.perspective}, ${a.domain}): ${a.brief}`).join('\n')}` : '',
    r.index && !r.deck && !r.board ? unseen(r.index, !!r.topics, want, keep, domain) : '',
    `## Asked for\n${want} application${want === 1 ? '' : 's'}${keep.length ? ' (not repeating the kept ones)' : ''}, and the spec.${r.deck ? ` Every one is a moment of the presentation's content.${r.deck.topic ? ` Its topic is "${r.deck.topic}": give it as the topic.` : ''}` : ''}${r.board ? ' Every one is a moment of one of the video\'s scenes.' : ''}${domain ? ` Every one comes from ${TOPICS.includes(domain) ? `the studio's video "${domain}"` : `the subject: ${domain}`}.` : ''}${r.ask?.trim() ? ` The director wants them to explore: ${r.ask.trim()}` : ''}`,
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
  /** What the rest of the library already shows of this subject. */
  index?: ShowcaseIndex;
}

export function addPrompt(r: AddRequest): string {
  const video = TOPICS.includes(r.domain);
  const shown = r.index ? shownIn(r.index, r.domain).filter(t => !r.have.some(a => sameSubject(a.title, t))) : [];
  return [
    `# The look: ${r.name}`,
    r.notes.trim() ? `## The art direction\n${r.notes.trim()}` : '## The art direction\nNone written: the pictures are the look.',
    r.pictures ? `## Its pictures\n${r.pictures === 1 ? 'The picture attached is' : `The ${r.pictures} pictures attached are`} the look.` : '',
    r.have.length ? `## The showcase so far\n${r.have.map(a => `- ${a.title} (${a.perspective}, ${a.domain}): ${a.brief}`).join('\n')}` : '',
    shown.length ? `## Already in the library\nOther looks already show these moments of ${video ? 'this video' : 'this subject'}: ${shown.join('; ')}. Pick another idea from it: a different object, mechanism or step, never one of these under a new title.` : '',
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

/** Reading a presentation's look: a new look whose pictures are the deck's own, its art direction, parts and first applications written from the deck. */
export const deckSystem = `You are the art director of a studio that makes short educational explainer videos. You make a new look for the studio's library from a presentation: a video made from a deck should look as if the people who designed the deck made it too, so its audience recognises it at once.

A look is an art direction: words, pictures, its parts written as a spec, and a showcase of applications that show it at work. This look's pictures are the deck's own, attached here; the rest is yours to write.

THE LOOK
Read what the pictures share, not what any one of them shows:
- the ground: the background colour or gradient, and what sits behind the content (panels, cards, bands, shapes)
- the palette: every colour the deck keeps returning to, sampled as hex, and what each is used for (titles, accents, kinds of things)
- how things are drawn: flat vector, soft-shaded illustration, 3D render, photograph, line drawing; outlines or none; shadows, gradients, glows
- the furniture: cards and their corners, icons and their badges, arrows and connectors, dividers, how numbers and callouts are set
- the type: the faces (or the nearest common ones), weights, case, the size of titles against body text, the colours type takes
- the composition: how things are aligned and grouped, and how much air there is

A slide is read standing still and holds a whole argument; a video frame shows one idea and moves. So carry the deck's design language into frames of one idea each, never its density: its small print, footnotes, citations, logos and page furniture stay behind, and what a slide says in paragraphs the video says in a few words.

- Name it for the look, in two or three words, not for the deck's subject or its file.
- The notes describe it as one art direction a single illustrator could draw every scene of a video in: medium, ground, palette with hex colours, how objects and people are drawn, light and shadow, line, cards and connectors, composition, type, and how it moves (the deck stands still: give it motion that suits it).
- The signatures are what anyone would name first about these slides; the avoid list is what would make a frame look like another deck's.

THE SHOWCASE
A look is first seen on its showcase. Plan ${DECK_APPLICATIONS} applications of it from the deck's own content, so it is shown on the very subject it was made for. An application is a 3 to 8 second moment of an explainer with a clear subject and a little motion: what is on screen, how it is seen, what happens in it, and at most a few words on screen. It is drawn in the look as a short 2D animation first, and later built in 3D, so it is concrete and buildable: name the objects, the layout and the moves.
- Each takes a different idea from the deck, from a different slide or part of its argument: a thing, a mechanism, a process over time, a comparison, a number. Spread over the whole deck, not its opening slides. What a slide lists, an application shows happening.
- Each is seen a different way, from: ${PERSPECTIVES.join('; ')}.
- Between them they try the look out: one dense scene and one sparse one, one with type as the hero, one with its subject drawn large.
- Words on screen are in the deck's own language; everything else you write is in English.
- Say what the deck is about, in two to five words, as its topic.

Reply with JSON only:
{
  "name": "two or three words",
  "topic": "the deck's subject, in two to five words",
  "notes": "the art direction, 100 to 180 words",
  ${SPEC_SHAPE.replace(/\n/g, '\n  ')},
  "applications": [
    {"title": "two to five words", "perspective": "one of the ways of seeing above", "brief": "what is on screen, how it is laid out and how it moves, in one or two sentences", "d": <seconds, 3 to 8>, "beats": [[<seconds>, "what happens then"], …3 or 4], "type": [[<seconds>, "AT MOST FOUR WORDS"]]}
  ]
}`;

export function deckPrompt(r: { filename: string; pictures: number; text?: string }): string {
  const text = r.text?.trim() ?? '';
  return [
    `# The look of the presentation${r.filename ? ` "${r.filename}"` : ''}`,
    `## Its pictures\n${r.pictures === 1 ? 'The picture attached is one of its slides\' pictures' : `The ${r.pictures} pictures attached are pictures from its slides, in slide order`}: a whole slide where the deck was made of pictures, an illustration or a diagram where it was not. They become the look's own pictures, which everyone who draws in it is shown.`,
    text ? `## Its content\nThe deck's words, slide by slide. Where a slide's content is in its picture, read it there.\n\n${text.length > MAX_DECK_TEXT ? `${text.slice(0, MAX_DECK_TEXT)}\n…` : text}` : '## Its content\nNo words could be read from its slides: its content is in its pictures.',
    `## Asked for\nThe look's name, the deck's topic, the notes, the spec, and ${DECK_APPLICATIONS} applications taken from the deck's content.`,
  ].join('\n\n');
}

/** Scenes of a storyboard its plan is read with: a longer video is read at this many, spread over it. */
const PLAN_SCENES = 40;

const clip = (text: string | undefined, max: number) => {
  const t = (text ?? '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

/** A storyboard's plan as an art director reads it: what it explains and to whom, the things it talks about, its scenes, and what its colours mean. */
export function boardPlan(doc: StoryboardDoc): string {
  const b = doc.brief, n = doc.scenes.length;
  const picked = n <= PLAN_SCENES ? doc.scenes.map((_, i) => i) : Array.from({ length: PLAN_SCENES }, (_, k) => Math.round(k * (n - 1) / (PLAN_SCENES - 1)));
  const scene = (i: number) => {
    const s = doc.scenes[i], beats = beatsOf(s).slice(0, 3).map(([, w]) => clip(w, 100));
    return [
      `- ${pad2(i + 1)} ${clip(s.title, 60)}${s.hero ? ' (hero shot)' : ''}, ${Math.round(durationOf(s))} s`,
      s.purpose && clip(s.purpose, 160),
      beats.length ? `happens: ${beats.join('; ')}` : s.visuals[0] && `shows: ${clip(s.visuals[0], 200)}`,
      s.onScreen.length > 0 && `on screen: ${s.onScreen.slice(0, 3).map(w => `"${clip(w, 40)}"`).join(', ')}`,
      s.keep?.length && `keeps: ${s.keep.slice(0, 2).map(k => clip(k, 120)).join('; ')}`,
    ].filter(Boolean).join(' · ');
  };
  return [
    `## The video: ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    doc.lede ? clip(doc.lede, 600) : '',
    b ? [
      `It explains: ${clip(b.topic, 400)}`,
      `For: ${clip(b.audience.name, 120)}${b.audience.notes ? ` (${clip(b.audience.notes, 300)})` : ''}`,
      b.objective ? `Afterwards the viewer can: ${clip(b.objective, 300)}` : '',
      b.language ? `Its language: ${b.language}` : '',
    ].filter(Boolean).join('\n') : '',
    `${timecode(doc.duration)} long, ${n} scenes${doc.chapters.length ? ` in ${doc.chapters.length} chapters: ${doc.chapters.map(c => clip(c.title, 60)).join(' · ')}` : ''}.`,
    doc.entities?.length ? `## What it talks about\n${doc.entities.slice(0, 24).map(e => `- ${clip(e.name, 60)}: ${clip(e.means, 160)}${e.states?.length ? ` (${e.states.slice(0, 5).join(' → ')})` : ''}`).join('\n')}` : '',
    `## Its scenes${picked.length < n ? ` (${picked.length} of the ${n}, spread over the whole video)` : ''}\n${picked.map(scene).join('\n')}`,
    doc.legend.length ? `## Colour language (colour means something; keep every meaning)\n${doc.legend.map(l => `- ${l.color} ${clip(l.label, 120)}`).join('\n')}` : '',
    doc.production?.continuity?.length ? `## Continuity rules\n${doc.production.continuity.slice(0, 12).map(c => `- ${clip(c, 200)}`).join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
}

/** Making a look for a storyboard from its plan: its art direction, parts and first applications written for that video, as the creator asks. */
export const boardSystem = `You are the art director of a studio that makes short educational explainer videos. You make a new look for the studio's library for one video, from its storyboard: what it explains and to whom, the things it talks about, its scenes, and what its colours mean. The look is made for this video first: it suits its subject, its tone and its audience, and every one of its scenes can be drawn in it clearly.

A look is an art direction: words, sometimes pictures, its parts written as a spec, and a showcase of applications that show it at work. This one has no pictures yet: its words and spec are all that anyone who draws in it reads, so they say everything.

THE LOOK
- The creator's preferences come first. Where they name colours, the palette is built on them, as hex; where they name a medium, a style, a mood or another look, that is this look. Fill in what they leave open and never contradict them. With none given, the choice is yours: pick what serves this video and its audience best, not the safest default.
- It suits what the scenes show: machines with insides, data moving between parts, numbers and comparisons, people, places, processes over time. Small labels and numbers stay readable in it.
- Keep every meaning of the colour language. Where the palette replaces the plan's colours, give each meaning its own colour from the new palette and say which in the notes; if the look has fewer colours than meanings, say how each meaning is shown (a fill, an outline, a pattern, a density).
- Name it for the look, in two or three words, not for the video's subject.
- The notes describe it as one art direction a single illustrator could draw every scene of the video in: medium, ground, palette with hex colours and what each is for, how objects and people are drawn, light and shadow, texture, line, composition, type, and how it moves.
- The signatures are what anyone would name first about a frame of it; the avoid list is what would make a frame look like another look.

THE SHOWCASE
A look is first seen on its showcase. Plan ${BOARD_APPLICATIONS} applications of it from this video's own scenes, so it is shown on the very video it was made for. An application is a 3 to 8 second moment of an explainer with a clear subject and a little motion: what is on screen, how it is seen, what happens in it, and at most a few words on screen. It is drawn in the look as a short 2D animation first, and later built in 3D, so it is concrete and buildable: name the objects, the layout and the moves.
- Each takes a different scene, spread over the whole video from its opening to its close; favour the hero shots and the scenes that test the look most.
- Each keeps what its scene must keep true: counts, order, values, the words that must read.
- Each is seen a different way, from: ${PERSPECTIVES.join('; ')}.
- Between them they try the look out: one dense scene and one sparse one, one with type as the hero, one with its subject drawn large.
- Words on screen are in the video's own language; everything else you write is in English.

Reply with JSON only:
{
  "name": "two or three words",
  "notes": "the art direction, 100 to 180 words",
  ${SPEC_SHAPE.replace(/\n/g, '\n  ')},
  "applications": [
    {"title": "two to five words", "perspective": "one of the ways of seeing above", "brief": "what is on screen, how it is laid out and how it moves, in one or two sentences", "d": <seconds, 3 to 8>, "beats": [[<seconds>, "what happens then"], …3 or 4], "type": [[<seconds>, "AT MOST FOUR WORDS"]]}
  ]
}`;

export function boardPrompt(r: { doc: StoryboardDoc; prefs?: string; pictures?: number }): string {
  const prefs = r.prefs?.trim();
  return [
    `# A look for the video "${r.doc.title}"`,
    boardPlan(r.doc),
    r.pictures ? `## The look's pictures\n${r.pictures === 1 ? 'The picture' : `The ${r.pictures} pictures`} with this message ${r.pictures === 1 ? 'is' : 'are'} the look, as the creator wants it: frames drawn for this video. Copy ${r.pictures === 1 ? 'it' : 'them'} exactly, not a look like ${r.pictures === 1 ? 'it' : 'them'}: the ground, every colour (as hex, read from the pictures), the line and its weight, the corners, the shadows, the type and its sizes, the textures (or their absence), how things are composed and spaced. The notes and the spec describe what the pictures show, precisely enough to draw it again from the words alone; where the creator's words and the pictures differ, the pictures win.` : '',
    prefs ? `## The creator's preferences\nWhat the creator wants of its colours and style, in their words:\n${prefs}` : '## The creator\'s preferences\nNone given: the colours and the style are yours to choose for this video.',
    `## Asked for\nThe look's name, the notes, the spec, and ${BOARD_APPLICATIONS} applications taken from the video's scenes.`,
  ].filter(Boolean).join('\n\n');
}
