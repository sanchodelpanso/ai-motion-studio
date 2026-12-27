// A video's design rules (look/rules.json, 2026-11-18): the rulebook every part, every fix and every review follows.
// The creator kept seeing the same inconsistencies come back after fixes: boxes rounded in one place and square in the
// next, a colour meaning two things, near copies of one colour, a board left too small so one tag hangs outside it.
// The rules existed as prose (a video's decisions), but each fix read them anew and typed its own colour and radius:
// the RAM and C++ reviews of 2026-11-18 found parts with the coral typed by hand nine times, four creams and three pinks
// a few points apart, and a red and a green of their own beside the palette's. So the rules name what the code must use
// (palette names for colours, the look's helpers and radii for shapes) and the scan here lists every part that does not.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { MotionDoc } from '../../src/mg/types.ts';
import { projectDir } from './store.ts';

/** A colour's role: one meaning, drawn by its palette name (P.<palette>), never typed as hex. */
export interface ColourRole { role: string; palette: string; means: string; glows?: boolean; also?: string[] }
/** A kind of shape: drawn by the look's helper, with its corner radius in the part's own units. */
export interface ShapeKind { kind: string; helper?: string; radius?: number; means: string }
/** Type by role: its size in the frame, and the least it may be. */
export interface TypeRole { role: string; px?: number; min?: number; means: string }
export interface DesignRules {
  about?: string;
  colours: ColourRole[];
  shapes: ShapeKind[];
  type?: TypeRole[];
  /** onBoard: whatever a scene explains lies on its board; when it does not fit, the board grows to the frame. */
  layout?: { onBoard?: boolean; rules?: string[] };
  rules: string[];
  /** Limits of the composition measures for this video, over tools/motion/compose.ts LIMITS (same names). */
  limits?: Partial<Record<string, number>>;
  /** One meaning per symbol: a node of `type` whose params[`param`] is `value` must carry `means` (its node's means). */
  symbols?: { type: string; param?: string; value?: string | number | boolean; means: string }[];
}

const rulesFile = (board: string) => path.join(projectDir(board), 'look', 'rules.json');

/** The video's rules, or null when it has none yet. */
export async function readRules(board: string): Promise<DesignRules | null> {
  try {
    const r = JSON.parse(await readFile(rulesFile(board), 'utf8')) as DesignRules & Record<string, unknown>;
    // a rulebook written as prose sections (colour, material, type, staging: lists of sentences) has none of the
    // structured lists: they read as empty, and its sections are told as they are (rulesText)
    return { ...r, colours: Array.isArray(r.colours) ? r.colours : [], shapes: Array.isArray(r.shapes) ? r.shapes : [], rules: Array.isArray(r.rules) ? r.rules : [] };
  } catch { return null; }
}

/** The video's palette: its look's turn (look/patch.json), name → hex. */
export const paletteOf = (motion: MotionDoc | null): Record<string, string> => ({ ...(motion?.lookPatch?.palette ?? {}) });

/** Sections written as lists of sentences (a prose rulebook): each under its name, as written. */
const STRUCTURED = new Set(['about', 'colours', 'shapes', 'layout', 'rules', 'limits', 'symbols']);
function prose(r: DesignRules): string[] {
  return Object.entries(r).flatMap(([k, v]) => !STRUCTURED.has(k) && Array.isArray(v) && !(k === 'type' && typeof v[0] !== 'string') && v.every(x => typeof x === 'string') && v.length
    ? [`${k.toUpperCase()}:`, ...(v as string[]).map(x => `- ${x}`)] : []);
}

