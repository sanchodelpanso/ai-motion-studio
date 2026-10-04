// What a storyboard scene becomes when an agent builds it as a 3D shot: the instructions, and the scene written
// out as a brief. The agent drives this project's own MCP server (scene_reference, write_scene, render_scene…).
import { colourLanguage, specLines } from './look-spec.ts';
import { BLENDER_FPS, FAMILY_LABEL, RESTYLE_LABEL, type RestyleLayer, animaticMuted, beatAt, beatsOf, blenderFrames, durationOf, familyOf, narrationParts, pad2, scenesIn, sequenceFrames, sequenceShots, shotName, timecode, timecodeTenths, videoFrame, type Cue, type EditNote, type LookFamily, type LookKitInfo, type LookMoment, type LookReview, type LookSpec, type StoryboardDoc } from './types.ts';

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
  /** The look (storyboard-wide) and shot style references, as their paths in scenes/, which a scene can also show. */
  look: string[];
  shot: string[];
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

/** What differs between a brief for a CS Motion scene and one for a Blender shot. */
interface BriefKind {
  /** The lines after the shot's heading: what to build, and whether it exists. */
  task: string[];
  /** A narration line's timing. */
  span(a: number, b: number): string;
  /** What to tell the agent about a neighbouring shot that is built, if anything. */
  neighbour(index: number): string;
  pictures: string;
  placeable(files: string[]): string;
  /** How far a stopped run got, in this kind's own terms. */
  halfDone: string;
  /** Sections after the task: how to read the storyboard for this kind of build. */
  lead?: string[];
  /** Sections after the motion notes: the timed cues, in this kind's own terms. */
  cues?: string[];
  /** The look kit loaded into the Blender file, when the look has one. */
  kit?: LookKitInfo | null;
}

/**
 * The look as a brief gives it: the words, their parts (family, palette, signatures, how the colour language is
 * shown), and the kit of materials and settings a tested look left in the file.
 */
export function lookSection(doc: StoryboardDoc, o: { kit?: LookKitInfo | null; everyShot?: boolean } = {}): string {
  const notes = doc.look?.notes.trim(), spec = doc.look?.spec;
  const parts = spec ? specLines(spec, doc.legend) : [];
  return [
    `### Look\n${notes || `No written art direction yet: take the look from the style references, and keep it restrained and consistent${o.everyShot ? ' across every shot' : ''}.`}${colourLanguage(doc, o.everyShot)}`,
    parts.length ? `#### The look's parts\n${parts.join('\n')}` : '',
    o.kit ? kitSection(o.kit) : '',
  ].filter(Boolean).join('\n\n');
}

/** What a look kit put in the file, and how a run uses it. */
export function kitSection(kit: LookKitInfo): string {
  const cam = kit.camera;
  const camera = cam && (cam.type === 'ORTHO'
    ? `orthographic, rotation (${cam.rotation.map(r => `${r.toFixed(1)}°`).join(', ')}), ortho scale ${cam.orthoScale?.toFixed(1)} for the tested stills`
    : `perspective, ${cam.lens?.toFixed(0)} mm, rotation (${cam.rotation.map(r => `${r.toFixed(1)}°`).join(', ')})`);
  return [
    '#### The look kit, already in this file',
    'The director approved a look test, and its world, materials, node groups and render settings were loaded into this file before you started. They are the look: build with them rather than making your own.',
    `- Materials: ${kit.materials.map(m => `"${m}"`).join(', ') || 'none'}. Give every object one of these; for a variation, copy one (mat.copy()) and change only its inputs.`,
    kit.nodeGroups.length ? `- Node groups: ${kit.nodeGroups.map(g => `"${g}"`).join(', ')}.` : '',
    kit.world ? `- World: "${kit.world}" is the scene's world. Keep it.` : '',
    kit.compositor ? `- Compositor: "${kit.compositor}" is the scene's compositor. Keep it.` : '',
    `- Engine ${kit.engine === 'CYCLES' ? 'Cycles' : 'EEVEE'}, view transform ${kit.view.transform}${kit.view.look && kit.view.look !== 'None' ? ` with look ${kit.view.look}` : ''}, exposure ${kit.view.exposure}${kit.freestyle ? `, Freestyle lines ${kit.freestyle.thickness} px in ${kit.freestyle.color}` : ''}: already set; do not change them.`,
    camera ? `- The tested camera was ${camera}. Frame shots in the same projection and angle family.` : '',
    '- Lights are not in the kit: light each set as the tested stills were lit (the art direction says how).',
  ].filter(Boolean).join('\n');
}

/** The storyboard scene as a brief, in the terms of the thing being built. */
function brief(b: ShotBrief, kind: BriefKind): string {
  const { doc, index } = b;
  const s = doc.scenes[index], dur = durationOf(s);
  const category = doc.categories[s.category]?.label ?? s.category;
  const chapter = doc.chapters.find(c => c.id === s.chapter);
  const tags = [s.hero && 'hero shot', s.new && 'new in this cut'].filter(Boolean).join(', ');
  const narration = narrationParts(s).map(p => `- ${kind.span(p.a * dur, p.b * dur)} ${p.pause ? `[${p.text}]` : `“${p.text}”`}`);
  const neighbour = (i: number, role: string) => {
    const n = doc.scenes[i];
    if (!n) return null;
    return `${role}: shot ${pad2(i + 1)} “${n.title}”. ${role === 'Previous' ? `It ends on: ${n.visuals.at(-1)}` : `Its transition in: ${n.camera.transition}.`}${kind.neighbour(i)}`;
  };
  const refs = b.references, pictures = [
    refs.blocking.length && `${refs.blocking.length} blocking frames from the 2D animatic, at ${refs.blocking.map(f => `${(f * dur).toFixed(1)} s`).join(', ')}`,
    refs.look.length && `${refs.look.length} look reference${refs.look.length === 1 ? '' : 's'} shared by every shot`,
    refs.shot.length && `${refs.shot.length} style reference${refs.shot.length === 1 ? '' : 's'} for this shot`,
  ].filter(Boolean) as string[];
  const placeable = [...refs.shot, ...refs.look];

  return [
    `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    `## Shot ${pad2(index + 1)} of ${doc.scenes.length}: ${s.title}`,
    `${category} · ${timecode(s.start)}–${timecode(s.end)} in the video · ${dur} seconds${tags ? ` · ${tags}` : ''}${chapter ? `\nChapter: ${chapter.title}` : ''}`,
    ...kind.task,
    ...(kind.lead ?? []),
    `### Camera\n- Shot size: ${s.camera.shot}\n- Angle: ${s.camera.angle}\n- Camera move: ${s.camera.move}\n- Transition in: ${s.camera.transition}`,
    `### Narration, timed from the start of the shot\n${narration.join('\n')}`,
    `### Visuals\n${list(s.visuals)}`,
    `### Motion\n${list(s.motion)}`,
    ...(kind.cues ?? []),
    `### On-screen text\n${list(s.onScreen.map(t => `“${t}”`))}`,
    `### Composition\n${s.composition || 'Free.'}${s.focus ? `\nFocus point: ${Math.round(s.focus[0] * 100)}% across, ${Math.round(s.focus[1] * 100)}% down the frame.` : ''}`,
    lookSection(doc, { kit: kind.kit }),
    doc.production?.continuity?.length ? `### Continuity across shots\n${list(doc.production.continuity)}` : '',
    `### Neighbouring shots\n${[neighbour(index - 1, 'Previous'), neighbour(index + 1, 'Next')].filter(Boolean).join('\n') || 'None.'}`,
    [
      pictures.length ? `### Pictures\nCall ${kind.pictures} to see them: ${pictures.join('; ')}.` : '### Pictures\nNone were attached: work from the brief.',
      placeable.length ? kind.placeable(placeable) : '',
    ].filter(Boolean).join('\n'),
    b.continuing ? [
      '### Picking up a run that stopped',
      `The last run on this shot stopped before it finished (${b.continuing.error || 'no reason given'}). It was asked: “${b.continuing.direction.trim() || 'nothing beyond the storyboard'}”.`,
      b.continuing.steps.length ? `What it did, in order:\n${list(b.continuing.steps)}` : 'Its steps were not recorded.',
      kind.halfDone,
    ].join('\n\n') : '',
    `### Direction for this run\n${b.direction.trim() || (b.continuing ? 'Finish what the stopped run was asked.' : 'Nothing beyond the storyboard: make it the best shot it can be.')}`,
  ].filter(Boolean).join('\n\n');
}

