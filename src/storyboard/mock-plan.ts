// The sketch mock: a plain, cheap mock to review a plan by. Rather than drawing code, a model writes each scene as
// a small plan (objects on the frame and timed steps: show, move, highlight…), which is checked here and compiled
// into the canvas code an animatic scene is. So the player, keyframes, look tests, a restyle and the Blender runs
// take a sketched scene as they take any mock, while a fix to a label or a time needs no model at all.
//
// A compiled scene carries its plan and a small interpreter in its own code and calls nothing of the style but
// P and background: a restyle that rewrites the style still runs it.
import { beatsOf, durationOf, isPause, narrationLine, pad2, type Cue, type StoryboardDoc, type StoryScene } from './types.ts';

export const MOCK_KINDS = ['box', 'cells', 'label', 'number', 'arrow', 'group', 'icon', 'plot'] as const;
export type MockKind = typeof MOCK_KINDS[number];
export const MOCK_ICONS = ['person', 'server', 'database', 'file', 'chip', 'memory', 'cloud', 'gear', 'lock', 'network', 'clock'] as const;
export type MockIcon = typeof MOCK_ICONS[number];
export const MOCK_VERBS = ['show', 'hide', 'move', 'highlight', 'unhighlight', 'set', 'point', 'count'] as const;
export type MockVerb = typeof MOCK_VERBS[number];

/** A thing on the frame. Positions are on the 1600 × 900 frame, by centre. */
export interface MockObject {
  id: string;
  kind: MockKind;
  /** Its centre; an arrow takes its ends from `from` and `to` instead. */
  at?: [number, number];
  /** Width and height: of a box, a group, a plot, an icon; of one cell, for cells. */
  size?: [number, number];
  /** A box's label, a label's words, a group's title, an icon's or a plot's caption, an arrow's label. */
  text?: string;
  /** Cells: their values in order, each addressed as `<id>.<n>` from 0. */
  items?: string[];
  /** Cells: their index numbers under them. */
  index?: boolean;
  /** Cells: how many to a row (all in one row when left out). */
  columns?: number;
  /** A number's value. */
  value?: number;
  /** An arrow's ends: an object or a cell (`cells.2`). */
  from?: string;
  to?: string;
  icon?: MockIcon;
  /** A plot's points, x and y from 0 to 1, joined into a line when `line`. */
  points?: [number, number][];
  line?: boolean;
  /** A meaning of the colour language (its label), the only colour a mock has. */
  tone?: string;
  /** Type size of a label or a number, in px. */
  font?: number;
  /** What it stands for in the explanation ("the array's six values"): what a look depicts in its own way. */
  means?: string;
  /** The object it sits on or in by design (a badge on a box): the two may overlap. Anything else needs its own space. */
  on?: string;
}

/** [seconds into the scene, verb, target, arguments]. The target is an object, a cell (`cells.2`) or `pointer`. */
export type MockStep = [number, MockVerb, string, Record<string, unknown>?];

export interface MockScene { objects: MockObject[]; steps: MockStep[] }

const W = 1600, H = 900;
const ID = /^[a-z][a-z0-9_-]{0,31}$/;
// Text is as long as a type cue can be: a label too wide for the frame is set smaller rather than refused.
const MAX_OBJECTS = 40, MAX_STEPS = 120, MAX_TEXT = 160, MAX_CELLS = 40;
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const pair = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every(finite);
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A sketched scene's size: what it is drawn at when its plan does not say. */
function sizeOf(o: MockObject): [number, number] {
  if (o.size) return o.size;
  if (o.kind === 'cells') return [90, 90];
  if (o.kind === 'box') return [Math.min(560, Math.max(150, (o.text?.length ?? 4) * 21 + 64)), 104];
  if (o.kind === 'group') return [420, 320];
  if (o.kind === 'icon') return [110, 110];
  if (o.kind === 'plot') return [620, 380];
  const size = o.font ?? (o.kind === 'number' ? 64 : 40);
  return [Math.max(1, (o.kind === 'number' ? String(o.value ?? 0) : o.text ?? '').length) * size * 0.56, size * 1.2];
}

/** Each cell's centre relative to the object's, in order: rows of `columns`, laid out from the middle. */
function cellOffsets(o: MockObject): [number, number][] {
  const n = o.items?.length ?? 0, [w, h] = sizeOf(o), cols = Math.max(1, Math.min(n, o.columns ?? n)), rows = Math.ceil(n / cols);
  const gap = 10, rowGap = o.index ? 44 : 14;
  return Array.from({ length: n }, (_, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    return [r1((c - (cols - 1) / 2) * (w + gap)), r1((r - (rows - 1) / 2) * (h + rowGap))];
  });
}

/** The box an object takes up on the frame, its caption included. */
function bounds(o: MockObject): [number, number, number, number] | null {
  if (!o.at) return null;
  const [x, y] = o.at, [w, h] = sizeOf(o);
  if (o.kind === 'cells') {
    const offs = cellOffsets(o), xs = offs.map(([dx]) => dx), ys = offs.map(([, dy]) => dy);
    return [x + Math.min(...xs) - w / 2, y + Math.min(...ys) - h / 2, x + Math.max(...xs) + w / 2, y + Math.max(...ys) + h / 2 + (o.index ? 31 : 0)];
  }
  const caption = (o.kind === 'icon' || o.kind === 'plot') && o.text ? 46 : 0;
  return [x - w / 2, y - h / 2 - (o.kind === 'group' ? 34 : 0), x + w / 2, y + h / 2 + caption];
}

/** What a step may name: an object, a cell of one, or the pointer. */
function targetOf(plan: MockScene, ref: string): { object?: MockObject; cell?: number; pointer?: boolean } | null {
  if (ref === 'pointer') return { pointer: true };
  const [id, n] = ref.split('.');
  const object = plan.objects.find(o => o.id === id);
  if (!object) return null;
  if (n === undefined) return { object };
  const cell = Number(n);
  return object.kind === 'cells' && Number.isInteger(cell) && cell >= 0 && cell < (object.items?.length ?? 0) ? { object, cell } : null;
}

/** How a tone is drawn: a colour of the legend by its label, or one of the mock's own. */
function toneColour(tone: string | undefined, legend: StoryboardDoc['legend']): string | undefined {
  if (!tone) return undefined;
  const own = ({ accent: 'accent', highlight: 'accent', warn: 'warn', muted: 'muted' } as Record<string, string>)[tone.toLowerCase()];
  if (own) return own;
  // By its label ("Teal: RAM (on the desk)"), its name ("Teal") or what it means, whole ("RAM (on the desk)"), without
  // its aside ("RAM", "on the desk") or up to its first comma ("storage" for "storage, SSD or hard drive").
  const want = tone.toLowerCase().trim();
  return legend.find(l => toneNames(l.label).includes(want))?.color;
}

