// Single source of truth for the scene format. Validation, the studio inspector,
// the JSON Schema and the reference docs Claude reads are all generated from here.

export type PropKind = 'vec3' | 'vec2' | 'number' | 'color' | 'string' | 'boolean' | 'scale' | 'enum' | 'anchor' | 'path2' | 'paths2' | 'path3' | 'faces' | 'ids' | 'image' | 'cells';

/** A picture a scene can show: a PNG, JPEG or WebP inside scenes/, e.g. "refs/mona-lisa.jpg". */
export const IMAGE_SRC = /^(?!.*\.\.)[\w][\w./-]{0,200}\.(png|jpe?g|webp)$/i;
export type Interp = 'lerp' | 'step';

export interface PropSpec {
  kind: PropKind;
  default: unknown;
  interp: Interp;
  doc: string;
  min?: number;
  max?: number;
  integer?: boolean;
  options?: readonly string[];
}

export interface PrimitiveSpec {
  doc: string;
  /** Whether position/rotation/scale apply. Arrows live in world space and ignore them. */
  transform: boolean;
  props: Record<string, PropSpec>;
}

// Points interpolate, so geometry morphs when a `to` step keeps the same number of them; topology
// (faces, bone lists) and text switch instantly.
const p = (kind: PropKind, def: unknown, doc: string, extra: Partial<PropSpec> = {}): PropSpec => ({
  kind, default: def, doc, interp: ['string', 'boolean', 'enum', 'faces', 'ids', 'image', 'cells'].includes(kind) ? 'step' : 'lerp', ...extra,
});

export const PALETTE = {
  background: '#2a2e35',
  tile: '#ebe7dc',
  ink: '#262a31',
  locker: '#3a3f47',
  line: '#d9d4c7',
  paper: '#f2efe8',
  muted: '#9aa3b0',
  accent: '#e8603c',
  accentSoft: '#f0a58a',
  blue: '#5b9bd5',
  green: '#5fb38a',
  yellow: '#e8c35a',
  purple: '#a58bd8',
} as const;

export const TRANSFORM_PROPS: Record<string, PropSpec> = {
  position: p('vec3', [0, 0, 0], 'World units, y is up. Children are relative to their parent.'),
  rotation: p('vec3', [0, 0, 0], 'Euler angles in degrees [x, y, z].'),
  scale: p('scale', 1, 'Uniform number or [x, y, z]. `by` multiplies scale.'),
};

export const COMMON_PROPS: Record<string, PropSpec> = {
  opacity: p('number', 1, '0 = transparent, 1 = solid. Multiplies through children.', { min: 0, max: 1 }),
  visible: p('boolean', true, 'Hidden objects (and their children) are not drawn.'),
};

const glow = p('number', 0, 'Emissive boost in the object color, 0-1. `highlight` animates it.', { min: 0, max: 1 });
/** Surface and rig properties every modeling part shares. */
const partProps = () => ({
  color: p('color', '#8a93a3', 'Surface color.'),
  roughness: p('number', 0.6, 'Surface roughness 0-1.', { min: 0, max: 1 }),
  metalness: p('number', 0, 'Metalness 0-1.', { min: 0, max: 1 }),
  wireframe: p('boolean', false, 'Draw only the triangle edges, to check how the geometry is built.'),
  flatShading: p('boolean', false, 'Shade every triangle flat (faceted, low-poly). Off = smooth, with edges sharper than 40° kept crisp.'),
  doubleSided: p('boolean', false, 'Also draw back faces. Geometry you can see into (ring, plane, a lathe that is open or partly swept, an uncapped tube, a mesh with gaps) is two-sided already.'),
  glow,
  skin: p('ids', [], 'Bones that bend this part, e.g. ["spine", "neck"]. Every point of it follows the nearest of those bones automatically. A skinned part is driven by its bones, so move it by animating them (or the group they sit in), not its own position.'),
});

/** A picture wrapped onto a modeling part. */
const textureProps = () => ({
  texture: p('image', '', 'A picture wrapped onto the part: a PNG, JPEG or WebP inside scenes/, e.g. "refs/wood.jpg" (list_images shows them). `color` tints it, so use "#ffffff" to show the picture as it is.'),
  textureRepeat: p('vec2', [1, 1], 'How many times the picture repeats across the part, [across, up]. On an extrude it spans one world unit per repeat.'),
});