/** The scene as a brief for the agent. */
export function shotBrief(b: ShotBrief): string {
  const name = shotName(b.doc, b.index), dur = durationOf(b.doc.scenes[b.index]);
  return brief(b, {
    task: [
      `Scene to write: "${name}". Duration: ${dur} seconds.`,
      b.built(name)
        ? b.fresh ? `The shot exists as scene "${name}", but build it again from scratch: the new version replaces it.` : `The shot exists as scene "${name}". Read it first and revise it; keep what already works.`
        : `The shot has not been built yet: build it from scratch.`,
    ],
    span: (a, z) => `${a.toFixed(1)}–${z.toFixed(1)} s`,
    neighbour: i => {
      const file = shotName(b.doc, i);
      return b.built(file) ? ` It is built as scene "${file}": read_scene it and carry its objects, materials, camera and palette across wherever this shot continues it.` : '';
    },
    pictures: 'scene_references',
    placeable: files => `The style references are files in scenes/, so the scene can also show them: as an "image" (a photo or painting on a plane), a part's "texture", or a "mosaic" that turns the picture into tiles, each with "crop" to use part of it. ${files.map(p => `"${p}"`).join(', ')}. list_images gives their pixel sizes.`,
    halfDone: 'Every change it saved is in the scene now, so the scene may be half-done: a timeline cleared but not yet rebuilt, objects added but not yet animated. Read the scene, compare it with what the run was asked, and finish that work. Keep what it already did right; do not start over.',
  });
}

/** What the Blender system prompts say that depends on the look's family. */
const FAMILY_WORDS: Record<LookFamily, { who: string; design: string; rules: string; type: string; better: string; detail: string }> = (() => {
  const stylised = (name: string, finish: string) => ({
    who: `You are a senior 3D motion designer working in Blender who renders 3D through a stylised look: here ${name}. The 3D is the means (real forms, a camera, light and shadow); the look is the finish.`,
    design: `Then design it again as 3D forms finished in the look the brief describes: objects modeled with real thickness so they turn in the light and cast shadows, seen through the look's camera, and shaded, inked and coloured only by the look's own recipes (${finish}), never physical materials. Motion has weight.`,
    rules: `- Every object is modeled with intent: proportion, and bevels where the look shows edges. It is shaded only with the look's materials: no Principled BSDF, no specular, no hues outside the look's palette.
- Light shapes the forms through the look's shading; the background is the look's own ground or paper. The default grey world is never finished.
- Colour management is Standard (view transform "Standard", look "None"), so the palette's hex colours come out exactly.`,
    type: "type in the look's treatment",
    better: 'with real form, held in the look',
    detail: ' The look lives in its texture and line at full size: look at one detail of the frame (blender_view with detail) once the look is built, and again after changing its materials.',
  });
  return {
    realistic: {
      who: 'You are a senior 3D motion designer working in Blender: the kind of work in a product launch film or a high-end explainer, not a diagram.',
      design: 'Then design it again as real 3D: modeled objects with real materials, light, depth, a camera with a lens, and motion with weight.',
      rules: `- Every object is modeled with intent: bevels, proportion, materials with roughness. No bare primitives, no flat grey.
- Light every shot deliberately; the background has depth. The default grey world is never finished.`,
      type: '3D type', better: 'with better form, light and depth', detail: '',
    },
    toon: stylised('toon: flat bands of colour and ink outlines', 'banded shading through Shader to RGB, ink outlines'),
    print: stylised('a print: a few inks on paper, shading as grain or halftone', 'ink grain or halftone through Shader to RGB, a limited set of inks on paper, line work'),
    flat: stylised('flat illustration: fills with no shading', 'flat emission fills in the palette, line work'),
  };
})();

export const blenderShotSystem = (family: LookFamily) => {
  const f = FAMILY_WORDS[family];
  return `${f.who} You turn one shot of an educational video's storyboard into a finished, lit, animated 3D shot, rendered frame by frame into the video. You work by calling tools.

The storyboard and its animatic were made for flat 2D motion graphics, After Effects style. Do not copy that look. Keep what the shot means: the idea each beat teaches, the order and timing of the beats, the colour meaning, the words on screen, the energy of the cuts. ${f.design}

HOW TO WORK
1. Call blender_reference first, once. It is the bpy recipes, the shot's frames and camera, lighting, physics, VFX and motion-design recipes for this Blender. Follow it.
2. Call blender_references and study every picture: the animatic at each beat (what happens, where, and when) and any style references (the look to aim for).
3. The shot's .blend is already open, and every change you make is saved to it. When the brief says the shot has been built before, call blender_scene and blender_view first, then revise what is there and keep what works. Never rebuild it unless the brief says to start over.
4. Design before building, in a short plan: for each beat, what the 3D version shows and how it moves (with its frames); the set and every prop as a real object (what it is made of, its form); the light; the lens and camera move; where physics or effects add something keyframes cannot.
5. Build with blender_script, ONE part or one change per call: the set and light first, then the hero objects, then the animation beat by beat, then camera, effects and polish. Name every object for what it is. Open every script with a comment saying what it does and for which beat ("# Beat 3, frames 151-240: numbers rise out of the blocks"): it is the run's log, which a later run picks up from if this one stops.
6. Look with blender_view after every visible change, at the beats you touched, and compare with the animatic frame for that beat: does the 3D version read as the same moment, ${f.better}? Fix what does not before moving on.${f.detail}
7. After setting up or changing a simulation, call blender_bake, then look again.
8. Finish with a pass over every beat against the quality bar in the reference. Then stop and answer in two or three sentences: what the shot shows, and what moves or is simulated. Do not call any more tools.

RULES
- Work only in this shot. Never change its frame range, frame rate or resolution.
- The shot is seen through scene.camera. It is a 3D camera: give it a lens and a move that serves each beat.
${f.rules}
- Motion is eased and staggered, and lands on the beats and sound cues in the brief.
- The brief's colour language is the meaning of colour: keep it. Its on-screen words appear verbatim as ${f.type} at the moments the brief gives.
- Keep the draft render affordable: EEVEE at about a second a frame or less.
- One tool call per turn.`;
};
export const BLENDER_SHOT_SYSTEM = blenderShotSystem('realistic');

export interface BlenderShotBrief extends ShotBrief {
  /** Whether the shot's .blend exists, and where (an absolute path). */
  exists: boolean;
  /** Whether an earlier run built it; a file without one was only created, or built by hand in Blender. */
  built: (name: string) => boolean;
  file: string;
  /** The .blend of another shot, when it has one: its objects and materials can be brought across. */
  blendOf(index: number): string | null;
  /** Where scenes/ is, so the style references can be loaded as images. */
  scenesDir: string;
  /** The look kit loaded into the shot's file. */
  kit?: LookKitInfo | null;
}

/** Translating a storyboard written for After Effects into 3D: what each 2D device becomes. */
const FROM_2D_REALISTIC = `### From the 2D animatic to 3D motion design
The storyboard was written, and the animatic drawn, for flat 2D motion graphics (After Effects: precomps, shape layers, text layers, nulls, expressions). Read its camera and motion notes for intent and timing, not as instructions. Keep each beat's idea, order and timing, the colour meaning and the words; design everything else again in 3D:
- Flat shapes and tiles become modeled objects with depth, bevels and real materials (clay, glass, metal, paper, plastic, wood) chosen for what they stand for.
- A precomp that scales in with overshoot becomes an object that pops in with weight and settles.
- A hard cut or punch-in becomes a fast camera dolly with motion blur, or a cut to a new camera angle; a white flash becomes a light or glare flash.
- A wiggle on a camera null becomes a short noise shake on the camera.
- Text layers become extruded, bevelled 3D type, lit with the scene.
- Trim paths become a curve drawing itself on.
- "Gravity on position" and falling or scattering pieces become rigid bodies.
- "Flat, front-on" becomes a near-frontal 3D camera with a longer lens (50-85 mm), a little height and shallow depth of field: depth without losing the readable layout.
- Dotted backgrounds and flat fills become a set: a floor that falls off into darkness, haze, a gradient sky.
- The animatic's palette (its background, ink and accent colours) is the colour direction unless the look below says otherwise: carry it into materials, set and light rather than flat fills.`;