function toneNames(label: string): string[] {
  const parts = label.toLowerCase().split(/\s*[:—–]\s*/), meaning = parts.slice(1).join(': ');
  const bare = meaning.replace(/\s*\([^)]*\)\s*/g, ' ').trim(), aside = [...meaning.matchAll(/\(([^)]*)\)/g)].map(m => m[1].trim());
  return [label.toLowerCase(), parts[0], meaning, bare, bare.split(/\s*,\s*/)[0], ...aside].filter(Boolean);
}

/** The tones a mock can use, for an error that names a wrong one. */
const tonesHint = (legend: StoryboardDoc['legend']) => [...legend.map(l => l.label), 'accent', 'warn', 'muted'].join('; ');

export interface MockCheck {
  plan?: MockScene;
  errors: string[];
  warnings: string[];
  /** What to send back once and keep as issues if it stays: overlaps, things that do not say what they stand for. */
  layout: string[];
  /** What was put right without asking: a label set smaller, a thing moved back onto the frame, a move dropped. */
  fixed: string[];
}

/** A thing on the frame at some moment, as the box it takes up: a shape, or words. */
interface Placed { id: string; part: string; text: boolean; what: string; box: [number, number, number, number] }

/** About how wide a line of type is: the kit's display face is near this many em a character. */
const textWidth = (text: string, size: number, mono = false) => Math.max(1, text.length) * size * (mono ? 0.6 : 0.58);

/**
 * What is on the frame at `t`, once every step started before then has settled: shown and not hidden, moved where
 * it was moved, with the words and values it was set to. Replays the steps as the runtime plays them.
 */
function placedAt(plan: MockScene, t: number): Placed[] {
  const at = new Map(plan.objects.map(o => [o.id, o.at ? [o.at[0], o.at[1]] as [number, number] : null]));
  const shown = new Map<string, boolean>(), texts = new Map<string, string>(), values = new Map<string, number>(), moving = new Set<string>();
  for (const [st, verb, ref, args] of plan.steps) {
    const settle = verb === 'move' ? Number(args?.dur ?? 0.6) : verb === 'count' ? Number(args?.dur ?? 1) : verb === 'hide' ? 0.3 : 0.4;
    if (ref.includes('.')) continue;
    // Something moving, fading in or fading out is on its way: it is not placed until it settles.
    if (st <= t + 1e-6 && st + settle > t + 1e-6 && verb !== 'count' && verb !== 'set' && verb !== 'highlight' && verb !== 'unhighlight') moving.add(ref);
    if (st + settle > t + 1e-6) continue;
    if (verb === 'show') shown.set(ref, true);
    else if (verb === 'hide') shown.set(ref, false);
    else if (verb === 'move') at.set(ref, args!.to as [number, number]);
    else if (verb === 'count') values.set(ref, Number(args!.to));
    else if (verb === 'set') { if (typeof args?.text === 'string') texts.set(ref, args.text); else if (args?.value !== undefined) values.set(ref, Number(args.value)); }
  }
  const out: Placed[] = [], centre = (id: string) => at.get(id.split('.')[0]) ?? null;
  for (const o of plan.objects) {
    if (!shown.get(o.id) || moving.has(o.id)) continue;
    const p = at.get(o.id), [w, h] = sizeOf(o), name = `"${o.id}"`;
    if (o.kind === 'arrow') {
      const a = o.from ? centre(o.from) : null, b = o.to ? centre(o.to) : null;
      if (a && b && o.text) { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2 - 26, tw = textWidth(o.text, 24, true); out.push({ id: o.id, part: 'label', text: true, what: `${name}'s label`, box: [x - tw / 2, y - 12, x + tw / 2, y + 12] }); }
      continue;
    }
    if (!p) continue;
    const [x, y] = p;
    if (o.kind === 'group') {
      if (o.text) out.push({ id: o.id, part: 'title', text: true, what: `${name}'s title`, box: [x - w / 2 + 4, y - h / 2 - 34, x - w / 2 + 4 + textWidth(o.text, 22, true), y - h / 2 - 8] });
      continue;
    }
    if (o.kind === 'label' || o.kind === 'number') {
      const words = o.kind === 'number' ? String(values.get(o.id) ?? o.value ?? 0) : texts.get(o.id) ?? o.text ?? '', size = o.font ?? (o.kind === 'number' ? 64 : 40), tw = textWidth(words, size);
      // Type is set on its middle: capitals reach about 0.4 em above it, descenders about 0.45 em below.
      out.push({ id: o.id, part: '', text: true, what: `${name} ("${words}")`, box: [x - tw / 2, y - size * 0.4, x + tw / 2, y + size * 0.45] });
      continue;
    }
    const b = bounds({ ...o, at: p })!;
    out.push({ id: o.id, part: '', text: false, what: name, box: o.kind === 'icon' || o.kind === 'plot' ? [x - w / 2, y - h / 2, x + w / 2, y + h / 2] : b });
    // A box's own words, sized as the runtime fits them: something may sit on the box, never on these.
    const words = o.kind === 'box' ? texts.get(o.id) ?? o.text ?? '' : '';
    if (words) {
      const size = Math.max(14, Math.min(44, h * 0.46, (w - 24) / Math.max(1, words.length * 0.58))), tw = textWidth(words, size);
      out.push({ id: o.id, part: 'text', text: true, what: `${name}'s words ("${words}")`, box: [x - tw / 2, y - size * 0.4, x + tw / 2, y + size * 0.45] });
    }
    const caption = texts.get(o.id) ?? o.text;
    if ((o.kind === 'icon' || o.kind === 'plot') && caption) {
      const tw = textWidth(caption, 24, true), cy = y + h / 2 + (o.kind === 'icon' ? 26 : 30);
      out.push({ id: o.id, part: 'caption', text: true, what: `${name}'s caption`, box: [x - tw / 2, cy - 12, x + tw / 2, cy + 12] });
    }
  }
  return out;
}

/**
 * Things that overlap without being meant to, through the scene: labels, numbers, signs and shapes each need space
 * of their own, unless one sits on the other by design (`on`) or inside a group. Checked at every moment a step has
 * settled, so a label that only collides once something moves is caught too.
 */
/** The clear space, in px, between two things, and between words and anything else. */
const GAP = 2, TEXT_GAP = 8;
/** How long two things must stay too close to count: shorter is something passing through. */
const HOLD = 0.5;