export const PRIMITIVES: Record<string, PrimitiveSpec> = {
  block: {
    doc: 'Rounded cube with text on its front face: a memory cell, array slot, stack plate, queue item.',
    transform: true,
    props: {
      size: p('vec3', [1, 1, 1], 'Width, height, depth.'),
      color: p('color', PALETTE.tile, 'Body color.'),
      text: p('string', '', 'Text printed on the front face, e.g. a value.'),
      textColor: p('color', PALETTE.ink, 'Front-face text color.'),
      textSize: p('number', 0.5, 'Text height as a fraction of the block height.', { min: 0.05, max: 1 }),
      font: p('enum', 'sans', 'Typeface for all block text. condensed = tall numerals like stencilled locker numbers.', { options: ['sans', 'mono', 'condensed'] }),
      label: p('string', '', 'Small text floating above the block, e.g. an index.'),
      sublabel: p('string', '', 'Small text below the block, e.g. a memory address.'),
      labelColor: p('color', PALETTE.muted, 'Color of label and sublabel.'),
      radius: p('number', 0.08, 'Corner rounding, in world units.', { min: 0, max: 0.5 }),
      glow,
    },
  },
  locker: {
    doc: 'Metal locker with a hinged door, number plate, handle and vents. `open` swings the door; `contents` shows an item inside.',
    transform: true,
    props: {
      size: p('vec3', [0.9, 2.2, 0.8], 'Width, height, depth.'),
      color: p('color', PALETTE.locker, 'Paint color.'),
      number: p('string', '', 'Number printed on the door, e.g. "01".'),
      numberColor: p('color', '#e4e4e4', 'Door number color.'),
      open: p('number', 0, 'Door swing, 0 = closed, 1 = fully open.', { min: 0, max: 1 }),
      contents: p('string', '', 'Text on an item stored inside (visible when open). Empty = empty locker.'),
      contentsColor: p('color', PALETTE.tile, 'Color of the stored item.'),
      glow,
    },
  },
  frame: {
    doc: 'Flat rounded outline with a label set into the top edge, like a "MEMORY BLOCK" border. Lies in the XY plane.',
    transform: true,
    props: {
      size: p('vec2', [6, 2], 'Width and height.'),
      color: p('color', PALETTE.line, 'Line and label color.'),
      label: p('string', '', 'Label in the top-left gap of the outline.'),
      labelSize: p('number', 0.3, 'Label text height.', { min: 0.05 }),
      thickness: p('number', 0.03, 'Line radius.', { min: 0.005 }),
      radius: p('number', 0.15, 'Corner radius.', { min: 0 }),
    },
  },
  text: {
    doc: 'Free-standing text: headings, annotations, index or address labels.',
    transform: true,
    props: {
      text: p('string', 'Text', 'Content. Use \\n for new lines.'),
      size: p('number', 0.4, 'Font size (em height) in world units.', { min: 0.02 }),
      color: p('color', PALETTE.paper, 'Text color.'),
      weight: p('number', 700, 'Font weight 300-900.', { min: 100, max: 900, interp: 'step' }),
      font: p('enum', 'sans', 'Typeface.', { options: ['sans', 'mono', 'condensed'] }),
      align: p('enum', 'center', 'Horizontal anchor at `position`.', { options: ['left', 'center', 'right'] }),
      billboard: p('boolean', false, 'Always face the camera.'),
    },
  },
  code: {
    doc: 'Code and variable panel for synchronized algorithm traces. Animate activeLine and variables with `set` or `to` steps.',
    transform: true,
    props: {
      size: p('vec2', [5, 3.4], 'Panel width and height.'),
      code: p('string', 'for i = n - 1 down to index:\\n  a[i + 1] = a[i]', 'Code lines separated by \\n.'),
      activeLine: p('number', 0, 'Zero-based highlighted line; use -1 for no highlight.', { min: -1, interp: 'step' }),
      variables: p('string', 'i = 4', 'Variable values shown below the code.'),
      color: p('color', '#171a1f', 'Panel background.'),
      textColor: p('color', '#e9eaec', 'Code text color.'),
      highlightColor: p('color', PALETTE.accent, 'Active-line highlight color.'),
      variableColor: p('color', PALETTE.yellow, 'Variable text color.'),
      fontSize: p('number', 0.28, 'Code text height.', { min: 0.08, max: 0.8 }),
    },
  },
  arrow: {
    doc: 'Tube arrow between two anchors. An anchor is a point [x,y,z], an object id, or {"id","offset"}. Endpoints follow moving objects. Lives in world space.',
    transform: false,
    props: {
      from: p('anchor', [-1, 0, 0], 'Start anchor.'),
      to: p('anchor', [1, 0, 0], 'End anchor (arrowhead). Animate `to` to re-point it.'),
      color: p('color', PALETTE.accent, 'Color.'),
      thickness: p('number', 0.035, 'Shaft radius.', { min: 0.005 }),
      bend: p('number', 0, 'Arc height of the curve (0 = straight, 1 = hops over neighbors).'),
      gap: p('number', 0, 'Pull both ends back by this distance, e.g. 0.6 to stop at a block surface.', { min: 0 }),
      headSize: p('number', 0.16, 'Arrowhead length.', { min: 0 }),
      progress: p('number', 1, 'How much is drawn, 0-1. `draw` animates it.', { min: 0, max: 1 }),
    },
  },
  bracket: {
    doc: 'Curly brace spanning `width`, with a label at its tip. Groups a range, e.g. "elements that must shift".',
    transform: true,
    props: {
      width: p('number', 4, 'Span along x.', { min: 0.2 }),
      height: p('number', 0.4, 'Brace depth.', { min: 0.05 }),
      direction: p('enum', 'up', 'Which way the tip and label point.', { options: ['up', 'down'] }),
      color: p('color', PALETTE.accent, 'Line color.'),
      thickness: p('number', 0.035, 'Line radius.', { min: 0.005 }),
      label: p('string', '', 'Text at the tip.'),
      labelSize: p('number', 0.4, 'Label height.', { min: 0.05 }),
      labelColor: p('color', PALETTE.accent, 'Label color.'),
    },
  },
  pointer: {
    doc: 'Downward cone marker with a label above it: an index variable (i, lo, mid, head, top). Tip sits at `position`.',
    transform: true,
    props: {
      text: p('string', '', 'Label, e.g. "i" or "head".'),
      color: p('color', PALETTE.accent, 'Cone color.'),
      textColor: p('color', PALETTE.paper, 'Label color.'),
      size: p('number', 0.3, 'Cone height.', { min: 0.05 }),
      glow,
    },
  },
  node: {
    doc: 'Sphere with a camera-facing label: tree, graph and linked-list nodes.',
    transform: true,
    props: {
      radius: p('number', 0.5, 'Sphere radius.', { min: 0.05 }),
      color: p('color', PALETTE.tile, 'Color.'),
      text: p('string', '', 'Label.'),
      textColor: p('color', PALETTE.ink, 'Label color.'),
      glow,
    },
  },
  shape: {
    doc: 'Built-in solid: the cheapest part to build a model from. Put several under a group to make machines, characters, furniture and props.',
    transform: true,
    props: {
      shape: p('enum', 'box', 'Which solid. cylinder, cone (tip toward +y) and capsule stand along y; torus, ring and plane lie in the XY plane facing +z.', { options: ['box', 'roundedBox', 'sphere', 'cylinder', 'cone', 'capsule', 'torus', 'ring', 'plane', 'tetrahedron', 'octahedron', 'dodecahedron', 'icosahedron'] }),
      size: p('vec3', [1, 1, 1], 'Bounding size [x, y, z], centered on `position`: diameters for sphere and polyhedra, [diameter, height, diameter] for cylinder, cone and capsule, [outer width, outer height, tube scale] for torus, [width, height, -] for ring and plane.'),
      roundness: p('number', 0.12, 'roundedBox only: corner radius in world units, capped at half the smallest side.', { min: 0, max: 10 }),
      innerRadius: p('number', 0.58, 'ring only: hole width as a fraction of the ring width.', { min: 0, max: 0.98 }),
      tubeRadius: p('number', 0.16, 'torus only: tube radius at size 1, where the outer radius is 0.5. 0.08 = thin hoop, 0.25 = fat donut.', { min: 0.02, max: 0.48 }),
      detail: p('number', 0, 'tetrahedron, octahedron, dodecahedron and icosahedron only: subdivision level; higher is rounder.', { min: 0, max: 3, integer: true, interp: 'step' }),
      ...partProps(),
      ...textureProps(),
    },
  },
  extrude: {
    doc: 'A flat outline you write yourself, given thickness: stars, arrows, signs, plates, brackets, fins, wings and any silhouette.',
    transform: true,
    props: {
      points: p('path2', [[-0.8, -0.6], [0.8, -0.6], [0.8, 0.6], [-0.8, 0.6]], 'The outline in the local XY plane: 3-128 [x, y] points in order around the shape (either direction). It closes itself, so do not repeat the first point.'),
      holes: p('paths2', [], 'Cut-outs through the part: up to 16 outlines of 3-128 [x, y] points, each one fully inside `points`.'),
      depth: p('number', 0.35, 'Total thickness along local z, centered on z = 0, so the faces sit at ±depth/2.', { min: 0.001, max: 100 }),
      bevel: p('number', 0.04, 'Rounds the edges by this much, inset so the part still measures exactly `points` × `depth`. 0 = sharp. Keep it under half the thinnest part of the outline.', { min: 0, max: 10 }),
      bevelSegments: p('number', 2, 'Bevel subdivisions, 1-8.', { min: 1, max: 8, integer: true, interp: 'step' }),
      smooth: p('boolean', false, 'Run a smooth curve through the points instead of straight edges: 6-10 points then make a leaf, a heart, a blob or a rounded plate.'),
      curveSegments: p('number', 8, 'With `smooth`: samples per point-to-point span, 1-32.', { min: 1, max: 32, integer: true, interp: 'step' }),
      ...partProps(),
      ...textureProps(),
    },
  },
  lathe: {
    doc: 'A [radius, y] profile spun around the y axis: bottles, bowls, cups, wheels, tyres, columns, knobs, domes and rocket bodies.',
    transform: true,
    props: {
      profile: p('path2', [[0, -1], [0.55, -0.9], [0.7, 0], [0.45, 0.9], [0, 1]], 'The silhouette of one half, bottom to top: 2-128 [radius, y] points with radius ≥ 0. Start and end at radius 0 to close the solid; an end with radius > 0 leaves an opening, like a cup rim.'),
      segments: p('number', 48, 'Sides around the axis, 3-128. A low count is faceted on purpose, e.g. 6 for a nut.', { min: 3, max: 128, integer: true, interp: 'step' }),
      sweep: p('number', 360, 'Degrees to spin, starting at +z and turning toward +x. Less than 360 leaves a cut-away.', { min: 0.1, max: 360, interp: 'step' }),
      smooth: p('boolean', false, 'Run a smooth curve through the profile points instead of straight segments: 5-8 points then make a vase or a bottle.'),
      curveSegments: p('number', 8, 'With `smooth`: samples per point-to-point span, 1-32.', { min: 1, max: 32, integer: true, interp: 'step' }),
      ...partProps(),
      ...textureProps(),
    },
  },
  tube: {
    doc: 'A round tube swept smoothly through your points: cables, pipes, rails, handles, arms, legs, branches, curved arrows and links.',
    transform: true,
    props: {
      path: p('path3', [[-1, 0, 0], [0, 0.8, 0], [1, 0, 0]], '2-128 local [x, y, z] points. The tube curves through all of them, so 3-5 points draw a bend.'),
      radius: p('number', 0.1, 'Tube radius, the same along the whole path.', { min: 0.001, max: 100 }),
      segments: p('number', 64, 'Subdivisions along the path, 2-256.', { min: 2, max: 256, integer: true, interp: 'step' }),
      radialSegments: p('number', 12, 'Sides around the tube, 3-64.', { min: 3, max: 64, integer: true, interp: 'step' }),
      closed: p('boolean', false, 'Join the last point back to the first, for a loop. Needs at least 3 points.'),
      caps: p('enum', 'flat', 'How an open tube ends: "flat" (solid rod), "round" (cable, limb, branch), "none" (hollow pipe, drawn two-sided).', { options: ['flat', 'round', 'none'] }),
      ...partProps(),
      ...textureProps(),
    },
  },
  mesh: {
    doc: 'Corner points and faces written out by hand, for a form no other type can make: crystals, low-poly rocks, angular shells. Keep it small and build the rest of the model from other parts.',
    transform: true,
    props: {
      vertices: p('path3', [[0, 0.75, 0], [-0.65, -0.5, 0.55], [0.65, -0.5, 0.55], [0, -0.5, -0.65]], '3-512 local [x, y, z] corner points, in the order the faces refer to them.'),
      faces: p('faces', [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]], '1-1024 faces, each 3-32 zero-based vertex indices listed around one flat, convex face: triangles, quads or larger polygons. Winding is repaired automatically, so a face is never inside out.'),
      ...partProps(),
      flatShading: p('boolean', true, 'Shade every triangle flat (faceted, low-poly). Off = smooth, with edges sharper than 40° kept crisp.'),
    },
  },
  bone: {
    doc: 'One joint of a skeleton, drawn as nothing. Chain bones with `parent` (hip \u2192 spine \u2192 neck), name them in a part\'s `skin`, then rotate a bone in the timeline to bend every part skinned to it: tentacles, tails, limbs, ropes, plants, anything that bends instead of hinging.',
    transform: true,
    props: {
      length: p('number', 0, 'How far a bone with no bone parented to it reaches along its own +y, which decides how much of the part its tip drives. 0 = as far as the bone feeding it.', { min: 0, max: 100 }),
    },
  },
  light: {
    doc: 'A light placed in the scene, on top of the stage lighting: a lamp, a window, a screen, or a spot on the part being explained. It shines along its own -y, so rotate it (or the group holding it) to aim it, and animate `intensity` or `color` to switch it on, dim it, warm it or make it blink. Lights are invisible themselves - pair one with a shape that has `glow` if the source should be seen.',
    transform: true,
    props: {
      kind: p('enum', 'point', 'point = a bulb, throwing light every way from its position. spot = a cone aimed along its own -y. directional = parallel rays from far off, like the sun: only its rotation matters, not where it sits.', { options: ['point', 'spot', 'directional'] }),
      color: p('color', '#ffffff', 'Light color. Warm (#ffd9a8) reads as a lamp or a fire, cool (#cfe4ff) as daylight or a screen.'),
      intensity: p('number', 12, 'Brightness. A point or spot falls off with the square of the distance, so it wants 8-60 for a lamp a few units away; a directional light does not fall off and wants 0.5-4.', { min: 0, max: 400 }),
      distance: p('number', 0, 'point and spot: how far the light carries before it fades out entirely. 0 = no limit.', { min: 0, max: 500 }),
      angle: p('number', 40, 'spot: half-angle of the cone, in degrees.', { min: 1, max: 89 }),
      penumbra: p('number', 0.5, 'spot: how feathered the edge of the cone is, 0 = a hard rim, 1 = all falloff.', { min: 0, max: 1 }),
      castShadow: p('boolean', false, 'Let this light cast shadows. Each light that does costs another shadow pass, so give it to the one light that shapes the scene and leave the rest to fill.'),
    },
  },
  model: {
    doc: 'A textured 3D model from a GLB file inside scenes/ (list_meshes shows the files, with the clips each one carries). A mesh TRELLIS.2 built from a picture is one rigid piece: animate it as a whole, in a group that turns it around another pivot. A model built in Blender can also carry baked clips of its own, which `play` runs.',
    transform: true,
    props: {
      src: p('string', '', 'GLB file inside scenes/, e.g. "models/robot.glb".'),
      size: p('vec3', [1, 1, 1], 'Bounding size [x, y, z] the model is fitted to, centered on position. Keep the file\'s proportions to avoid stretching it.'),
      color: p('color', '#ffffff', 'Tint multiplied into the model\'s own colors; white keeps them.'),
      clip: p('string', '', 'Name of a baked animation inside the GLB (a rigged walk, a lid opening, gears turning). Empty = the model holds its rest pose. `play` sets this and runs it.'),
      clipTime: p('number', 0, 'How far into `clip` the model is posed, in the clip\'s own seconds. The pose is read from time alone, so animating this scrubs the clip; past its end it loops.', { min: 0, max: 3600 }),
      glow,
    },
  },
  image: {
    doc: 'A picture on a flat plane facing +z: a photo, a painting in its frame, a poster, a screen. Its height follows the picture\'s own proportions unless you give both sizes. It is lit like a print; `lit: false` shows its exact colors, like a screen.',
    transform: true,
    props: {
      src: p('image', '', 'The picture: a PNG, JPEG or WebP inside scenes/, e.g. "refs/mona-lisa.jpg" (list_images shows them, with their pixel sizes).'),
      width: p('number', 2, 'Width in world units.', { min: 0.01, max: 1000 }),
      height: p('number', 0, 'Height in world units. 0 keeps the picture\'s proportions.', { min: 0, max: 1000 }),
      crop: p('path2', [[0, 0], [1, 1]], 'The part of the picture to use: [[left, top], [right, bottom]] as fractions of its width and height, so [[0, 0], [1, 1]] is all of it. Crop a painting out of a photo of its gallery, or a face out of a portrait.', { interp: 'step' }),
      fit: p('enum', 'cover', 'With both width and height: "cover" fills the plane and crops the picture, "contain" shows all of it inside the plane, "stretch" distorts it to the plane.', { options: ['cover', 'contain', 'stretch'] }),
      lit: p('boolean', true, 'Lit by the scene like a printed picture. false shows its exact colors, like a screen or a projection.'),
      color: p('color', '#ffffff', 'Tint multiplied into the picture; white keeps it.'),
      roughness: p('number', 0.85, 'Surface roughness 0-1: 0.85 is matte paper or canvas, 0.2 a glossy print.', { min: 0, max: 1 }),
      glow,
    },
  },
  mosaic: {
    doc: 'A picture made of tiles: the picture sampled into cols × rows cells, each one a rounded tile colored like its pixel, facing +z. This is the image a computer stores, made physical. `pixelate` animates from the smooth picture (0) to raised, separate tiles (1). Cell (row r, column c), counted from the top left, sits at x = (c - (cols - 1) / 2) × pitch, y = ((rows - 1) / 2 - r) × pitch in the mosaic\'s own space, where pitch = width / cols; its face is at z = depth × pitch / 2 once pixelated.',
    transform: true,
    props: {
      src: p('image', '', 'The picture: a PNG, JPEG or WebP inside scenes/, e.g. "refs/mona-lisa.jpg" (list_images shows them).'),
      crop: p('path2', [[0, 0], [1, 1]], 'The part of the picture to use: [[left, top], [right, bottom]] as fractions of its width and height, so [[0, 0], [1, 1]] is all of it. Crop a painting out of a photo of its gallery, or a face out of a portrait.', { interp: 'step' }),
      cols: p('number', 24, 'Tiles across, 1-240.', { min: 1, max: 240, integer: true, interp: 'step' }),
      rows: p('number', 0, 'Tiles down, 1-240. 0 keeps the picture\'s proportions. cols × rows is at most 20000.', { min: 0, max: 240, integer: true, interp: 'step' }),
      width: p('number', 6, 'Width in world units; the height follows from rows.', { min: 0.01, max: 1000 }),
      pixelate: p('number', 1, '0 = the smooth picture; 0.5 = flat pixels; 1 = raised, separate tiles. Animate it to turn the picture into its pixels.', { min: 0, max: 1 }),
      tone: p('enum', 'color', 'Tile color: "color" is the pixel\'s color, "grey" its brightness, as a grayscale image stores it.', { options: ['color', 'grey'] }),
      values: p('boolean', false, 'Print each tile\'s brightness, 0-255, on it: dark digits on light tiles, light on dark.'),
      depth: p('number', 0.3, 'Tile thickness as a share of the pitch.', { min: 0.01, max: 3 }),
      gap: p('number', 0.08, 'Space between tiles as a share of the pitch.', { min: 0, max: 0.5 }),
      radius: p('number', 0.12, 'Corner rounding as a share of the pitch.', { min: 0, max: 0.5 }),
      hidden: p('cells', [], 'Cells left empty, as [row, col] pairs, so separate blocks can stand in for them: a row lifted out, a highlighted pixel. Up to 4096.'),
      dim: p('number', 0, 'Darkens every tile, 0-1, to push the mosaic back behind what is in front of it.', { min: 0, max: 1 }),
      roughness: p('number', 0.7, 'Surface roughness 0-1.', { min: 0, max: 1 }),
    },
  },
  group: {
    doc: 'Invisible container. Set `parent` on children to move, fade or scale them together.',
    transform: true,
    props: {},
  },
};

