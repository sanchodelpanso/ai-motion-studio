// Code several scenes of a 2D look draw with (a world, a map, a thing that comes back), kept once on the look
// (Look2D.shared) and copied into each scene that runs on it between two marker lines. Every place that draws a scene
// draws its code as kept, the copy in it; changing the shared code changes the copy in every scene at once. The chat
// reads and edits a scene with each copy folded to its first line, so it never reads or writes the copy twice.
import type { Look2D, Look2DShared } from './types.ts';

export const SHARED_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;

const START = /^\/\/ ===== shared: ([a-z0-9][a-z0-9-]{0,39})\b[^\n]*$/gm;
const end = (id: string) => `// ===== end of shared: ${id} =====`;
/** The line a copy opens on: what the chat's own code names to run on it. */
export const sharedLine = (id: string, about = '') => `// ===== shared: ${id}${about ? ` · ${about.replace(/\s+/g, ' ').trim()}` : ''} =====`;

/** The copy a scene carries of shared code: its code between its two marker lines. */
export const sharedBlock = (id: string, s: Look2DShared) => `${sharedLine(id, s.about)}\n${s.code.trimEnd()}\n${end(id)}`;

/** Each copy in the code: the shared code's id, and where the copy starts and ends (past its end line, or its first line alone). */
export function sharedCopies(code: string): { id: string; start: number; end: number; folded: boolean }[] {
  const out: { id: string; start: number; end: number; folded: boolean }[] = [];
  for (const m of code.matchAll(START)) {
    if (out.length && m.index! < out.at(-1)!.end) continue;
    const id = m[1], close = code.indexOf(end(id), m.index!);
    out.push(close < 0 ? { id, start: m.index!, end: m.index! + m[0].length, folded: true } : { id, start: m.index!, end: close + end(id).length, folded: false });
  }
  return out;
}

/** The shared code a scene's code runs on, by id. */
export const sharedIn = (code: string) => [...new Set(sharedCopies(code).map(c => c.id))];

/** The code with each copy made the shared code as it is now (a folded one unfolded); a copy of code the look has not got is left. */
export function syncShared(code: string, shared: Look2D['shared']): string {
  let out = '', at = 0;
  for (const c of sharedCopies(code)) {
    const s = shared?.[c.id];
    if (!s) continue;
    out += code.slice(at, c.start) + sharedBlock(c.id, s);
    at = c.end;
  }
  return out + code.slice(at);
}

/** The scene's own code: each copy folded to its first line, saying how long it is and where to read and change it. */
export function ownCode(code: string): string {
  let out = '', at = 0;
  for (const c of sharedCopies(code)) {
    const lines = code.slice(c.start, c.end).split('\n').length - 2;
    out += `${code.slice(at, c.start)}// ===== shared: ${c.id} (${Math.max(0, lines)} lines kept once for every scene that runs on it: read it with read {ref, shared: "${c.id}"}, change it with edit_shared) =====`;
    at = c.end;
  }
  return out + code.slice(at);
}

/** Whether `at` (an index in the code) is inside a copy of shared code, and whose. */
export const sharedAt = (code: string, at: number) => sharedCopies(code).find(c => !c.folded && at > c.start && at < c.end)?.id;

/** The scenes of the look whose drawing runs on the shared code `id`. */
export const scenesOn = (look: Look2D, id: string) => Object.entries(look.scenes).filter(([, s]) => sharedIn(s.code).includes(id)).map(([scene]) => scene);

/** The top-level definitions in code outside its copies of shared code: name and text. */
function ownDefinitions(code: string) {
  const own = ownCode(code), at = [...own.matchAll(/^(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm)].map(m => ({ name: m[1], start: m.index! }));
  return at.map((d, k) => ({ name: d.name, code: own.slice(d.start, at[k + 1]?.start ?? own.length).trimEnd() }));
}

/** Copied code shorter than this is left in each scene: a small helper is cheaper to keep than to share. */
export const SHARE_AT = 2_000;

/**
 * What the scene's own code copies from other scenes of the look, word for word: definitions over a few lines found
 * the same in another scene's own code, and those scenes. Over SHARE_AT characters in all, it belongs in shared code.
 */
export function copiedCode(look: Look2D, scene: string, code: string): { names: string[]; chars: number; scenes: string[] } {
  const mine = ownDefinitions(code).filter(d => d.code.length >= 200), names: string[] = [], scenes = new Set<string>();
  let chars = 0;
  const others = Object.entries(look.scenes).filter(([id]) => id !== scene).map(([id, s]) => ({ id, defs: new Set(ownDefinitions(s.code).map(d => d.code)) }));
  for (const d of mine) {
    const in_ = others.filter(o => o.defs.has(d.code));
    if (!in_.length) continue;
    names.push(d.name); chars += d.code.length;
    for (const o of in_) scenes.add(o.id);
  }
  return { names, chars, scenes: [...scenes] };
}
