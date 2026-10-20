// The ways of seeing a moment: where the camera stands, how the inside is shown, or what kind of picture it is.
// A showcase spreads its applications over them; the chat points at one with @perspective:<id>. Every one of them is
// drawn in 2D canvas code with the kit (src/storyboard/animatic.ts); `canvas` says how, for a model drawing it.
// The names are what applications store as their perspective, so a name is not changed once used.

export type PerspectiveGroup = 'camera' | 'inside' | 'format';

export interface Perspective {
  /** In a reference: @perspective:<id>. */
  id: string;
  /** What an application's perspective says, and what the planner is given. */
  name: string;
  group: PerspectiveGroup;
  /** What it means, in a line. */
  meaning: string;
  /** How it is drawn in 2D canvas code. */
  canvas: string;
}

export const GROUPS: { id: PerspectiveGroup; label: string; hint: string }[] = [
  { id: 'camera', label: 'Camera', hint: 'Where the camera stands and how far' },
  { id: 'inside', label: 'Inside', hint: 'How the works inside are shown' },
  { id: 'format', label: 'Format', hint: 'What kind of picture the moment is' },
];

export const PERSPECTIVE_LIST: Perspective[] = [
  { id: 'isometric', name: 'isometric diorama', group: 'camera', meaning: 'A small world on a slab, seen from above at 30°, nothing shrinking with distance.',
    canvas: 'Project by hand: screen x = (x − y)·cos 30°, screen y = (x + y)·sin 30° − z. Draw each block\'s top and two visible sides as paths, back to front, the sides darker; parallel edges stay parallel.' },
  { id: 'flat', name: 'flat front-on 2D', group: 'camera', meaning: 'Straight on, no depth: shapes side by side like a paper cut-out.',
    canvas: 'Draw straight on with box, rr and dot. Depth only from overlap and layer order; no vanishing point.' },
  { id: 'top-down', name: 'top-down plan', group: 'camera', meaning: 'Directly from above, like a floor plan or a map.',
    canvas: 'The frame is the ground: outlines of rooms, paths and things seen from above; height only as a short offset shadow.' },
  { id: 'high-angle', name: 'high-angle overview', group: 'camera', meaning: 'Looking down at a slant, as from a drone: the whole layout reads, with depth.',
    canvas: 'A vanishing point above the frame: ground lines converge upward, and things are scaled by their distance, nearer the bottom larger. Draw far to near.' },
  { id: 'eye-level', name: '3D perspective at eye level', group: 'camera', meaning: 'A camera at standing height; lines run to a vanishing point.',
    canvas: 'A horizon at eye height with a vanishing point on it. Size and place each thing by 1 / depth, its receding faces converging to the point; draw far to near.' },
  { id: 'low-angle', name: 'low-angle hero close-up', group: 'camera', meaning: 'Close and from below, so the subject towers over the frame.',
    canvas: 'A low horizon and a vanishing point high above: the subject\'s sides converge upward, so it widens toward the viewer and fills the frame.' },
  { id: 'pov', name: 'first-person point of view', group: 'camera', meaning: 'Through the eyes of someone or something: what it sees as it moves.',
    canvas: 'Draw what is seen from inside a frame (a windshield, an eyepiece, a visor) masked with clip(); the world comes toward the viewer by scaling about the vanishing point.' },
  { id: 'wide', name: 'wide establishing shot', group: 'camera', meaning: 'Far back: the whole setting small in a wide frame.',
    canvas: 'Keep the subject small, under a fifth of the frame, in a large setting; hold it with camera(), a slow push at most.' },
  { id: 'tracking', name: 'side-scrolling tracking shot', group: 'camera', meaning: 'The camera travels beside the subject; near layers slide past faster than far ones.',
    canvas: 'Draw in layers offset by speed × s, far slow and near fast, with the subject held in frame by camera() following it along x.' },
  { id: 'macro', name: 'macro detail', group: 'camera', meaning: 'Very close on one small part, magnified to fill the frame.',
    canvas: 'Draw one part huge and cropped by the frame, or a callout circle (clip()) magnifying it out of its small self.' },
  { id: 'scale-zoom', name: 'continuous zoom through scales', group: 'camera', meaning: 'One unbroken zoom from the large to the tiny, or back, each scale inside the last.',
    canvas: 'Draw each scale inside a small region of the one before and drive camera() with the zoom eased in its logarithm, so every power of ten takes the same time; fade each scale\'s detail in as it arrives.' },
  { id: 'cutaway', name: 'cutaway or cross-section', group: 'inside', meaning: 'A slice removed to show the layers or works inside.',
    canvas: 'Clip the shell to all but the cut (clip() with the even-odd rule), draw the inside in the cut, and mark the cut edge with hatching or a thick line.' },
  { id: 'exploded', name: 'exploded view', group: 'inside', meaning: 'The parts pulled apart along one line, each in order, to show how it fits together.',
    canvas: 'Draw each part at its place plus an offset along one axis, driven 0 → 1 by a beat, with dashed guide lines back to where it fits.' },
  { id: 'x-ray', name: 'x-ray see-through', group: 'inside', meaning: 'The outside turned to glass or a faint outline, so the works show through.',
    canvas: 'Draw the shell as an outline or at a low globalAlpha and the insides at full strength over it; light the part that matters with a glow (shadowBlur).' },
  { id: 'screen', name: 'screen or interface', group: 'format', meaning: 'The moment shown as an app, window or dashboard.',
    canvas: 'A window or device frame with rr, its UI inside clipped to it: lists, buttons, a cursor moving on the beats.' },
  { id: 'title-card', name: 'typography-led title card', group: 'format', meaning: 'Words carry it: large type, little or no picture.',
    canvas: 'Type leads, large, with kin() or typeOn(); one small mark at most.' },
  { id: 'character', name: 'character moment', group: 'format', meaning: 'A figure reacting or speaking; the feeling leads.',
    canvas: 'A simple figure as a helper of the style, its pose and face changing on the beats; a speech bubble with rr or pill.' },
  { id: 'chart', name: 'chart or data graphic', group: 'format', meaning: 'Bars, lines or numbers that make the point.',
    canvas: 'Axes as lines, bars growing with seg(), lines drawing on, values ticking with count().' },
  { id: 'diagram', name: 'schematic diagram', group: 'format', meaning: 'Boxes, nodes and arrows: how the parts connect, not what they look like.',
    canvas: 'Nodes with box and dot on a grid, joined by arrow() drawing on as each link is made.' },
  { id: 'split-screen', name: 'split-screen comparison', group: 'format', meaning: 'Two panels side by side: before and after, or this against that.',
    canvas: 'clip() each half to its own rectangle and draw the two states in the same layout, so only the difference changes; a divider between.' },
  { id: 'timeline', name: 'timeline or step sequence', group: 'format', meaning: 'Moments laid out in order along a line or in panels, read left to right.',
    canvas: 'A line or a row of panels; markers or panels pop in on the beats while camera() pans along as time goes on.' },
];

/** The names, as the planner is given them. */
export const PERSPECTIVES = PERSPECTIVE_LIST.map(p => p.name);

export const perspectiveRef = (id: string) => `@perspective:${id}`;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** A perspective by its id or its name. */
export const perspectiveOf = (key: string) => PERSPECTIVE_LIST.find(p => p.id === key || same(p.name, key));

/** What the visual director is asked when the creator re-stages scenes seen this way. */
export const perspectiveAsk = (p: Perspective) =>
  `Seen as ${p.name}: ${p.meaning} Write "${p.name}" as each scene's view and stage the scene that way. In canvas code: ${p.canvas}`;

/** How many applications are seen each way, by perspective id; ways the list does not have are left out. */
export function perspectivesUsed(apps: { perspective: string }[]): Record<string, number> {
  const used: Record<string, number> = {};
  for (const a of apps) { const p = perspectiveOf(a.perspective); if (p) used[p.id] = (used[p.id] ?? 0) + 1; }
  return used;
}