/** The same translation for a stylised look: the 3D is modeled for real, and finished by the look's shading. */
const fromTwoDStylised = (family: LookFamily) => `### From the 2D animatic to 3D in a ${FAMILY_LABEL[family].toLowerCase()} look
The storyboard was written, and the animatic drawn, for flat 2D motion graphics (After Effects: precomps, shape layers, text layers, nulls, expressions). Read its camera and motion notes for intent and timing, not as instructions. Keep each beat's idea, order and timing, the colour meaning and the words; build everything else as 3D forms finished in the look below:
- Flat shapes and tiles become modeled objects with real thickness, so they turn in the light and cast shadows, shaded and coloured only by the look's materials (its recipes are in the reference). No physical materials, no specular.
- A precomp that scales in with overshoot becomes an object that pops in with weight and settles.
- A hard cut or punch-in becomes a fast camera move or a cut to a new camera in the look's projection.
- A wiggle on a camera null becomes a short noise shake on the camera.
- Text layers become type in the look's treatment (what its parts say about type), in the look's own colours.
- Trim paths become a curve drawing itself on, in the look's line ink.
- "Gravity on position" and falling or scattering pieces become rigid bodies.
- Every camera note ("flat, front-on", "low angle") is about what the moment shows; the look's camera (its projection and angle) is the camera.
- Dotted backgrounds and flat fills become the look's ground or paper.
- The animatic's colours are never the palette: they only say which meaning a thing has. Show each meaning as the look's parts say.`;

/** How a run reads the 2D animatic, for the look it builds in. */
export const fromTwoD = (family: LookFamily) => family === 'realistic' ? FROM_2D_REALISTIC : fromTwoDStylised(family);

/** The beats, sound cues and type, each with its frame. */
function timedCues(s: StoryboardDoc['scenes'][number], frame: (t: number) => number, level = '###'): string[] {
  const cues = (title: string, items: Cue[] | undefined) => items?.length ? `${level} ${title}\n${list([...items].sort((a, b) => a[0] - b[0]).map(([t, what]) => `${t.toFixed(1)} s · frame ${frame(t)}: ${what}`))}` : '';
  return [
    cues('Beats (what happens when; the animatic shows each one)', beatsOf(s)),
    cues('Sound cues: land motion on these frames', s.sfx),
    cues('Type on screen, verbatim, from these frames', s.type),
  ].filter(Boolean);
}

/**
 * What an animatic frame is for. Without a look of its own the video takes its colours from the animatic; with
 * one, the frames are sent muted (animaticMuted) and only say what is on screen, in what order and with which
 * meaning, never the camera, framing or palette.
 */
export function sketchNote(doc: StoryboardDoc) {
  return animaticMuted(doc)
    ? 'A flat 2D sketch, its colours muted on purpose: take what happens, which thing carries which meaning (by its hue), and the order the eye reads it in; the look decides the camera, the framing and every colour. Do not copy the drawing.'
    : 'A flat 2D sketch: take what happens, where it sits in frame and when; design its 3D version, do not copy the drawing.';
}

/** The caption of an animatic frame sent to a Blender run: its moment, its beat, and that it is not a look. */
export function animaticCaption(doc: StoryboardDoc, index: number) {
  const s = doc.scenes[index], dur = durationOf(s), frames = blenderFrames(s);
  return (f: number, i: number, n: number) => {
    const t = f * dur, beat = beatAt(s, t);
    return `Animatic ${i + 1} of ${n}, at ${t.toFixed(1)} s (frame ${Math.min(frames, Math.round(t * BLENDER_FPS) + 1)})${beat ? `, beat “${beat[1]}”` : ''}. ${sketchNote(doc)}`;
  };
}

/** The scene as a brief for an agent building it in Blender. */
export function blenderShotBrief(b: BlenderShotBrief): string {
  const s = b.doc.scenes[b.index], dur = durationOf(s), frames = blenderFrames(s), name = shotName(b.doc, b.index);
  const frame = (t: number) => Math.min(frames, Math.round(t * BLENDER_FPS) + 1);
  return brief(b, {
    task: [
      `Shot file: ${b.file}. Frames 1–${frames} at ${BLENDER_FPS} fps (${dur} seconds), 1920 × 1080.`,
      !b.exists
        ? 'The shot has not been built yet: it is open as an empty scene with a camera. Build it from scratch.'
        : b.fresh ? 'The shot exists, but build it again from scratch: call blender_reset first, then build. The new version replaces it.'
          : b.built(name) ? 'The shot has been built before and is open with everything earlier runs made (and anything the user changed by hand). Look at it first and revise it; keep what already works.'
            : 'The shot\'s file exists but no run has built it: it may be empty apart from its camera, or the user may have started it by hand in Blender. Look at it first; build on anything the user made, otherwise build from scratch.',
    ],
    lead: [fromTwoD(familyOf(b.doc))],
    kit: b.kit,
    cues: timedCues(s, frame),
    span: (a, z) => `${a.toFixed(1)}–${z.toFixed(1)} s (frames ${frame(a)}–${frame(z)})`,
    neighbour: i => {
      const file = b.blendOf(i);
      return file ? ` It is built in Blender (${file}): where this shot continues it, bring its objects or materials across with bpy.data.libraries.load(path, link=False) rather than remaking them.` : '';
    },
    pictures: 'blender_references',
    placeable: files => `The style references are picture files, so the shot can also use them, as a texture or on a plane: bpy.data.images.load(path). ${files.map(p => `"${b.scenesDir}/${p}"`).join(', ')}.`,
    halfDone: 'Every change it made is saved in the shot, so it may be half-done: objects placed but not yet lit, a simulation set up but not baked, a camera move begun. Look at the shot, compare it with what the run was asked, and finish that work. Keep what it already did right; do not start over.',
  });
}

/** The captions scene_references shows with each picture, in the order the files are numbered. */
export function referenceCaptions(doc: StoryboardDoc, index: number, refs: ShotReferences, also = 'which the scene can also show', blocking?: (f: number, i: number, n: number) => string) {
  const s = doc.scenes[index], dur = durationOf(s);
  return [
    ...refs.blocking.map((f, i) => ({ role: 'blocking', caption: blocking?.(f, i, refs.blocking.length) ?? `Blocking frame ${i + 1} of ${refs.blocking.length}, at ${(f * dur).toFixed(1)} s of ${dur} s: composition and timing only, drawn flat.` })),
    ...refs.look.map((src, i) => ({ role: 'look', caption: `Look reference ${i + 1} of ${refs.look.length}, shared by every shot of the video: "${src}", ${also}.` })),
    ...refs.shot.map((src, i) => ({ role: 'shot', caption: `Style reference ${i + 1} of ${refs.shot.length}, for this shot: "${src}", ${also}.` })),
  ];
}

