// The objects scan (src/storyboard/object-scan.ts): a canvas look's code parsed (rolldown's parser, which Vite brings), every
// function in it described from its syntax, and the copies of one thing put in one family. No model reads anything:
// the same code scans the same. A scene is parsed without its copies of shared code (blank lines in their place, so
// its lines stay the lines of the scene as kept); each shared module is parsed once, on its own.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseAst } from 'rolldown/parseAst';
import { kindOf, type ObjectScan, type ScanFamily, type ScanFunction, type ScanInline, type ScanKind, type ScanSource, type ScanVariant, type SceneTrace, type TraceCode } from '../../src/storyboard/object-scan.ts';
import { isGraphCode } from '../../src/sg/look.ts';
import { sharedCopies, sharedIn } from '../../src/storyboard/shared-code.ts';
import { durationOf, keyMoments, type Look2D, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { RENDERS_DIR } from '../paths.ts';
import { readStoryboard, storyboardPath } from '../storyboard-store.ts';
import { fail } from '../http.ts';

const SCANS_DIR = path.join(RENDERS_DIR, 'objects-scan');
const scanFile = (board: string, look: string) => {
  storyboardPath(board);
  if (!/^[\w-]{1,80}$/.test(look)) throw fail(400, `Invalid look "${look}".`);
  return path.join(SCANS_DIR, board, `${look}.json`);
};

export async function readScan(board: string, look: string): Promise<ObjectScan | null> {
  try { return JSON.parse(await readFile(scanFile(board, look), 'utf8')) as ObjectScan; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
}

/** Scan the look (the board's own 2D look when none is named) and keep the scan. */
export async function runScan(board: string, lookId?: string): Promise<ObjectScan> {
  const doc = await readStoryboard(board), id = lookId || doc.look2d || doc.looks2d?.[0]?.id, look = doc.looks2d?.find(l => l.id === id);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  const scan = scanLook(doc, look), was = await readScan(board, look.id);
  // The traces of scenes not drawn since, on the same style, still hold.
  const held = Object.entries(was?.trace ?? {}).filter(([id, t]) => t.at === look.scenes[id]?.at && t.style === scan.styleHash);
  if (held.length) scan.trace = Object.fromEntries(held);
  const run = writing.then(() => keep(board, look.id, scan));
  writing = run.catch(() => undefined);
  await run;
  return scan;
}

/** Calls on the context that paint. */
const PAINT = new Set(['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'drawImage', 'putImageData']);
/** Calls on the context counted in a function's canvas use. */
const CANVAS = new Set([...PAINT, 'beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'bezierCurveTo', 'quadraticCurveTo',
  'save', 'restore', 'translate', 'rotate', 'scale', 'setTransform', 'transform', 'resetTransform', 'clip', 'createLinearGradient', 'createRadialGradient', 'createPattern', 'setLineDash', 'measureText']);
const COLOUR = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/gi;
const FONT = /(?:\b(\d00|bold|normal|italic)\s+)?(\d+(?:\.\d+)?)px\b/g;
/** Runs of this many tokens are what two functions' code is compared by. */
const SHINGLE = 5;
/** Code this alike (shared runs of tokens over all of either's) is one thing written twice. */
const SAME_THING = 0.6;
/** Under one name, code this alike is one thing: a name alone (draw, f, top) joins nothing. */
const SAME_NAME = 0.2;
const NEAR_AT = 0.3, NEAR_MAX = 5;
/** A drawing function shorter than this, of no kind and calling nothing that draws, is a helper (scan-ts `helper`). */
const HELPER_CHARS = 300;

/** refs: every name its own body calls or reads, the calls and the functions it hands on (to forEach, as an option). */
interface Raw { fn: ScanFunction; shingles: Uint32Array; chars: number; text: string; paintLines: number[]; refs: string[] }

const fnv = (s: string) => { let h = 0x811c9dc5; for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 0x01000193); } return h >>> 0; };
const hex = (s: string) => fnv(s).toString(16).padStart(8, '0') + fnv(`~${s}`).toString(16).padStart(8, '0');

/** An ESTree node as rolldown's parser gives it. */
interface Node { type: string; start: number; end: number; [key: string]: unknown }
const isNode = (v: unknown): v is Node => !!v && typeof (v as Node).type === 'string';
/** Its child nodes, in source order. */
function kids(n: Node): Node[] {
  const out: Node[] = [];
  for (const k in n) {
    if (k === 'type' || k === 'start' || k === 'end') continue;
    const v = n[k];
    if (Array.isArray(v)) { for (const x of v) if (isNode(x)) out.push(x); } else if (isNode(v)) out.push(v);
  }
  return out;
}
/** The code's syntax; positions are the string's (UTF-16), as code.slice wants them. */
const parse = (code: string) => parseAst(code, { lang: 'js' }) as unknown as Node;
const FN = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
const keyName = (k: unknown) => isNode(k) ? (k.type === 'Identifier' ? k.name as string : k.type === 'Literal' && typeof k.value === 'string' ? k.value : undefined) : undefined;
const prop = (n: Node) => n.type === 'MemberExpression' && !n.computed ? keyName(n.property) : undefined;

/**
 * A named function the node declares: `function f`, `const f = () =>`, a method, or one in a table of them (`const
 * ICONS = { gpu: (c) => … }`). One in an object handed to a call (`card(c, x, y, { draw: (c) => … })`, a draw list's
 * `{ f: () => … }`) is the drawing of the function it is written in, not a thing of its own.
 */
function declared(n: Node, up: Node[]): { name: string; fn: Node } | null {
  if (n.type === 'FunctionDeclaration' && isNode(n.id)) return { name: n.id.name as string, fn: n };
  if (n.type === 'VariableDeclarator' && isNode(n.init) && FN.has(n.init.type)) { const name = keyName(n.id); return name ? { name, fn: n.init } : null; }
  if (n.type === 'MethodDefinition' && isNode(n.value)) { const name = keyName(n.key); return name ? { name, fn: n.value } : null; }
  if (n.type === 'Property' && isNode(n.value) && FN.has(n.value.type)) {
    let k = up.length - 1;
    while (k > 0 && (up[k].type === 'ObjectExpression' || up[k].type === 'Property')) k--;
    const name = keyName(n.key);
    return name && up[k]?.type === 'VariableDeclarator' ? { name, fn: n.value } : null;
  }
  return null;
}

/** The code as a run of tokens with its own names, numbers and strings made alike; property names (c.roundRect, .shadowBlur) are kept. */
function tokens(node: Node): string[] {
  const out: string[] = [];
  const at = (n: Node) => {
    switch (n.type) {
      case 'Identifier': out.push('I'); return;
      case 'Literal': out.push(typeof n.value === 'number' ? 'N' : typeof n.value === 'string' ? 'S' : String(n.value)); return;
      case 'TemplateElement': out.push('S'); return;
      case 'MemberExpression': if (!n.computed) { at(n.object as Node); out.push(`.${keyName(n.property)}`); return; } break;
      case 'BinaryExpression': case 'LogicalExpression': case 'AssignmentExpression': case 'UnaryExpression': case 'UpdateExpression': out.push(`${n.type[0]}${n.operator as string}`); break;
      default: out.push(n.type);
    }
    for (const k of kids(n)) at(k);
  };
  at(node);
  return out;
}

function shinglesOf(toks: string[]): Uint32Array {
  const set = new Set<number>();
  for (let k = 0; k + SHINGLE <= toks.length; k++) set.add(fnv(toks.slice(k, k + SHINGLE).join(' ')));
  return Uint32Array.from(set).sort();
}
function jaccard(a: Uint32Array, b: Uint32Array): number {
  if (!a.length || !b.length) return 0;
  let i = 0, j = 0, both = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { both++; i++; j++; } else if (a[i] < b[j]) i++; else j++; }
  return both / (a.length + b.length - both);
}

/** What a value set to shadowBlur or shadowColor casts: a literal 0 or a clear colour casts nothing; anything else may. */
function casts(p: string, value: unknown): boolean {
  if (!isNode(value) || value.type !== 'Literal') return true;
  if (p === 'shadowBlur') return value.value !== 0;
  return !(typeof value.value === 'string' && /^(transparent|rgba\([^)]*,\s*0\)|#0000|#00000000)$/i.test(value.value.trim()));
}

interface Found { id: string; name: string; outer: string[]; source: ScanSource; node: Node; fn: Node }
/** The named functions in parsed code, in order, each with its id: `sourceAt` says whose code a position is in. */
function functionsIn(program: Node, sourceAt: (pos: number) => ScanSource): Found[] {
  const found: Omit<Found, 'id'>[] = [], up: Node[] = [];
  const visit = (n: Node, outer: string[]) => {
    const d = declared(n, up);
    up.push(n);
    if (d) { found.push({ ...d, outer, node: n, source: sourceAt(n.start) }); for (const k of kids(d.fn)) visit(k, [...outer, d.name]); }
    else for (const k of kids(n)) visit(k, outer);
    up.pop();
  };
  visit(program, []);
  // Two functions of one name in one place (in two branches) keep apart.
  const seen = new Map<string, number>();
  return found.map(f => {
    const key = `${f.source}#${[...f.outer, f.name].join('>')}`, n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    return { ...f, id: n > 1 ? `${key}~${n}` : key };
  });
}

/** Every named function in one source's code, described from its own body. */
function collect(code: string, source: ScanSource, errors: ObjectScan['errors']): Raw[] {
  let program: Node;
  try { program = parse(code); }
  catch (e) { errors.push({ source, error: (e as Error).message.split('\n').slice(0, 3).join(' ') }); return []; }
  const starts = [0];
  for (let k = code.indexOf('\n'); k >= 0; k = code.indexOf('\n', k + 1)) starts.push(k + 1);
  const line = (pos: number) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= pos) lo = mid; else hi = mid - 1; } return lo + 1; };

  const found = functionsIn(program, () => source);
  const named = new Set<Node>(found.map(f => f.fn));

  return found.map(({ id, name, outer, node, fn }) => {
    const canvas: Record<string, number> = {}, calls = new Set<string>(), refs = new Set<string>(), radii: number[] = [], fonts = new Set<string>(), colours = new Set<string>(), paintLines: number[] = [];
    let shadowOwn = false;
    const strings = (s: string) => {
      for (const m of s.matchAll(COLOUR)) colours.add(m[0].toLowerCase().replace(/\s+/g, ''));
      for (const m of s.matchAll(FONT)) fonts.add(m[1] ? `${m[1]} ${m[2]}px` : `${m[2]}px`);
    };
    // Its own body: what functions inside it do is theirs, but a callback it passes (forEach, map) is its own drawing.
    const walk = (n: Node, parent?: Node) => {
      if (n !== fn && named.has(n)) return;
      if (n.type === 'CallExpression') {
        const callee = n.callee as Node, op = prop(callee), args = n.arguments as Node[];
        if (op && CANVAS.has(op)) {
          canvas[op] = (canvas[op] ?? 0) + 1;
          if (PAINT.has(op)) paintLines.push(line(n.start));
          const r = op === 'roundRect' ? args[4] : undefined;
          if (r?.type === 'Literal' && typeof r.value === 'number') radii.push(r.value);
          else if (r?.type === 'ArrayExpression') for (const e of r.elements as Node[]) if (e?.type === 'Literal' && typeof e.value === 'number') radii.push(e.value);
        } else if (callee.type === 'Identifier') calls.add(callee.name as string);
        else if (op) calls.add(op);
      } else if (n.type === 'AssignmentExpression' && n.operator === '=') {
        const p = prop(n.left as Node);
        if ((p === 'shadowBlur' || p === 'shadowColor') && casts(p, n.right)) shadowOwn = true;
      } else if (n.type === 'Property') {
        const p = keyName(n.key);
        if ((p === 'shadowBlur' || p === 'shadowColor') && casts(p, n.value)) shadowOwn = true;
      } else if (n.type === 'Literal' && typeof n.value === 'string') strings(n.value);
      else if (n.type === 'TemplateElement') strings(String((n.value as { raw: string }).raw));
      // A function handed on as a value: an argument, an option, an item of a list.
      else if (n.type === 'Identifier' && parent && (parent.type === 'Property' && parent.value === n || parent.type === 'ArrayExpression' || parent.type === 'CallExpression' && parent.callee !== n)) refs.add(n.name as string);
      if (n.type === 'MemberExpression' && !n.computed) return walk(n.object as Node, n);
      if (n.type === 'Property' && !n.computed && !n.shorthand) return walk(n.value as Node, n);
      for (const k of kids(n)) walk(k, n);
    };
    for (const k of kids(fn)) walk(k, fn);
    const text = code.slice(node.start, node.end), toks = tokens(node);
    const scanned: ScanFunction = {
      id, name, source, outer, lines: [line(node.start), line(node.end)],
      params: (fn.params as Node[]).map(p => code.slice(p.start, p.end)), hash: hex(text.replace(/\s+/g, ' ').trim()), shape: hex(toks.join(' ')),
      canvas, paints: paintLines.length > 0, draws: false, shadow: shadowOwn,
      radii: [...new Set(radii)].sort((a, b) => a - b), fonts: [...fonts].sort(), colours: [...colours].sort(), calls: [...calls].sort(), scenes: [],
    };
    for (const c of calls) refs.add(c);
    return { fn: scanned, shingles: shinglesOf(toks), chars: text.length, text, paintLines, refs: [...refs] };
  });
}

