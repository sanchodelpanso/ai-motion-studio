// The things a canvas 2D look's code draws, found by parsing it, not by a model: every function in the style, in each
// shared module (read once, not in every scene that copies it) and in each scene's own code, with what it paints and
// how (shadows, corner radii, fonts, colours), who calls it, and how close its code is to every other. Copies of one
// thing land in one family: the same name, the same code with other numbers, or code mostly the same. The families are
// what the creator merges into one object each; the drawing no function holds (painted inline in draw) is what is
// left for a model to look at last. tools/objects/scan.ts writes it, renders/objects-scan/<board>/<look>.json.

/** Where code is: the look's style, a shared module, or a scene's own code (outside its copies of shared code). */
export type ScanSource = 'style' | `shared:${string}` | `scene:${string}`;

/** One function as written in one place. */
export interface ScanFunction {
  /** `${source}#${path}`, path its enclosing functions and its name joined by '>'. */
  id: string;
  name: string;
  source: ScanSource;
  /** The functions it is written inside, outermost first. */
  outer: string[];
  /** 1-based, inclusive, in the source's code as kept (a scene's lines count its copies of shared code). */
  lines: [number, number];
  params: string[];
  /** The text with its spaces evened out: the same hash is the same code. */
  hash: string;
  /** With every name of its own, number and string made alike: the same shape is the same code with other values. */
  shape: string;
  /** Canvas calls in its own body (not in functions inside it), by name: fill, stroke, fillText, roundRect… */
  canvas: Record<string, number>;
  /** It paints itself (fill, stroke, text, an image). */
  paints: boolean;
  /** It paints, itself or through what it calls. */
  draws: boolean;
  /** It casts a shadow itself (shadowBlur or shadowColor set to something seen), or calls a function that does. */
  shadow: boolean;
  /** Corner radii written as numbers in its roundRect calls. */
  radii: number[];
  /** Font sizes in px and weights written in its font strings, as written ("600 15px"). */
  fonts: string[];
  /** Colours written in it (#hex, rgb(a), hsl(a)), lower case. */
  colours: string[];
  /** Names it calls that are not canvas calls. */
  calls: string[];
  /** Scenes whose drawing reaches it. */
  scenes: string[];
}

/** Functions written the same, wherever they are written. */
export interface ScanVariant {
  hash: string;
  shape: string;
  /** Every name this code is written under. */
  names: string[];
  /** The functions that are this code. */
  functions: string[];
  /** Scenes whose drawing reaches one of them. */
  scenes: string[];
  chars: number;
  /** One of them, to read. */
  code: string;
  /** The other variants whose code is closest to this one's, most alike first (0..1, shared runs of tokens). */
  near: { hash: string; score: number }[];
  /**
   * A small drawing helper, not a thing: a polygon fill, a line, a draw nested in another function. Under 300
   * characters, of no kind its names say, painting a few times itself and calling nothing else that draws.
   */
  helper?: true;
}

/** Variants that draw one thing, by name, by shape or by most of their code: the candidates to merge into one object. */
export interface ScanFamily {
  id: string;
  /** Its most used name. */
  label: string;
  /** What kind of thing its names say it is (card, pill, chip, logo…), or '' when they do not say. */
  kind: string;
  names: string[];
  variants: string[];
  scenes: string[];
  /** How its variants differ where it shows: some with a shadow and some without, radii, fonts. */
  differs: string[];
}

/** The drawing variants whose names say they draw one kind of thing (card, pill, chip…): copies a family misses, written apart. */
export interface ScanKind { kind: string; variants: string[]; names: string[]; scenes: string[] }

/** Drawing in a scene's draw that no function holds: lines that paint, in runs. */
export interface ScanInline { scene: string; runs: [number, number][]; paints: number }

/**
 * How one function drew in one scene, from frames of the scene run with every call traced (src/storyboard/object-trace.ts).
 * Sizes are pixels of the 1600 × 900 frame; steady calls are those drawn whole, inside the frame and opaque.
 */
export interface FnTrace {
  /** Calls that painted, over the frames looked at. */
  calls: number;
  /** The middle size of its steady calls (all its calls when none was steady), and the smallest and largest. */
  size: [number, number];
  min: [number, number];
  max: [number, number];
  /** The share of its calls that cast a shadow, 0..1. */
  shadow: number;
  colours: string[];
  /** Weight and size on the frame ("600 15px"). */
  fonts: string[];
  /** Corner radii on the frame, px. */
  radii: number[];
  /** Its largest steady call: when, and where on the frame (fractions): its picture. */
  best: { t: number; box: [number, number, number, number] };
}
/** A scene's trace, for the drawing and the style it was traced on: a scene drawn since, or a new style, is traced again. */
export interface SceneTrace { at: number; style: string; error?: string; fns: Record<string, FnTrace> }
/** What the page is sent to trace a scene: its code and the style with every function marked, and what each mark is. */
export interface TraceCode { style: string; code: string; ids: string[]; at: number; styleHash: string; seconds: number; /** The scene's beats once landed, and its end, in seconds: looked at besides the even moments. */ moments: number[] }