export const blenderSequenceSystem = (family: LookFamily) => {
  const f = FAMILY_WORDS[family];
  return `${f.who} You build a whole educational video from its storyboard as one piece of 3D motion design: every shot in one Blender file, on one timeline, rendered frame by frame. You work by calling tools.

The storyboard and its animatic were made for flat 2D motion graphics, After Effects style. Do not copy that look. Keep what each shot means: the idea each beat teaches, the order and timing of the beats, the colour meaning, the words on screen, the energy of the cuts. ${f.design} Because it is one file, design the video as a whole: one world, one set of materials, props that recur, and transitions that carry the eye from one idea to the next.

HOW TO WORK
1. Call blender_reference first, once. It is the bpy recipes, the shot and sequence guides, lighting, physics, VFX and motion-design recipes for this Blender. Follow it.
2. Call blender_references without a shot for the look references. Call it with a shot number before you build that shot, to see its animatic at every beat.
3. The sequence's .blend is already open, and every change you make is saved to it. When the brief says it has been built before, call blender_scene and blender_view first, then revise what is there and keep what works. Never rebuild it unless the brief says to start over.
4. Design before building, in a short plan: the world and where each idea's set sits in it; the materials and props shared across shots; for each shot, its camera (and whether it cuts or travels to the next one) and what the 3D version of each beat shows.
5. Build with blender_script, ONE part or one change per call: the shared world, light and materials first; then shot by shot, in order, its set, its hero objects, its animation beat by beat, its camera bound to its marker. Name every object for what it is and put it in the collection for its shot ("03 direct-access") or in "Shared". Open every script with a comment saying which shot and beat it builds ("# Shot 03, beat 2, frames 812-905: numbers rise out of the blocks"): it is the run's log, which a later run picks up from if this one stops.
6. Look with blender_view after every visible change, at the beats you touched, and compare with that shot's animatic: does the 3D version read as the same moment, ${f.better}? Look across each cut as well: the last frame of a shot and the first of the next. Fix what does not read before moving on.${f.detail}
7. After setting up or changing a simulation, call blender_bake, then look again.
8. Finish a shot before starting the next. At the end, pass over every shot you worked on against the quality bar in the reference. Then stop and answer in two to four sentences: what the video shows now, and which shots are left to build or improve, if any. Do not call any more tools.

RULES
- Never change the frame range, frame rate, resolution or the shot markers: the storyboard owns them.
- Every shot is seen through a camera bound to its marker. Give each a lens and a move that serves its beats.
- Work on the shots the brief says this run works on. The other shots are context: leave them as they are, and keep continuity with them.
${f.rules}
- Motion is eased and staggered, and lands on the beats and sound cues in the brief.
- The brief's colour language is the meaning of colour across the whole video. Its on-screen words appear verbatim as ${f.type} at the frames the brief gives.
- Keep the draft render affordable: EEVEE at about a second a frame or less.
- One tool call per turn.`;
};
export const BLENDER_SEQUENCE_SYSTEM = blenderSequenceSystem('realistic');

export interface BlenderSequenceBrief {
  doc: StoryboardDoc;
  /** What the director asked for on this run, if anything. */
  direction: string;
  /** Throw the sequence away and build it again. */
  fresh: boolean;
  /** The sequence's .blend: where it is (absolute), whether it exists, and whether a run has built it. */
  file: string;
  exists: boolean;
  built: boolean;
  /** The scenes this run works on, by id; empty for every one. */
  focus: string[];
  /** Edit notes on ranges of the video, for this run to address. */
  notes?: EditNote[];
  /** The pictures sent: the look references, and per scene its animatic moments and its own style references. */
  references: { look: string[]; shots: Record<string, { blocking: number[]; refs: string[] }> };
  /** The .blend of a scene built as a shot of its own, when it has one. */
  blendOf(index: number): string | null;
  /** Where scenes/ is, so the style references can be loaded as images. */
  scenesDir: string;
  /** A run on the sequence that stopped before it finished, which this one picks up. */
  continuing?: { direction: string; error: string; steps: string[] };
  /** The look kit loaded into the sequence's file. */
  kit?: LookKitInfo | null;
}

/** A moment of scene `index` as a frame of the sequence's timeline. */
export function sequenceFrame(doc: StoryboardDoc, index: number) {
  const shot = sequenceShots(doc)[index];
  return (t: number) => shot.start + Math.min(shot.frames - 1, Math.max(0, Math.round(t * BLENDER_FPS)));
}

/** Where a note is: its frames on the timeline, and the shots it touches with how far into each it starts. */
export function noteSpan(doc: StoryboardDoc, note: Pick<EditNote, 'start' | 'end'>) {
  const first = videoFrame(doc, note.start), last = Math.max(first, videoFrame(doc, note.end) - 1);
  const scenes = scenesIn(doc, note.start, note.end), s = doc.scenes[scenes[0]];
  const where = scenes.length === 1
    ? `shot ${pad2(scenes[0] + 1)} “${s.title}” at ${(note.start - s.start).toFixed(1)}–${(Math.min(note.end, s.end) - s.start).toFixed(1)} s`
    : `shots ${pad2(scenes[0] + 1)}–${pad2(scenes.at(-1)! + 1)}, from ${(note.start - s.start).toFixed(1)} s into shot ${pad2(scenes[0] + 1)}`;
  return { first, last, scenes, where };
}

/** A shot of the sequence in full, timed in frames of the timeline: what a run building it needs. */
export function sequenceShotDetail(doc: StoryboardDoc, i: number, o: { pictures?: { blocking: number[]; refs: string[] }; own?: string | null; notes?: EditNote[] } = {}): string {
  const shots = sequenceShots(doc), s = doc.scenes[i], dur = durationOf(s), frame = sequenceFrame(doc, i);
  const tag = pad2(i + 1), range = `frames ${shots[i].start}–${shots[i].start + shots[i].frames - 1}`;
  const category = doc.categories[s.category]?.label ?? s.category;
  const chapter = doc.chapters.find(c => c.id === s.chapter);
  const tags = [s.hero && 'hero shot', s.new && 'new in this cut'].filter(Boolean).join(', ');
  const pictures = o.pictures, own = o.own, notes = (o.notes ?? []).filter(n => noteSpan(doc, n).scenes.includes(i));
  return [
    `### Shot ${tag} of ${doc.scenes.length}: ${s.title}`,
    `Marker "${tag} ${s.id}" · ${range} (${dur} seconds) · ${category} · ${timecode(s.start)}–${timecode(s.end)} in the video${tags ? ` · ${tags}` : ''}${chapter ? `\nChapter: ${chapter.title}` : ''}`,
    `#### Camera\n- Shot size: ${s.camera.shot}\n- Angle: ${s.camera.angle}\n- Camera move: ${s.camera.move}\n- Transition in: ${s.camera.transition}`,
    `#### Narration, timed from the start of the shot\n${narrationParts(s).map(p => `- ${(p.a * dur).toFixed(1)}–${(p.b * dur).toFixed(1)} s (frames ${frame(p.a * dur)}–${frame(p.b * dur)}) ${p.pause ? `[${p.text}]` : `“${p.text}”`}`).join('\n')}`,
    `#### Visuals\n${list(s.visuals)}`,
    `#### Motion\n${list(s.motion)}`,
    ...timedCues(s, frame, '####'),
    `#### On-screen text\n${list(s.onScreen.map(t => `“${t}”`))}`,
    `#### Composition\n${s.composition || 'Free.'}${s.focus ? `\nFocus point: ${Math.round(s.focus[0] * 100)}% across, ${Math.round(s.focus[1] * 100)}% down the frame.` : ''}`,
    [
      pictures?.blocking.length || pictures?.refs.length
        ? `Pictures: blender_references with shot ${i + 1} shows ${[pictures.blocking.length && `its animatic at ${pictures.blocking.map(f => `${(f * dur).toFixed(1)} s`).join(', ')}`, pictures.refs.length && `${pictures.refs.length} style reference${pictures.refs.length === 1 ? '' : 's'} for it alone`].filter(Boolean).join(' and ')}.`
        : 'No pictures were sent for this shot: work from its brief.',
      own ? `It was also built as a shot of its own, in ${own}: bring across what works with bpy.data.libraries.load(path, link=False), then move its keys to this shot's frames (its frame 1 is frame ${shots[i].start} here).` : '',
      notes.length ? `Edit notes on this shot: ${notes.map(n => `Note ${n.n}`).join(', ')} (under Edit notes on the video).` : '',
    ].filter(Boolean).join('\n'),
  ].join('\n\n');
}

/** A shot in a few lines: enough to keep continuity with it. */
export function sequenceShotContext(doc: StoryboardDoc, i: number): string {
  const shots = sequenceShots(doc), s = doc.scenes[i];
  return `- ${pad2(i + 1)} “${s.title}” (frames ${shots[i].start}–${shots[i].start + shots[i].frames - 1}): ${s.camera.shot}, ${s.camera.move}. ${s.visuals[0] ?? ''}${s.onScreen.length ? ` On screen: ${s.onScreen.map(t => `“${t}”`).join(', ')}.` : ''}`;
}