/** The rules as an agent reads them: each colour with its hex and meaning, each shape with its helper, the rules. */
export function rulesText(r: DesignRules, palette: Record<string, string>): string {
  const hex = (n: string) => palette[n] ? ` ${palette[n]}` : '';
  return [
    r.about ?? '',
    ...prose(r),
    ...(r.colours?.length ? ['COLOURS, one meaning each, drawn by their palette name (P.<name>), never typed as hex; a colour not here is not used:'] : []),
    ...(r.colours ?? []).map(c => `- P.${c.palette}${hex(c.palette)}: ${c.means}${c.glows ? ' (glows)' : ''}${c.also?.length ? `; with ${c.also.map(a => `P.${a}${hex(a)}`).join(', ')}` : ''}`),
    ...(r.shapes?.length ? ['SHAPES, each kind drawn one way, by the look\'s helper:'] : []),
    ...(r.shapes ?? []).map(s => `- ${s.kind}: ${s.means}${s.helper ? `; ${s.helper}` : ''}${s.radius !== undefined ? `; corner radius ${s.radius}` : ''}`),
    ...(r.type?.length && typeof r.type[0] !== 'string' ? ['TYPE by role, one size per role:', ...r.type.map(t => `- ${t.role}: ${t.means}${t.px ? `; ${t.px} px in the frame` : ''}${t.min ? `, never under ${t.min} px` : ''}`)] : []),
    ...(r.layout ? ['LAYOUT:', ...(r.layout.onBoard ? ['- Whatever a scene explains lies on its board; when it does not all fit, the board grows to fill the frame. Never one piece hanging outside a board that has room or could grow.'] : []), ...(r.layout.rules ?? []).map(x => `- ${x}`)] : []),
    ...(r.symbols?.length ? ['SYMBOLS, one meaning each (the node carries it as its means):', ...r.symbols.map(x => `- a ${x.type}${x.param ? ` with ${x.param} ${JSON.stringify(x.value)}` : ''}: ${x.means}, and nothing else`)] : []),
    ...(r.rules?.length ? ['RULES:', ...r.rules.map(x => `- ${x}`)] : []),
  ].filter(Boolean).join('\n');
}

// ── the scan: the parts' code against the rules ──