export function layoutProblems(plan: MockScene, d: number): string[] {
  const times = [...new Set([...plan.steps.map(([t, verb, , args]) => t + (verb === 'move' ? Number(args?.dur ?? 0.6) : verb === 'count' ? Number(args?.dur ?? 1) : 0.45)), d - 0.05]
    .filter(t => t >= 0 && t <= d).map(t => Math.round(t * 100) / 100))].sort((a, b) => a - b);
  const on = new Map(plan.objects.map(o => [o.id, o.on]));
  const sits = (x: Placed, y: Placed) => on.get(x.id) === y.id;
  const box = (b: Placed['box']) => `x ${Math.round(b[0])}–${Math.round(b[2])}, y ${Math.round(b[1])}–${Math.round(b[3])}`;
  /** The pairs of things too close at `t`, each with how. */
  const clashes = (t: number) => {
    const out = new Map<string, string>(), placed = placedAt(plan, t);
    for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i], b = placed[j], key = [`${a.id}:${a.part}`, `${b.id}:${b.part}`].sort().join('|');
      // What sits on another thing may overlap that thing's shape, never its words.
      if (a.id === b.id || (sits(a, b) && b.part !== 'text') || (sits(b, a) && a.part !== 'text')) continue;
      // Words need clear space around them to read apart; shapes only must not touch.
      const gap = a.text || b.text ? TEXT_GAP : GAP;
      const w = Math.min(a.box[2], b.box[2]) - Math.max(a.box[0], b.box[0]) + gap, h = Math.min(a.box[3], b.box[3]) - Math.max(a.box[1], b.box[1]) + gap;
      if (w <= 0 || h <= 0) continue;
      out.set(key, `${a.what} (${box(a.box)}) ${w > gap && h > gap ? 'overlaps' : 'crowds'} ${b.what} (${box(b.box)}) from ${t.toFixed(1)} s: give each its own space${a.text || b.text ? ` (words keep ${TEXT_GAP} px clear)` : ''}, or set "on" if one is meant to sit on the other.`);
    }
    return out;
  };
  // Only what stays: a thing passing through another (arriving and leaving, or fading as it lands) is motion.
  const found = new Map<string, string>();
  for (const t of times) {
    const now = clashes(t), later = clashes(Math.min(d - 0.05, t + HOLD));
    for (const [key, why] of now) if (!found.has(key) && (later.has(key) || t >= d - HOLD)) found.set(key, why);
  }
  return [...found.values()].slice(0, 6);
}

/**
 * Puts right, in place, what a model cannot see when it places type: a label (or a number) too wide for title safe is
 * set smaller, the longest words it is ever set to included, and a thing that runs a little off the frame is moved
 * back into title safe. Each fix is said in `fixed`. What is bigger than the frame stays, to be refused.
 */
function fitToFrame(objects: MockObject[], steps: unknown[], fixed: string[]) {
  const safeW = W - 160, safeH = H - 90;
  for (const o of objects) {
    if (o.kind !== 'label' && o.kind !== 'number') continue;
    const sets = steps.flatMap(st => Array.isArray(st) && st[1] === 'set' && st[2] === o.id && st[3] && typeof st[3] === 'object' ? [(st[3] as Record<string, unknown>).text ?? (st[3] as Record<string, unknown>).value] : []);
    const longest = Math.max(...[o.kind === 'number' ? o.value : o.text, ...sets].map(v => typeof v === 'string' || finite(v) ? String(v).length : 0), 1);
    const size = o.font ?? (o.kind === 'number' ? 64 : 40);
    if (longest * size * 0.58 <= safeW) continue;
    const font = Math.max(14, Math.floor(safeW / (longest * 0.58)));
    if (font >= size) continue;
    o.font = font;
    fixed.push(`${o.id} was set at ${font} px, not ${size} px, to fit its ${longest} characters on the frame.`);
  }
  for (const o of objects) {
    if (o.kind === 'arrow' || !pair(o.at)) continue;
    const b = bounds(o);
    if (!b || (b[0] >= 0 && b[1] >= 0 && b[2] <= W && b[3] <= H) || b[2] - b[0] > safeW || b[3] - b[1] > safeH) continue;
    // Shift it the least that brings it into title safe, keeping its size.
    const dx = b[0] < 80 ? 80 - b[0] : b[2] > W - 80 ? W - 80 - b[2] : 0, dy = b[1] < 45 ? 45 - b[1] : b[3] > H - 45 ? H - 45 - b[3] : 0;
    const was = o.at;
    o.at = [r1(was[0] + dx), r1(was[1] + dy)];
    fixed.push(`${o.id} ran off the frame and was moved from [${was.join(', ')}] to [${o.at.join(', ')}].`);
  }
}