/** The scene's code with its copies of shared code blanked to as many lines: its own code, on its own lines. */
const withoutCopies = (code: string) => {
  let out = '', at = 0;
  for (const c of sharedCopies(code)) { out += code.slice(at, c.start) + '\n'.repeat(code.slice(c.start, c.end).split('\n').length - 1); at = c.end; }
  return out + code.slice(at);
};

/** Paint lines in runs: lines this close are one run. */
function runsOf(lines: number[], gap = 3): [number, number][] {
  const out: [number, number][] = [];
  for (const l of [...new Set(lines)].sort((a, b) => a - b)) {
    const last = out.at(-1);
    if (last && l - last[1] <= gap) last[1] = l; else out.push([l, l]);
  }
  return out;
}

export function scanLook(doc: StoryboardDoc, look: Look2D): ObjectScan {
  const errors: ObjectScan['errors'] = [], raws: Raw[] = [];
  raws.push(...collect(look.style ?? '', 'style', errors));
  for (const [id, s] of Object.entries(look.shared ?? {})) raws.push(...collect(s.code, `shared:${id}`, errors));
  // The video's scenes: a drawing the look keeps of a scene no longer in the video is not read.
  const sceneIds = doc.scenes.map(s => s.id).filter(id => look.scenes[id]);
  // A scene drawn as a scene graph is a graph, not canvas code: it has no functions to read.
  for (const id of sceneIds) if (!isGraphCode(look.scenes[id].code ?? '')) raws.push(...collect(withoutCopies(look.scenes[id].code ?? ''), `scene:${id}`, errors));

  // Names resolve as the code runs: a function written inside the caller or around it first, then the top level of
  // the scene's own code, of the shared code it carries, and of the style (all one script when a scene is drawn).
  // Written twice in one place, the later one is the one that runs (as a function declaration does).
  const at = new Map<string, Raw>();
  for (const r of raws) at.set(`${r.fn.source}|${r.fn.outer.join('>')}|${r.fn.name}`, r);
  const top = (source: string, name: string) => at.get(`${source}||${name}`);
  const lexical = (r: Raw, name: string) => {
    const around = [...r.fn.outer, r.fn.name];
    for (let k = around.length; k > 0; k--) { const f = at.get(`${r.fn.source}|${around.slice(0, k).join('>')}|${name}`); if (f) return f; }
    return undefined;
  };
  const sharedIds = Object.keys(look.shared ?? {});
  const sceneShared = new Map(sceneIds.map(id => [id, sharedIn(look.scenes[id].code ?? '')]));
  /** In scene `scene`; with none, as any scene might (its source first, then the style, then any shared code). */
  const resolve = (r: Raw, name: string, scene?: string): Raw | undefined => lexical(r, name) ?? (scene
    ? top(`scene:${scene}`, name) ?? sceneShared.get(scene)!.map(s => top(`shared:${s}`, name)).find(Boolean) ?? top('style', name)
    : top(r.fn.source, name) ?? top('style', name) ?? sharedIds.map(s => top(`shared:${s}`, name)).find(Boolean));
  const linked = (r: Raw, scene?: string) => r.refs.map(n => resolve(r, n, scene)).filter((x): x is Raw => !!x && x !== r);

  // Drawing and shadows carry up to every caller.
  const callees = new Map<Raw, Raw[]>(raws.map(r => [r, linked(r)]));
  for (const r of raws) r.fn.draws = r.fn.paints;
  for (let changed = true; changed;) {
    changed = false;
    for (const r of raws) for (const c of callees.get(r)!) {
      if (c.fn.draws && !r.fn.draws) { r.fn.draws = true; changed = true; }
      if (c.fn.shadow && !r.fn.shadow) { r.fn.shadow = true; changed = true; }
    }
  }

  // What each scene's draw reaches.
  const entries = new Set<Raw>(), inline: ScanInline[] = [];
  for (const id of sceneIds) {
    const draw = top(`scene:${id}`, 'draw');
    if (!draw) continue;
    entries.add(draw);
    if (draw.paintLines.length) inline.push({ scene: id, runs: runsOf(draw.paintLines), paints: draw.paintLines.length });
    const seen = new Set<Raw>([draw]), todo = [draw];
    while (todo.length) for (const c of linked(todo.pop()!, id)) if (!seen.has(c)) { seen.add(c); todo.push(c); }
    for (const r of seen) r.fn.scenes.push(id);
  }

  // Variants: the same code, wherever it is written. A scene's draw is the scene, not a thing; one written above it
  // is an old drawing that never runs.
  const byHash = new Map<string, Raw[]>();
  for (const r of raws) if (!entries.has(r) && !(r.fn.name === 'draw' && !r.fn.outer.length && r.fn.source.startsWith('scene:'))) byHash.set(r.fn.hash, [...(byHash.get(r.fn.hash) ?? []), r]);
  /** A small drawing helper: a nested draw, or a few paints of its own in a short function of no kind, calling nothing that draws. */
  const helper = (r: Raw) => (r.fn.name === 'draw' && r.fn.outer.length > 0) || (r.chars < HELPER_CHARS && !kindOf(r.fn.name)
    && r.paintLines.length <= 4 && !callees.get(r)!.some(c => c.fn.draws));
  const variants: (ScanVariant & { raws: Raw[] })[] = [...byHash.values()].map(rs => ({
    hash: rs[0].fn.hash, shape: rs[0].fn.shape, names: [...new Set(rs.map(r => r.fn.name))], functions: rs.map(r => r.fn.id),
    scenes: [...new Set(rs.flatMap(r => r.fn.scenes))], chars: rs[0].chars, code: rs[0].text, near: [], raws: rs, ...(helper(rs[0]) && { helper: true as const }),
  }));
  const drawing = variants.filter(v => v.raws.some(r => r.fn.draws));
  for (let i = 0; i < drawing.length; i++) for (let j = i + 1; j < drawing.length; j++) {
    const a = drawing[i], b = drawing[j], score = jaccard(a.raws[0].shingles, b.raws[0].shingles);
    if (score < NEAR_AT) continue;
    a.near.push({ hash: b.hash, score }); b.near.push({ hash: a.hash, score });
  }
  for (const v of drawing) v.near = v.near.sort((x, y) => y.score - x.score).slice(0, NEAR_MAX).map(n => ({ hash: n.hash, score: Math.round(n.score * 100) / 100 }));

  // Families: variants joined by a name, a shape, or most of their code.
  const parent = new Map<string, string>(drawing.map(v => [v.hash, v.hash]));
  const root = (h: string): string => { const p = parent.get(h)!; if (p === h) return h; const r = root(p); parent.set(h, r); return r; };
  const join = (a: string, b: string) => { const ra = root(a), rb = root(b); if (ra !== rb) parent.set(rb, ra); };
  const firstBy = new Map<string, string>(), named = new Map<string, typeof drawing>();
  for (const v of drawing) {
    const f = firstBy.get(v.shape);
    if (f) join(f, v.hash); else firstBy.set(v.shape, v.hash);
    for (const n of v.names) named.set(n, [...(named.get(n) ?? []), v]);
  }
  for (const vs of named.values()) for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++)
    if (jaccard(vs[i].raws[0].shingles, vs[j].raws[0].shingles) >= SAME_NAME) join(vs[i].hash, vs[j].hash);
  for (const v of drawing) for (const n of v.near) if (n.score >= SAME_THING) join(v.hash, n.hash);
  const groups = new Map<string, typeof drawing>();
  for (const v of drawing) groups.set(root(v.hash), [...(groups.get(root(v.hash)) ?? []), v]);

  const families: ScanFamily[] = [...groups.values()].filter(g => g.length > 1).map(g => {
    const weight = new Map<string, number>();
    for (const v of g) for (const n of v.names) weight.set(n, (weight.get(n) ?? 0) + 1 + v.scenes.length);
    const names = [...weight.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n), label = names[0];
    const kinds = names.map(kindOf).filter(Boolean);
    const fns = g.map(v => v.raws[0].fn), differs: string[] = [];
    const shadowed = fns.filter(f => f.shadow).length;
    if (shadowed && shadowed < fns.length) differs.push(`shadow in ${shadowed} of ${fns.length}`);
    const radii = [...new Set(fns.map(f => f.radii.join('/')).filter(Boolean))];
    if (radii.length > 1) differs.push(`radii ${radii.join(', ')}`);
    const fonts = [...new Set(fns.map(f => f.fonts.join(' + ')).filter(Boolean))];
    if (fonts.length > 1) differs.push(`fonts ${fonts.join(' | ')}`);
    const params = [...new Set(fns.map(f => f.params.length))];
    if (params.length > 1) differs.push(`takes ${params.sort((a, b) => a - b).join(' or ')} arguments`);
    return {
      id: hex(g.map(v => v.hash).sort().join()).slice(0, 12), label, kind: kindOf(label) || kinds[0] || '', names, variants: g.map(v => v.hash),
      scenes: [...new Set(g.flatMap(v => v.scenes))], differs,
    };
  }).sort((a, b) => b.variants.length - a.variants.length || b.scenes.length - a.scenes.length);

  // By kind: what the names say they draw, across families and the variants in none.
  const byKind = new Map<string, typeof drawing>();
  for (const v of drawing) { const k = v.names.map(kindOf).find(Boolean); if (k) byKind.set(k, [...(byKind.get(k) ?? []), v]); }
  const kinds: ScanKind[] = [...byKind.entries()].map(([kind, vs]) => ({ kind, variants: vs.map(v => v.hash), names: [...new Set(vs.flatMap(v => v.names))], scenes: [...new Set(vs.flatMap(v => v.scenes))] }))
    .sort((a, b) => b.variants.length - a.variants.length);

  const functions = raws.map(r => r.fn);
  return {
    board: doc.id, look: look.id, at: Date.now(), styleHash: hex(look.style ?? ''),
    sceneAt: Object.fromEntries(sceneIds.map(id => [id, look.scenes[id].at])), errors, functions,
    variants: variants.map(({ raws: _, ...v }) => v), families, kinds, inline,
    totals: {
      functions: functions.length, drawing: functions.filter(f => f.draws).length, variants: variants.length, families: families.length,
      inlinePaints: inline.reduce((n, i) => n + i.paints, 0), chars: variants.reduce((n, v) => n + v.chars, 0),
    },
  };
}

