// What a model is told to port a Canvas drawing into the look-renderer DSL. The DSL's own source (schema.ts and
// registry.ts) is the reference, read from disk on every call, so the model is always shown exactly what the
// renderer validates and draws today; the calibrated experiment documents are its worked examples.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ANIMATIC_KIT } from '../src/storyboard/animatic.ts';
import type { Cue, LookSpec } from '../src/storyboard/types.ts';
import type { Finding } from '../src/look-renderer/validate.ts';
import { ROOT } from './scene-store.ts';

const read = (p: string) => readFile(path.join(ROOT, p), 'utf8').catch(() => '');
/** A JSON file without its whitespace: the same document in fewer tokens. */
const compact = async (p: string) => { const t = await read(p); try { return JSON.stringify(JSON.parse(t)); } catch { return ''; } };

/** One drawing to port: what it shows, and its Canvas code. */
export interface WebglDrawing {
  id: string;
  title: string;
  /** Seconds. */
  d: number;
  /** What it shows and how it is seen, in the words it was planned with. */
  about: string;
  beats: Cue[];
  type: Cue[];
  transition: string;
  code: string;
}

/** What a rerender is of: the look's words and parts, and the style its drawings share. */
export interface WebglMaterial {
  name: string;
  notes: string;
  spec?: LookSpec;
  style: string;
  /** The id the recipe takes. */
  recipeId: string;
  drawings: WebglDrawing[];
}

export async function webglSystem(): Promise<string> {
  const [schema, registry, look, cylinder, box] = await Promise.all([
    read('src/look-renderer/schema.ts'), read('src/look-renderer/registry.ts'),
    compact('experiments/webgl-looks/scenes/white-blue-isomentrics-v1.look.json'),
    compact('experiments/webgl-looks/scenes/db-cylinder.scene.json'), compact('experiments/webgl-looks/scenes/iso-box.scene.json'),
  ]);
  return `You port 2D Canvas drawings into the look-renderer DSL: JSON documents that a WebGL renderer draws in real 3D,
with depth, occlusion and an orbit camera, so a scene can later be seen from new angles. Two documents work together:
a look (the recipe: palette, materials, shadows, text styles, geometry transforms) and a scene (nodes, screen graphics,
camera, tracks). The aim is a WebGL frame that matches the Canvas frame at the reference camera, built from real
geometry: a cylinder for a drum, a box for a slab, never a flat picture of one.

THE DSL. These two files are the whole contract: the renderer validates against them and draws nothing else. A kind,
model, property or ease that is not in them is refused.

--- registry.ts ---
${registry}
--- schema.ts ---
${schema}
---

CONVENTIONS
- World: X right, Y up, Z toward the viewer at the front camera; the ground is XZ. Positions are centres. One world
  unit is one logical pixel of the 1600 × 900 frame at viewHeight 900.
- Camera: orthographic orbit; position = target + distance × [cos(el) sin(yaw), sin(el), cos(el) cos(yaw)], looking
  at target. Use distance 3000, near 1, far 6000 unless the scene is deeper.
- Front-on drawings (flat, elevation 0, yaw 0, target [0,0,0], viewHeight 900): logical (x, y) is world
  [x − 800, 450 − y, z]. Give things depth along Z so an orbit shows their sides.
- Angled drawings whose round things are 2:1 ellipses (ry = rx × 0.5): elevation 30, yaw 0, target [0,0,0], viewHeight
  900. A ground point at logical (x, y) is world [x − 800, 0, (y − 450) / 0.5]; a radius is the same number; a height
  drawn h pixels tall is h / cos 30° (h × 1.1547) world units.
- Top-down drawings: elevation 89 (the most allowed); logical (x, y) is close to world [x − 800, 0, y − 450].
- True-isometric boxes (axes at ±30° with equal scale) under the 30° camera need the look's "true-isometric" geometry
  transform, as in the example; other boxes use none.
- A zoom is viewHeight (900 / zoom), never distance. Camera moves are tracks on target "$camera".
- Screen text is a graphic: position [x, y] in logical pixels, with a text style. Graphics have no tracks.
- Motion: tracks key a node's position or opacity, or a camera property, at scene-local seconds that strictly
  increase; the arriving key's ease shapes each segment. eio, eout, ein, bout and linear are the Canvas kit's own
  formulas, so eio(seg(s, a, b)) is a key at a then one at b with ease "eio". Hold with repeated values. A group
  moves and fades its children (opacity multiplies down), so animate the group, not each part. Something that
  appears later starts at opacity 0 and is keyed to 1, or starts somewhere else and is keyed in.
- Colours: palette entries are #RRGGBB; alpha goes in a gradient stop's third value, or in a node's opacity.
- Ids are lowercase words joined by "-" or "/"; a child's id can be "parent/part".

PORTING
- Read the Canvas code for exact numbers (positions, sizes, radii, colours, times) and the frames for what they
  make. Reproduce what the drawing shows, as solids where it shows solids.
- Anything the renderer cannot do yet (lines, arrows, paths, polygons, rounded or bevelled shapes, text that fades
  or moves, gradients other than across view-x, textures, glows, blur, the frame's overlay or transition…) is a gap.
  Approximate it with what exists where the result still reads as the drawing (a plate as a thin box, a dot as a
  short cylinder), or leave it out; either way, name it in "gaps" with what you did. Never drop content silently:
  the gaps are how the renderer's missing features are found.
- Keep it to what the frame needs: at most about 120 nodes and 60 tracks.

WORKED EXAMPLES (calibrated by hand against the white/blue isometric look)
Look: ${look}
Scene, a database stack under the 30° camera: ${cylinder}
${box ? `Scene, a true-isometric box: ${box}` : ''}

THE CANVAS KIT every drawing runs on (its helpers and eases):
${ANIMATIC_KIT}

Reply with one JSON object and nothing else.`;
}