/** A model's plan for scene `scene`, checked: what stops it being drawn, and what is merely off. */
export function checkMockScene(raw: unknown, scene: StoryScene, legend: StoryboardDoc['legend']): MockCheck {
  const errors: string[] = [], warnings: string[] = [], fixed: string[] = [], d = durationOf(scene);
  const r = raw as Partial<MockScene>;
  if (!r || typeof r !== 'object' || !Array.isArray(r.objects) || !Array.isArray(r.steps)) return { errors: ['A scene is {"objects": [...], "steps": [...]}.'], warnings, layout: [], fixed: [] };
  if (!r.objects.length || r.objects.length > MAX_OBJECTS) errors.push(`Give 1 to ${MAX_OBJECTS} objects.`);
  if (r.steps.length > MAX_STEPS) errors.push(`Give at most ${MAX_STEPS} steps.`);
  const seen = new Set<string>();
  const objects: MockObject[] = [];
  r.objects.slice(0, MAX_OBJECTS).forEach((o, i) => {
    const at = `objects[${i}]${o && typeof o.id === 'string' ? ` (${o.id})` : ''}`;
    if (!o || typeof o !== 'object') return void errors.push(`${at} is not an object.`);
    if (typeof o.id !== 'string' || !ID.test(o.id) || o.id === 'pointer') return void errors.push(`${at}.id must be lowercase letters, digits, - and _, starting with a letter, and not "pointer".`);
    if (seen.has(o.id)) return void errors.push(`${at}.id is used twice.`);
    seen.add(o.id);
    if (!MOCK_KINDS.includes(o.kind)) return void errors.push(`${at}.kind must be one of ${MOCK_KINDS.join(', ')}.`);
    if (o.kind !== 'arrow' && !pair(o.at)) errors.push(`${at}.at must be [x, y] on the 1600 × 900 frame.`);
    if (o.size !== undefined && !(pair(o.size) && o.size[0] > 0 && o.size[1] > 0 && o.size[0] <= W && o.size[1] <= H)) errors.push(`${at}.size must be [width, height] in px.`);
    if (o.text !== undefined && (typeof o.text !== 'string' || o.text.length > MAX_TEXT)) errors.push(`${at}.text must be at most ${MAX_TEXT} characters.`);
    if (o.font !== undefined && !(finite(o.font) && o.font >= 14 && o.font <= 160)) errors.push(`${at}.font must be 14 to 160 px.`);
    if (o.tone !== undefined && (typeof o.tone !== 'string' || !toneColour(o.tone, legend))) errors.push(`${at}.tone "${o.tone}" is not a meaning of the colour language (${tonesHint(legend)}).`);
    if (o.kind === 'cells' && !(Array.isArray(o.items) && o.items.length && o.items.length <= MAX_CELLS && o.items.every(v => typeof v === 'string' && v.length <= 16))) errors.push(`${at}.items must be 1 to ${MAX_CELLS} cell values, each text of at most 16 characters.`);
    if (o.kind === 'cells' && o.columns !== undefined && !(Number.isInteger(o.columns) && o.columns > 0)) errors.push(`${at}.columns must be a whole number.`);
    // A box without words is a plain shape: a bar, or a line drawn as a thin one.
    if (o.kind === 'label' && !(typeof o.text === 'string' && o.text.trim())) errors.push(`${at} needs its text: a shape without words is a box.`);
    if (o.kind === 'number' && !finite(o.value)) errors.push(`${at}.value must be a number.`);
    if (o.kind === 'icon' && !MOCK_ICONS.includes(o.icon as MockIcon)) errors.push(`${at}.icon must be one of ${MOCK_ICONS.join(', ')}.`);
    if (o.kind === 'plot' && !(Array.isArray(o.points) && o.points.length >= 2 && o.points.length <= 60 && o.points.every(p => pair(p) && p.every(v => v >= 0 && v <= 1)))) errors.push(`${at}.points must be 2 to 60 [x, y] pairs, each from 0 to 1.`);
    if (o.means !== undefined && (typeof o.means !== 'string' || o.means.length > MAX_TEXT)) errors.push(`${at}.means is what it stands for, in at most ${MAX_TEXT} characters.`);
    if (o.on !== undefined && (typeof o.on !== 'string' || o.on === o.id)) errors.push(`${at}.on names another object it sits on.`);
    objects.push({ ...o } as MockObject);
  });
  const plan: MockScene = { objects, steps: [] };
  fitToFrame(objects, Array.isArray(r.steps) ? r.steps : [], fixed);
  for (const o of objects) {
    if (o.on !== undefined && !objects.some(x => x.id === o.on)) errors.push(`${o.id}.on: there is no object "${o.on}".`);
    if (o.kind === 'arrow') {
      for (const end of ['from', 'to'] as const) {
        const ref = o[end];
        const t = typeof ref === 'string' ? targetOf(plan, ref) : null;
        if (!t || t.pointer || t.object?.kind === 'arrow') errors.push(`${o.id}.${end} must name an object or a cell, as "box" or "cells.2".`);
      }
      continue;
    }
    const b = pair(o.at) ? bounds(o) : null;
    if (b && (b[0] < 0 || b[1] < 0 || b[2] > W || b[3] > H)) errors.push(`${o.id} runs off the 1600 × 900 frame (x ${Math.round(b[0])}–${Math.round(b[2])}, y ${Math.round(b[1])}–${Math.round(b[3])}): move it in or make it smaller.`);
    else if (b && (b[0] < 70 || b[1] < 35 || b[2] > W - 70 || b[3] > H - 35)) warnings.push(`${o.id} reaches outside title safe (x 80–1520, y 45–855).`);
  }

  r.steps.slice(0, MAX_STEPS).forEach((st, i) => {
    const at = `steps[${i}]`;
    if (!Array.isArray(st) || st.length < 3 || st.length > 4) return void errors.push(`${at} must be [seconds, verb, target] or [seconds, verb, target, {arguments}].`);
    const [t, verb, ref, args = {}] = st as unknown[];
    if (!finite(t) || t < 0 || t > d + 0.01) return void errors.push(`${at} is at ${String(t)} s: steps happen between 0 and ${d} s, the scene's length.`);
    if (!MOCK_VERBS.includes(verb as MockVerb)) return void errors.push(`${at}: "${String(verb)}" is not a verb (${MOCK_VERBS.join(', ')}).`);
    if (!args || typeof args !== 'object' || Array.isArray(args)) return void errors.push(`${at}: the arguments are an object.`);
    const target = typeof ref === 'string' ? targetOf(plan, ref) : null;
    if (!target) return void errors.push(`${at}: "${String(ref)}" is no object, cell or "pointer".`);
    const a = args as Record<string, unknown>, label = `${at} (${verb as string} ${ref as string})`;
    if (target.pointer && verb !== 'hide') return void errors.push(`${label}: the pointer is only hidden; point it with "point" at an object or a cell.`);
    if ((verb === 'show' || verb === 'move' || verb === 'count') && target.cell !== undefined) return void errors.push(`${label}: ${verb} takes a whole object, not a cell.`);
    if (verb === 'move' && !(pair(a.to) && a.to[0] >= 0 && a.to[0] <= W && a.to[1] >= 0 && a.to[1] <= H)) errors.push(`${label}: move needs {"to": [x, y]} on the frame.`);
    // An arrow follows its ends: moving it means nothing, so the step is dropped.
    if (verb === 'move' && target.object?.kind === 'arrow') return void fixed.push(`${label} was dropped: an arrow follows its ends; move them instead.`);
    if (verb === 'set' && !((typeof a.text === 'string' && a.text.length <= MAX_TEXT) || finite(a.value))) errors.push(`${label}: set needs {"text": "…"} or {"value": n}.`);
    if (verb === 'count' && !(target.object?.kind === 'number' && finite(a.to))) errors.push(`${label}: count needs a number object and {"to": n}.`);
    if (verb === 'highlight' && a.tone !== undefined && !(typeof a.tone === 'string' && toneColour(a.tone, legend))) errors.push(`${label}: tone "${String(a.tone)}" is not a meaning of the colour language (${tonesHint(legend)}).`);
    if (a.dur !== undefined && !(finite(a.dur) && a.dur > 0 && a.dur <= 10)) errors.push(`${label}: dur is 0 to 10 seconds.`);
    if (a.stagger !== undefined && !(finite(a.stagger) && a.stagger >= 0 && a.stagger <= 1)) errors.push(`${label}: stagger is 0 to 1 second.`);
    plan.steps.push([r1(t), verb as MockVerb, ref as string, ...(Object.keys(a).length ? [a] : [])] as MockStep);
  });
  plan.steps.sort((a, b) => a[0] - b[0]);

  const shown = new Set(plan.steps.filter(s => s[1] === 'show').map(s => s[2]));
  const never = objects.filter(o => !shown.has(o.id)).map(o => o.id);
  if (never.length) warnings.push(`Never shown, so never seen: ${never.join(', ')}.`);
  const missed = beatsOf(scene).filter(([t]) => !plan.steps.some(s => Math.abs(s[0] - t) <= 1.2)).map(([t, what]) => `${t.toFixed(1)} s ${what}`);
  if (missed.length) warnings.push(`No step lands on these beats: ${missed.slice(0, 4).join('; ')}.`);
  if (errors.length) return { errors, warnings, layout: [], fixed };
  const unsaid = objects.filter(o => o.kind !== 'arrow' && !o.means?.trim()).map(o => o.id);
  return { plan, errors, warnings, fixed, layout: [...(unsaid.length ? [`Say what each thing stands for, in "means": ${unsaid.join(', ')}.`] : []), ...layoutProblems(plan, d)] };
}