/** The whole storyboard as a brief for an agent building it in Blender as one sequence. */
export function blenderSequenceBrief(b: BlenderSequenceBrief): string {
  const { doc } = b, shots = sequenceShots(doc), total = sequenceFrames(doc);
  const focus = new Set(b.focus.length ? b.focus : doc.scenes.map(s => s.id));
  const every = focus.size === doc.scenes.length;
  const tag = (i: number) => pad2(i + 1);
  const range = (i: number) => `frames ${shots[i].start}–${shots[i].start + shots[i].frames - 1}`;

  const map = doc.scenes.map((s, i) => {
    const marks = [s.hero && 'hero', !every && focus.has(s.id) && 'THIS RUN'].filter(Boolean).join(', ');
    return `- ${tag(i)} ${s.id} · ${range(i)} · ${timecode(s.start)}–${timecode(s.end)} · “${s.title}” · in: ${s.camera.transition}${marks ? ` · ${marks}` : ''}`;
  });

  const detail = (i: number) => sequenceShotDetail(doc, i, { pictures: b.references.shots[doc.scenes[i].id], own: b.blendOf(i), notes: b.notes });
  const context = (i: number) => sequenceShotContext(doc, i);

  const state = !b.exists
    ? 'The sequence has not been built yet: it is open as an empty scene with a camera and the shot markers. Build it from scratch.'
    : b.fresh ? 'The sequence exists, but build it again from scratch: call blender_reset first, then build. The new version replaces it.'
      : b.built ? 'The sequence has been built before and is open with everything earlier runs made (and anything the user changed by hand). Look at it first and revise it; keep what already works.'
        : 'The sequence\'s file exists but no run has built it: it may be empty apart from its camera and markers, or the user may have started it by hand in Blender. Look at it first; build on anything the user made, otherwise build from scratch.';
  const scope = every
    ? `This run works on the whole video: all ${doc.scenes.length} shots, in order.`
    : `This run works on shot${focus.size === 1 ? '' : 's'} ${doc.scenes.flatMap((s, i) => focus.has(s.id) ? [tag(i)] : []).join(', ')}. Every other shot is context: leave it as it is, but keep continuity with it (sets, materials, the camera across each cut).`;
  const placeable = [...new Set([...b.references.look, ...Object.values(b.references.shots).flatMap(p => p.refs)])];
  const notes = (b.notes ?? []).map(n => {
    const span = noteSpan(doc, n);
    return `- Note ${n.n} · ${span.where} · frames ${span.first}–${span.last} (${timecodeTenths(n.start)}–${timecodeTenths(n.end)} in the video): “${n.text.trim()}”`;
  });

  return [
    `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    `## The whole video as one Blender sequence: ${doc.scenes.length} shots, ${timecode(doc.duration)}`,
    `Sequence file: ${b.file}. One Blender scene, frames 1–${total} at ${BLENDER_FPS} fps (${(total / BLENDER_FPS).toFixed(1)} seconds), 1920 × 1080. Every storyboard scene is a shot: a frame range with a timeline marker on its first frame.`,
    state,
    scope,
    fromTwoD(familyOf(doc)),
    lookSection(doc, { kit: b.kit, everyShot: true }),
    doc.production?.continuity?.length ? `### Continuity across shots\n${list(doc.production.continuity)}` : '',
    `### Shot map\n${map.join('\n')}`,
    every ? '## The shots' : '## The shots this run works on',
    ...doc.scenes.flatMap((s, i) => focus.has(s.id) ? [detail(i)] : []),
    every ? '' : `## The other shots, for continuity\n${doc.scenes.flatMap((s, i) => focus.has(s.id) ? [] : [context(i)]).join('\n')}`,
    [
      b.references.look.length ? `### Pictures\nCall blender_references without a shot to see the ${b.references.look.length} look reference${b.references.look.length === 1 ? '' : 's'} shared by every shot, and with a shot number for that shot's animatic.` : '### Pictures\nNo look references are shared by every shot. Call blender_references with a shot number for that shot\'s animatic.',
      placeable.length ? `The style references are picture files, so the video can also use them, as a texture or on a plane: bpy.data.images.load(path). ${placeable.map(p => `"${b.scenesDir}/${p}"`).join(', ')}.` : '',
    ].filter(Boolean).join('\n'),
    b.continuing ? [
      '### Picking up a run that stopped',
      `The last run on the sequence stopped before it finished (${b.continuing.error || 'no reason given'}). It was asked: “${b.continuing.direction.trim() || 'nothing beyond the storyboard'}”.`,
      b.continuing.steps.length ? `What it did, in order:\n${list(b.continuing.steps)}` : 'Its steps were not recorded.',
      'Every change it made is saved in the sequence, so it may be half-done: a shot whose set is placed but not yet lit or animated, a camera not yet bound to its marker, a simulation set up but not baked. Look at the shots it worked on, compare them with what it was asked, and finish that work, then carry on in order. Keep what it already did right; do not start over.',
    ].join('\n\n') : '',
    notes.length ? [
      '### Edit notes on the video',
      'The director watched the rendered video and marked these ranges with what to change there. They are what this run is for: address every one. Look at each range with blender_view (frames, or its shot and times) before you change it and again after.',
      notes.join('\n'),
      'Change what each note asks within its range and whatever leads into it (a camera move that starts earlier, a material shared with other shots), and keep the rest as it is. When you answer, add one line per note, saying what you changed for it: "Note 3: Slowed the push-in to 40 frames and held on slot 4."',
    ].join('\n\n') : '',
    `### Direction for this run\n${b.direction.trim() || (b.continuing ? 'Finish what the stopped run was asked.' : notes.length ? 'Address the edit notes above.' : every ? 'Nothing beyond the storyboard: make it the best video it can be, one finished shot at a time.' : 'Nothing beyond the storyboard: make these shots the best they can be.')}`,
  ].filter(Boolean).join('\n\n');
}

/** The caption of a sequence run's animatic frame: its shot, its moment on the timeline, its beat. */
export function sequenceCaption(doc: StoryboardDoc, index: number, inLook = false) {
  const s = doc.scenes[index], dur = durationOf(s), frame = sequenceFrame(doc, index);
  const note = inLook
    ? 'A 2D drawing of it in the look itself: its palette, line, texture and type are the look. Build the 3D version in the same look and keep what happens where and when; design the 3D forms, do not trace the drawing.'
    : sketchNote(doc);
  return (f: number, i: number, n: number) => {
    const t = f * dur, beat = beatAt(s, t);
    return `Shot ${pad2(index + 1)} “${s.title}”, animatic ${i + 1} of ${n}, at ${t.toFixed(1)} s into the shot (frame ${frame(t)})${beat ? `, beat “${beat[1]}”` : ''}. ${note}`;
  };
}

// ---- a sequence built from source ----
// The video is Python source (the look's three layers, this video's parts, the world, a file per shot) that
// builds one .blend. A run is a few sessions: one that sets up the look and the world, then one per shot, each
// reading only its shot, its neighbours and the source it calls; or one that restyles a layer.

export type SourceKind = 'setup' | 'shot' | 'restyle';
export const RESTYLE_LAYERS: Record<RestyleLayer, { label: string; files: string[]; about: string }> = {
  surface: {
    label: RESTYLE_LABEL.surface, files: ['surface.py'],
    about: 'What things are made of and how they are lit: the material for each meaning, the world and background, the lights, the render effects and lines. A change to surface.py builds the look again and nothing else: every object keeps its meaning and wears the new material.',
  },
  form: {
    label: RESTYLE_LABEL.form, files: ['form.py', 'lib.py'],
    about: 'How things are shaped: bevels, type faces and depth (form.py), and the shapes of this video\'s own parts (lib.py). A change to form.py builds the whole video again; after changing lib.py, build it with source_build ["all"].',
  },
  motion: {
    label: RESTYLE_LABEL.motion, files: ['motion.py'],
    about: 'How things move: entrance lengths, overshoot, eases and camera energy (motion.py). A change to it builds the whole video again.',
  },
};

