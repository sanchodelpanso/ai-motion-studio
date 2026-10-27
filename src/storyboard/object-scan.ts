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
