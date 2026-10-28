// A scene's narration through the plan's revision log: every version it has had, two versions compared line by line
// (and word by word inside a changed line), and a line of an older version put back into the narration as it is now.
// The History workspace shows it (NarrationHistory.tsx); putting a line back is an ordinary edit, kept as a revision.
import { PART_ID, isPause, type NarrationItem, type Revision, type RevisionLog } from './types.ts';

export interface NarrationVersion {
  /** The revision that left the narration this way; 0 for the plan as first written. */
  n: number;
  at: number;
  author: Revision['author'];
  note?: string;
  narration: NarrationItem[];
}

/** Revisions from before narration parts had ids keep plain strings: they read as lines with ids of their own. */
function items(value: unknown): NarrationItem[] {
  if (!Array.isArray(value)) return [];
  return value.map((n, i) => typeof n === 'string' ? { id: `old${i}`, say: n } : n as NarrationItem);
}

const same = (a: NarrationItem[], b: NarrationItem[]) => JSON.stringify(a) === JSON.stringify(b);

/** Every narration the scene has had, oldest first, the last one as it is now; a revision that left it unchanged adds none. */
export function narrationVersions(log: RevisionLog | null, scene: string, now: NarrationItem[]): NarrationVersion[] {
  const out: NarrationVersion[] = [];
  for (const r of [...(log?.revisions ?? [])].sort((a, b) => a.n - b.n)) {
    const c = r.changes.find(x => x.scene === scene && x.field === 'narration');
    const first = r.plan?.find(s => s.id === scene);
    if (!out.length && (c || first)) out.push({ n: first ? r.n : r.n - 1, at: r.at, author: first ? r.author : 'import', narration: first ? first.narration : items(c!.before) });
    if (c && !same(out[out.length - 1].narration, items(c.after))) out.push({ n: r.n, at: r.at, author: r.author, ...(r.note && { note: r.note }), narration: items(c.after) });
  }
  // Changes made around the log (a save by hand) still show: the narration as it is now is always the last version.
  if (!out.length || !same(out[out.length - 1].narration, now)) out.push({ n: -1, at: Date.now(), author: 'creator', narration: now });
  return out;
}

export const lineText = (n: NarrationItem) => isPause(n) ? `[pause ${n.seconds ?? ''} s: ${n.pause}]` : n.say;

export type LineRow =
  | { kind: 'same'; id: string; text: string }
  | { kind: 'changed'; id: string; before: string; after: string }
  | { kind: 'added'; id: string; after: string }
  | { kind: 'removed'; id: string; before: string; /** The line of the newer version it came after, null at the start. */ after: string | null };

/** Two versions line by line, matched by part id, in the newer one's order; a line only the older one has stands where it was. */
export function compareLines(older: NarrationItem[], newer: NarrationItem[]): LineRow[] {
  const newIds = new Set(newer.map(n => n.id)), oldById = new Map(older.map(n => [n.id, n]));
  const rows: LineRow[] = [];
  const removedAfter = new Map<string | null, NarrationItem[]>();
  let last: string | null = null;
  for (const n of older) {
    if (newIds.has(n.id)) last = n.id;
    else removedAfter.set(last, [...(removedAfter.get(last) ?? []), n]);
  }
  const flush = (key: string | null) => {
    for (const n of removedAfter.get(key) ?? []) rows.push({ kind: 'removed', id: n.id, before: lineText(n), after: key });
  };
  flush(null);
  for (const n of newer) {
    const was = oldById.get(n.id), text = lineText(n);
    if (!was) rows.push({ kind: 'added', id: n.id, after: text });
    else if (lineText(was) === text) rows.push({ kind: 'same', id: n.id, text });
    else rows.push({ kind: 'changed', id: n.id, before: lineText(was), after: text });
    flush(n.id);
  }
  return rows;
}

export type WordPart = { text: string; kind: 'same' | 'gone' | 'new' };

/** Two lines word by word (longest common run of words), for marking what a change took out and put in. */
export function compareWords(before: string, after: string): { before: WordPart[]; after: WordPart[] } {
  // Each word keeps the space after it, so a run of changed words reads as it is written.
  const a = before.match(/\S+\s*/g) ?? [], b = after.match(/\S+\s*/g) ?? [];
  const eq = (x: string, y: string) => x.trim() === y.trim();
  const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = eq(a[i], b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const outA: WordPart[] = [], outB: WordPart[] = [];
  const push = (out: WordPart[], text: string, kind: WordPart['kind']) => {
    const prev = out[out.length - 1];
    if (prev && prev.kind === kind) prev.text += text; else out.push({ text, kind });
  };
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (eq(a[i], b[j])) { push(outA, a[i], 'same'); push(outB, b[j], 'same'); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) push(outA, a[i++], 'gone');
    else push(outB, b[j++], 'new');
  }
  while (i < a.length) push(outA, a[i++], 'gone');
  while (j < b.length) push(outB, b[j++], 'new');
  return { before: outA, after: outB };
}

/**
 * The narration as it is now with one line of an older version put back: a changed line takes its old words, a
 * removed one returns after the line it followed (at the start when it led). Null when there is nothing to put back.
 */
export function putBackLine(now: NarrationItem[], older: NarrationItem[], id: string): NarrationItem[] | null {
  const was = older.find(n => n.id === id);
  if (!was) return null;
  const k = now.findIndex(n => n.id === id);
  if (k >= 0) return lineText(now[k]) === lineText(was) ? null : now.map((n, i) => i === k ? was : n);
  const before = older.slice(0, older.indexOf(was)).reverse().find(n => now.some(m => m.id === n.id));
  const at = before ? now.findIndex(n => n.id === before.id) + 1 : 0;
  // A line from before parts had ids comes back with one of its own.
  const back = PART_ID.test(was.id) ? was : { ...was, id: `p${Math.random().toString(36).slice(2, 8)}` };
  return [...now.slice(0, at), back, ...now.slice(at)];
}