/**
 * A scene's code and the style it runs on, with every named function marked for the page to trace
 * (src/storyboard/object-trace.ts): each call opens a span numbered as its function's id in `ids` and closes it as the
 * function returns. Only spans are added, on the lines the code had: it draws the same. Code that does not parse is
 * sent as it is, untraced.
 */
export function instrumentScene(doc: StoryboardDoc, look: Look2D, scene: string): TraceCode {
  const code = look.scenes[scene]?.code, sc = doc.scenes.find(s => s.id === scene);
  if (!sc) throw fail(404, `No scene "${scene}" on this storyboard.`);
  if (!code?.trim() || isGraphCode(code)) throw fail(404, `No canvas drawing of the scene "${scene}" in this look.`);
  const ids: string[] = [], copies = sharedCopies(code).filter(c => !c.folded);
  const style = instrumented(look.style ?? '', () => 'style', ids);
  const marked = instrumented(code, pos => { const c = copies.find(c => pos > c.start && pos < c.end); return c ? `shared:${c.id}` : `scene:${scene}`; }, ids);
  const seconds = durationOf(sc);
  return { style, code: marked, ids, at: look.scenes[scene].at, styleHash: hex(look.style ?? ''), seconds, moments: keyMoments(sc, 16).map(f => Math.round(f * seconds * 100) / 100) };
}

