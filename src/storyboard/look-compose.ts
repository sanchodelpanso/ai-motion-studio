// Combining a video's 2D looks by role: one look's ground, another's things, another's type and another's motion,
// together in every frame. Nothing is written by a model: the composed style is assembled from the looks' own styles,
// and the result is an ordinary 2D look, played, exported and drawn on by later runs like any other.
//
// The things look's style runs as it is, at the top, so every scene drawn in it runs unchanged on the composition.
// Each other look runs in a closure of its own, with its own copy of the kit, so it reads its own P and LOOK and
// draws exactly as it does in its own try. The roles are then handed over on top: the ground's background, overlay
// and ground colours, the type look's tag() and faces, the motion look's appear, vanish, focus and flow. A function
// declared later replaces one of the same name, and P and LOOK are objects, so they are changed in place.
import { ANIMATIC_KIT } from './animatic.ts';
import type { Look2D, Look2DScene } from './types.ts';

export const COMPOSE_ROLES = ['ground', 'things', 'type', 'motion'] as const;
export type ComposeRole = typeof COMPOSE_ROLES[number];
/** Which of the board's 2D looks plays each role, by id. */
export type Composition = Record<ComposeRole, string>;

export const ROLE_LABEL: Record<ComposeRole, { label: string; what: string }> = {
  ground: { label: 'Ground', what: 'the background, the finish over every frame (grain, paper tooth) and the paper colour' },
  things: { label: 'Things', what: 'every object, character and diagram, the palette and the colour meanings; its drawn scenes are carried over' },
  type: { label: 'Type', what: 'labels as tag() writes them, and the faces every word is set in' },
  motion: { label: 'Motion', what: 'how things come on and go, how the eye is pointed, and how things link (appear, vanish, focus, flow)' },
};

/**
 * P's keys that belong to the ground: only the paper, so a thing knocked out to P.bg matches it. The rest (deep,
 * shadow, bg2) stay the things look's: looks use them as inks and card fills.
 */
const GROUND_KEYS = ['bg'];
/** LOOK's keys for the faces. */
const FACE_KEYS = ['font', 'weight', 'mono'];
const MOTION = ['appear', 'vanish', 'focus', 'flow'];
/**
 * The things style with its own declarations of the names handed to other looks renamed (__own_<name>), so the
 * composition declares them once, falls back to the things look's own where the other look lacks one, and the things
 * look's helpers that call them (a card that tags itself) get the handed-over one.
 */
function clearHanded(style: string, names: string[]): string {
  return names.reduce((s, name) => s
    .replace(new RegExp(`^((?:const|let|var)\\s+)${name}(\\s*=)`, 'gm'), `$1__own_${name}$2`)
    .replace(new RegExp(`^function(\\s+)${name}(\\s*\\()`, 'gm'), `function$1__own_${name}$2`), style);
}

const indent = (code: string) => code.split('\n').map(l => (l ? `  ${l}` : l)).join('\n');

/** Whether a style declares `name` at its top level. */
const declares = (style: string, name: string) => new RegExp(`^(?:function\\s+${name}\\s*\\(|(?:const|let|var)\\s+${name}\\s*=)`, 'm').test(style);

/**
 * One look in its own closure: its kit and style, and what the composition takes from it. Only what its style
 * declares is taken: a name it lacks would be found outside the closure, in the composition itself.
 */
function closure(name: string, look: Look2D): string {
  const take = ['P', 'LOOK', 'background', 'overlay', 'tag', ...MOTION].filter(k => declares(look.style, k));
  return [
    `// ${look.name}, in a closure of its own: it draws with its own kit, P and LOOK.`,
    `const ${name} = (function () {`,
    indent(ANIMATIC_KIT),
    indent(look.style),
    `  return { ${take.map(k => `${k}: __pick(() => ${k})`).join(', ')} };`,
    '})();',
  ].join('\n');
}

/** Errors in a composition: every role played by a drawn canvas look of the board, and at least two looks. */
export function compositionErrors(looks: Look2D[], roles: Partial<Composition>): string[] {
  const errors: string[] = [];
  for (const role of COMPOSE_ROLES) {
    const id = roles[role], look = id ? looks.find(l => l.id === id) : undefined;
    if (!id) errors.push(`Choose a look for ${ROLE_LABEL[role].label.toLowerCase()}.`);
    else if (!look) errors.push(`The look for ${ROLE_LABEL[role].label.toLowerCase()} is gone from this storyboard. Reload the page.`);
    else if (look.graph || !look.style.trim()) errors.push(`${look.name} is drawn as a scene graph: only looks drawn as canvas code can be combined.`);
  }
  if (!errors.length && new Set(COMPOSE_ROLES.map(r => roles[r])).size < 2) errors.push('Choose at least two different looks: one look in every role is that look.');
  return errors;
}

