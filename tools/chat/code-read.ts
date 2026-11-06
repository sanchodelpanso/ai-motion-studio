// How the chat reads a scene's code (mcp/chat-server.ts): whole when it is short, an outline of what it holds when it
// is long, and then only the part a change needs, found by words in it or by its lines.

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}\n…(cut at ${n} of ${s.length} characters)` : s);
/**
 * The most one read with code hands out: the CLI refuses a tool's answer much over 50k characters, so a read's plan,
 * style card and code together stay under it, and a long scene's code comes over several reads.
 */
export const READ_BUDGET = 44_000;
/** Code from character from, a window of at most n characters: a long scene reads whole over several reads. */
export const codeWindow = (s: string, from = 0, n = READ_BUDGET) => {
  if (from >= s.length) return `(It is ${s.length} characters long: nothing from ${from}.)`;
  const next = Math.min(s.length, from + n), paged = from > 0 || next < s.length;
  return `${paged ? `Characters ${from}–${next} of ${s.length}:\n` : ''}\`\`\`js\n${s.slice(from, next)}\n\`\`\`${next < s.length ? `\n…(read on with from: ${next})` : ''}`;
};
/** Lines of code with their numbers in a gutter ("  412│ …"), the numbers not part of the code. */
const numbered = (lines: string[], first: number) => lines.map((l, i) => `${String(first + i).padStart(5)}│ ${l}`).join('\n');
/**
 * What a long scene's code holds, without its body: each top-level function and constant with the lines it spans and
 * the "// Draws:" line above it, so a read can go straight to the part it changes.
 */
export function codeOutline(s: string): string {
  const lines = s.split('\n'), tops: { at: number; what: string }[] = [];
  lines.forEach((l, i) => {
    const fn = /^(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)/.exec(l), v = fn ? null : /^(?:const|let|var)\s+(\w+)\s*=/.exec(l);
    if (!fn && !v) return;
    const said = /^\/\/\s*(?:Draws|Depicts):\s*(.*)/.exec(lines[i - 1] ?? '')?.[1];
    tops.push({ at: said === undefined ? i + 1 : i, what: `${fn ? `function ${fn[1]}(${fn[2]})` : v![1]}${said ? ` — ${said}` : ''}` });
  });
  const rows = tops.map((t, i) => `- lines ${t.at}–${(tops[i + 1]?.at ?? lines.length + 1) - 1}: ${clip(t.what, 160)}`);
  return `It is ${lines.length} lines (${s.length} characters), too long to read whole. What it holds:\n${clip(rows.join('\n') || '(no top-level functions)', 12_000)}\nRead the part you change with find (words in it) or lines ([first, last]).`;
}
/** The code's lines that have any of find's alternatives ("a | b"), each with the lines around it, overlapping stretches merged. */
export function codeFound(s: string, find: string, around = 6, most = READ_BUDGET): string {
  const lines = s.split('\n'), terms = find.split(' | ').map(t => t.trim().toLowerCase()).filter(Boolean);
  const hits = lines.flatMap((l, i) => (terms.some(t => l.toLowerCase().includes(t)) ? [i] : []));
  if (!hits.length) return `No line of the code has ${terms.map(t => `"${t}"`).join(' or ')}.`;
  const spans: [number, number][] = [];
  for (const i of hits) {
    const a = Math.max(0, i - around), b = Math.min(lines.length - 1, i + around), last = spans.at(-1);
    if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b); else spans.push([a, b]);
  }
  const out = spans.map(([a, b]) => numbered(lines.slice(a, b + 1), a + 1)).join('\n   …\n');
  return `${hits.length} line${hits.length === 1 ? '' : 's'} of ${lines.length} ${hits.length === 1 ? 'has' : 'have'} it:\n\`\`\`\n${clip(out, most)}\n\`\`\``;
}
/** Lines first to last of the code, numbered. */
export function codeLines(s: string, [first, last]: [number, number], most = READ_BUDGET): string {
  const lines = s.split('\n'), a = Math.max(1, first), b = Math.min(lines.length, last);
  if (a > b) return `It is ${lines.length} lines: nothing in ${first}–${last}.`;
  return `Lines ${a}–${b} of ${lines.length}:\n\`\`\`\n${clip(numbered(lines.slice(a - 1, b), a), most)}\n\`\`\``;
}
/**
 * Code as a read asks for it: what has find, a stretch of lines, a window from a character, or whole (an outline when
 * long). room: how long it may come whole; most: the most any part of it comes to (an answer cut shorter than a read's).
 */
export function codePart(s: string, o: { find?: string; lines?: [number, number]; from?: number }, room = READ_BUDGET, most = READ_BUDGET): string {
  if (o.find) return codeFound(s, o.find, 6, most);
  if (o.lines) return codeLines(s, o.lines, most);
  if (o.from || s.length <= room) return codeWindow(s, o.from, o.from ? most : room);
  return codeOutline(s);
}