const cues = (list: Cue[]) => list.map(([t, w]) => `${t}s ${w}`).join(' · ');

export function recipePrompt(m: WebglMaterial, o: { ask?: string; pictures: { drawing: string; at: number }[] }): string {
  return `Write the look recipe for "${m.name}": the DSL look document every drawing below will be ported with.

Its id is "${m.recipeId}"; schemaVersion 1.
- palette: every colour the drawings paint, with the exact bytes of the style's P (and any literal colours), named by
  role ("paper", "ink", "side", "top"…).
- materials: what surfaces are made of, by role: a box's faces (face-palette, or one material per face), a drum's wall
  (a gradient across view-x when the style shades one), caps, rings. Name them for what they are ("crate-top",
  "drum-wall"), not for a drawing.
- shadows: the style's cast shadow, if it has one (its colour, opacity and blur in output pixels).
- textStyles: one per kind of type the drawings set (size, weight, face, colour). Faces the page has loaded:
  'Archivo Variable', 'DM Sans Variable', 'Source Serif 4 Variable', 'JetBrains Mono', 'DM Mono', 'Roboto Condensed';
  write a CSS family list ending in a generic family.
- geometryTransforms: only if the style draws true-isometric boxes.
${o.ask ? `\nAsked of this rerender: ${o.ask}\n` : ''}
The look in words: ${m.notes || '(none)'}
${m.spec ? `Its parts: ${JSON.stringify(m.spec)}\n` : ''}
The style every drawing shares (P is its palette, LOOK its type and line settings, then its helpers):
\`\`\`js
${m.style}
\`\`\`

The drawings, by title: ${m.drawings.map(d => `"${d.title}"`).join(', ')}.
${o.pictures.length ? `The pictures attached are Canvas frames, in order: ${o.pictures.map(p => `${p.drawing} at ${p.at} s`).join('; ')}.` : ''}

Reply with the look document as JSON.`;
}

export function scenePrompt(m: WebglMaterial, d: WebglDrawing, o: { look: unknown; ask?: string; at: number[] }): string {
  return `Port this drawing into a DSL scene rendered with the look below.

Scene id "${d.id}", look "${m.recipeId}", frame 1600 × 900, duration ${d.d}, seed 1, schemaVersion 1.

The look (use its ids; it cannot be changed):
${JSON.stringify(o.look)}

When the scene needs a colour, material, shadow or text style the look lacks, add it under "add" with a new name;
an addition may not reuse a name the look has.

Drawing "${d.title}" (${d.d} s): ${d.about}
Beats: ${cues(d.beats) || '(none)'}
${d.type.length ? `Words on screen: ${cues(d.type)}\n` : ''}Transition into it: ${d.transition}.
${o.ask ? `Asked of this rerender: ${o.ask}\n` : ''}
The style it runs on:
\`\`\`js
${m.style}
\`\`\`
Its draw(c, s, d), s in seconds:
\`\`\`js
${d.code}
\`\`\`
${o.at.length ? `The pictures attached are its Canvas frames at ${o.at.map(t => `${t} s`).join(', ')}, in order.` : ''}

Choose the reference camera the drawing is seen from, place every solid where the drawing puts it, and key the
motion of its beats.

Reply with JSON: {"scene": {…the scene document…}, "add": {"palette": {}, "materials": {}, "shadows": {}, "textStyles": {}}, "gaps": ["what the drawing has that the scene does not, and what was done instead", …]}.
Leave out "add" when the look has all the scene needs.`;
}

export function repairPrompt(problems: string[]): string {
  return `That reply did not validate:
${problems.slice(0, 30).map(p => `- ${p}`).join('\n')}${problems.length > 30 ? `\n- …and ${problems.length - 30} more` : ''}

Fix every one and reply with the whole JSON again, in the same shape. A name the renderer does not have ("unsupported")
cannot be made to work: use something it has, and add the difference to the gaps.`;
}

export const findingLines = (findings: Finding[], prefix = '') => findings.map(f => `${prefix}${f.path}: ${f.kind === 'unsupported' ? '(unsupported) ' : ''}${f.message}`);