const lab = (hex: string): [number, number, number] => {
  const h = hex.replace('#', ''), v = h.length === 3 ? h.split('').map(c => parseInt(c + c, 16)) : [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = v.map(lin), X = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047, Y = r * 0.2126 + g * 0.7152 + b * 0.0722, Z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
};
/** How far apart two colours look (CIE76 ΔE): under 2 the same to the eye, under 10 a near copy. */
export const deltaE = (a: string, b: string) => { const [p, q] = [lab(a), lab(b)]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

export interface PartScan { type: string; file: string; colours: { hex: string; line: number; nearest?: string; d?: number }[]; boxes: Record<string, number>; helpers: Record<string, number> }

/** The code files of a board's parts and of its takes' own parts. */
async function codeFiles(board: string): Promise<{ type: string; file: string }[]> {
  const root = projectDir(board), out: { type: string; file: string }[] = [];
  for (const dir of ['parts', 'takes']) {
    const top = path.join(root, dir);
    for (const name of await readdir(top).catch(() => [] as string[])) {
      const sub = path.join(top, name);
      for (const f of await readdir(sub).catch(() => [] as string[])) if (f.endsWith('.js')) out.push({ type: dir === 'parts' ? name : `${name}/${f.replace(/\.js$/, '')}`, file: path.join(sub, f) });
    }
  }
  return out;
}

const HEX = /['"`](#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})['"`]/g;
const BOXES: Record<string, RegExp> = { 'fillRect': /\bfillRect\(/g, 'strokeRect': /\bstrokeRect\(/g, 'roundRect': /\broundRect\(/g, 'DS.rr': /\bDS\.rr\(/g, 'RoundedBoxGeometry': /\bRoundedBoxGeometry\(/g, 'BoxGeometry': /\bnew THREE\.BoxGeometry\(/g };

/** Each part's raw colours (with the palette colour each is or nearly is), the boxes it draws itself, and the rules' helpers it uses. */
export async function scanParts(board: string, motion: MotionDoc | null, rules: DesignRules | null, only?: string[]): Promise<PartScan[]> {
  const palette = paletteOf(motion), names = Object.entries(palette).filter(([, v]) => /^#[0-9a-fA-F]{3,6}$/.test(v));
  const helpers = [...new Set((rules?.shapes ?? []).flatMap(s => (s.helper ?? '').match(/[A-Za-z_$][\w$.]*(?=\()/g) ?? []))];
  const out: PartScan[] = [];
  for (const { type, file } of await codeFiles(board)) {
    if (only && !only.includes(type.split('/')[0]) && !only.includes(type)) continue;
    const code = await readFile(file, 'utf8').catch(() => ''); if (!code) continue;
    const colours: PartScan['colours'] = [];
    // (a colour built from numbers, rgba(47,191,113,…), is a colour typed too: the scan reads it as its hex)
    const RGB = /\brgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*[,)]/g, hx = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
    code.split('\n').forEach((l, i) => { for (const m of [...l.matchAll(HEX), ...[...l.matchAll(RGB)].map(r => Object.assign([r[0], `#${hx(r[1])}${hx(r[2])}${hx(r[3])}`], { index: r.index }) as unknown as RegExpMatchArray)]) {
      const hex = m[1].toLowerCase(); let best: string | undefined, d = Infinity;
      for (const [n, v] of names) { const e = deltaE(hex, v); if (e < d) { d = e; best = n; } }
      colours.push({ hex, line: i + 1, ...(best && { nearest: best, d: Math.round(d * 10) / 10 }) });
    } });
    const boxes = Object.fromEntries(Object.entries(BOXES).map(([k, re]) => [k, (code.match(re) ?? []).length]).filter(([, n]) => (n as number) > 0));
    const used = Object.fromEntries(helpers.map(h => [h, (code.match(new RegExp(`\\b${h.replace(/[.$]/g, m => `\\${m}`)}\\(`, 'g')) ?? []).length]).filter(([, n]) => (n as number) > 0));
    out.push({ type, file: path.relative(projectDir(board), file), colours, boxes, helpers: used });
  }
  return out;
}

/** The scan as lines: across the parts first (a colour typed in many parts, near copies), then part by part. */
export function scanText(scans: PartScan[], most = 40): string[] {
  const lines: string[] = [], by = new Map<string, { parts: Set<string>; nearest?: string; d?: number }>();
  for (const s of scans) for (const c of s.colours) { const e = by.get(c.hex) ?? by.set(c.hex, { parts: new Set(), nearest: c.nearest, d: c.d }).get(c.hex)!; e.parts.add(s.type); }
  const word = (e: { nearest?: string; d?: number }) => (e.nearest === undefined ? 'outside the palette' : (e.d ?? 99) < 2 ? `= P.${e.nearest}` : (e.d ?? 99) < 10 ? `a near copy of P.${e.nearest} (ΔE ${e.d})` : `outside the palette (nearest P.${e.nearest}, ΔE ${e.d})`);
  const many = [...by].filter(([, e]) => e.parts.size > 1).sort((a, b) => b[1].parts.size - a[1].parts.size);
  if (many.length) lines.push(`Colours typed as hex in more than one part: ${many.slice(0, 12).map(([h, e]) => `${h} in ${e.parts.size} parts (${word(e)})`).join('; ')}.`);
  for (const s of scans) {
    const raw = s.colours.length, same = s.colours.filter(c => (c.d ?? 99) < 2).length, near = s.colours.filter(c => (c.d ?? 99) >= 2 && (c.d ?? 99) < 10).length, out = raw - same - near;
    const boxes = Object.entries(s.boxes).map(([k, n]) => `${k} ×${n}`).join(', '), helpers = Object.entries(s.helpers).map(([k, n]) => `${k} ×${n}`).join(', ');
    if (!raw && !boxes) continue;
    const ex = [...new Map(s.colours.map(c => [c.hex, c])).values()].slice(0, 5).map(c => `${c.hex} (line ${c.line}, ${word(c)})`).join('; ');
    lines.push(`${s.type}: ${raw ? `${raw} colour${raw === 1 ? '' : 's'} typed as hex (${same} the palette's own, ${near} near copies, ${out} outside it): ${ex}` : 'no hex colours'}${boxes ? `; boxes drawn by hand: ${boxes}` : ''}${helpers ? `; the rules' helpers: ${helpers}` : Object.keys(s.boxes).length ? '; none of the rules\' shape helpers' : ''}.`);
  }
  return lines.length > most ? [...lines.slice(0, most), `and ${lines.length - most} more parts`] : lines;
}