export type PrimitiveType = keyof typeof PRIMITIVES;

export const CAMERA_PROPS: Record<string, PropSpec> = {
  position: p('vec3', [0, 1.5, 12], 'Camera location.'),
  lookAt: p('vec3', [0, 0, 0], 'Point the camera looks at.'),
  fov: p('number', 32, 'Vertical field of view in degrees.', { min: 5, max: 120 }),
  aperture: p('number', 0, 'Depth of field, 0-1: 0 keeps everything sharp; 0.2 softens what is far from the focus; 0.6 is a shallow macro look. Blur grows with distance from the focus, relative to how far away the focus is.', { min: 0, max: 1 }),
  focus: p('anchor', null, 'What stays sharp: a point, an object id (focus follows it as it moves), or {"id", "offset"}. Left out, the camera focuses on its lookAt point. Animate it for a focus pull.'),
};

export const STAGE_DEFAULTS = {
  background: PALETTE.background,
  floor: true,
  floorY: -1.2,
  lighting: 'studio' as 'studio' | 'soft' | 'dramatic',
  aspect: '16:9' as '16:9' | '9:16' | '1:1' | '4:3',
  // Each multiplies the preset rather than replacing it, so 1 is "as the preset has it" and a scene only
  // states what it wants changed. Lifting ambient and dropping the key gives the flat, evenly lit look of
  // a low-poly interior; the opposite gives a hard-lit object on a dark stage.
  ambient: 1,
  keyLight: 1,
  shadowStrength: 1,
  exposure: 1,
  // The finish: effects applied to the rendered frame. Each starts at 0, which is off.
  ao: 0,
  shadowSoftness: 0,
  vignette: 0,
  grain: 0,
};

