// What a storyboard scene becomes when an agent builds it as a 3D shot: the instructions, and the scene written
// out as a brief. The agent drives this project's own MCP server (scene_reference, write_scene, render_scene…).
import { durationOf, narrationParts, pad2, shotName, timecode, type StoryboardDoc } from './types.ts';

export const SHOT_SYSTEM = `You are a motion designer who authors CS Motion scenes. You turn one shot of an educational video's storyboard into a finished 3D shot, by calling tools.

HOW TO WORK
1. Call scene_reference first, once. It is the scene format (every primitive, property, verb and timing rule) and the authoring guide. Follow the format exactly.
2. Call scene_references to see the pictures for this shot: blocking frames drawn from the 2D animatic (composition and timing), and style references (the look to aim for).
3. When the brief says the shot already exists, read_scene it first and change it; do not start over unless the brief says to.
4. Plan in a few lines: the objects, the look (materials, colours, lighting, camera), and the beats with their times, matched to the narration timing in the brief.
5. Call write_scene with the scene name the brief gives. Study the storyboard it returns against the blocking frames and the style references: composition and focus point, what the eye reads first, timing against the narration, text legibility, captions covering objects, the colour language. Use render_scene with layout "frames" at a key moment to compare closely.
6. Revise until it reads as a finished motion-design shot rather than a diagram: considered materials, depth, lighting, camera and easing. Make fixes and revisions with patch_scene, which changes values by path: when validation refuses a write, patch exactly the paths it names. Writing a large scene out in full takes minutes, so use write_scene again only to start over.
7. Then stop and answer: two or three sentences on what you built, then a line "Missing:" followed by every renderer feature this shot's look needed that the scene format could not express, one per line as "- <feature>: <what it would add to this shot>". Write "Missing: none" when nothing was missing.

RULES
- Write only the scene named in the brief. Never write any other scene.
- Never add temporary markers, probes or helper objects to the scene to find your way: read_scene gives a large scene as a map with every object's position, and a render shows where things land.
- The shot lasts exactly as long as the brief says: set the scene's "duration" to it, and fit the beats inside it.
- The brief's colour language and look replace the authoring guide's default palette.
- Blocking frames are flat 2D sketches: match their composition, framing and timing, never their flat drawing style.
- Use the brief's on-screen text verbatim, as captions or text objects, at the moments the narration reaches it.
- When the look asks for something the format cannot do (a shader, a post effect, a material, a kind of motion), approximate it simply and name it under Missing. Never fake it with clutter.
- One tool call per turn.`;

export interface ShotReferences {
  /** Fractions of the scene at which blocking frames were drawn from the animatic. */
  blocking: number[];
  /** How many look (storyboard-wide) and shot style references there are. */
  look: number;
  shot: number;
}

export interface ShotBrief {
  doc: StoryboardDoc;
  index: number;
  /** What the director asked for on this run, if anything. */
  direction: string;
  /** Replace the shot instead of revising it. */
  fresh: boolean;
  /** Which scene files exist, to say whether this shot and its neighbours are built. */
  built: (name: string) => boolean;
  references: ShotReferences;
  /** A run on this shot that stopped before it finished, which this one picks up. */
  continuing?: { direction: string; error: string; steps: string[] };
}

const list = (items: string[]) => items.map(v => `- ${v}`).join('\n');