/** The style every sketched scene is drawn in: plain greys, the colour language the only colour. */
export const MOCK_STYLE = `const P = { bg: '#1B1D21', bg2: '#2B2F35', ink: '#E6E8EB', ind: '#15171A', muted: '#9AA1AA', dim: '#4E545D', shadow: '#0C0D10', deep: '#0F1013', accent: '#FFFFFF', warn: '#B9BFC7' };
const LOOK = { shadow: false, r: 10, line: null };
function background(c, s) { c.fillStyle = P.bg; c.fillRect(0, 0, W, H); }`;

/**
 * Draws a compiled plan at s: every step up to s is played in order (shows and hides fade, moves and counts ease
 * over their dur), so the scene is a pure function of s however it is scrubbed. Plain JavaScript on the kit, with
 * no backticks or template expressions: it is pasted into each scene's code.
 */
const SKETCH_RUNTIME = `function __sketch(c, s, PL) {
  const at = {};
  for (const o of PL.o) at[o.id] = { o: o, x: o.x, y: o.y, a: 0, seen: false, stag: 0, sw: o.x, sy: o.y, mt: -1, md: .6, hl: null, cells: (o.items || []).slice(), chl: {}, v: o.v, ct: -1, cf: 0, cd: 1 };
  let ptr = null;
  const col = k => !k ? null : k.charAt(0) === '#' ? k : P[k];
  // Where a thing is at time tm: its latest move eased in, a cell offset from its row.
  const posAt = (ref, tm) => {
    const parts = ref.split('.'), S = at[parts[0]];
    if (!S) return null;
    const m = S.mt >= 0 ? eio(seg(tm, S.mt, S.mt + S.md)) : 1, x = lerp(S.sw, S.x, m), y = lerp(S.sy, S.y, m);
    if (parts.length > 1) { const off = S.o.offs[Number(parts[1])]; return { x: x + off[0], y: y + off[1], w: S.o.w, h: S.o.h }; }
    return { x: x, y: y, w: S.o.w, h: S.o.h };
  };
  for (const st of PL.s) {
    const t = st[0], verb = st[1], ref = st[2], A = st[3] || {};
    if (t > s) break;
    const parts = ref.split('.'), S = at[parts[0]];
    if (verb === 'hide' && ref === 'pointer') { if (ptr) ptr.out = t; continue; }
    if (!S) continue;
    if (verb === 'show') { S.seen = true; S.st = t; S.ht = -1; S.stag = A.stagger || 0; }
    else if (verb === 'hide') { S.ht = t; }
    else if (verb === 'move') { const p = posAt(parts[0], t); S.sw = p.x; S.sy = p.y; S.x = A.to[0]; S.y = A.to[1]; S.mt = t; S.md = A.dur || .6; }
    else if (verb === 'highlight' || verb === 'unhighlight') {
      const h = { t: t, on: verb === 'highlight', col: col(A.tone) || P.accent };
      if (parts.length > 1) S.chl[parts[1]] = h; else S.hl = h;
    } else if (verb === 'set') {
      const val = A.text !== undefined ? String(A.text) : String(A.value);
      if (parts.length > 1) S.cells[Number(parts[1])] = val; else if (S.o.k === 'number' && A.value !== undefined) { S.v = A.value; S.ct = -1; } else S.o = Object.assign({}, S.o, { t: val });
    } else if (verb === 'count') { S.cf = S.v || 0; S.v = A.to; S.ct = t; S.cd = A.dur || 1; }
    else if (verb === 'point') { const p = posAt(ref, t); if (p) ptr = { from: ptr && !(ptr.out >= 0) ? ptr.to : null, to: p, t: t, out: -1 }; }
  }
  const alpha = S => !S.seen ? 0 : S.ht >= 0 ? 1 - seg(s, S.ht, S.ht + .3) : eout(seg(s, S.st, S.st + .4));
  const glow = h => !h ? 0 : h.on ? seg(s, h.t, h.t + .25) : 1 - seg(s, h.t, h.t + .25);
  const ring = (x, y, w, h, k, colr) => { if (k <= 0) return; c.save(); c.globalAlpha *= k; c.strokeStyle = colr; c.lineWidth = 5; rr(c, x - w / 2 - 9, y - h / 2 - 9, w + 18, h + 18, 14); c.stroke(); c.restore(); };
  const fit = (text, w, h, max) => Math.max(14, Math.min(max, h * .46, (w - 24) / Math.max(1, String(text).length * .58)));
  const words = (text, x, y, size, colr, a, mono) => { if (a <= 0 || text === undefined || text === null || text === '') return; c.save(); c.globalAlpha *= a; c.fillStyle = colr; c.font = (mono ? FM : FD)(size, mono ? 500 : 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(text), x, y); c.restore(); };
  const icon = (name, x, y, w, h, colr) => {
    const u = Math.min(w, h) / 100;
    c.save(); c.translate(x, y); c.scale(u, u); c.strokeStyle = colr; c.fillStyle = colr; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round';
    if (name === 'person') { c.beginPath(); c.arc(0, -22, 16, 0, Math.PI * 2); c.fill(); rr(c, -26, 2, 52, 40, 18); c.fill(); }
    else if (name === 'server') { for (const k of [-28, 0, 28]) { rr(c, -40, k - 11, 80, 22, 6); c.stroke(); c.beginPath(); c.arc(26, k, 4, 0, Math.PI * 2); c.fill(); } }
    else if (name === 'database') { c.beginPath(); c.ellipse(0, -30, 36, 12, 0, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(-36, -30); c.lineTo(-36, 30); c.ellipse(0, 30, 36, 12, 0, Math.PI, 0, true); c.lineTo(36, -30); c.stroke(); c.beginPath(); c.ellipse(0, 0, 36, 12, 0, 0, Math.PI); c.stroke(); }
    else if (name === 'file') { c.beginPath(); c.moveTo(-28, -40); c.lineTo(12, -40); c.lineTo(30, -22); c.lineTo(30, 40); c.lineTo(-28, 40); c.closePath(); c.stroke(); for (const k of [-6, 10, 26]) { c.beginPath(); c.moveTo(-16, k); c.lineTo(18, k); c.stroke(); } }
    else if (name === 'chip') { rr(c, -28, -28, 56, 56, 6); c.stroke(); for (const k of [-16, 0, 16]) { c.beginPath(); c.moveTo(k, -28); c.lineTo(k, -42); c.moveTo(k, 28); c.lineTo(k, 42); c.moveTo(-28, k); c.lineTo(-42, k); c.moveTo(28, k); c.lineTo(42, k); c.stroke(); } }
    else if (name === 'memory') { rr(c, -46, -20, 92, 40, 6); c.stroke(); for (const k of [-27, -9, 9, 27]) { c.fillRect(k - 6, -10, 12, 20); } }
    else if (name === 'cloud') { c.beginPath(); c.arc(-18, 6, 20, Math.PI * .5, Math.PI * 1.5); c.arc(4, -10, 24, Math.PI, Math.PI * 1.9); c.arc(26, 8, 18, Math.PI * 1.5, Math.PI * .5); c.closePath(); c.stroke(); }
    else if (name === 'gear') { c.beginPath(); for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2, r = k % 2 ? 30 : 40; c.lineTo(Math.cos(an) * r, Math.sin(an) * r); } c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, 11, 0, Math.PI * 2); c.stroke(); }
    else if (name === 'lock') { c.beginPath(); c.arc(0, -12, 18, Math.PI, 0); c.stroke(); rr(c, -28, -12, 56, 44, 8); c.fill(); }
    else if (name === 'network') { const n = [[0, -30], [-32, 24], [32, 24]]; c.beginPath(); c.moveTo(n[0][0], n[0][1]); c.lineTo(n[1][0], n[1][1]); c.lineTo(n[2][0], n[2][1]); c.closePath(); c.stroke(); for (const p of n) { c.beginPath(); c.arc(p[0], p[1], 11, 0, Math.PI * 2); c.fill(); } }
    else if (name === 'clock') { c.beginPath(); c.arc(0, 0, 38, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -24); c.moveTo(0, 0); c.lineTo(17, 8); c.stroke(); }
    c.restore();
  };
  const order = o => o.k === 'group' ? 0 : o.k === 'plot' ? 1 : o.k === 'arrow' ? 3 : 2;
  const drawn = PL.o.slice().sort((p, q) => order(p) - order(q));
  for (const o of drawn) {
    const S = at[o.id], a = alpha(S);
    if (a <= 0) continue;
    const p = posAt(o.id, s), x = p.x, y = p.y, w = o.w, h = o.h, ink = col(o.col) || P.ink, k = glow(S.hl), hc = S.hl ? S.hl.col : P.accent;
    if (o.k === 'group') {
      c.save(); c.globalAlpha *= a; c.setLineDash([14, 10]); c.strokeStyle = col(o.col) || P.dim; c.lineWidth = 3; rr(c, x - w / 2, y - h / 2, w, h, 14); c.stroke(); c.restore();
      if (S.o.t) { c.save(); c.globalAlpha *= a; c.fillStyle = P.muted; c.font = FM(22, 500); c.textAlign = 'left'; c.textBaseline = 'bottom'; c.fillText(String(S.o.t), x - w / 2 + 4, y - h / 2 - 8); c.restore(); }
      ring(x, y, w, h, k * a, hc);
    } else if (o.k === 'box') {
      box(c, x, y, w, h, { fill: col(o.col) || P.bg2, label: null, a: a, shadow: false });
      words(S.o.t, x, y, fit(S.o.t, w, h, 44), o.col ? P.ind : P.ink, a);
      ring(x, y, w, h, k * a, hc);
    } else if (o.k === 'cells') {
      S.cells.forEach((v, i) => {
        const off = o.offs[i], cx = x + off[0], cy = y + off[1], ca = S.stag ? a * eout(seg(s, S.st + i * S.stag, S.st + i * S.stag + .3)) : a, hh = S.chl[i], ck = glow(hh);
        if (ca <= 0) return;
        box(c, cx, cy, w, h, { fill: col(o.col) || P.bg2, a: ca, shadow: false });
        if (ck > 0) box(c, cx, cy, w, h, { fill: hh.col, a: ca * ck, shadow: false });
        words(v, cx, cy, fit(v, w, h, 40), ck > .5 || o.col ? P.ind : P.ink, ca);
        if (o.index) words(i, cx, cy + h / 2 + 22, 20, P.muted, ca, true);
      });
      const gap = o.index ? 44 : 14;
      ring(x, y, o.cols * w + (o.cols - 1) * 10, o.rows * h + (o.rows - 1) * gap, k * a, hc);
    } else if (o.k === 'label') {
      words(S.o.t, x, y, o.f || 40, ink, a);
      if (k > 0) { c.save(); c.globalAlpha *= a * k; c.fillStyle = hc; c.fillRect(x - w / 2, y + h / 2 - 2, w, 5); c.restore(); }
    } else if (o.k === 'number') {
      const v = S.ct >= 0 ? Math.round(lerp(S.cf, S.v, eio(seg(s, S.ct, S.ct + S.cd)))) : S.v;
      words(v, x, y, o.f || 64, ink, a);
      ring(x, y, w, h, k * a, hc);
    } else if (o.k === 'icon') {
      c.save(); c.globalAlpha *= a; icon(o.icon, x, y, w, h, ink); c.restore();
      if (S.o.t) words(S.o.t, x, y + h / 2 + 26, 24, P.muted, a, true);
      ring(x, y, w, h, k * a, hc);
    } else if (o.k === 'plot') {
      const L = x - w / 2, T = y - h / 2, n = o.pts.length, shown = Math.max(1, Math.ceil(n * eout(seg(s, S.st, S.st + .9))));
      c.save(); c.globalAlpha *= a; c.strokeStyle = P.dim; c.lineWidth = 4; c.beginPath(); c.moveTo(L, T); c.lineTo(L, T + h); c.lineTo(L + w, T + h); c.stroke();
      const px = q => [L + q[0] * w, T + h - q[1] * h];
      if (o.line) { c.strokeStyle = ink; c.lineWidth = 5; c.beginPath(); o.pts.slice(0, shown).forEach((q, i) => { const m = px(q); if (i) c.lineTo(m[0], m[1]); else c.moveTo(m[0], m[1]); }); c.stroke(); }
      for (const q of o.pts.slice(0, shown)) { const m = px(q); dot(c, m[0], m[1], 8, { fill: ink, shadow: false }); }
      c.restore();
      if (S.o.t) words(S.o.t, x, T + h + 30, 24, P.muted, a, true);
      ring(x, y, w, h, k * a, hc);
    } else if (o.k === 'arrow') {
      const A = posAt(o.from, s), B = posAt(o.to, s);
      if (!A || !B) continue;
      // From the edge of one thing to the edge of the other, not centre to centre.
      const edge = (P0, Q) => { const dx = Q.x - P0.x, dy = Q.y - P0.y, kx = Math.abs(dx) > 1e-6 ? (P0.w / 2 + 12) / Math.abs(dx) : Infinity, ky = Math.abs(dy) > 1e-6 ? (P0.h / 2 + 12) / Math.abs(dy) : Infinity, f = Math.min(kx, ky, .45); return [P0.x + dx * f, P0.y + dy * f]; };
      const e0 = edge(A, B), e1 = edge(B, A), drawnOn = eout(seg(s, S.st, S.st + .5));
      c.save(); c.globalAlpha *= a; arrow(c, e0[0], e0[1], e1[0], e1[1], drawnOn, { col: k > 0 ? hc : (col(o.col) || P.muted), lw: 6 }); c.restore();
      if (S.o.t && drawnOn >= 1) words(S.o.t, (e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2 - 26, 24, P.muted, a, true);
    }
  }
  if (ptr) {
    const pa = ptr.out >= 0 ? 1 - seg(s, ptr.out, ptr.out + .3) : eout(seg(s, ptr.t, ptr.t + .3));
    const pe = eio(seg(s, ptr.t, ptr.t + .4)), from = ptr.from || ptr.to;
    const px = lerp(from.x, ptr.to.x, pe), py = lerp(from.y - from.h / 2, ptr.to.y - ptr.to.h / 2, pe) - 22;
    if (pa > 0) { c.save(); c.globalAlpha *= pa; c.fillStyle = P.accent; c.beginPath(); c.moveTo(px, py); c.lineTo(px - 16, py - 26); c.lineTo(px + 16, py - 26); c.closePath(); c.fill(); c.restore(); }
  }
}`;