export const LIGHTING_PRESETS = ['studio', 'soft', 'dramatic'] as const;

/** Upper bound of each stage multiplier; every one starts at 0, which removes that contribution. */
export const STAGE_LIMITS = { ambient: 4, keyLight: 4, shadowStrength: 2, exposure: 3, ao: 1, shadowSoftness: 1, vignette: 1, grain: 1 } as const;

export const ASPECTS: Record<string, [number, number]> = { '16:9': [1280, 720], '9:16': [720, 1280], '1:1': [960, 960], '4:3': [1024, 768] };

export const EASES = ['linear', 'inQuad', 'outQuad', 'inOutQuad', 'inCubic', 'outCubic', 'inOutCubic', 'inOutSine', 'outBack', 'inOutBack', 'outBounce', 'outElastic', 'springSmooth', 'springSnappy', 'springBouncy'] as const;
export type EaseName = typeof EASES[number];

export type ParamKind = 'props' | 'number' | 'string' | 'color' | 'vec3' | 'vec3|id' | 'number|vec3' | 'enum' | 'boolean';
export interface ParamSpec { kind: ParamKind; doc: string; required?: boolean; options?: readonly string[]; default?: unknown }

export interface VerbSpec {
  doc: string;
  duration: number;
  ease: EaseName;
  target: 'required' | 'none' | 'camera' | 'two';
  /** Marker steps do not move the sequential cursor, so the next step starts at the same time. */
  marker?: boolean;
  params: Record<string, ParamSpec>;
}