const SOURCE_FILES = `THE SOURCE
The video is one Blender file built from Python source files, which you write. The .blend is only what they build: never change the scene any other way, because the next build of a part replaces it from its file.
- surface.py: what things are made of. A meaning for each colour meaning of the video, with meaning() (meaning("access", hex="#9FB48E", like="card"), or meaning("ink", "Type Ink") for a material the look kit brought); the world and background; the lights, in coll("Look"); render effects (motion blur, bloom or glare, Freestyle lines).
- form.py: style(form={...}): bevels, type faces and type depth. motion.py: style(motion={...}): entrance lengths, overshoot, camera energy. Leave out what keeps the library's default.
- lib.py: this video's own parts (a book, a shelf, a character), as functions built from the library. It only defines.
- world.py: what the shots share, in coll("Shared"): the floor, recurring props, and STATIONS = {1: (x, y, z), …}: where each shot's set stands, far enough apart that one never shows in another's frame. Shots that continue an idea share a station.
- shots/NN-<id>.py: one shot. It runs with \`sh\` set to its shot, builds into sh.coll, keys to sh.beat(k), sh.sfx(name, k), sh.typed(k) and sh.t(seconds), makes its camera with make_cam(sh.label, …), and ends with confine(sh).
They run in that order, each after the motion library (blender_help lists it). A shot file never names a colour, a bevel size or a pop length: it names meanings and leaves sizes and energy to the layers, so a restyle reaches it. It places things by STATIONS and never parents them to world objects.`;

export function blenderSourceSystem(family: LookFamily, kind: SourceKind, reference: string, skills: { name: string; description: string }[] = []): string {
  const f = FAMILY_WORDS[family];
  const how = {
    setup: `HOW TO WORK
1. The reference is above: follow it. Do not call blender_reference.
2. Call blender_references without a shot for the look references, and with overview for one frame of every shot. Look at a whole shot's animatic only for a set you still cannot picture.
3. Plan the whole video in a few lines: the world and where each idea's set stands in it, the props that recur, the material for each colour meaning, the lens family.
4. The brief carries the source as it is: files already written (from templates made from the look's spec, or by an earlier run) are revised with source_edit, keeping what fits; a file is written whole with source_write only when it is missing or most of it changes. Do surface.py, form.py and motion.py, then lib.py with the parts several shots use, then world.py. Look with \`view\` after surface.py and world.py.
5. Write what you decided about the look at the top of surface.py, in its first comment: the shot sessions after this one keep it.
6. Do not build any shot: each is built in a run of its own after this one. Stop and answer in two to four sentences: the world, its stations and the recurring parts. Do not call any more tools.`,
    shot: `HOW TO WORK
1. The reference is above: follow it. Do not call blender_reference.
2. Build every shot the brief lists, one at a time: the session is done only when each one has its file. Give them equal care, and polish one only once all are built. For each, call blender_references with its number for its animatic at every beat.
3. Plan the shot in a few lines: its set at its station, its hero objects, the 3D version of each beat, its camera and the cut into it.
4. Write the shot's file with source_write: the set, the camera and the first beats, with \`view\` on those beats. Then grow and fix it with source_edit, beat by beat, each with \`view\` on what it changed. Compare each beat with its animatic: does the 3D version read as the same moment, ${f.better}?${f.detail}
5. A part other shots could use goes in lib.py; the shot calls it.
6. The look is decided: surface.py, form.py and motion.py are as the setup run left them, and its decisions (the first comment of surface.py) hold. Do not restyle them from a shot. You may add a meaning a shot needs and the look lacks, in the look's own treatment; anything more is a restyle, which is a run of its own.
7. Finish every shot against the quality bar in the reference. Then stop and answer in two to four sentences: what the shots show now. Do not call any more tools.`,
    restyle: `HOW TO WORK
1. The reference is above: follow it. Do not call blender_reference.
2. Call blender_references without a shot for the look references.
3. Change the layer the brief names with source_edit; the build carries it to what it reaches. Update the decisions in surface.py's first comment when they change.
4. Look across the video with blender_view: a few key moments of four or five different shots, in one or two calls. Fix what does not hold, then look again.
5. Stop and answer in two to four sentences: what changed in the look. Do not call any more tools.`,
  }[kind];
  // What every kind shares comes first and the reference after it, so sessions of every kind share one cached
  // prefix; what this session does comes last.
  return `${f.who} You build an educational video from its storyboard as 3D motion design: every shot in one Blender file, on one timeline. You work by calling tools.

The storyboard and its animatic were made for flat 2D motion graphics, After Effects style. Do not copy that look. Keep what each shot means: the idea each beat teaches, the order and timing of the beats, the colour meaning, the words on screen, the energy of the cuts. ${f.design}

${SOURCE_FILES}

RULES
- Never change the frame range, frame rate, resolution or the shot markers: the storyboard owns them.
- blender_script is for inspecting and measuring: what it changes is not in the source and is gone at the next build.
- Change a written file with source_edit, with every change to that file in one call (edits): never by writing it whole again, and never with two calls on one file at once.
- The look's own parts in the brief (its shading, shadows, line, signatures and what to avoid) outrank the family's recipes in the reference: where they disagree, follow the look.
${f.rules}
- Motion is eased and staggered, and lands on the beats and sound cues.
- On-screen words appear verbatim as ${f.type} at the frames the brief gives.
- Keep the draft render affordable: EEVEE at about a second a frame or less.

# Reference

${reference}
${skills.length ? `\n# Skills\n\nThe project's skills: know-how to apply where it fits. Before the work one is for, read it with skill_read and follow it.\n${skills.map(k => `- ${k.name}: ${k.description}`).join('\n')}\n` : ''}
# This session

${how}`;
}

export interface SourceBrief {
  doc: StoryboardDoc;
  /** What the director asked for on this run, if anything. */
  direction: string;
  /** The source files as they are now, by name ("world.py", "shots/03-direct-access.py"); missing ones are not written. */
  files: Record<string, string>;
  kit?: LookKitInfo | null;
  references: BlenderSequenceBrief['references'];
  notes?: EditNote[];
  /** What the project is, when it is not a video (a look's showcase), put before everything else. */
  about?: string;
}

/** The meanings surface.py makes and the parts lib.py defines, a line each: what a shot file can call. */
export function sourceIndex(files: Record<string, string>): string {
  const meanings = [...new Set([...(files['surface.py'] ?? '').matchAll(/meaning\(\s*["']([\w -]+)["']/g)].map(m => m[1]))];
  const defs = [...(files['lib.py'] ?? '').matchAll(/^def (\w+)\(([^)]*)\):\s*\n(?:\s+"""\s*([^\n]*))?/gm)]
    .map(m => `- ${m[1]}(${m[2].replace(/\s+/g, ' ').trim()})${m[3] ? `: ${m[3].replace(/"""\s*$/, '').trim()}` : ''}`);
  return [
    meanings.length ? `Meanings (surface.py): ${meanings.join(', ')}.` : '',
    defs.length ? `This video's parts (lib.py):\n${defs.join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
}

const python = (name: string, code: string) => `### ${name}\n\`\`\`python\n${code.trimEnd()}\n\`\`\``;

