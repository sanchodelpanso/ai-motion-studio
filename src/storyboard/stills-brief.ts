// A still's brief: what one beat of a scene shows, written by a language model from the plan as a concrete picture
// (the things, how many, where, the exact words on them, what stays from the beat before), since an image model
// draws what it is told and fills everything the plan leaves to a reader's understanding with something generic.
// The look's style is added to it when the frame is drawn; the brief is what the creator reads and rewrites.
import { stillMoments } from './image-models.ts';
import { beatsOf, type StoryboardDoc, type StoryScene } from './types.ts';

export const BRIEF_SYSTEM = `You are the art director of an explainer video, writing what each storyboard still shows, for a text-to-image model.

The model draws only what is written. It cannot know what the narration means, so every frame must be described as a concrete picture:
- The things in it, by what they look like: "five rounded cards in a row", not "the tokens". Give counts.
- Where they are: left, right, top, bottom, centre, in a row, stacked, connected by an arrow from X to Y.
- The exact words that must read, in double quotes, at most five short labels per frame, each at most three words. Everything else carries no text.
- What is still on screen from the scene's earlier beats, in the same places, so the beats read as one scene changing.
- Each brief stands alone: the image model sees one brief at a time and never the others, so never write "the same" or "as before". Restate the whole setting in every brief (the sheet or ground, its borders and sides, what each side is called) before what changes.
- One focus per frame: say what stands out and how (larger, the accent colour, an arrow to it).
- A visual idea for the abstract: a metaphor or diagram a viewer gets at a glance. Keep the plan's own metaphor when it has one.

The plan's things (listed under "The video's things") are this video's own diagrams and metaphors, not the everyday objects their names suggest: a "map" of ideas is not a geographic map, a "territory" is not a country. Draw each thing as its depiction describes, in the state the beat needs, unless the director's exploration asks for something else; a thing with no depiction is drawn from what it means.

Write no style words (no medium, no "illustration", no "marker sketch"): the look is added to every frame separately. A colour may be named only for what it means ("the rented side in blue").
Each brief is 50 to 110 words of plain sentences.

Reply with JSON only: {"frames": ["brief for beat 1", "brief for beat 2", …]}, one per beat asked for, in order.`;

const said = (s: StoryScene) => s.narration.map(n => 'say' in n ? n.say : '').filter(Boolean).join(' ');

/** What the model is given for one scene: the video, the scene's plan, the beats to brief, and any direction. */
export function briefPrompt(doc: StoryboardDoc, scene: StoryScene, direction: string) {
  const i = doc.scenes.indexOf(scene), before = doc.scenes[i - 1], moments = stillMoments(scene);
  // The things it shows: the ones its beats point at, and the ones its words name; with how the video's look draws them.
  const text = JSON.stringify([scene.title, scene.narration, scene.visuals, scene.beats, scene.keep, scene.onScreen]).toLowerCase();
  const named = (e: { id: string; name: string }) => [e.id, e.name.replace(/^the\s+/i, '')].some(n => new RegExp(`\\b${n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/-/g, '[- ]')}\\b`).test(text));
  const pointed = new Set(beatsOf(scene).map(([, , a]) => a?.attend).filter(Boolean));
  const vocabulary = doc.looks2d?.find(l => l.id === doc.look2d)?.direction?.vocabulary ?? [];
  const entities = (doc.entities ?? []).filter(e => pointed.has(e.id) || named(e)).map(e => {
    const v = vocabulary.find(x => x.entity === e.id);
    return `- ${e.name}: ${e.means}.${v ? ` Depicted as: ${v.depiction}${v.states ? ` States: ${Object.entries(v.states).map(([k, d]) => `${k}: ${d}`).join(' | ')}` : ''}` : ''}`;
  });
  return [
    `Video: "${doc.title}".${doc.lede ? ` ${doc.lede}` : ''}`,
    before ? `The scene before: "${before.title}": ${said(before).slice(0, 300)}` : 'This is the opening scene.',
    `This scene: "${scene.title}".${scene.purpose ? ` Its job: ${scene.purpose}.` : ''}`,
    `Narration: ${said(scene)}`,
    scene.visuals.length ? `Visual plan: ${scene.visuals.join(' | ')}` : '',
    scene.keep?.length ? `It must keep true: ${scene.keep.join('; ')}.` : '',
    scene.onScreen.length ? `On screen: ${scene.onScreen.join('; ')}.` : '',
    scene.type?.length ? `Type cues: ${scene.type.map(([t, text]) => `${t.toFixed(1)}s "${text}"`).join('; ')}.` : '',
    entities.length ? `The video's things in this scene:\n${entities.join('\n')}` : '',
    direction.trim() ? `The director asks for this exploration: ${direction.trim()}` : '',
    '',
    `Write ${moments.length} brief${moments.length === 1 ? '' : 's'}, one per beat:`,
    ...moments.map((m, k) => `${k + 1}. at ${m.t.toFixed(1)}s: ${m.what}`),
  ].filter(s => s !== '').join('\n');
}

/** The briefs in a reply, or why they cannot be used. */
export function readBriefs(raw: unknown, count: number): string[] {
  const frames = (raw as { frames?: unknown })?.frames;
  if (!Array.isArray(frames) || frames.length !== count || !frames.every(f => typeof f === 'string' && f.trim().length > 10)) {
    throw new Error(`The briefs came back as ${Array.isArray(frames) ? `${frames.length} of ${count}` : 'something other than a list'}.`);
  }
  return frames.map(f => (f as string).trim());
}