export const VERBS: Record<string, VerbSpec> = {
  to: { doc: 'Animate properties to absolute values.', duration: 0.6, ease: 'inOutCubic', target: 'required', params: {
    props: { kind: 'props', doc: 'Property values to reach, e.g. {"position":[1,0,0],"color":"#e8603c"}.', required: true },
    arc: { kind: 'number|vec3', doc: 'Bulge a position change into a hop: number = height, or [x,y,z] offset at the midpoint.' },
  } },
  by: { doc: 'Animate properties relative to their current values (adds; scale multiplies).', duration: 0.6, ease: 'inOutCubic', target: 'required', params: {
    props: { kind: 'props', doc: 'Deltas, e.g. {"position":[1.1,0,0]}.', required: true },
    arc: { kind: 'number|vec3', doc: 'Hop height or midpoint offset for position.' },
  } },
  set: { doc: 'Change properties instantly (duration is always 0).', duration: 0, ease: 'linear', target: 'required', params: {
    props: { kind: 'props', doc: 'Property values.', required: true },
  } },
  move: { doc: 'Move to a point, to another object\'s current position, or by an offset.', duration: 0.7, ease: 'inOutCubic', target: 'required', params: {
    to: { kind: 'vec3|id', doc: 'Destination [x,y,z] or an object id (its position when the step starts).' },
    by: { kind: 'vec3', doc: 'Offset instead of `to`.' },
    offset: { kind: 'vec3', doc: 'Added to the destination when `to` is an object id.' },
    arc: { kind: 'number|vec3', doc: 'Hop height or midpoint offset.' },
  } },
  swap: { doc: 'Two targets exchange positions; the first hops over, the second slides in front.', duration: 0.9, ease: 'inOutCubic', target: 'two', params: {
    arc: { kind: 'number', doc: 'Hop height.', default: 1.2 },
  } },
  appear: { doc: 'Reveal the targets. An object whose first step is `appear` starts hidden automatically.', duration: 0.5, ease: 'outCubic', target: 'required', params: {
    style: { kind: 'enum', doc: 'pop = grow from nothing, fade, rise = fade in moving up, drop = fall in from above with a bounce.', options: ['pop', 'fade', 'rise', 'drop'], default: 'pop' },
  } },
  disappear: { doc: 'Hide the targets. Other properties are restored once hidden, so a later `appear` works.', duration: 0.4, ease: 'inCubic', target: 'required', params: {
    style: { kind: 'enum', doc: 'fade, shrink, or sink.', options: ['fade', 'shrink', 'sink'], default: 'fade' },
  } },
  highlight: { doc: 'Tint the targets (color + glow). Stays until `unhighlight`, unless `hold` is set.', duration: 0.3, ease: 'outCubic', target: 'required', params: {
    color: { kind: 'color', doc: 'Highlight color.', default: PALETTE.accent },
    glow: { kind: 'number', doc: 'Glow 0-1.', default: 0.25 },
    hold: { kind: 'number', doc: 'If set, return to the previous look after this many seconds.' },
  } },
  unhighlight: { doc: 'Return color and glow to the object\'s defined values.', duration: 0.3, ease: 'outCubic', target: 'required', params: {} },
  pulse: { doc: 'Briefly grow and settle back to draw attention.', duration: 0.5, ease: 'inOutSine', target: 'required', params: {
    amount: { kind: 'number', doc: 'Extra scale at the peak.', default: 0.15 },
  } },
  shake: { doc: 'Horizontal shake, e.g. for an invalid index.', duration: 0.5, ease: 'linear', target: 'required', params: {
    amount: { kind: 'number', doc: 'Amplitude in world units.', default: 0.12 },
  } },
  flip: { doc: 'Full flip around the x axis; `text` changes at the halfway point (a write).', duration: 0.8, ease: 'inOutCubic', target: 'required', params: {
    text: { kind: 'string', doc: 'New text shown after the flip.' },
  } },
  open: { doc: 'Swing locker doors open.', duration: 0.8, ease: 'inOutCubic', target: 'required', params: {} },
  close: { doc: 'Swing locker doors closed.', duration: 0.6, ease: 'inOutCubic', target: 'required', params: {} },
  draw: { doc: 'Draw arrows from start to end. An arrow whose first step is `draw` starts undrawn.', duration: 0.6, ease: 'inOutCubic', target: 'required', params: {} },
  camera: { doc: 'Move the camera. Give any of position, lookAt, fov, aperture, focus.', duration: 1.2, ease: 'inOutCubic', target: 'none', params: {
    position: { kind: 'vec3', doc: 'New camera position.' },
    lookAt: { kind: 'vec3', doc: 'New look-at point.' },
    fov: { kind: 'number', doc: 'New field of view.' },
    aperture: { kind: 'number', doc: 'New depth of field, 0-1.' },
    focus: { kind: 'vec3|id', doc: 'New focus: a point or an object id. A focus pull.' },
  } },
  orbit: { doc: 'Circle the camera around its lookAt point.', duration: 3, ease: 'inOutSine', target: 'none', params: {
    degrees: { kind: 'number', doc: 'Angle around the vertical axis; positive = counter-clockwise from above.', required: true },
  } },
  caption: { doc: 'On-screen text over the scene. Marker step: the next step starts with it. A newer caption at the same position replaces it.', duration: 2.5, ease: 'linear', target: 'none', marker: true, params: {
    text: { kind: 'string', doc: 'Caption text.', required: true },
    style: { kind: 'enum', doc: 'caption = subtitle bar, title = large heading.', options: ['caption', 'title'], default: 'caption' },
    position: { kind: 'enum', doc: 'Screen placement.', options: ['bottom', 'top', 'center'], default: 'bottom' },
  } },
  play: { doc: 'Run a model\'s own baked animation (a clip inside its GLB). `duration` is how long it runs in scene seconds, so give the clip\'s own length for natural speed, and `repeat` to loop it. Only a `model` has clips; everything else is animated with `to`, `by` and `move`.', duration: 2, ease: 'linear', target: 'required', params: {
    clip: { kind: 'string', doc: 'Clip name as the file spells it. Left out, the model\'s first clip runs.' },
    from: { kind: 'number', doc: 'Second of the clip to start at.', default: 0 },
    speed: { kind: 'number', doc: 'How much clip time passes per scene second: 2 runs it at double speed, 0.5 in slow motion, -1 backwards.', default: 1 },
  } },
  wait: { doc: 'Hold for `duration` seconds before the next sequential step.', duration: 1, ease: 'linear', target: 'none', params: {} },
  label: { doc: 'Name this moment so later steps can use it in `at`, e.g. "at": "shift+0.5". Marker step.', duration: 0, ease: 'linear', target: 'none', marker: true, params: {
    name: { kind: 'string', doc: 'Label name.', required: true },
  } },
};

