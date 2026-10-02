// Writing art directions for a storyboard: a model reads the video (its subject, scenes, colour language, the
// art direction so far and the look references, and any pictures the director gives for this writing) and writes
// a few distinct looks, each as the Art direction field would hold it. One text-only call; the director tests
// them as stills and applies the one they like.
import { SPEC_SHAPE, normalizeSpec } from './look-spec.ts';
import { pad2, timecode, type LookVariant, type StoryboardDoc } from './types.ts';

export const VARIANT_COUNTS = [2, 3, 4, 5] as const;
export const MAX_ASK_CHARS = 1000;
/** Pictures the director can give one writing of art directions. */
export const MAX_VARIANT_REFS = 6;
const MAX_NOTES_CHARS = 2000;

export const LOOK_VARIANTS_SYSTEM = `You are the art director of short educational explainer videos built in Blender: modeled 3D forms, a camera and light, rendered in a look of their own. That look may be realistic (physical materials and light, like a product launch film), or stylised through a shader: toon (flat bands and ink outlines), print (a few inks on paper, shading as grain or halftone, like a risograph or screen print) or flat (vector fills, no shading). The 3D is the means; the look decides the finish.

You write art directions. An art direction is what every shot of the video is built to: a few dense, concrete lines that a 3D artist can build from without asking anything. Each one covers:
- the medium: what the picture is (a lit 3D render, a two-ink print, a cel-shaded frame, a flat illustration)
- the world: the set, the floor and background, the atmosphere
- materials or surfaces: what the objects are made of and how they take light, or how they are inked and filled
- light and shading: the key, fill and rim, or how light shows in this medium (grain density, bands, none)
- colour: the background and every ink or key colour as hex, how many there are at most, and how the storyboard's colour language is carried in them
- texture and line: grain, halftone, paper tooth, outlines, wires and leader lines
- camera: projection (perspective with a lens in mm, orthographic or isometric), height, depth of field
- motion: weight, easing, overshoot, stagger
- type: the face and how it sits in the picture
- what to avoid

Beside the words, give the art direction's parts as a spec: the family, the palette, and the 3 to 5 signatures that make it this look, each a trait you could check in one still ("shading is ink grain whose density follows the light, never a gradient"). A still is checked against the signatures, so they must be specific, visible and true of the look.

RULES
- Write the number of art directions asked for. When there are several, each is a genuinely different look (another medium or family, other materials, world, light and mood), not the same look in other words.
- Every art direction serves the subject and its audience, keeps every meaning of the colour language (if the look has fewer colours than the language has meanings, say how each meaning is shown: an ink, a fill pattern, an outline, a density), and can be built in Blender with EEVEE or Cycles.
- Be concrete: name materials or inks, light setups, lens lengths, hex colours and type faces. No adjectives without a buildable meaning.
- 80 to 160 words of art direction each, as plain lines (no markdown headings).
- Give each a short evocative name of two to four words.
- Reply with JSON only: {"variants": [{"name": "…", "notes": "…", ${SPEC_SHAPE.replace(/\n/g, '\n  ')}}]}`;

/** Reading the look references themselves: one art direction that reproduces them, rather than looks to try. */
const READ_TASK = `## Asked for
Read the look references: one art direction that reproduces their look as exactly as this subject allows. Look at them closely before writing: the medium and how it was made, the background colour, every ink or key colour (sample them as hex), the texture at full size, how shading and shadows are drawn, the line work, the camera projection and angle, how dense the composition is, the type. Say what is there, not what a 3D render would usually do: if the picture is a print, the art direction is a print. Its signatures are what anyone would name first about these pictures; its avoid list is what would make a still look like a different picture. Name it for the look in two to four words.`;

export interface VariantsRequest {
  doc: StoryboardDoc;
  count: number;
  /** What to explore, in the director's words. */
  ask?: string;
  /** How many look reference pictures are attached to the message, first. */
  pictures: number;
  /** How many pictures the director gave for this writing are attached after them. */
  given?: number;
  /** Read the look from the pictures: one art direction that reproduces them, `count` ignored. */
  read?: boolean;
}