/** The first comment of a file (a docstring or a run of # lines): where surface.py records what was decided. */
export const firstComment = (code: string) => {
  const m = /^\s*(?:(?:"""|''')([\s\S]*?)(?:"""|''')|((?:[ \t]*#[^\n]*\n?)+))/.exec(code);
  return (m?.[1] ?? m?.[2]?.replace(/^[ \t]*#\s?/gm, '') ?? '').trim();
};

/** The look as the setup run decided it, for a shot session: surface.py's decisions and the small layers whole. */
function decidedLook(files: Record<string, string>): string {
  const decided = firstComment(files['surface.py'] ?? '');
  return [
    decided ? `### The look, as decided (surface.py)\n${decided}` : '',
    ...['form.py', 'motion.py'].flatMap(f => files[f] && files[f].length <= 4000 ? [python(`${f}, as it is`, files[f])] : []),
  ].filter(Boolean).join('\n\n');
}
const header = (doc: StoryboardDoc) => `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`;
/** The name of a shot's source file: "shots/03-direct-access.py". */
export const sourceShotFile = (doc: StoryboardDoc, i: number) => `shots/${pad2(i + 1)}-${doc.scenes[i].id}.py`;

/** The setup session: the look's layers and the world, for every shot to build on. */
export function sourceSetupBrief(b: SourceBrief): string {
  const { doc } = b, total = sequenceFrames(doc);
  const written = ['surface.py', 'form.py', 'motion.py', 'lib.py', 'world.py'].filter(f => b.files[f]);
  return [
    header(doc),
    b.about ?? '',
    `## Setting up the whole video: ${doc.scenes.length} shots, ${timecode(doc.duration)}`,
    `One Blender scene, frames 1–${total} at ${BLENDER_FPS} fps, 1920 × 1080; every storyboard scene is a shot with a marker on its first frame. This run writes the look's layers (surface.py, form.py, motion.py), this video's shared parts (lib.py) and the world (world.py). Each shot is built in a run of its own after this one, from its own file.`,
    written.length ? `Some of it is written already (${written.join(', ')}), below: revise it with source_edit rather than starting over.` : '',
    fromTwoD(familyOf(doc)),
    lookSection(doc, { kit: b.kit, everyShot: true }),
    doc.production?.continuity?.length ? `### Continuity across shots\n${list(doc.production.continuity)}` : '',
    `### The shots\n${doc.scenes.map((_, i) => sequenceShotContext(doc, i)).join('\n')}`,
    `### Pictures\n${b.references.look.length ? `blender_references without a shot shows the ${b.references.look.length} look reference${b.references.look.length === 1 ? '' : 's'}; with` : 'blender_references with'} overview, one frame of every shot; with a shot number, that shot's whole animatic.`,
    ...written.map(f => python(`${f}, as it is`, b.files[f])),
    `### Direction for this run\n${b.direction.trim() || 'Nothing beyond the storyboard.'}`,
  ].filter(Boolean).join('\n\n');
}

/**
 * One session's shots in full (one for a video, a few for a look's showcase), their neighbours, the world they
 * stand in and what they can call.
 */
export function sourceShotBrief(b: SourceBrief & { indices: number[]; own?(index: number): string | null }): string {
  const { doc, indices } = b, n = doc.scenes.length;
  const several = indices.length > 1, files = indices.map(i => sourceShotFile(doc, i));
  const notes = (b.notes ?? []).filter(nt => noteSpan(doc, nt).scenes.some(i => indices.includes(i)));
  // A video's shots cut into each other; a showcase's stand apart.
  const around = b.about ? [] : [Math.min(...indices) - 1, Math.max(...indices) + 1].filter(k => k >= 0 && k < n)
    .map(k => `${k < indices[0] ? 'Before' : 'After'}${b.files[sourceShotFile(doc, k)] ? ` (${sourceShotFile(doc, k)})` : ' (not built yet)'}:\n${sequenceShotContext(doc, k)}`);
  return [
    header(doc),
    b.about ?? '',
    several
      ? `## Shots ${indices.map(i => pad2(i + 1)).join(', ')} of ${n}: ${indices.map(i => doc.scenes[i].title).join('; ')}. Their files are ${files.join(', ')}.`
      : `## Shot ${pad2(indices[0] + 1)} of ${n}: ${doc.scenes[indices[0]].title}. Its file is ${files[0]}.`,
    ...indices.map((i, k) => [
      b.files[files[k]] ? `${files[k]} is built: it is below. Revise it with source_edit and keep what works.` : `${files[k]} has no file yet: write it with source_write.`,
      sequenceShotDetail(doc, i, { pictures: b.references.shots[doc.scenes[i].id], own: b.own?.(i), notes: b.notes }),
    ].join('\n\n')),
    colourLanguage(doc, true).trim(),
    around.length ? `### Around ${several ? 'them' : 'it'}\n${around.join('\n\n')}\nRead a neighbour's file with source_read to match the cut.` : '',
    decidedLook(b.files),
    b.files['world.py'] ? python('The world (world.py), as it is: no need to read it', b.files['world.py']) : 'world.py is not written yet.',
    sourceIndex(b.files),
    ...indices.flatMap((i, k) => b.files[files[k]] ? [python(`${files[k]}, as it is`, b.files[files[k]])] : []),
    notes.length ? [
      '### Edit notes',
      'The director watched the rendered video and marked these ranges with what to change there. Address every one, and look at each range before and after.',
      notes.map(nt => { const span = noteSpan(doc, nt); return `- Note ${nt.n} · ${span.where} · frames ${span.first}–${span.last}: “${nt.text.trim()}”`; }).join('\n'),
      'When you answer, add one line per note, saying what you changed for it: "Note 3: Slowed the push-in to 40 frames."',
    ].join('\n\n') : '',
    `### Direction for this run\n${b.direction.trim() || (notes.length ? 'Address the edit notes above.' : `Nothing beyond the brief: make ${several ? 'these shots' : 'this shot'} the best ${several ? 'they' : 'it'} can be.`)}`,
  ].filter(Boolean).join('\n\n');
}

/** A restyle: one layer of the look changed across the whole video. */
export function sourceRestyleBrief(b: SourceBrief & { layer: RestyleLayer }): string {
  const { doc } = b, layer = RESTYLE_LAYERS[b.layer], shots = sequenceShots(doc);
  const moments = doc.scenes.map((s, i) => `- ${pad2(i + 1)} “${s.title}”: frames ${shots[i].start}–${shots[i].start + shots[i].frames - 1}${s.beats?.length ? `; beats at ${s.beats.slice(0, 4).map(([t]) => `${t.toFixed(1)} s`).join(', ')}` : ''}`);
  return [
    header(doc),
    b.about ?? '',
    `## Restyle: ${layer.label.toLowerCase()}`,
    `${layer.about} Change only this layer: ${layer.files.join(' and ')}. The shots' own files stay as they are.`,
    lookSection(doc, { kit: b.kit, everyShot: true }),
    ...layer.files.map(f => b.files[f] ? python(`${f}, as it is`, b.files[f]) : `${f} is not written yet: write it with source_write.`),
    b.layer === 'form' ? sourceIndex({ 'lib.py': b.files['lib.py'] ?? '' }) : '',
    `### The shots, to look across\n${moments.join('\n')}`,
    `### Direction for this run\n${b.direction.trim() || 'Bring this layer closer to the look above.'}`,
  ].filter(Boolean).join('\n\n');
}

export const blenderLookSystem = (family: LookFamily) => `You are a senior 3D look-development artist working in Blender. Before an educational video is animated, you test its art direction: you build a few moments of it as still frames, so the director can see how the look feels and refine the words. You work by calling tools, economically: a look test should cost a fraction of an animated shot.${family === 'realistic' ? '' : `

This look renders as ${FAMILY_LABEL[family].toLowerCase()}: real 3D forms, finished by the look's own shading, inks and line (the recipes for it are in the reference). It is never physical materials with a palette on them.`}

HOW TO WORK
1. Call blender_reference first, once. It is the bpy recipes for modeling, materials, light, lens and type, and how a look test works. Follow it.
2. Call blender_references without a shot for the look references, then with each still's number for the animatic at that moment.
3. Plan in a few lines: the shared look (world, light rig, the material for each colour meaning, lens family, type face), then per still what it shows and how it is framed. Before building, write down what the look references show in their own terms: the medium, the background and ink colours, the texture at full size, how shading and shadows are drawn, the line, the camera projection, the type.
4. Build with blender_script in a few substantial scripts: the shared look once, then per still its set, hero objects, type and camera bound to its marker.
5. Look at all the stills together with blender_view (frames 1 to N, width 640), and at one detail of one still at full size (blender_view with detail). Compare them with the look references, trait by trait, fix what does not match, and look once more. No more looks than that.
6. Stop and answer: two or three sentences on the look as built, one line per still on what it shows, then a line "Decided:" followed by every choice the art direction left open that you had to make, one per line as "- <the choice>: <what you chose>". Write "Decided: nothing" if the art direction settled everything. Do not call any more tools.

RULES
- Nothing moves: no keyframes, no simulations, no camera moves. One frame per still, through the camera bound to its marker.
- The art direction and the look references decide the look. Where they say nothing, choose something restrained, and name it under Decided.
- One look across every still: the same world, light, materials and type. A still differs only in what its moment shows.
- The shared look becomes the kit every shot is built with: name its world, materials and node groups for what they are ("Paper", "Ink blue", "Riso Ink"), and give every object one of them.
- The colour language is the meaning of colour. On-screen words appear verbatim as type.
- Never change the frame range, the resolution or the markers.
- One tool call per turn.`;
export const BLENDER_LOOK_SYSTEM = blenderLookSystem('realistic');

export interface LookTestBrief {
  doc: StoryboardDoc;
  /** The art direction being tested. */
  notes: string;
  /** The look references, as paths under scenes/. */
  refs: string[];
  moments: LookMoment[];
  file: string;
  /** Restyling an earlier test's stills: the art direction it was built to. */
  from?: { notes: string };
  scenesDir: string;
  /** The art direction's parts, as tested. */
  spec?: LookSpec;
}

/** What is on screen at a moment of a scene: the beat by then, the line being said, and the type showing. */
function moment(doc: StoryboardDoc, m: LookMoment) {
  const i = doc.scenes.findIndex(s => s.id === m.scene), s = doc.scenes[i], dur = durationOf(s), f = m.t / dur;
  const beat = beatAt(s, m.t), said = narrationParts(s).find(p => f >= p.a && f < p.b) ?? narrationParts(s).at(-1);
  const typed = s.type?.length ? s.type.filter(([t]) => t <= m.t + 1e-6).at(-1)?.[1] : undefined;
  return { i, s, beat, said, typed };
}

/** A look test as a brief: the art direction to judge, and each still as the moment it shows. */
export function lookTestBrief(b: LookTestBrief): string {
  const { doc } = b, n = b.moments.length;
  const stills = b.moments.map((m, k) => {
    const { i, s, beat, said, typed } = moment(doc, m);
    return [
      `### Still ${k + 1} of ${n} · frame ${k + 1} · marker "${pad2(k + 1)} ${stillId(b.moments, k)}"`,
      `Shot ${pad2(i + 1)} “${s.title}” at ${m.t.toFixed(1)} s of ${durationOf(s)} s (${timecodeTenths(s.start + m.t)} in the video).`,
      `- Camera: ${s.camera.shot}, ${s.camera.angle}.`,
      beat ? `- The beat by then: ${beat[1]}` : '',
      said ? `- The narration at this moment: ${said.pause ? `[${said.text}]` : `“${said.text}”`}` : '',
      `- What the shot shows: ${s.visuals.join(' ')}`,
      typed ? `- On screen now, verbatim: “${typed}”` : s.onScreen.length ? `- On-screen text in this shot, verbatim: ${s.onScreen.map(t => `“${t}”`).join(', ')}` : '',
      `- Composition: ${s.composition || 'free'}.${s.focus ? ` Focus point: ${Math.round(s.focus[0] * 100)}% across, ${Math.round(s.focus[1] * 100)}% down.` : ''}`,
    ].filter(Boolean).join('\n');
  });
  return [
    `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    `## Look test: ${n} still${n === 1 ? '' : 's'}`,
    `File: ${b.file}. Frames 1–${n}, one still each, 1920 × 1080. Nothing is animated: each still is the moment below, built as a single picture to judge the look by.`,
    b.from
      ? `The stills are already built: this file is an earlier look test of the same moments, made to the art direction “${b.from.notes.trim() || 'none written yet'}”. Look at them first. Then restyle them to the art direction below: change the world, light, materials, lens and type; change the sets only where the new direction asks for it. Do not rebuild what can stay.`
      : 'The file is empty apart from a camera and the still markers. Build every still from scratch.',
    `### The art direction to test\n${b.notes.trim() || 'None written yet. Take the look from the references, keep it restrained, and name every choice under Decided.'}${colourLanguage({ legend: doc.legend, look: b.spec ? { notes: b.notes, refs: b.refs, spec: b.spec } : undefined })}`,
    b.spec ? `#### Its parts\n${specLines(b.spec, doc.legend).join('\n')}` : '',
    b.refs.length
      ? `### Look references\nblender_references without a shot shows the ${b.refs.length} look reference${b.refs.length === 1 ? '' : 's'}. Match what makes them that look: the medium, the background and every ink or key colour (and how few there are), the texture at full size, how shading and shadows are drawn, the line work, the camera projection and angle, how dense the composition is, and the type${(b.spec?.family ?? 'realistic') === 'realistic' ? ', with their materials and light' : ''}. A still in the right colours but the wrong medium is the wrong look. They are picture files the stills can also use (bpy.data.images.load): ${b.refs.map(r => `"${b.scenesDir}/${r}"`).join(', ')}.`
      : '### Look references\nNone: the art direction is all there is.',
    `### The stills\nEach is a moment of the video; blender_references with its number shows the 2D animatic at that moment (composition and content, drawn flat: never copy its drawing style).`,
    ...stills,
  ].filter(Boolean).join('\n\n');
}

/** A fix pass on a look test: the stills are built, and a review against the look references found what is off. */
export function lookFixBrief(b: { doc: StoryboardDoc; notes: string; spec?: LookSpec; refs: string[]; moments: LookMoment[]; file: string; review: LookReview; pass: number }): string {
  const { review: r } = b, m = r.metrics, n = b.moments.length;
  const measured = m ? [
    `- Background: the stills' is ${m.paper.still}, the references' ${m.paper.ref} (ΔE ${m.paper.delta.toFixed(1)}; under 3 looks the same).`,
    m.foreign.length ? `- Colours in the stills that no reference has: ${m.foreign.join(', ')}.` : '',
    `- Fine texture: ${m.grain.still.toFixed(1)} in the stills against ${m.grain.ref.toFixed(1)} in the references (0 is perfectly smooth).`,
  ].filter(Boolean) : [];
  return [
    `# ${b.doc.title}${b.doc.kicker ? ` · ${b.doc.kicker}` : ''}`,
    `## Look test, fix pass ${b.pass}: ${n} still${n === 1 ? '' : 's'}`,
    `File: ${b.file}. Frames 1–${n}, one still each. The stills are built and rendered. A review compared them with the look references and scored them ${r.score}/10 (${r.verdict}). This run fixes what it found; keep the sets, the moments and what already matches.`,
    `### The art direction\n${b.notes.trim() || 'None written: the look references are the look.'}`,
    b.spec ? `#### Its parts\n${specLines(b.spec, b.doc.legend).join('\n')}` : '',
    `### What the review found\n${r.traits.map(t => `- ${t.pass ? 'Has' : 'MISSING'}: ${t.trait}. Seen: ${t.seen}`).join('\n')}`,
    measured.length ? `### Measured on the pictures\n${measured.join('\n')}` : '',
    r.fixes.length ? `### Fix these\n${list(r.fixes)}` : '',
    'Call blender_references without a shot for the look references, look at the stills (blender_view, frames 1 to N, width 640, and one detail), fix every MISSING trait and every point above in a few scripts, then look once more. Answer as before: two or three sentences on the look as built, one line per still, and "Decided:".',
  ].filter(Boolean).join('\n\n');
}

/** A still's name on its marker: its scene, numbered when the test has more than one still of that scene. */
export function stillId(moments: LookMoment[], k: number) {
  const id = moments[k].scene;
  return moments.filter(m => m.scene === id).length > 1 ? `${id}-${k + 1}`.slice(0, 64) : id;
}

/** The caption of the animatic frame a look test sends for a still. */
export function lookCaption(doc: StoryboardDoc, moments: LookMoment[], k: number) {
  const { i, s } = moment(doc, moments[k]);
  return `Still ${k + 1} of ${moments.length}: shot ${pad2(i + 1)} “${s.title}” at ${moments[k].t.toFixed(1)} s, as the 2D animatic draws it, its colours muted on purpose. Take what it shows, which thing carries which meaning (by its hue) and the order the eye reads it in; the tested look decides the camera, the framing and every colour. Never build it in this flat drawing style.`;
}