/** The scene as a brief for the agent. */
export function shotBrief(b: ShotBrief): string {
  const { doc, index } = b;
  const s = doc.scenes[index], dur = durationOf(s), name = shotName(doc, index);
  const category = doc.categories[s.category]?.label ?? s.category;
  const chapter = doc.chapters.find(c => c.id === s.chapter);
  const exists = b.built(name);
  const tags = [s.hero && 'hero shot', s.new && 'new in this cut'].filter(Boolean).join(', ');
  const narration = narrationParts(s).map(p => `- ${(p.a * dur).toFixed(1)}–${(p.b * dur).toFixed(1)} s ${p.pause ? `[${p.text}]` : `“${p.text}”`}`);
  const neighbour = (i: number, role: string) => {
    const n = doc.scenes[i];
    if (!n) return null;
    const file = shotName(doc, i), done = b.built(file);
    return `${role}: shot ${pad2(i + 1)} “${n.title}”. ${role === 'Previous' ? `It ends on: ${n.visuals.at(-1)}` : `Its transition in: ${n.camera.transition}.`}${done ? ` It is built as scene "${file}": read_scene it and carry its objects, materials, camera and palette across wherever this shot continues it.` : ''}`;
  };
  const refs = b.references, pictures = [
    refs.blocking.length && `${refs.blocking.length} blocking frames from the 2D animatic, at ${refs.blocking.map(f => `${(f * dur).toFixed(1)} s`).join(', ')}`,
    refs.look && `${refs.look} look reference${refs.look === 1 ? '' : 's'} shared by every shot`,
    refs.shot && `${refs.shot} style reference${refs.shot === 1 ? '' : 's'} for this shot`,
  ].filter(Boolean) as string[];
  const look = doc.look?.notes.trim();

  return [
    `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    `## Shot ${pad2(index + 1)} of ${doc.scenes.length}: ${s.title}`,
    `${category} · ${timecode(s.start)}–${timecode(s.end)} in the video · ${dur} seconds${tags ? ` · ${tags}` : ''}${chapter ? `\nChapter: ${chapter.title}` : ''}`,
    `Scene to write: "${name}". Duration: ${dur} seconds.`,
    exists
      ? b.fresh ? `The shot exists as scene "${name}", but build it again from scratch: the new version replaces it.` : `The shot exists as scene "${name}". Read it first and revise it; keep what already works.`
      : `The shot has not been built yet: build it from scratch.`,
    `### Camera\n- Shot size: ${s.camera.shot}\n- Angle: ${s.camera.angle}\n- Camera move: ${s.camera.move}\n- Transition in: ${s.camera.transition}`,
    `### Narration, timed from the start of the shot\n${narration.join('\n')}`,
    `### Visuals\n${list(s.visuals)}`,
    `### Motion\n${list(s.motion)}`,
    `### On-screen text\n${list(s.onScreen.map(t => `“${t}”`))}`,
    `### Composition\n${s.composition}\nFocus point: ${Math.round(s.focus[0] * 100)}% across, ${Math.round(s.focus[1] * 100)}% down the frame.`,
    `### Look\n${look || 'No written art direction yet: take the look from the style references, and keep it restrained and consistent.'}${doc.legend.length ? `\nColour language (colour means something, never decoration):\n${list(doc.legend.map(l => `${l.color} ${l.label}`))}` : ''}`,
    doc.production?.continuity?.length ? `### Continuity across shots\n${list(doc.production.continuity)}` : '',
    `### Neighbouring shots\n${[neighbour(index - 1, 'Previous'), neighbour(index + 1, 'Next')].filter(Boolean).join('\n') || 'None.'}`,
    pictures.length ? `### Pictures\nCall scene_references to see them: ${pictures.join('; ')}.` : '### Pictures\nNone were attached: work from the brief.',
    b.continuing ? [
      '### Picking up a run that stopped',
      `The last run on this shot stopped before it finished (${b.continuing.error || 'no reason given'}). It was asked: “${b.continuing.direction.trim() || 'nothing beyond the storyboard'}”.`,
      b.continuing.steps.length ? `What it did, in order:\n${list(b.continuing.steps)}` : 'Its steps were not recorded.',
      'Every change it saved is in the scene now, so the scene may be half-done: a timeline cleared but not yet rebuilt, objects added but not yet animated. Read the scene, compare it with what the run was asked, and finish that work. Keep what it already did right; do not start over.',
    ].join('\n\n') : '',
    `### Direction for this run\n${b.direction.trim() || (b.continuing ? 'Finish what the stopped run was asked.' : 'Nothing beyond the storyboard: make it the best shot it can be.')}`,
  ].filter(Boolean).join('\n\n');
}

/** The captions scene_references shows with each picture, in the order the files are numbered. */
export function referenceCaptions(doc: StoryboardDoc, index: number, refs: ShotReferences) {
  const s = doc.scenes[index], dur = durationOf(s);
  return [
    ...refs.blocking.map((f, i) => ({ role: 'blocking', caption: `Blocking frame ${i + 1} of ${refs.blocking.length}, at ${(f * dur).toFixed(1)} s of ${dur} s: composition and timing only, drawn flat.` })),
    ...Array.from({ length: refs.look }, (_, i) => ({ role: 'look', caption: `Look reference ${i + 1} of ${refs.look}, shared by every shot of the video.` })),
    ...Array.from({ length: refs.shot }, (_, i) => ({ role: 'shot', caption: `Style reference ${i + 1} of ${refs.shot}, for this shot.` })),
  ];
}