/**
 * Variants the creator marks as one object, by the ids of their functions (so a mark holds over rescans and edits that
 * keep the names): `keep` is the function whose drawing is the standard the others are made to match. A model's
 * suggestion is a group too, until accepted or thrown away.
 */
export interface ObjectGroup {
  id: string; name: string; members: string[]; keep?: string;
  /** What it is, in a line: a model's suggestion says. */
  means?: string;
  from: 'creator' | 'model';
  status?: 'suggested';
  at: number;
  /** When its variants were made one drawing (shared code): the group is merged. */
  merged?: number;
  /**
   * The one drawing a merged group became: a function in shared code. Each scene draws it in a state of its own (its
   * options, its content): its variants are those states now, not drawings apart.
   */
  object?: string;
  /** For a group whose variants still differ, what was found and why it was not merged yet: whoever looked says. */
  why?: string;
  /**
   * The creator's call on an open group: merge (every variant made to draw as the standard, each keeping what it
   * shows) or keep (left apart, as each scene's own content).
   */
  decision?: 'merge' | 'keep';
  /** The creator's words on how to merge it: what to keep, what may change. */
  note?: string;
}

/** Where a marked group stands: merged, decided (to merge, or kept apart), or open for the creator to decide. */
export type GroupState = 'merged' | 'merge' | 'keep' | 'open';
export const groupState = (g: Pick<ObjectGroup, 'merged' | 'decision'>): GroupState => g.merged ? 'merged' : g.decision ?? 'open';
/** Drawing painted inline in a scene's draw that a model named: what it is, and the variant it is a copy of, if one. */
export interface InlineSuggestion { scene: string; lines: [number, number]; name: string; means: string; sameAs?: string }
/** The creator's marks on a look's objects: renders/objects-scan/<board>/<look>.marks.json. */
export interface ObjectMarks {
  groups: ObjectGroup[];
  /** Functions marked to leave alone: not copies of anything, nothing to merge. */
  leave: string[];
  inline: InlineSuggestion[];
  at: number;
}
export const emptyMarks = (): ObjectMarks => ({ groups: [], leave: [], inline: [], at: 0 });
/** Asking a model about what the scan and the creator left: the drawing functions in no group, and the inline drawing. */
export interface SuggestRequest { look: string; engine: import('./api.ts').ShotEngine; model: string; effort?: string }

export interface ObjectScan {
  board: string; look: string; at: number;
  /** When each scene was drawn, as scanned: a scene drawn since is out of date here. */
  sceneAt: Record<string, number>;
  /** Code that did not parse, by source, and why. */
  errors: { source: ScanSource; error: string }[];
  functions: ScanFunction[];
  variants: ScanVariant[];
  /** Families of two variants or more, biggest first. */
  families: ScanFamily[];
  /** Biggest first. */
  kinds: ScanKind[];
  inline: ScanInline[];
  /** By scene: how its functions drew, once the page has traced it. */
  trace?: Record<string, SceneTrace>;
  /** The style's hash as scanned: a trace on another style is out of date. */
  styleHash?: string;
  totals: { functions: number; drawing: number; variants: number; families: number; inlinePaints: number; chars: number };
}

/** Words in function names that say what kind of thing they draw, the first that matches from the end of a name. */
export const THING_KINDS = ['card', 'pill', 'chip', 'badge', 'logo', 'tag', 'label', 'icon', 'button', 'panel', 'window', 'screen', 'chart', 'bar', 'tower', 'building', 'block', 'tree', 'person', 'figure', 'hand', 'server', 'rack', 'laptop', 'phone', 'coin', 'page', 'doc', 'flag', 'arrow', 'bubble', 'note', 'box', 'crate', 'engine', 'gpu', 'cube', 'stamp', 'seal', 'meter', 'gauge', 'dial', 'map', 'bridge', 'boat', 'truck', 'car', 'cloud', 'grid', 'frame', 'sign', 'token'];

/** The kind of thing a function's name says it draws: 'bananaCard' is a card, 'nvidiaChip3d' a chip. */
export function kindOf(name: string): string {
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_\d]+/g, ' ').toLowerCase().split(/\s+/).filter(Boolean);
  for (let k = words.length - 1; k >= 0; k--) {
    const w = words[k].replace(/s$/, '');
    if (THING_KINDS.includes(w)) return w;
  }
  return '';
}