/** The composed style: the things look's style, the other looks in closures, and each role handed to its look. */
export function composeStyle(looks: Look2D[], roles: Composition): string {
  const of = (role: ComposeRole) => looks.find(l => l.id === roles[role])!;
  const things = of('things');
  // One closure per other look, however many roles it plays.
  const others = [...new Set(COMPOSE_ROLES.map(r => roles[r]))].filter(id => id !== things.id);
  const ref = (role: ComposeRole) => roles[role] === things.id ? null : `__look${others.indexOf(roles[role])}`;
  const ground = ref('ground'), type = ref('type'), motion = ref('motion');
  const handed = [...(ground ? ['background', 'overlay'] : []), ...(type ? ['tag'] : []), ...(motion ? MOTION : [])];
  // The other look's, else the things look's own (renamed above), else nothing.
  const forward = (from: string, name: string, args: string) =>
    `function ${name}(${args}) { const f = ${from}.${name} || (typeof __own_${name} === 'function' ? __own_${name} : null); return f ? f.apply(this, arguments) : undefined; }`;
  return [
    `// Combined by role: ground ${of('ground').name}, things ${things.name}, type ${of('type').name}, motion ${of('motion').name}.`,
    `// ${things.name}'s style is below as it is; the other looks follow, each in a closure, and the roles are handed over at the end.`,
    clearHanded(things.style, handed),
    '',
    '// ---- Combined by role ----',
    'const __pick = f => { try { return f(); } catch (e) { return undefined; } };',
    ...others.map((id, i) => closure(`__look${i}`, looks.find(l => l.id === id)!)),
    ground ? [
      `// Ground: ${of('ground').name}.`,
      `for (const k of ${JSON.stringify(GROUND_KEYS)}) if (${ground}.P && ${ground}.P[k]) P[k] = ${ground}.P[k];`,
      `function background(c, s) { return ${ground}.background ? ${ground}.background(c, s) : (c.fillStyle = P.bg, c.fillRect(0, 0, W, H)); }`,
      // The finish belongs to the ground: a ground without one leaves the frame without one.
      `function overlay(c, s) { if (${ground}.overlay) ${ground}.overlay(c, s); }`,
    ].join('\n') : '',
    type ? [
      `// Type: ${of('type').name}.`,
      `if (typeof LOOK === 'object' && LOOK && ${type}.LOOK) for (const k of ${JSON.stringify(FACE_KEYS)}) if (${type}.LOOK[k] !== undefined) LOOK[k] = ${type}.LOOK[k];`,
      `// tag(c, text, x, y, o = {}): a label as ${of('type').name} writes it.`,
      forward(type, 'tag', 'c, text, x, y, o = {}'),
    ].join('\n') : '',
    motion ? [
      `// Motion: ${of('motion').name}.`,
      `// appear(s, t, d) → {a, sc, p}: how a thing comes on.`,
      forward(motion, 'appear', 's, t, d'),
      `// vanish(s, t, d) → {a, sc, p}: how a thing goes.`,
      forward(motion, 'vanish', 's, t, d'),
      `// focus(c, x, y, w, h, p): how the eye is pointed at a thing.`,
      forward(motion, 'focus', 'c, x, y, w, h, p'),
      `// flow(c, x0, y0, x1, y1, p, o = {}): something travelling or linking from one thing to another.`,
      forward(motion, 'flow', 'c, x0, y0, x1, y1, p, o = {}'),
    ].join('\n') : '',
  ].filter(Boolean).join('\n');
}

const NOTES_EACH = 1200;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** The composed look's words: which look plays which role, then each look's own art direction. */
export function composeNotes(looks: Look2D[], roles: Composition): string {
  const of = (role: ComposeRole) => looks.find(l => l.id === roles[role])!;
  const ids = [...new Set([roles.things, ...COMPOSE_ROLES.map(r => roles[r])])];
  return [
    'Combined from this video\'s 2D looks, each in its own role, in every frame:',
    ...COMPOSE_ROLES.map(r => `- ${ROLE_LABEL[r].label} (${ROLE_LABEL[r].what}): ${of(r).name}`),
    'The style\'s helpers already draw each part in its own look: draw every scene with them, and never redraw a part in another look\'s manner.',
    ...ids.map(id => {
      const l = looks.find(x => x.id === id)!, plays = COMPOSE_ROLES.filter(r => roles[r] === id).map(r => ROLE_LABEL[r].label.toLowerCase());
      return `## ${l.name} (${plays.join(', ')})\n${clip(l.notes.trim() || 'No words: its style is the look.', NOTES_EACH)}`;
    }),
  ].join('\n\n');
}

/** The composed look's name: the things look first, then the others. */
export function composeName(looks: Look2D[], roles: Composition): string {
  const ids = [...new Set([roles.things, ...COMPOSE_ROLES.map(r => roles[r])])];
  return clip(ids.map(id => looks.find(l => l.id === id)!.name).join(' × '), 80);
}

/** The things look's scenes as the composition takes them: the drawing only, without its history. */
export function carriedScenes(things: Look2D, at: number): Record<string, Look2DScene> {
  return Object.fromEntries(Object.entries(things.scenes).map(([id, s]) => [id, {
    code: s.code, hash: s.hash, at, ...(s.connected && { connected: true }), ...(s.drawnFor && { drawnFor: s.drawnFor }),
  }]));
}

/** The composed look, without its id: the caller checks the style and the scenes in the sandbox before keeping it. */
export function composeLook(looks: Look2D[], roles: Composition, at = Date.now()): Omit<Look2D, 'id'> {
  const things = looks.find(l => l.id === roles.things)!;
  const refs = [...new Set([things, ...COMPOSE_ROLES.map(r => looks.find(l => l.id === roles[r])!)].flatMap(l => l.refs))].slice(0, 8);
  return {
    name: composeName(looks, roles),
    notes: composeNotes(looks, roles),
    refs,
    ...(things.spec && { spec: things.spec }),
    ...(things.staging && { staging: things.staging }),
    ...(things.direction && { direction: things.direction }),
    ...(things.made && { made: things.made }),
    style: composeStyle(looks, roles),
    scenes: carriedScenes(things, at),
    composed: { roles, at },
    at, engine: 'composed', model: 'by role',
  };
}