/** The marked code of a scene of the board's look, for the page to trace. */
export async function traceCode(board: string, lookId: string, scene: string): Promise<TraceCode> {
  const doc = await readStoryboard(board), look = doc.looks2d?.find(l => l.id === lookId);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  return instrumentScene(doc, look, scene);
}

let writing: Promise<unknown> = Promise.resolve();
/** Keep a scene's trace in the look's scan, for the drawing and style it was traced on. */
export function saveTrace(board: string, look: string, scene: string, trace: SceneTrace): Promise<void> {
  const run = writing.then(async () => {
    const scan = await readScan(board, look);
    if (!scan) throw fail(409, 'Scan the code before tracing it.');
    scan.trace = { ...scan.trace, [scene]: trace };
    await keep(board, look, scan);
  });
  writing = run.catch(() => undefined);
  return run;
}

async function keep(board: string, look: string, scan: ObjectScan) {
  const file = scanFile(board, look), tmp = `${file}.${process.pid}.tmp`;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(tmp, `${JSON.stringify(scan)}\n`);
  await rename(tmp, file);
}

function instrumented(code: string, sourceAt: (pos: number) => ScanSource, ids: string[]): string {
  let program: Node;
  try { program = parse(code); } catch { return code; }
  // At one place, what closes comes before what opens, the innermost closing first and the outermost opening first.
  const edits: { at: number; key: number; text: string }[] = [];
  for (const f of functionsIn(program, sourceAt)) {
    const k = ids.push(f.id) - 1, body = f.fn.body as Node, depth = f.outer.length;
    if (body.type === 'BlockStatement' && body.end - body.start === 2) edits.push({ at: body.start + 1, key: 5e5, text: `const __ot=__in(${k});try{}finally{__out(__ot)}` });
    else if (body.type === 'BlockStatement') {
      edits.push({ at: body.start + 1, key: 1e6 + depth, text: `const __ot=__in(${k});try{` }, { at: body.end - 1, key: 1e3 - depth, text: '}finally{__out(__ot)}' });
    } else {
      // An arrow's expression (its brackets are not in it): run in an arrow of its own, inside the span.
      edits.push({ at: body.start, key: 1e6 + depth, text: `__run(${k},()=>(` }, { at: body.end, key: 1e3 - depth, text: '))' });
    }
  }
  edits.sort((a, b) => a.at - b.at || a.key - b.key);
  let out = '', at = 0;
  for (const e of edits) { out += code.slice(at, e.at) + e.text; at = e.at; }
  return out + code.slice(at);
}