export const STEP_COMMON: Record<string, ParamSpec> = {
  id: { kind: 'string', doc: 'Stable editor identifier for this step. Optional in hand-authored files.' },
  at: { kind: 'string', doc: 'When to start. Omit = when the previous step ends. Number = absolute seconds. "<" = with the previous step, "<+0.2" = 0.2s after it starts, ">" / ">+0.3" = after it ends, "+=0.5" = 0.5s after everything so far, "label" / "label+0.5".' },
  duration: { kind: 'number', doc: 'Seconds per target. Defaults per verb.' },
  ease: { kind: 'enum', doc: 'Easing curve.', options: EASES },
  target: { kind: 'string', doc: 'Object id or list of ids.' },
  stagger: { kind: 'number', doc: 'With several targets: seconds between each target starting.' },
  staggerFrom: { kind: 'enum', doc: 'Stagger order.', options: ['start', 'end', 'center'] },
  repeat: { kind: 'number', doc: 'Run the step this many times back to back, e.g. keep spinning (whole number, default 1).' },
  yoyo: { kind: 'boolean', doc: 'With repeat: every second run goes back to where the step started (bounce, swing, blink).' },
  note: { kind: 'string', doc: 'Narration cue shown in the studio timeline.' },
};

export function propsFor(type: string): Record<string, PropSpec> | undefined {
  const spec = PRIMITIVES[type];
  if (!spec) return undefined;
  return { ...(spec.transform ? TRANSFORM_PROPS : {}), ...COMMON_PROPS, ...spec.props };
}
