// Single source of truth for the scene format. Validation, the studio inspector,
// the JSON Schema and the reference docs Claude reads are all generated from here.

export type PropKind = 'vec3' | 'vec2' | 'number' | 'color' | 'string' | 'boolean' | 'scale' | 'enum' | 'anchor';
export type Interp = 'lerp' | 'step';

export interface PropSpec {
  kind: PropKind;
  default: unknown;
  interp: Interp;
  doc: string;
  min?: number;
  max?: number;
  options?: readonly string[];
}

export interface PrimitiveSpec {
  doc: string;
  /** Whether position/rotation/scale apply. Arrows live in world space and ignore them. */
  transform: boolean;
  props: Record<string, PropSpec>;
}

const p = (kind: PropKind, def: unknown, doc: string, extra: Partial<PropSpec> = {}): PropSpec => ({
  kind, default: def, doc, interp: kind === 'string' || kind === 'boolean' || kind === 'enum' ? 'step' : 'lerp', ...extra,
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
    doc: 'Plain geometry for props and backdrops.',
    transform: true,
    props: {
      shape: p('enum', 'box', 'Geometry.', { options: ['box', 'sphere', 'cylinder', 'cone', 'capsule', 'torus', 'plane'] }),
      size: p('vec3', [1, 1, 1], 'Bounding size [x, y, z].'),
      color: p('color', '#8a93a3', 'Color.'),
      roughness: p('number', 0.6, 'Surface roughness 0-1.', { min: 0, max: 1 }),
      metalness: p('number', 0, 'Metalness 0-1.', { min: 0, max: 1 }),
      glow,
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
};

export const STAGE_DEFAULTS = {
  background: PALETTE.background,
  floor: true,
  floorY: -1.2,
  lighting: 'studio' as 'studio' | 'soft' | 'dramatic',
  aspect: '16:9' as '16:9' | '9:16' | '1:1' | '4:3',
};

export const ASPECTS: Record<string, [number, number]> = { '16:9': [1280, 720], '9:16': [720, 1280], '1:1': [960, 960], '4:3': [1024, 768] };

export const EASES = ['linear', 'inQuad', 'outQuad', 'inOutQuad', 'inCubic', 'outCubic', 'inOutCubic', 'inOutSine', 'outBack', 'inOutBack', 'outBounce', 'outElastic'] as const;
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
  camera: { doc: 'Move the camera. Give any of position, lookAt, fov.', duration: 1.2, ease: 'inOutCubic', target: 'none', params: {
    position: { kind: 'vec3', doc: 'New camera position.' },
    lookAt: { kind: 'vec3', doc: 'New look-at point.' },
    fov: { kind: 'number', doc: 'New field of view.' },
  } },
  orbit: { doc: 'Circle the camera around its lookAt point.', duration: 3, ease: 'inOutSine', target: 'none', params: {
    degrees: { kind: 'number', doc: 'Angle around the vertical axis; positive = counter-clockwise from above.', required: true },
  } },
  caption: { doc: 'On-screen text over the scene. Marker step: the next step starts with it. A newer caption at the same position replaces it.', duration: 2.5, ease: 'linear', target: 'none', marker: true, params: {
    text: { kind: 'string', doc: 'Caption text.', required: true },
    style: { kind: 'enum', doc: 'caption = subtitle bar, title = large heading.', options: ['caption', 'title'], default: 'caption' },
    position: { kind: 'enum', doc: 'Screen placement.', options: ['bottom', 'top', 'center'], default: 'bottom' },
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