/** The plan as the runtime reads it: sizes, cell offsets and colours worked out, steps in order. */
function resolved(plan: MockScene, legend: StoryboardDoc['legend']) {
  return {
    o: plan.objects.map(o => {
      const [w, h] = sizeOf(o), offs = o.kind === 'cells' ? cellOffsets(o) : undefined;
      return {
        id: o.id, k: o.kind, x: o.at?.[0] ?? 0, y: o.at?.[1] ?? 0, w: r1(w), h: r1(h),
        ...(o.text !== undefined && { t: o.text }), ...(o.items && { items: o.items }),
        ...(offs && { offs, cols: Math.max(1, Math.min(offs.length, o.columns ?? offs.length)), rows: Math.ceil(offs.length / Math.max(1, Math.min(offs.length, o.columns ?? offs.length))) }),
        ...(o.index && { index: true }), ...(o.value !== undefined && { v: o.value }), ...(o.from && { from: o.from, to: o.to }),
        ...(o.icon && { icon: o.icon }), ...(o.points && { pts: o.points, line: !!o.line }), ...(o.font && { f: o.font }),
        ...(toneColour(o.tone, legend) && { col: toneColour(o.tone, legend) }),
      };
    }),
    s: plan.steps.map(([t, verb, target, args]) => {
      const tone = typeof args?.tone === 'string' ? toneColour(args.tone, legend) : undefined;
      return [t, verb, target, ...(args ? [{ ...args, ...(tone && { tone }) }] : [])];
    }),
  };
}