/** The storyboard as an art director needs it: the subject, the shape of the video, the meanings of colour. */
export function variantsPrompt(r: VariantsRequest): string {
  const { doc } = r, current = doc.look?.notes.trim(), earlier = (doc.lookVariants ?? []).slice(0, 12);
  return [
    `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    doc.lede ?? '',
    `${timecode(doc.duration)} long, ${doc.scenes.length} scenes${doc.chapters.length ? ` in ${doc.chapters.length} chapters: ${doc.chapters.map(c => c.title).join(' · ')}` : ''}.`,
    `## The scenes\n${doc.scenes.map((s, i) => `- ${pad2(i + 1)} ${s.title}${s.hero ? ' (hero shot)' : ''}: ${s.visuals[0] ?? s.composition}`).join('\n')}`,
    doc.legend.length ? `## Colour language (colour means something; keep every meaning)\n${doc.legend.map(l => `- ${l.color} ${l.label}`).join('\n')}` : '',
    doc.production?.continuity?.length ? `## Continuity rules\n${doc.production.continuity.map(c => `- ${c}`).join('\n')}` : '',
    current ? `## The art direction so far\n${current}\n${r.read ? 'Replace it where the pictures say otherwise.' : 'Write alternatives to it; one of them may refine it, the others should differ.'}` : '## The art direction so far\nNone written yet.',
    earlier.length ? `## Looks already proposed (do not repeat them)\n${earlier.map(v => `- ${v.name}`).join('\n')}` : '',
    r.pictures ? `## Look references\n${r.pictures === 1 ? 'The first picture attached is' : `The first ${r.pictures} pictures attached are`} the video's look references. ${r.read ? 'They are the look.' : r.given ? 'Keep what they say about the video where the pictures below do not say otherwise.' : 'At least one art direction follows them closely; the others may push away from them.'}` : '',
    r.given ? `## Pictures for these art directions\n${r.pictures ? `The ${r.given === 1 ? 'last picture' : `last ${r.given} pictures`} attached ${r.given === 1 ? 'is' : 'are'}` : `The ${r.given === 1 ? 'picture' : `${r.given} pictures`} attached ${r.given === 1 ? 'is' : 'are'}`} what the director wants these art directions drawn from. Every art direction takes something concrete from them (materials, world, light, palette, lens, type or mood), each a different reading of them, carried into this video's subject and colour language.` : '',
    r.read ? `${READ_TASK}${r.ask?.trim() ? `\nThe director adds: ${r.ask.trim()}` : ''}` : `## Asked for\n${r.count} art directions.${r.ask?.trim() ? ` The director wants them to explore: ${r.ask.trim()}` : ''}`,
  ].filter(Boolean).join('\n\n');
}

/** The variants in a reply, cleaned up, or what was wrong with it. */
export function normalizeVariants(raw: unknown): { variants: Pick<LookVariant, 'name' | 'notes' | 'spec'>[]; errors: string[] } {
  const list = (raw as { variants?: unknown })?.variants ?? raw;
  if (!Array.isArray(list)) return { variants: [], errors: ['Reply with {"variants": [{"name": "…", "notes": "…", "spec": {…}}]}.'] };
  const errors: string[] = [];
  const variants = list.flatMap((v, i) => {
    const name = typeof v?.name === 'string' ? v.name.trim().replace(/^["“]|["”]$/g, '').slice(0, 60) : '';
    const notes = typeof v?.notes === 'string' ? v.notes.trim() : '';
    if (!name || notes.length < 40) { errors.push(`variants[${i}] needs a name and an art direction of at least a few lines.`); return []; }
    const spec = normalizeSpec(v?.spec);
    return [{ name, notes: notes.slice(0, MAX_NOTES_CHARS), ...(spec && { spec }) }];
  });
  return { variants, errors: variants.length ? [] : errors.length ? errors : ['No art directions in the reply.'] };
}