/** A checked plan as a scene of the animatic: its draw(c, s, d), the same code for the same plan. */
export function compileMockScene(plan: MockScene, legend: StoryboardDoc['legend']): string {
  return `// Sketched from its mock plan (src/storyboard/mock-plan.ts): change the plan, not this code.
const PLAN = ${JSON.stringify(resolved(plan, legend))};
${SKETCH_RUNTIME}
function draw(c, s, d) { __sketch(c, s, PLAN); }`;
}

const fnv = (text: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
};
const timed = (cues: Cue[]) => cues.map(([t, what]) => [t, what]);

/**
 * What a scene's sketch depends on, as a short hash: when it changes, the sketch is drawn again. The words and the
 * timed cues, not the ids, anchors, links or pause reasons, which change nothing the sketch shows.
 */
export function contentHash(scene: StoryScene): string {
  return fnv(JSON.stringify([scene.title, scene.narration.map(n => isPause(n) ? [n.pause] : n.say), timed(beatsOf(scene)), timed(scene.type ?? []), scene.onScreen, durationOf(scene), scene.composition, scene.focus ?? null, ...(scene.keep?.length ? [scene.keep] : [])]));
}

/**
 * The same parts by name, kept with a drawing so what changed in the scene since can be shown field by field (the
 * hash only says that something did). Narration as its words, a pause as "[pause]".
 */
export function contentParts(scene: StoryScene): Record<string, unknown> {
  return {
    title: scene.title, narration: scene.narration.map(n => isPause(n) ? `[${n.pause}]` : n.say), beats: timed(beatsOf(scene)), type: timed(scene.type ?? []),
    onScreen: scene.onScreen, duration: durationOf(scene), composition: scene.composition, focus: scene.focus ?? null, keep: scene.keep ?? [],
  };
}

/** contentHash as it was before narration parts had ids, for moving saved hashes onto the upgraded scene (upgrade.ts). */
export function legacyContentHash(scene: StoryScene): string {
  return fnv(JSON.stringify([scene.title, scene.narration, beatsOf(scene), scene.type ?? [], scene.onScreen, durationOf(scene), scene.composition, scene.focus, ...(scene.keep?.length ? [scene.keep] : [])]));
}


export const MOCK_SYSTEM = `You block out explainer videos as plain mocks. For each scene of a storyboard you write a small plan of what is on screen and when it changes, as JSON. A fixed renderer draws it in neutral greys on a 1600 × 900 frame; you never write drawing code. The mock exists so the creator can check the explanation: what is where, what the eye is drawn to, and that every event lands with the words about it. It is not the final look.

THE FRAME
- 1600 × 900, origin top left, positions are centres. Keep everything inside title safe: x 80–1520, y 45–855.
- Leave room: things should not overlap unless one sits inside another (cells inside a group).

OBJECTS (each has an id: lowercase letters, digits, - and _, and "means": what it stands for in the explanation, in a few words, such as "the array's six values" or "the index being read". A look produced later depicts each thing its own way from this.)
- box: {"id", "kind": "box", "means", "at": [x, y], "text"?, "size"?: [w, h]}: a labelled box (default about 104 high, as wide as its text). Without "text" it is a plain shape: a line or a bar is a thin box, such as "size": [1200, 6].
- cells: {"id", "kind": "cells", "means", "at": [x, y], "items": ["7", "3", …], "index"?: true, "columns"?: n, "size"?: [w, h] of one cell}: a row (or grid) of cells; "index" numbers them from 0 underneath. Each cell is a target of its own: "cells.0", "cells.1", …
- label: {"id", "kind": "label", "means", "at": [x, y], "text", "font"?: px}: words on their own: a name, a formula, a key term.
- number: {"id", "kind": "number", "means", "at": [x, y], "value", "font"?: px}: a number that can count.
- arrow: {"id", "kind": "arrow", "from": "id or cells.n", "to": "id or cells.n", "text"?}: drawn between two things, and follows them when they move. Never move an arrow: move its ends.
- group: {"id", "kind": "group", "means", "at": [x, y], "size": [w, h], "text"?}: a dashed frame around things that belong together, titled.
- icon: {"id", "kind": "icon", "means", "at": [x, y], "icon": one of ${MOCK_ICONS.join(', ')}, "text"?: caption, "size"?: [w, h]}.
- plot: {"id", "kind": "plot", "means", "at": [x, y], "size": [w, h], "points": [[x, y], …] from 0 to 1, "line"?: true, "text"?: caption}.
- "tone": a meaning of the colour language, by its colour's name ("Amber"), to colour a thing that carries that meaning. Nothing else has colour.

STEPS: [seconds into the scene, verb, target, {arguments}?], in time order
- show: fades an object in. Every object appears only when shown. Cells can come one by one: {"stagger": 0.1}.
- hide: fades it out. ["t", "hide", "pointer"] hides the pointer.
- move: {"to": [x, y], "dur"?: seconds}: slides an object there.
- highlight / unhighlight: rings an object or lights a cell, {"tone"?} to light it in a meaning's colour.
- set: {"text": "…"} or {"value": n}: changes a label, a box's text, a number or a cell's value.
- point: moves the pointer (a marker above things) onto an object or a cell.
- count: {"to": n, "dur"?: seconds}: counts a number to n.

LAYOUT
- Type is about 0.58 × its font size wide per character: 40 characters at 40 px is about 930 px. Set a long label smaller ("font") so it fits title safe; never shorten the words of a type cue.
- Every label, number and sign has clear space of its own, and so does every shape: nothing overlaps anything else unless it is meant to sit on it. Then say so on the thing that sits: "on": "<id of what it sits on>" (a badge on a box, a value on a plot). Things inside a group need no "on".
- Space is checked as the scene plays, at every moment things have settled. Something passing through (a request that flies into a box and on, or fades as it arrives) is motion, not an overlap; something that stays where another thing is, is. Overlaps are sent back.

HOW TO BLOCK A SCENE
- Follow the storyboard: a beat at 3.0 s is a step at 3.0 s. Type cues are labels shown at their time, in their exact words and letter case.
- Show what the narration talks about as it talks about it, and point attention at one thing at a time.
- A stretch with no steps is a hold: use holds where the viewer needs to read or think. Nothing moves for decoration.
- Things that carry on into the next scene keep their id, position and size there.
- Use only what the storyboard says is on screen; add no new content. What a scene must keep is listed with it: keep all of it.`;

/** The request for some scenes' plans: each scene's beats, type and narration, and the scenes around them. */
export function mockPrompt(doc: StoryboardDoc, ids: string[], direction?: string): string {
  const cues = (list: Cue[] | undefined) => (list ?? []).map(([t, what]) => `  - ${t.toFixed(1)} s ${what}`).join('\n');
  const one = (s: StoryScene) => {
    const i = doc.scenes.indexOf(s), beats = beatsOf(s);
    return [
      `## Scene ${pad2(i + 1)} "${s.id}": ${s.title} (${durationOf(s)} s)`,
      `Narration: ${narrationLine(s.narration)}`,
      beats.length ? `Beats:\n${cues(beats)}` : `Visuals:\n${s.visuals.map(v => `  - ${v}`).join('\n')}`,
      s.type?.length ? `Type on screen:\n${cues(s.type)}` : s.onScreen.length ? `Type on screen: ${s.onScreen.map(t => `"${t}"`).join(', ')}` : '',
      s.keep?.length ? `Must keep:\n${s.keep.map(k => `  - ${k}`).join('\n')}` : '',
      s.composition ? `Composition: ${s.composition}` : '',
      s.focus ? `The eye lands at ${Math.round(s.focus[0] * 1600)}, ${Math.round(s.focus[1] * 900)}.` : '',
    ].filter(Boolean).join('\n');
  };
  const wanted = doc.scenes.filter(s => ids.includes(s.id));
  // A scene sketched on its own sees its neighbours' plans, so what carries over keeps its place.
  const around = ids.length === 1 ? [doc.scenes[doc.scenes.findIndex(s => s.id === ids[0]) - 1], doc.scenes[doc.scenes.findIndex(s => s.id === ids[0]) + 1]].filter((s): s is StoryScene => !!s && !!doc.mockPlan?.scenes[s.id]) : [];
  return [
    `# ${doc.title}`,
    doc.legend.length ? `## Colour language (the tones)\n${doc.legend.map(l => `- ${l.label}`).join('\n')}` : '## Colour language\nNone: use no tones.',
    doc.production?.continuity?.length ? `## Continuity\n${doc.production.continuity.map(c => `- ${c}`).join('\n')}` : '',
    ...wanted.map(one),
    around.length ? `## Neighbouring scenes as sketched (for continuity)\n${around.map(s => `"${s.id}": ${JSON.stringify(doc.mockPlan!.scenes[s.id].plan)}`).join('\n')}` : '',
    direction?.trim() ? `## The creator asks\n${direction.trim()}` : '',
    `## Reply\nOne JSON object, nothing else: {"scenes": {${wanted.map(s => `"${s.id}": {"objects": [...], "steps": [...]}`).join(', ')}}}`,
  ].filter(Boolean).join('\n\n');
}

/** The repair turn: what was wrong with which scenes. */
export const mockRepairPrompt = (problems: Record<string, string[]>) =>
  `Some scenes could not be drawn:\n${Object.entries(problems).map(([id, errors]) => `- "${id}": ${errors.slice(0, 6).join(' ')}`).join('\n')}\n\nReply with those scenes corrected, as one JSON object {"scenes": {…}}, nothing else.`;
